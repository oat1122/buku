# test_env_reverse_proxy_path ตกกับ Flask-Admin 2.2.2

**อาการ**: `tests/test_views.py::test_env_reverse_proxy_path[/buku]` ตก ขึ้น `At index 0 diff: '/buku/' != '/'`

**สาเหตุ**: `navbar-brand` ใน `bootstrap4/admin/base.html` ของ Flask-Admin เปลี่ยนจาก `admin_view.admin.url` (ได้ `/`) เป็น `index.get_url(...)` (ได้ `/buku/`)
`pyproject.toml` เขียนแค่ `Flask-Admin>=2.0.0` จึงได้รุ่นใหม่เสมอ ไม่เกี่ยวกับโค้ดของ fork

**วิธีแก้**: test รับลิงก์ของ brand ได้ทั้งสองแบบ จึงไม่ต้องจำกัดเวอร์ชัน · branch ที่ยังไม่มีการแก้นี้จะตกเหมือนเดิม

ตรวจ 2026-12-29: test เดิมผ่านกับ 2.0.0, 2.1.0, 2.2.0, 2.2.1 และตกกับ 2.2.2
