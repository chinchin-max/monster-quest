# Monster Quest Online

เกมจับมอนสเตอร์แบบ text + accessibility พร้อมระบบออนไลน์

## โครงสร้าง

```
monster-quest/
├── client/          ← เกมฝั่งผู้เล่น
└── server/          ← เซิร์ฟเวอร์ (Auth + Socket.io)
```

## วิธีเริ่มต้น (ในเครื่อง)

### 1. ติดตั้งเซิร์ฟเวอร์

```bash
cd server
npm install
```

### 2. สร้างไฟล์ .env

คัดลอกจาก `.env.example` แล้วแก้ค่า:

```env
PORT=3000
MONGODB_URI=mongodb+srv://... (จาก MongoDB Atlas)
JWT_SECRET=ใส่ข้อความลับยาวๆ
CLIENT_URL=*
```

### 3. รันเซิร์ฟเวอร์

```bash
npm start
```

### 4. เปิดเกม

เปิดไฟล์ `client/index.html` ด้วย Live Server หรือวางไว้ใต้เซิร์ฟเวอร์

## API ที่มีตอนนี้

- `POST /api/auth/register` — สมัครสมาชิก
- `POST /api/auth/login` — เข้าสู่ระบบ
- `GET /api/auth/me` — ดึงข้อมูลผู้ใช้ (ต้องมี token)

## ขั้นตอนถัดไป

1. สร้าง MongoDB Atlas (ดูขั้นตอนด้านล่าง)
2. ทดสอบสมัคร/ล็อกอิน
3. เชื่อม Socket.io เข้ากับระบบแชท
4. เพิ่มหน้า Login ในเกม
5. Deploy ขึ้น Railway

## สร้าง MongoDB Atlas (สรุป)

1. ไปที่ https://www.mongodb.com/cloud/atlas
2. สร้าง Cluster แบบ M0 Free
3. สร้าง Database User
4. เปิด Network Access → Allow from Anywhere (0.0.0.0/0)
5. คัดลอก Connection String มาใส่ใน `.env`
