# แผนที่ความรู้

ค้นก่อนลงมือ: `rg -il "<คำจาก error>" .claude/knowledge`

## วัดความเร็ว
- [`ab -k` ค้าง](ab-keepalive-hang.md) — `apr_pollset_poll ... (70007)` เมื่อยิง server ของ Blood
- [port ชั่วคราวหมด](macos-port-exhaustion.md) — `[Errno 49] Can't assign requested address`

## ภาษา Blood
- [สารบัญ](blood/INDEX.md) — error ของ layer, syntax, regex ไม่เหมือน Python, router

## ต้องรู้ทุกงาน
- [prompt เจอ EOF](prompt-eof.md) — `EOFError` เมื่อ stdin ไม่ใช่ TTY, test ที่ติด prompt

## test ฝั่ง Python
- [Flask-Admin รุ่นใหม่](flask-admin-navbar.md) — `test_env_reverse_proxy_path` ตก `'/buku/' != '/'`
