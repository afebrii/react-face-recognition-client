# AI-Powered Student Attendance System - Frontend (React)

Project ini merupakan antarmuka (frontend) untuk **Sistem Presensi Mahasiswa Berbasis Web dengan Pengenalan Wajah (Face Recognition) Real-Time**. Dikembangkan menggunakan **React.js** dan **Vite** sebagai bagian dari project **Tugas Akhir / Skripsi** untuk memberikan user experience absensi yang responsif dan real-time.

---

## 🚀 Fitur Utama
* **Antarmuka Kamera Real-Time**: Halaman pemindaian wajah mahasiswa menggunakan kamera web secara langsung.
* **Umpan Balik Instan**: Notifikasi keberhasilan absensi secara real-time yang didorong langsung dari server melalui **Socket.IO-Client**.
* **Dashboard Admin**:
  * Mengelola data Mahasiswa (termasuk registrasi wajah & foto training).
  * Mengelola data Dosen, Kelas, dan Mata Kuliah.
  * Memantau seluruh sistem dan database.
* **Dashboard Dosen**:
  * Membuka sesi absensi kelas secara real-time.
  * Memantau daftar logs kehadiran mahasiswa saat sesi kelas berjalan.
  * Mengekspor laporan kehadiran dalam format file Excel (**XLSX**).

---

## 🛠️ Tech Stack
* **Framework**: React 19 (JavaScript)
* **Build Tool**: Vite
* **Styling**: Tailwind CSS & Lucide Icons
* **State Management**: Zustand
* **API Integration**: Axios
* **Real-time Connectivity**: Socket.IO-Client
* **Utility**: SheetJS (XLSX) untuk export laporan absensi.

---

## 📋 Prasyarat
Sebelum menjalankan, pastikan Anda telah menginstal:
* Node.js (v18.x atau yang lebih baru)
* NPM / Yarn

---

## 🔧 Instalasi dan Cara Menjalankan

1. **Masuk ke direktori client**:
   ```bash
   cd client
   ```

2. **Instal seluruh paket dependensi**:
   ```bash
   npm install
   ```

3. **Jalankan Aplikasi Mode Development**:
   ```bash
   npm run dev
   ```
   *Secara default, aplikasi web client akan berjalan di alamat http://localhost:5173.*

---

## 📁 Struktur Folder Utama
```
client/
├── src/
│   ├── api/          # Konfigurasi instance Axios & interceptor token JWT
│   ├── assets/       # Aset statis (gambar, ilustrasi, logo)
│   ├── components/   # Reusable UI components (Navbar, Sidebar, WebCam, dll.)
│   ├── pages/        # Halaman utama aplikasi (Admin Dashboard, Lecturer Dashboard, Scan Page, dll.)
│   ├── store/        # State management terpusat menggunakan Zustand (Auth Store)
│   ├── App.jsx       # Routing dan layout utama
│   └── main.jsx      # Entrypoint aplikasi React
├── index.html        # HTML template utama
├── tailwind.config.js # Konfigurasi custom utility styles Tailwind CSS
└── vite.config.js    # Konfigurasi proxy untuk request API ke backend
```
