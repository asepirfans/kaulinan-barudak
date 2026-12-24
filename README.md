# Kaulinan Barudak

Tujuh permainan anak kampung Sunda dalam satu game 3D di browser: Bola Sawah, Voli Sawah, Balap Renang di Balong, Ucing Sumput, Ngadu Kaleci, Langlayangan, dan Popolisian. Ada album kartu umbul dan Piala Antar Kampung.

**Main di sini:** https://asepirfans.github.io/kaulinan-barudak/

Bisa dipasang di layar utama HP dan dimainkan tanpa internet.

## Isi folder

- `docs/`: versi jadi. Jangan diedit langsung. Isinya sama dengan cabang `gh-pages`, yang ditayangkan GitHub Pages.
- `src/`, `css/`, `index.html`: kode game. Aturan tiap permainan ada di `src/sim-*.js`.
- `aset/`: karakter, gerakan, tekstur, dan gambar kartu.
- `tools/`: skrip pembuat karakter, logo, dan versi jadi.

## Bikin ulang versi jadi

```bash
npm install
python3 tools/pwa.py node_modules/three tools/huruf docs
```

Setelah `docs/` di-commit, tayangkan dengan:

```bash
sh tools/tayang.sh
```

Sumber dan lisensi bahan ada di `aset/LISENSI.txt`.

## Bikin ulang karakter

Bentuk dasarnya dari rumus di `tools/kartun.mjs`, lalu dipahat di Blender (kain dijatuhkan, helai rambut, bayangan lipatan). Butuh Python 3.13 dan `pip install bpy==5.3.1 pillow`.

```bash
mkdir -p mentah
MENTAH=mentah node tools/kartun.mjs ./node_modules/meshoptimizer asep
python tools/blender_karakter.py mentah aset asep 1024 8
DARI=mentah node tools/kartun.mjs ./node_modules/meshoptimizer asep
```
