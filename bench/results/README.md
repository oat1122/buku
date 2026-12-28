# ผลวัดความเร็ว Blood เทียบ Python

ใหม่สุดอยู่บน · วิธีวัดและแบบฟอร์ม: `.claude/skills/blood-bench/SKILL.md`
"ต่างกัน" = req/s ของชุด Blood ÷ ชุด Python ที่ข้อมูล 10,000 รายการ

| วันที่ | endpoint | Blood | Python req/s | Blood req/s | ต่างกัน | ปัญหาหลัก | รายละเอียด |
|---|---|---|---|---|---|---|---|
| 2026-12-28 | `GET /api/bookmarks` | 0.0.23 | 47 | 135 | 2.8 เท่า | ไฟล์ release ไม่มี symbol | [ผล](2026-12-28-bookmarks-list.md) |
| 2026-12-28 | `GET /api/bookmarks/<id>` | 0.0.23 | 3,048 | 86,773 | 28.5 เท่า | `ab -k` ค้าง, port หมด | [ผล](2026-12-28-bookmark-by-id.md) |
