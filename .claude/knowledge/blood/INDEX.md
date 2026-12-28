# Blood

- [error ของ service และ layer](layer-errors.md) — `layer_service_mismatch`, `service_wiring`, `linear_not_consumed`, `layer_step`
- [error ตอนเขียนโค้ดทั่วไป](syntax-errors.md) — `view_escapes`, `type_mismatch` หลัง `with`, `non_exhaustive_match`
- [regex ไม่เหมือน Python](regex-vs-python.md) — `\w` `\b` นับสระไทย, `$` ก่อนขึ้นบรรทัดใหม่, `a**` ผ่าน
- [ข้อจำกัดของ http router](router-limits.md) — `AmbiguousParam`, 404 เมื่อ path ลงท้ายด้วยจุดหรือช่องว่าง, คำขอช้าค้างทั้ง server
- [build ในเครื่องใหม่ไม่ผ่าน](pkg-fetch.md) — `official dependency ... cannot be verified`, ต้อง `blood pkg fetch` ก่อน
