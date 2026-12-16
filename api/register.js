import { db } from "../lib/db.js";
import { send, readJson, hashPassword, withErrors } from "../lib/http.js";

export default withErrors(async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });
  const { username, password } = await readJson(req);
  const u = typeof username === "string" ? username.trim() : "";
  const p = typeof password === "string" ? password : "";
  if (!u || !p) return send(res, 400, { error: "กรุณากรอกชื่อผู้ใช้และรหัสผ่าน" });
  if (u.length > 50) return send(res, 400, { error: "ชื่อผู้ใช้ยาวเกินไป (ไม่เกิน 50 ตัวอักษร)" });
  if (p.length > 200) return send(res, 400, { error: "รหัสผ่านยาวเกินไป" });

  const r = await db().query(
    "INSERT INTO users (username, password_hash) VALUES ($1, $2) ON CONFLICT (username) DO NOTHING",
    [u, hashPassword(p)]
  );
  if (r.rowCount === 0) return send(res, 409, { error: "ชื่อผู้ใช้นี้มีอยู่แล้ว" });
  send(res, 201, { ok: true });
});
