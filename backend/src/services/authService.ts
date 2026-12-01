import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { supabase, safeInsert, isLiveSupabaseConfigured } from "../config/supabase.js";
import { ENV } from "../config/env.js";
import { User } from "../types/index.js";
import { allowsEmailSimulation, sendVerificationEmail, sendPasswordResetEmail } from "./emailService.js";

// ---------------------------------------------------------------------------
// Session helpers (docs/mobile/01 CS-B): rotating refresh tokens + profiles
// ---------------------------------------------------------------------------

const REFRESH_TOKEN_TTL_DAYS = 30;
const PASSWORD_RESET_TTL_MINUTES = 15;

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function generateOpaqueToken(): string {
  return crypto.randomBytes(48).toString("hex");
}

async function issueRefreshToken(userId: number | string): Promise<string> {
  const token = generateOpaqueToken();
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_DAYS * 24 * 3600 * 1000).toISOString();
  const { error } = await safeInsert("refresh_tokens", {
    user_id: Number(userId),
    token_hash: hashToken(token),
    expires_at: expiresAt,
  });
  if (error) throw new Error(error.message || "Could not create session");
  return token;
}

/** Access JWT (same claims/expiry as before) + a fresh rotating refresh token. */
export async function createSession(user: { id: number; email: string; user_type: string }) {
  const token = jwt.sign(
    { id: user.id, email: user.email, user_type: user.user_type },
    ENV.JWT_SECRET,
    { expiresIn: ENV.JWT_EXPIRES_IN as any }
  );
  const refresh_token = await issueRefreshToken(user.id);
  return { token, refresh_token };
}

const invalidSession = () => {
  const err: any = new Error("Invalid or expired session. Please log in again.");
  err.status = 401;
  return err;
};

/**
 * Rotates a refresh token: validates + revokes the old row, issues a new pair.
 * One-time use — a replayed (stolen) token fails because the row is revoked.
 */
export const rotateRefreshToken = async (refreshToken: string) => {
  if (!refreshToken || typeof refreshToken !== "string") throw invalidSession();

  const { data: row, error } = await supabase
    .from("refresh_tokens")
    .select("id, user_id, expires_at, revoked_at, users(id, email, user_type, is_verified)")
    .eq("token_hash", hashToken(refreshToken))
    .maybeSingle();

  if (error && isLiveSupabaseConfigured()) throw new Error(error.message);
  const rel: any = (row as any)?.users;
  const user = Array.isArray(rel) ? rel[0] : rel;
  if (!row || row.revoked_at || new Date(row.expires_at).getTime() < Date.now() || !user) {
    throw invalidSession();
  }

  // Revoke BEFORE issuing the new session, and only when the row is still
  // unrevoked. The conditional update is what makes a refresh token strictly
  // one-time-use: two concurrent refreshes with the same token cannot both
  // update the row, so the loser gets no session (and the theft is detected).
  const { data: revoked, error: revokeErr } = await supabase
    .from("refresh_tokens")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", row.id)
    .is("revoked_at", null)
    .select("id");
  if (revokeErr && isLiveSupabaseConfigured()) throw new Error(revokeErr.message);
  if (Array.isArray(revoked) && revoked.length === 0) {
    // Already rotated (or revoked) between the read and the update.
    throw invalidSession();
  }

  const session = await createSession(user);
  return { ...session, user: publicUser(user) };
};

export const revokeRefreshToken = async (refreshToken: string, opts?: { all?: boolean; userId?: number }) => {
  if (opts?.all && opts.userId) {
    await supabase
      .from("refresh_tokens")
      .update({ revoked_at: new Date().toISOString() })
      .eq("user_id", opts.userId)
      .is("revoked_at", null);
    return;
  }
  if (refreshToken) {
    await supabase
      .from("refresh_tokens")
      .update({ revoked_at: new Date().toISOString() })
      .eq("token_hash", hashToken(refreshToken));
  }
};

function publicUser(row: any) {
  return {
    id: row.id,
    email: row.email,
    first_name: row.first_name,
    last_name: row.last_name,
    user_type: row.user_type,
    phone_number: row.phone_number,
    is_verified: row.is_verified,
    created_at: row.created_at,
  };
}

/** Full DB profile — replaces the old token-claims echo so clients can refresh stale data. */
export const getUserProfile = async (userId: number) => {
  const { data, error } = await supabase
    .from("users")
    .select("id, first_name, last_name, email, phone_number, user_type, is_verified, created_at")
    .eq("id", userId)
    .single();
  if (error || !data) {
    const err: any = new Error("User profile not found");
    err.status = 404;
    throw err;
  }
  return data;
};

export const updateUserProfile = async (
  userId: number,
  patch: { first_name?: string; last_name?: string; phone_number?: string }
) => {
  const update: Record<string, any> = { updated_at: new Date().toISOString() };
  if (patch.first_name !== undefined) update.first_name = String(patch.first_name).trim();
  if (patch.last_name !== undefined) update.last_name = String(patch.last_name).trim();
  if (patch.phone_number !== undefined) update.phone_number = patch.phone_number ? String(patch.phone_number).trim() : null;

  if (Object.keys(update).length === 1) {
    const err = new Error("No valid fields to update") as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  const { data, error } = await supabase
    .from("users")
    .update(update)
    .eq("id", userId)
    .select("id, first_name, last_name, email, phone_number, user_type, is_verified, created_at")
    .single();
  if (error || !data) throw new Error(error?.message || "Profile update failed");
  return data;
};

/**
 * Password reset request — always returns the same response (no account enumeration).
 * In mock mode it is a no-op success.
 */
export const requestPasswordReset = async (email: string) => {
  const generic = {
    success: true,
    message: "If an account exists for that email, a password reset code has been sent.",
  };
  const lowerEmail = String(email || "").toLowerCase().trim();
  if (!lowerEmail || !isLiveSupabaseConfigured()) return generic;

  const { data: user } = await supabase
    .from("users")
    .select("id, email, first_name")
    .eq("email", lowerEmail)
    .single();
  if (!user) return generic;

  const token = generateOpaqueToken();
  const expiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MINUTES * 60 * 1000).toISOString();
  await safeInsert("password_reset_tokens", {
    user_id: user.id,
    token_hash: hashToken(token),
    expires_at: expiresAt,
  });

  try {
    await sendPasswordResetEmail(user.email, user.first_name || "there", token);
  } catch (err: any) {
    console.warn("[Auth] Could not send password reset email:", err.message);
  }

  // Dev convenience (mirrors resend-verification): surface the code outside production.
  return { ...generic, resetToken: allowsEmailSimulation ? token : undefined };
};

/** Consumes a one-time reset code: updates the password and revokes every session. */
export const resetUserPassword = async (token: string, password: string) => {
  if (!token || typeof token !== "string") {
    const err: any = new Error("Reset code is required");
    err.status = 400;
    throw err;
  }
  if (!password || String(password).length < 6) {
    const err: any = new Error("Password must be at least 6 characters");
    err.status = 400;
    throw err;
  }

  const { data: row, error } = await supabase
    .from("password_reset_tokens")
    .select("id, user_id, expires_at, used_at")
    .eq("token_hash", hashToken(token))
    .maybeSingle();

  if (error && isLiveSupabaseConfigured()) throw new Error(error.message);
  if (!row || row.used_at || new Date(row.expires_at).getTime() < Date.now()) {
    const err: any = new Error("Reset code is invalid or has expired. Request a new one.");
    err.status = 400;
    throw err;
  }

  const password_hash = await bcrypt.hash(String(password), 10);
  const { error: updErr } = await supabase
    .from("users")
    .update({ password_hash, updated_at: new Date().toISOString() })
    .eq("id", row.user_id);
  if (updErr) throw new Error(updErr.message || "Could not update password");

  await supabase
    .from("password_reset_tokens")
    .update({ used_at: new Date().toISOString() })
    .eq("id", row.id);

  // A password change invalidates every existing session.
  await revokeRefreshToken("", { all: true, userId: Number(row.user_id) });

  return { success: true, message: "Password updated. Please log in with your new password." };
};

export function createVerificationToken(userId: number | string, email: string): string {
  return jwt.sign(
    { userId, email, purpose: "email_verification" },
    ENV.JWT_SECRET,
    { expiresIn: "24h" }
  );
}

export const registerUser = async (data: {
  user_type: "guest" | "host";
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone_number?: string;
}) => {
  if ((data.user_type as string) === "admin") {
    throw new Error("Admin accounts cannot be registered publicly. System administrator access required.");
  }
  if (data.user_type !== "guest" && data.user_type !== "host") {
    throw new Error("Invalid user type. Only 'guest' and 'host' registrations are allowed.");
  }

  const lowerEmail = data.email.toLowerCase().trim();
  const password_hash = await bcrypt.hash(data.password, 10);

  const { data: createdUser, error } = await safeInsert<User>("users", {
    user_type: data.user_type,
    first_name: data.first_name.trim(),
    last_name: data.last_name.trim(),
    email: lowerEmail,
    password_hash,
    phone_number: data.phone_number?.trim() || null,
    is_verified: false,
  });

  if (error) {
    console.error("[Supabase safeInsert error in register]:", error);
    if (error.code === "23505" && String(error.message).includes("users_email")) {
      throw new Error("Email already registered");
    }
    const rawMsg = String(error.message || "");
    const cleanMsg = rawMsg.includes("<html") || rawMsg.includes("<!DOCTYPE")
      ? "Database connection failed. Please verify Supabase credentials in .env."
      : rawMsg || "Failed to register user in database";
    throw new Error(cleanMsg);
  }

  if (!createdUser) throw new Error("Could not create user account");

  // Generate Email Verification Token & Dispatch Email
  const verifyToken = createVerificationToken(createdUser.id, createdUser.email);
  let verificationEmailSent = false;
  try {
    const result = await sendVerificationEmail(createdUser.email, createdUser.first_name, verifyToken);
    verificationEmailSent = result.success && !result.simulated;
  } catch (emailErr: any) {
    console.warn("[Auth] Could not send verification email:", emailErr.message);
  }

  // Strictly DO NOT return session token until email is verified
  return {
    user: {
      id: createdUser.id,
      email: createdUser.email,
      first_name: createdUser.first_name,
      last_name: createdUser.last_name,
      user_type: createdUser.user_type,
      phone_number: createdUser.phone_number,
      is_verified: false,
    },
    requiresVerification: true,
    verificationToken: allowsEmailSimulation ? verifyToken : undefined,
    verificationEmailSent,
    message: verificationEmailSent
      ? "Registration successful! Please check your email to verify your account before logging in."
      : "Account created, but no verification email was sent. Request a new verification email before signing in.",
  };
};

export const verifyUserEmail = async (token: string) => {
  let decoded: any;
  try {
    decoded = jwt.verify(token, ENV.JWT_SECRET);
  } catch (err: any) {
    throw new Error("Verification link is invalid or has expired.");
  }

  if (decoded.purpose !== "email_verification" || !decoded.email) {
    throw new Error("Invalid verification token.");
  }

  const lowerEmail = String(decoded.email).toLowerCase();

  const { data: updated, error } = await supabase
    .from("users")
    .update({ is_verified: true, updated_at: new Date().toISOString() })
    .eq("email", lowerEmail)
    .select("id, email, first_name, last_name, user_type, is_verified")
    .single();

  if (error || !updated) {
    throw new Error("User account not found or could not be verified.");
  }

  return {
    success: true,
    message: "Email address verified successfully! You can now log in.",
    user: updated,
  };
};

export const resendUserVerification = async (email: string) => {
  const lowerEmail = email.toLowerCase().trim();

  const { data: user } = await supabase
    .from("users")
    .select("*")
    .eq("email", lowerEmail)
    .single();

  if (!user) {
    throw new Error("No account found with this email address.");
  }

  if (user.is_verified) {
    return {
      success: true,
      alreadyVerified: true,
      message: "Your email is already verified. You can proceed to log in.",
    };
  }

  const verifyToken = createVerificationToken(user.id, user.email);
  const emailRes = await sendVerificationEmail(user.email, user.first_name, verifyToken);

  return {
    success: true,
    simulated: emailRes.simulated,
    // Never expose raw verification tokens in production (web only reads `message`).
    verificationToken: allowsEmailSimulation ? verifyToken : undefined,
    verificationUrl: allowsEmailSimulation ? emailRes.verificationUrl : undefined,
    message: emailRes.simulated
      ? "Development simulation: no verification email was sent."
      : "Verification email re-sent. Please check your inbox and spam folder.",
  };
};

export const loginUser = async (data: { email: string; password: string }) => {
  const lowerEmail = data.email.toLowerCase().trim();

  const { data: user, error } = await supabase
    .from("users")
    .select("*")
    .eq("email", lowerEmail)
    .single();

  if (error || !user) throw new Error("Invalid email or password");

  const match = await bcrypt.compare(data.password, user.password_hash);
  if (!match) throw new Error("Invalid email or password");

  // STRICT BLOCK: Unverified accounts cannot log in
  if (!user.is_verified) {
    throw new Error("Please verify your email address before logging in. Check your inbox for the verification link.");
  }

  const session = await createSession(user);

  return {
    user: {
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      user_type: user.user_type,
      phone_number: user.phone_number,
      is_verified: user.is_verified,
    },
    token: session.token,
    refresh_token: session.refresh_token,
  };
};
