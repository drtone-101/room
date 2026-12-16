import { db } from "../lib/db.js";
import { send, readJson, verifyPassword, createSession, withErrors } from "../lib/http.js";

export default withErrors(async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });
  const { username, password } = await readJson(req);
  const u = typeof username === "string" ? username.trim() : "";
  const p = typeof password === "string" ? password : "";
  const bad = () => send(res, 401, { error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" });
  if (!u || !p) return bad();

  const { rows } = await db().query("SELECT password_hash FROM users WHERE username = $1", [u]);
  if (!rows[0] || !verifyPassword(p, rows[0].password_hash)) return bad();

  await createSession(req, res, u);
  send(res, 200, { username: u });
});
