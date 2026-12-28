# bukuserver ภาษา Blood

server ตัวเดียวที่ทำงานแทน `bukuserver/` ได้ทั้ง REST API และหน้าเว็บ ใช้ไฟล์ฐานข้อมูลเดียวกับคำสั่ง `buku`
หน้าแรกเป็น React + Vite ที่คุยกับ REST API ส่วนหน้าเว็บแบบเดิมของ buku ยังอยู่ครบที่ `/home/`
เป็นงานทดลองกับภาษา [Blood](https://blood-lang.org/) 0.0.23 ซึ่งยังเป็น pre-alpha ผลวัดความเร็วอยู่ที่ [`bench/results/`](../bench/results/README.md)

## เปิดใช้

> [!WARNING]
> **สำรองไฟล์ฐานข้อมูลก่อนใช้กับของจริง** ตัวเขียน SQLite เป็นของ Blood เอง และยังเป็น pre-alpha
> เปิดครั้งแรกแล้วไฟล์จะเปลี่ยนเป็นโหมด WAL ถาวร คำสั่ง `buku` ยังใช้ไฟล์นั้นได้ตามปกติ

build ครั้งแรก (สั่งใน `bukuserver-blood/`):

```bash
~/.blood/bin/blood build -o ../bench/work/bukuserver_blood
```

ลองกับสำเนา (สั่งที่ราก repo เพราะไฟล์ CSS/JS อ่านจากที่นั่น):

```bash
cp ~/.local/share/buku/bookmarks.db /tmp/try.db && BUKUSERVER_DB_FILE=/tmp/try.db bench/work/bukuserver_blood 5001
```

แล้วเปิด <http://127.0.0.1:5001> (จะพาไปหน้า React ที่ `/app/`) · รันจากโฟลเดอร์อื่นให้ใส่ path ของ repo เป็นค่าที่สอง: `bukuserver_blood 5001 /path/to/buku`
ไม่ตั้ง `BUKUSERVER_DB_FILE` = ใช้ฐานข้อมูลจริงของ `buku` เหมือนตัว Python บรรทัดแรกใน log บอกว่าเปิดไฟล์ไหน

- รับเฉพาะ 127.0.0.1 และเป็น HTTP อย่างเดียว ห้ามเปิดออกอินเทอร์เน็ต
- ใช้ค่า `BUKUSERVER_*` ชุดเดียวกับตัว Python ([ตาราง](../bukuserver/README.md#configuration)) ยกเว้น `LOCALE` กับ `DEBUG`
- ไม่ตั้ง `BUKUSERVER_SECRET_KEY` = สุ่มใหม่ทุกครั้งที่เปิด

## แก้หน้า React

โค้ดอยู่ใน `ui/` ต้องมี Node 22.18 ขึ้นไป เปิด server Blood ที่ port 5001 ตามข้างบนก่อน แล้วสั่งใน `ui/`:

```bash
npm install
```

```bash
npm run dev
```

เปิด <http://localhost:5173> แก้ไฟล์แล้วหน้าเว็บเปลี่ยนทันที Vite ส่งต่อ `/api` ไปที่ server Blood ให้เอง

| อยากลอง | ไฟล์ |
|---|---|
| `useState` กับฟอร์ม: ค่าที่พิมพ์, กำลังบันทึก, ข้อความ error | `ui/src/bookmark/form.tsx` |
| `useState` สลับโหมดของแต่ละแถว: ดู, แก้, ยืนยันลบ | `ui/src/bookmark/row.tsx` |
| state ของทั้งหน้า และ `useEffect` ที่โหลดข้อมูล | `ui/src/app.tsx` |

- ตรวจ: `npm run check` (type + lint) · `npm test`
- `npm run build` เขียนลง `static/app/` ซึ่ง commit ไว้ใน repo คนที่ใช้แต่ server จึงไม่ต้องมี Node

## ต่างจากตัว Python

ความต่างที่ตั้งใจทั้งหมดอยู่ใน [`bench/cases/known.py`](../bench/cases/known.py) นอกนั้นตอบเหมือนกัน รวมถึงบั๊กของต้นฉบับ

| เรื่อง | Python | ตัวนี้ |
|---|---|---|
| `BUKUSERVER_READONLY` | ซ่อนปุ่ม แต่ API ยังเขียนได้ | กันทุกทางเขียน (403) |
| ช่วงที่เริ่มจาก 0 | 500 | 404 และไม่ลบอะไร |
| ช่วงที่มีบาง id หายไป | 500 | 200 พร้อมรายการที่มี |
| เพิ่มแท็กพร้อมเปลี่ยน URL เป็นตัวที่มีอยู่แล้ว | ตอบว่าไม่สำเร็จ แต่แท็กถูกเพิ่มไปแล้ว | ตอบว่าไม่สำเร็จ และไม่แก้อะไร |
| regex ที่มีจุลภาค หรือ `\N{…}` `(?a:…)` `(?(1)…)` | 500 หรือใช้ได้ | 422 บอกว่าไม่รองรับ |
| `/apidocs/` และคำแปลภาษา | มี | ไม่มี ใช้ภาษาอังกฤษ |
| ฟอร์มแบบ multipart | รับ | ไม่รับ |
| แท็กและสถิติบนหน้าเว็บ | cache 60 วินาที | เป็นปัจจุบันเสมอ |
| `/` | หน้าแรกแบบเดิม | ไปหน้า React ส่วนหน้าเดิมย้ายไป `/home/` |

**การดึงหน้าเว็บ**
- หน้าที่เข้ารหัสแบบ UTF-16, Shift_JIS, GB*, Big5, EUC-KR, KOI8-R หรือบีบอัดแบบ deflate จะไม่ได้ชื่อหน้า
- เว็บที่ไม่รองรับ TLS 1.3 ดึงไม่ได้ · ไม่อ่าน `BUKU_CA_CERTS` · ถ้าตั้ง `https_proxy` ไว้จะไม่ดึงเลย
- จำกัด 8 MB และ 60 วินาทีต่อหน้า

## ทำงานอย่างไร

- **เก็บทั้งตารางกับ JSON ที่สร้างเสร็จแล้วไว้ในหน่วยความจำ** ก่อนตอบจะดูขนาดกับเวลาแก้ไขของ `.db` และ `-wal`
  ถ้าเปลี่ยนก็โหลดใหม่ จึงเห็นสิ่งที่ `buku` เพิ่งเขียนทันที นี่คือเหตุผลหลักที่เร็วกว่า ไม่ใช่ตัวภาษาอย่างเดียว
- **SQLite คือที่เก็บจริง** ทุกการเขียน commit สำเร็จก่อนตอบ
- คำขอที่ต้องดึงหน้าเว็บไปทำบน worker 8 ตัว คำขออื่นจึงไม่ต้องรอ

| โฟลเดอร์ | หน้าที่ |
|---|---|
| `store/` | ฐานข้อมูล, snapshot, ค้นหา, เรียงลำดับ |
| `api/` `bookmark/` `tag/` `database/` | REST API |
| `ui/` | โค้ดหน้า React (`static/app/` คือผลของ `npm run build`) |
| `web/` `static/` | หน้าเว็บแบบเดิม, session, CSRF · ไฟล์ของ Flask-Admin ที่คัดมา |
| `fetch/` | ดึงหน้าเว็บ หาชื่อ คำอธิบาย และ keyword |
| `request/` | ตรวจ input และรูปแบบคำตอบ |

วิธีแก้ เทียบคำตอบ และวัดความเร็ว: [สกิล `blood-bench`](../.claude/skills/blood-bench/SKILL.md)
