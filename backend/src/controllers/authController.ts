import { Request, Response } from "express";
import {
  registerUser,
  loginUser,
  verifyUserEmail,
  resendUserVerification,
  rotateRefreshToken,
  revokeRefreshToken,
  getUserProfile,
  updateUserProfile,
  requestPasswordReset,
  resetUserPassword,
} from "../services/authService.js";
import { AuthenticatedRequest, mustUser } from "../middleware/auth.js";

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { user_type, first_name, last_name, email, password, phone_number } = req.body;
    if (!first_name || !last_name || !email || !password) {
      res.status(400).json({ success: false, error: "Missing required registration fields" });
      return;
    }

    if (user_type === "admin") {
      res.status(403).json({
        success: false,
        error: "Admin accounts cannot be registered publicly. System administrator access required.",
      });
      return;
    }

    if (user_type && user_type !== "guest" && user_type !== "host") {
      res.status(400).json({
        success: false,
        error: "Invalid account type. Only 'guest' or 'host' accounts can be registered.",
      });
      return;
    }

    const result = await registerUser({
      user_type: (user_type as "guest" | "host") || "guest",
      first_name,
      last_name,
      email,
      password,
      phone_number,
    });

    res.status(201).json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || "Registration failed" });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ success: false, error: "Email and password are required" });
      return;
    }

    const result = await loginUser({ email, password });
    res.status(200).json({ success: true, data: result });
  } catch (err: any) {
    res.status(401).json({ success: false, error: err.message || "Invalid email or password" });
  }
};

export const verifyEmail = async (req: Request, res: Response): Promise<void> => {
  try {
    const token = (req.query.token as string) || req.body?.token;
    if (!token) {
      res.status(400).json({ success: false, error: "Verification token is required" });
      return;
    }

    const result = await verifyUserEmail(token);
    res.status(200).json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || "Verification failed" });
  }
};

export const resendVerification = async (req: Request, res: Response): Promise<void> => {
  try {
    const email = req.body?.email || (req.query?.email as string);
    if (!email) {
      res.status(400).json({ success: false, error: "Email address is required" });
      return;
    }

    const result = await resendUserVerification(email);
    res.status(200).json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || "Could not resend verification email" });
  }
};

export const me = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const user = mustUser(req);
    const profile = await getUserProfile(user.id);
    res.status(200).json({ success: true, data: profile });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, error: err.message || "Unauthorized" });
  }
};

export const updateMe = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const user = mustUser(req);
    const profile = await updateUserProfile(user.id, req.body || {});
    res.status(200).json({ success: true, data: profile });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, error: err.message || "Profile update failed" });
  }
};

export const refreshSession = async (req: Request, res: Response): Promise<void> => {
  try {
    const { refresh_token } = req.body || {};
    if (!refresh_token) {
      res.status(400).json({ success: false, error: "refresh_token is required" });
      return;
    }
    const result = await rotateRefreshToken(refresh_token);
    res.status(200).json({ success: true, data: result });
  } catch (err: any) {
    res.status(err.status || 401).json({ success: false, error: err.message || "Session refresh failed" });
  }
};

export const logout = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  // Best-effort: the client discards its tokens regardless, so never fail logout.
  try {
    const user = mustUser(req);
    const { refresh_token, all } = req.body || {};
    await revokeRefreshToken(refresh_token || "", { all: all === true, userId: user.id });
  } catch (err: any) {
    console.warn("[Auth] Logout token revocation failed:", err.message);
  }
  res.status(200).json({ success: true, message: "Logged out." });
};

export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const email = req.body?.email || (req.query?.email as string);
    if (!email) {
      res.status(400).json({ success: false, error: "Email address is required" });
      return;
    }
    const result = await requestPasswordReset(email);
    res.status(200).json({ success: true, data: result });
  } catch (err: any) {
    // Same generic response on failure — never confirm whether the account exists.
    res.status(200).json({
      success: true,
      data: { success: true, message: "If an account exists for that email, a password reset code has been sent." },
    });
  }
};

export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { token, password } = req.body || {};
    if (!token || !password) {
      res.status(400).json({ success: false, error: "token and password are required" });
      return;
    }
    const result = await resetUserPassword(token, password);
    res.status(200).json({ success: true, data: result });
  } catch (err: any) {
    res.status(err.status || 400).json({ success: false, error: err.message || "Password reset failed" });
  }
};
