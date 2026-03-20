# Question Bank & Dynamic Exam Generation - Panduan Lengkap

## 📚 Konsep Sistem

Sistem Question Bank adalah **bank soal terpusat** yang memungkinkan:

1. **Upload bulk soal** per kategori/subjek
2. **Auto-generate exam** dengan komposisi yang ditentukan
3. **Randomisasi soal** untuk setiap user (tidak ada yang sama)
4. **Zero manual work** - sistem 100% otomatis

---

## 🎯 Cara Kerja

### **1. Upload Soal ke Question Bank**

Admin upload soal dalam jumlah besar ke database:

```
Question Bank (Database Terpusat)
├── Mathematics
│   ├── Algebra dan Fungsi (200 soal)
│   ├── Kalkulus (150 soal)
│   ├── Geometri dan Vektor (120 soal)
│   └── Probabilitas dan Statistika (100 soal)
├── Physics
│   ├── Mechanics (150 soal)
│   └── ... dst
└── Chemistry
    └── ... dst
```

### **2. Composition Rules (Aturan Komposisi)**

Sistem sudah dikonfigurasi dengan aturan untuk Mathematics:

| Kategori | Jumlah Soal | Persentase | Difficulty Mix |
|----------|-------------|------------|----------------|
| Algebra dan Fungsi | 17 | 35% | Easy: 35%, Medium: 45%, Hard: 20% |
| Kalkulus | 14 | 30% | Easy: 30%, Medium: 50%, Hard: 20% |
| Geometri dan Vektor | 10 | 20% | Easy: 40%, Medium: 40%, Hard: 20% |
| Probabilitas dan Statistika | 7 | 15% | Easy: 45%, Medium: 40%, Hard: 15% |
| **TOTAL** | **48 soal** | **100%** | - |

### **3. Auto-Generate saat User Beli**

Ketika user membeli paket soal:

```javascript
User A beli "Mathematics Package"
  → Sistem random ambil:
     - 6 Algebra Easy + 8 Algebra Medium + 3 Algebra Hard = 17 soal
     - 4 Kalkulus Easy + 7 Kalkulus Medium + 3 Kalkulus Hard = 14 soal
     - 4 Geometri Easy + 4 Geometri Medium + 2 Geometri Hard = 10 soal
     - 3 Prob Easy + 3 Prob Medium + 1 Prob Hard = 7 soal
  → TOTAL: 48 soal UNIK untuk User A

User B beli paket yang sama
  → Sistem random ambil soal BERBEDA dari bank
  → User B dapat 48 soal BERBEDA dari User A
```

---

## 📝 Format Upload File

Upload file dalam format `.docx` dengan struktur:

```
1. Jika f(x) = 2x + 3, berapakah f(5)?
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

... (dst untuk ratusan soal)
```

### **Field yang Didukung:**

- `Difficulty:` atau `Tingkat:` → Easy, Medium, Hard
- `Category:` atau `Kategori:` → Algebra dan Fungsi, Kalkulus, dll
- `Jawaban:` atau `Answer:` → A, B, C, atau D

### **Field Optional:**

Jika tidak ada dalam file, sistem gunakan default:
- `Difficulty` → Default: Medium
- `Category` → Pakai category yang dipilih saat upload

---

## 🚀 Langkah-Langkah Upload

### **Step 1: Buka Question Bank Manager**

1. Login sebagai Admin
2. Buka Admin Panel
3. Klik tab **"Question Bank"**

### **Step 2: Pilih Subject & Category**

1. Pilih **Subject**: Mathematics, Physics, Chemistry
2. Pilih **Category**:
   - Mathematics: Algebra dan Fungsi, Kalkulus, Geometri dan Vektor, Probabilitas dan Statistika
   - Physics: Mechanics, Thermodynamics, dll
   - Chemistry: Organic, Inorganic, dll

### **Step 3: Upload File DOCX**

1. Klik area upload atau **"Upload DOCX File"**
2. Pilih file `.docx` dengan soal
3. Tunggu proses parsing & upload
4. Lihat hasil: Success / Failed count

### **Step 4: Verifikasi Upload**

Dashboard akan menampilkan:
- Total questions uploaded
- Breakdown by difficulty (Easy/Medium/Hard)
- Breakdown by category
- Statistics real-time

---

## 📊 Rekomendasi Upload

### **Jumlah Minimal per Kategori:**

Untuk variasi maksimal, upload **minimal**:

| Kategori | Minimal | Ideal | Excellent |
|----------|---------|-------|-----------|
| Algebra dan Fungsi | 50 soal | 150 soal | 300+ soal |
| Kalkulus | 50 soal | 100 soal | 250+ soal |
| Geometri dan Vektor | 40 soal | 80 soal | 200+ soal |
| Probabilitas dan Statistika | 30 soal | 60 soal | 150+ soal |

**Kenapa banyak lebih baik?**
- Setiap user dapat soal berbeda
- Lebih banyak variasi = lebih sulit bocor
- User bisa retake dengan soal baru
- Database sustainable untuk long term

### **Difficulty Distribution (Recommended):**

Per kategori, usahakan ratio:
- **40% Easy** - Untuk build confidence
- **40% Medium** - Core learning
- **20% Hard** - Challenge & differentiation

---

## 🔧 Technical Details

### **Database Schema:**

```sql
question_bank
├── id (uuid)
├── subject (text) - Mathematics, Physics, etc.
├── category (text) - Algebra, Kalkulus, etc.
├── difficulty (text) - Easy, Medium, Hard
├── chinese_text (text) - Soal dalam Chinese
├── option_a/b/c/d_chinese (text) - Pilihan jawaban
├── correct_answer (text) - A, B, C, atau D
├── times_used (integer) - Tracking usage
├── avg_correct_rate (numeric) - Analytics
└── is_active (boolean) - Enable/disable
```

### **Generation Function:**

```sql
generate_random_exam(
  p_user_id uuid,
  p_set_id uuid,
  p_subject text,
  p_exam_type text
) RETURNS uuid
```

Function ini:
1. Cek apakah user sudah punya exam untuk set ini
2. Jika belum, generate baru berdasarkan composition rules
3. Random select soal sesuai jumlah & difficulty per kategori
4. Save ke `generated_exams` table
5. Return exam ID

---

## 💡 Best Practices

### **1. Organize Upload by Category**

✅ **RECOMMENDED:**
```
Upload File 1: Algebra_Easy.docx (100 soal)
Upload File 2: Algebra_Medium.docx (100 soal)
Upload File 3: Algebra_Hard.docx (50 soal)
Upload File 4: Kalkulus_Easy.docx (80 soal)
... dst
```

❌ **TIDAK EFISIEN:**
```
Upload 1 soal per kali
Upload tanpa mark difficulty/category
```

### **2. Quality Control**

Sebelum upload:
- ✅ Pastikan semua soal punya jawaban yang benar
- ✅ Review difficulty level (jangan semua hard)
- ✅ Pastikan category konsisten
- ✅ Cek typo dan formatting

### **3. Incremental Upload**

Tidak perlu upload semua sekaligus:
1. Week 1: Upload 50 soal per kategori (MVP)
2. Week 2: Tambah 50 soal lagi
3. Week 3: Tambah 50 soal lagi
4. Terus bertambah seiring waktu

### **4. Monitor Analytics**

Dashboard menampilkan:
- Total questions in bank
- Questions by category
- Questions by difficulty
- Usage statistics (times_used)
- Success rate (avg_correct_rate)

Gunakan data ini untuk:
- Identify kategori yang kurang soal
- Balance difficulty distribution
- Remove soal yang terlalu mudah/sulit

---

## 🎓 Use Cases

### **Scenario 1: Fresh Start**

```
Situasi: Platform baru, belum ada soal
Goal: Launch dengan minimal viable product

Action Plan:
1. Upload 50 soal per kategori (total 200 soal Mathematics)
2. Test dengan beberapa user
3. Monitor hasil & feedback
4. Incremental add 20-30 soal/week
```

### **Scenario 2: Existing Platform Migration**

```
Situasi: Punya bank soal existing di Excel/Word
Goal: Migrate ke new system

Action Plan:
1. Convert to DOCX format dengan struktur yang benar
2. Categorize soal by subject & category
3. Mark difficulty level
4. Bulk upload per kategori
5. Verify dengan generate test exam
```

### **Scenario 3: Continuous Growth**

```
Situasi: Platform sudah jalan, ingin expand
Goal: Add more subjects & categories

Action Plan:
1. Create new composition rules untuk subject baru
2. Upload soal gradually
3. Test generation dengan new rules
4. Launch new subject packages
```

---

## 🔍 Testing & Validation

### **Before Launch:**

1. **Test Upload:**
   - Upload 10-20 sample soal
   - Verify parsing correct
   - Check stats dashboard

2. **Test Generation:**
   - Create test user account
   - Simulate purchase
   - Verify exam generated correctly
   - Check randomization (create 2nd test user, verify different questions)

3. **Test Composition:**
   ```sql
   -- Check if enough questions available
   SELECT category, difficulty, COUNT(*)
   FROM question_bank
   WHERE subject = 'Mathematics' AND is_active = true
   GROUP BY category, difficulty;
   ```

### **After Launch:**

Monitor:
- Generation success rate
- User feedback on difficulty
- Question distribution analytics
- System performance

---

## ⚠️ Important Notes

### **Data Safety:**

1. **NEVER delete category** dengan user aktif
2. **Backup before bulk delete** - ada "Clear Category" button (DANGER!)
3. **Test on staging** sebelum production upload
4. **Keep source files** - jangan hapus original DOCX

### **Scaling Considerations:**

- Database sudah indexed untuk fast random selection
- RLS policies ensure security
- Question reuse tracked via `times_used`
- Can handle 10,000+ questions per subject

### **Question Recycling:**

Sistem akan reuse soal across different users - ini NORMAL dan EXPECTED!
- User A dapat Question #45 dari bank
- User B dapat Question #45 dari bank (tapi mix dengan soal lain)
- Ini memaksimalkan utilization question bank

---

## 🛠️ Troubleshooting

### **Problem: Upload gagal**

Solusi:
1. Check file format (harus .docx)
2. Verify struktur file sesuai format
3. Check error messages di upload status
4. Review parsing logs

### **Problem: Exam generation error "Insufficient questions"**

Solusi:
1. Check question bank stats
2. Verify setiap kategori punya cukup soal
3. Review composition rules requirements
4. Upload more questions untuk kategori yang kurang

### **Problem: Soal tidak muncul di exam**

Solusi:
1. Check `is_active` status soal
2. Verify category & subject match
3. Check RLS policies
4. Review generated exam question_ids

---

## 📞 Support

Jika ada pertanyaan atau issue:
1. Check logs di browser console
2. Review database migration status
3. Test dengan small sample first
4. Contact technical support dengan:
   - Screenshot error
   - Sample file yang gagal
   - Expected vs actual behavior

---

## 🎯 Summary

**Question Bank System = Netflix Model untuk Soal Ujian**

Seperti Netflix punya library film besar dan recommend berbeda per user, sistem ini:
- Punya **bank soal besar** (thousands of questions)
- **Auto-generate** exam unik per user
- **Zero manual work** dari admin
- **Scalable & sustainable** long term

**Key Success Factors:**
1. ✅ Upload banyak soal (quantity matters!)
2. ✅ Categorize dengan benar
3. ✅ Balance difficulty distribution
4. ✅ Monitor & iterate based on analytics

Selamat menggunakan Question Bank System! 🚀
