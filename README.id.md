[English](README.md) · [العربية](README.ar.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [Čeština](README.cs.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Ελληνικά](README.el.md) · **Bahasa Indonesia** · [Gaeilge](README.ga.md) · [Italiano](README.it.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Polski](README.pl.md) · [Română](README.ro.md) · [Русский](README.ru.md) · [Español](README.es.md) · [Українська](README.uk.md) · [اردو](README.ur.md) · [ئۇيغۇرچە](README.ug.md) · [Tiếng Việt](README.vi.md)

# Moneysearch

**Temukan klien baru.** Moneysearch menemukan bisnis dengan situs web yang memerlukan perbaikan dan membantu Anda mengelola setiap prospek hingga perjanjian yang ditandatangani. Ini berjalan di komputer Anda secara gratis, tanpa memerlukan langganan berbayar atau kunci API dan lebih dari 30 kategori bisnis siap untuk dicari.

## Bagaimana cara kerjanya

1. **Mencari.** Temukan bisnis di daftar peta berdasarkan kota dan industri.
2. **Tinjauan.** Beri skor pada setiap situs web dari 0 hingga 100 berdasarkan kecepatan, tata letak seluler, dan cara pengunjung mengirimkan pertanyaan.
3. **Kelola prospek.** Lacak tahapan kesepakatan, interaksi, dan pengingat di CRM.
4. **Menjangkau.** Siapkan pesan dan audit website PDF yang disesuaikan dengan masing-masing prospek.

## Fitur

- Simpan satu catatan per perusahaan dan saring institusi publik seperti klinik dan sekolah.
- Tinjau skor situs web dan tangkapan layar seluler.
- Kumpulkan alamat email dan profil sosial dari situs web perusahaan.
- Lihat kesepakatan mana yang sudah jatuh tempo dan siapa yang harus dihubungi selanjutnya.
- Ekspor ke Excel dan Google Spreadsheet.
- Buka Moneysearch sebagai aplikasi di ponsel Anda.
- Bagikan audit situs web PDF dengan calon klien.

<details>
<summary>Mulailah</summary>

1. **Siapkan komputer Anda.** Memasang [Node.js 24](https://nodejs.org/).
2. **Instal dependensinya.**

   ```bash
   npm install
   npm run browsers
   ```

   Perintah kedua mengunduh browser Moneysearch yang digunakan untuk meninjau situs web. Jalankan sekali.

3. **Mulai Moneysearch.**

   ```bash
   npm start
   ```

4. **Membuka** [http://localhost:5180](http://localhost:5180). Anda dapat mengaksesnya dari komputer yang sama tanpa masuk.

### Pengaturan opsional

- **Pintasan dan ikon.** Berlari `powershell -ExecutionPolicy Bypass -File scripts/shortcut.ps1` untuk menambahkan pintasan Moneysearch ke desktop dan menu Start.
- **Mulailah dengan Windows.** Berlari `powershell -ExecutionPolicy Bypass -File scripts/autostart.ps1`.
- **Akses dari ponsel Anda.** Berlari `tailscale serve --bg 5180`, lalu buka alamat yang disediakan Tailscale di Chrome dan pilih **Instal aplikasi**.
- **AI -email yang dibantu.** Instal Ollama agar Moneysearch meninjau desain situs web dari tangkapan layar dan menulis ulang draf email.

Melihat [dokumen/ DEVELOPMENT.md](docs/DEVELOPMENT.md) untuk lebih jelasnya.

</details>
