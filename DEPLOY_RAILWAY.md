# Deploy Monster Quest ขึ้น Railway (ฟรี)

## 1. เตรียม GitHub
1. สร้าง repo บน GitHub
2. อัปโหลดโฟลเดอร์ monster-quest ทั้งหมด (client + server)

## 2. สร้างโปรเจกต์บน Railway
1. ไป https://railway.app → Login ด้วย GitHub
2. New Project → Deploy from GitHub repo
3. เลือก repo ของคุณ
4. ถ้าต้องตั้ง Root Directory ให้ชี้ไปที่ server

## 3. ใส่ Variables บน Railway
MONGODB_URI=จาก Atlas
JWT_SECRET=ข้อความลับยาวๆ
CLIENT_URL=*
PORT=3000

## 4. Start Command
npm start

## 5. Generate Domain
Settings → Networking → Generate Domain
ได้ URL เช่น https://xxx.up.railway.app

## 6. แก้ client/config.js ก่อน build/deploy
const API_BASE = 'https://xxx.up.railway.app';
const SOCKET_URL = API_BASE;

## 7. เสิร์ฟไฟล์เกม
แนะนำคัดลอก client ไป server/public แล้วใช้
app.use(express.static(path.join(__dirname, 'public')));

## 8. ทดสอบ
เปิด URL จากมือถือ/คอมอื่น Login แล้วแชทกัน
