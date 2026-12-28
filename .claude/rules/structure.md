# โครงสร้าง

## แผนที่โดเมน
- CLI, ฐานข้อมูล, import/export, ดึงหน้าเว็บ, prompt → `buku.py` (class `BukuDb` เป็นแกน)
- เว็บ UI และ REST API → `bukuserver/` (`server.py` `views.py` `api.py` `forms.py` `filters.py`)
- หน้าเว็บ → `bukuserver/templates/bukuserver/` · JS/CSS → `bukuserver/static/bukuserver/`
- server ภาษา Blood ทั้ง API และหน้าเว็บแบบเดิม → `bukuserver-blood/` (กฎอยู่ใน `.claude/rules/blood.md`)
- หน้าเว็บ React + Vite → `bukuserver-blood/ui/src/` แบ่งตาม `bookmark/` `tag/` `live/` (อัปเดตสด) กฎหน้าตาอยู่ใน `.claude/rules/ui.md` · `bukuserver-blood/static/app/` คือผล build ห้ามแก้มือ
- ผลวัดความเร็ว → `bench/results/`
- ภาพของ `README.md` ที่ราก → `bukuserver-blood/readme/` (SVG ขยับด้วย CSS, GIF อัดจากหน้าจริง) ส่วนล่างของไฟล์เป็น README ของ upstream ห้ามแก้
- เอกสาร Swagger → `bukuserver/apidocs/` · คำแปล → `bukuserver/translations/`
- test → `tests/` · เอกสาร → `docs/source/`, `README.md`, man page `buku.1` · deploy → `Dockerfile`, `docker-compose/`

## ค้นก่อนเขียนใหม่
- `buku.py`: `read_in()` (prompt), `parse_tags()` / `prep_tag_search()` (tag), `fetch_data()` (ดึงหน้าเว็บ)
- `tests/util.py`: `mock_http`, `mock_fetch`, `_add_rec`, `_tagset`
- `bukuserver/util.py`, `bukuserver/response.py`: ของใช้ร่วมฝั่งเว็บ

## ตัวอย่าง
- ✅ ถาม y/n ด้วย `read_in()` · ❌ เรียก `input()` ตรง ๆ
- ✅ test เพิ่ม record ด้วย `_add_rec()` จาก `tests/util.py` · ❌ `db.add_rec()` ที่ยิง network จริง
- ✅ เทสต์ของ import/export อยู่ใน `tests/test_buku.py` หรือ `tests/test_bukuDb.py` ตามฟังก์ชันเดิม

## ข้อยกเว้นจากกฎ global
- `buku.py` เป็นไฟล์ใหญ่ไฟล์เดียวตาม upstream: โค้ด CLI/DB ใหม่อยู่ในไฟล์นี้ ไม่แยก
- `tests/` แยกจากโค้ด และชื่อไฟล์ตามชื่อ module/class (`tests/test_bukuDb.py`, `tests/test_BukuCrypt.py`)
