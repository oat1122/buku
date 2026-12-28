---
name: blood-bench
description: ขั้นตอนแก้ server ภาษา Blood ที่ทำงานแทน bukuserver, เทียบคำตอบกับ Python, วัดความเร็ว แล้วเขียนผลกับปัญหาที่เจอ. ใช้เมื่อ "พอร์ต endpoint", "เขียน Blood", "วัดความเร็ว", "benchmark", "เทียบกับ Python", "เขียนผลทดสอบ".
---

# แก้ → เทียบคำตอบ → วัด → เขียนผล

กฎภาษาอยู่ที่ `.claude/rules/blood.md`

## 0. เตรียมเครื่อง (เครื่องนี้ ไม่ใช้ Colab — user 2026-12-28)

1. Blood 0.0.23 ลงแล้วที่ `~/.blood` · จะเปลี่ยนเวอร์ชันต้องถามผู้ใช้ก่อน
2. เครื่องเคยค้างเพราะงานหนัก: รันทีละอย่าง ดู `uptime` ก่อนวัด ถ้า load เกิน 4 ให้รอ
3. จด `blood --version` ลงผลทุกรอบ
4. ฝั่ง Python: `pip install '.[server]' gunicorn` แบบเดียวกับ `Dockerfile`

## 1. แก้โค้ด

`bukuserver-blood/` ทำงานแทน `bukuserver/` ครบทั้ง REST API และหน้าเว็บแล้ว
ห้ามแก้ `buku.py` กับ `bukuserver/` เพื่อช่วยให้ผลออกมาดี เพราะเป็นตัวอ้างอิง

- พฤติกรรมอ้างอิง: `bukuserver/api.py` `response.py` `forms.py` `views.py` และ `buku.py` · เคส: `tests/test_server.py`
- บั๊กของ Python ให้ลอกตาม ยกเว้นที่ตกลงกันแล้วใน `bench/cases/known.py`
- ก่อนไปต่อ: `blood check .` → `blood test <ไฟล์ที่แก้>` → `blood lint` → `blood build -o ../bench/work/bukuserver_blood`

## 2. เทียบคำตอบก่อนวัด

```bash
cd bench
python3 compare.py tags tag-writes          # เลือกกลุ่ม ไม่ใส่ = ทุกกลุ่ม
python3 compare.py --self-check tags        # Python เทียบ Python ใช้ตรวจตัวเคสเอง
BENCH_PORT=5003 python3 compare.py search & # คนละ port รันพร้อมกันได้ (ใช้ port +0 +1 +8)
python3 crash.py 30                         # kill -9 ระหว่างเขียน แล้วตรวจไฟล์ด้วย sqlite3 จริง
.venv/bin/python shared.py 15               # buku กับ server เขียนไฟล์เดียวกันพร้อมกัน
python3 live.py 20                          # หน้าเว็บ 20 หน้ารู้การแก้จาก API และ buku ภายในกี่ ms
```

- เทียบ status, `Location`, JSON และ**ข้อมูลในตารางหลังจบกลุ่ม** · เคสอยู่ที่ `bench/cases/`
- **ต่างแม้เคสเดียว = ห้ามวัด** แก้ก่อน หรือเพิ่มกฎใน `bench/cases/known.py` พร้อมเหตุผล
- `python3 soak.py 5 1000` อ่าน เขียน และค้นปนกัน 5 นาที ดู RAM กับ error
- ตัวเทียบไม่ครอบ HTML ของหน้าเว็บ, CSRF, HTTPS → หน้าเว็บต้องเปิดดูในเบราว์เซอร์เทียบกับของเดิม

## 3. วัด

```bash
cd bench
uv venv --python 3.13 .venv && VIRTUAL_ENV=$PWD/.venv uv pip install '..[server]' gunicorn   # ครั้งแรก แล้วลบ ../build กับ ../buku.egg-info
mkdir -p work && clang -O2 -Wall -Wextra -o work/load load.c
for n in 1000 10000; do python3 seed_db.py work/seed-$n.db $n; done
python3 run.py bookmark 1000   # endpoint แล้วจำนวนรายการ ~1 นาทีต่อครั้ง ห้ามรันพร้อมกันหรือระหว่าง build
```

- endpoint ที่วัดได้: ดู `ENDPOINTS` ใน `run.py` · `mixed` คืออ่าน 20 ต่อเขียน 1
- `run.py` เทียบคำตอบก่อนวัด อุ่นเครื่อง สลับลำดับ A-B / B-A 10 รอบ เก็บ req/s, p50, p99, error, RAM, CPU ต่อคำขอ, เวลาเปิด
- ข้อมูลสุ่มจาก seed คงที่ ห้ามใช้ bookmark จริง · แต่ละฝั่งใช้สำเนา DB ของตัวเอง
- Blood เปลี่ยน DB เป็น WAL แต่ Python ใช้ delete ตามเดิม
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
และบอกทุกครั้งว่าส่วนใหญ่เร็วเพราะ Blood เก็บตารางกับ JSON ไว้ในหน่วยความจำ ส่วน Python อ่าน SQLite ใหม่ทุกคำขอ
