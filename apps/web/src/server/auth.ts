import "server-only";

import {
  createHash,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { createId, getDatabase, nowIso } from "./db";

const scryptAsync = promisify(scrypt);
const SESSION_COOKIE = "uangrumah_session";
const SESSION_DAYS = 30;

export type CurrentUser = {
  id: string;
  email: string;
  name: string;
  householdId: string;
  householdName: string;
  role: "owner" | "admin" | "member" | "viewer";
};

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("base64url");
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  return `scrypt$${salt}$${derived.toString("base64url")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [algorithm, salt, expected] = stored.split("$");
  if (algorithm !== "scrypt" || !salt || !expected) return false;
  const actualBuffer = (await scryptAsync(password, salt, 64)) as Buffer;
  const expectedBuffer = Buffer.from(expected, "base64url");
  return (
    actualBuffer.length === expectedBuffer.length &&
    timingSafeEqual(actualBuffer, expectedBuffer)
  );
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(
    Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString();

  getDatabase()
    .prepare(
      "INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
    )
    .run(hashToken(token), userId, expiresAt, nowIso());

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const user = getDatabase()
    .prepare(
      `SELECT
        users.id,
        users.email,
        users.name,
        household_members.household_id AS householdId,
        households.name AS householdName,
        household_members.role,
        sessions.expires_at AS expiresAt
      FROM sessions
      JOIN users ON users.id = sessions.user_id
      JOIN household_members ON household_members.user_id = users.id
      JOIN households ON households.id = household_members.household_id
      WHERE sessions.token_hash = ?
      ORDER BY household_members.created_at
      LIMIT 1`,
    )
    .get(hashToken(token)) as
    | (CurrentUser & { expiresAt: string })
    | undefined;

  if (!user) return null;
  if (new Date(user.expiresAt).getTime() <= Date.now()) {
    getDatabase()
      .prepare("DELETE FROM sessions WHERE token_hash = ?")
      .run(hashToken(token));
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    householdId: user.householdId,
    householdName: user.householdName,
    role: user.role,
  };
}

export async function destroySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    getDatabase()
      .prepare("DELETE FROM sessions WHERE token_hash = ?")
      .run(hashToken(token));
  }
  cookieStore.delete(SESSION_COOKIE);
}

export function canWrite(user: CurrentUser) {
  return user.role !== "viewer";
}

export function canManage(user: CurrentUser) {
  return user.role === "owner" || user.role === "admin";
}

export function createInviteCode() {
  return randomBytes(5).toString("hex").toUpperCase();
}

export function createUserId() {
  return createId();
}
