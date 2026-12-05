<div align="center">
  <h1>VeriQ.fun</h1>
  <p><strong>Duel kuis 1v1 real-time atau latihan mandiri di browser.</strong></p>
  <p>
    <img src="https://img.shields.io/badge/Python-3.10%2B-36485f?style=for-the-badge&labelColor=26364b&logo=python&logoColor=38bdf8" alt="Python 3.10 atau lebih baru" />
    <img src="https://img.shields.io/badge/FastAPI-Backend-36485f?style=for-the-badge&labelColor=26364b&logo=fastapi&logoColor=38bdf8" alt="FastAPI backend" />
    <img src="https://img.shields.io/badge/WebSocket-Real--time-36485f?style=for-the-badge&labelColor=26364b&logo=socketdotio&logoColor=38bdf8" alt="WebSocket real-time" />
    <img src="https://img.shields.io/badge/Frontend-HTML%20%7C%20CSS%20%7C%20JS-36485f?style=for-the-badge&labelColor=26364b&logo=javascript&logoColor=38bdf8" alt="Frontend HTML, CSS, dan JavaScript" />
  </p>
  <p><code>Multiplayer 1v1</code> <code>Singleplayer</code> <code>Riwayat dan pembahasan</code></p>
</div>

VeriQ.fun adalah kuis pilihan ganda untuk duel dua pemain dan latihan mandiri. Mode multiplayer memasangkan pemain melalui antrean otomatis; mode singleplayer memakai bank soal lokal di browser.

## Daftar Isi

- [Fitur Utama](#fitur-utama)
- [Persyaratan](#persyaratan)
- [Instalasi](#instalasi)
- [Menjalankan Server](#menjalankan-server)
- [Multiplayer dan WebSocket](#multiplayer-dan-websocket)
- [Singleplayer](#singleplayer)
- [Riwayat dan Pembahasan](#riwayat-dan-pembahasan)
- [Struktur Proyek](#struktur-proyek)
- [Kredit](#kredit)

---

## Fitur Utama

| Fitur | Keterangan |
| --- | --- |
| Matchmaking 1v1 | Antrean otomatis memasangkan dua pemain ke satu room. |
| Progres mandiri | Setiap pemain menjawab soal dengan kecepatannya sendiri. |
| Timer pertandingan | Hitung mundur lima menit. |
| Status jawaban langsung | Tracker lima soal memperlihatkan jawaban benar dan salah kedua pemain. |
| Penentuan pemenang | Skor menjadi penentu utama; jika skor sama, durasi penyelesaian menjadi tie-breaker. |
| Mode singleplayer | Latihan dengan bank soal lokal dalam beberapa kategori. |
| Riwayat pertandingan | Simpan hingga 50 pertandingan terakhir di browser, beserta jawaban dan pembahasan soal. |

## Persyaratan

- Python 3.10 atau lebih baru
- `pip`
- Node.js dan npm hanya jika ingin menjalankan frontend melalui Vite

## Instalasi

Clone repositori, lalu pasang dependensi backend:

```bash
git clone https://github.com/Setyakenn/VeriQ-.Fun.git
cd VeriQ-.Fun/backend
python -m venv .venv
```

Aktifkan virtual environment:

```powershell
# Windows PowerShell
.\.venv\Scripts\Activate.ps1
```

```bash
# macOS atau Linux
source .venv/bin/activate
```

Pasang dependensi:

```bash
python -m pip install -r requirements.txt
```

## Menjalankan Server

Jalankan perintah dari folder `backend`:

```bash
uvicorn main:app --reload
```

Frontend disajikan oleh FastAPI. Buka `http://127.0.0.1:8000`. Status backend tersedia di `http://127.0.0.1:8000/health`.

## Multiplayer dan WebSocket

Pemain memasukkan nama lalu tersambung ke antrean. Saat dua pemain tersedia, server memasangkan mereka ke room yang sama. Pertukaran status pertandingan berlangsung real-time melalui endpoint `/ws`.

Di lingkungan lokal, alamat koneksi berbentuk:

```text
ws://127.0.0.1:8000/ws?player_name=Nama
```

Pada situs HTTPS, klien memakai WebSocket aman (`wss://`).

## Singleplayer

Mode singleplayer memakai bank soal yang disimpan di `frontend/js/Solo Code/solo-banks/`. Kategori yang tersedia: Biologi Dasar, Pengetahuan Umum, Sejarah Indonesia, dan Teknologi.

## Riwayat dan Pembahasan

Riwayat menyimpan hingga 50 pertandingan terakhir di browser. Setiap pertandingan memuat hasil dan pembahasan jawaban per soal. Data riwayat tersimpan lokal pada browser yang digunakan.

## Struktur Proyek

```text
backend/
  app/                  Logika matchmaking, room, dan soal multiplayer
  main.py               Aplikasi FastAPI dan layanan file frontend
  requirements.txt      Dependensi Python
frontend/
  css/                  Stylesheet
  js/                   Logika antarmuka dan permainan
    Solo Code/
      modules/          Modul permainan singleplayer
      solo-banks/       Bank soal singleplayer
  partials/             Bagian HTML antarmuka
  index.html            Halaman utama
```

## Kredit

Dibuat oleh [Maheswara Kenzie](https://github.com/Maheswara-Kenzie).
