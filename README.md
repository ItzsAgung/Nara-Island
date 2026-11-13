# Dynamic Island (Windows) v5.2

Bikin .exe: Setup installer dan portable (tanpa Node.js di laptop tujuan)
1. Di laptop yang ada Node.js, klik dua kali build.bat (butuh internet, pertama kali agak lama).
2. Hasilnya di folder dist, ada dua file .exe:
   - Dynamic-Island-Setup-<versi>.exe : installer biasa (pilih folder, shortcut Desktop + Start Menu, bisa di-uninstall dari Windows Settings).
   - Dynamic-Island-Portable-<versi>.exe : tanpa install, klik dua kali langsung jalan.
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
3. Di GitHub: Releases > Draft a new release, tag-nya v0.4.3 (harus sama dengan version), upload Dynamic-Island-Portable-0.4.3.exe, lalu Publish.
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

Baru di v5.2 (kartu cover)
- Bingkai: kartu sekarang satu bingkai besar bersudut bulat (gaya kartu media iPhone). Cover duduk di dalam dengan jarak kiri-kanan, lalu judul, artis, lirik kecil, durasi, dan kontrol, semuanya di dalam bingkai yang sama. Di mode Glass bingkainya kaca bening (Real refraction: satu kotak shader, dulu dua).
- Hemat RAM (tanpa memotong fitur/animasi): gc() manual lewat --expose-gc. Sampah memori renderer dibuang 2,5 detik setelah island atau kartu menutup dan tiap 2 menit saat nganggur; proses utama tiap 90 detik. Daftar lirik di kartu dibebaskan saat kartu ditutup.
- Ubah ukuran: ada pegangan (garis kecil) di tepi kiri dan kanan kartu. Tarik buat memperbesar/memperkecil (240 sampai 520 px, otomatis dibatasi supaya muat di layar). Semua isi ikut skala: cover, teks, tombol, durasi. Klik dua kali pegangan = ukuran normal. Ukuran dan posisi diingat.
- Lirik kecil: baris lirik yang lagi jalan tampil kecil di bawah nama artis (Lumi Athena), animasi geser halus. Klik baris itu = buka panel lirik. Saat panel lirik di kanan terbuka, baris kecil ini disembunyikan (muncul lagi kalau panel ditutup).
- Perbesar widget: tombol lirik (ikon kutip) di kiri bawah panel player. Dipencet, kartu melebar dan muncul panel lirik di kanan, gaya lirik di island (tebal, baris sekarang putih, lainnya redup, otomatis scroll ke tengah). Klik baris lirik = lompat ke bagian itu. Pencet lagi = kecil lagi. Ikut warna cover di mode hitam, kaca di mode Glass (Real refraction: panel lirik jadi kotak kaca ketiga di shader).
- Kalau kartu harus mundur supaya panel lirik muat di layar, kartu geser halus sendiri.

Baru di v5.1
- Kartu cover bisa digeser: tarik bagian mana saja dari kartu yang bukan tombol/bar durasi, lepas di mana pun di layar. Posisinya diingat (kalau ditutup lalu dibuka lagi muncul di tempat terakhir). Klik dua kali di panel player = balik ke posisi awal (di bawah island). Cover dipencet tanpa digeser = tutup.
- Panel player di bawah cover (gaya lock screen iPhone): judul, artis, durasi (klik bar buat lompat), prev / play-pause / next. Ikut warna cover di mode hitam, kaca bening di mode Glass.
- Kartu sekarang hidup sendiri: tetap tampil walau island menutup atau pindah halaman. Tutup dengan memencet cover kartu atau cover kecil di halaman Musik.
- Real refraction: kaca kartu (cover + panel) digambar shader yang sama dengan island dan ikut bergerak saat digeser. Kanvas shader sekarang seukuran window (dulu 720x580 di dalam island).
- Teknis: selama kartu terbuka window island melebar jadi selebar layar (1px lebih kecil dari layar, tetap tembus klik di luar kartu/island) dan mengecil lagi setelah kartu ditutup. Tangkapan layar Real refraction ikut diperbarui saat window berubah ukuran.
- Ikon musik di pill lirik: di mode Glass sekarang kaca bening (putih transparan dengan tepi terang), bukan pink solid. Mode hitam tetap pink. Bar equalizer di pill juga ikut transparan di Glass.

Baru di v4.11
- Warna cover di SEMUA halaman: tombol lirik (ikon kutip) di halaman Musik sekarang jadi saklar Cover colors. Nyala = seluruh island yang terbuka (Home, Pomodoro, To-do, Air minum, Kalender, Widget, Musik) berwarna dari cover lagu, pindah halaman warnanya tetap. Pencet lagi = hitam polos. Pill (island tertutup) tetap hitam. Tombol lirik menyala walau lagunya belum punya lirik sinkron (warnanya tetap jalan). Toggle Cover colors di Settings tetap saklar utama.
- Kartu cover melayang: pencet cover kecil di halaman Musik, kartu cover besar muncul melayang di bawah island (animasi jatuh + pegas, kayak lock screen iPhone). Pencet cover lagi atau kartunya buat menutup. Otomatis menutup kalau island menutup atau pindah halaman. Bayangan kartu ikut warna cover kalau Cover colors nyala.
- Mode Glass: kartu cover jadi bingkai kaca bening dengan cover di dalamnya. Dengan Real refraction, bingkainya digambar shader yang sama dengan island (membiaskan wallpaper/aplikasi di belakang, rim berkilau, ikut animasi muncul/hilang). Tanpa Real refraction dipakai kaca CSS.
- Teknis: cover disimpan 512x512 (dulu 256x256) biar kartu besar tetap tajam.

Baru di v4.10
- Fix Start with Windows: dulu cuma didaftarkan sekali saat toggle diubah, jadi kalau .exe dipindah/di-update atau entri dimatikan dari Task Manager > Startup, island nggak jalan lagi saat Windows nyala. Sekarang didaftarkan ulang tiap island jalan (Electron + entri Run cadangan lewat reg.exe, status StartupApproved ikut diaktifkan), dan hasilnya dicatat di log (baris "autostart:"). Saat diluncurkan Windows (argumen --autostart) island menunggu ~4 detik supaya desktop/monitor/GPU siap, menempatkan ulang window beberapa kali, dan memuat ulang kalau tampilannya gagal dibuka. Peluncuran dari autostart tidak lagi membuka Settings kalau ada instance kedua.
- Lirik mini: kalau panel lirik ditutup (atau tidak muat), baris lirik yang sedang jalan tetap tampil kecil dan simpel di bawah nama artis, dengan animasi geser halus. Bisa dimatikan di Settings > Music and lyrics > Mini lyric line. Catatan: tetap butuh lirik sinkron yang cocok durasinya (lihat v4.9); kalau lagunya versi slowed/sped up dan nggak ada lirik yang cocok, baris ini kosong.
- Notifikasi Windows di notch: notif.ps1 ditulis ulang. Bug utamanya: pemanggilan .AsTask() ala instance method nggak jalan di PowerShell, jadi pembaca notifikasi selalu gagal diam-diam. Sekarang dua cara: (1) UserNotificationListener, (2) kalau Windows menolak (app non-MSIX), baca database notifikasi user sendiri (wpndatabase.db) lewat winsqlite3.dll bawaan Windows. Notifikasi lama nggak diputar ulang, cuma yang baru masuk. Tampilannya baru: nama app, judul, dan isi pesan (antrean kalau banyak), tampil sebagai banner jatuh dari atas kalau island lagi terbuka, klik banner buat menutup. Settings > General > Windows notifications buat mematikan; Settings > About > Diagnostics ada baris NOTIFY (mode, status, jumlah yang tampil) plus tombol "Test notification" dan "Notification access".

- Warna cover (Cover colors) sekarang hanya nyala saat panel lirik terbuka. Panel lirik ditutup, pindah halaman, atau island jadi pill: hitam polos. Toggle Cover colors di Settings tetap ada sebagai saklar utama (mati = selalu hitam, nyala = berwarna saat lirik dibuka). Kalau lagunya nggak punya lirik sinkron, panel lirik nggak bisa terbuka, jadi island tetap hitam.
- Hemat RAM (tanpa memotong animasi/fitur): (1) cover lagu dikecilkan jadi 256x256 JPEG setelah warnanya diambil, jadi bitmap dan string base64 penuh nggak ditahan terus di renderer; (2) jam/tanggal hanya ditulis ulang tiap menit, halaman Home hanya digambar ulang kalau lagi terlihat (dulu tiap detik dan tiap 250 ms saat Pomodoro jalan, walau island tertutup); (3) pewaktu lirik/durasi turun ke 2 detik saat island tertutup dan lirik pill nggak dipakai; (4) fullscreen.ps1 dan notif.ps1 sekarang juga mengciutkan working set PowerShell tiap ~30 detik (seperti media.ps1 dan sys.ps1); (5) cache cover di main.js 12 -> 6 entri; (6) capture layar Real refraction dilewati saat island disembunyikan karena fullscreen; (7) autostart nggak lagi spawn reg.exe tiap start kalau memang dimatikan.
- Fix kecil: did-fail-load tidak lagi mencoba muat ulang tanpa henti untuk error ERR_ABORTED/subframe.

Baru di v4.9
- Animasi lebih halus: pindah halaman sekarang keluar dulu (cepat) lalu halaman baru masuk menyusul dengan kurva halus tanpa mantul, jadi dua halaman tidak lagi menumpuk dan berkedip di tengah. Isi island juga muncul pelan saat dibuka. Pil kaca (lensa) menu, titik halaman, dan lirik memakai pegas yang lebih lembut. Pegas ukuran island dikurangi sedikit supaya tidak terlalu bergoyang.
- Mode Glass + Real refraction: ikon menu aktif (musik, dll.) sekarang berada di dalam lensa liquid glass sungguhan (shader): membiaskan dan memperbesar isi di bawahnya, tepinya berkilau. Lensa bergeser dengan pegas, melar sesuai kecepatan geser, dan membesar saat ditekan, seperti tab bar iOS. Kalau Real refraction mati, dipakai lensa kaca CSS biasa.
- Hemat RAM: tangkapan layar buat Real refraction jauh lebih kecil (maks 1280x720, lalu hanya area island yang dikirim sebagai JPEG biner, bukan teks base64, dan bitmap langsung dibebaskan setelah jadi tekstur). Capture sekarang tiap 2 detik saat terbuka dan 15 detik saat pill (dulu 1,2 dan 8 detik). Batas heap JavaScript diturunkan (128 MB), cache disk Chromium dimatikan, fitur Chromium yang tidak dipakai dimatikan, dan cache dibersihkan saat Settings ditutup.
- Fix lirik tidak sinkron dengan durasi: (1) versi lirik sekarang harus punya durasi yang cocok dengan lagu (toleransi 3 detik, dulu 12 detik), dan baris terakhir lirik tidak boleh lewat dari durasi lagu, jadi versi lain (radio edit, sped up, intro beda) tidak lagi terpakai. Kalau tidak ada yang cocok, lirik tidak ditampilkan daripada salah waktu. (2) Jam lagu dijaga menerus, tidak lagi loncat mundur/maju tiap data baru dari Windows (yang bikin baris lirik bolak-balik), dengan kompensasi 0,2 detik untuk telat polling. (3) Tag waktu per kata <mm:ss> dibuang dari teks, dan tag [offset:] di file lirik dihormati. Kalau masih geser, atur Settings > Lyrics timing.
- Fix lirik tidak mau maju (penyebab sebenarnya): pewaktu yang menggeser baris lirik dan memperbarui bar durasi berhenti selamanya karena panggilan pertamanya terjadi sebelum pengaturan termuat dan tidak menjadwalkan dirinya lagi. Sekarang selalu berjalan lagi. Baris lirik maju sesuai waktu, dan angka durasi di bar juga jalan mulus (tiap 0,25 detik saat terbuka).
- Fix lirik/durasi (lanjutan, pengaman tambahan): penyebab yang paling mungkin adalah posisi lagu dari Windows. Browser dan beberapa aplikasi musik tidak memperbarui LastUpdatedTime saat lagu di-resume dari pause atau ganti lagu, jadi lama pause ikut dihitung sebagai waktu putar (angka durasi lompat maju beberapa detik sampai puluhan detik, sedangkan lagu sebenarnya masih di awal). Sekarang kalau island melihat perubahan itu dan LastUpdatedTime lebih tua dari 2,5 detik sebelumnya, waktu perubahan dipakai sebagai patokan.
- Log (Settings > About > buka log): sekarang tercatat lirik mana yang dipakai (id, durasi lirik vs lagu, baris pertama dan terakhir) dan kapan posisi basi dikoreksi. Kalau masih geser, kirim isi log itu.
- Mode Glass tanpa Real refraction: lensa menu memakai gerakan pegas dan melar yang sama dengan versi shader, tapi tampilannya lebih sederhana (kaca CSS, tanpa pembiasan).
- Fix bayangan: pill "Charger terpasang" tadinya punya bayangan persegi di belakangnya (bayangan dipasang di kotak tanpa sudut melengkung). Sekarang bayangan mengikuti bentuk pill.
- To-do: tulisan "List" di "TodoList" sekarang mengikuti warna Theme (sebelumnya selalu hijau), termasuk di mode Glass / Real refraction.
- To-do: tombol "Hapus Selesai" yang muncul saat ada tugas dicentang sekarang cukup "Hapus" (English: "Delete").

Baru di v4.6 (liquid glass sungguhan)
- Mode Glass sekarang bening, bukan buram putih. Island mengambil gambar layar di belakangnya, lalu shader WebGL menggambarnya sebagai kaca: sedikit blur, warna lebih hidup, tepi membiaskan (membengkok), rim berpecah warna tipis, kilau dari kiri atas dan kanan bawah.
- Settings > Appearance > Real refraction (aktif otomatis di mode Glass). Kalau dimatikan, island tetap bening tapi tanpa pembiasan. Efek ini mengambil screenshot layar tiap 1,2 detik saat island terbuka dan tiap 4 detik saat tertutup.
- Catatan: saat Real refraction aktif, island disembunyikan dari rekaman layar/screenshot (supaya island tidak ikut kebaca sebagai latar). Matikan dulu kalau mau merekam island. Butuh Windows 10 versi 2004 ke atas.
- Menu: pil kaca (lensa) bergeser ke halaman aktif dengan pegas, melar lalu mengerut, ikon aktif membesar sedikit dan ikut warna tema. Ditekan: lensa membesar.

Baru di v4.4 fix
- Halaman Air: ring/gauge progres sekarang tampil penuh di dalam island (sebelumnya halaman bergeser 66px ke kanan karena CSS position:relative menimpa position:absolute).
- Panel Atur minum: pas di dalam lebar island, label panjang turun baris (tidak terpotong lagi).
- To-do: header "TodoList / 2/2 / Task Done Today" tampil di kolom kanan; tombol Edit Task, Tambah, Hapus Selesai terisi lagi.
- Mode edit to-do: tombol urut sekarang ^ (naik) dan v (turun).

Baru di v4.2
- Build sekarang menghasilkan dua .exe: Setup installer (NSIS) dan Portable. Update otomatis tetap hanya mengganti versi portable; yang pakai Setup, tombol "Update now" membuka halaman rilis buat download Setup terbaru.
- Halaman Air minum didesain ulang: judul "Water Reminder", angka besar dalam liter (0.0 / 2.0 L), baris "Hari ini · % · Berikutnya HH:MM", bar progres, dan gauge melingkar di kanan (persen + jumlah gelas, ada bulatan penanda yang ikut maju). Warnanya ikut Theme.
- Saklar lonceng di pojok kanan atas buat nyalakan atau matikan pengingat (ingat interval terakhir, default 60 menit). Interval tetap diatur di Settings > Water.
- Tombol: Minum (+gelas), +2 gelas, +1000, +1250, dan reset satu gelas.

Baru di v4.1
- "Accent colors" jadi "Theme" (Settings > General) dengan 4 pilihan: Blue & White (default), Red & White, Pink & White (ada sedikit biru), dan Custom.
- Custom: muncul color wheel. Geser di lingkaran: sudut = warna, makin ke tengah makin gelap (dibatasi biar tetap kebaca). Warna langsung berubah di island, tersimpan sebagai #rrggbb.
- Tema Red dulu "Red & blue", sekarang Red & White.

Baru di v4.0
- Update otomatis dari GitHub Release (lihat di atas). Cuma versi portable yang diganti otomatis.
- Installer (NSIS) dihapus dari build, sekarang cuma portable. Autostart "Start with Windows" sekarang nunjuk ke .exe portable yang asli (dulu ke folder temp).
- Bar durasi: tahan mouse buat membesar + bulatan di ujung, geser buat ubah durasi, lepas buat lompat. Klik baris lirik buat lompat ke baris itu.
- Animasi tombol play/pause (morph) dan prev/next. Matahari kecerahan muter lebih halus (pegas).

Baru di v3.6 fix (hemat RAM)
- Cache cover dan lirik di main.js dibatasi (12 cover dan 30 lirik terakhir), dulu nggak ada batasnya jadi RAM naik terus makin banyak lagu.
- media.ps1 dan sys.ps1: tiap ~30 detik sampah memori dibuang dan working set proses PowerShell diciutkan.
- Electron: heap JavaScript dibatasi (192 MB), renderer cadangan Chromium dimatiin, spellcheck dimatiin.
- Animasi yang nggak kelihatan dijeda (kilau glass pas island tertutup, kucing di halaman yang nggak aktif).
- Catatan: di Task Manager angka RAM yang turun terutama proses PowerShell dan cache. Inti Electron sendiri (Chromium) tetap ~100 MB ke atas.

Baru di v3.6
- Tombol jadi abu-abu semua (Air minum, To-do, Pomodoro, reset). Warna tema (merah atau biru) baru muncul halus pas kursor menyentuh tombolnya.
- Halaman Air minum: tambah tombol +1000 dan +1250 ml (selain +gelas dan +2 gelas).
- CPU dan RAM tampil di bar atas island terbuka (di samping jam; di Home tampil di tengah). Bar jadi merah kalau di atas 85%.
  Tahun di tanggal dilepas selama CPU & RAM tampil biar muat. Bisa dimatiin di Settings > Appearance > CPU & RAM.
  Dibaca sys.ps1 tiap ~1 detik (kernel32), jadi tetap ringan.
- To-do: tugas yang sudah dicentang punya tombol "Selesai". Klik tombol itu buat menghapus tugasnya dari daftar.

Baru di v3.5
- Halaman Home (ikon rumah, tab pertama, dan jadi halaman awal): kucing, sapaan, jam besar, tanggal, toggle Auto-shrink, dan 3 kartu
  (Fokus: klik buat mulai/jeda timer; Tugas: tugas berikutnya, klik buat buka halaman To-do; Air minum: klik buat tambah 1 gelas).
  Bisa dimatikan di Settings > Pages in the notch.
- Warna tombol Timer, To-do, dan Air minum sekarang ikut tema (Accent colors), sama kayak Kalender.
- mascot.png diperbesar (lebih tajam di Home).

Baru di v3.4
- Fix: bayangan island nggak lagi terpotong jadi kotak gelap. Window island diperbesar (840x320) dan bayangannya dikecilkan supaya muat.
- Menu halaman pindah ke bar atas (ikon tab, yang aktif putih) dan tombol gear di pojok kanan atas. Di bawah sekarang titik halaman:
  titik aktif memanjang, dan waktu pindah halaman titiknya melebar/mengecil dengan animasi. Titik juga bisa diklik.
- Judul halaman di pojok kiri atas dihapus (sudah diwakili tab yang aktif). Island terbuka jadi 240 px tinggi (dulu 228).
- Maskot sekarang kucing (mascot.png), napasnya pelan. Pengaturan "Mascot colors" jadi "Accent colors" (warna kalender dan widget).

Baru di v3.3
- Cover lagu: kalau Windows/aplikasinya nggak ngasih thumbnail (atau telat), island otomatis cari cover dari web (iTunes, lalu Deezer)
  setelah ~2 detik. Dicocokkan lewat judul + artis, jadi lebih baik kosong daripada salah cover.
  media.ps1 juga sekarang nyoba ambil thumbnail sampai ~25 detik dan nyatat alasannya kalau gagal (Settings > About > Diagnostics, baris "cover").
- Tema warna cover sekarang jalan di mode hitam DAN glass (di glass warnanya agak transparan). Berlaku di island terbuka (termasuk panel lirik) dan pill lirik.
  Perpindahan warna antar lagu dihaluskan. Bisa dimatiin di Settings > Appearance > Cover colors.
- Lirik di panel dibesarin (18 px) biar lebih kebaca.
- HUD volume/kecerahan jauh lebih halus: sys.ps1 baca volume tiap ~40 ms (kecerahan ~200 ms), dan animasinya dihitung per frame di island.js
  (bar pakai transform, gelombang speaker muncul pelan sesuai level, matahari muter ngikutin nilai). Nggak ada lagi animasi yang di-restart tiap data baru.

Baru di v3.2
- Fix: versi .exe (hasil packaging) nggak bisa jalanin media.ps1 dan sys.ps1 karena PowerShell nggak bisa baca file di dalam app.asar.
  Akibatnya musik/lirik nggak kebaca ("Pembaca media bermasalah") dan HUD volume/kecerahan nggak muncul.
  Sekarang script disalin otomatis ke %APPDATA%/dynamic-island/ps lalu dijalankan dari situ. Kalau tetap gagal, otomatis pindah ke -EncodedCommand.
- Kalau habis update: build ulang .exe-nya, atau cek dulu pakai npm start.

Baru di v3
- Player musik baca semua sesi media Windows dan pilih yang lagi Playing (YouTube di Chrome/Edge, Spotify, dll).
- Mode hitam: warna island ngikutin warna cover lagu. Mode glass: cuma cover yang berwarna.
- Pill lirik melebar atau menyusut sesuai panjang baris lirik.
- HUD volume (gelombang speaker, jadi X kalau mute) dan HUD kecerahan (matahari muter).
- Halaman Widget (kiri/kanan bisa dipilih): This week, Next prayer, Water, Focus today, World clock, Battery, Moon, Countdown.
- Warna kalender dan widget ngikutin warna tema maskot.
- Auto-shrink: mengecil kalau kursor nggak di island, normal kalau kesentuh, kebuka kalau diklik.
- Dock menu di bawah island.

File
- main.js / preload.js : proses utama, config, lirik, kontrol media, jembatan ke PowerShell
- media.ps1            : baca & kontrol media Windows (SMTC), perintah dikirim lewat file sementara
- sys.ps1              : volume, kecerahan layar, baterai
- island.html/.css/.js : tampilan island
- widgets.js           : logika dan HTML widget (jadwal sholat, fase bulan, dll)
- settings.html/.css/.js : jendela pengaturan
- icons.js             : ikon SVG bersama

Kalau media/HUD nggak jalan
- Buka Settings > About > Diagnostics. Di situ kelihatan status media.ps1 dan sys.ps1 (jalan atau nggak, error-nya apa). Klik "Copy report" buat nyalin.
- Atau jalanin test-media.bat (ngetes dua script PowerShell tanpa app, hasilnya muncul di layar).
- Log lengkap: %APPDATA%/dynamic-island/island.log
