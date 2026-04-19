# check_csv.py
import csv

with open("hsk_12k_output/questions.csv", "r", encoding="utf-8") as f:
    reader = csv.reader(f)
    header = next(reader)
    
    print("Header:", header)
    print("\nSample 5 rows:\n")
    
    for i, row in enumerate(reader):
        if i >= 5:
            break
        print(f"Row {i+1}:")
        print(f"  ID: {row[0][:20]}...")
        print(f"  Level: {row[2]}")
        print(f"  Skill: {row[4]}")
        print(f"  Question: {row[5][:100]}...")
        print(f"  Options: {row[8][:100]}...")
        print(f"  Correct: {row[9]}")
        print("-" * 50)