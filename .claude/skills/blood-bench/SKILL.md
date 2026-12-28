---
name: blood-bench
description: ขั้นตอนพอร์ต REST API ของ bukuserver ไปเป็นภาษา Blood ทีละ endpoint, วัดความเร็วเทียบกับ Python แล้วเขียนผลกับปัญหาที่เจอ. ใช้เมื่อ "พอร์ต endpoint", "เขียน Blood", "วัดความเร็ว", "benchmark", "เทียบกับ Python", "เขียนผลทดสอบ".
---

# พอร์ต → เทียบคำตอบ → วัด → เขียนผล

ทำทีละ endpoint จนครบ 4 ขั้น แล้วค่อยขึ้นตัวถัดไป กฎภาษาอยู่ที่ `.claude/rules/blood.md`

## 0. เตรียมเครื่อง (เครื่องนี้ ไม่ใช้ Colab — user 2026-12-28)

1. Blood 0.0.23 ลงแล้วที่ `~/.blood` · จะเปลี่ยนเวอร์ชันต้องถามผู้ใช้ก่อน
2. เครื่องเคยค้างเพราะงานหนัก: รันทีละอย่าง ดู `uptime` ก่อนวัด ถ้า load เกิน 4 ให้รอ
3. จด `blood --version` ลงผลทุกรอบ
4. ฝั่ง Python: `pip install '.[server]' gunicorn` แบบเดียวกับ `Dockerfile`

## 1. พอร์ต

โค้ดอยู่ที่ `bukuserver-blood/` ห้ามแก้ `buku.py` กับ `bukuserver/` เพื่อช่วยให้ผลออกมาดี เพราะเป็นตัวอ้างอิง

| ลำดับ | endpoint | วัดอะไร |
|---|---|---|
| 1 ✔ | `GET /api/bookmarks/<id>` | HTTP + query แถวเดียว |
| 2 ✔ | `GET /api/bookmarks` (ยังไม่รองรับ `order`) | อ่านทั้งตาราง + JSON ก้อนใหญ่ |
| 3 | `GET /api/tags` | รวมและเรียง tag ในโค้ด |
| 4 | `POST /api/bookmarks` ส่ง `"fetch": false` | เขียนลงดิสก์ |
| 5 | `GET /api/bookmarks/search` | ค้นหา |

- พฤติกรรมอ้างอิง: `bukuserver/api.py`, `bukuserver/response.py`, `bukuserver/forms.py` · เคสทดสอบ: `tests/test_server.py`
- **ข้อ 5 ติดแน่**: การค้นปกติใน `buku.py` ใช้ `REGEXP` ที่ลงทะเบียนจาก Python แต่ `bsqlite` ไม่รองรับ `REGEXP`
  ต้องกรองในโค้ดด้วย package `regex` แทน และเขียนในผลว่า SQL สองฝั่งไม่เหมือนกัน
- ไม่พอร์ต `refresh`, `fetch_data`, `network_handle` เพราะเวลาขึ้นกับเน็ต ไม่ใช่ภาษา

## 2. เทียบคำตอบก่อนวัด

ยิงคำขอชุดเดียวกันทั้งสองฝั่ง รวมเคส id ที่ไม่มีและ input ผิด เทียบ status code กับ JSON ที่ parse แล้ว
**ไม่ตรงแม้เคสเดียว = ห้ามวัด** แก้ก่อน หรือจดเป็นความต่างที่ยอมรับพร้อมเหตุผล

## 3. วัด

```bash
cd bench
uv venv --python 3.13 .venv && VIRTUAL_ENV=$PWD/.venv uv pip install '..[server]' gunicorn   # ครั้งแรก แล้วลบ ../build กับ ../buku.egg-info
mkdir -p work && clang -O2 -Wall -o work/load load.c
for n in 1000 10000; do .venv/bin/python seed_db.py work/seed-$n.db $n; done
(cd ../bukuserver-blood && ~/.blood/bin/blood build -o ../bench/work/bukuserver_blood)
python3 run.py bookmark 1000   # endpoint แล้วจำนวนรายการ ~1 นาทีต่อครั้ง ห้ามรันพร้อมกัน
```

- `run.py` เทียบคำตอบก่อนวัด อุ่นเครื่อง สลับลำดับ A-B / B-A 10 รอบ เก็บ req/s, p50, p99, error, RAM, CPU ต่อคำขอ, เวลาเปิด
  endpoint ใหม่: เพิ่ม path กับวินาทีต่อรอบใน `ENDPOINTS` ของ `run.py` และเคสใน `compare.py`
- ข้อมูลสุ่มจาก seed คงที่ ห้ามใช้ bookmark จริง · แต่ละฝั่งใช้สำเนา DB ของตัวเอง
- `sql.sqlite.Open` เปลี่ยน DB เป็น WAL แต่ Python ใช้ delete ตามเดิม (วัดแล้วต่างกัน ~3% สำหรับงานอ่าน งานเขียนต้องวัดใหม่)
- Python ใช้ gunicorn 1 worker 1 thread ห้ามเทียบกับ `bukuserver run` ซึ่งเป็น dev server
- มี error แม้ครั้งเดียว → หาสาเหตุก่อน อาจเป็นบั๊กของตัวยิงเอง · แกว่งเกิน 10% → วัดซ้ำแล้วรายงานทั้งสองรอบ ห้ามเลือกรอบที่สวย

## 4. เขียนผลและปัญหา — ทำทุกครั้งที่ทดสอบเสร็จ ไม่ต้องรอสั่ง

รอบที่พัง build ไม่ผ่าน หรือวัดไม่ได้ ก็ต้องเขียน

1. คัดลอก `.claude/skills/blood-bench/result-template.md` ไปเป็น `bench/results/YYYY-MM-DD-<endpoint>.md` แล้วเติมให้ครบ
   ช่องที่ไม่ได้วัดเขียนว่า "ไม่ได้วัด" ห้ามประมาณ
2. เพิ่ม 1 แถวใน `bench/results/README.md`
3. ปัญหาทุกข้อลงในหัวข้อ "ปัญหาที่เจอ" ของไฟล์ผล ข้อที่จะเจอซ้ำได้ (syntax, compiler, library, เครื่องมือวัด)
   ให้เปิดหน้าใน `.claude/knowledge/` ตามกฎ global แล้วลิงก์จากไฟล์ผล
4. เอกสาร Blood ผิดจากที่รันจริง → แก้ `.claude/rules/blood.md` ทันที และลบคำว่า "ยังไม่ได้รัน" ออกจากส่วนที่รันแล้ว
5. ปิด server ทั้งสองฝั่งที่เปิดเอง

**สรุปได้แค่ไหน**: ตัวเลขนี้เทียบทั้งชุด (Blood + `http` + SQLite ที่เขียนด้วย Blood) กับ (Python + Flask + gunicorn + SQLite ภาษา C)
ห้ามเขียนว่า "ภาษา Blood เร็วกว่า Python X เท่า" ให้เขียนว่า "endpoint นี้ชุด Blood เร็วกว่า X เท่า"
