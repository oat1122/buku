# regex ไม่เหมือน Python

**อาการ**: ค้นด้วย `regex=true` ได้ผลต่างจาก `re` ของ Python โดยไม่มี error

**สาเหตุ** (พิสูจน์ด้วย `pattern_tests.blood`): package `regex` รับ syntax กว้างกว่า และนิยามคำไม่ตรงกัน
- `\w` กับ `\b` นับสระและวรรณยุกต์ไทย (Mn) เป็นตัวอักษร แต่ `str.isalnum()` ไม่นับ
- `\s` ไม่รวม `\x1c`–`\x1f` · `$` ไม่ match ก่อน `\n` ตัวสุดท้าย · `*+` ถูกอ่านเป็นซ้ำสองชั้น
- `a**`, `\p{L}`, `(?<n>a)`, `a(?i)b` ผ่าน แต่ Python ปฏิเสธ

**วิธีแก้**
- `store/search/unicode.blood` สร้างตารางตัวอักษรตาม Python แล้วส่งให้ `regex.Matcher.compile_with_unicode`
- `store/search/dialect.blood` แปลง syntax ก่อน compile และปฏิเสธสิ่งที่ Python ปฏิเสธ
- lookaround, backreference, `*+` ใช้ `regex.compile_pcre_with` ซึ่งใส่ตารางเองไม่ได้ จึงเขียน `\w` `\b` เป็นรูปเต็ม
  ตรงนี้ตัว `ı` `İ` ของตุรกียังไม่เท่ากับ `i` เหมือน Python
- ไม่มีคู่เทียบ (`\N{…}`, `(?a:…)`, `(?(1)…)`) → ตอบ 422 พร้อมบอกว่าไม่รองรับ

ตรวจ 2026-12-28 กับ Blood 0.0.23, Python 3.13.16
