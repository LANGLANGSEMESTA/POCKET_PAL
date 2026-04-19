# split_sql.py
import os

# Baca file SQL
with open("hsk_12k_output/insert_questions_fixed.sql", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Bagi menjadi 12 batch (masing-masing 1000 INSERT)
batch_size = 1000
total_lines = len(lines)

for batch_num in range(0, total_lines, batch_size):
    batch_lines = lines[batch_num:batch_num + batch_size]
    batch_file = f"hsk_12k_output/batch_{batch_num // batch_size + 1}.sql"
    
    with open(batch_file, "w", encoding="utf-8") as f:
        f.writelines(batch_lines)
    
    print(f"✅ Created: {batch_file}")

print(f"\n📁 Total: {total_lines // batch_size + 1} batch files")