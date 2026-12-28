# ข้อจำกัดของ http router

- **`RouteConflict.AmbiguousParam`** ตอนเปิด server (`the server could not be set up`): param ตำแหน่งเดียวกันคนละชื่อ
  (`/{id}` กับ `/{first}/{last}`) → ใช้ชื่อเดียวกัน · test `api/routes_tests.blood` จับไว้แล้ว
- **404 เมื่อ segment ลงท้ายด้วยจุดหรือช่องว่าง** เช่น `/api/tags/etc.` → router ไม่รับ จึงมี `route_of()` ใน `api/routes.blood`
- `%2F` ใน path ได้ 400 · path ไม่ถูก normalize (`//api/tags`, `/api/%74ags` ได้ 404)
- `req.param(0)` ไม่ถอด `%xx` ให้
- **คำขอช้าทำให้ทั้ง server ค้าง** (วัดได้ 2,712 ms) เพราะทำงานบน event loop เดียว
  → ลงทะเบียนด้วย `b.add_with_plan(method, path, id, SLOW)` ให้ไปทำบน `http.WorkerHandler` (เหลือไม่เกิน 1.7 ms)

ตรวจ 2026-12-28 กับ 0.0.23
