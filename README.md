# room — เว็บจองห้องประชุม

เว็บจองห้องประชุม 4 ห้อง: หน้าเว็บ `index.html` (HTML/CSS/JS ธรรมดา) + API บน Vercel Functions + ฐานข้อมูล Neon Postgres

## โครงสร้าง
```
index.html              หน้าเว็บ (login + ตารางจอง)
api/register.js         POST  สมัครสมาชิก
api/login.js            POST  เข้าสู่ระบบ (ตั้ง cookie session แบบ HttpOnly)
api/logout.js           POST  ออกจากระบบ
api/me.js               GET   ผู้ใช้ที่ login อยู่
api/bookings/index.js   GET ?date=YYYY-MM-DD / POST จอง
api/bookings/[id].js    DELETE ยกเลิก (เฉพาะของตัวเอง)
lib/                    db pool + helper (hash รหัสผ่าน, session, validation)
db/schema.sql           ตาราง users / sessions / bookings
```

## กฎที่บังคับฝั่ง server
- ต้อง login ก่อนเรียก API การจอง
- หนึ่งช่อง (ห้อง + วัน + ชั่วโมง) จองได้ครั้งเดียว — มี `UNIQUE (room_id, date, hour)` ใน DB กันจองชนกัน
- ยกเลิกได้เฉพาะการจองของตัวเอง
- จองย้อนหลังไม่ได้ (ช่องที่ถึงเวลาเริ่มแล้วตามเวลาไทย UTC+7)
- ชื่อผู้ใช้ห้ามซ้ำ, ชื่อผู้ใช้ / รหัสผ่าน / หัวข้อห้ามว่าง
- รหัสผ่านเก็บแบบ hash (scrypt + salt)

## Deploy
1. สร้างตารางใน Neon ด้วย `db/schema.sql`
2. ตั้ง environment variable `DATABASE_URL` (connection string ของ Neon แบบ pooled) ใน Vercel
3. push ขึ้น `main` แล้ว Vercel deploy ให้อัตโนมัติ

## รันในเครื่อง
ใช้ `vercel dev` พร้อมตั้ง `DATABASE_URL` ในไฟล์ `.env` (ไฟล์นี้ไม่ถูก commit)
