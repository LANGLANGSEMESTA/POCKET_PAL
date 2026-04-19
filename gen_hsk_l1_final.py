import json, time, requests, uuid, random
from hsk_vocab import HSK_L1
from hsk_l1_picturable import VOCAB_PICTURABLE_L1, VOCAB_P4_LOCATIONS

ANTHROPIC_KEY = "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"
MODEL         = "claude-haiku-4-5-20251001"
HARD_LIMIT    = 5.00
PRICE_IN      = 0.80
PRICE_OUT     = 4.00
MAX_RETRY     = 2
SETS          = 10   # 10 set × 40 soal = 400

total_in=0; total_out=0; total_usd=0.0; results=[]; failed=[]

def cost(i,o): return (i/1e6*PRICE_IN)+(o/1e6*PRICE_OUT)

def check_limit():
    if total_usd >= HARD_LIMIT:
        print(f"\n🛑 HARD LIMIT ${HARD_LIMIT}"); save_all(); exit(1)

SYSTEM = """You are an HSK Level 1 exam question generator.
CRITICAL: Output ONLY a raw JSON object. Do NOT use markdown. Do NOT write ```json.
Start response with { and end with }. No text before or after.
Rules: HSK L1 vocabulary only. Sentences max 10 characters. No newlines in string values."""

QTYPES = [
    {"qt":"L1_P1","part":1,"skill":"listening","count":5,
     "desc":"Listening T/F: audio plays sentence about vocab, paper shows 1 emoji, judge if match."},
    {"qt":"L1_P2","part":2,"skill":"listening","count":5,
     "desc":"Listening pick image: audio plays 1 short sentence, paper shows 3 emoji options."},
    {"qt":"L1_P3","part":3,"skill":"listening","count":5,
     "desc":"Listening dialog: audio plays 2-line 男女 dialog (join with space), paper shows 3 emoji."},
    {"qt":"L1_P4","part":4,"skill":"listening","count":5,
     "desc":"Listening QA: audio plays sentence+question (哪儿/什么/谁), paper shows 3 Chinese words."},
    {"qt":"L1_R1","part":1,"skill":"reading","count":5,
     "desc":"Reading T/F: paper shows 1 emoji + 1 Chinese word, judge if they match."},
    {"qt":"L1_R2","part":2,"skill":"reading","count":5,
     "desc":"Reading pick image: paper shows 1 sentence + 3 emoji options, pick matching emoji."},
    {"qt":"L1_R3","part":3,"skill":"reading","count":5,
     "desc":"Reading fill blank: paper shows sentence with blank + 6 word choices A-F."},
    {"qt":"L1_R4","part":4,"skill":"reading","count":5,
     "desc":"Reading dialog blank: paper shows short dialog with blank + 3 word choices A-C."},
]

def get3(v):
    zh,trad,py,en,em = v
    d = random.sample([w for w in VOCAB_PICTURABLE_L1 if w[0]!=zh], 2)
    opts = [
        {"emoji":em,"word_zh":zh,"word_traditional":trad,"pinyin":py,"en":en,"is_correct":True},
        {"emoji":d[0][4],"word_zh":d[0][0],"word_traditional":d[0][1],"pinyin":d[0][2],"en":d[0][3],"is_correct":False},
        {"emoji":d[1][4],"word_zh":d[1][0],"word_traditional":d[1][1],"pinyin":d[1][2],"en":d[1][3],"is_correct":False},
    ]
    random.shuffle(opts)
    return opts

def exj(text):
    text = text.strip()
    # Strip markdown if present
    if "```" in text:
        parts = text.split("```")
        for p in parts:
            p = p.strip()
            if p.startswith("json"): p = p[4:].strip()
            if p.startswith("{"):
                text = p; break
    try: return json.loads(text)
    except: pass
    try:
        s = text.index('{'); depth = 0
        for i,c in enumerate(text[s:], s):
            if c=='{': depth+=1
            elif c=='}':
                depth-=1
                if depth==0: return json.loads(text[s:i+1])
    except: pass
    return None

def prep(spec, vocab):
    """Pre-compute image_options, options, correct_answer"""
    zh,trad,py,en,em = vocab
    qt = spec["qt"]

    if qt in ["L1_P1","L1_R1"]:
        match = random.random() > 0.35
        if match:
            pi = [{"emoji":em,"word_zh":zh,"word_traditional":trad,"pinyin":py,"en":en,"is_correct":True}]
            po = ["A. 对 ✓","B. 错 ✗"]; pa = "A. 对 ✓"
        else:
            wr = random.choice([w for w in VOCAB_PICTURABLE_L1 if w[0]!=zh])
            pi = [{"emoji":wr[4],"word_zh":wr[0],"word_traditional":wr[1],"pinyin":wr[2],"en":wr[3],"is_correct":False}]
            po = ["A. 对 ✓","B. 错 ✗"]; pa = "B. 错 ✗"

    elif qt in ["L1_P2","L1_P3","L1_R2"]:
        pi = get3(vocab)
        lb = ["A","B","C"]
        ci = next(i for i,o in enumerate(pi) if o["is_correct"])
        po = [f"{lb[i]}. {pi[i]['emoji']}" for i in range(3)]
        pa = lb[ci]

    elif qt == "L1_P4":
        lc = [w for w in VOCAB_P4_LOCATIONS if w[0]!=zh]
        dt = random.sample(lc, min(2,len(lc)))
        aw = [vocab]+dt; random.shuffle(aw)
        if vocab not in aw: aw[0]=vocab
        lb = ["A","B","C"]
        po = [f"{lb[i]}. {aw[i][0]}" for i in range(min(3,len(aw)))]
        ci = aw.index(vocab); pa = f"{lb[ci]}. {zh}"; pi = None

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
    qt = spec["qt"]
    pi, po, pa = prep(spec, vocab)

    is_listening = spec["skill"] == "listening"
    audio_note = f"Write natural Chinese sentence about {zh} (max 10 chars, no newlines)." if is_listening else "audio_script must be null."
    if qt == "L1_P3":
        audio_note = f"Write 2-line 男女 dialog about {zh}, joined with space (e.g. '男:你有X吗? 女:有。'). No newlines."

    user = f"""Generate HSK L1 question.
Type:{qt} | {spec['desc']}
Vocab:{zh}({trad})[{py}]={en}{em}
options:{json.dumps(po,ensure_ascii=False)}
correct_answer:{json.dumps(pa)}
{audio_note}
Return JSON: audio_script question_text_zh question_text_traditional question_text_en shown_word_zh shown_word_traditional shown_word_pinyin shown_word_en shown_word_emoji image_options(null) options correct_answer explanation_en"""

    for att in range(MAX_RETRY+1):
        try:
            r = requests.post(
                "https://api.anthropic.com/v1/messages",
                headers={"x-api-key":ANTHROPIC_KEY,"anthropic-version":"2023-06-01","content-type":"application/json"},
                json={"model":MODEL,"max_tokens":700,"system":SYSTEM,
                      "messages":[{"role":"user","content":user}]},
                timeout=45
            )
            if r.status_code != 200:
                time.sleep(2); continue
            d = r.json()
            it=d["usage"]["input_tokens"]; ot=d["usage"]["output_tokens"]
            total_in+=it; total_out+=ot; total_usd+=cost(it,ot)

            q = exj(d["content"][0]["text"])
            if q:
                # Override dengan pre-computed values
                q["options"] = po
                q["correct_answer"] = pa
                q["image_options"] = pi  # bisa None atau list
                if q.get("audio_script"):
                    q["audio_script"] = q["audio_script"].replace("\n"," ").replace("\r"," ")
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
    cols = ["id","exam_type","level_hsk","level_tocfl","skill","question_type","part_number",
            "set_number","question_text","term_traditional","pinyin","audio_script","audio_url",
            "image_options","options","correct_answer","explanation","explanation_en","created_at"]
    def e(v):
        if v is None: return "NULL"
        if isinstance(v,int): return str(v)
        return "'"+str(v).replace("'","''")+"'"
    cs = ",".join(f'"{c}"' for c in cols)
    rs = []
    for r in rows:
        v = [e(r["id"]),e("HSK"),e("HSK1"),"NULL",e(r["skill"]),e(r["question_type"]),
             str(r["part_number"]),str(r["set_number"]),e(r["question_text"]),
             e(r["term_traditional"]),e(r["pinyin"]),e(r["audio_script"]),"NULL",
             e(r["image_options"]),e(r["options"]),e(r["correct_answer"]),"NULL",
             e(r["explanation_en"]),"NOW()"]
        rs.append(f"  ({','.join(v)})")
    sql = f'INSERT INTO "public"."question_bank_hsk_tocfl" ({cs}) VALUES\n'+",\n".join(rs)+";"
    with open(fname,"w",encoding="utf-8") as f: f.write(sql)
    print(f"  💾 {fname} ({len(rows)} rows)")

def save_all():
    if not results: return
    mid = len(results)//2
    save_sql(results[:mid], "/mnt/user-data/outputs/hsk_l1_p1.sql")
    save_sql(results[mid:], "/mnt/user-data/outputs/hsk_l1_p2.sql")

# ── MAIN ─────────────────────────────────────────────────────────────────────
print("="*60)
print(f"HSK L1 FULL GENERATE — {SETS} sets × 40 soal = {SETS*40}")
print(f"Model: {MODEL} | Hard limit: ${HARD_LIMIT}")
print(f"Vocab pool: {len(VOCAB_PICTURABLE_L1)} kata")
print("="*60)

total_target = SETS * 40
done = 0

for sn in range(1, SETS+1):
    print(f"\n── SET {sn}/{SETS} ──")
    used = set()

    for spec in QTYPES:
        for _ in range(spec["count"]):
            # Pilih vocab belum dipakai di set ini
            available = [w for w in VOCAB_PICTURABLE_L1 if w[0] not in used]
            if not available:
                used.clear()
                available = VOCAB_PICTURABLE_L1.copy()
            vocab = random.choice(available)
            used.add(vocab[0])

            q = call(spec, vocab, sn, done+1)
            done += 1

            if q:
                results.append(build_row(q, spec, vocab, sn))
                if done % 10 == 0:
                    print(f"  ✅ {done}/{total_target} | 💰 ${total_usd:.3f}")
            else:
                failed.append(f"S{sn}_{spec['qt']}")
                if done % 10 == 0:
                    print(f"  ⚠️  {done}/{total_target} | 💰 ${total_usd:.3f} | failed:{len(failed)}")

            time.sleep(0.15)

# ── SUMMARY & SAVE ────────────────────────────────────────────────────────────
print(f"\n{'='*60}")
print(f"✅ Generated : {len(results)}/{total_target}")
print(f"❌ Failed    : {len(failed)}")
print(f"💰 Cost      : ${total_usd:.4f}")
if results:
    print(f"📈 Per soal  : ${total_usd/len(results):.5f}")

save_all()

if failed:
    print(f"\n⚠️  Failed: {failed[:20]}")
