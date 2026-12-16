import { db } from "../../lib/db.js";
import { send, currentUser, withErrors } from "../../lib/http.js";

export default withErrors(async (req, res) => {
  if (req.method !== "DELETE") return send(res, 405, { error: "Method not allowed" });
  const me = await currentUser(req);
  if (!me) return send(res, 401, { error: "กรุณาเข้าสู่ระบบ" });

  const url = new URL(req.url, "http://x");
  const id = (req.query && req.query.id) || decodeURIComponent(url.pathname.split("/").pop());

  const { rows } = await db().query("SELECT username FROM bookings WHERE id = $1", [id]);
  if (!rows[0]) return send(res, 404, { error: "ไม่พบการจองนี้" });
  if (rows[0].username !== me) return send(res, 403, { error: "ยกเลิกได้เฉพาะการจองของตัวเอง" });

  await db().query("DELETE FROM bookings WHERE id = $1 AND username = $2", [id, me]);
  send(res, 200, { ok: true });
});
