import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { supabase, isLiveSupabaseConfigured } from "../config/supabase.js";
import { ENV } from "../config/env.js";

export type PhotoFormat = "jpeg" | "png" | "webp";

export interface StoredPhoto {
  photo_url: string;
  /** 24h signed URL (Supabase Storage). Null in mock/dev mode (local file). */
  signed_url: string | null;
  width: number | null;
  height: number | null;
  bytes: number;
  captured_at?: string;
}

/**
 * Identify jpeg/png/webp from magic bytes — the multipart `Content-Type` header
 * is client-controlled and can't be trusted on its own.
 */
export function sniffFormat(bytes: Buffer): PhotoFormat | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpeg";
  }
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return "png";
  }
  if (
    bytes.length >= 12 &&
    bytes.subarray(0, 4).toString("latin1") === "RIFF" &&
    bytes.subarray(8, 12).toString("latin1") === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

/** Read image dimensions from headers without decoding (no sharp: EXIF stays intact). */
export function readDimensions(bytes: Buffer, format: PhotoFormat): { width: number; height: number } | null {
  try {
    if (format === "png") {
      // signature(8) + len(4) + "IHDR"(4) → width/height big-endian
      if (bytes.length < 24) return null;
      return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
    }
    if (format === "webp") return readWebpDimensions(bytes);
    return readJpegDimensions(bytes);
  } catch {
    return null;
  }
}

function readWebpDimensions(bytes: Buffer): { width: number; height: number } | null {
  // RIFF(12) + chunk header(8) → chunk payload
  const fourcc = bytes.subarray(12, 16).toString("latin1");
  if (fourcc === "VP8X" && bytes.length >= 30) {
    // 24-bit LE canvas size minus one
    return {
      width: 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16)),
      height: 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16)),
    };
  }
  if (fourcc === "VP8L" && bytes.length >= 25 && bytes[20] === 0x2f) {
    // 14 bits width-1, 14 bits height-1, little-endian bit packing
    const w = 1 + (bytes[21] | ((bytes[22] & 0x3f) << 8));
    const h = 1 + (((bytes[22] >> 6) | (bytes[23] << 2) | ((bytes[24] & 0x0f) << 10)) & 0x3fff);
    return { width: w, height: h };
  }
  if (fourcc === "VP8 " && bytes.length >= 30) {
    // lossy: frame tag(3) + sync code 9d 01 2a → 14-bit LE width/height
    if (bytes[23] !== 0x9d || bytes[24] !== 0x01 || bytes[25] !== 0x2a) return null;
    return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
  }
  return null;
}

function readJpegDimensions(bytes: Buffer): { width: number; height: number } | null {
  let offset = 2; // skip SOI
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset++;
      continue;
    }
    const marker = bytes[offset + 1];
    // SOF0-SOF3, SOF5-SOF7, SOF9-SOF11, SOF13-SOF15 (DHT/DAC/JPG are excluded)
    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (isSof) {
      return { height: bytes.readUInt16BE(offset + 5), width: bytes.readUInt16BE(offset + 7) };
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2; // standalone marker
      continue;
    }
    const segmentLen = bytes.readUInt16BE(offset + 2);
    if (segmentLen < 2) return null;
    offset += 2 + segmentLen;
  }
  return null;
}

/**
 * Locate the Exif APP1 payload inside a JPEG and return the offset of the TIFF
 * header. Returns null when the file has no EXIF block.
 */
function findExifTiffStart(bytes: Buffer): number | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let offset = 2; // skip SOI
  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset++;
      continue;
    }
    const marker = bytes[offset + 1];
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    if (marker === 0xda || marker === 0xd9) return null; // start of scan / end of image
    const segmentLen = bytes.readUInt16BE(offset + 2);
    if (segmentLen < 2) return null;
    if (marker === 0xe1 && bytes.subarray(offset + 4, offset + 10).toString("latin1") === "Exif\0\0") {
      return offset + 10; // TIFF header starts after the APP1 marker + "Exif\0\0"
    }
    offset += 2 + segmentLen;
  }
  return null;
}

/**
 * Extract EXIF DateTimeOriginal ("YYYY:MM:DD HH:MM:SS" → ISO) from a JPEG.
 * Spec 05 requires the original bytes to keep EXIF, so capture time is read
 * here instead of being injected by the client.
 */
export function readExifCapturedAt(bytes: Buffer): string | undefined {
  try {
    const tiff = findExifTiffStart(bytes);
    if (tiff === null) return undefined;

    const little = bytes.subarray(tiff, tiff + 2).toString("latin1") === "II";
    const u16 = (o: number) => (little ? bytes.readUInt16LE(o) : bytes.readUInt16BE(o));
    const u32 = (o: number) => (little ? bytes.readUInt32LE(o) : bytes.readUInt32BE(o));
    if (u16(tiff + 2) !== 42) return undefined;

    /** Read an ASCII-valued EXIF tag (tag, type, count, value) from an IFD. */
    const readAsciiTag = (ifd: number, tag: number): string | null => {
      const entries = u16(ifd);
      for (let i = 0; i < entries; i++) {
        const entry = ifd + 2 + i * 12;
        if (u16(entry) !== tag) continue;
        const count = u32(entry + 4);
        const raw = count <= 4 ? entry + 8 : tiff + u32(entry + 8);
        return bytes.subarray(raw, raw + count).toString("latin1").replace(/\0+$/, "");
      }
      return null;
    };

    const toIso = (value: string | null): string | undefined => {
      if (!value) return undefined;
      const m = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(value);
      if (!m) return undefined;
      return new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`).toISOString();
    };

    // IFD0 → Exif IFD pointer (0x8769) → DateTimeOriginal (0x9003)
    const ifd0 = tiff + u32(tiff + 4);
    const entries0 = u16(ifd0);
    let exifIfd = 0;
    for (let i = 0; i < entries0; i++) {
      const entry = ifd0 + 2 + i * 12;
      if (u16(entry) === 0x8769) exifIfd = tiff + u32(entry + 8);
    }

    if (exifIfd) {
      const original = toIso(readAsciiTag(exifIfd, 0x9003));
      if (original) return original;
    }
    // Fallback: plain IFD0 DateTime (0x0132) — written by many phone cameras.
    return toIso(readAsciiTag(ifd0, 0x0132));
  } catch {
    // EXIF is best-effort telemetry; a malformed header must not fail the upload.
  }
  return undefined;
}

const EXT: Record<PhotoFormat, string> = { jpeg: "jpg", png: "png", webp: "webp" };

/**
 * Persist original bytes (EXIF preserved — spec 05 credibility signals).
 * Live: private Supabase Storage bucket `incident-photos` + 24h signed URL.
 * Mock/dev: `backend/.uploads/` (never served publicly).
 */
export const storeIncidentPhoto = async (
  bytes: Buffer,
  userId: number
): Promise<{ stored: StoredPhoto; format: PhotoFormat }> => {
  const format = sniffFormat(bytes);
  if (!format) {
    const err: any = new Error("Unsupported image format: expected jpeg, png, or webp");
    err.status = 415;
    throw err;
  }

  const dims = readDimensions(bytes, format);
  const capturedAt = format === "jpeg" ? readExifCapturedAt(bytes) : undefined;
  const key = `${userId}/${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${EXT[format]}`;

  if (!isLiveSupabaseConfigured()) {
    // Dev/mock: keep the file on disk for local inspection; no public URL.
    const dir = path.resolve(process.cwd(), ".uploads");
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, path.basename(key)), bytes);
    return {
      stored: {
        photo_url: `/uploads/${path.basename(key)}`,
        signed_url: null,
        width: dims?.width ?? null,
        height: dims?.height ?? null,
        bytes: bytes.length,
        ...(capturedAt ? { captured_at: capturedAt } : {}),
      },
      format,
    };
  }

  const bucket = ENV.SUPABASE_STORAGE_BUCKET;
  const { error } = await supabase.storage.from(bucket).upload(key, bytes, {
    contentType: `image/${format === "jpeg" ? "jpeg" : format}`,
    upsert: false,
  });
  if (error) throw new Error(`Photo upload failed: ${error.message}`);

  const signed = await supabase.storage.from(bucket).createSignedUrl(key, 24 * 60 * 60);
  if (signed.error) throw new Error(`Signed URL creation failed: ${signed.error.message}`);

  return {
    stored: {
      photo_url: `${bucket}/${key}`,
      signed_url: signed.data.signedUrl,
      width: dims?.width ?? null,
      height: dims?.height ?? null,
      bytes: bytes.length,
      ...(capturedAt ? { captured_at: capturedAt } : {}),
    },
    format,
  };
};
