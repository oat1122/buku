# error ตอนเขียนโค้ดทั่วไป

| อาการ | วิธีแก้ |
|---|---|
| `type_mismatch` ที่ `mutex.with { … }?` | `with` ส่ง error ต่อเองแล้ว ลบ `?` ท้ายออก |
| `view_escapes` | เก็บเป็นค่าของตัวเองก่อน: `v[a..b].to_vec()`, `s[a..b].clone()` หรือ `w.clone()` ใน `for` |
| `non_exhaustive_match` ที่ `catch` | เขียนให้ครบทุก error หรือ `let r = try f()` · `catch { _ => … }` ผ่าน แต่ `blood lint` เตือน `silent_catch` |
| `duplicate_definition` ของ `priv fn` | `priv` ใช้ชื่อร่วมกันทั้ง namespace ข้ามไฟล์ → เปลี่ยนชื่อ |
| `untyped_literal` ที่ `[-1, 0]` | ใส่ชนิดที่ตัวแรก `[-1i64, 0]` |
| `\$ is not an escape` | ใน string เขียน `$$` |
| `std.text.Char` จาก `u32` | `std.text.Char.check(x)` ได้ `Option` (surrogate ไม่ใช่ `Char`) |
| `unsupported_type … labeled call argument` | ส่ง argument ตามตำแหน่ง |
| `closure parameter 1 expects move` | `{ move row => … }` |
| `expected std.Vec<str>, found [str; 2]` | เติม `.to_vec()` |
| `refused … raw memory answers only a program run` ตอน `blood test` | test ใช้ `Tasks.Deterministic` จึงรันบน VM → ใช้ `std.tasks.PoolTasks` · ดูช่อง `refused=` ทุกครั้ง เพราะแปลว่าไม่ได้รัน |

- `Vec.get`, `find`, `rfind` fail ด้วย `NotFound` · `get_view` ได้ `Option`
- `str` ไม่มี `.bytes()` `.to_lower_ascii` → `s.byte(i)`, `std.bytes.of_str(s)`, `.lower()`
- `..base` ใน struct literal ย้าย field ออกจาก `base`
- test ที่ใช้ไฟล์: `provide { std.sys.Host }`, `std.test.TempDir.new()`, `defer std.test.TempDir.close_quiet(move dir)`
- `assert a == b` ไม่บอกค่าที่ต่าง → `std.test.assert_eq_str("", std.text.show(got), "…")`

ตรวจ 2026-12-28 กับ 0.0.23
