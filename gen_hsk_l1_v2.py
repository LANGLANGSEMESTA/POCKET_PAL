import json, time, requests, uuid, random, os
from hsk_vocab import HSK_L1
from hsk_l1_picturable import VOCAB_PICTURABLE_L1, VOCAB_P4_LOCATIONS

DEEPSEEK_KEY  = "sk-3bb12a56b3cb49b49041f36e01a3e4b8"
HARD_LIMIT    = 3.00
PRICE_IN      = 0.27
PRICE_OUT     = 1.10
MAX_RETRY     = 2
MODEL         = "deepseek-chat"
SETS          = 10   # 10 set × 40 soal = 400

total_in=0; total_out=0; total_usd=0.0; results=[]; failed=[]

CHECKPOINT_FILE = "hsk_l1_v2_checkpoint.json"

def cost(i,o): return (i/1e6*PRICE_IN)+(o/1e6*PRICE_OUT)

def check_limit():
    if total_usd >= HARD_LIMIT:
        print(f"\n🛑 HARD LIMIT ${HARD_LIMIT}"); save_all(); exit(1)

def save_checkpoint():
    with open(CHECKPOINT_FILE,"w",encoding="utf-8") as f:
        json.dump({"results":results,"failed":failed,
                   "total_usd":total_usd,"done":len(results)+len(failed)},f,ensure_ascii=False)

def load_checkpoint():
    global results, failed, total_usd
    if os.path.exists(CHECKPOINT_FILE):
        with open(CHECKPOINT_FILE,"r",encoding="utf-8") as f:
            data = json.load(f)
        results  = data.get("results",[])
        failed   = data.get("failed",[])
        total_usd= data.get("total_usd",0.0)
        print(f"♻️  Resume dari checkpoint: {len(results)} soal, ${total_usd:.4f}")
        return data.get("done",0)
    return 0

L1_WHITELIST = " ".join([w[0] for w in HSK_L1])

# ── SYSTEM PROMPT ──────────────────────────────────────────
SYSTEM = """You are an HSK 3.0 Level 1 exam question generator.
Output ONLY raw JSON. No markdown. No ```json. Start with { end with }.

STRICT RULES:
- Only HSK Level 1 vocabulary
- No newlines inside any string value
- question_text_zh must be the ACTUAL QUESTION CONTENT (see per-type rules below)

PER TYPE RULES for question_text_zh:
- L1_P1: The audio sentence being played. e.g. "这是猫。" or "我喝水。"
- L1_P2: The audio sentence being played. e.g. "她喜欢喝茶。"  
- L1_P3: The dialog being played (joined with space). e.g. "男：你有书吗？ 女：有，我有书。"
- L1_P4: The audio sentence + question. e.g. "妈妈在家。她在哪儿？"
- L1_R1: The Chinese word shown on paper. e.g. "猫" or "水"
- L1_R2: The full sentence shown on paper. e.g. "这是我的书。" or "她喝水。"
- L1_R3: Sentence with blank shown on paper. e.g. "我想___茶。" (use ___ for blank)
- L1_R4: Short dialog with blank shown on paper. e.g. "A：你___吗？B：好。" (use ___ for blank)

NEVER put instructions like "听录音" or "看图片" in question_text_zh.
NEVER put a single vocab word in question_text_zh for P1/P2/P3/P4/R2/R3/R4.

JSON fields:
audio_script question_text_zh question_text_traditional question_text_en
shown_word_zh shown_word_traditional shown_word_pinyin shown_word_en shown_word_emoji
image_options options correct_answer explanation_en"""

# ── QUESTION TYPES ─────────────────────────────────────────
QTYPES = [
    {"qt":"L1_P1","part":1,"skill":"listening","count":5,
     "user_prompt":"Generate L1_P1: Audio T/F question.\nAudio plays 1 sentence about {zh}. Paper shows 1 emoji.\nquestion_text_zh = the audio sentence (e.g. '这是{zh}。')\naudio_script = same as question_text_zh"},
    {"qt":"L1_P2","part":2,"skill":"listening","count":5,
     "user_prompt":"Generate L1_P2: Listen and choose image.\nAudio plays 1 short sentence using {zh}. Paper shows 3 emoji options.\nquestion_text_zh = the audio sentence (e.g. '我喜欢{zh}。')\naudio_script = same as question_text_zh"},
    {"qt":"L1_P3","part":3,"skill":"listening","count":5,
     "user_prompt":"Generate L1_P3: Listen to dialog and choose image.\nAudio plays 2-line 男女 dialog about {zh}. Paper shows 3 emoji options.\nquestion_text_zh = the full dialog joined with space (e.g. '男：你有{zh}吗？ 女：有，我有{zh}。')\naudio_script = same as question_text_zh"},
    {"qt":"L1_P4","part":4,"skill":"listening","count":5,
     "user_prompt":"Generate L1_P4: Listen and answer.\nAudio plays 1 sentence about {zh} then asks a question. Paper shows 3 Chinese word options.\nquestion_text_zh = sentence + question (e.g. '{zh}在家。它在哪儿？')\naudio_script = same as question_text_zh"},
    {"qt":"L1_R1","part":1,"skill":"reading","count":5,
     "user_prompt":"Generate L1_R1: Reading T/F - does image match word?\nPaper shows 1 emoji and 1 Chinese word. No audio.\nquestion_text_zh = just the Chinese word shown on paper (e.g. '{zh}')\naudio_script = null"},
    {"qt":"L1_R2","part":2,"skill":"reading","count":5,
     "user_prompt":"Generate L1_R2: Read sentence and choose image.\nPaper shows 1 full sentence and 3 emoji options. No audio.\nquestion_text_zh = the full sentence (e.g. '这是我的{zh}。' or '她喝{zh}。')\naudio_script = null"},
    {"qt":"L1_R3","part":3,"skill":"reading","count":5,
     "user_prompt":"Generate L1_R3: Fill in the blank.\nPaper shows sentence with blank + 6 word choices A-F. No audio.\nquestion_text_zh = sentence with ___ blank (e.g. '我想___一杯茶。')\naudio_script = null"},
    {"qt":"L1_R4","part":4,"skill":"reading","count":5,
     "user_prompt":"Generate L1_R4: Fill blank in dialog.\nPaper shows short dialog with blank + 3 word choices A-C. No audio.\nquestion_text_zh = dialog with ___ blank (e.g. 'A：你___吗？ B：好的。')\naudio_script = null"},
]

def get3(vocab):
    zh,trad,py,en,em = vocab
    d = random.sample([w for w in VOCAB_PICTURABLE_L1 if w[0]!=zh], 2)
    opts = [
        {"emoji":em,"word_zh":zh,"word_traditional":trad,"pinyin":py,"en":en,"is_correct":True},
        {"emoji":d[0][4],"word_zh":d[0][0],"word_traditional":d[0][1],"pinyin":d[0][2],"en":d[0][3],"is_correct":False},
        {"emoji":d[1][4],"word_zh":d[1][0],"word_traditional":d[1][1],"pinyin":d[1][2],"en":d[1][3],"is_correct":False},
    ]
    random.shuffle(opts)
    return opts

def get1(vocab, match=True, wrong=None):
    if match:
        zh,trad,py,en,em = vocab
        return [{"emoji":em,"word_zh":zh,"word_traditional":trad,"pinyin":py,"en":en,"is_correct":True}]
    else:
        wz,wt,wp,we,wem = wrong
        return [{"emoji":wem,"word_zh":wz,"word_traditional":wt,"pinyin":wp,"en":we,"is_correct":False}]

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
    zh,trad,py,en,em = vocab
    qt = spec["qt"]
    pi=None; po=None; pa=None

    if qt in ["L1_P1","L1_R1"]:
        match = random.random() > 0.35
        if match:
            pi = get1(vocab, True)
            po = ["A. 对 ✓","B. 错 ✗"]; pa = "A. 对 ✓"
        else:
            wrong = random.choice([w for w in VOCAB_PICTURABLE_L1 if w[0]!=zh])
            pi = get1(vocab, False, wrong)
            po = ["A. 对 ✓","B. 错 ✗"]; pa = "B. 错 ✗"

    elif qt in ["L1_P2","L1_P3","L1_R2"]:
        pi = get3(vocab)
        lb = ["A","B","C"]
        ci = next(i for i,o in enumerate(pi) if o["is_correct"])
        po = [f"{lb[i]}. {pi[i]['emoji']}" for i in range(3)]
        pa = lb[ci]

    elif qt == "L1_P4":
        locs = [w for w in VOCAB_P4_LOCATIONS if w[0]!=zh]
        dt = random.sample(locs, min(2,len(locs)))
        aw = [vocab]+dt; random.shuffle(aw)
        if vocab not in aw: aw[0]=vocab
        lb = ["A","B","C"]
        po = [f"{lb[i]}. {aw[i][0]}" for i in range(min(3,len(aw)))]
        ci = aw.index(vocab); pa = f"{lb[ci]}. {zh}"

    else:  # R3, R4
        n = 6 if qt=="L1_R3" else 3
        dt = random.sample([w for w in VOCAB_PICTURABLE_L1 if w[0]!=zh], n-1)
        aw = [vocab]+dt; random.shuffle(aw)
        if vocab not in aw: aw[0]=vocab
        lb = list("ABCDEF")[:n]
        po = [f"{lb[i]}. {aw[i][0]}（{aw[i][2]}）" for i in range(n)]
        ci = aw.index(vocab); pa = f"{lb[ci]}. {zh}（{py}）"; pi = None

    return pi, po, pa

def call(spec, vocab, sn, qn):
    global total_in, total_out, total_usd
    check_limit()

    zh,trad,py,en,em = vocab
    pi, po, pa = prep(spec, vocab)

    # Build user prompt with vocab substituted
    user_prompt = spec["user_prompt"].replace("{zh}", zh)

    user = f"""{user_prompt}

Vocab: {zh}({trad})[{py}]={en}{em}
image_options: {json.dumps(pi,ensure_ascii=False) if pi else 'null'}
options: {json.dumps(po,ensure_ascii=False)}
correct_answer: {json.dumps(pa)}

Generate all JSON fields. Remember:
- question_text_zh = ACTUAL QUESTION CONTENT (not instruction text)
- question_text_traditional = traditional Chinese version of question_text_zh
- question_text_en = English translation of question_text_zh
- shown_word_zh = {zh}
- shown_word_traditional = {trad}
- shown_word_pinyin = {py}
- shown_word_en = {en}
- shown_word_emoji = {em}"""

    for att in range(MAX_RETRY+1):
        try:
            r = requests.post(
                "https://api.deepseek.com/v1/chat/completions",
                headers={"Authorization":f"Bearer {DEEPSEEK_KEY}","Content-Type":"application/json"},
                json={"model":MODEL,"max_tokens":600,
                      "messages":[{"role":"system","content":SYSTEM},{"role":"user","content":user}]},
                timeout=45
            )
            if r.status_code!=200: time.sleep(2); continue
            d = r.json()
            it=d["usage"]["prompt_tokens"]; ot=d["usage"]["completion_tokens"]
            total_in+=it; total_out+=ot; total_usd+=cost(it,ot)
            q = exj(d["choices"][0]["message"]["content"])
            if q:
                # Override pre-computed values
                q["options"] = po
                q["correct_answer"] = pa
                q["image_options"] = pi
                q["shown_word_zh"] = zh
                q["shown_word_traditional"] = trad
                q["shown_word_pinyin"] = py
                q["shown_word_en"] = en
                q["shown_word_emoji"] = em
                if q.get("audio_script"):
                    q["audio_script"] = q["audio_script"].replace("\n"," ").replace("\r"," ")
                # Validate question_text_zh is not just an instruction
                qt_zh = q.get("question_text_zh","")
                if qt_zh in ["听录音，判断对错。","看句子，选图片。","听录音，选出对应的图片。",
                              "图片和词语一样吗？","选出正确的词语填入空白处。","选出正确的词语。"]:
                    # Force use audio_script or generate proper content
                    if q.get("audio_script"):
                        q["question_text_zh"] = q["audio_script"]
                    elif spec["qt"] == "L1_R1":
                        q["question_text_zh"] = zh
                return q
            if att < MAX_RETRY: time.sleep(1)
        except Exception as e:
            if att < MAX_RETRY: time.sleep(1)
    return None

def build_row(q, spec, vocab, sn):
    img = q.get("image_options")
    return {
        "id":str(uuid.uuid4()), "exam_type":"HSK", "level_hsk":"HSK1", "level_tocfl":None,
        "skill":spec["skill"], "question_type":spec["qt"],
        "part_number":spec["part"], "set_number":sn,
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
    cs = ",".join(f'"{c}"' for c in cols)
    rs = []
    for r in rows:
        v=[e(r["id"]),e("HSK"),e("HSK1"),"NULL",e(r["skill"]),e(r["question_type"]),
           str(r["part_number"]),str(r["set_number"]),e(r["question_text"]),
           e(r["term_traditional"]),e(r["pinyin"]),e(r["audio_script"]),"NULL",
           e(r["image_options"]),e(r["options"]),e(r["correct_answer"]),"NULL",
           e(r["explanation_en"]),"NOW()"]
        rs.append(f"  ({','.join(v)})")
    sql = f'INSERT INTO "public"."question_bank_hsk_tocfl" ({cs}) VALUES\n'+",\n".join(rs)+";"
    os.makedirs(os.path.dirname(fname) if os.path.dirname(fname) else '.', exist_ok=True)
    with open(fname,"w",encoding="utf-8") as f: f.write(sql)
    print(f"  💾 {fname} ({len(rows)} rows)")

def save_all():
    if not results: return
    mid = len(results)//2
    save_sql(results[:mid], "hsk_l1_v2_p1.sql")
    save_sql(results[mid:], "hsk_l1_v2_p2.sql")
    if os.path.exists(CHECKPOINT_FILE):
        os.remove(CHECKPOINT_FILE)
        print("✅ Checkpoint dihapus")

# ── MAIN ──────────────────────────────────────────────────────
done_start = load_checkpoint()

print("="*60)
print(f"HSK L1 v2 GENERATE — {SETS} sets × 40 soal = {SETS*40}")
print(f"Model: DeepSeek | Hard limit: ${HARD_LIMIT}")
print(f"Vocab pool: {len(VOCAB_PICTURABLE_L1)} kata")
print("="*60)

total_target = SETS * 40
done = 0

for sn in range(1, SETS+1):
    set_done = sum(1 for r in results if r["set_number"]==sn)
    set_failed = sum(1 for f in failed if f.startswith(f"S{sn}_"))
    set_total_done = set_done + set_failed

    if set_total_done >= 40:
        print(f"\n── SET {sn}/{SETS} ── ✅ SKIP")
        done += 40
        continue

    print(f"\n── SET {sn}/{SETS} ── (mulai dari soal {set_total_done+1})")
    used = set()
    q_in_set = 0

    for spec in QTYPES:
        for _ in range(spec["count"]):
            available = [w for w in VOCAB_PICTURABLE_L1 if w[0] not in used]
            if not available:
                used.clear()
                available = VOCAB_PICTURABLE_L1.copy()
            vocab = random.choice(available)
            used.add(vocab[0])

            q_in_set += 1
            done += 1

            if q_in_set <= set_total_done:
                continue

            q = call(spec, vocab, sn, done)

            if q:
                results.append(build_row(q, spec, vocab, sn))
                if len(results) % 10 == 0:
                    save_checkpoint()
                    print(f"  ✅ {done}/{total_target} | 💰 ${total_usd:.3f}")
            else:
                failed.append(f"S{sn}_{spec['qt']}")

            time.sleep(0.1)

print(f"\n{'='*60}")
print(f"✅ Generated : {len(results)}/{total_target}")
print(f"❌ Failed    : {len(failed)}")
print(f"💰 Cost      : ${total_usd:.4f}")
if results:
    print(f"📈 Per soal  : ${total_usd/len(results):.5f}")

save_all()
if failed:
    print(f"⚠️  Failed: {failed[:20]}")
