# SPEC — Village Run

Proyek: Village Run — endless runner 3 jalur, gaya voxel art, untuk Android.
Stack: Three.js + TypeScript (strict) + Vite. Tidak ada engine atau framework lain.

## 1. Akses dan rilis
- Orientasi: portrait saja.
- Target performa: 60 fps di perangkat menengah; lantai 30 fps.
- Rilis: pribadi (tidak ada rilis ke store): tidak ada signing, tidak ada aset store.

## 2. Kontrol
- Sentuh: swipe kiri/kanan = pindah jalur, swipe atas = lompat, swipe bawah = slides.
- Keyboard (desktop): panah kiri/kanan atau A/D = pindah jalur, panah atas/W = lompat, panah bawah/S = slides.
- Tidak ada tombol panah di layar (on-screen arrow buttons).

## 3. Jalur dan lingkungan
- Jalur: causeway kerikil batu 3 jalur, melayang atas padang rumba dan sungai.
- Sisi jalur: blok rumput dengan tebing tanah di tepi, segmen jembatan kayu (papan) atas bandas sungai, pagar pagar dengan lampion di tepi. Tepi harus selalu menjaga 3 jalur tetap terbaca.
- Bioma menurut jarak (perjalanan musim): Spring Village (gameplay.jpg) -> Autumn Harvest (env-harvest.jpg) -> Winter Village di senja (env-winter.jpg).
- Setiap bioma adalah objek data `BiomeConfig` (palette, kabut, cahaya, langit, himpunan prop), bukan jalur kode terpisah. Prop bersama (kotak kayu, pohon pinus, pagar, jembatan) diwarnai ulang per bioma oleh palet; prop spesifik bioma ditambahkan.

## 4. Skala voxel (config/voxel.ts)
- 1 voxel = 0,125 unit dunia di mana-mana. Lapisan jauh boleh 2x-4x voxel.
- Lebar jalur: 24 voxel (3,0 unit).
- Tinggi pelari: 14 voxel.
- Pagar: ~20w x 8h x 4d.
- Tembok batu: ~20w x 28h x 6d.
- Kereta jerami: ~20w x 22h x 70d.
- Celah jembatan: 24w x 24d.
- Blueberry: ~6 voxel melintang.
- Cottage: 40-60 voxel lebar.

## 5. Halangan (lihat reference/obstacles.jpg)
- Pembeda utama: BENTUK, bukan hanya warna.
- Pagar kayu rendah + jerami (lompat).
- Tembok batu tinggi + peti (pindah jalur).
- Kereta jerami panjang (pindah jalur).
- Celah jembatan rusak (lompat).
- Setiap halangan harus solvable (lewati dengan kontrol yang tersedia).

## 6. Kolektibel (lihat reference/collectibles.jpg)
| Tampilan | ID internal | Poin | Efek |
|---|---|---|---|
| Blueberry | coin | 1 | Memutar dan melayang (bob) |
| Strawberry | gem | 5 | Mata uang premium langka |
| Raspberry | magnet | - | Tarik blueberry dalam radius |
| Chamomile | shield | - | Serap satu klakson, lalu 1,5s ketahanan |
| Blok 2x | multiplier | - | Ganda poin |
| Hati | heart | - | Hidupkan ulang (1 hati per nyawa, maks 1 nyawa per run) |

- ID internal tetap `coin` / `gem` / `magnet` / `shield` / `multiplier` / `heart` dalam kode dan konfigurasi. Hanya visual, ikon UI, dan nama tampilan yang menggunakan tema buah.
- Revive: 1 hati per revive, maksimal 1 revive per run.

## 7. Kesulitan
- Kecepatan: 14 -> 32 unit/detik selama ~4 menit (ease-out).
- Kompleksitas pola terbuka menurut jarak.
- Setiap pola harus solvable.

## 8. Layar (lihat reference/ui-kit.jpg)
- Main menu: adegan 3D langsung di belakangnya.
- HUD, pause, game over.
- Shop/Stats: dinonaktifkan "Coming soon".
- Gaya UI: papan kayu / pergamen.

## 9. Referensi visual (private)
- `style-ref.jpg`: referensi mood pribadi saja. Tidak menyalin papan, teks, atau desain bangunan darinya. Tidak dikirim (never ship).
- `gameplay.jpg`, `character.jpg`, `character-poses.jpg`, `obstacles.jpg`, `collectibles.jpg`, `env-harvest.jpg`, `env-winter.jpg`, `ui-kit.jpg`, `logo.jpg`, `app-icon.jpg`: target visual yang akan ditambahkan di `/reference` menyusul. Semua referensi ke `/reference` di SPEC adalah target yang akan ditambahkan, tidak ada klaim bahwa hex sudah diekstrak dari gambar (gambar belum ada saat SPEC ditulis).

## 10. Palet (config/palette.ts)
Palet PROVISIONAL dari Style Block Gemini, verifikasi ulang terhadap `/reference` saat gambar sudah ada. Jangan klaim bahwa hex diekstrak.

**Base — Spring Village**
- grass: #4CC93A #2FA32F #1E7A2E
- dirt: #8A5A3C #6B4230
- cobblestone: #7A4B55 #5E3A45
- timber (maroon): #8C3D5A
- slate roof: #5B7FA6 #3E5C86
- water: #2FA9F5 #6FD3FF
- wood: #B36A3A
- stone: #8C8A99
- cream: #F2E6C8
- gold: #FFC83D
- hood red: #D9363E
- skin: #F2B58A
- near-black: #1B1230
- sky top: #8EC5FF
- horizon: #E9C4E8

**Autumn Harvest (override/tambahan)**
- wheat: #E8B84A #C98A2B
- autumn leaves: #E4572E #F29E4C
- barn red: #B23A3A
- pumpkin: #F28C28
- sky: warm orange-pink; horizon: peach

**Winter Village (override/tambahan)**
- snow: #FFFFFF #DCEBFF
- ice: #BFEFFF
- window glow: #FFC266
- deep blue: #243B7A
- sky: deep blue-violet; horizon: pale blue

**Collectibles (proposal, provisional)**
- blueberry: #3B4FD9 (crown #2A3799, highlight #8FA3F0)
- strawberry: #E63946 (seed #FFD84D, leaf #3FA34D)
- raspberry: #D6336C #FF6B9A
- chamomile: petals #FFFFFF, center #FFC83D, glow #FFF3B0
- sparkle: #FFD84D

## 11. Kehidupan sekunder (murah, pooled)
- Asap api kompor.
- Kelang-kelang (fireflies).
- Ayam yang berjalan.
- Bendera bunting.
- Air berkedip (shimmer).
- Daun jatuh (autumn).
- Salju jatuh (winter).
