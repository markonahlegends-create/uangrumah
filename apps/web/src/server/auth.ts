import "server-only";

import {
  createHash,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { createId, nowIso, query } from "./db";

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

type UserRow = CurrentUser & { expiresAt?: string; passwordHash?: string };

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

  await query(
    `INSERT INTO uangrumah.sessions (token_hash, user_id, expires_at, created_at)
     VALUES ($1, $2, $3, $4)`,
    [hashToken(token), userId, expiresAt, nowIso()],
  );

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure:
      process.env.NODE_ENV === "production" ||
      process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const result = await query<UserRow>(
    `SELECT
      users.id,
      users.email,
      users.name,
      household_members.household_id AS "householdId",
      households.name AS "householdName",
      household_members.role,
      sessions.expires_at AS "expiresAt"
    FROM uangrumah.sessions
    JOIN uangrumah.users ON users.id = sessions.user_id
    JOIN uangrumah.household_members
      ON household_members.user_id = users.id
    JOIN uangrumah.households
      ON households.id = household_members.household_id
    WHERE sessions.token_hash = $1
    ORDER BY household_members.created_at
    LIMIT 1`,
    [hashToken(token)],
  );

  const user = result.rows[0];
  if (!user) return null;
  if (new Date(user.expiresAt ?? 0).getTime() <= Date.now()) {
    await query("DELETE FROM uangrumah.sessions WHERE token_hash = $1", [
      hashToken(token),
    ]);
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
    await query("DELETE FROM uangrumah.sessions WHERE token_hash = $1", [
      hashToken(token),
    ]);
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