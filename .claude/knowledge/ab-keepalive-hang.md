# `ab -k` ค้างกับ server ของ Blood

**อาการ**: `apr_pollset_poll: The timeout specified has expired (70007)` เมื่อยิง `ab -k` ใส่ `http.serve` ของ Blood 0.0.23 ถ้าไม่ใส่ `-k` ใช้ได้ปกติ

**สาเหตุ**: ยังไม่พิสูจน์ คาดว่าเพราะ `ab` ใช้ HTTP/1.0 แล้วสองฝั่งตกลงเรื่อง keep-alive ไม่ตรงกัน

**วิธีแก้**: วัดด้วย `bench/load.c` ซึ่งใช้ HTTP/1.1

ตรวจล่าสุด 2026-12-28 · เกี่ยวกับ [port ชั่วคราวหมด](macos-port-exhaustion.md)
