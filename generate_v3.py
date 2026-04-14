"""
generate_v3.py — CSCA Question Generator v3
Strategi baru:
- Claude Sonnet generate TEMPLATE dengan placeholder untuk soal numerik
- Python hitung jawaban PASTI BENAR dari rumus
- Claude Sonnet generate EXPLANATION natural per template
- Claude Sonnet generate soal KONSEPTUAL lengkap (gaya csca.app)

Checkpoint enabled — aman kalau putus tengah jalan

python generate_v3.py
"""

import requests
import json
import re
import time
import os
import random
import math

ANTHROPIC_KEY = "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"
SUPABASE_URL = "https://fcptvhbgrvnopcvcvrwm.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZjcHR2aGJncnZub3BjdmN2cndtIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3Mzc4NzQ0NCwiZXhwIjoyMDg5MzYzNDQ0fQ.b-H6QY-mZo2jDpqC7ddx-1DWea7RwZlcXMio-R74weU"

SUPABASE_HEADERS = {
    "apikey": SUPABASE_KEY,
    "Authorization": f"Bearer {SUPABASE_KEY}",
    "Content-Type": "application/json",
    "Prefer": "return=minimal"
}

ANTHROPIC_HEADERS = {
    "x-api-key": ANTHROPIC_KEY,
    "anthropic-version": "2023-06-01",
    "Content-Type": "application/json"
}

CHECKPOINT_FILE = "generate_v3_checkpoint.json"

# ============================================================
# PYTHON CALCULATORS — jawaban dijamin benar secara matematis
# Format: fungsi yang return list of (values_dict, answer_float)
# ============================================================

def calc_momentum():
    """p = mv"""
    contexts = [
        ("一辆质量为{m}kg的汽车以{v}m/s的速度在公路上行驶", "A car of mass {m}kg travels at {v}m/s on a highway"),
        ("一个质量为{m}kg的足球运动员以{v}m/s的速度奔跑", "A football player of mass {m}kg runs at {v}m/s"),
        ("一艘质量为{m}kg的小船以{v}m/s的速度在水面行驶", "A boat of mass {m}kg moves at {v}m/s on water"),
        ("一个质量为{m}kg的铁球以{v}m/s的速度飞行", "An iron ball of mass {m}kg flies at {v}m/s"),
    ]
    m = random.choice([2, 4, 5, 8, 10, 20, 50, 100, 500, 1000, 1500])
    v = random.choice([2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30])
    p = m * v
    ctx = random.choice(contexts)
    return {
        "q_zh": ctx[0].format(m=m, v=v) + f"，求其动量大小。（单位：kg·m/s）",
        "q_en": ctx[1].format(m=m, v=v) + f". Find its momentum. (unit: kg·m/s)",
        "answer": p,
        "answer_str": f"{p} kg·m/s",
        "wrong_1": f"{round(m*v*2, 1)} kg·m/s",
        "wrong_2": f"{round(0.5*m*v, 1)} kg·m/s",
        "wrong_3": f"{round(m+v, 1)} kg·m/s",
        "formula": f"p = mv = {m}×{v} = {p} kg·m/s",
        "concept": "momentum p=mv",
        "subject": "Physics", "topic": "Mechanics", "difficulty": "Easy"
    }

def calc_kinetic_energy():
    """Ek = 0.5mv²"""
    contexts = [
        ("一辆质量为{m}kg的汽车以{v}m/s匀速行驶", "A car of mass {m}kg moves at constant {v}m/s"),
        ("一个质量为{m}kg的篮球以{v}m/s的速度飞行", "A basketball of mass {m}kg flies at {v}m/s"),
        ("一个质量为{m}kg的滑冰运动员以{v}m/s滑行", "A skater of mass {m}kg glides at {v}m/s"),
        ("一颗质量为{m}kg的子弹以{v}m/s的速度飞行", "A bullet of mass {m}kg travels at {v}m/s"),
    ]
    m = random.choice([0.1, 0.5, 1, 2, 4, 5, 8, 10, 20, 50])
    v = random.choice([2, 4, 5, 6, 8, 10, 20])
    Ek = round(0.5 * m * v**2, 2)
    ctx = random.choice(contexts)
    return {
        "q_zh": ctx[0].format(m=m, v=v) + f"，求其动能。（单位：J）",
        "q_en": ctx[1].format(m=m, v=v) + f". Find its kinetic energy. (unit: J)",
        "answer": Ek,
        "answer_str": f"{Ek} J",
        "wrong_1": f"{round(m*v**2, 2)} J",
        "wrong_2": f"{round(m*v, 2)} J",
        "wrong_3": f"{round(0.5*m*v, 2)} J",
        "formula": f"Ek = ½mv² = ½×{m}×{v}² = {Ek} J",
        "concept": "kinetic energy Ek=½mv²",
        "subject": "Physics", "topic": "Mechanics", "difficulty": "Easy"
    }

def calc_newton_f_ma():
    """a = F/m"""
    contexts = [
        ("一个质量为{m}kg的木箱在水平地面上受到合力F={F}N", "A wooden box of mass {m}kg on a horizontal surface has net force F={F}N"),
        ("一个质量为{m}kg的小车受到合外力F={F}N", "A cart of mass {m}kg experiences net force F={F}N"),
        ("一名质量为{m}kg的运动员受到合力F={F}N", "An athlete of mass {m}kg experiences net force F={F}N"),
        ("一个质量为{m}kg的物体受到合力F={F}N作用", "An object of mass {m}kg is subject to net force F={F}N"),
    ]
    m = random.choice([2, 4, 5, 8, 10, 20, 50])
    F_choices = [m*a for a in [2, 3, 4, 5, 6, 8, 10] if m*a == round(m*a)]
    F = random.choice(F_choices) if F_choices else m * 3
    a = round(F / m, 2)
    ctx = random.choice(contexts)
    return {
        "q_zh": ctx[0].format(m=m, F=F) + f"，求加速度大小。（单位：m/s²）",
        "q_en": ctx[1].format(m=m, F=F) + f". Find the acceleration. (unit: m/s²)",
        "answer": a,
        "answer_str": f"{a} m/s²",
        "wrong_1": f"{round(F*m, 2)} m/s²",
        "wrong_2": f"{round(a*2, 2)} m/s²",
        "wrong_3": f"{round(a+1, 2)} m/s²",
        "formula": f"a = F/m = {F}/{m} = {a} m/s²",
        "concept": "Newton second law a=F/m",
        "subject": "Physics", "topic": "Mechanics", "difficulty": "Easy"
    }

def calc_work():
    """W = Fd·cosθ"""
    angles = [(0, 1.0, "沿运动方向", "along the direction of motion"),
              (30, 0.866, "与运动方向成30°角", "at 30° to the direction of motion"),
              (45, 0.707, "与运动方向成45°角", "at 45° to the direction of motion"),
              (60, 0.5, "与运动方向成60°角", "at 60° to the direction of motion")]
    contexts = [
        ("一个工人用{F}N的力{angle_zh}推动箱子移动{d}m", "A worker pushes a box {d}m with force {F}N {angle_en}"),
        ("一辆汽车发动机提供{F}N的牵引力{angle_zh}，使车辆移动了{d}m", "A car engine provides {F}N traction {angle_en}, moving {d}m"),
        ("一个人用{F}N的力{angle_zh}拉动物体移动{d}m", "A person pulls an object {d}m with {F}N force {angle_en}"),
    ]
    F = random.choice([10, 20, 30, 50, 100, 200, 500])
    d = random.choice([2, 3, 4, 5, 8, 10, 20])
    angle, cos_a, angle_zh, angle_en = random.choice(angles)
    W = round(F * d * cos_a, 1)
    ctx = random.choice(contexts)
    return {
        "q_zh": ctx[0].format(F=F, d=d, angle_zh=angle_zh) + f"，求力做的功。（单位：J）",
        "q_en": ctx[1].format(F=F, d=d, angle_en=angle_en) + f". Find the work done. (unit: J)",
        "answer": W,
        "answer_str": f"{W} J",
        "wrong_1": f"{round(F*d, 1)} J",
        "wrong_2": f"{round(W*2, 1)} J",
        "wrong_3": f"{round(W/2, 1)} J",
        "formula": f"W = Fd·cos{angle}° = {F}×{d}×{cos_a} = {W} J",
        "concept": "work W=Fd·cosθ",
        "subject": "Physics", "topic": "Mechanics", "difficulty": "Medium"
    }

def calc_power():
    """P = W/t or P = Fv"""
    mode = random.choice(["W_over_t", "Fv"])
    contexts_wt = [
        ("一台电机在{t}s内做了{W}J的功", "A motor does {W}J of work in {t}s"),
        ("一名工人在{t}s内克服重力做了{W}J的功", "A worker does {W}J of work against gravity in {t}s"),
    ]
    contexts_fv = [
        ("一辆汽车受到{F}N的牵引力，以{v}m/s匀速行驶", "A car with {F}N driving force moves at constant {v}m/s"),
        ("一艘船受到{F}N的推力，以{v}m/s匀速航行", "A boat with {F}N thrust moves at constant {v}m/s"),
    ]
    if mode == "W_over_t":
        W = random.choice([100, 200, 400, 500, 1000, 2000, 5000])
        t = random.choice([2, 4, 5, 8, 10, 20, 25, 50])
        P = W / t
        ctx = random.choice(contexts_wt)
        return {
            "q_zh": ctx[0].format(W=W, t=t) + f"，求功率。（单位：W）",
            "q_en": ctx[1].format(W=W, t=t) + f". Find the power. (unit: W)",
            "answer": P, "answer_str": f"{P} W",
            "wrong_1": f"{W*t} W", "wrong_2": f"{P*2} W", "wrong_3": f"{P/2} W",
            "formula": f"P = W/t = {W}/{t} = {P} W",
            "concept": "power P=W/t",
            "subject": "Physics", "topic": "Mechanics", "difficulty": "Easy"
        }
    else:
        F = random.choice([100, 200, 500, 1000, 2000, 5000])
        v = random.choice([2, 4, 5, 8, 10, 20, 25])
        P = F * v
        ctx = random.choice(contexts_fv)
        return {
            "q_zh": ctx[0].format(F=F, v=v) + f"，求发动机功率。（单位：W）",
            "q_en": ctx[1].format(F=F, v=v) + f". Find the engine power. (unit: W)",
            "answer": P, "answer_str": f"{P} W",
            "wrong_1": f"{F+v} W", "wrong_2": f"{P*2} W", "wrong_3": f"{P/2} W",
            "formula": f"P = Fv = {F}×{v} = {P} W",
            "concept": "power P=Fv",
            "subject": "Physics", "topic": "Mechanics", "difficulty": "Easy"
        }

def calc_ohms_law():
    """V=IR, I=V/R, R=V/I"""
    mode = random.choice(["find_I", "find_V", "find_R"])
    contexts = [
        ("一个电路中", "In an electric circuit"),
        ("一个灯泡", "A light bulb"),
        ("一个电阻器", "A resistor"),
        ("一个电热丝", "A heating wire"),
    ]
    ctx = random.choice(contexts)
    if mode == "find_I":
        V = random.choice([3, 6, 9, 12, 24, 36, 110, 220])
        R = random.choice([2, 3, 4, 6, 8, 10, 11, 22, 44])
        I = round(V/R, 2)
        return {
            "q_zh": f"{ctx[0]}电压V={V}V，电阻R={R}Ω，求电流大小。（单位：A）",
            "q_en": f"{ctx[1]} has voltage V={V}V and resistance R={R}Ω. Find the current. (unit: A)",
            "answer": I, "answer_str": f"{I} A",
            "wrong_1": f"{round(V*R, 2)} A", "wrong_2": f"{round(I*2, 2)} A", "wrong_3": f"{round(I+1, 2)} A",
            "formula": f"I = V/R = {V}/{R} = {I} A",
            "concept": "Ohm law I=V/R",
            "subject": "Physics", "topic": "Electromagnetism", "difficulty": "Easy"
        }
    elif mode == "find_V":
        I = random.choice([1, 2, 3, 4, 5, 6, 8, 10])
        R = random.choice([2, 3, 4, 5, 6, 8, 10, 11, 22])
        V = I * R
        return {
            "q_zh": f"{ctx[0]}电流I={I}A，电阻R={R}Ω，求电压大小。（单位：V）",
            "q_en": f"{ctx[1]} has current I={I}A and resistance R={R}Ω. Find the voltage. (unit: V)",
            "answer": V, "answer_str": f"{V} V",
            "wrong_1": f"{round(I/R, 2)} V", "wrong_2": f"{V*2} V", "wrong_3": f"{V+I} V",
            "formula": f"V = IR = {I}×{R} = {V} V",
            "concept": "Ohm law V=IR",
            "subject": "Physics", "topic": "Electromagnetism", "difficulty": "Easy"
        }
    else:
        V = random.choice([6, 9, 12, 24, 36, 110, 220])
        I = random.choice([1, 2, 3, 4, 5, 6, 10, 11])
        R = round(V/I, 1)
        return {
            "q_zh": f"{ctx[0]}电压V={V}V，电流I={I}A，求电阻大小。（单位：Ω）",
            "q_en": f"{ctx[1]} has voltage V={V}V and current I={I}A. Find the resistance. (unit: Ω)",
            "answer": R, "answer_str": f"{R} Ω",
            "wrong_1": f"{round(V*I, 1)} Ω", "wrong_2": f"{round(R*2, 1)} Ω", "wrong_3": f"{round(R+2, 1)} Ω",
            "formula": f"R = V/I = {V}/{I} = {R} Ω",
            "concept": "Ohm law R=V/I",
            "subject": "Physics", "topic": "Electromagnetism", "difficulty": "Easy"
        }

def calc_electric_power():
    """P = IV = I²R = V²/R"""
    mode = random.choice(["P_IV", "P_I2R", "P_V2R"])
    contexts = [
        ("一个电热器", "An electric heater"),
        ("一个灯泡", "A light bulb"),
        ("一台电风扇", "An electric fan"),
        ("一个电阻", "A resistor"),
    ]
    ctx = random.choice(contexts)
    if mode == "P_IV":
        I = random.choice([1, 2, 3, 4, 5, 8, 10])
        V = random.choice([6, 9, 12, 24, 110, 220])
        P = I * V
        return {
            "q_zh": f"{ctx[0]}中电流I={I}A，电压V={V}V，求电功率。（单位：W）",
            "q_en": f"{ctx[1]} has current I={I}A and voltage V={V}V. Find electric power. (unit: W)",
            "answer": P, "answer_str": f"{P} W",
            "wrong_1": f"{round(I/V, 3)} W", "wrong_2": f"{P*2} W", "wrong_3": f"{I+V} W",
            "formula": f"P = IV = {I}×{V} = {P} W",
            "concept": "electric power P=IV",
            "subject": "Physics", "topic": "Electromagnetism", "difficulty": "Easy"
        }
    elif mode == "P_I2R":
        I = random.choice([1, 2, 3, 4, 5])
        R = random.choice([4, 5, 6, 8, 10, 20])
        P = I**2 * R
        return {
            "q_zh": f"{ctx[0]}中电流I={I}A，电阻R={R}Ω，求电功率。（单位：W）",
            "q_en": f"{ctx[1]} has current I={I}A and resistance R={R}Ω. Find electric power. (unit: W)",
            "answer": P, "answer_str": f"{P} W",
            "wrong_1": f"{I*R} W", "wrong_2": f"{P*2} W", "wrong_3": f"{P/2} W",
            "formula": f"P = I²R = {I}²×{R} = {P} W",
            "concept": "electric power P=I²R",
            "subject": "Physics", "topic": "Electromagnetism", "difficulty": "Medium"
        }
    else:
        V = random.choice([6, 9, 12, 24, 110, 220])
        R = random.choice([4, 5, 6, 8, 10, 11, 20, 22, 44])
        P = round(V**2/R, 1)
        return {
            "q_zh": f"{ctx[0]}电压V={V}V，电阻R={R}Ω，求电功率。（单位：W）",
            "q_en": f"{ctx[1]} has voltage V={V}V and resistance R={R}Ω. Find electric power. (unit: W)",
            "answer": P, "answer_str": f"{P} W",
            "wrong_1": f"{round(V/R, 1)} W", "wrong_2": f"{round(P*2, 1)} W", "wrong_3": f"{round(P+V, 1)} W",
            "formula": f"P = V²/R = {V}²/{R} = {P} W",
            "concept": "electric power P=V²/R",
            "subject": "Physics", "topic": "Electromagnetism", "difficulty": "Medium"
        }

def calc_molar_mass():
    """n = m/M"""
    substances = [
        ("水", "water", "H₂O", 18),
        ("氧气", "oxygen gas", "O₂", 32),
        ("氮气", "nitrogen gas", "N₂", 28),
        ("二氧化碳", "carbon dioxide", "CO₂", 44),
        ("氯化钠", "sodium chloride", "NaCl", 58.5),
        ("氢气", "hydrogen gas", "H₂", 2),
        ("氨气", "ammonia", "NH₃", 17),
        ("硫酸", "sulfuric acid", "H₂SO₄", 98),
        ("碳酸钙", "calcium carbonate", "CaCO₃", 100),
        ("氧化铁", "iron oxide", "Fe₂O₃", 160),
        ("氯化氢", "hydrogen chloride", "HCl", 36.5),
        ("乙醇", "ethanol", "C₂H₅OH", 46),
    ]
    sub_zh, sub_en, formula, M = random.choice(substances)
    multiplier = random.choice([0.5, 1, 2, 3, 4, 5, 10])
    m = M * multiplier
    n = multiplier
    contexts = [
        (f"在实验室中，称取{m}g{sub_zh}（{formula}）", f"In the laboratory, {m}g of {sub_en} ({formula}) is weighed"),
        (f"某化学反应需要{m}g的{sub_zh}（{formula}）", f"A chemical reaction requires {m}g of {sub_en} ({formula})"),
        (f"将{m}g{sub_zh}（{formula}）溶于水中", f"{m}g of {sub_en} ({formula}) is dissolved in water"),
    ]
    ctx = random.choice(contexts)
    return {
        "q_zh": ctx[0] + f"，其摩尔数为多少？（M={M}g/mol）（单位：mol）",
        "q_en": ctx[1] + f". How many moles is this? (M={M}g/mol) (unit: mol)",
        "answer": n, "answer_str": f"{n} mol",
        "wrong_1": f"{round(n*2, 2)} mol",
        "wrong_2": f"{round(n/2, 2)} mol",
        "wrong_3": f"{round(m*M, 2)} mol",
        "formula": f"n = m/M = {m}/{M} = {n} mol",
        "concept": "moles n=m/M",
        "subject": "Chemistry", "topic": "Basic Chemical Concepts and Calculations", "difficulty": "Easy"
    }

def calc_molarity():
    """C = n/V"""
    substances = [
        ("氯化钠", "NaCl", 58.5),
        ("氢氧化钠", "NaOH", 40),
        ("盐酸", "HCl", 36.5),
        ("硫酸", "H₂SO₄", 98),
        ("葡萄糖", "C₆H₁₂O₆", 180),
        ("碳酸钠", "Na₂CO₃", 106),
    ]
    sub, formula, M = random.choice(substances)
    n = random.choice([0.1, 0.2, 0.5, 1.0, 2.0])
    V = random.choice([0.1, 0.2, 0.5, 1.0, 2.0])
    C = round(n/V, 2)
    return {
        "q_zh": f"将{n}mol的{sub}（{formula}）溶于水配制成{V}L的溶液，求该溶液的摩尔浓度。（单位：mol/L）",
        "q_en": f"{n}mol of {sub} ({formula}) is dissolved to make {V}L solution. Find the molar concentration. (unit: mol/L)",
        "answer": C, "answer_str": f"{C} mol/L",
        "wrong_1": f"{round(n*V, 2)} mol/L",
        "wrong_2": f"{round(C*2, 2)} mol/L",
        "wrong_3": f"{round(C/2, 2)} mol/L",
        "formula": f"C = n/V = {n}/{V} = {C} mol/L",
        "concept": "molarity C=n/V",
        "subject": "Chemistry", "topic": "Basic Chemical Concepts and Calculations", "difficulty": "Easy"
    }

def calc_ph():
    """pH = -log[H+]"""
    mode = random.choice(["from_H", "from_OH", "classify"])
    if mode == "from_H":
        exp = random.choice([-1, -2, -3, -4, -5, -6, -7])
        pH = -exp
        contexts = [
            (f"在25°C时，某溶液中氢离子浓度[H⁺] = 10^{exp} mol/L", f"At 25°C, a solution has hydrogen ion concentration [H⁺] = 10^{exp} mol/L"),
            (f"实验室配制的酸性溶液[H⁺] = 10^{exp} mol/L", f"A laboratory acid solution has [H⁺] = 10^{exp} mol/L"),
        ]
        ctx = random.choice(contexts)
        return {
            "q_zh": ctx[0] + f"，该溶液的pH是多少？",
            "q_en": ctx[1] + f". What is the pH of this solution?",
            "answer": pH, "answer_str": str(pH),
            "wrong_1": str(pH+1), "wrong_2": str(pH-1), "wrong_3": str(14-pH),
            "formula": f"pH = -log[H⁺] = -log(10^{exp}) = {pH}",
            "concept": "pH = -log[H+]",
            "subject": "Chemistry", "topic": "Basic Chemical Concepts and Calculations", "difficulty": "Medium"
        }
    elif mode == "from_OH":
        exp = random.choice([-1, -2, -3, -4, -5])
        pOH = -exp
        pH = 14 - pOH
        return {
            "q_zh": f"在25°C时，某溶液中[OH⁻] = 10^{exp} mol/L，该溶液的pH是多少？",
            "q_en": f"At 25°C, a solution has [OH⁻] = 10^{exp} mol/L. What is the pH?",
            "answer": pH, "answer_str": str(pH),
            "wrong_1": str(pOH), "wrong_2": str(pH+1), "wrong_3": str(pH-1),
            "formula": f"pOH = {pOH}; pH = 14 - pOH = 14 - {pOH} = {pH}",
            "concept": "pH + pOH = 14",
            "subject": "Chemistry", "topic": "Basic Chemical Concepts and Calculations", "difficulty": "Medium"
        }
    else:
        pH_val = random.choice(range(1, 14))
        nature = "酸性" if pH_val < 7 else ("中性" if pH_val == 7 else "碱性")
        nature_en = "acidic" if pH_val < 7 else ("neutral" if pH_val == 7 else "basic (alkaline)")
        return {
            "q_zh": f"在25°C时，某溶液的pH = {pH_val}，该溶液显什么性？",
            "q_en": f"At 25°C, a solution has pH = {pH_val}. The solution is:",
            "answer": nature, "answer_str": nature,
            "wrong_1": "酸性" if nature != "酸性" else "碱性",
            "wrong_2": "中性" if nature != "中性" else "酸性",
            "wrong_3": "强酸性" if pH_val >= 3 else "强碱性",
            "formula": f"pH < 7 → 酸性; pH = 7 → 中性; pH > 7 → 碱性. pH={pH_val} → {nature}",
            "concept": "pH classification",
            "subject": "Chemistry", "topic": "Basic Chemical Concepts and Calculations", "difficulty": "Easy"
        }

def calc_boyles_law():
    """P1V1 = P2V2"""
    contexts = [
        ("一个密封气缸中的气体", "Gas in a sealed cylinder"),
        ("一个气球中的气体在等温条件下", "Gas in a balloon under isothermal conditions"),
        ("实验室中一个密封容器内的气体", "Gas in a sealed laboratory container"),
    ]
    P1 = random.choice([100, 150, 200, 250, 300])
    V1 = random.choice([2, 4, 5, 8, 10])
    V2 = random.choice([1, 2, 4, 5, 10])
    while V2 == V1:
        V2 = random.choice([1, 2, 4, 5, 10])
    P2 = round(P1 * V1 / V2, 1)
    ctx = random.choice(contexts)
    return {
        "q_zh": ctx[0] + f"初始压强P₁={P1}kPa，体积V₁={V1}L。在等温条件下压缩到V₂={V2}L，求末态压强P₂。（单位：kPa）",
        "q_en": ctx[1] + f" initially P₁={P1}kPa, V₁={V1}L. Compressed isothermally to V₂={V2}L. Find final pressure P₂. (unit: kPa)",
        "answer": P2, "answer_str": f"{P2} kPa",
        "wrong_1": f"{round(P1*V2/V1, 1)} kPa",
        "wrong_2": f"{round(P2*2, 1)} kPa",
        "wrong_3": f"{round(P1+V1, 1)} kPa",
        "formula": f"P₁V₁ = P₂V₂ → P₂ = P₁V₁/V₂ = {P1}×{V1}/{V2} = {P2} kPa",
        "concept": "Boyle law P1V1=P2V2",
        "subject": "Physics", "topic": "Thermodynamics", "difficulty": "Medium"
    }

def calc_half_life():
    """N = N0 × (1/2)^(t/T)"""
    substances = [
        ("某放射性元素", "a radioactive element"),
        ("碳-14（C-14）", "Carbon-14 (C-14)"),
        ("碘-131（I-131）", "Iodine-131 (I-131)"),
        ("铀-238（U-238）的衍生物", "a uranium-238 derivative"),
    ]
    sub_zh, sub_en = random.choice(substances)
    T = random.choice([5, 8, 10, 20, 30])
    n_halves = random.choice([1, 2, 3, 4])
    t = T * n_halves
    N0 = random.choice([100, 200, 400, 800, 1000, 1600])
    N = N0 / (2**n_halves)
    return {
        "q_zh": f"{sub_zh}的半衰期T½={T}年，初始量N₀={N0}个。经过{t}年后，剩余量为多少？",
        "q_en": f"{sub_en} has half-life T½={T} years, initial amount N₀={N0}. After {t} years, how many remain?",
        "answer": N, "answer_str": str(N),
        "wrong_1": str(N*2), "wrong_2": str(N/2), "wrong_3": str(N0/n_halves),
        "formula": f"N = N₀×(½)^(t/T½) = {N0}×(½)^({t}/{T}) = {N0}×(½)^{n_halves} = {N}",
        "concept": "radioactive decay half-life",
        "subject": "Physics", "topic": "Modern Physics", "difficulty": "Medium"
    }

def calc_arithmetic_sequence():
    """Sn = n/2 × (a1 + an) or Sn = n*a1 + n(n-1)/2 * d"""
    mode = random.choice(["find_an", "find_Sn", "find_d"])
    if mode == "find_an":
        a1 = random.choice([1, 2, 3, 4, 5, 6, 8, 10])
        d = random.choice([1, 2, 3, 4, 5, 6])
        n = random.choice([5, 8, 10, 12, 15, 20])
        an = a1 + (n-1)*d
        return {
            "q_zh": f"等差数列首项a₁={a1}，公差d={d}，求第{n}项a_{n}的值。",
            "q_en": f"Arithmetic sequence with first term a₁={a1} and common difference d={d}. Find the {n}th term.",
            "answer": an, "answer_str": str(an),
            "wrong_1": str(a1+n*d), "wrong_2": str(a1+(n-2)*d), "wrong_3": str(an+d),
            "formula": f"a_n = a₁ + (n-1)d = {a1} + ({n}-1)×{d} = {an}",
            "concept": "arithmetic sequence nth term",
            "subject": "Mathematics", "topic": "Functions", "difficulty": "Easy"
        }
    elif mode == "find_Sn":
        a1 = random.choice([1, 2, 3, 4, 5])
        d = random.choice([1, 2, 3, 4])
        n = random.choice([5, 8, 10, 12, 15, 20])
        Sn = int(n/2 * (2*a1 + (n-1)*d))
        return {
            "q_zh": f"等差数列首项a₁={a1}，公差d={d}，求前{n}项之和S_{n}。",
            "q_en": f"Arithmetic sequence: a₁={a1}, d={d}. Find the sum of first {n} terms.",
            "answer": Sn, "answer_str": str(Sn),
            "wrong_1": str(Sn+d*n), "wrong_2": str(n*a1), "wrong_3": str(Sn*2),
            "formula": f"S_n = n/2×(2a₁+(n-1)d) = {n}/2×(2×{a1}+({n}-1)×{d}) = {Sn}",
            "concept": "arithmetic sequence sum",
            "subject": "Mathematics", "topic": "Functions", "difficulty": "Medium"
        }
    else:
        a1 = random.choice([1, 2, 3, 5])
        n = random.choice([5, 8, 10])
        an = a1 + random.choice([10, 15, 20, 25, 30, 35, 40])
        d = round((an - a1) / (n-1), 2) if (an-a1) % (n-1) == 0 else 2
        an = a1 + (n-1)*d
        return {
            "q_zh": f"等差数列首项a₁={a1}，第{n}项a_{n}={an}，求公差d。",
            "q_en": f"Arithmetic sequence: first term a₁={a1}, {n}th term a_{n}={an}. Find common difference d.",
            "answer": d, "answer_str": str(d),
            "wrong_1": str(round(d*2, 2)), "wrong_2": str(round(an/n, 2)), "wrong_3": str(d+1),
            "formula": f"d = (a_n - a₁)/(n-1) = ({an}-{a1})/({n}-1) = {d}",
            "concept": "arithmetic sequence common difference",
            "subject": "Mathematics", "topic": "Functions", "difficulty": "Easy"
        }

def calc_probability_classical():
    """P = favorable/total"""
    scenarios = [
        {
            "zh": "一个袋子里有{r}个红球和{b}个蓝球，随机取出一个球",
            "en": "A bag contains {r} red balls and {b} blue balls. One ball is drawn randomly",
            "favorable_zh": "红球", "favorable_en": "a red ball",
            "gen": lambda r, b: (r, r+b, f"{r}/{r+b}")
        },
        {
            "zh": "掷一个均匀的六面骰子一次",
            "en": "A fair six-sided die is rolled once",
            "favorable_zh": "点数为偶数", "favorable_en": "an even number",
            "gen": lambda r, b: (3, 6, "1/2")
        },
        {
            "zh": "从1到{n}的整数中随机选一个数",
            "en": "A number is randomly selected from integers 1 to {n}",
            "favorable_zh": "选到偶数", "favorable_en": "an even number",
            "gen": lambda r, b: (r//2, r, f"{r//2}/{r}")
        },
    ]
    r = random.choice([2, 3, 4, 5, 6])
    b = random.choice([2, 3, 4, 5, 6])
    n = random.choice([10, 12, 20])
    scenario = random.choice(scenarios)
    fav, total, ans = scenario["gen"](r if "袋子" in scenario["zh"] else n, b)
    P_num = fav
    P_den = total
    from math import gcd
    g = gcd(P_num, P_den)
    P_simplified = f"{P_num//g}/{P_den//g}"
    return {
        "q_zh": scenario["zh"].format(r=r, b=b, n=n) + f"，求取到{scenario['favorable_zh']}的概率。",
        "q_en": scenario["en"].format(r=r, b=b, n=n) + f". Find the probability of getting {scenario['favorable_en']}.",
        "answer": P_simplified, "answer_str": P_simplified,
        "wrong_1": f"{P_den-P_num}/{P_den}", "wrong_2": f"{P_num}/{P_num+1}", "wrong_3": f"1/{P_den}",
        "formula": f"P = {P_num}/{P_den} = {P_simplified}",
        "concept": "classical probability P=favorable/total",
        "subject": "Mathematics", "topic": "Probability and Statistics", "difficulty": "Easy"
    }

# Pool semua calculator numerik
NUMERIC_CALCULATORS = [
    calc_momentum, calc_momentum, calc_momentum,
    calc_kinetic_energy, calc_kinetic_energy,
    calc_newton_f_ma, calc_newton_f_ma, calc_newton_f_ma,
    calc_work, calc_work,
    calc_power, calc_power,
    calc_ohms_law, calc_ohms_law, calc_ohms_law,
    calc_electric_power, calc_electric_power,
    calc_boyles_law, calc_boyles_law,
    calc_half_life,
    calc_molar_mass, calc_molar_mass, calc_molar_mass,
    calc_molarity, calc_molarity,
    calc_ph, calc_ph,
    calc_arithmetic_sequence, calc_arithmetic_sequence,
    calc_probability_classical, calc_probability_classical,
]

# ============================================================
# CLAUDE SONNET — generate explanation untuk soal numerik
# ============================================================

def get_explanation_from_sonnet(calc_data: dict) -> dict:
    """Minta Sonnet tulis explanation natural untuk soal numerik."""
    prompt = f"""Write a natural, educational explanation for this CSCA exam question.

Subject: {calc_data['subject']}
Topic: {calc_data['topic']}
Question (Chinese): {calc_data['q_zh']}
Question (English): {calc_data['q_en']}
Correct Answer: {calc_data['answer_str']}
Formula used: {calc_data['formula']}
Wrong options: {calc_data['wrong_1']}, {calc_data['wrong_2']}, {calc_data['wrong_3']}

Write explanation in THREE languages:
1. explanation_zh: Chinese (汉字), step-by-step, explain why correct AND why each wrong option is wrong. Natural, like a teacher explaining.
2. explanation_py: Pinyin romanization of explanation_zh (with tone marks āáǎà etc)
3. explanation_en: English, same content, natural language, no contractions

Return ONLY JSON (no markdown):
{{"explanation_zh":"...","explanation_py":"...","explanation_en":"..."}}"""

    for attempt in range(3):
        try:
            resp = requests.post(
                "https://api.anthropic.com/v1/messages",
                headers=ANTHROPIC_HEADERS,
                json={
                    "model": "claude-sonnet-4-20250514",
                    "max_tokens": 1500,
                    "messages": [{"role": "user", "content": prompt}]
                },
                timeout=60
            )
            if resp.status_code == 429:
                time.sleep(30)
                continue
            if resp.status_code != 200:
                time.sleep(5)
                continue

            text = resp.json()["content"][0]["text"].strip()
            if "```" in text:
                text = text.split("```")[1].split("```")[0].strip()
                if text.startswith("json"):
                    text = text[4:].strip()
            s = text.find('{')
            e = text.rfind('}') + 1
            if e > s:
                return json.loads(text[s:e])
        except:
            time.sleep(5)

    # Fallback explanation
    return {
        "explanation_zh": f"使用公式：{calc_data['formula']}。正确答案是{calc_data['answer_str']}。",
        "explanation_py": f"shǐ yòng gōng shì: {calc_data['formula']}. zhèng què dá àn shì {calc_data['answer_str']}.",
        "explanation_en": f"Using formula: {calc_data['formula']}. The correct answer is {calc_data['answer_str']}."
    }


# ============================================================
# CLAUDE SONNET — generate soal KONSEPTUAL
# ============================================================

CONCEPTUAL_TOPICS = [
    ("Physics", "Mechanics", "Newton's Laws of Motion — conceptual analysis of forces, inertia, action-reaction in real scenarios like elevators, vehicles, sports", "Medium"),
    ("Physics", "Mechanics", "Conservation of momentum — conceptual questions about collisions, explosions, recoil in real-life contexts", "Medium"),
    ("Physics", "Mechanics", "Mechanical energy conservation — when is it conserved vs not, friction effects, real scenarios", "Hard"),
    ("Physics", "Electromagnetism", "Lenz's Law — determining direction of induced current in real scenarios", "Hard"),
    ("Physics", "Electromagnetism", "Electromagnetic induction concepts — applications of Faraday's law in generators, transformers", "Medium"),
    ("Physics", "Electromagnetism", "Electric field and potential — conceptual relationships between field lines, equipotential surfaces", "Hard"),
    ("Physics", "Thermodynamics", "Molecular kinetic theory — pressure, temperature, volume relationships at molecular level", "Medium"),
    ("Physics", "Thermodynamics", "First Law of Thermodynamics — energy conservation in heating, cooling, compression scenarios", "Hard"),
    ("Physics", "Optics", "Total internal reflection — applications in optical fibers, diamonds, underwater vision", "Medium"),
    ("Physics", "Optics", "Light interference and diffraction — conceptual questions about patterns, conditions", "Hard"),
    ("Physics", "Modern Physics", "Photoelectric effect — threshold frequency, work function concepts", "Medium"),
    ("Physics", "Modern Physics", "Radioactive decay — types of radiation, properties, biological effects", "Medium"),
    ("Chemistry", "Properties and Reactions", "Oxidation-reduction reactions — identifying oxidizing and reducing agents in real reactions", "Medium"),
    ("Chemistry", "Properties and Reactions", "Properties of common metals — Na, Ca, Al, Fe reactions with water, acid, oxygen", "Easy"),
    ("Chemistry", "Properties and Reactions", "Acid-base neutralization — ionic equations, indicators, titration concepts", "Medium"),
    ("Chemistry", "Properties and Reactions", "Organic chemistry — properties of alkanes, alkenes, alcohols, acids", "Medium"),
    ("Chemistry", "Chemical Theories and Laws", "Chemical equilibrium — Le Chatelier's principle applied to real industrial processes", "Hard"),
    ("Chemistry", "Chemical Theories and Laws", "Periodic table trends — atomic radius, electronegativity, ionization energy patterns", "Medium"),
    ("Chemistry", "Chemical Theories and Laws", "Chemical bonds — comparing ionic, covalent, metallic bonds in real substances", "Medium"),
    ("Chemistry", "Chemical Theories and Laws", "Reaction rate factors — temperature, concentration, catalyst effects with real examples", "Medium"),
    ("Chemistry", "Chemical Experiments and Applications", "Gas identification — testing for CO2, O2, H2, NH3 using reagents", "Easy"),
    ("Chemistry", "Chemical Experiments and Applications", "Separation methods — choosing correct method: filtration, distillation, extraction", "Easy"),
    ("Chemistry", "Chemical Experiments and Applications", "Industrial chemistry — Haber process for ammonia, Contact process for sulfuric acid", "Hard"),
    ("Mathematics", "Sets and Inequalities", "Set operations — intersection, union, complement with real number sets", "Easy"),
    ("Mathematics", "Sets and Inequalities", "Quadratic inequalities — solving and interpreting solution sets graphically", "Medium"),
    ("Mathematics", "Functions", "Function properties — monotonicity, odd/even symmetry analysis", "Medium"),
    ("Mathematics", "Functions", "Derivative applications — finding extrema, analyzing increasing/decreasing intervals", "Hard"),
    ("Mathematics", "Geometry and Algebra", "Conic sections — properties of ellipse, hyperbola, parabola focus and directrix", "Hard"),
    ("Mathematics", "Geometry and Algebra", "Vector operations — dot product, angle between vectors, projection", "Medium"),
    ("Mathematics", "Probability and Statistics", "Conditional probability — Bayes theorem applications in real scenarios", "Hard"),
    ("Mathematics", "Probability and Statistics", "Normal distribution — properties and applications in data analysis", "Medium"),
]

def generate_conceptual_question(subject: str, topic: str, subtopic: str, difficulty: str) -> list:
    """Generate soal konseptual gaya CSCA asli dengan Sonnet."""
    diff_guide = {
        "Easy": "basic concept identification, one-step reasoning",
        "Medium": "multi-concept analysis, 2-3 step reasoning",
        "Hard": "deep analysis, combining multiple concepts, non-obvious approach"
    }

    prompt = f"""You are an expert CSCA 2025 exam question writer. Generate 3 multiple choice questions in the style of real CSCA exam questions.

Subject: {subject}
Topic: {topic}
Concept: {subtopic}
Difficulty: {difficulty} — {diff_guide[difficulty]}

CSCA EXAM STYLE (follow this exactly):
- Use REAL-LIFE scenarios and contexts (vehicles, labs, nature, everyday objects)
- Questions should describe a situation then ask for analysis
- Wrong options should be common student misconceptions
- Mix conceptual reasoning with some calculation
- Language should be clear academic Chinese for zh, natural English for en

CRITICAL RULES:
1. Subject purity: purely {subject}, no cross-subject contamination
2. question_zh: real Chinese characters (汉字), min 15 chars, use real-world context
3. question_py: pinyin with tone marks (āáǎà), NOT Chinese characters
4. question_en: natural English translation
5. Options: conceptual answers must be trilingual (zh/py/en different)
6. Explanation: explain WHY correct and WHY each wrong option is wrong
7. Answer key must be consistent with explanation

Return ONLY JSON array (no markdown):
[{{"question_zh":"","question_py":"","question_en":"","opt_a_zh":"","opt_a_py":"","opt_a_en":"","opt_b_zh":"","opt_b_py":"","opt_b_en":"","opt_c_zh":"","opt_c_py":"","opt_c_en":"","opt_d_zh":"","opt_d_py":"","opt_d_en":"","answer":"A","difficulty":"{difficulty}","explanation_zh":"","explanation_py":"","explanation_en":""}}]"""

    for attempt in range(3):
        try:
            resp = requests.post(
                "https://api.anthropic.com/v1/messages",
                headers=ANTHROPIC_HEADERS,
                json={
                    "model": "claude-sonnet-4-20250514",
                    "max_tokens": 4000,
                    "messages": [{"role": "user", "content": prompt}]
                },
                timeout=120
            )
            if resp.status_code == 429:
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
# BUILD SOAL NUMERIK LENGKAP
# ============================================================

def build_numeric_question(calc_data: dict, explanation: dict) -> dict:
    """Gabungkan data kalkulasi + explanation jadi soal lengkap."""
    answer_val = calc_data['answer_str']
    wrong_1 = calc_data['wrong_1']
    wrong_2 = calc_data['wrong_2']
    wrong_3 = calc_data['wrong_3']

    # Shuffle options
    options = [answer_val, wrong_1, wrong_2, wrong_3]
    random.shuffle(options)
    answer_key = "ABCD"[options.index(answer_val)]

    return {
        "subject": calc_data['subject'],
        "topic": calc_data['topic'],
        "difficulty": calc_data['difficulty'],
        "question_zh": calc_data['q_zh'],
        "question_py": calc_data.get('q_py', calc_data['q_zh']),
        "question_en": calc_data['q_en'],
        "opt_a_zh": options[0], "opt_a_py": options[0], "opt_a_en": options[0],
        "opt_b_zh": options[1], "opt_b_py": options[1], "opt_b_en": options[1],
        "opt_c_zh": options[2], "opt_c_py": options[2], "opt_c_en": options[2],
        "opt_d_zh": options[3], "opt_d_py": options[3], "opt_d_en": options[3],
        "answer": answer_key,
        "explanation_zh": explanation.get('explanation_zh', ''),
        "explanation_py": explanation.get('explanation_py', ''),
        "explanation_en": explanation.get('explanation_en', ''),
        "is_active": True
    }


# ============================================================
# INSERT
# ============================================================

def insert_batch(rows: list) -> int:
    if not rows:
        return 0
    try:
        resp = requests.post(
            f"{SUPABASE_URL}/rest/v1/question_bank",
            headers=SUPABASE_HEADERS,
            json=rows,
            timeout=30
        )
        return len(rows) if resp.status_code in (200, 201) else 0
    except:
        return 0


# ============================================================
# CHECKPOINT
# ============================================================

def load_checkpoint() -> dict:
    if os.path.exists(CHECKPOINT_FILE):
        try:
            with open(CHECKPOINT_FILE, 'r', encoding='utf-8') as f:
                return json.load(f)
        except:
            pass
    return {"numeric_done": 0, "conceptual_done": 0, "total_inserted": 0}

def save_checkpoint(cp: dict):
    with open(CHECKPOINT_FILE, 'w', encoding='utf-8') as f:
        json.dump(cp, f, indent=2)


# ============================================================
# MAIN
# ============================================================

def main():
    print("=" * 65)
    print("CSCA Question Generator v3")
    print("Numerik: Python hitung jawaban → Sonnet tulis explanation")
    print("Konseptual: Sonnet generate soal gaya CSCA asli")
    print("=" * 65)

    cp = load_checkpoint()
    total_inserted = cp.get("total_inserted", 0)
    numeric_done = cp.get("numeric_done", 0)
    conceptual_done = cp.get("conceptual_done", 0)

    TARGET_NUMERIC = 900   # 900 soal numerik baru
    TARGET_CONCEPTUAL = 90  # 90 soal konseptual (30 topic × 3 soal)

    print(f"Target numerik  : {TARGET_NUMERIC}")
    print(f"Target konseptual: {TARGET_CONCEPTUAL}")
    print(f"Resume dari: numerik={numeric_done}, konseptual={conceptual_done}, inserted={total_inserted}")
    print("=" * 65)

    # ── FASE 1: SOAL NUMERIK ──
    print(f"\n📐 FASE 1 — Soal Numerik (Python hitung, Sonnet explain)")
    seen_questions = set()
    batch = []

    while numeric_done < TARGET_NUMERIC:
        # Generate soal numerik
        calc_fn = random.choice(NUMERIC_CALCULATORS)
        calc_data = calc_fn()

        # Cek duplikat
        q_key = calc_data['q_zh']
        if q_key in seen_questions:
            continue
        seen_questions.add(q_key)

        # Get explanation dari Sonnet
        print(f"  [{numeric_done+1}/{TARGET_NUMERIC}] {calc_data['concept'][:40]}...", end="", flush=True)
        explanation = get_explanation_from_sonnet(calc_data)

        # Build soal lengkap
        question = build_numeric_question(calc_data, explanation)
        batch.append(question)
        print(f" ✓")

        # Insert per batch 10
        if len(batch) >= 10:
            inserted = insert_batch(batch)
            total_inserted += inserted
            numeric_done += inserted
            batch = []
            cp["numeric_done"] = numeric_done
            cp["total_inserted"] = total_inserted
            save_checkpoint(cp)
            print(f"  → Batch inserted. Total: {total_inserted}")

        time.sleep(0.5)

    # Insert sisa
    if batch:
        inserted = insert_batch(batch)
        total_inserted += inserted
        numeric_done += inserted
        cp["numeric_done"] = numeric_done
        cp["total_inserted"] = total_inserted
        save_checkpoint(cp)

    print(f"\n✅ Fase 1 selesai: {numeric_done} soal numerik")

    # ── FASE 2: SOAL KONSEPTUAL ──
    print(f"\n💡 FASE 2 — Soal Konseptual (Sonnet gaya CSCA asli)")

    topic_idx = conceptual_done // 3
    for i, (subject, topic, subtopic, difficulty) in enumerate(CONCEPTUAL_TOPICS):
        if i < topic_idx:
            continue

        print(f"  [{i+1}/{len(CONCEPTUAL_TOPICS)}] {subject[:4]}|{subtopic[:40]}...", end="", flush=True)

        questions = generate_conceptual_question(subject, topic, subtopic, difficulty)

        if questions:
            inserted = insert_batch(questions)
            total_inserted += inserted
            conceptual_done += inserted
            cp["conceptual_done"] = conceptual_done
            cp["total_inserted"] = total_inserted
            save_checkpoint(cp)
            print(f" ✓ +{inserted}")
        else:
            print(f" ✗ failed")

        time.sleep(1)

    print(f"\n{'='*65}")
    print(f"✅ SELESAI!")
    print(f"  Total inserted: {total_inserted} soal baru")
    print(f"  Numerik: {numeric_done} soal (jawaban dijamin benar)")
    print(f"  Konseptual: {conceptual_done} soal (gaya CSCA asli)")
    print(f"  + 842 soal existing = {total_inserted + 842} soal total berkualitas")

    if os.path.exists(CHECKPOINT_FILE):
        os.remove(CHECKPOINT_FILE)

    print(f"\nCek distribusi:")
    print("SELECT subject, topic, difficulty, COUNT(*) FROM question_bank WHERE is_active=true AND id > 130003 GROUP BY subject, topic, difficulty ORDER BY subject, topic, difficulty;")


if __name__ == "__main__":
    main()
