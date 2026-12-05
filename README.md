<div align="center">

<img width="100%" src="https://capsule-render.vercel.app/api?type=waving&color=D7EB9A&height=200&section=header&text=VeriQ.fun&fontSize=60&fontColor=151515&fontAlignY=35&desc=Kuis%201v1%20Real-time%20%7C%20Singleplayer%20%7C%20Riwayat%20%26%20Pembahasan&descSize=16&descAlignY=58" alt="VeriQ.fun" />

![Platform](https://img.shields.io/badge/Platform-Web-6366F1?style=flat-square)
![Mode](https://img.shields.io/badge/Mode-1v1%20%26%20Singleplayer-009688?style=flat-square)
![Backend](https://img.shields.io/badge/Backend-FastAPI-3776AB?style=flat-square)
![By](https://img.shields.io/badge/by-Maheswara%20Kenzie-E8735A?style=flat-square)

**VeriQ.fun** adalah kuis pilihan ganda untuk duel dua pemain dan latihan mandiri, langsung di browser.

[Fitur](#-fitur) · [Mode Permainan](#-mode-permainan) · [Mulai Cepat](#-mulai-cepat) · [Deploy](#-deploy-ke-render) · [Struktur](#-struktur-proyek)

</div>

---

## ✨ Fitur

| | Fitur | Keterangan |
| :-: | --- | --- |
| ⚔️ | **Matchmaking 1v1** | Antrean otomatis memasangkan dua pemain ke satu room. |
| 🏃 | **Progres mandiri** | Tiap pemain menjawab dengan kecepatannya sendiri. |
| ⏱️ | **Timer pertandingan** | Hitung mundur selama lima menit. |
| 🟢 | **Status jawaban langsung** | Tracker lima soal menampilkan jawaban benar dan salah kedua pemain. |
| 🏆 | **Penentuan pemenang** | Skor jadi penentu utama. Jika seri, durasi penyelesaian jadi *tie-breaker*. |
| 📚 | **Singleplayer** | Latihan dengan bank soal lokal dalam beberapa kategori. |
| 🕘 | **Riwayat** | Hingga 50 pertandingan terakhir, lengkap dengan jawaban dan pembahasan. |

## 🎮 Mode Permainan

### Multiplayer
1. Masukkan nama.
2. Tunggu di antrean sampai ada lawan.
3. Jawab lima soal secepat dan setepat mungkin.
4. Lihat hasil dan pembahasannya di **Riwayat**.

### Singleplayer
Pilih salah satu kategori: **Pengetahuan Umum**, **Biologi Dasar**, **Teknologi**, atau **Sejarah Indonesia**.

> [!NOTE]
> Riwayat pertandingan hanya tersimpan di browser yang kamu gunakan.

## 🚀 Mulai Cepat

**Persyaratan:** Python 3.10+ dan `pip`. Node.js dan npm hanya diperlukan jika ingin menjalankan frontend lewat Vite.

**1. Clone repositori**

```bash
git clone https://github.com/Maheswara-Kenzie/VeriQ-.fun.git
cd VeriQ-.fun/backend
```

**2. Buat dan aktifkan virtual environment**

```bash
python -m venv .venv

# Windows PowerShell
.\.venv\Scripts\Activate.ps1

# Git Bash (Windows)
source .venv/Scripts/activate

# macOS / Linux
source .venv/bin/activate
```

**3. Pasang dependensi dan jalankan server**

```bash
python -m pip install -r requirements.txt
uvicorn main:app --reload
```

| Alamat | Fungsi |
| --- | --- |
| `http://127.0.0.1:8000` | Aplikasi (frontend disajikan oleh FastAPI) |
| `http://127.0.0.1:8000/health` | Status backend |

## 🔌 WebSocket

Status pertandingan dikirim secara real-time lewat endpoint `/ws`.

```text
ws://127.0.0.1:8000/ws?player_name=Nama
```

Pada situs HTTPS, klien otomatis memakai koneksi aman (`wss://`).

## ☁️ Deploy ke Render

Buat **Web Service** baru dari repositori ini dengan pengaturan berikut:

| Pengaturan | Nilai |
| --- | --- |
| Language | Python 3 |
| Root Directory | *(kosongkan)* |
| Build Command | `pip install -r backend/requirements.txt` |
| Start Command | `uvicorn main:app --app-dir backend --host 0.0.0.0 --port $PORT` |
| Instance Type | Free |

Tidak perlu environment variable tambahan.

> [!TIP]
> Layanan gratis akan tidur setelah 15 menit tanpa trafik, jadi bukaan pertama bisa memakan waktu sekitar 1 menit.

## 📁 Struktur Proyek

```text
VeriQ-.fun/
├── backend/
│   ├── app/                 # Matchmaking, room, dan soal multiplayer
│   ├── main.py              # Aplikasi FastAPI dan penyaji frontend
│   └── requirements.txt     # Dependensi Python
└── frontend/
    ├── css/                 # Stylesheet
    ├── js/                  # Logika antarmuka dan permainan
    │   └── Solo Code/
    │       ├── modules/     # Modul singleplayer
    │       └── solo-banks/  # Bank soal singleplayer
    ├── partials/            # Potongan HTML antarmuka
    └── index.html           # Halaman utama
```

---

<div align="center">

Dibuat oleh [**Maheswara Kenzie**](https://github.com/Maheswara-Kenzie)

</div>
