#!/bin/bash

# FinBudSaaS Setup Utility for Unix (macOS / Linux)

echo "======================================================================"
echo "          FinBudSaaS Project Initialization Utility (Unix/macOS)"
echo "======================================================================"
echo ""

# 1. Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "[ERROR] Node.js tidak terdeteksi pada sistem Anda."
    echo "Silakan unduh dan pasang Node.js (LTS recommended) dari:"
    echo "https://nodejs.org/"
    echo ""
    echo "Setelah menginstal, buka terminal baru dan jalankan kembali skrip ini."
    echo "======================================================================"
    exit 1
fi

echo "[OK] Node.js terdeteksi:"
NODE_VERSION=$(node -v)
NPM_VERSION=$(npm -v)
echo " - Node.js Version: $NODE_VERSION"
echo " - NPM Version:     $NPM_VERSION"
echo ""

# 2. Setup environment variables file (.env)
echo "[STATUS] Menyiapkan file konfigurasi environment (.env)..."
if [ ! -f .env ]; then
    if [ -f .env.example ]; then
        cp .env.example .env
        echo "[OK] File .env berhasil dibuat dari template .env.example."
        echo "[IMPORTANT] Silakan buka file .env dan masukkan URL serta Anon Key dari dashboard Supabase Anda."
    else
        echo "[WARNING] File .env.example tidak ditemukan. Membuat file .env kosong..."
        echo "VITE_SUPABASE_URL=" > .env
        echo "VITE_SUPABASE_ANON_KEY=" >> .env
        echo "[OK] File .env kosong dibuat."
    fi
else
    echo "[OK] File .env sudah ada. Melewati pembuatan file."
fi
echo ""

# 3. Run NPM Install
echo "[STATUS] Memasang dependensi proyek (npm install)..."
echo "Proses ini mungkin memakan waktu beberapa saat tergantung koneksi internet Anda..."
echo ""
npm install
if [ $? -ne 0 ]; then
    echo ""
    echo "[ERROR] Pemasangan dependensi gagal. Silakan periksa koneksi internet Anda."
    echo "Anda bisa mencoba menjalankan perintah 'npm install' secara manual."
    echo "======================================================================"
    exit 1
fi
echo ""
echo "[OK] Seluruh dependensi berhasil dipasang!"
echo ""

# 4. Finish Instructions
echo "======================================================================"
echo "               INISIALISASI FINBUDSAAS BERHASIL!"
echo "======================================================================"
echo ""
echo "Langkah berikutnya untuk memulai:"
echo "1. Hubungkan Supabase:"
echo "   - Salin isi schema database di folder:"
echo "     /supabase/migrations/20260603000000_init_schema.sql"
echo "   - Jalankan skrip SQL tersebut di menu 'SQL Editor' dashboard Supabase Anda."
echo "2. Perbarui Kredensial:"
echo "   - Buka file .env di editor Anda."
echo "   - Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY dari dashboard Supabase."
echo "3. Jalankan Server Dev:"
echo "   - Jalankan perintah:  npm run dev"
echo "   - Buka browser Anda di alamat yang ditunjukkan (default: http://localhost:3000)"
echo ""
echo "======================================================================"
exit 0
