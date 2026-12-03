# Nara-Island V0.6.3 (Windows)
Remix dari Shuzu Island v5.2.3.fix.

Bikin .exe: Setup installer dan portable (tanpa Node.js di laptop tujuan)
1. Di laptop yang ada Node.js, klik dua kali build.bat (butuh internet, pertama kali agak lama).
2. Hasilnya di folder dist, ada dua file .exe:
   - Nara-Island-Setup-<versi>.exe : installer biasa (pilih folder, shortcut Desktop + Start Menu, bisa di-uninstall dari Windows Settings).
   - Nara-Island-Portable-<versi>.exe : tanpa install, klik dua kali langsung jalan.
- Kalau muncul error "Cannot create symbolic link": jalankan build.bat sebagai Administrator, atau nyalain Developer Mode.
- Windows bisa nampilin peringatan SmartScreen karena app belum ditandatangani: klik "More info" lalu "Run anyway".
- Simpan .exe di folder biasa yang bisa ditulis (Documents, Desktop, D:\Apps). Jangan di Program Files, karena update otomatis nimpa file ini.

Update otomatis (Settings > About)
Di About ada versi, tombol "Check for updates", dan kalau ada versi baru muncul label "Update available" + tombol "Update now"
(titik merah juga muncul di menu About). Klik "Update now": app download .exe baru, lalu restart sendiri jadi versi baru.
App juga ngecek sendiri ~20 detik setelah dibuka, lalu tiap 6 jam.
Setup sekali:
1. Bikin repo GitHub (public), lalu isi package.json: "updater": { "repo": "usernamelu/nama-repo" }.
2. Tiap rilis baru: naikin "version" di package.json (misal 0.4.3), jalanin build.bat.
3. Di GitHub: Releases > Draft a new release, tag-nya v0.4.3 (harus sama dengan version), upload Nara-Island-Portable-0.4.3.exe, lalu Publish.
4. Laptop yang pakai versi lama bakal lihat "Update available".
Catatan: yang dicek cuma Release terbaru yang sudah di-publish (bukan draft/pre-release). File .exe dicek ukuran, SHA-256 (kalau ada), dan header-nya sebelum dipasang.
Kalau repo belum diisi (masih OWNER/REPO), About nampilin "Updates are not set up yet".

Jalanin:
    npm install
    npm start

Cara pakai
- Klik pill buat buka. Pindah halaman: ikon tab di bar atas, titik di bawah, panah kiri/kanan, atau scroll mouse. Tombol gear di pojok kanan atas buka Settings.
- Halaman: Musik (dengan lirik), Pomodoro, To-do, Air minum, Kalender, Widget.
- Klik ikon tray buat buka Settings.
- Lirik diambil dari LRCLIB (butuh internet), cuma yang punya lirik sinkron.

Baru di Nara-Island V0.6.3
- Pengaturan "Minimal notch" dihapus (Settings > General). Pill tertutup sekarang selalu kecil.
- Auto-shrink: kalau kursor menjauh, island mengecil jadi pill ring status + jam (146x34, tampilannya seperti foto referensi), bukan strip hitam kecil yang kosong lagi. Kursor masuk = balik ke ukuran normal, klik = buka. Kalau tombol Lyric nyala (Lirik di pill + panel lirik) dan ada baris lirik yang jalan, pill tetap menampilkan lirik walau lagi mode mengecil (dulu lirik hilang). Notifikasi dan HUD tetap muncul normal seperti sebelumnya.
- Ukuran pill diperkecil: normal 164x36 (dulu 190x36), Pomodoro jalan 214x36 (dulu 236), pill lirik 36 px tinggi dan lebar minimalnya 176 (dulu 38 px / 200). Island terbuka, HUD, notifikasi tidak diubah.
- Maskot: pill saat maskot muncul 140x34 (dulu 200x46) dan gambar maskot diperkecil 78x42 -> 56x30 (rasio sama, animasinya sama).
- File yang berubah: island.js, island.css, main.js, settings.js, package.json (0.6.3), build.bat, README.md.

Baru di Nara-Island V0.6.2
- Tombol power (tutup app) pindah dari pojok kiri bawah Home ke sebelah toggle Auto-shrink, satu baris. Klik sekali = siaga (merah, "Keluar?" / "Quit?"), klik lagi = app ditutup. Saat siaga, tulisan toggle Auto-shrink menyusut sebentar jadi switch saja supaya tombol merahnya muat di kolom tengah.
- Bahasa island sekarang ikut bahasa tampilan Windows. Settings > Island language punya pilihan baru "Auto (system)" (bawaan): sistem Indonesia = island penuh bahasa Indonesia, sistem English / bahasa lain = penuh English. Pilihan manual Indonesia / English tetap ada. Config lama yang masih "id" (nilai bawaan dulu) dipindah ke Auto sekali saja; yang sengaja dipilih English dibiarkan. Bahasa dibaca dari daftar bahasa OS (app.getPreferredSystemLanguages), bukan app.getLocale(), karena build cuma menyertakan en-US sehingga getLocale() selalu en-US di .exe.
- Sisa teks campuran dirapikan: "Auto-shrink" (Indonesia: "Auto-kecil"), "Todo List" / "Task Done Today" / "Edit Task" di halaman To-do (Indonesia: "Daftar Tugas" / "Tugas selesai hari ini" / "Ubah Tugas"), dan tooltip kecerahan & volume, lirik, ubah ukuran kartu, mute yang dulu selalu satu bahasa. Menu tray (Pengaturan / Keluar) dan notifikasi tes / izin ikut bahasa juga.
- Belum diterjemahkan: jendela Settings masih English semua (bahasa Settings nggak ikut pilihan Island language).
- File yang berubah: island.html, island.css, island.js, main.js, settings.js, package.json (0.6.2), build.bat, README.md.

