"""One solar cold room. The sun freezes the plates by day, and the plates cool the crates at night."""

from __future__ import annotations

import math

RULES = ["all", "label", "wait", "cold"]
DT = 0.5
EVENING, MORNING = 18.0, 7.0


class Luck:
    """The same small random generator as in web/model.js."""

    def __init__(self, seed: int):
        self.s = (seed * 2654435761) & 0xFFFFFFFF

    def u(self) -> float:
        self.s = (self.s + 0x6D2B79F5) & 0xFFFFFFFF
        t = self.s
        t = ((t ^ (t >> 15)) * (t | 1)) & 0xFFFFFFFF
        t = (t ^ (t + ((t ^ (t >> 7)) * (t | 61) & 0xFFFFFFFF))) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296

    def n(self) -> float:
        a, b = self.u(), self.u()
        return math.sqrt(-2 * math.log(1 - a)) * math.cos(2 * math.pi * b)


def season(c: dict, seed: int) -> list[dict]:
    """Harvest of each evening and the sun of the day after it. Grey days often come together."""
    r, out, u = Luck(seed), [], 0.7
    lo, hi = c["clear"]
    for _ in range(c["days"]):
        kg = c["harvest"][0] * math.exp(c["harvest"][1] * r.n())
        kg = c["crate"] * max(10, min(90, round(kg / c["crate"])))
        u = 0.4 * u + 0.6 * r.u() ** 0.6
        out.append({"kg": kg, "sun": lo + (hi - lo) * u})
    return out


def outside(c: dict, h: float) -> float:
    return c["air"][0] + c["air"][1] * math.cos(2 * math.pi * (h - 15) / 24)


def sunlight(h: float) -> float:
    return max(0.0, math.sin(math.pi * (h - 6.5) / 11)) if 6.5 < h < 17.5 else 0.0


def start(c: dict) -> dict:
    return {"h": EVENING, "d": 0, "bank": c["bank"], "air": float(c["target"]), "inside": [], "waiting": [], "sold": 0.0, "good": 0.0, "dry": 0.0}


def ageing(c: dict, t: float) -> float:
    return c["q10"] ** ((t - c["target"]) / 10)


def step(c: dict, s: dict, sun: float) -> None:
    """Half an hour. All crates of one harvest that went in together share one temperature."""
    out = outside(c, s["h"])
    k = c["cp"] / c["slow"]
    heat = c["wall"] * out
    ua = c["wall"]
    for b in s["inside"]:
        heat += b["kg"] * (k * b["t"] + c["breath"] * ageing(c, b["t"]))
        ua += b["kg"] * k
    made = c["panel"] * sunlight(s["h"]) * sun
    air = heat / (ua + c["plate"])
    if air < c["target"]:
        air = float(c["target"])
    cold = heat - ua * air
    if cold > s["bank"] / DT + made:
        cold = s["bank"] / DT + made
        air = (heat - cold) / ua
        s["dry"] += DT
    s["bank"] = max(0.0, min(c["bank"], s["bank"] + (made - cold) * DT))
    s["air"] = air
    for b in s["inside"]:
        b["age"] += ageing(c, b["t"]) * DT / 24
        b["t"] += (air - b["t"]) * (1 - math.exp(-DT / c["slow"]))
    for b in s["waiting"]:
        b["age"] += ageing(c, b["t"]) * DT / 24
        b["t"] += (out - c["wet"] - b["t"]) * (1 - math.exp(-DT / c["slow_out"]))
    s["h"] += DT
    if s["h"] >= 24:
        s["h"] -= 24


def firm(c: dict, age: float) -> float:
    """Share of tomatoes that are still firm."""
    return 1 / (1 + math.exp((age - c["half"]) / c["steep"]))


def move(s: dict, kg: float) -> None:
    """Carry crates from the yard into the room, the oldest first."""
    while kg > 0 and s["waiting"]:
        b = s["waiting"][0]
        x = min(kg, b["kg"])
        s["inside"].append({**b, "kg": x})
        b["kg"] -= x
        kg -= x
        if b["kg"] <= 0:
            s["waiting"].pop(0)


def room_for(c: dict, s: dict) -> float:
    """Kilograms that the plates can still cool tonight, after the leaks and the crates already inside."""
    night = MORNING + 24 - EVENING
    leak = c["wall"] * (c["air"][0] - c["air"][1] / 2 - c["target"]) * night
    owed = sum(b["kg"] * (c["cp"] * (b["t"] - c["target"]) + c["breath"] * night) for b in s["inside"])
    each = c["cp"] * (c["field"] - c["target"]) + c["breath"] * night
    return max(0.0, (s["bank"] - leak - owed) / each)


def tonight(c: dict, s: dict, rule: str) -> float:
    have = sum(b["kg"] for b in s["waiting"])
    want = {"all": have, "label": c["label"], "wait": 0.0}.get(rule)
    if want is None:
        want = c["crate"] * math.floor(room_for(c, s) / c["crate"])
    return min(have, want)


def day(c: dict, s: dict, e: dict, kg: float, morning: bool, each=None) -> None:
    """From one evening to the next. kg goes in now, and the rest at seven in the morning if morning is set."""
    move(s, kg)
    for _ in range(48):
        if s["h"] == MORNING:
            for b in [b for b in s["inside"] + s["waiting"] if s["d"] + 1 - b["d"] >= c["stay"]]:
                s["sold"] += b["kg"]
                s["good"] += b["kg"] * firm(c, b["age"])
            for q in ("inside", "waiting"):
                s[q] = [b for b in s[q] if s["d"] + 1 - b["d"] < c["stay"]]
            if morning:
                move(s, 1e9)
        step(c, s, e["sun"])
        if each:
            each(s)
    s["d"] += 1


def arrive(c: dict, s: dict, kg: float) -> None:
    s["waiting"].append({"kg": kg, "t": float(c["field"]), "age": 0.0, "d": s["d"]})


def run(c: dict, seed: int, rule: str) -> dict:
    s = start(c)
    warm = []
    for e in season(c, seed):
        arrive(c, s, e["kg"])
        day(c, s, e, tonight(c, s, rule), rule != "all", lambda q: warm.append(q["air"]))
    return {"soft": 100 * (1 - s["good"] / s["sold"]), "dry": s["dry"] / c["days"], "air": sum(warm) / len(warm), "warm": 100 * sum(w > c["target"] + 4 for w in warm) / len(warm)}


def average(c: dict, rule: str, seeds) -> dict:
    rows = [run(c, i, rule) for i in seeds]
    return {k: sum(r[k] for r in rows) / len(rows) for k in rows[0]}


def three(c: dict, seed: int, choose, each=None) -> float:
    """Three evenings in the middle of a season. choose is a rule or a list of kilograms. Returns the share that went soft."""
    s, es = start(c), season(c, seed)
    for e in es[:4]:
        arrive(c, s, e["kg"])
        day(c, s, e, tonight(c, s, "cold"), True)
    s["sold"] = s["good"] = 0.0
    for i, e in enumerate(es[4:7]):
        arrive(c, s, e["kg"])
        own = isinstance(choose, list)
        kg = min(choose[i], e["kg"]) if own else tonight(c, s, choose)
        day(c, s, e, kg, own or choose != "all", each)
    for e in es[7:12]:
        day(c, s, e, 0.0, True)
    return 100 * (1 - s["good"] / s["sold"])
