import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import type { TestServer, Actor } from "./helpers/server.js";

// Must be set before the server module loads: server.ts only auto-listens when
// NODE_ENV !== "test", and we bind our own ephemeral port below.
process.env.NODE_ENV = "test";

const { default: app } = await import("../server.js");
const { startServer, call } = await import("./helpers/server.js");
const { sniffFormat, readDimensions, readExifCapturedAt } = await import(
  "../services/uploadService.js"
);

let server: TestServer;

describe("CS-F — Photo upload (docs/mobile/01 §7)", () => {
  /** 1x1 transparent PNG (canonical minimal PNG). */
  const PNG_1x1 = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64"
  );

  before(async () => {
    server = await startServer(app);
  });

  after(() => {
    server?.close();
  });

  describe("format sniffing (magic bytes, not the client Content-Type)", () => {
    it("detects png", () => {
      assert.equal(sniffFormat(PNG_1x1), "png");
    });

    it("detects jpeg", () => {
      assert.equal(sniffFormat(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10])), "jpeg");
    });

    it("detects webp", () => {
      const buf = Buffer.concat([
        Buffer.from("RIFF", "latin1"),
        Buffer.from([0x1a, 0x00, 0x00, 0x00]),
        Buffer.from("WEBP", "latin1"),
      ]);
      assert.equal(sniffFormat(buf), "webp");
    });

    it("rejects everything else", () => {
      assert.equal(sniffFormat(Buffer.from("not an image at all")), null);
      assert.equal(sniffFormat(Buffer.from([0x25, 0x50, 0x44, 0x46])), null); // %PDF
    });
  });

  describe("dimension reading (no re-encode — EXIF must survive)", () => {
    it("reads png dimensions from the IHDR header", () => {
      const dims = readDimensions(PNG_1x1, "png");
      assert.deepEqual(dims, { width: 1, height: 1 });
    });

    it("returns null for a truncated/garbled header instead of throwing", () => {
      assert.equal(readDimensions(Buffer.from([0x89, 0x50]), "png"), null);
    });
  });

  describe("EXIF capture time", () => {
    it("returns undefined when there is no EXIF block", () => {
      assert.equal(readExifCapturedAt(PNG_1x1), undefined);
    });

    it("reads DateTimeOriginal from a JPEG EXIF APP1 segment", () => {
      // Minimal little-endian TIFF/Exif payload built with explicit offsets.
      const EXIF_IFD_OFFSET = 26;
      const VALUE_OFFSET = 44;
      const u16 = (n: number) => [n & 0xff, (n >> 8) & 0xff];
      const u32 = (n: number) => [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >> 24) & 0xff];

      const tiff = Buffer.from([
        0x49, 0x49, // "II" little-endian
        ...u16(42), // magic
        ...u32(8), // IFD0 at offset 8
        // --- IFD0 (offset 8) ---
        ...u16(1), // 1 entry
        0x69, 0x87, // tag 0x8769 Exif IFD pointer
        ...u16(4), // type LONG
        ...u32(1), // count
        ...u32(EXIF_IFD_OFFSET), // value
        ...u32(0), // next IFD
        // --- Exif IFD (offset 26) ---
        ...u16(1), // 1 entry
        0x03, 0x90, // tag 0x9003 DateTimeOriginal
        ...u16(2), // type ASCII
        ...u32(20), // count
        ...u32(VALUE_OFFSET), // value offset
        ...u32(0), // next IFD
        // --- value ---
        ...Buffer.from("2026:03:14 09:26:53\0", "latin1"),
      ]);
      assert.equal(tiff.length, VALUE_OFFSET + 20);

      const app1Payload = Buffer.concat([Buffer.from("Exif\0\0", "latin1"), tiff]);
      const segment = Buffer.alloc(4 + app1Payload.length);
      segment[0] = 0xff;
      segment[1] = 0xe1;
      segment.writeUInt16BE(app1Payload.length + 2, 2);
      app1Payload.copy(segment, 4);
      // SOI + APP1 (EXIF) — a real JPEG puts APP1 after the 2-byte SOI marker.
      const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8]), segment]);

      assert.equal(readExifCapturedAt(jpeg), "2026-03-14T09:26:53.000Z");
    });
  });

  describe("POST /uploads/photos", () => {
    async function upload(
      actor: Actor,
      opts: { bytes?: Buffer; mime?: string; field?: string } = {}
    ): Promise<{ status: number; json: any }> {
      const bytes = opts.bytes ?? PNG_1x1;
      const form = new FormData();
      form.append(
        opts.field ?? "photo",
        new Blob([new Uint8Array(bytes)], { type: opts.mime ?? "image/png" }),
        "photo.png"
      );
      const token = actor === "anon" ? null : (await import("./helpers/server.js")).TOKENS[actor];
      const res = await fetch(`${server.base}/api/uploads/photos`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });
      let json: any = null;
      try {
        json = await res.json();
      } catch {
        /* non-JSON body */
      }
      return { status: res.status, json };
    }

    it("rejects anonymous callers with 401", async () => {
      assert.equal((await upload("anon")).status, 401);
    });

    it("rejects a non-image content type with 415", async () => {
      const { status } = await upload("guest", { bytes: Buffer.from("hello"), mime: "text/plain" });
      assert.equal(status, 415);
    });

    it("rejects a missing file field with 400", async () => {
      const { status } = await upload("guest", { field: "not_photo" });
      assert.equal(status, 400);
    });

    it("stores an image and returns metadata", async () => {
      const { status, json } = await upload("guest");
      assert.equal(status, 201);
      assert.equal(json.success, true);
      assert.equal(json.data.bytes, PNG_1x1.length);
      assert.equal(json.data.width, 1);
      assert.equal(json.data.height, 1);
      assert.ok(typeof json.data.photo_url === "string" && json.data.photo_url.length > 0);
    });
  });
});
