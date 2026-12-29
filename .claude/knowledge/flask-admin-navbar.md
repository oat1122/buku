# test_env_reverse_proxy_path ตกกับ Flask-Admin รุ่นใหม่

**อาการ**: `tests/test_views.py::test_env_reverse_proxy_path[/buku]` ตก ขึ้น `At index 0 diff: '/buku/' != '/'`

**สาเหตุ**: `navbar-brand` ใน `bootstrap4/admin/base.html` ของ Flask-Admin เปลี่ยนจาก `admin_view.admin.url` (ได้ `/`) เป็น `index.get_url(...)` (ได้ `/buku/`)
test ยังคาดว่าได้ `/` ส่วน `pyproject.toml` เขียนแค่ `Flask-Admin>=2.0.0` จึงได้รุ่นใหม่เสมอ ไม่เกี่ยวกับโค้ดของ fork

**วิธีแก้** (ยังไม่ได้ทำ): แก้ค่าที่ test คาด หรือจำกัดเวอร์ชันใน `pyproject.toml` กับ `bukuserver/requirements.txt` ให้ตรงกัน

ตรวจ 2026-12-29: 2.0.0 และ 2.1.0 ผ่าน · 2.2.2 ตก · 2.2.0 และ 2.2.1 ไม่ได้ลอง
