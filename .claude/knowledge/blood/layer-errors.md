# error ของ service และ layer

| อาการ | วิธีแก้ |
|---|---|
| `layer_service_mismatch … a worker cannot forward` | ประกาศ service นั้นเป็น `shareable` |
| `service_wiring … http.WorkerLane` (หรือ `SseHub` `PipeLane` `Ticker`) | ใส่ layer `.None` ของตัวนั้นใน `provide` ที่ `main` |
| `unsupported construct: layer_step` ใน test | เป็น error ตามหลัง ให้แก้ error ตัวแรกก่อน · ขั้น `let` ใน layer เรียกได้แค่ฟังก์ชันที่ส่งค่าง่าย ๆ และใช้ `provide` ไม่ได้ |
| `cannot_mutate_immutable_borrow` ใน layer | เก็บ state ใน `std.sync.Mutex` แล้วใช้ `mutex.with { mut v => … }` |
| `linear_not_consumed` ที่ `fork { … }` | `let t = fork { … }` แล้ว `defer std.tasks.Task.join_ok(move t)` |
| `linear_not_consumed` ที่ `BoundServer` | เรียก `bind` หลังทุกคำสั่งที่ fail ได้ |
| `bsqlite exceeds its package.blood edge` | ใส่ `bsqlite` เป็น dependency ตรง ไม่ผ่าน `sql.sqlite` |
| `worker_violation: the worker reaches an extern service not declared shareable` | อ่านค่านั้นก่อน `provide` แล้วส่งเป็นค่า |
| `ambiguous_provider`, `cannot pin … to a bundle` | ใช้ layer เดี่ยว เช่น `std.sys.SystemFs` แทน `std.sys.Host` |
| `service_wiring` เมื่อ layer เรียก service ของตัวเอง | แยกเป็นฟังก์ชันธรรมดา แล้วเรียกใน `held.with` |

- layer ที่รับค่า (`LiveStore(file)`) ใส่ใน `provide` ตรง ๆ ใส่ใน `bundle` ไม่ได้
- ใช้ `std.sys.Env` ใน layer ไม่ได้ → อ่านค่าใน `main` แล้วส่งเป็นค่าให้ layer
- trap ครั้งเดียว server ดับทั้งตัว → ค่าจากคำขอใช้ `get_view` และ `checked_add`

ไฟล์: `bukuserver-blood/main.blood`, `bukuserver-blood/store/live.blood` · ตรวจ 2026-12-28 กับ 0.0.23
