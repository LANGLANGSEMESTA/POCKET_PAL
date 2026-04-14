"""
script1_generate_templates.py — Generate Template + Explanation
- Python hitung jawaban PASTI BENAR dengan angka ramah (no calculator needed)
- Pilihan jawaban BERDEKATAN (bukan 5 vs 5000)
- Sonnet tulis explanation SETELAH tahu jawaban benar
- Simpan ke templates.json (tidak langsung ke Supabase)
- Script 2 nanti akan expand ke ribuan soal

python script1_generate_templates.py
"""

import requests
import json
import random
import math
import os
import time
import hashlib

ANTHROPIC_KEY = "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"
TEMPLATE_FILE = "templates.json"
CHECKPOINT_FILE = "script1_checkpoint.json"

ANTHROPIC_HEADERS = {
    "x-api-key": ANTHROPIC_KEY,
    "anthropic-version": "2023-06-01",
    "Content-Type": "application/json"
}

# ============================================================
# ANGKA RAMAH — hasil kalkulasi bersih, tanpa kalkulator
# ============================================================

# Angka yang menghasilkan hasil bersih untuk berbagai operasi
CLEAN_MASSES = [1, 2, 4, 5, 8, 10, 20, 25, 50, 100]
CLEAN_VELOCITIES = [2, 4, 5, 8, 10, 20, 25]
CLEAN_FORCES = [10, 20, 25, 40, 50, 100, 200]
CLEAN_TIMES = [2, 4, 5, 8, 10, 20, 25]
CLEAN_DISTANCES = [2, 4, 5, 8, 10, 20, 25, 50]
CLEAN_RESISTANCES = [2, 4, 5, 8, 10, 20, 25, 50]
CLEAN_VOLTAGES = [4, 8, 10, 20, 40, 100, 200]
CLEAN_CURRENTS = [1, 2, 4, 5, 8, 10, 20]

def make_close_distractors(correct, n=3):
    """
    Buat n distraktor yang BERDEKATAN dengan jawaban benar.
    SELALU positif, SELALU berdekatan (tidak jauh), SELALU berbeda dari correct.
    """
    if not isinstance(correct, (int, float)) or correct == 0:
        # Untuk jawaban non-numerik atau nol, return fallback
        return [1, 2, 3][:n]

    distractors = set()

    # Strategi distraktor — kesalahan umum siswa
    candidates = [
        round(correct * 2, 2),        # lupa faktor ½
        round(correct / 2, 2),        # tambah ½ yang tidak perlu
        round(correct * 1.5, 2),      # salah koefisien
        round(correct / 1.5, 2),      # salah koefisien
        round(correct + correct * 0.25, 2),  # +25%
        round(correct * 3, 2),        # salah pangkat
        round(correct / 3, 2),        # salah bagi
    ]

    # Tambah step kecil yang masuk akal
    if correct >= 10:
        candidates += [correct + 5, correct - 5, correct + 10, correct - 10]
    if correct >= 100:
        candidates += [correct + 50, correct - 50]
    if correct >= 1:
        candidates += [correct + 1, correct + 2]

    # Filter: HARUS positif, berbeda dari correct, dalam range wajar (0.1x - 10x)
    for c in candidates:
        c = round(c, 2)
        if c > 0 and c != correct and 0.1 * correct <= c <= 10 * correct:
            distractors.add(c)
        if len(distractors) >= n:
            break

    # Fallback dengan multiplier yang selalu positif
    for mult in [0.5, 2, 3, 4, 0.25]:
        if len(distractors) >= n:
            break
        d = round(correct * mult, 2)
        if d > 0 and d != correct:
            distractors.add(d)

    result = list(distractors)[:n]

    # Safety: pastikan selalu ada 3 distraktor positif
    mult_fallbacks = [1.5, 2, 3, 0.5, 4, 0.25, 5]
    for mult in mult_fallbacks:
        if len(result) >= n:
            break
        d = round(correct * mult, 2)
        if d > 0 and d != correct and d not in result:
            result.append(d)

    return result[:n]

def format_number(n):
    """Format angka agar tampil rapi."""
    if isinstance(n, float):
        if n == int(n):
            return str(int(n))
        return str(round(n, 3)).rstrip('0').rstrip('.')
    return str(n)

# ============================================================
# PYTHON CALCULATORS — angka ramah, jawaban bersih
# ============================================================

PHYSICS_CONTEXTS_MOTION = [
    ("一辆质量为{m}kg的汽车", "A car of mass {m}kg"),
    ("一个质量为{m}kg的足球", "A football of mass {m}kg"),
    ("一名质量为{m}kg的运动员", "An athlete of mass {m}kg"),
    ("一艘质量为{m}kg的小船", "A boat of mass {m}kg"),
    ("一个质量为{m}kg的铁球", "An iron ball of mass {m}kg"),
    ("一辆质量为{m}kg的自行车（含骑手）", "A bicycle with rider, total mass {m}kg"),
    ("一个质量为{m}kg的箱子", "A box of mass {m}kg"),
    ("一列质量为{m}kg的玩具火车", "A toy train of mass {m}kg"),
]

def calc_momentum():
    m = random.choice(CLEAN_MASSES)
    v = random.choice(CLEAN_VELOCITIES)
    p = m * v
    ctx = random.choice(PHYSICS_CONTEXTS_MOTION)
    wrong = make_close_distractors(p)
    return {
        "type": "numeric",
        "subject": "Physics", "topic": "Mechanics", "difficulty": "Easy",
        "concept": "momentum_p_mv",
        "q_zh": ctx[0].format(m=m) + f"以{v}m/s的速度运动，求其动量大小。（单位：N·s）",
        "q_en": ctx[1].format(m=m) + f" moves at {v}m/s. Find its momentum. (unit: N·s)",
        "answer": p, "unit": "N·s",
        "formula": f"p = mv = {m} × {v} = {p} N·s",
        "wrong": wrong,
        "params": {"m": m, "v": v}
    }

def calc_kinetic_energy():
    m = random.choice(CLEAN_MASSES)
    v = random.choice([2, 4, 5, 10, 20])  # v² harus bersih
    Ek = int(0.5 * m * v * v)
    ctx = random.choice(PHYSICS_CONTEXTS_MOTION)
    wrong = make_close_distractors(Ek)
    return {
        "type": "numeric",
        "subject": "Physics", "topic": "Mechanics", "difficulty": "Easy",
        "concept": "kinetic_energy_half_mv2",
        "q_zh": ctx[0].format(m=m) + f"以{v}m/s的速度运动，求其动能。（单位：J）",
        "q_en": ctx[1].format(m=m) + f" moves at {v}m/s. Find its kinetic energy. (unit: J)",
        "answer": Ek, "unit": "J",
        "formula": f"Ek = ½mv² = ½ × {m} × {v}² = {Ek} J",
        "wrong": wrong,
        "params": {"m": m, "v": v}
    }

def calc_newton_fma():
    # Pilih m dan a yang menghasilkan F bulat
    m = random.choice([2, 4, 5, 8, 10, 20])
    a = random.choice([2, 4, 5, 8, 10])
    F = m * a
    ctx = random.choice(PHYSICS_CONTEXTS_MOTION)
    wrong = make_close_distractors(a)
    return {
        "type": "numeric",
        "subject": "Physics", "topic": "Mechanics", "difficulty": "Easy",
        "concept": "newton_f_ma",
        "q_zh": ctx[0].format(m=m) + f"受到合力F={F}N，求加速度大小。（单位：m/s²）",
        "q_en": ctx[1].format(m=m) + f" has net force F={F}N. Find acceleration. (unit: m/s²)",
        "answer": a, "unit": "m/s²",
        "formula": f"a = F/m = {F} ÷ {m} = {a} m/s²",
        "wrong": wrong,
        "params": {"m": m, "F": F, "a": a}
    }

def calc_gravitational_pe():
    m = random.choice(CLEAN_MASSES)
    h = random.choice([2, 4, 5, 8, 10, 20, 25])
    g = 10
    Ep = m * g * h
    ctx = random.choice(PHYSICS_CONTEXTS_MOTION)
    wrong = make_close_distractors(Ep)
    return {
        "type": "numeric",
        "subject": "Physics", "topic": "Mechanics", "difficulty": "Easy",
        "concept": "gravitational_pe_mgh",
        "q_zh": ctx[0].format(m=m) + f"在距地面h={h}m高处，求其重力势能。（g=10m/s²，单位：J）",
        "q_en": ctx[1].format(m=m) + f" is at height h={h}m above ground. Find gravitational PE. (g=10m/s², unit: J)",
        "answer": Ep, "unit": "J",
        "formula": f"Ep = mgh = {m} × 10 × {h} = {Ep} J",
        "wrong": wrong,
        "params": {"m": m, "h": h}
    }

def calc_work_done():
    F = random.choice(CLEAN_FORCES)
    d = random.choice(CLEAN_DISTANCES)
    angle = random.choice([0, 60])  # cos0=1, cos60=0.5 — mudah dihitung
    if angle == 0:
        W = F * d
        angle_desc_zh = "沿水平方向"
        angle_desc_en = "horizontally"
    else:
        W = int(F * d * 0.5)
        angle_desc_zh = "与水平方向成60°角"
        angle_desc_en = "at 60° to horizontal"
    contexts = [
        (f"一个工人用{F}N的力{angle_desc_zh}推箱子，箱子移动了{d}m", f"A worker pushes a box with {F}N force {angle_desc_en}, moving {d}m"),
        (f"一台机器用{F}N的力{angle_desc_zh}拉动物体移动{d}m", f"A machine pulls an object with {F}N {angle_desc_en} over {d}m"),
    ]
    ctx = random.choice(contexts)
    wrong = make_close_distractors(W)
    return {
        "type": "numeric",
        "subject": "Physics", "topic": "Mechanics", "difficulty": "Medium",
        "concept": "work_W_Fd_costheta",
        "q_zh": ctx[0] + f"，求力做的功。（单位：J）",
        "q_en": ctx[1] + f". Find the work done by the force. (unit: J)",
        "answer": W, "unit": "J",
        "formula": f"W = Fd·cos{angle}° = {F} × {d} × {0.5 if angle==60 else 1} = {W} J",
        "wrong": wrong,
        "params": {"F": F, "d": d, "angle": angle}
    }

def calc_power():
    mode = random.choice(["W_over_t", "Fv"])
    if mode == "W_over_t":
        # Pilih W dan t yang menghasilkan P bulat
        pairs = [(100,10),(200,10),(400,20),(500,25),(1000,20),(2000,40),(4000,80),(5000,25)]
        W, t = random.choice(pairs)
        P = W // t
        return {
            "type": "numeric",
            "subject": "Physics", "topic": "Mechanics", "difficulty": "Easy",
            "concept": "power_P_W_over_t",
            "q_zh": f"一台机器在{t}秒内做了{W}J的功，求其功率。（单位：W）",
            "q_en": f"A machine does {W}J of work in {t}s. Find its power. (unit: W)",
            "answer": P, "unit": "W",
            "formula": f"P = W/t = {W} ÷ {t} = {P} W",
            "wrong": make_close_distractors(P),
            "params": {"W": W, "t": t}
        }
    else:
        F = random.choice(CLEAN_FORCES)
        v = random.choice([2, 4, 5, 8, 10, 20])
        P = F * v
        contexts = [
            f"一辆汽车受到牵引力F={F}N，以v={v}m/s匀速行驶",
            f"一艘船受到推力F={F}N，以v={v}m/s匀速前进",
        ]
        return {
            "type": "numeric",
            "subject": "Physics", "topic": "Mechanics", "difficulty": "Easy",
            "concept": "power_P_Fv",
            "q_zh": random.choice(contexts) + f"，求发动机功率。（单位：W）",
            "q_en": f"A vehicle has driving force F={F}N at constant speed v={v}m/s. Find engine power. (unit: W)",
            "answer": P, "unit": "W",
            "formula": f"P = Fv = {F} × {v} = {P} W",
            "wrong": make_close_distractors(P),
            "params": {"F": F, "v": v}
        }

def calc_impulse():
    F = random.choice(CLEAN_FORCES)
    t = random.choice(CLEAN_TIMES)
    J = F * t
    wrong = make_close_distractors(J)
    return {
        "type": "numeric",
        "subject": "Physics", "topic": "Mechanics", "difficulty": "Easy",
        "concept": "impulse_J_Ft",
        "q_zh": f"一个力F={F}N作用在物体上，持续时间t={t}s，求冲量大小。（单位：N·s）",
        "q_en": f"A force F={F}N acts on an object for t={t}s. Find the impulse. (unit: N·s)",
        "answer": J, "unit": "N·s",
        "formula": f"J = Ft = {F} × {t} = {J} N·s",
        "wrong": wrong,
        "params": {"F": F, "t": t}
    }

def calc_ohm_find_current():
    # V = nR sehingga I = n (bulat)
    R = random.choice([2, 4, 5, 8, 10, 20, 25])
    I = random.choice([1, 2, 4, 5, 8, 10])
    V = R * I
    contexts = [
        f"一个电阻R={R}Ω两端电压为{V}V",
        f"一个灯泡电阻R={R}Ω，接在{V}V电源上",
        f"一段导线电阻R={R}Ω，两端电压{V}V",
    ]
    wrong = make_close_distractors(I)
    return {
        "type": "numeric",
        "subject": "Physics", "topic": "Electromagnetism", "difficulty": "Easy",
        "concept": "ohm_I_V_over_R",
        "q_zh": random.choice(contexts) + f"，求通过的电流。（单位：A）",
        "q_en": f"A resistor R={R}Ω has voltage V={V}V across it. Find the current. (unit: A)",
        "answer": I, "unit": "A",
        "formula": f"I = V/R = {V} ÷ {R} = {I} A",
        "wrong": wrong,
        "params": {"R": R, "V": V, "I": I}
    }

def calc_electric_power_P():
    mode = random.choice(["IV", "I2R"])
    if mode == "IV":
        I = random.choice([1, 2, 4, 5, 8, 10])
        V = random.choice([4, 8, 10, 20, 40, 100, 220])
        P = I * V
        return {
            "type": "numeric",
            "subject": "Physics", "topic": "Electromagnetism", "difficulty": "Easy",
            "concept": "electric_power_P_IV",
            "q_zh": f"一个用电器中电流I={I}A，两端电压V={V}V，求电功率。（单位：W）",
            "q_en": f"An appliance has current I={I}A and voltage V={V}V. Find electric power. (unit: W)",
            "answer": P, "unit": "W",
            "formula": f"P = IV = {I} × {V} = {P} W",
            "wrong": make_close_distractors(P),
            "params": {"I": I, "V": V}
        }
    else:
        I = random.choice([1, 2, 4, 5])
        R = random.choice([4, 5, 8, 10, 20, 25])
        P = I * I * R
        return {
            "type": "numeric",
            "subject": "Physics", "topic": "Electromagnetism", "difficulty": "Medium",
            "concept": "electric_power_P_I2R",
            "q_zh": f"一个电阻R={R}Ω中通过电流I={I}A，求消耗的电功率。（单位：W）",
            "q_en": f"A resistor R={R}Ω carries current I={I}A. Find power dissipated. (unit: W)",
            "answer": P, "unit": "W",
            "formula": f"P = I²R = {I}² × {R} = {P} W",
            "wrong": make_close_distractors(P),
            "params": {"I": I, "R": R}
        }

def calc_series_resistance():
    R1 = random.choice([2, 4, 5, 8, 10, 20])
    R2 = random.choice([2, 4, 5, 8, 10, 20])
    Rt = R1 + R2
    wrong = make_close_distractors(Rt)
    return {
        "type": "numeric",
        "subject": "Physics", "topic": "Electromagnetism", "difficulty": "Easy",
        "concept": "series_resistance",
        "q_zh": f"两个电阻R₁={R1}Ω和R₂={R2}Ω串联，求总电阻。（单位：Ω）",
        "q_en": f"Two resistors R₁={R1}Ω and R₂={R2}Ω are connected in series. Find total resistance. (unit: Ω)",
        "answer": Rt, "unit": "Ω",
        "formula": f"R = R₁ + R₂ = {R1} + {R2} = {Rt} Ω",
        "wrong": wrong,
        "params": {"R1": R1, "R2": R2}
    }

def calc_parallel_resistance():
    # Pilih R1, R2 yang menghasilkan parallel resistance bulat
    clean_pairs = [(4,4,2),(6,6,3),(10,10,5),(4,12,3),(6,12,4),(8,8,4),(10,40,8),(20,20,10),(2,2,1),(6,3,2)]
    R1, R2, Rt = random.choice(clean_pairs)
    wrong = make_close_distractors(Rt)
    return {
        "type": "numeric",
        "subject": "Physics", "topic": "Electromagnetism", "difficulty": "Medium",
        "concept": "parallel_resistance",
        "q_zh": f"两个电阻R₁={R1}Ω和R₂={R2}Ω并联，求总电阻。（单位：Ω）",
        "q_en": f"Two resistors R₁={R1}Ω and R₂={R2}Ω are connected in parallel. Find total resistance. (unit: Ω)",
        "answer": Rt, "unit": "Ω",
        "formula": f"1/R = 1/R₁ + 1/R₂ = 1/{R1} + 1/{R2} → R = {Rt} Ω",
        "wrong": wrong,
        "params": {"R1": R1, "R2": R2}
    }

def calc_boyles_law():
    # P1V1 = P2V2, angka bersih
    clean_sets = [
        (100,4,200,2),(200,5,100,10),(150,4,300,2),(100,8,200,4),
        (200,10,400,5),(100,6,200,3),(300,4,100,12),(250,4,500,2),
    ]
    P1, V1, P2, V2 = random.choice(clean_sets)
    # Tanya salah satu
    ask = random.choice(["P2", "V2"])
    if ask == "P2":
        answer = P2
        q_zh = f"密封气体初态：P₁={P1}kPa，V₁={V1}L。等温压缩至V₂={V2}L，求末态压强P₂。（单位：kPa）"
        q_en = f"Sealed gas: P₁={P1}kPa, V₁={V1}L. Isothermal compression to V₂={V2}L. Find P₂. (unit: kPa)"
        formula = f"P₁V₁ = P₂V₂ → P₂ = {P1}×{V1}/{V2} = {P2} kPa"
    else:
        answer = V2
        q_zh = f"密封气体初态：P₁={P1}kPa，V₁={V1}L。等温变化至P₂={P2}kPa，求末态体积V₂。（单位：L）"
        q_en = f"Sealed gas: P₁={P1}kPa, V₁={V1}L. Isothermal change to P₂={P2}kPa. Find V₂. (unit: L)"
        formula = f"P₁V₁ = P₂V₂ → V₂ = {P1}×{V1}/{P2} = {V2} L"
    wrong = make_close_distractors(answer)
    return {
        "type": "numeric",
        "subject": "Physics", "topic": "Thermodynamics", "difficulty": "Medium",
        "concept": "boyles_law_P1V1_P2V2",
        "q_zh": q_zh, "q_en": q_en,
        "answer": answer, "unit": "kPa" if ask == "P2" else "L",
        "formula": formula,
        "wrong": wrong,
        "params": {"P1": P1, "V1": V1, "P2": P2, "V2": V2}
    }

def calc_heat_capacity():
    substances = [
        ("水", "water", 4200),
        ("铝块", "aluminium block", 840),
        ("铜块", "copper block", 400),
        ("铁块", "iron block", 500),
    ]
    sub_zh, sub_en, c = random.choice(substances)
    m = random.choice([1, 2, 4, 5, 10])
    dT = random.choice([10, 20, 25, 40, 50, 100])
    Q = m * c * dT
    wrong = make_close_distractors(Q)
    return {
        "type": "numeric",
        "subject": "Physics", "topic": "Thermodynamics", "difficulty": "Medium",
        "concept": "heat_capacity_Q_mcdT",
        "q_zh": f"{m}kg的{sub_zh}温度升高{dT}°C，求吸收的热量。（c={c}J/(kg·°C)，单位：J）",
        "q_en": f"{m}kg of {sub_en} temperature rises by {dT}°C. Find heat absorbed. (c={c}J/(kg·°C), unit: J)",
        "answer": Q, "unit": "J",
        "formula": f"Q = mcΔT = {m} × {c} × {dT} = {Q} J",
        "wrong": wrong,
        "params": {"m": m, "c": c, "dT": dT, "sub_zh": sub_zh}
    }

def calc_snells_law():
    # n1*sin(θ1) = n2*sin(θ2), gunakan sudut dengan sin yang bersih
    # sin30=0.5, sin45=0.707, sin60=0.866, sin90=1
    clean_cases = [
        (1.0, 30, 1.5, 20, "空气", "air", "玻璃", "glass"),   # approx
        (1.0, 45, 1.5, 28, "空气", "air", "玻璃", "glass"),
        (1.5, 30, 1.0, 48, "玻璃", "glass", "空气", "air"),
        (1.0, 30, 2.0, 15, "空气", "air", "水晶", "crystal"),
    ]
    n1, theta1, n2, theta2, med1_zh, med1_en, med2_zh, med2_en = random.choice(clean_cases)
    wrong = make_close_distractors(theta2)
    return {
        "type": "numeric",
        "subject": "Physics", "topic": "Optics", "difficulty": "Medium",
        "concept": "snells_law_refraction",
        "q_zh": f"光从{med1_zh}（n₁={n1}）以入射角{theta1}°射入{med2_zh}（n₂={n2}），求折射角θ₂。（单位：°）",
        "q_en": f"Light travels from {med1_en} (n₁={n1}) at {theta1}° into {med2_zh} (n₂={n2}). Find refraction angle. (unit: °)",
        "answer": theta2, "unit": "°",
        "formula": f"n₁sinθ₁ = n₂sinθ₂ → θ₂ ≈ {theta2}°",
        "wrong": wrong,
        "params": {"n1": n1, "theta1": theta1, "n2": n2, "theta2": theta2}
    }

def calc_photoelectric():
    # Ek = hf - W, pakai eV unit
    # h = 4.14×10⁻¹⁵ eV·s
    work_functions = [
        ("铯", "caesium", 2.0),
        ("钠", "sodium", 2.3),
        ("铝", "aluminium", 4.1),
        ("铜", "copper", 4.5),
        ("铁", "iron", 4.7),
    ]
    metal_zh, metal_en, W = random.choice(work_functions)
    # Pilih f yang menghasilkan Ek bersih
    # E_photon = hf, pakai frekuensi kelipatan 10^14
    # h ≈ 4.14×10⁻¹⁵ eV·s
    f_vals = [(5, 4.14*5*0.1), (6, 4.14*6*0.1), (7, 4.14*7*0.1), (8, 4.14*8*0.1), (10, 4.14)]
    for f_factor, E_photon in f_vals:
        Ek = round(E_photon - W, 2)
        if Ek > 0:
            break
    if Ek <= 0:
        W = 1.5
        f_factor, E_photon = 5, 2.07
        Ek = round(E_photon - W, 2)
    wrong = make_close_distractors(Ek)
    return {
        "type": "numeric",
        "subject": "Physics", "topic": "Modern Physics", "difficulty": "Medium",
        "concept": "photoelectric_Ek_hf_minus_W",
        "q_zh": f"用频率f={f_factor}×10¹⁴Hz的光照射{metal_zh}（逸出功W={W}eV），求光电子最大初动能。（h=4.14×10⁻¹⁵eV·s，单位：eV）",
        "q_en": f"Light of f={f_factor}×10¹⁴Hz strikes {metal_en} (work function W={W}eV). Find max kinetic energy of photoelectrons. (h=4.14×10⁻¹⁵eV·s, unit: eV)",
        "answer": Ek, "unit": "eV",
        "formula": f"Ek = hf - W = 4.14×10⁻¹⁵ × {f_factor}×10¹⁴ - {W} = {round(E_photon,2)} - {W} = {Ek} eV",
        "wrong": wrong,
        "params": {"f_factor": f_factor, "W": W, "Ek": Ek}
    }

def calc_half_life():
    # N = N0 × (1/2)^n, pilih n bulat (1,2,3,4)
    n_halves = random.choice([1, 2, 3, 4])
    T = random.choice([5, 8, 10, 20, 30])
    t = T * n_halves
    N0 = random.choice([100, 200, 400, 800, 1600, 3200])
    N = N0 // (2**n_halves)
    substances = [
        ("某放射性元素", "a radioactive element"),
        ("碘-131", "Iodine-131"),
        ("氡-222", "Radon-222"),
    ]
    sub_zh, sub_en = random.choice(substances)
    wrong = make_close_distractors(N)
    return {
        "type": "numeric",
        "subject": "Physics", "topic": "Modern Physics", "difficulty": "Medium",
        "concept": "half_life_decay",
        "q_zh": f"{sub_zh}半衰期T½={T}年，初始量N₀={N0}个。经过{t}年（{n_halves}个半衰期）后剩余量为多少？",
        "q_en": f"{sub_en} has half-life T½={T} years, initial amount N₀={N0}. After {t} years ({n_halves} half-lives), how many remain?",
        "answer": N, "unit": "",
        "formula": f"N = N₀ × (½)^{n_halves} = {N0} × (½)^{n_halves} = {N}",
        "wrong": wrong,
        "params": {"T": T, "n_halves": n_halves, "N0": N0, "N": N}
    }

# CHEMISTRY CALCULATORS
def calc_moles():
    substances = [
        ("水", "water", "H₂O", 18),
        ("氧气", "oxygen", "O₂", 32),
        ("氮气", "nitrogen", "N₂", 28),
        ("二氧化碳", "CO₂", "CO₂", 44),
        ("氯化钠", "NaCl", "NaCl", 58),
        ("氢气", "hydrogen", "H₂", 2),
        ("氨气", "ammonia", "NH₃", 17),
        ("碳酸钙", "CaCO₃", "CaCO₃", 100),
        ("乙醇", "ethanol", "C₂H₅OH", 46),
        ("氧化铝", "Al₂O₃", "Al₂O₃", 102),
    ]
    sub_zh, sub_en, formula, M = random.choice(substances)
    # Pilih n yang menghasilkan m bulat
    n = random.choice([0.5, 1, 2, 4, 5, 10])
    m = n * M
    contexts = [
        f"称取{m}g{sub_zh}（{formula}，M={M}g/mol）",
        f"实验需要{m}g{sub_zh}（{formula}，摩尔质量{M}g/mol）",
        f"溶解{m}g{sub_zh}（{formula}）于水中",
    ]
    wrong = make_close_distractors(n)
    return {
        "type": "numeric",
        "subject": "Chemistry", "topic": "Basic Chemical Concepts and Calculations", "difficulty": "Easy",
        "concept": "moles_n_m_over_M",
        "q_zh": random.choice(contexts) + f"，计算其物质的量。（单位：mol）",
        "q_en": f"{m}g of {sub_en} ({formula}, M={M}g/mol). Calculate the amount of substance. (unit: mol)",
        "answer": n, "unit": "mol",
        "formula": f"n = m/M = {m} ÷ {M} = {n} mol",
        "wrong": wrong,
        "params": {"m": m, "M": M, "sub_zh": sub_zh, "formula": formula}
    }

def calc_molarity():
    substances = [
        ("氯化钠", "NaCl", 58),
        ("氢氧化钠", "NaOH", 40),
        ("硫酸", "H₂SO₄", 98),
        ("葡萄糖", "glucose C₆H₁₂O₆", 180),
    ]
    sub_zh, sub_en, M = random.choice(substances)
    # n dan V yang menghasilkan C bulat atau sederhana
    clean_combos = [(0.5,0.5,1),(1,1,1),(2,1,2),(0.5,1,0.5),(1,2,0.5),(2,2,1),(4,2,2),(1,0.5,2)]
    n, V, C = random.choice(clean_combos)
    wrong = make_close_distractors(C)
    return {
        "type": "numeric",
        "subject": "Chemistry", "topic": "Basic Chemical Concepts and Calculations", "difficulty": "Easy",
        "concept": "molarity_C_n_over_V",
        "q_zh": f"将{n}mol{sub_zh}溶于水配制成{V}L溶液，求摩尔浓度。（单位：mol/L）",
        "q_en": f"{n}mol of {sub_en} dissolved to make {V}L solution. Find molar concentration. (unit: mol/L)",
        "answer": C, "unit": "mol/L",
        "formula": f"C = n/V = {n} ÷ {V} = {C} mol/L",
        "wrong": wrong,
        "params": {"n": n, "V": V, "sub_zh": sub_zh}
    }

def calc_ph_strong():
    mode = random.choice(["strong_acid", "strong_base", "classify"])
    if mode == "strong_acid":
        exp = random.choice([-1, -2, -3, -4, -5])
        pH = -exp
        wrong = make_close_distractors(pH)
        return {
            "type": "numeric",
            "subject": "Chemistry", "topic": "Basic Chemical Concepts and Calculations", "difficulty": "Medium",
            "concept": "pH_strong_acid",
            "q_zh": f"25°C时，强酸溶液中[H⁺]=10^{exp} mol/L，求该溶液的pH值。",
            "q_en": f"At 25°C, strong acid solution has [H⁺]=10^{exp} mol/L. Find the pH.",
            "answer": pH, "unit": "",
            "formula": f"pH = -log[H⁺] = -log(10^{exp}) = {pH}",
            "wrong": wrong,
            "params": {"exp": exp, "pH": pH}
        }
    elif mode == "strong_base":
        exp_OH = random.choice([-1, -2, -3, -4])
        pOH = -exp_OH
        pH = 14 - pOH
        wrong = make_close_distractors(pH)
        return {
            "type": "numeric",
            "subject": "Chemistry", "topic": "Basic Chemical Concepts and Calculations", "difficulty": "Medium",
            "concept": "pH_from_OH",
            "q_zh": f"25°C时，碱性溶液中[OH⁻]=10^{exp_OH} mol/L，求该溶液的pH值。",
            "q_en": f"At 25°C, basic solution has [OH⁻]=10^{exp_OH} mol/L. Find the pH.",
            "answer": pH, "unit": "",
            "formula": f"pOH = {pOH}; pH = 14 - pOH = 14 - {pOH} = {pH}",
            "wrong": make_close_distractors(pH),
            "params": {"exp_OH": exp_OH, "pH": pH}
        }
    else:
        pH_val = random.choice(list(range(1,7)) + list(range(8,14)))
        nature_zh = "酸性" if pH_val < 7 else "碱性"
        nature_en = "acidic" if pH_val < 7 else "basic (alkaline)"
        return {
            "type": "numeric",
            "subject": "Chemistry", "topic": "Basic Chemical Concepts and Calculations", "difficulty": "Easy",
            "concept": "pH_classification",
            "q_zh": f"25°C时，某溶液pH={pH_val}，该溶液显什么性？",
            "q_en": f"At 25°C, a solution has pH={pH_val}. What is the nature of this solution?",
            "answer": nature_zh, "unit": "",
            "formula": f"pH<7→酸性; pH=7→中性; pH>7→碱性. pH={pH_val}→{nature_zh}",
            "wrong": ["中性", "碱性" if nature_zh == "酸性" else "酸性", "强酸性" if pH_val >= 3 else "弱碱性"],
            "params": {"pH_val": pH_val}
        }

# MATH CALCULATORS
def calc_arithmetic_seq():
    mode = random.choice(["find_an", "find_Sn"])
    a1 = random.choice([1, 2, 3, 4, 5, 6, 8, 10])
    d = random.choice([1, 2, 3, 4, 5])
    n = random.choice([5, 8, 10, 12, 15, 20])
    if mode == "find_an":
        an = a1 + (n-1)*d
        wrong = make_close_distractors(an)
        return {
            "type": "numeric",
            "subject": "Mathematics", "topic": "Functions", "difficulty": "Easy",
            "concept": "arithmetic_seq_nth_term",
            "q_zh": f"等差数列首项a₁={a1}，公差d={d}，求第{n}项a_{n}。",
            "q_en": f"Arithmetic sequence: first term a₁={a1}, common difference d={d}. Find the {n}th term.",
            "answer": an, "unit": "",
            "formula": f"a_n = a₁ + (n-1)d = {a1} + ({n}-1)×{d} = {an}",
            "wrong": wrong,
            "params": {"a1": a1, "d": d, "n": n}
        }
    else:
        Sn = n * a1 + n*(n-1)//2 * d
        wrong = make_close_distractors(Sn)
        return {
            "type": "numeric",
            "subject": "Mathematics", "topic": "Functions", "difficulty": "Medium",
            "concept": "arithmetic_seq_sum",
            "q_zh": f"等差数列首项a₁={a1}，公差d={d}，求前{n}项和S_{n}。",
            "q_en": f"Arithmetic sequence: a₁={a1}, d={d}. Find sum of first {n} terms.",
            "answer": Sn, "unit": "",
            "formula": f"S_n = n·a₁ + n(n-1)/2·d = {n}×{a1} + {n}×{n-1}÷2×{d} = {Sn}",
            "wrong": wrong,
            "params": {"a1": a1, "d": d, "n": n}
        }

def calc_geometric_seq():
    mode = random.choice(["find_an", "find_Sn"])
    a1 = random.choice([1, 2, 3, 4, 6])
    q = random.choice([2, 3, 4])
    n = random.choice([3, 4, 5, 6])
    if mode == "find_an":
        an = a1 * q**(n-1)
        wrong = make_close_distractors(an)
        return {
            "type": "numeric",
            "subject": "Mathematics", "topic": "Functions", "difficulty": "Easy",
            "concept": "geometric_seq_nth_term",
            "q_zh": f"等比数列首项a₁={a1}，公比q={q}，求第{n}项a_{n}。",
            "q_en": f"Geometric sequence: first term a₁={a1}, common ratio q={q}. Find the {n}th term.",
            "answer": an, "unit": "",
            "formula": f"a_n = a₁·q^(n-1) = {a1} × {q}^{n-1} = {an}",
            "wrong": wrong,
            "params": {"a1": a1, "q": q, "n": n}
        }
    else:
        Sn = a1 * (q**n - 1) // (q - 1)
        wrong = make_close_distractors(Sn)
        return {
            "type": "numeric",
            "subject": "Mathematics", "topic": "Functions", "difficulty": "Medium",
            "concept": "geometric_seq_sum",
            "q_zh": f"等比数列首项a₁={a1}，公比q={q}，求前{n}项和S_{n}。",
            "q_en": f"Geometric sequence: a₁={a1}, q={q}. Find sum of first {n} terms.",
            "answer": Sn, "unit": "",
            "formula": f"S_n = a₁(q^n-1)/(q-1) = {a1}×({q}^{n}-1)/({q}-1) = {Sn}",
            "wrong": wrong,
            "params": {"a1": a1, "q": q, "n": n}
        }

def calc_derivative_polynomial():
    # f(x) = ax^n + bx + c, f'(x) = anx^(n-1) + b
    a = random.choice([1, 2, 3, 4, 5])
    b = random.choice([1, 2, 3, 4, 5, 6])
    c = random.choice([1, 2, 3, 4, 5])
    # Evaluate at x=1 or x=2 for clean answer
    x0 = random.choice([1, 2])
    # f(x) = ax² + bx + c → f'(x) = 2ax + b
    fp_x0 = 2*a*x0 + b
    wrong = make_close_distractors(fp_x0)
    return {
        "type": "numeric",
        "subject": "Mathematics", "topic": "Functions", "difficulty": "Medium",
        "concept": "derivative_polynomial",
        "q_zh": f"函数f(x) = {a}x² + {b}x + {c}，求f'({x0})的值。",
        "q_en": f"Function f(x) = {a}x² + {b}x + {c}. Find f'({x0}).",
        "answer": fp_x0, "unit": "",
        "formula": f"f'(x) = 2·{a}x + {b} = {2*a}x + {b}; f'({x0}) = {2*a}×{x0} + {b} = {fp_x0}",
        "wrong": wrong,
        "params": {"a": a, "b": b, "c": c, "x0": x0}
    }

def calc_probability():
    scenarios = [
        {
            "r": random.choice([2,3,4,5]), "b": random.choice([2,3,4,5]),
            "ask": "red",
        }
    ]
    s = scenarios[0]
    r, b = s["r"], s["b"]
    total = r + b
    from math import gcd
    g = gcd(r, total)
    num, den = r//g, total//g
    ans = f"{num}/{den}"
    wrong = [f"{b//gcd(b,total)}/{total//gcd(b,total)}", f"{r}/{r+b+1}", f"{r+1}/{total}"]
    return {
        "type": "numeric",
        "subject": "Mathematics", "topic": "Probability and Statistics", "difficulty": "Easy",
        "concept": "classical_probability",
        "q_zh": f"袋中有{r}个红球和{b}个白球，随机取出1个，求取到红球的概率。",
        "q_en": f"A bag has {r} red balls and {b} white balls. One ball is drawn randomly. Find P(red ball).",
        "answer": ans, "unit": "",
        "formula": f"P = {r}/{total} = {ans}",
        "wrong": wrong,
        "params": {"r": r, "b": b}
    }

def calc_quadratic_inequality():
    # x² - (a+b)x + ab < 0 → a < x < b (a < b)
    roots = [(1,3),(1,4),(1,5),(2,4),(2,5),(2,6),(3,5),(3,6),(1,6),(2,3)]
    a, b = random.choice(roots)
    # x² - (a+b)x + ab < 0
    coef_b = -(a+b)
    coef_c = a*b
    sign = random.choice(["<", ">"])
    if sign == "<":
        ans = f"{a} < x < {b}"
        wrong = [f"x < {a} 或 x > {b}", f"{a} ≤ x ≤ {b}", f"x < {a}"]
    else:
        ans = f"x < {a} 或 x > {b}"
        wrong = [f"{a} < x < {b}", f"x < {a}", f"x > {b}"]
    coef_b_str = f"- {a+b}" if coef_b < 0 else f"+ {coef_b}"
    return {
        "type": "numeric",
        "subject": "Mathematics", "topic": "Sets and Inequalities", "difficulty": "Medium",
        "concept": "quadratic_inequality",
        "q_zh": f"求解不等式 x² {coef_b_str}x + {coef_c} {sign} 0 的解集。",
        "q_en": f"Find the solution set of inequality x² {coef_b_str}x + {coef_c} {sign} 0.",
        "answer": ans, "unit": "",
        "formula": f"x² {coef_b_str}x + {coef_c} = (x-{a})(x-{b}) {sign} 0 → {ans}",
        "wrong": wrong,
        "params": {"a": a, "b": b, "sign": sign}
    }

def calc_vector_dot():
    # a·b = |a||b|cosθ, atau dari komponen
    pairs = [
        ((3,4),(4,3),24),((1,2),(2,1),4),((3,0),(0,4),0),
        ((2,4),(4,2),16),((1,3),(3,1),6),((5,0),(0,5),0),
        ((2,2),(2,2),8),((1,4),(4,1),8),
    ]
    a, b, dot = random.choice(pairs)
    wrong = make_close_distractors(dot) if dot != 0 else [2, 4, 8, -4]
    return {
        "type": "numeric",
        "subject": "Mathematics", "topic": "Geometry and Algebra", "difficulty": "Medium",
        "concept": "vector_dot_product",
        "q_zh": f"已知向量 a⃗=({a[0]},{a[1]})，b⃗=({b[0]},{b[1]})，求 a⃗·b⃗ 的值。",
        "q_en": f"Given vectors a⃗=({a[0]},{a[1]}) and b⃗=({b[0]},{b[1]}). Find a⃗·b⃗.",
        "answer": dot, "unit": "",
        "formula": f"a⃗·b⃗ = {a[0]}×{b[0]} + {a[1]}×{b[1]} = {a[0]*b[0]} + {a[1]*b[1]} = {dot}",
        "wrong": wrong,
        "params": {"a": a, "b": b}
    }

# Pool semua calculator
ALL_CALCULATORS = [
    calc_momentum, calc_momentum, calc_momentum,
    calc_kinetic_energy, calc_kinetic_energy,
    calc_newton_fma, calc_newton_fma, calc_newton_fma,
    calc_gravitational_pe, calc_gravitational_pe,
    calc_work_done, calc_work_done,
    calc_power, calc_power,
    calc_impulse, calc_impulse,
    calc_ohm_find_current, calc_ohm_find_current, calc_ohm_find_current,
    calc_electric_power_P, calc_electric_power_P,
    calc_series_resistance, calc_series_resistance,
    calc_parallel_resistance,
    calc_boyles_law, calc_boyles_law,
    calc_heat_capacity, calc_heat_capacity,
    calc_snells_law,
    calc_photoelectric,
    calc_half_life, calc_half_life,
    calc_moles, calc_moles, calc_moles,
    calc_molarity, calc_molarity,
    calc_ph_strong, calc_ph_strong,
    calc_arithmetic_seq, calc_arithmetic_seq, calc_arithmetic_seq,
    calc_geometric_seq, calc_geometric_seq,
    calc_derivative_polynomial, calc_derivative_polynomial,
    calc_probability, calc_probability,
    calc_quadratic_inequality, calc_quadratic_inequality,
    calc_vector_dot, calc_vector_dot,
]

# ============================================================
# SOAL KONSEPTUAL — topik untuk Sonnet
# ============================================================

CONCEPTUAL_TOPICS = [
    # Physics
    ("Physics", "Mechanics", "Newton's Laws in real scenarios: elevator acceleration, vehicle braking, sports collision — conceptual analysis of force and motion", "Medium"),
    ("Physics", "Mechanics", "Conservation of mechanical energy: when is it conserved vs not? Friction, air resistance effects in real contexts", "Hard"),
    ("Physics", "Mechanics", "Momentum conservation in collisions and explosions: real-life applications like rocket propulsion, car crashes", "Medium"),
    ("Physics", "Electromagnetism", "Lenz's Law: determining direction of induced current when a magnet moves relative to a coil", "Hard"),
    ("Physics", "Electromagnetism", "Transformer and electromagnetic induction applications: generators, power transmission, step-up/step-down", "Medium"),
    ("Physics", "Thermodynamics", "Molecular kinetic theory: relationship between temperature, pressure, volume at molecular level", "Medium"),
    ("Physics", "Thermodynamics", "First Law of Thermodynamics: energy analysis in compression, expansion, heating processes", "Hard"),
    ("Physics", "Optics", "Total internal reflection: optical fiber applications, critical angle conditions", "Medium"),
    ("Physics", "Optics", "Light interference and diffraction: double-slit patterns, thin film effects, applications", "Hard"),
    ("Physics", "Modern Physics", "Photoelectric effect: threshold frequency, stopping voltage, work function concepts", "Medium"),
    ("Physics", "Modern Physics", "Nuclear reactions: alpha decay, beta decay, nuclear fission vs fusion — identifying products", "Medium"),
    # Chemistry
    ("Chemistry", "Properties and Reactions", "Redox reactions: identifying oxidizing agent, reducing agent, electron transfer in common reactions like iron rusting", "Medium"),
    ("Chemistry", "Properties and Reactions", "Properties of Na, Ca, Al, Fe: reactions with water, dilute acid, oxygen — predicting products and phenomena", "Easy"),
    ("Chemistry", "Properties and Reactions", "Acid-base neutralization: writing ionic equations, identifying indicators, equivalence point", "Medium"),
    ("Chemistry", "Properties and Reactions", "Hydrocarbons: comparing alkanes, alkenes, alkynes — combustion, addition reactions, substitution", "Medium"),
    ("Chemistry", "Chemical Theories and Laws", "Le Chatelier's principle: predicting equilibrium shift when temperature, pressure, concentration changes", "Hard"),
    ("Chemistry", "Chemical Theories and Laws", "Periodic table trends: atomic radius, ionization energy, electronegativity — explaining patterns with nuclear charge", "Medium"),
    ("Chemistry", "Chemical Theories and Laws", "Chemical bonding: comparing ionic, covalent, metallic bonds — properties and examples", "Medium"),
    ("Chemistry", "Chemical Experiments and Applications", "Identifying gases CO₂, O₂, H₂, NH₃, HCl using specific reagents and observations", "Easy"),
    ("Chemistry", "Chemical Experiments and Applications", "Choosing correct separation method: filtration, distillation, crystallization, extraction for specific mixtures", "Medium"),
    ("Chemistry", "Chemical Experiments and Applications", "Industrial chemistry: Haber process for ammonia synthesis — conditions, Le Chatelier analysis, catalyst role", "Hard"),
    # Mathematics
    ("Mathematics", "Sets and Inequalities", "Set operations with real number intervals: finding union, intersection, complement with number line visualization", "Easy"),
    ("Mathematics", "Functions", "Analyzing function properties: determining monotonicity, odd/even symmetry from graph or algebraic form", "Medium"),
    ("Mathematics", "Functions", "Applying derivatives to find extrema: increasing/decreasing intervals, maximum and minimum values", "Hard"),
    ("Mathematics", "Geometry and Algebra", "Conic sections properties: focus, directrix, eccentricity of ellipse, hyperbola, parabola", "Hard"),
    ("Mathematics", "Probability and Statistics", "Conditional probability and independence: Bayes theorem in medical testing, quality control scenarios", "Hard"),
    ("Mathematics", "Probability and Statistics", "Normal distribution: standard deviation meaning, probability within 1σ, 2σ, 3σ intervals", "Medium"),
]

# ============================================================
# SONNET — generate explanation untuk soal numerik
# ============================================================

def get_explanation(calc_data: dict) -> dict:
    """Sonnet tulis explanation SETELAH tahu jawaban benar dari Python."""

    # Build distraktor string untuk context
    wrong = calc_data.get("wrong", [])
    answer_str = f"{format_number(calc_data['answer'])} {calc_data.get('unit','')}"

    prompt = f"""You are a CSCA exam tutor. Write a clear, educational explanation for this exam question.

Subject: {calc_data['subject']} | Topic: {calc_data['topic']}
Question (ZH): {calc_data['q_zh']}
Question (EN): {calc_data['q_en']}

CORRECT ANSWER: {answer_str}
FORMULA: {calc_data['formula']}
WRONG OPTIONS (common mistakes): {', '.join([f"{format_number(w)} {calc_data.get('unit','')}" for w in wrong[:3]])}

Write explanation in 3 languages. For each wrong option, briefly explain the typical student mistake.

RULES:
- explanation_zh: Chinese (汉字), step-by-step, mention why each wrong option is wrong
- explanation_py: Full pinyin romanization of explanation_zh (with tone marks āáǎà)  
- explanation_en: Natural English, same content as zh. No contractions.

Return ONLY JSON (no markdown, no extra text):
{{"explanation_zh":"...","explanation_py":"...","explanation_en":"..."}}"""

    for attempt in range(3):
        try:
            resp = requests.post(
                "https://api.anthropic.com/v1/messages",
                headers=ANTHROPIC_HEADERS,
                json={
                    "model": "claude-sonnet-4-20250514",
                    "max_tokens": 1200,
                    "messages": [{"role": "user", "content": prompt}]
                },
                timeout=60
            )
            if resp.status_code == 429:
                print(" [rate limit 30s]", end="", flush=True)
                time.sleep(30)
                continue
            if resp.status_code != 200:
                time.sleep(5)
                continue

            text = resp.json()["content"][0]["text"].strip()
            # Clean JSON
            if "```" in text:
                text = text.split("```")[1].split("```")[0]
                if text.startswith("json"):
                    text = text[4:]
                text = text.strip()
            s = text.find('{')
            e = text.rfind('}') + 1
            if e > s:
                result = json.loads(text[s:e])
                # Validasi
                if result.get('explanation_zh') and result.get('explanation_en'):
                    return result

        except Exception as ex:
            time.sleep(5)

    # Fallback
    ans = f"{format_number(calc_data['answer'])} {calc_data.get('unit', '')}"
    return {
        "explanation_zh": f"解题步骤：{calc_data['formula']}。正确答案为{ans}。",
        "explanation_py": f"jiě tí bù zhòu: {calc_data['formula']}. zhèng què dá àn wèi {ans}.",
        "explanation_en": f"Solution: {calc_data['formula']}. The correct answer is {ans}."
    }

# ============================================================
# SONNET — generate soal konseptual
# ============================================================

def generate_conceptual(subject: str, topic: str, concept: str, difficulty: str, n: int = 5) -> list:
    """Generate n soal konseptual gaya CSCA asli."""

    diff_guide = {
        "Easy": "basic concept identification, direct recall, one-step reasoning",
        "Medium": "multi-concept analysis, 2-3 step reasoning, application to new scenario",
        "Hard": "deep analysis, combining 3+ concepts, non-obvious reasoning, common misconceptions as traps"
    }

    prompt = f"""You are an expert CSCA 2025 exam question writer. Generate {n} multiple choice questions.

Subject: {subject} (ONLY {subject} content — no cross-subject contamination)
Topic: {topic}
Concept: {concept}
Difficulty: {difficulty} — {diff_guide[difficulty]}

CSCA EXAM STYLE:
- Use real-life scenarios and contexts (labs, vehicles, nature, everyday objects, industry)
- Describe a situation, then ask for analysis or identification
- Wrong options = common student misconceptions (plausible but incorrect)
- No calculation needed — pure conceptual reasoning
- Questions should be answerable in 75 seconds without calculator

LANGUAGE RULES:
- question_zh: Chinese characters (汉字), min 20 chars, real-world context
- question_py: Pinyin WITH TONE MARKS (āáǎà ēéěè), NOT Chinese characters
- question_en: Natural English translation
- opt_X_zh: Chinese answer option
- opt_X_py: Pinyin of option (with tone marks)  
- opt_X_en: English translation of option
- explanation: WHY correct AND WHY each wrong option is wrong

CRITICAL: answer field MUST match the correct option letter. Double-check before returning.

Return ONLY JSON array (no markdown):
[{{"question_zh":"","question_py":"","question_en":"","opt_a_zh":"","opt_a_py":"","opt_a_en":"","opt_b_zh":"","opt_b_py":"","opt_b_en":"","opt_c_zh":"","opt_c_py":"","opt_c_en":"","opt_d_zh":"","opt_d_py":"","opt_d_en":"","answer":"A","difficulty":"{difficulty}","explanation_zh":"","explanation_py":"","explanation_en":""}}]"""

    for attempt in range(3):
        try:
            resp = requests.post(
                "https://api.anthropic.com/v1/messages",
                headers=ANTHROPIC_HEADERS,
                json={
                    "model": "claude-sonnet-4-20250514",
                    "max_tokens": 5000,
                    "messages": [{"role": "user", "content": prompt}]
                },
                timeout=120
            )
            if resp.status_code == 429:
                print(" [rate limit 30s]", end="", flush=True)
                time.sleep(30)
                continue
            if resp.status_code != 200:
                time.sleep(5)
                continue

            text = resp.json()["content"][0]["text"].strip()
            if "```json" in text:
                text = text.split("```json")[1].split("```")[0].strip()
            elif "```" in text:
                text = text.split("```")[1].split("```")[0].strip()
            s = text.find('[')
            e = text.rfind(']') + 1
            if e > s:
                result = json.loads(text[s:e])
                # Hardcode subject dan topic
                for q in result:
                    q['subject'] = subject
                    q['topic'] = topic
                return result

        except Exception as ex:
            time.sleep(5)

    return []

# ============================================================
# VALIDASI TEMPLATE
# ============================================================

def validate_conceptual(q: dict) -> tuple:
    """Validasi soal konseptual — ketat."""
    import re
    has_chinese = lambda t: bool(re.search(r'[\u4e00-\u9fff]', str(t)))
    has_tones = lambda t: any(c in str(t) for c in 'āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ')
    has_latin = lambda t: bool(re.search(r'[a-zA-Z]{2,}', str(t)))

    # Soal utama
    if not has_chinese(q.get('question_zh', '')):
        return False, "question_zh no Chinese"
    if len(q.get('question_zh', '')) < 15:
        return False, "question_zh too short"
    if has_chinese(q.get('question_py', '')) and not has_tones(q.get('question_py', '')):
        return False, "question_py still Chinese not pinyin"
    if not has_latin(q.get('question_en', '')):
        return False, "question_en not English"
    if q.get('answer') not in ['A', 'B', 'C', 'D']:
        return False, "invalid answer key"
    if not q.get('explanation_zh') or len(q.get('explanation_zh', '')) < 10:
        return False, "explanation_zh empty or too short"
    if not q.get('explanation_en') or len(q.get('explanation_en', '')) < 10:
        return False, "explanation_en empty or too short"

    # Semua 4 opsi harus ada zh dan en
    for opt in ['a', 'b', 'c', 'd']:
        zh = q.get(f'opt_{opt}_zh', '')
        en = q.get(f'opt_{opt}_en', '')
        if not zh or len(zh.strip()) < 1:
            return False, f"opt_{opt}_zh empty"
        if not en or len(en.strip()) < 1:
            return False, f"opt_{opt}_en empty"

    # Opsi tidak semua sama
    zh_opts = [q.get(f'opt_{o}_zh', '') for o in ['a','b','c','d']]
    if len(set(zh_opts)) < 4:
        return False, "duplicate options"

    # subject dan topic harus ada
    if not q.get('subject') or not q.get('topic'):
        return False, "missing subject or topic"

    return True, ""

# ============================================================
# CHECKPOINT
# ============================================================

def load_checkpoint():
    if os.path.exists(CHECKPOINT_FILE):
        try:
            with open(CHECKPOINT_FILE, 'r', encoding='utf-8') as f:
                return json.load(f)
        except:
            pass
    return {"numeric_done": 0, "conceptual_done": 0}

def save_checkpoint(cp):
    with open(CHECKPOINT_FILE, 'w', encoding='utf-8') as f:
        json.dump(cp, f, indent=2)

def load_templates():
    if os.path.exists(TEMPLATE_FILE):
        try:
            with open(TEMPLATE_FILE, 'r', encoding='utf-8') as f:
                return json.load(f)
        except:
            pass
    return {"numeric": [], "conceptual": []}

def save_templates(templates):
    with open(TEMPLATE_FILE, 'w', encoding='utf-8') as f:
        json.dump(templates, f, ensure_ascii=False, indent=2)

# ============================================================
# MAIN
# ============================================================

def main():
    print("=" * 65)
    print("Script 1 — Generate Templates")
    print("Numerik: Python hitung → Sonnet explain")
    print("Konseptual: Sonnet gaya CSCA asli")
    print("Hasil disimpan ke templates.json")
    print("=" * 65)

    TARGET_PER_TOPIC = 200   # 200 template per topic
    TARGET_CONCEPTUAL = 130  # 5 soal per 26 topik konseptual

    # Calculator per topic — setiap topic dapat 200 template dari calculator yang relevan
    TOPIC_CALCULATORS = {
        ("Physics", "Mechanics"):
            [calc_momentum, calc_kinetic_energy, calc_newton_fma,
             calc_gravitational_pe, calc_work_done, calc_power, calc_impulse],
        ("Physics", "Electromagnetism"):
            [calc_ohm_find_current, calc_electric_power_P,
             calc_series_resistance, calc_parallel_resistance],
        ("Physics", "Thermodynamics"):
            [calc_boyles_law, calc_heat_capacity],
        ("Physics", "Optics"):
            [calc_snells_law, calc_boyles_law],
        ("Physics", "Modern Physics"):
            [calc_photoelectric, calc_half_life],
        ("Chemistry", "Basic Chemical Concepts and Calculations"):
            [calc_moles, calc_molarity, calc_ph_strong],
        ("Chemistry", "Properties and Reactions"):
            [calc_moles, calc_ph_strong],
        ("Chemistry", "Chemical Theories and Laws"):
            [calc_ph_strong, calc_molarity, calc_moles],
        ("Chemistry", "Chemical Experiments and Applications"):
            [calc_moles, calc_molarity],
        ("Mathematics", "Functions"):
            [calc_arithmetic_seq, calc_geometric_seq, calc_derivative_polynomial],
        ("Mathematics", "Sets and Inequalities"):
            [calc_quadratic_inequality, calc_arithmetic_seq],
        ("Mathematics", "Geometry and Algebra"):
            [calc_vector_dot, calc_derivative_polynomial],
        ("Mathematics", "Probability and Statistics"):
            [calc_probability, calc_arithmetic_seq],
        ("Mathematics", "General"):
            [calc_arithmetic_seq, calc_geometric_seq, calc_probability],
    }

    total_topics = len(TOPIC_CALCULATORS)
    total_target = TARGET_PER_TOPIC * total_topics
    print(f"\nTarget: {TARGET_PER_TOPIC} template per topic × {total_topics} topic = {total_target} template")
    print(f"Setelah expand ×30 variasi → {total_target * 30:,} soal!")
    print(f"Target konseptual: {TARGET_CONCEPTUAL} soal")
    print("=" * 65)

    cp = load_checkpoint()
    templates = load_templates()

    # Hitung sudah berapa per topic
    topic_counts = {}
    for t in templates.get("numeric", []):
        k = (t.get("subject", ""), t.get("topic", ""))
        topic_counts[k] = topic_counts.get(k, 0) + 1

    conceptual_done = cp.get("conceptual_done", len(templates.get("conceptual", [])))

    seen_concepts = set(t.get("concept", "") + str(t.get("params", {})) for t in templates.get("numeric", []))
    seen_questions = set()
    for t in templates.get("numeric", []):
        seen_questions.add(t.get("q_zh", ""))
    for t in templates.get("conceptual", []):
        seen_questions.add(t.get("question_zh", ""))

    numeric_done = sum(topic_counts.values())
    if numeric_done > 0:
        print(f"Resume: {numeric_done} template numerik sudah ada")
        for k, v in topic_counts.items():
            print(f"  {k[0]}|{k[1]}: {v}/{TARGET_PER_TOPIC}")

    # ── FASE 1: TEMPLATE NUMERIK — 200 per topic ──
    print(f"\n📐 FASE 1 — Template Numerik (200 per topic)")

    for (subject, topic), calcs in TOPIC_CALCULATORS.items():
        current = topic_counts.get((subject, topic), 0)
        needed = TARGET_PER_TOPIC - current

        if needed <= 0:
            print(f"  ✓ {subject}|{topic}: sudah {current}/{TARGET_PER_TOPIC}")
            continue

        print(f"\n  📖 {subject}|{topic} — {current} ada, butuh {needed} lagi")

        generated = 0
        fail_streak = 0

        while generated < needed and fail_streak < 50:
            calc_fn = random.choice(calcs)
            calc_data = calc_fn()

            # Hardcode subject dan topic
            calc_data["subject"] = subject
            calc_data["topic"] = topic

            # Cek duplikat concept+params
            key = calc_data["concept"] + str(sorted(calc_data.get("params", {}).items()))
            if key in seen_concepts:
                fail_streak += 1
                continue
            seen_concepts.add(key)

            # Cek duplikat q_zh
            if calc_data["q_zh"] in seen_questions:
                fail_streak += 1
                continue
            fail_streak = 0  # reset kalau berhasil

            print(f"    [{generated+1}/{needed}] {calc_data['concept']} | {format_number(calc_data['answer'])}{calc_data.get('unit','')}", end="", flush=True)

            # Sonnet tulis explanation
            expl = get_explanation(calc_data)

            template = {
                **calc_data,
                "explanation_zh": expl.get("explanation_zh", ""),
                "explanation_py": expl.get("explanation_py", ""),
                "explanation_en": expl.get("explanation_en", ""),
            }
            templates["numeric"].append(template)
            seen_questions.add(calc_data["q_zh"])
            numeric_done += 1
            generated += 1

            # Update topic_counts
            topic_counts[(subject, topic)] = current + generated

            save_templates(templates)
            cp["numeric_done"] = numeric_done
            save_checkpoint(cp)

            print(f" ✓ | Total: {numeric_done}")
            time.sleep(0.5)

        print(f"  ✅ {subject}|{topic}: {current + generated}/{TARGET_PER_TOPIC} template")

    total_numeric = len(templates["numeric"])
    print(f"\n✅ Fase 1 selesai: {total_numeric} template numerik")
    print(f"   Setelah expand ×30 = {total_numeric * 30:,} soal!")

    # ── FASE 2: SOAL KONSEPTUAL ──
    print(f"\n💡 FASE 2 — Soal Konseptual ({conceptual_done}/{TARGET_CONCEPTUAL})")

    topic_start = conceptual_done // 5
    for i, (subject, topic, concept, difficulty) in enumerate(CONCEPTUAL_TOPICS):
        if conceptual_done >= TARGET_CONCEPTUAL:
            break
        if i < topic_start:
            continue

        print(f"  [{i+1}/{len(CONCEPTUAL_TOPICS)}] {subject[:4]}|{concept[:45]}...", end="", flush=True)

        questions = generate_conceptual(subject, topic, concept, difficulty, n=5)

        added = 0
        for q in questions:
            if q.get("question_zh") in seen_questions:
                continue
            valid, reason = validate_conceptual(q)
            if valid:
                templates["conceptual"].append(q)
                seen_questions.add(q["question_zh"])
                conceptual_done += 1
                added += 1

        save_templates(templates)
        cp["conceptual_done"] = conceptual_done
        save_checkpoint(cp)

        print(f" ✓ +{added}")
        time.sleep(1)

    # ── SUMMARY ──
    print(f"\n{'='*65}")
    print(f"✅ Script 1 SELESAI!")
    print(f"  Template numerik  : {len(templates['numeric'])}")
    print(f"  Soal konseptual   : {len(templates['conceptual'])}")
    print(f"  Setelah expand ×30: {len(templates['numeric']) * 30:,} soal numerik!")
    print(f"\nCek kualitas templates.json dulu sebelum jalankan Script 2!")

    if os.path.exists(CHECKPOINT_FILE):
        os.remove(CHECKPOINT_FILE)


if __name__ == "__main__":
    main()
