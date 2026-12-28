# port ชั่วคราวของ macOS หมดระหว่างวัดความเร็ว

**อาการ**: `OSError: [Errno 49] Can't assign requested address` ตอนเริ่มวัดรอบถัดไป ทั้งที่ server เปิดอยู่

**สาเหตุ**: macOS มี port ชั่วคราว ~16,000 ช่อง และกักช่องที่ปิดแล้วไว้ (`TIME_WAIT`) การยิงแบบเปิด connection ใหม่ทุกคำขอ 30,000 ครั้งจึงใช้หมด

**วิธีแก้**: `bench/run.py` รอจน `TIME_WAIT` เหลือไม่เกิน 1,000 ก่อนเริ่ม (`wait_for_ports`) และจำกัดแบบ `close` ไว้รวม 12,000 ครั้งต่อการรัน
จะเพิ่ม `CLOSE_ROUNDS` หรือ `CLOSE_REQUESTS` ต้องให้ผลรวมต่ำกว่า 16,000

ตรวจล่าสุด 2026-12-28 · เกี่ยวกับ [`ab -k` ค้าง](ab-keepalive-hang.md)
