# prompt เจอ EOF เมื่อ stdin ไม่ใช่ TTY

**อาการ**: `EOFError` traceback ตอนถาม y/n เมื่อรันจาก script, cron หรือ `--nostdin` (jarun/buku#937)

**สาเหตุ**: เรียก `input()` ตรง ๆ โดยไม่จับ EOF · `buku -u --title ...` กระทบหนัก เพราะ `--tacit` ข้ามคำถาม update-all ไม่ได้

**วิธีแก้**: ถามผ่าน `read_in()` ใน `buku.py` ซึ่งคืน `None` เมื่อ EOF (นับเป็น "ไม่")
- ห้าม `print()` ตอน EOF เพราะจะมีบรรทัดว่างหลุดเข้า stdout ของ pipe (test `test_read_in_returns_none_on_eof`)
- ยังมี `input('\nselect: ')` ตรง ๆ ตอนเลือก tag ที่คล้ายกันใน `buku.py` (อ่านจากโค้ด ยังไม่ได้ลองให้พัง)
- test ที่ผ่านทางมี prompt ต้อง mock `builtins.input` (commit 59b2a60 แก้ `tests/test_bukuDb.py` แบบนี้)

ตรวจล่าสุด 2026-12-28 · commit 8253948, 9b1e958, 59b2a60
