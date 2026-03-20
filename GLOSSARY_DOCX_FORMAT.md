# Format File DOCX untuk Import Glossary

## Format 1: Format Sederhana (Recommended untuk bulk import cepat)

Format paling sederhana dengan hanzi dan terjemahan Inggris, dipisahkan dengan tanda pemisah.

**Contoh:**

```
三角形 : Triangle
正方形 : Square
圆形 : Circle
半径 : Radius
直径 : Diameter
面积 : Area
体积 : Volume
速度 : Velocity
加速度 : Acceleration
```

**Pemisah yang didukung:**
- `:` (titik dua)
- `：` (titik dua China)
- `|` (garis vertikal)
- Tab

---

## Format 2: Format Detail (Recommended untuk glossary lengkap)

Format yang lebih lengkap dengan semua informasi.

**Contoh:**

```
三角形
Pinyin: sānjiǎoxíng
English: Triangle
Definition: 由三条线段首尾相连组成的封闭图形
English: A closed figure formed by three line segments connected end to end
Category: Geometry
Difficulty: beginner

正方形
Pinyin: zhèngfāngxíng
English: Square
Definition: 四条边都相等且四个角都是直角的四边形
English: A quadrilateral with four equal sides and four right angles
Example: 边长为5厘米的正方形
English: A square with side length of 5 centimeters
Category: Geometry
Difficulty: beginner

速度
Pinyin: sùdù
English: Velocity
Definition: 物体运动的快慢和方向
English: The rate and direction of motion of an object
Category: Physics
Difficulty: intermediate
```

---

## Field yang Tersedia

### Format Detail:
- **Term (Chinese)**: Hanzi (必填 / Required)
- **Pinyin**: Romanisasi Pinyin (opsional)
- **English**: Terjemahan bahasa Inggris (disarankan)
- **Definition**: Definisi dalam bahasa China (opsional)
- **English** (setelah Definition): Terjemahan definisi (opsional)
- **Example**: Contoh penggunaan dalam China (opsional)
- **English** (setelah Example): Terjemahan contoh (opsional)
- **Category**: Kategori istilah (opsional)
- **Difficulty**: Tingkat kesulitan - beginner/intermediate/advanced (opsional)

---

## Tips Upload:

1. **Pilih Subject Filter dulu** sebelum upload (Mathematics/Physics/Chemistry)
2. Upload file .docx
3. Sistem akan otomatis mendeteksi format yang digunakan
4. Semua istilah yang valid akan di-import ke database

---

## Contoh File Lengkap untuk Matematika:

```
三角形
English: Triangle
Difficulty: beginner

正方形
English: Square
Difficulty: beginner

圆形
English: Circle
Difficulty: beginner

半径
Pinyin: bànjìng
English: Radius
Definition: 从圆心到圆上任意一点的线段
English: A line segment from the center to any point on the circle
Difficulty: beginner

直径
Pinyin: zhíjìng
English: Diameter
Definition: 通过圆心并且两端都在圆上的线段
English: A line segment passing through the center with both ends on the circle
Example: 这个圆的直径是10厘米
English: The diameter of this circle is 10 centimeters
Difficulty: beginner

面积
English: Area
Category: Measurement

体积
English: Volume
Category: Measurement

周长
Pinyin: zhōucháng
English: Perimeter
Definition: 围成一个图形的所有边的长度总和
English: The total length of all sides forming a figure
Difficulty: beginner
```

---

## Contoh File Sederhana:

```
三角形 : Triangle
正方形 : Square
圆形 : Circle
半径 : Radius
直径 : Diameter
面积 : Area
体积 : Volume
周长 : Perimeter
角度 : Angle
平行 : Parallel
垂直 : Perpendicular
相等 : Equal
对称 : Symmetry
坐标 : Coordinate
```
