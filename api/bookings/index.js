import crypto from "node:crypto";
import { db } from "../../lib/db.js";
import { send, readJson, currentUser, isValidDate, isPastSlot, withErrors } from "../../lib/http.js";

const COLS = 'id, room_id AS "roomId", date, hour, title, username';

export default withErrors(async (req, res) => {
  const me = await currentUser(req);
  if (!me) return send(res, 401, { error: "กรุณาเข้าสู่ระบบ" });

  if (req.method === "GET") {
    const url = new URL(req.url, "http://x");
    const date = url.searchParams.get("date");
    if (!isValidDate(date)) return send(res, 400, { error: "วันที่ไม่ถูกต้อง" });
    const { rows } = await db().query(
      `SELECT ${COLS} FROM bookings WHERE date = $1 ORDER BY hour, room_id`, [date]);
    return send(res, 200, { bookings: rows });
  }

  if (req.method === "POST") {
    const { roomId, date, hour, title } = await readJson(req);
    const r = Number(roomId), h = Number(hour);
    const t = typeof title === "string" ? title.trim() : "";
    if (!Number.isInteger(r) || r < 1 || r > 4) return send(res, 400, { error: "ห้องไม่ถูกต้อง" });
    if (!Number.isInteger(h) || h < 8 || h > 16) return send(res, 400, { error: "ช่วงเวลาไม่ถูกต้อง" });
    if (!isValidDate(date)) return send(res, 400, { error: "วันที่ไม่ถูกต้อง" });
    if (!t) return send(res, 400, { error: "กรุณากรอกหัวข้อการประชุม" });
    if (t.length > 100) return send(res, 400, { error: "หัวข้อยาวเกินไป (ไม่เกิน 100 ตัวอักษร)" });
    if (isPastSlot(date, h)) return send(res, 400, { error: "ไม่สามารถจองย้อนหลังได้" });

    const id = crypto.randomUUID();
    const result = await db().query(
      `INSERT INTO bookings (id, room_id, date, hour, title, username)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (room_id, date, hour) DO NOTHING
       RETURNING ${COLS}`,
      [id, r, date, h, t, me]
    );
    if (result.rowCount === 0) return send(res, 409, { error: "ช่องนี้ถูกจองไปแล้ว" });
    return send(res, 201, { booking: result.rows[0] });
  }

  send(res, 405, { error: "Method not allowed" });
});
