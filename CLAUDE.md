# buku

CLI จัดการ bookmark (`buku.py`) กับเว็บ UI/API (`bukuserver/`) เป็น fork ของ jarun/buku · Python `>=3.10`
`origin` = oat1122/buku · `upstream` = jarun/buku: ห้ามให้ `CLAUDE.md`, `.claude/`, `.serena/`, `bench/`, `bukuserver-blood/` และส่วนบนของ `README.md` (จนถึงบรรทัด "From here on…") ติดไปใน PR ที่ส่ง upstream

**เป้าหมายของ fork**: ลองเล่นภาษา [Blood](https://blood-lang.org/) โดยพอร์ต `bukuserver/` ทั้งตัว แล้ววัดความเร็วเทียบกับ Python
- โค้ด Blood อยู่ที่ `bukuserver-blood/` (ครบทั้ง REST API และหน้าเว็บ วิธีเปิดอยู่ใน `README.md`) · หน้าแรกเป็น React + Vite + shadcn/ui ที่ `bukuserver-blood/ui/` · `buku.py` กับ `bukuserver/` เป็นตัวอ้างอิง ห้ามแก้เพื่อการวัด
- พอร์ตหรือวัดความเร็ว → ทำตามสกิล `blood-bench` (`.claude/skills/blood-bench/SKILL.md`)
- **งาน Blood (build, test, วัดความเร็ว) รันบนเครื่องนี้ ไม่ใช้ Colab** (user 2026-12-28) เป็นข้อยกเว้นจากกฎ global · test ฝั่ง Python ของ buku ยังรันบน Colab
- **ทดสอบเสร็จทุกครั้งต้องเขียนผลและปัญหาที่เจอ** ลง `bench/results/` แม้รอบนั้นจะพัง

ก่อนสร้างไฟล์ใหม่ อ่าน `.claude/rules/structure.md`

## Commands
รันบน Colab ตามกฎ global เครื่องนี้ไม่มี flake8/pylint (ตรวจ 2026-12-28)
- ติดตั้ง: `pip install -e . --group dev` (pip ต้องรองรับ `--group`)
- lint: `python3 -m flake8 <ไฟล์ที่แก้>` · `pylint --rcfile tests/.pylintrc <ไฟล์ที่แก้>` (CI ตรวจทั้ง repo)
- test เฉพาะส่วน: `python3 -m pytest tests/test_<ชื่อ>.py -c ./tests/pytest.ini`
- typecheck: repo ไม่มีตั้งไว้
- Blood (เครื่องนี้ สั่งใน `bukuserver-blood/`): `~/.blood/bin/blood check .` · `blood test` · `blood lint` · `blood build -o ../bench/work/bukuserver_blood`
- React (Colab สั่งใน `bukuserver-blood/ui/`): `npm install` · `npm run check` · `npm test` · `npm run build` แล้วเอา `static/app/` กลับมา commit คู่กับโค้ด

## Conventions
- เอกสาร, CHANGELOG, commit และคอมเมนต์ในโค้ดเป็นภาษาอังกฤษ (ตาม upstream) · ไฟล์ที่มีเฉพาะ fork (`.claude/`, `bench/`) เป็นภาษาไทย
- บรรทัดยาวไม่เกิน 139 ตัวอักษร · จัดรูปตาม `.pre-commit-config.yaml` (isort profile black, darker ไม่แก้ quote)
- test ตั้งชื่อ `tests/test_<Module>.py` · timeout 10 วินาทีต่อ test (`tests/pytest.ini`)
- แก้ dependency ใน `pyproject.toml` ต้องแก้ `requirements.txt` หรือ `bukuserver/requirements.txt` ให้ตรงกัน (`tests/test_requirements.py`)

## ห้ามจัดโฟลเดอร์
- `buku.py`: ติดตั้งเป็น module เดียว (`py-modules` ใน `pyproject.toml`) ห้ามแยกไฟล์ถ้าไม่ได้สั่ง
- `bukuserver/translations/`: `.po` `.mo` สร้างด้วย `python -m bukuserver.translations` (ดู `bukuserver/translations/README.md`)
- `bukuserver/apidocs/`: สคีมา API ของ flasgger
- `tests/vcr_cassettes/`, `tests/cassettes/`, `tests/test_bukuDb/`: fixtures ที่ test อ้างตาม path
- `bukuserver-blood/ui/src/components/ui/`, `src/lib/`, `src/hooks/`: `npx shadcn add` เขียนไฟล์ลงที่นี่
- `auto-completion/`: ผู้ใช้และ package ติดตั้งตาม path

@.claude/knowledge/MAP.md
