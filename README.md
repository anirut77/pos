# Smart POS Full-stack (Google Sheets)

สถาปัตยกรรมแบบ API-first:
- Frontend: `public/index.html`
- Backend API: `Express` (`/api/transactions`)
- Data source: Google Sheets ผ่าน Service Account

## Run
1. ติดตั้งแพ็กเกจ
   ```bash
   npm install
   ```
2. ตั้งค่า environment
   ```bash
   cp .env.example .env
   ```
3. แชร์ Google Sheet ให้ service account email
4. รันเซิร์ฟเวอร์
   ```bash
   npm run dev
   ```

## API
- `GET /api/transactions` ดึงรายการทั้งหมด
- `POST /api/transactions` เพิ่มรายการ
- `PUT /api/transactions/:index` แก้ไขตามลำดับแถว (0-based)
- `DELETE /api/transactions/:index` ลบตามลำดับแถว (0-based)
