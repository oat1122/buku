# build ในเครื่องใหม่ไม่ผ่าน

**อาการ**: `error: package.lock: official dependency bsqlite path cannot be verified against repository workspace.blood; run blood pkg fetch` ทั้งที่เครื่องเดิม build ผ่าน

**สาเหตุ**: package ใน `package.lock` เก็บไว้ที่ `~/.cache/blood` ของแต่ละเครื่อง ไม่ได้มากับ repo เครื่องที่เคยดึงแล้วจึงไม่เห็นปัญหา

**วิธีแก้**: สั่ง `~/.blood/bin/blood pkg fetch` ใน `bukuserver-blood/` ครั้งเดียวก่อน build

ลองคำสั่งใน README ให้เหมือนเครื่องใหม่: clone ใหม่ แล้วตั้ง `HOME` เป็นโฟลเดอร์เปล่าที่มีแค่ลิงก์ไป `~/.blood`

ตรวจล่าสุด 2026-12-28 · Blood 0.0.23 · เกี่ยวกับ `README.md` และ `bukuserver-blood/README.md`
