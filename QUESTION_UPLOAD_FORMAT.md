# Format Upload Soal ke Question Bank

## 📝 Format File DOCX

Upload file dalam format Microsoft Word (.docx) dengan struktur berikut:

---

## ✅ Format Standar (RECOMMENDED)

```
1. Jika f(x) = 2x + 3, berapakah nilai f(5)?
A. 10
B. 11
C. 12
D. 13
Jawaban: D
Difficulty: Easy
Category: Algebra dan Fungsi

2. Tentukan turunan dari f(x) = x³ + 2x² - 5x + 1
A. 3x² + 4x - 5
B. 3x² + 2x - 5
C. 2x² + 4x - 5
D. x² + 4x - 5
Jawaban: A
Difficulty: Medium
Category: Kalkulus

3. Hitung ∫(3x² + 2x + 1)dx
A. x³ + x² + x + C
B. 3x³ + 2x² + x + C
C. x³ + 2x² + x + C
D. 3x² + x + C
Jawaban: A
Difficulty: Hard
Category: Kalkulus
```

---

## 📋 Komponen Wajib

### **1. Nomor Soal**
Format: `[Angka].` diikuti teks soal
```
1. Teks soal di sini...
```

### **2. Pilihan Jawaban (A-D)**
Format: `[Huruf].` diikuti teks pilihan
```
A. Pilihan pertama
B. Pilihan kedua
C. Pilihan ketiga
D. Pilihan keempat
```

### **3. Jawaban Benar**
Keyword yang didukung:
- `Jawaban:` A
- `Answer:` B
- `Ans:` C
- `答案:` D
- `正确答案:` A

**WAJIB diisi!** Tanpa ini, soal akan ditolak.

---

## 📋 Komponen Optional (Tapi Direkomendasikan)

### **4. Difficulty Level**

Keyword yang didukung:
- `Difficulty:` Easy/Medium/Hard
- `Tingkat:` Mudah/Sedang/Sulit
- `难度:` 简单/中等/困难
- `Level:` Easy/Medium/Hard

**Default jika tidak diisi:** Medium

**Values yang valid:**
- Easy / Mudah / 简单
- Medium / Sedang / 中等
- Hard / Sulit / 困难

### **5. Category**

Keyword yang didukung:
- `Category:` nama kategori
- `Kategori:` nama kategori
- `类别:` nama kategori
- `Topik:` nama kategori

**Default jika tidak diisi:** Category yang dipilih saat upload

**Categories untuk Mathematics:**
- Algebra dan Fungsi
- Kalkulus
- Geometri dan Vektor
- Probabilitas dan Statistika

---

## 🎯 Contoh Lengkap dengan Semua Field

```
1. Dalam sebuah segitiga ABC, jika ∠A = 60°, ∠B = 80°, berapakah ∠C?
A. 20°
B. 30°
C. 40°
D. 50°
Jawaban: C
Difficulty: Easy
Category: Geometri dan Vektor

2. Jika vektor a = (2, 3) dan b = (4, 5), berapakah a · b (dot product)?
A. 20
B. 21
C. 22
D. 23
Jawaban: D
Difficulty: Medium
Category: Geometri dan Vektor

3. Tentukan hasil dari lim(x→0) (sin x)/x
A. 0
B. 1
C. ∞
D. Tidak terdefinisi
Jawaban: B
Difficulty: Hard
Category: Kalkulus
```

---

## 📊 Tips Formatting

### **✅ DO:**

1. **Consistent numbering:**
   ```
   1. Soal pertama...
   2. Soal kedua...
   3. Soal ketiga...
   ```

2. **Clear option labels:**
   ```
   A. Opsi A
   B. Opsi B
   C. Opsi C
   D. Opsi D
   ```

3. **One blank line between questions (optional):**
   ```
   Jawaban: A
   Difficulty: Easy

   2. Soal berikutnya...
   ```

4. **Use special characters (kami support!):**
   ```
   ∫, ∑, √, π, ≠, ≤, ≥, °, ², ³
   ```

### **❌ DON'T:**

1. **Skip question numbers:**
   ```
   ❌ Soal tanpa nomor di awal
   ```

2. **Mixed option formats:**
   ```
   ❌ 1) Option satu
   ❌ a. Option dua
   ```

3. **Missing answer key:**
   ```
   ❌ Soal tanpa field "Jawaban:"
   ```

4. **Wrong answer values:**
   ```
   ❌ Jawaban: 1
   ❌ Jawaban: Opsi A
   ✅ Jawaban: A
   ```

---

## 🔢 Bulk Upload Example

File dengan 5 soal Algebra:

```
1. Jika 2x + 5 = 15, berapakah nilai x?
A. 3
B. 4
C. 5
D. 6
Jawaban: C
Difficulty: Easy
Category: Algebra dan Fungsi

2. Selesaikan persamaan x² - 5x + 6 = 0
A. x = 1 atau x = 6
B. x = 2 atau x = 3
C. x = -2 atau x = -3
D. x = 1 atau x = 5
Jawaban: B
Difficulty: Medium
Category: Algebra dan Fungsi

3. Jika f(x) = 3x² + 2x - 1, berapakah f(2)?
A. 13
B. 14
C. 15
D. 16
Jawaban: C
Difficulty: Easy
Category: Algebra dan Fungsi

4. Tentukan invers dari fungsi f(x) = 2x + 3
A. f⁻¹(x) = (x - 3)/2
B. f⁻¹(x) = (x + 3)/2
C. f⁻¹(x) = 2x - 3
D. f⁻¹(x) = (3 - x)/2
Jawaban: A
Difficulty: Medium
Category: Algebra dan Fungsi

5. Jika log₂(x) + log₂(x-1) = 1, berapakah nilai x?
A. 1
B. 2
C. 3
D. 4
Jawaban: B
Difficulty: Hard
Category: Algebra dan Fungsi
```

**Hasil upload:** 5 soal akan masuk ke question bank dengan distribusi:
- 2 Easy
- 2 Medium
- 1 Hard
- Semua kategori: Algebra dan Fungsi

---

## 🎓 Multi-Category Upload

Jika ingin upload berbagai kategori dalam satu file:

```
1. Soal tentang algebra...
A. ...
Jawaban: A
Category: Algebra dan Fungsi
Difficulty: Easy

2. Soal tentang kalkulus...
A. ...
Jawaban: B
Category: Kalkulus
Difficulty: Medium

3. Soal tentang geometri...
A. ...
Jawaban: C
Category: Geometri dan Vektor
Difficulty: Easy

4. Soal tentang probabilitas...
A. ...
Jawaban: D
Category: Probabilitas dan Statistika
Difficulty: Hard
```

**Parser otomatis sort ke kategori masing-masing!**

---

## ⚡ Quick Start Template

Copy template ini ke Word document:

```
1. [ISI SOAL DI SINI]
A. [Pilihan A]
B. [Pilihan B]
C. [Pilihan C]
D. [Pilihan D]
Jawaban: [A/B/C/D]
Difficulty: [Easy/Medium/Hard]
Category: [Algebra dan Fungsi/Kalkulus/Geometri dan Vektor/Probabilitas dan Statistika]

2. [ISI SOAL DI SINI]
A. [Pilihan A]
B. [Pilihan B]
C. [Pilihan C]
D. [Pilihan D]
Jawaban: [A/B/C/D]
Difficulty: [Easy/Medium/Hard]
Category: [Algebra dan Fungsi/Kalkulus/Geometri dan Vektor/Probabilitas dan Statistika]
```

Copy-paste template di atas sebanyak yang Anda butuhkan, lalu isi!

---

## 🔍 Validation Checklist

Sebelum upload, pastikan:

- [ ] Semua soal punya nomor urut
- [ ] Setiap soal punya 4 pilihan (A-D)
- [ ] Setiap soal punya jawaban yang benar
- [ ] Difficulty level konsisten dengan kesulitan soal
- [ ] Category sesuai dengan topik soal
- [ ] Tidak ada typo di keyword (Jawaban, Difficulty, Category)
- [ ] File format adalah .docx (bukan .doc atau .pdf)

---

## 📞 Troubleshooting

### **Upload gagal parse:**
- Cek apakah format nomor soal benar (`1.` bukan `1)` atau `1-`)
- Cek apakah pilihan jawaban A-D (bukan a-d atau 1-4)
- Cek apakah ada field "Jawaban:"

### **Soal masuk tapi dengan data salah:**
- Review difficulty & category di file
- Pastikan tidak ada extra spaces
- Pastikan keyword exact match (case-sensitive untuk values)

### **Sebagian soal masuk, sebagian gagal:**
- Lihat error log di upload result
- Biasanya karena missing "Jawaban:" field
- Fix soal yang gagal dan re-upload

---

## 🎯 Best Practices

1. **Start small:** Upload 10-20 soal test dulu
2. **Verify parsing:** Cek hasil upload di dashboard
3. **Iterate:** Kalau berhasil, lanjut upload bulk
4. **Keep originals:** Simpan file .docx original sebagai backup
5. **Version control:** Beri nama file dengan versi (Algebra_v1.docx, Algebra_v2.docx)

---

Selamat mengupload! 🚀

Jika ada pertanyaan, hubungi technical support atau lihat `QUESTION_BANK_GUIDE.md` untuk panduan lengkap sistem.
