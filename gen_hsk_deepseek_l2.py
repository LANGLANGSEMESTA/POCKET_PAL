import json, time, requests, uuid, random, os
from hsk_vocab import HSK_L1, HSK_L2_NEW
from hsk_l2_picturable import (VOCAB_PICTURABLE_L2_ALL, VOCAB_PICTURABLE_L2_NEW,
                                 VOCAB_L2_TEXT, VOCAB_WRITING_P2, VOCAB_L2_LOCATIONS)

DEEPSEEK_KEY  = "sk-3bb12a56b3cb49b49041f36e01a3e4b8"
HARD_LIMIT    = 3.00
PRICE_IN      = 0.27
PRICE_OUT     = 1.10
MAX_RETRY     = 2
MODEL         = "deepseek-chat"
SETS          = 10   # 10 set × 60 soal = 600

total_in=0; total_out=0; total_usd=0.0; results=[]; failed=[]

CHECKPOINT_FILE = "hsk_l2_checkpoint.json"

def save_checkpoint():
    with open(CHECKPOINT_FILE,"w",encoding="utf-8") as f:
        json.dump({"results":results,"failed":failed,
                   "total_usd":total_usd,"done":len(results)+len(failed)},f,ensure_ascii=False)

def load_checkpoint():
    global results, failed, total_usd
    if os.path.exists(CHECKPOINT_FILE):
        with open(CHECKPOINT_FILE,"r",encoding="utf-8") as f:
            data = json.load(f)
        results = data.get("results",[])
        failed  = data.get("failed",[])
        total_usd = data.get("total_usd",0.0)
        print(f"♻️  Resume dari checkpoint: {len(results)} soal, ${total_usd:.4f}")
        return data.get("done",0)
    return 0

def cost(i,o): return (i/1e6*PRICE_IN)+(o/1e6*PRICE_OUT)
def check_limit():
    if total_usd >= HARD_LIMIT:
        print(f"\n🛑 HARD LIMIT ${HARD_LIMIT}"); save_all(); exit(1)

# Whitelist vocab L1+L2
L1_WORDS = set(w[0] for w in HSK_L1)
L2_WORDS = L1_WORDS | set(w[0] for w in HSK_L2_NEW)
L2_WHITELIST = " ".join(list(L2_WORDS)[:150])  # sample untuk prompt

SYSTEM = """You are an HSK 3.0 Level 2 exam question generator.
CRITICAL: Output ONLY a raw JSON object. Do NOT use markdown. Do NOT write ```json.
Start response directly with { and end with }. No text before or after.
Rules:
- Use HSK Level 1+2 vocabulary only
- Natural Chinese sentences, grammatically correct
- No newlines inside string values (use space instead)
- Audio sentences max 15 characters"""

# ── FORMAT RESMI HSK L2 (60 soal per set) ─────────────────────
# Listening P1: 5 soal — kalimat → 1 gambar → T/F
# Listening P2: 10 soal — dialog pendek → 6 gambar → pilih 1
# Listening P3: 10 soal — dialog panjang + pertanyaan → 3 opsi teks
# Reading P1:   5 soal — kalimat → pilih gambar
# Reading P2:   5 soal — kalimat blank → pilih kata (A-F)
# Reading P3:   5 soal — 2 kalimat → apakah konsisten T/F
# Reading P4:  10 soal — cari pasangan kalimat (20 kalimat → 10 pasang)
# Writing P1:   5 soal — lihat gambar → ketik karakter
# Writing P2:   5 soal — baca pinyin hint → ketik karakter

QTYPES = [
    {"qt":"L2_P1","part":1,"skill":"listening","count":5,
     "desc":"Audio: 1 sentence. Paper: 1 emoji. Judge T/F if image matches audio."},
    {"qt":"L2_P2","part":2,"skill":"listening","count":10,
     "desc":"Audio: short 2-line dialog 男女. Paper: 6 emoji options A-F. Pick correct one."},
    {"qt":"L2_P3","part":3,"skill":"listening","count":10,
     "desc":"Audio: longer dialog + question at end. Paper: 3 Chinese text options A-C. Pick correct answer."},
    {"qt":"L2_R1","part":1,"skill":"reading","count":5,
     "desc":"Paper: 1 sentence + 3 emoji options. Pick emoji matching the sentence."},
    {"qt":"L2_R2","part":2,"skill":"reading","count":5,
     "desc":"Paper: sentence with 1 blank + 6 Chinese word choices A-F. Pick best fit word."},
    {"qt":"L2_R3","part":3,"skill":"reading","count":5,
     "desc":"Paper: 2 sentences. Judge if sentence 2 is consistent with sentence 1. T/F."},
    {"qt":"L2_R4","part":4,"skill":"reading","count":10,
     "desc":"Paper: find matching pairs from 20 sentences (10 pairs). Each question: pick which sentence from B-group matches A-group sentence."},
    {"qt":"L2_W1","part":1,"skill":"writing","count":5,
     "desc":"Paper: 1 image (emoji). User must TYPE the correct Chinese character(s) for what the image shows."},
    {"qt":"L2_W2","part":2,"skill":"writing","count":5,
     "desc":"Paper: sentence with blank + pinyin hint in parentheses. User must TYPE the correct Chinese character(s)."},
]

def get3(vocab_list, correct):
    zh,trad,py,en,em = correct
    pool = [w for w in vocab_list if w[0]!=zh and w[4]]
    d = random.sample(pool, min(2,len(pool)))
    opts = [
        {"emoji":em,"word_zh":zh,"word_traditional":trad,"pinyin":py,"en":en,"is_correct":True},
        {"emoji":d[0][4],"word_zh":d[0][0],"word_traditional":d[0][1],"pinyin":d[0][2],"en":d[0][3],"is_correct":False},
        {"emoji":d[1][4],"word_zh":d[1][0],"word_traditional":d[1][1],"pinyin":d[1][2],"en":d[1][3],"is_correct":False},
    ]
    random.shuffle(opts)
    return opts

def get6(vocab_list, correct):
    zh,trad,py,en,em = correct
    pool = [w for w in vocab_list if w[0]!=zh and w[4]]
    d = random.sample(pool, min(5,len(pool)))
    opts = [{"emoji":em,"word_zh":zh,"word_traditional":trad,"pinyin":py,"en":en,"is_correct":True}]
    for w in d:
        opts.append({"emoji":w[4],"word_zh":w[0],"word_traditional":w[1],"pinyin":w[2],"en":w[3],"is_correct":False})
    random.shuffle(opts)
    return opts[:6]

def exj(text):
    text = text.strip()
    if "```" in text:
        parts = text.split("```")
        for p in parts:
            p = p.strip()
            if p.startswith("json"): p = p[4:].strip()
            if p.startswith("{"): text = p; break
    try: return json.loads(text)
    except: pass
    try:
        s=text.index('{'); depth=0
        for i,c in enumerate(text[s:],s):
            if c=='{': depth+=1
            elif c=='}':
                depth-=1
                if depth==0: return json.loads(text[s:i+1])
    except: pass
    return None

def prep(spec, vocab):
    zh,trad,py,en,em = vocab[0],vocab[1],vocab[2],vocab[3],vocab[4]
    qt = spec["qt"]
    pi=None; po=None; pa=None

    if qt == "L2_P1":
        match = random.random() > 0.35
        if match:
            pi=[{"emoji":em,"word_zh":zh,"word_traditional":trad,"pinyin":py,"en":en,"is_correct":True}]
            po=["A. 对 ✓","B. 错 ✗"]; pa="A. 对 ✓"
        else:
            wr=random.choice([w for w in VOCAB_PICTURABLE_L2_ALL if w[0]!=zh and w[4]])
            pi=[{"emoji":wr[4],"word_zh":wr[0],"word_traditional":wr[1],"pinyin":wr[2],"en":wr[3],"is_correct":False}]
            po=["A. 对 ✓","B. 错 ✗"]; pa="B. 错 ✗"

    elif qt == "L2_P2":
        opts6 = get6(VOCAB_PICTURABLE_L2_ALL, vocab)
        pi = opts6
        lb=list("ABCDEF")
        ci=next(i for i,o in enumerate(pi) if o["is_correct"])
        po=[f"{lb[i]}. {pi[i]['emoji']}" for i in range(6)]
        pa=lb[ci]

    elif qt == "L2_P3":
        # 3 opsi teks — tentang lokasi/aktivitas/orang
        locs = [w for w in VOCAB_L2_LOCATIONS if w[0]!=zh]
        dist = random.sample(locs, min(2,len(locs)))
        aw=[vocab]+dist; random.shuffle(aw)
        if vocab not in aw: aw[0]=vocab
        lb=["A","B","C"]
        po=[f"{lb[i]}. {aw[i][0]}" for i in range(min(3,len(aw)))]
        ci=aw.index(vocab); pa=f"{lb[ci]}. {zh}"

    elif qt == "L2_R1":
        opts3 = get3(VOCAB_PICTURABLE_L2_ALL, vocab)
        pi=opts3; lb=["A","B","C"]
        ci=next(i for i,o in enumerate(pi) if o["is_correct"])
        po=[f"{lb[i]}. {pi[i]['emoji']}" for i in range(3)]
        pa=lb[ci]

    elif qt == "L2_R2":
        # 6 kata untuk fill blank
        txt_pool = VOCAB_L2_TEXT + [list(w) for w in VOCAB_PICTURABLE_L2_NEW]
        dist=random.sample([w for w in txt_pool if w[0]!=zh], min(5,len(txt_pool)-1))
        aw=[vocab]+dist; random.shuffle(aw); aw=aw[:6]
        if vocab not in aw: aw[0]=vocab
        lb=list("ABCDEF")
        po=[f"{lb[i]}. {aw[i][0]}（{aw[i][2]}）" for i in range(6)]
        ci=aw.index(vocab); pa=f"{lb[ci]}. {zh}（{py}）"

    elif qt == "L2_R3":
        # T/F konsistensi 2 kalimat
        match=random.random()>0.4
        po=["A. 一致 ✓","B. 不一致 ✗"]
        pa="A. 一致 ✓" if match else "B. 不一致 ✗"

    elif qt == "L2_R4":
        # Pasangkan kalimat — A group dengan B group
        dist=random.sample([w for w in VOCAB_PICTURABLE_L2_ALL if w[0]!=zh], min(4,len(VOCAB_PICTURABLE_L2_ALL)-1))
        aw=[vocab]+dist; random.shuffle(aw)
        if vocab not in aw: aw[0]=vocab
        lb=list("ABCDE")
        po=[f"{lb[i]}. (response about {aw[i][0]})" for i in range(min(5,len(aw)))]
        ci=aw.index(vocab); pa=lb[ci]

    elif qt == "L2_W1":
        # Writing: lihat gambar, ketik karakter
        pi=[{"emoji":em,"word_zh":zh,"word_traditional":trad,"pinyin":py,"en":en,"is_correct":True}]
        po=[]; pa=zh  # user ketik karakter

    elif qt == "L2_W2":
        # Writing: isi blank dari pinyin hint
        # Pilih dari VOCAB_WRITING_P2 kalau vocab ada di sana
        w2_match = next((w for w in VOCAB_WRITING_P2 if w[0]==zh), None)
        if w2_match:
            po=[f"({py})"]  # pinyin hint
            pa=zh
        else:
            po=[f"({py})"]
            pa=zh

    return pi, po, pa

def call(spec, vocab, sn, qn):
    global total_in, total_out, total_usd
    check_limit()

    zh,trad,py,en,em = vocab[0],vocab[1],vocab[2],vocab[3],vocab[4]
    qt = spec["qt"]
    pi, po, pa = prep(spec, vocab)

    # Buat user prompt per tipe
    if qt == "L2_P1":
        audio_note = f"Write natural sentence about {zh} (max 15 chars, HSK L1+L2 only)"
        user = f"""Generate HSK L2 {qt} question.
Task: {spec['desc']}
Vocab: {zh}({trad})[{py}]={en}{em}
image_options: {json.dumps(pi,ensure_ascii=False)}
options: {json.dumps(po,ensure_ascii=False)}
correct_answer: {json.dumps(pa)}
{audio_note}
Return JSON: audio_script question_text_zh question_text_traditional question_text_en shown_word_zh shown_word_traditional shown_word_pinyin shown_word_en shown_word_emoji image_options options correct_answer explanation_en"""

    elif qt == "L2_P2":
        user = f"""Generate HSK L2 {qt} question.
Task: {spec['desc']}
Vocab: {zh}({trad})[{py}]={en}{em}
image_options: {json.dumps(pi,ensure_ascii=False)}
options: {json.dumps(po,ensure_ascii=False)}
correct_answer: {json.dumps(pa)}
Write natural 2-line 男女 dialog about {zh}. Join lines with space not newline.
Return JSON: audio_script question_text_zh question_text_traditional question_text_en shown_word_zh shown_word_traditional shown_word_pinyin shown_word_en shown_word_emoji image_options options correct_answer explanation_en"""

    elif qt == "L2_P3":
        user = f"""Generate HSK L2 {qt} question.
Task: {spec['desc']}
Vocab: {zh}({trad})[{py}]={en}{em}
options: {json.dumps(po,ensure_ascii=False)}
correct_answer: {json.dumps(pa)}
Write a 3-4 line dialog then a question about {zh}. All joined with space.
Return JSON: audio_script question_text_zh question_text_traditional question_text_en shown_word_zh shown_word_traditional shown_word_pinyin shown_word_en shown_word_emoji image_options(null) options correct_answer explanation_en"""

    elif qt == "L2_R1":
        user = f"""Generate HSK L2 {qt} question.
Task: {spec['desc']}
Vocab: {zh}({trad})[{py}]={en}{em}
image_options: {json.dumps(pi,ensure_ascii=False)}
options: {json.dumps(po,ensure_ascii=False)}
correct_answer: {json.dumps(pa)}
Write 1 natural sentence about {zh} for the question_text_zh.
Return JSON: audio_script(null) question_text_zh question_text_traditional question_text_en shown_word_zh shown_word_traditional shown_word_pinyin shown_word_en shown_word_emoji image_options options correct_answer explanation_en"""

    elif qt == "L2_R2":
        user = f"""Generate HSK L2 {qt} question.
Task: {spec['desc']}
Vocab: {zh}({trad})[{py}]={en}{em}
options: {json.dumps(po,ensure_ascii=False)}
correct_answer: {json.dumps(pa)}
Write sentence with blank where {zh} fits naturally. Use ___ for blank.
Return JSON: audio_script(null) question_text_zh(sentence with ___) question_text_traditional question_text_en shown_word_zh shown_word_traditional shown_word_pinyin shown_word_en shown_word_emoji image_options(null) options correct_answer explanation_en"""

    elif qt == "L2_R3":
        user = f"""Generate HSK L2 {qt} question.
Task: {spec['desc']}
Vocab: {zh}({trad})[{py}]={en}{em}
options: {json.dumps(po,ensure_ascii=False)}
correct_answer: {json.dumps(pa)}
Write 2 sentences about {zh}. If correct_answer is A(一致), sentence 2 should be consistent with sentence 1. If B(不一致), sentence 2 should contradict sentence 1.
Format question_text_zh as: "句子一：[sentence1] 句子二：[sentence2]"
Return JSON: audio_script(null) question_text_zh question_text_traditional question_text_en shown_word_zh shown_word_traditional shown_word_pinyin shown_word_en shown_word_emoji image_options(null) options correct_answer explanation_en"""

    elif qt == "L2_R4":
        user = f"""Generate HSK L2 {qt} question.
Task: {spec['desc']}
Vocab: {zh}({trad})[{py}]={en}{em}
correct_answer: {json.dumps(pa)}
Write a statement sentence (A-group) and 3 response options (B-group) about {zh}.
options should be 3 Chinese response sentences A/B/C where {pa} is the correct response.
Return JSON: audio_script(null) question_text_zh(the A-group statement) question_text_traditional question_text_en shown_word_zh shown_word_traditional shown_word_pinyin shown_word_en shown_word_emoji image_options(null) options(3 response sentences) correct_answer explanation_en"""

    elif qt == "L2_W1":
        user = f"""Generate HSK L2 {qt} writing question.
Task: {spec['desc']}
Vocab: {zh}({trad})[{py}]={en}{em}
image_options: {json.dumps(pi,ensure_ascii=False)}
correct_answer: {json.dumps(pa)}
User will see emoji {em} and must type the Chinese characters.
question_text_zh should be instruction like "看图写汉字。"
Return JSON: audio_script(null) question_text_zh question_text_traditional question_text_en shown_word_zh shown_word_traditional shown_word_pinyin shown_word_en shown_word_emoji image_options options([]) correct_answer explanation_en"""

    elif qt == "L2_W2":
        # Pilih kalimat dari VOCAB_WRITING_P2 kalau ada
        w2 = next((w for w in VOCAB_WRITING_P2 if w[0]==zh), None)
        if w2:
            sentence = w2[5].replace("___", f"___（{py}）")
        else:
            sentence = f"___（{py}）"
        user = f"""Generate HSK L2 {qt} writing question.
Task: {spec['desc']}
Vocab: {zh}({trad})[{py}]={en}{em}
correct_answer: {json.dumps(pa)}
question_text_zh should be this sentence with pinyin hint: "{sentence}"
User must type the correct Chinese characters for the blank.
Return JSON: audio_script(null) question_text_zh("{sentence}") question_text_traditional question_text_en shown_word_zh shown_word_traditional shown_word_pinyin shown_word_en shown_word_emoji image_options(null) options([]) correct_answer explanation_en"""

    for att in range(MAX_RETRY+1):
        try:
            r = requests.post(
                "https://api.deepseek.com/v1/chat/completions",
                headers={"Authorization":f"Bearer {DEEPSEEK_KEY}","Content-Type":"application/json"},
                json={"model":MODEL,"max_tokens":800,
                      "messages":[{"role":"system","content":SYSTEM},{"role":"user","content":user}]},
                timeout=45
            )
            if r.status_code!=200: time.sleep(2); continue
            d=r.json()
            it=d["usage"]["prompt_tokens"]; ot=d["usage"]["completion_tokens"]
            total_in+=it; total_out+=ot; total_usd+=cost(it,ot)
            q=exj(d["choices"][0]["message"]["content"])
            if q:
                q["options"]=po if po else []
                q["correct_answer"]=pa
                q["image_options"]=pi
                if q.get("audio_script"):
                    q["audio_script"]=q["audio_script"].replace("\n"," ").replace("\r"," ")
                return q
            if att<MAX_RETRY: time.sleep(1)
        except Exception as e:
            if att<MAX_RETRY: time.sleep(1)
    return None

def build_row(q, spec, vocab, sn):
    img=q.get("image_options")
    return {
        "id":str(uuid.uuid4()),"exam_type":"HSK","level_hsk":"HSK2","level_tocfl":None,
        "skill":spec["skill"],"question_type":spec["qt"],
        "part_number":spec["part"],"set_number":sn,
        "question_text":q.get("question_text_zh",""),
        "term_traditional":q.get("question_text_traditional",""),
        "pinyin":vocab[2],
        "audio_script":q.get("audio_script"),
        "audio_url":None,
        "image_options":json.dumps(img,ensure_ascii=False) if img else None,
        "options":json.dumps(q.get("options",[]),ensure_ascii=False),
        "correct_answer":q.get("correct_answer",""),
        "explanation":None,
        "explanation_en":q.get("explanation_en",""),
    }

def save_sql(rows, fname):
    if not rows: return
    cols=["id","exam_type","level_hsk","level_tocfl","skill","question_type","part_number",
          "set_number","question_text","term_traditional","pinyin","audio_script","audio_url",
          "image_options","options","correct_answer","explanation","explanation_en","created_at"]
    def e(v):
        if v is None: return "NULL"
        if isinstance(v,int): return str(v)
        return "'"+str(v).replace("'","''")+"'"
    cs=",".join(f'"{c}"' for c in cols)
    rs=[]
    for r in rows:
        v=[e(r["id"]),e("HSK"),e("HSK2"),"NULL",e(r["skill"]),e(r["question_type"]),
           str(r["part_number"]),str(r["set_number"]),e(r["question_text"]),
           e(r["term_traditional"]),e(r["pinyin"]),e(r["audio_script"]),"NULL",
           e(r["image_options"]),e(r["options"]),e(r["correct_answer"]),"NULL",
           e(r["explanation_en"]),"NOW()"]
        rs.append(f"  ({','.join(v)})")
    sql=f'INSERT INTO "public"."question_bank_hsk_tocfl" ({cs}) VALUES\n'+",\n".join(rs)+";"
    os.makedirs(os.path.dirname(fname) if os.path.dirname(fname) else '.', exist_ok=True)
    with open(fname,"w",encoding="utf-8") as f: f.write(sql)
    print(f"  💾 {fname} ({len(rows)} rows)")

def save_all():
    if not results: return
    third=len(results)//3
    save_sql(results[:third], "hsk_l2_p1.sql")
    save_sql(results[third:third*2], "hsk_l2_p2.sql")
    save_sql(results[third*2:], "hsk_l2_p3.sql")

# ── MAIN ──────────────────────────────────────────────────────
done_start = load_checkpoint()
print("="*60)
print(f"HSK L2 FULL GENERATE — {SETS} sets × 60 soal = {SETS*60}")
print(f"Model: DeepSeek | Hard limit: ${HARD_LIMIT}")
print(f"Vocab picturable: {len(VOCAB_PICTURABLE_L2_ALL)}")
print("="*60)

total_target=SETS*60; done=0

for sn in range(1,SETS+1):
    print(f"\n── SET {sn}/{SETS} ──")
    used=set()

    for spec in QTYPES:
        # Pilih vocab pool yang sesuai per tipe
        if spec["qt"] in ["L2_W1","L2_W2"]:
            pool = VOCAB_WRITING_P2
        elif spec["qt"] in ["L2_P3","L2_R2","L2_R3","L2_R4"]:
            pool = [list(w)+[""] for w in VOCAB_PICTURABLE_L2_ALL] + [[w[0],w[1],w[2],w[3],""] for w in VOCAB_L2_TEXT]
            pool = VOCAB_PICTURABLE_L2_ALL
        else:
            pool = VOCAB_PICTURABLE_L2_ALL

        for _ in range(spec["count"]):
            available=[w for w in pool if w[0] not in used]
            if not available: used.clear(); available=pool.copy()
            vocab=random.choice(available)
            used.add(vocab[0])

            done+=1

            # Skip kalau sudah ada di checkpoint
            if done <= done_start:
                continue

            q=call(spec,vocab,sn,done)

            if q:
                results.append(build_row(q,spec,vocab,sn))
                if len(results)%10==0:
                    save_checkpoint()
                    print(f"  ✅ {done}/{total_target} | 💰 ${total_usd:.3f}")
            else:
                failed.append(f"S{sn}_{spec['qt']}")
                if done%20==0:
                    print(f"  ⚠️  {done}/{total_target} | failed:{len(failed)}")

            time.sleep(0.1)

print(f"\n{'='*60}")
print(f"✅ Generated : {len(results)}/{total_target}")
print(f"❌ Failed    : {len(failed)}")
print(f"💰 Cost      : ${total_usd:.4f}")
if results:
    print(f"📈 Per soal  : ${total_usd/len(results):.5f}")

save_all()
if failed: print(f"⚠️  Failed: {failed[:20]}")

# Hapus checkpoint setelah selesai
if os.path.exists(CHECKPOINT_FILE):
    os.remove(CHECKPOINT_FILE)
    print("✅ Checkpoint dihapus - selesai!")
