import jwt from "jsonwebtoken";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";

/**
 * Shared harness for the HTTP-level test suites (CS-C / CS-F / CS-G).
 *
 * Import this module *after* setting `process.env.NODE_ENV = "test"` so that
 * server.ts does not auto-listen; each suite binds its own ephemeral port.
 */
export const sign = (user_type: string, id = 100) =>
  jwt.sign(
    { id, email: `${user_type}@test.local`, user_type },
    process.env.JWT_SECRET || "super-secret-jwt-key-agrosafe-2026",
    { expiresIn: "1h" }
  );

export const TOKENS = {
  anon: null as string | null,
  guest: sign("guest", 3),
  host: sign("host", 4),
  admin: sign("admin", 5),
};

export type Actor = keyof typeof TOKENS;

export interface TestServer {
  base: string;
  close: () => void;
}

export const startServer = async (app: any): Promise<TestServer> => {
  const server: Server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", () => resolve()));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return { base, close: () => server.close() };
};

export const call = async (
  base: string,
  method: string,
  path: string,
  actor: Actor,
  body?: unknown
): Promise<{ status: number; json: any }> => {
  const token = TOKENS[actor];
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json: any = null;
  try {
    json = await res.json();
  } catch {
    /* non-JSON body */
  }
  return { status: res.status, json };
};
