import dotenv from "dotenv";
import path from "path";

// Load from current directory and local overrides if needed
dotenv.config();
dotenv.config({ path: path.resolve(process.cwd(), ".env.local"), override: true });

const IS_PRODUCTION = (process.env.NODE_ENV || "development") === "production";

// Fail fast: never start production with a missing or well-known JWT secret (token forgery).
if (
  IS_PRODUCTION &&
  (!process.env.JWT_SECRET || process.env.JWT_SECRET === "super-secret-jwt-key-agrosafe-2026")
) {
  throw new Error(
    "[env] JWT_SECRET must be set to a strong unique value in production. Refusing to start."
  );
}

function devFallbackJwtSecret(): string {
  console.warn(
    "[env] WARNING: JWT_SECRET is not set — using the insecure development default. Never run this in production."
  );
  return "super-secret-jwt-key-agrosafe-2026";
}

export const ENV = {
  PORT: process.env.PORT ? parseInt(process.env.PORT, 10) : 5000,
  NODE_ENV: process.env.NODE_ENV || "development",
  CLIENT_URL: process.env.CLIENT_URL || process.env.APP_URL || "http://localhost:3000",
  DB_MODE: process.env.DB_MODE || "supabase",
  SUPABASE_URL:
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    "https://placeholder-project.supabase.co",
  SUPABASE_ANON_KEY:
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_KEY ||
    "placeholder-anon-key",
  SUPABASE_SERVICE_ROLE_KEY:
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SERVICE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SECRET ||
    "placeholder-service-key",
  JWT_SECRET: process.env.JWT_SECRET || devFallbackJwtSecret(),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",

  // Email / SMTP & Resend Configuration
  RESEND_API_KEY: process.env.RESEND_API_KEY || "",
  SMTP_HOST: process.env.SMTP_HOST || "smtp.gmail.com",
  SMTP_PORT: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 465,
  SMTP_SECURE: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : true,
  SMTP_USER: process.env.SMTP_USER || "",
  SMTP_PASS: process.env.SMTP_PASS || "",
  EMAIL_FROM: process.env.EMAIL_FROM || "AgroSafe Travel <onboarding@resend.dev>",
  APP_URL: process.env.APP_URL || process.env.CLIENT_URL || "http://localhost:3000",

  // Admin notification recipient (payment alerts)
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || "",

  // Razorpay (test/trial mode)
  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID || "",
  RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET || "",
  RAZORPAY_WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET || "rzp_webhook_secret_agrosafe",
  // Local-dev escape hatch for unsigned Razorpay webhooks. Signature checks run
  // in every environment unless this is explicitly "true"; never set in production.
  RAZORPAY_SKIP_WEBHOOK_SIG: process.env.RAZORPAY_SKIP_WEBHOOK_SIG === "true",

  // Expo push service (CS-C / D8). Optional: works tokenless with lower rate
  // limits; set EXPO_ACCESS_TOKEN in production for higher quotas.
  EXPO_ACCESS_TOKEN: process.env.EXPO_ACCESS_TOKEN || "",

  // Supabase Storage bucket for incident photos (CS-F).
  SUPABASE_STORAGE_BUCKET: process.env.SUPABASE_STORAGE_BUCKET || "incident-photos",
};
