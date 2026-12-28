# `GET /api/bookmarks/<id>` — 2026-12-28

**สรุป**: endpoint นี้ชุด Blood รับได้ ~85,000 req/s ชุด Python รับได้ ~3,000 req/s ต่างกันประมาณ **29 เท่า** ทั้งที่ข้อมูล 1,000 และ 10,000 รายการ
ใช้ RAM น้อยกว่าประมาณ 10 เท่า ทั้งสองฝั่งใช้ CPU ราว 1 core

## สภาพแวดล้อม
- เครื่อง: Apple M4 (4P + 6E core), RAM 16 GB, macOS 27.0, เสียบไฟ · load ก่อนวัด 2.4–2.7
- Blood 0.0.23 (`#d1b78d0b`), `blood build` แบบ release · `http`, `sql.sqlite` ของ tag v0.0.23
- Python 3.13.16 · Flask 3.1.3 · Werkzeug 3.1.9 · SQLite 3.53.1 · gunicorn 27.0.1 `-w 1 -k gthread --threads 1`
  (ลอง 1, 4, 8 thread แล้ว 1 เร็วสุด)
- ตัวยิง: `bench/load.c` 8 connection, id สุ่ม ตรวจ status 200 และความยาว body ทุกคำตอบ
- commit ฐาน `e1f97bd` (โค้ด Blood และ `bench/` ยังไม่ได้ commit) · ข้อมูลปลอมจาก `bench/seed_db.py` (seed 42)
- คำสั่ง: `cd bench && python3 run.py bookmark 1000` แล้ว `python3 run.py bookmark 10000` (ตอนวัดจริงยังไม่มีคำว่า `bookmark` และมี Python แบบ WAL ด้วย) · ข้อมูลดิบ: `2026-12-28-bookmark-by-id.json`

## เทียบคำตอบ
ตรงกัน 212/213 เคส · ความต่างที่ยอมรับ 1 เคส: id `99999999999999999999` Python ตอบ 500 (`OverflowError` จาก sqlite3) Blood ตอบ 404
path ที่ไม่ใช่ตัวเลขเทียบเฉพาะ status 404 เพราะ Flask ตอบเป็นหน้า HTML

## ผล — keep-alive (ค่ากลางจาก 10 รอบ รอบละ 1.2 วินาที สลับลำดับ, ในวงเล็บคือต่ำสุด–สูงสุด)
| ข้อมูล | ชุด | journal | req/s | p50 ms | p99 ms | CPU µs/คำขอ | RAM MB | error |
|---|---|---|---|---|---|---|---|---|
| 1,000 | Python | delete | 2,912 (2,457–2,972) | 2.70 | 3.45 | 379 | 99 | 0 |
| 1,000 | Python | WAL | 2,995 (1,854–3,152) | 2.62 | 3.49 | 371 | 91 | 0 |
| 1,000 | Blood | WAL | 84,329 (74,985–88,154) | 0.081 | 0.216 | 11.6 | 7 | 0 |
| 10,000 | Python | delete | 3,048 (2,974–3,098) | 2.59 | 3.08 | 356 | 104 | 0 |
| 10,000 | Python | WAL | 3,126 (3,060–3,198) | 2.53 | 3.01 | 342 | 104 | 0 |
| 10,000 | Blood | WAL | 86,773 (81,864–88,586) | 0.081 | 0.168 | 11.5 | 10 | 0 |

RAM คือค่าหลังวัดเสร็จ รวม process แม่กับ worker ของ gunicorn ไม่ใช่ค่าสูงสุด

## ผล — เปิด connection ใหม่ทุกคำขอ (5 รอบ รอบละ 1,200 คำขอ)
| ข้อมูล | Python req/s | Blood req/s | error |
|---|---|---|---|
| 1,000 | 2,741 (2,706–2,844) | 30,020 (27,584–53,103) | 0 |
| 10,000 | 2,800 (2,745–2,854) | 28,610 (27,820–53,196) | 0 |

ฝั่ง Blood แกว่งเกือบ 2 เท่าและแต่ละรอบสั้นแค่ ~0.04 วินาที ใช้ได้แค่บอกว่า "เร็วกว่าราว 10 เท่าขึ้นไป"

เวลาเปิด server จนตอบคำขอแรก (3 ครั้ง): Python ~530 ms · Blood ~60 ms แต่มี 1 ครั้งที่ใช้ 1,026 ms

## ปัญหาที่เจอ
| ปัญหา | ข้อความ error จริง | สาเหตุ | วิธีแก้ / สถานะ |
|---|---|---|---|
| ตั้งชื่อ package มี `-` ไม่ได้ | `invalid Blood package name 'bukuserver-blood'` | `blood new` รับแค่ตัวอักษร ตัวเลข `_` `.` แต่ `blood guide packages` บอกว่าใช้ `-` ได้ | ใช้ `bukuserver_blood` ชื่อโฟลเดอร์คงเดิม |
| ใช้ `f()?.x() catch {}` ไม่ได้ | `type_mismatch: ? needs a call that can fail` | `catch` จับได้เฉพาะ call ที่อยู่ติดกัน | ใช้ `??` หรือ `try { } catch { }` |
| พิมพ์ error รวมหลายชนิดไม่ได้ | `a catch-all arm that covers several error types can only ignore the error or raise it again` | `err =>` ที่เหลือหลายชนิดไม่มี type เดียว | แยก arm หรือแยกฟังก์ชันให้เหลือชนิดเดียว |
| id ที่ encode มา (`%31`) ได้ 404 | ไม่มี error `compare.py` จับได้ | `req.param()` คืนค่าดิบ ไม่ decode ให้ | ใช้ `std.url.decode_segment` และเพิ่ม test แล้ว |
| `ab -k` ค้างกับ Blood | `apr_pollset_poll: The timeout specified has expired (70007)` | ยังไม่พิสูจน์ ([รายละเอียด](../../.claude/knowledge/ab-keepalive-hang.md)) | เขียน `bench/load.c` ที่ใช้ HTTP/1.1 แทน |
| ตัวยิงนับ Python เป็น error 25–40% | ไม่มี | บั๊กใน `load.c` เอง: gunicorn ส่ง header กับ body แยกกัน แล้ว body ทับ header ก่อนเช็ก status | แก้แล้ว ทิ้งตัวเลขชุดนั้น |
| วัดรอบสองไม่ได้ | `[Errno 49] Can't assign requested address` | port ชั่วคราวหมด ([รายละเอียด](../../.claude/knowledge/macos-port-exhaustion.md)) | ลดจำนวน connection และรอ port คืนใน `run.py` |
| Blood เปิดช้า 1 ครั้งจาก 3 | ไม่มี | **ยังไม่รู้** | เปิดซ้ำอีก 30 ครั้งในรอบถัดมาไม่เจออีก |
| Python ตอบ 500 เมื่อ id ใหญ่เกิน 64 บิต | `OverflowError: Python int too large to convert to SQLite INTEGER` | บั๊กเดิมของ upstream ใน `bukuserver` | ไม่ได้แก้ เพราะเป็นตัวอ้างอิง |

## ข้อจำกัดของผลรอบนี้
- เทียบทั้งชุด (Blood + `http` + `bsqlite`) กับ (Python + Flask + gunicorn + SQLite ภาษา C) ไม่ใช่ความเร็วของภาษาล้วน ๆ
- ชุด 1,000 รายการแกว่งเกินเกณฑ์ 10% ทั้งสองฝั่ง แต่รอบก่อนหน้าที่วัดแบบเดียวกันได้ 3,038 กับ 87,574 req/s (29 เท่า) ตรงกัน
- ตัวยิงกับ server อยู่เครื่องเดียวกัน และ macOS กำหนด core ให้ process ไม่ได้
- ฝั่งละ 1 process ถ้าใช้จริง Python เพิ่ม worker ได้ ส่วน Blood ยังไม่ได้ลองหลาย core

## ทำต่อ
- `GET /api/bookmarks` (อ่านทั้งตาราง) → [วัดแล้ว](2026-12-28-bookmarks-list.md)
