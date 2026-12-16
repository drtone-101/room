import crypto from "node:crypto";
import { db } from "./db.js";

const COOKIE = "room_session";
const SESSION_DAYS = 30;
export const TZ_OFFSET_HOURS = 7; // เวลาไทย (Asia/Bangkok, ไม่มี DST)

export function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

export async function readJson(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"); } catch { return {}; }
}

function parseCookies(req) {
  const out = {};
  (req.headers.cookie || "").split(";").forEach((p) => {
    const i = p.indexOf("=");
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}

function isSecure(req) {
  return (req.headers["x-forwarded-proto"] || "").includes("https");
}

export async function createSession(req, res, username) {
  const token = crypto.randomBytes(32).toString("base64url");
  await db().query(
    "INSERT INTO sessions (token, username, expires_at) VALUES ($1, $2, now() + ($3 || ' days')::interval)",
    [token, username, String(SESSION_DAYS)]
  );
  res.setHeader("Set-Cookie",
    `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${isSecure(req) ? "; Secure" : ""}`);
}

export async function destroySession(req, res) {
  const token = parseCookies(req)[COOKIE];
  if (token) await db().query("DELETE FROM sessions WHERE token = $1", [token]);
  res.setHeader("Set-Cookie", `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${isSecure(req) ? "; Secure" : ""}`);
}

export async function currentUser(req) {
  const token = parseCookies(req)[COOKIE];
  if (!token) return null;
  const { rows } = await db().query(
    "SELECT username FROM sessions WHERE token = $1 AND expires_at > now()", [token]);
  return rows[0]?.username || null;
}

// ---- password hashing (scrypt) ----
export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export function verifyPassword(password, stored) {
  const [alg, saltB64, hashB64] = String(stored).split("$");
  if (alg !== "scrypt" || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, "base64");
  const actual = crypto.scryptSync(password, Buffer.from(saltB64, "base64"), expected.length);
  return crypto.timingSafeEqual(expected, actual);
}

// ---- validation ----
export function isValidDate(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

// ช่องที่เริ่มไปแล้ว (ตามเวลาไทย) ถือว่าย้อนหลัง
export function isPastSlot(date, hour) {
  const [y, m, d] = date.split("-").map(Number);
  const slotUtc = Date.UTC(y, m - 1, d, hour - TZ_OFFSET_HOURS, 0, 0);
  return slotUtc <= Date.now();
}

export function withErrors(handler) {
  return async (req, res) => {
    try {
      await handler(req, res);
    } catch (e) {
      console.error(e);
      send(res, 500, { error: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่" });
    }
  };
}
