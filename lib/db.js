import pg from "pg";

// เก็บ DATE เป็น string "YYYY-MM-DD" ไม่แปลงเป็น Date object (กัน timezone เลื่อน)
pg.types.setTypeParser(1082, (v) => v);

let pool;
export function db() {
  if (!pool) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL);
    pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: local ? false : { rejectUnauthorized: true },
      max: 3,
    });
  }
  return pool;
}
