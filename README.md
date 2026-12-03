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

Baru di Nara-Island V0.6.1
- Tombol tutup app di halaman Home: ikon power di pojok kiri bawah (sejajar titik halaman). Klik sekali = siaga (tombol merah "Keluar?", 2,8 detik), klik lagi = app ditutup. Dua langkah supaya nggak keluar karena salah pencet. Sama dengan "Keluar" di menu tray.
- Panel kecerahan & volume (halaman Musik) dan panel yang sama di widget (kartu cover) sekarang punya baris dua tombol di bawah bar volume: Battery saver dan Mode pesawat. Menyala = warna tema. Dua tampilan (island + widget) selalu menampilkan keadaan yang sama. Panel island jadi 44 px lebih tinggi, panel widget juga.
  - Battery saver: cuma bisa diubah waktu laptop pakai baterai (sama seperti Windows), saat dicas / di PC tanpa baterai tombolnya redup. Windows nggak punya API resmi buat menyalakan Battery saver, jadi caranya: ambang "nyala otomatis" di rencana daya aktif (mode baterai) dinaikkan ke 100% lewat powercfg (ESBATTTHRESHOLD) dan rencana daya diterapkan ulang. Dimatikan = ambang dikembalikan ke nilai aslinya (disimpan di config sebagai bsOrig, bawaan Windows 20%). Charger dicolok = nilai asli otomatis dikembalikan, jadi Battery saver nggak ikut menyala di baterai berikutnya (mirip "aktif sampai dicas" di Windows). Statusnya dibaca sys.ps1 (GetSystemPowerStatus) tiap ~1 detik, jadi kalau diubah dari Windows, tombolnya ikut.
  - Mode pesawat: radio.ps1 (baru) mematikan semua radio yang menyala (Wi-Fi, Bluetooth, seluler, dst.) lewat Windows.Devices.Radios dan mencatat mana yang tadi dimatikan; dimatikan lagi = cuma radio itu yang dinyalakan. Status dibaca tiap panel dibuka (maks 1x per 6 dtk). Dijalankan sebagai proses PowerShell sendiri, bukan di sys.ps1, karena Windows bisa butuh beberapa detik dan akan menahan pembacaan volume/kecerahan. Catatan: ini mematikan radionya, bukan saklar "Airplane mode" internal Windows, jadi tile Mode pesawat di Windows belum tentu ikut menyala. Kalau nggak ada radio sama sekali, tombolnya redup.
  - Tombol menampilkan keadaan yang diminta langsung setelah diklik; kalau Windows menolak / gagal, tombol balik ke keadaan sebenarnya. Kegagalan tercatat di island.log (baris "battery saver:" dan "radio:").
- Teknis: preload api.quit / api.quick(k,on) / api.apGet; sys.ps1 mengirim field baru "bs" (1 aktif, 0 mati, -1 nggak terbaca); config baru bsOrig dan apOff; tinggi window 420 -> 440 px dan kanvas kaca (liquid.js SUB) 400 -> 420 px supaya panel yang lebih tinggi + bayangannya muat.
- Belum diuji di Windows asli: tampilan dan alur tombol diuji di browser headless dengan api palsu, logika main.js diuji dengan powercfg/PowerShell palsu. Pemanggilan powercfg dan Windows.Devices.Radios yang sebenarnya cuma bisa dicoba di laptop. Kalau tombol nggak berefek, kirim isi island.log (Settings > About > Open log).
- File yang berubah: island.html, island.css, island.js, icons.js, preload.js, main.js, sys.ps1, liquid.js, radio.ps1 (baru), package.json (0.6.1, + radio.ps1 di daftar file), build.bat, README.md.

Baru di Nara-Island V0.6
- Tombol slider juga ada di widget (kartu cover melayang). Letaknya di kanan baris kontrol (cermin tombol lirik di kiri): ikon slider + panah. Klik: kartu memanjang ke bawah dan menampilkan bar Kecerahan dan Volume, sama seperti panel di halaman Musik. Kalau kartu mepet tepi bawah layar, kartu naik halus supaya panelnya muat. Geser bar, klik bar, scroll = 5%, ikon speaker = mute. Dua panel (island dan kartu) selalu menampilkan nilai yang sama. Selama panel di kartu terbuka, HUD pill nggak muncul.
- Maskot Home diganti: gadis kimono sakura (foto ke-5), latar hitam dibuang jadi transparan, bagian bawah memudar ke dasar island. Interaksi mouse:
  - kursor masuk: dia "menoleh" (gambar miring 3D ke arah kursor, pegas halus), pipi merona, ada aura pink, beberapa kelopak dan hati muncul;
  - kursor bergerak: kemiringan mengikuti kursor; kursor keluar: kembali ke pose awal;
  - klik: ditekan (gepeng sedikit) lalu memantul, kelopak + hati, dan ucapan muncul di baris sapaan ("Semangat ya! ♡" dst., ikut bahasa Settings). Dielus 5x cepat = malu (pipi merah penuh, goyang, "M-malu tau…!");
  - tiga kelopak sakura juga selalu melayang pelan. Semua cuma transform/opacity, berhenti saat island tertutup / pindah halaman, dan mati di "Reduce motion". Maskot idle (mascot-peek) tidak berubah.
- Animasi Brightness diperbaiki. Penyebab (terlihat di video): kecerahan dibaca Windows (WMI) tiap 0,8 dtk, jadi bar diam ~0,8 dtk lalu melompat dalam ~4 frame, berulang. Sekarang:
  - sys.ps1: Windows memberi tahu lewat event WmiMonitorBrightnessEvent begitu kecerahan berubah (tombol Fn / slider Windows) dan selama berubah (sampai 1,6 dtk setelah perubahan terakhir) kecerahan dibaca tiap ~40 ms (~15 sampel/dtk). Di luar itu tetap hemat (1 dtk sekali; 0,6 dtk kalau event nggak didukung laptop ini). Kalau event gagal dipasang, hanya tercatat di island.log dan polling tetap jalan.
  - anim.js 1.2.0: preset pegas baru 'glide' (teredam kritis, ±0,4 dtk). HUD kecerahan dan bar slider (island + kartu) meluncur mengejar nilai terbaru, bukan melompat. Lebar bar slider tidak lagi memakai transition CSS (dulu 0,14 dtk linear, tersendat bareng polling), tapi digerakkan pegas; saat digeser tetap langsung ikut kursor.
  - showHud: kalau HUD kecerahan sudah tampil, sampel baru cuma memperbarui target dan timer (nggak layout ulang tiap sampel).
  - Uji headless (simulasi 5 langkah kecerahan): cara lama = 44 frame bergerak, lompatan maks 5,5% per frame, diam sampai 36 frame berturut-turut; cara baru = 99 frame bergerak, lompatan maks 0,96% per frame, diam maks 1 frame.
- Catatan: event WMI dan polling cepat hanya bisa diuji di Windows asli; kalau di laptopmu masih terasa patah, kirim isi island.log (Settings > About > Open log).
- File yang berubah: island.html, island.css, island.js, anim.js, sys.ps1, mascot.webp (diganti), package.json (0.6.0), build.bat, README.md.

Baru di Nara-Island V0.5.5
- Kartu cover melayang nggak lagi hilang waktu lagu habis / ganti lagu. Dulu begitu cover lagu lama dikosongkan (lagu ganti), kartu langsung menutup sendiri. Sekarang kartu tetap tampil: cover lama bertahan sampai cover lagu berikutnya ketemu, lalu bertukar dengan animasi (zoom + blur). Judul/artis di kartu ikut lagu baru. Kalau lagu berikutnya belum punya cover dalam 12 detik, kartu tampil dengan ikon not, dan cover masuk sendiri begitu ketemu. Kartu cuma menutup kalau kamu klik covernya atau mematikan Show cover.
- Cover nggak muncul untuk lagu berjudul 1 huruf (contoh: "M." - Anil Emre Daldal - Topic). Penyebabnya: pencarian cover (iTunes, Deezer, YouTube) menolak semua judul yang kurang dari 2 huruf. Sekarang judul 1 huruf diterima kalau persis sama dan artisnya juga cocok (di YouTube, nama channel-nya wajib artis yang sama supaya nggak salah cover). Percobaan cari cover juga ditambah satu kali lagi (60 detik setelah lagu mulai).
- Tombol baru di kanan bawah halaman Musik (ikon slider + panah). Klik: island memanjang ke bawah dan menampilkan dua bar, Kecerahan (ikon matahari) dan Volume (ikon speaker). Geser bar atau klik langsung di bar; scroll mouse di atas bar = geser 5%. Ikon speaker = mute / buka mute. Klik tombol lagi (atau pindah halaman / tutup island) untuk menutup panel.
  - Kecerahan cuma jalan di layar bawaan laptop (WMI), sama seperti pembacaan kecerahan sebelumnya. Di monitor eksternal bar-nya redup dan menampilkan "--".
  - HUD volume/kecerahan di pill nggak muncul selagi island terbuka (supaya nggak muncul sendiri waktu kamu menggeser bar).
- Teknis: perintah baru sys:set (vol:<0..1>, br:<0..100>, mute:<0|1>) lewat file perintah ke sys.ps1 (IslandAudio.SetVolume/SetMute, WmiSetBrightness). Tinggi window dinaikkan 320 -> 420 px dan kanvas kaca (liquid.js SUB) 280 -> 400 px supaya panel muat, termasuk di mode Glass Real refraction.
- File yang berubah: island.js, island.css, island.html, icons.js, liquid.js, main.js, preload.js, sys.ps1, package.json, build.bat, README.md.

Baru di Nara-Island V0.5.4 (perbaikan bug + hemat RAM/CPU/ukuran, semua fitur dan animasi tetap)
Bug yang diperbaiki
- Mode reduced-motion Windows (Show animations = off): lensa dock dan putaran matahari HUD nggak pernah dilukis (onFrame dilewati). Sekarang dilukis.
- Real refraction: kalau konteks WebGL hilang (reset driver, sleep/resume, remote desktop) kaca mati selamanya dan island jadi transparan. Sekarang CSS cadangan langsung menggantikan, lalu kaca dibangun ulang otomatis.
- Pomodoro: tiap 250 ms seluruh segmen ronde ditulis ulang (DOM baru terus-menerus, transisi warna segmen nggak pernah sempat jalan). Sekarang cuma diubah kalau memang berubah.
- Bunyi notifikasi: AudioContext dibiarkan hidup selamanya (thread audio nyala terus). Sekarang dihentikan setelah bunyi selesai.
- Watcher fullscreen (paling berat): handler exit-nya menjadwalkan restart tanpa syarat, sedangkan startFullscreenWatcher selalu mematikan proses yang sedang jalan. Akibatnya, begitu Settings dibuka sekali, terbentuk rantai restart tiap ~2 dtk yang nggak pernah berhenti sampai app ditutup (PowerShell baru + kompilasi C# terus-menerus, dan deteksi fullscreen/Shelf drag bisa nggak sempat bekerja). Sekarang: restart cuma kalau mode Shelf drag berubah, jendela Nara-Island dikenali lewat PID, dan kalau proses mati sendiri dicoba lagi dengan jeda makin lama.
- Lirik di island: baris lirik yang menyala sekarang cuma menyentuh 2 elemen (dulu semua <p> di-toggle tiap ganti baris).
Animasi lebih halus
- Equalizer musik dianimasikan lewat transform (compositor), bukan height (layout ulang 60x per detik selama musik diputar). Dijeda kalau pill/halamannya nggak kelihatan.
- Daftar lirik di island lebar tetap 236px (= lebar aslinya saat island 720px). Dulu teks seluruh lirik di-layout ulang tiap frame saat island melebar dan ResizeObserver memicu layout paksa tiap frame. Tampilan akhir sama.
- Mesin pegas (anim.js) nggak lagi membuat objek baru tiap frame; hasil angkanya identik (diuji 16.800 sampel).
- Kaca Real refraction: nggak ada lagi alokasi per frame (DOMMatrixReadOnly), elemen DOM di-cache, frame capture idle dibatasi ~30 fps tetap rata walau stream-nya sendiri sudah 30 fps.
Hemat RAM / GPU (Glass mode Real refraction)
- Capture layar dibatasi 1440x810 (dulu 1920x1080): kaca di-blur shader, jadi selisihnya nyaris nggak kelihatan, tapi frame pool + tekstur video ~44% lebih kecil. Mau lebih tajam/lebih hemat: ubah CAP di bagian atas liquid.js (1920x1080 = cara lama, 1280x720 = paling hemat).
- Frame rate capture ikut aktivitas: 60 fps saat island terbuka / kartu / animasi, 30 fps saat pill diam (ubah FPS di liquid.js).
- Kanvas WebGL cuma seukuran area island (800x280) selama kartu cover tertutup, dulu selalu selebar layar (~60% lebih kecil). Melebar penuh hanya saat kartu cover terbuka.
- Saat kartu terbuka, shader cuma menggambar kotak island + kotak kartu (scissor), bukan seluruh layar. Efek kaca/refraksi/lensa tetap sama.
- Kalau ada yang aneh: di liquid.js set SUBCANVAS=false dan/atau SCISSOR=false untuk balik ke cara lama.
Hemat CPU
- sys.ps1: dulu tiap 80 ms (12,5x per detik) membuat hashtable + ConvertTo-Json walau nggak ada yang berubah. Sekarang JSON cuma dibuat kalau ada nilai berubah (isinya sama persis). Query WMI kecerahan nggak lagi diulang tiap 0,8 dtk di layar yang nggak punya data kecerahan.
- fullscreen.ps1: loop 40 ms diganti 50 ms (cek fullscreen tetap ~250 ms), dan kalau Shelf drag dimatikan jadi 250 ms saja.
- Jadwal sholat dan jam dunia di-cache (dulu dihitung ulang 3-4x per render, tiap detik).
- Pomodoro dan bar progres: render ulang sekali per detik, bukan 4x.
- Config disimpan ke disk dengan penundaan 350 ms (dulu tulis sinkron tiap perubahan), dibilas saat keluar.
- Pelacak oklusi native Chromium dimatikan (overlay selalu di atas, nggak butuh).
Ukuran file
- mascot / mascot-peek / water-anim jadi WebP lossless: 676 KB menjadi 469 KB, piksel identik.
- electronLanguages = en-US: file bahasa Chromium yang nggak dipakai nggak ikut masuk installer.
- CSS mati dibuang (blur 42px yang selalu ketimpa, sheen, jelly, @property ganda).

Baru di Nara-Island V0.5.3
- Kartu di halaman Home sekarang bisa diedit dan diganti. Tiga kartu (Fokus, Tugas, Air minum) cuma isi awal. Tiap kartu bisa diganti dengan: Fokus (timer), Tugas berikutnya, Air minum, Minggu ini, Sholat berikutnya, Fokus hari ini, Jam dunia, Baterai, Bulan, Hitung mundur, atau Kosong (kartunya hilang).
  - Di island: klik tombol pensil di samping Auto-shrink (jadi centang kalau lagi mode edit), klik kartu yang mau diganti, lalu pilih isinya dari daftar (bisa discroll). Kalau kartu itu sudah dipakai di slot lain, posisinya ditukar. Klik centang buat selesai.
  - Di Settings: Widgets > Home cards. Pilih Card 1 / 2 / 3, lalu klik kartunya (gaya sama seperti Choose widgets).
  - Klik kartu (di luar mode edit): Fokus = mulai/jeda, Air = +1 gelas, Tugas = ke To-do, Minggu ini = ke Kalender, Fokus hari ini = ke Pomodoro, sisanya = ke halaman Widget.
- Tema Custom: ada pilihan gaya, Solid / Two colors / Gradient (Settings > General > Theme > Custom).
  - Solid: warna 1 + putih (sama seperti sebelumnya).
  - Two colors: pilih Color 1 dan Color 2 sendiri. Warna 2 dipakai di semua tempat yang tadinya putih (bar, teks gradasi, titik jam dunia) dan di hari weekend kalender/widget.
  - Gradient: Color 1 ke Color 2 juga dipakai sebagai gradasi di tombol dan ikon kartu Home, saklar, tanggal hari ini, centang to-do, dan segmen pomodoro.
  - Ada pratinjau yang ikut bergerak waktu wheel digeser. Warna gelap terbaca paling bagus di tombol (ikon di atasnya putih).
- Teknis: config baru homeCards, customMode, customColor2 (divalidasi di main.js). Jarak antar kolom di Home dikecilkan 12 px -> 8 px supaya tombol pensil muat.
- File yang berubah: island.js, island.css, island.html, widgets.js, settings.js, settings.css, icons.js, main.js, package.json, build.bat, README.md.

Baru di Nara-Island V0.5.2
- Notifikasi minum baru (seperti foto referensi): banner dengan logo animasi, judul "Waktunya Minum" (English: "Time to Drink"), sisa target, tombol Tunda (ingatkan lagi 10 menit) dan Sudah (tambah satu gelas). Muncul di pill, atau jatuh dari atas kalau island lagi terbuka; hilang sendiri setelah 30 detik. Tes dari Settings > Water > Test reminder.
- Logo air sekarang animasi dari video (karakter chibi dengan botol, latar kotak-kotaknya sudah dibuang jadi transparan, 6 frame di water-anim.png). Dipakai di banner minum, halaman Air, dan kartu Air di Home. Ikon kecil di tab dock tetap garis.
- Cover album: pencocokan judul sekarang mengenali huruf non-Latin (dulu Korea/Jepang/Arab selalu gagal), ada pencarian iTunes toko Indonesia, lalu cadangan terakhir thumbnail YouTube yang judulnya sama (video Topic = cover album asli). Kalau belum ketemu dicoba lagi 9 dtk dan 25 dtk kemudian. Pembaca thumbnail Windows juga tidak lagi menolak stream yang melaporkan Size 0 dan mencoba lebih lama. Log (Settings > About) mencatat "cover yt: ..." kalau jalur YouTube dipakai.
- Halaman Shelf (halaman terakhir di dock): taruh file/folder dengan menariknya ke island (island terbuka sendiri ke Shelf kalau file ditarik ke tengah-atas layar; matikan di Settings > Shelf). Cuma jalurnya yang disimpan. Klik tile = buka, klik kanan = salin file (tinggal Paste), tarik tile keluar = pakai di aplikasi lain, tombol x di sudut = keluarkan dari Shelf, Select = pilih banyak (Copy / Remove), Clear all (tekan dua kali). Maksimal 40 item.
- Teknis: fullscreen.ps1 sekarang juga melapor tombol kiri mouse (loop 40 ms) supaya window bisa dibuat menerima drop hanya selama file ditarik ke area island.
- File yang berubah: island.js, island.css, island.html, main.js, preload.js, icons.js, settings.js, fullscreen.ps1, media.ps1, package.json, build.bat, README.md, water-anim.png (baru).

Baru di Nara-Island V0.5.1
- Fix layar kedip waktu air ditambah (juga waktu centang to-do, ubah pengaturan, dll). Penyebab: renderPages() ikut dipanggil tiap config berubah, dan halaman aktif ikut dianimasikan masuk lagi dari transparan (opacity 0 -> 1). Sekarang animasi masuk halaman cuma jalan kalau halamannya memang ganti. Gauge bulat di halaman Air langsung terisi dari nilai lama ke nilai baru (0,5 dtk, dulu 0,7 dtk), tanpa kedip.
- Notifikasi Windows: lonceng sekarang goyang (berayun lalu mereda) plus gelombang tipis keluar dari lingkaran lonceng, baik di pill maupun di banner saat island terbuka. Warna lonceng dan lingkarannya ikut Theme (Blue / Red / Pink / Custom). "Reduce motion" Windows mematikan goyangannya.
- Animasi Charger Plugged: pill melebar, ikon baterai muncul membal lalu terisi sampai level sekarang (ada kilau lewat), petir menyala dan berdenyut, teks "Charger Plugged" + persen baterai menyusul dari kiri, glow hijau berdenyut dua kali. Dicabut: "Charger Unplugged" dengan baterai putih yang menyusut dari penuh ke level sekarang (merah kalau <= 20%), tanpa glow hijau. Teks di Bahasa Indonesia dan English sama-sama "Charger Plugged" / "Charger Unplugged".
- Tombol lirik (ikon kutip) di halaman Musik sekarang juga membuka/menutup panel lirik di kartu cover (widget melayang), satu saklar dengan tombol lirik di kartu. Sebelumnya cuma island yang ikut, panel lirik kartu tetap terbuka. Kartu yang baru dibuka juga langsung mengikuti status tombol lirik.
- File yang berubah: island.js, island.css, island.html, package.json, build.bat, README.md.

Baru di Nara-Island V0.5 (remix dari Shuzu Island v5.2.3.fix)
- Ganti nama: Shuzu Island -> Nara-Island (nama app, installer/portable, tray, About, appId com.nara.island, versi 0.5.0). Karena nama berubah, folder data app juga baru; saat pertama jalan, pengaturan lama dari Shuzu Island disalin otomatis kalau ada. Entri "Start with Windows" sekarang bernama NaraIsland (kalau Shuzu Island lama masih terpasang dan autostart-nya nyala, matikan dulu supaya nggak ada dua island).
- Maskot baru: mascot.png sekarang gadis chibi yang lagi tidur di atas bantal kucing (dipakai di halaman Home), latar hitam sudah dibuang jadi transparan, tetap napas pelan.
- Maskot idle gaya video: kalau idle lama dan nggak ada lagu, pill melebar sedikit (200x46) dan maskot mengintip dari tepi bawah pill. Urutannya sama seperti video: kebangun -> kaget -> senang -> penasaran -> ketiduran (zzz) -> turun ngumpet -> jeda sebentar -> muncul lagi, siklus 8,35 dtk. Gambarnya sprite 9 frame (mascot-peek.png) yang digeser pakai CSS steps(), jadi ringan; animasi cuma jalan saat pill maskot tampil. Pengaturan Mascot dan "Mascot shows after" di Settings tetap berlaku. "Reduce motion" Windows: berhenti di satu frame.
- Kartu cover + panel lirik sekarang SATU kartu nyambung (seperti foto referensi): nggak ada celah 12 px dan dua kotak terpisah lagi. Latar, kaca, tepi, dan bayangan digambar satu permukaan (#cvSurf) selebar kartu + panel lirik, jadi satu sudut bulat di keempat sisi luar. Panel lirik membuka/menutup dengan permukaan yang melebar/menyempit bareng. Warna cover, mode hitam, Glass, dan Real refraction (satu kotak shader, dulu dua) semuanya ikut. Waktu ditarik buat ubah ukuran, permukaan ikut langsung (nggak ketinggalan).
- File yang berubah: island.html, island.css, island.js, liquid.js, main.js, settings.js, package.json, build.bat, README.md, mascot.png (baru), mascot-peek.png (baru).

Baru di v5.2.3.fix
- Fix island GETER kiri/kanan saat kartu cover dibuka/ditutup (bug di video). Penyebab: window island berganti lebar 840px <-> selebar layar tiap kartu dibuka/ditutup. Windows menampilkan frame lama yang menempel di sudut kiri-atas window baru sampai layout baru selesai digambar, jadi island loncat ke kiri (kartu dibuka, terpotong tepi layar) atau ke kanan (kartu ditutup, terpotong tepi window sempit) selama beberapa frame, lalu balik ke tengah. Terlihat di video: t=0,9 dan 7,95 dtk (loncat kiri, sesaat sebelum kartu muncul) dan t=6,95 dtk (loncat kanan, kartu ditutup).
- Sekarang LEBAR window nggak pernah berubah. Window selalu selebar layar (1px lebih kecil tiap sisi, tetap di tengah, area transparan tetap tembus klik), yang berubah cuma TINGGI (tinggi normal -> setinggi layar buat kartu). Window tumbuh/menyusut ke bawah dengan sudut kiri-atas tetap dan island menempel di atas, jadi nggak ada yang bergeser. Dites: x dan lebar window konstan di semua urutan buka/tutup, skala 80-150%, dan monitor kedua/kiri; versi lama berubah-ubah.
- Kartu cover juga nggak lagi muncul terpotong di tepi kiri lalu meluncur (pengaman 700 ms di v5.2.3 dihapus). Kartu baru tampil setelah window benar-benar setinggi layar; resize yang terlewat ditangkap polling 50 ms, setBounds dicek ulang sampai 5x, pengaman terakhir 4 dtk. Kartu disembunyikan selama window belum setinggi layar. Menutup kartu saat masih menunggu nggak memainkan animasi keluar.
- Konsekuensi: window island sekarang selalu selebar layar (tinggi 320px), jadi kanvas Liquid Glass ~1,8x lebih lebar dari sebelumnya (pixel transparan saja, shader langsung berhenti di luar bentuk island).
- Log (Settings > About > buka log): baris "wide:" dan "card:" mencatat permintaan ubah ukuran, berapa ms sampai kartu tampil, ukuran window/layar, dan posisi kartu. Kalau masih ada yang aneh, kirim isi log itu.
- File yang berubah: island.js, island.css, main.js, preload.js, README.md.

Baru di v5.2.3
- Fix animasi kartu cover (bug di video): kartu dulu langsung diposisikan dan dianimasikan saat window island masih 840px, sementara window baru melebar selebar layar beberapa saat kemudian (IPC asinkron). Hasilnya kartu muncul terpotong di tepi kiri lalu meluncur ke posisinya. Sekarang kartu menunggu window benar-benar melebar (event resize + 2 frame, batas tunggu 0,7 detik), baru diposisikan dan jatuh dari bawah island seperti biasa.
- Real refraction jadi REAL-TIME: layar di belakang island dibuka sebagai aliran video (getUserMedia desktop, maks 1920x1080, 60 fps) dan tiap frame baru langsung jadi tekstur shader, jadi kaca ikut bergerak bareng video, jendela, atau wallpaper di belakangnya. Selama nyala lebih berat di GPU dan RAM (tutup island = ~30 fps). Berhenti otomatis kalau Glass/Real refraction dimatikan atau island disembunyikan karena fullscreen. Kalau aliran gagal dibuka, otomatis balik ke tangkapan layar berkala (cara lama). Sekalian menutup bug tekstur basi: dulu tangkapan hanya seukuran window sehingga bergeser/melar waktu window melebar; sekarang pemetaan memakai layar penuh + posisi window.
- Tombol lirik (ikon kutip) di kartu cover sekarang juga jadi saklar Cover colors, sama seperti tombol lirik di halaman Musik: pencet = panel lirik kartu terbuka dan warna cover nyala, pencet lagi = tertutup dan hitam polos. Toggle Cover colors di Settings tetap saklar utama.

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
