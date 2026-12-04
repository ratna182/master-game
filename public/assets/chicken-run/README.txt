Chicken Road 3D Runner - model OBJ opsional.

Taruh file .obj di folder ini, lalu daftarkan di manifest.json:

{
  "models": [
    { "slot": "chicken", "file": "ayam.obj", "mtl": "ayam.mtl", "scale": 1 }
  ]
}

Slot yang didukung: chicken, coin, orb, slime, barrel, egg.
- mtl opsional (tanpa itu model tetap dimuat dengan material default).
- scale opsional, pengali ukuran setelah normalisasi otomatis.
- File yang gagal dimuat akan tetap memakai aset prosedural bawaan.
- Setelah mengubah file, jalankan: npm run build
