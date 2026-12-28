---
paths:
  - "**/*.blood"
  - "**/blood-lint.json"
  - "bukuserver-blood/**"
---
# Blood 0.0.23 — ตรวจ 2026-12-28 จาก `blood guide` ของตัวที่ติดตั้ง และ https://blood-lang.org/llms.txt

ภาษา pre-alpha แก้แบบไม่เข้ากันกับของเดิมได้ทุก release · ติดตั้งที่ `~/.blood/bin/blood` (ไม่ได้อยู่ใน PATH)
ไม่แน่ใจ syntax → `blood guide <หัวข้อ>` ของตัวที่ติดตั้ง (`packages` `style` `testing` `perf` `naming`) ห้ามเดาจาก Rust/Go
pin ด้วย `toolchain: "0.0.23"` ใน `package.blood` · ตัวล่าสุดคือ 0.0.25 จะเปลี่ยนต้องถามผู้ใช้ แล้ววัดใหม่ทุก endpoint

## ไฟล์และชื่อ
- manifest `package.blood` 1 ไฟล์ต่อ package · dependency ใส่ `Dep { name, source: .Blood, caps: [...] }`
- ชื่อ package มี `-` ไม่ได้ (`blood new` ปฏิเสธ แม้คู่มือบอกว่าได้) → `bukuserver_blood`
- ไฟล์ ฟังก์ชัน field เป็น snake_case · type และ variant เป็น UpperCamel · โฟลเดอร์แอปเป็น kebab-case
- ชื่อฟังก์ชันไม่ซ้ำชื่อ package (`csv.parse`) · ใช้คำเต็ม `Error` `Options` `Config` · เลี่ยง `*Service` `*Backend`
- test อยู่ข้างไฟล์ที่ทดสอบ ชื่อ `*_tests.blood` เขียน `test "ชื่อ" { ... }`

## คำสั่ง (รันบนเครื่องนี้)
- ระหว่างแก้: `blood check <path>` · `blood test <ไฟล์ที่แก้>` · ก่อนจบ: `blood lint`
- ไม่เจอคำสั่ง format ในเอกสาร ใช้ `blood lint --fix`
- `blood test` เป็น dev โดยปริยาย · `blood build` เป็น release โดยปริยาย · ไฟล์ที่ใช้วัดความเร็วต้องมาจาก `blood build`

## จุดที่เขียนผิดบ่อย
- ไม่ใส่ `pub`/`priv` = public → ของที่ใช้ภายในใส่ `priv` · ไม่ต้องมี `;` ท้ายบรรทัด · ไม่มีคอมเมนต์ `/* */`
- `let i: u64 = 0` แก้ค่าได้เลย ไม่มี `let mut` · แปลงชนิดด้วย `x.to_u64()` ไม่มี `as`
- `v[i]` เกินขอบแล้ว trap → ใช้ `get_view(i)` · ต่อ string ด้วย `"$a ${b.c}"` ไม่มี `+`
- error ประกาศหลัง return type: `fn f() -> T needs { S } fails { E }` ส่งต่อด้วย `?`
- `f()?.x() catch {}` ไม่ได้ → `f() ?? ค่าแทน` หรือ `try { } catch { }` · `err =>` พิมพ์ได้เมื่อเหลือ error ชนิดเดียว
- option: `o ?? ค่าแทน` · `let .Some(v) = x else { return }`
- ส่งค่าแบบมีชื่อได้เฉพาะ struct ตัวท้าย: `list("ab", offset: 5)`
- เจอ error แปลก ๆ → `.claude/knowledge/blood/INDEX.md` ก่อนลองเอง

## HTTP + SQLite
- `bukuserver-blood/` ใช้ `http.Exchange` (event loop) + `http.WorkerHandler` (งานช้า) ไม่ใช้ `http.App` · ตัวอย่างเต็มคือ `main.blood`
- route ใหม่ใส่ใน `api/routes.blood` (id 0–59) หรือ `web/routes.blood` (id 100+) ผ่าน `add_route()` เท่านั้น จะได้ path ใต้ reverse proxy ด้วย · คำขอที่อาจดึงหน้าเว็บต้องใช้ `SLOW`
- อ่าน/เขียนข้อมูลผ่าน service `Store` และ `Replies` เท่านั้น ห้ามเปิด `bsqlite` เองนอก `store/`
- เขียนลง SQLite ให้ commit ก่อนเสมอ แล้ว snapshot จะโหลดใหม่เองจากขนาดกับเวลาแก้ไขของ `.db` และ `-wal`
- ทุก regex จากผู้ใช้ผ่าน `compile_pattern()` · path segment ผ่าน `parse_id()` หรือ `read_segment()`
- server รับเฉพาะ 127.0.0.1 · crypto/TLS ยังไม่ผ่านการ audit ห้ามส่งข้อมูลลับหรือเปิดออกอินเทอร์เน็ต
