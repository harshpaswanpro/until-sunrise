import json
import subprocess
from pathlib import Path

import pytest
import yaml

from night.model import RULES, average, arrive, day, room_for, run, season, start, three, tonight

ROOT = Path(__file__).resolve().parents[1]
C = yaml.safe_load((ROOT / "config.yml").read_text())
SOFT = {r: average(C, r, range(1, 61))["soft"] for r in RULES}


def test_all_at_once_is_worse_than_leaving_all_outside():
    assert SOFT["all"] > SOFT["wait"] > SOFT["cold"]


def test_reading_the_cold_halves_the_loss():
    assert SOFT["cold"] < 0.6 * SOFT["all"]
    assert SOFT["cold"] < SOFT["label"]


def test_a_small_harvest_can_go_in_at_once():
    c = {**C, "harvest": [500, 0.2]}
    assert average(c, "all", range(1, 31))["soft"] < average(c, "wait", range(1, 31))["soft"]


def test_a_warm_load_warms_the_old_crates():
    peak = {}
    for kg in (400, 1800):
        s, top = start(C), []
        s["inside"] = [{"kg": 1500, "t": 8.0, "age": 1.0, "d": 0}]
        arrive(C, s, kg)
        day(C, s, {"sun": 0.4}, kg, True, lambda q: top.append(q["inside"][0]["t"]))
        peak[kg] = max(top)
    assert peak[400] < 9 and peak[1800] > 12


def test_no_tomato_is_lost_on_the_way():
    s = start(C)
    es = season(C, 3)
    for e in es:
        arrive(C, s, e["kg"])
        day(C, s, e, tonight(C, s, "cold"), True)
        assert 0 <= s["bank"] <= C["bank"]
    left = sum(b["kg"] for b in s["inside"] + s["waiting"])
    assert s["sold"] + left == pytest.approx(sum(e["kg"] for e in es))


def test_an_empty_bank_takes_no_crates():
    assert room_for(C, {**start(C), "bank": 1.0}) == 0


def test_web_page_gives_the_same_nights():
    js = """import{three,season,RULES}from'./web/model.js';const c=JSON.parse(process.argv[1]);
    console.log(JSON.stringify([2,5,9,40].map(s=>[...RULES,[100,700,300]].map(r=>three(c,s,r)).concat(season(c,s).map(e=>e.kg)))))"""
    got = json.loads(subprocess.run(["node", "--input-type=module", "-e", js, json.dumps(C)],
                                    cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    for s, row in zip((2, 5, 9, 40), got):
        want = [three(C, s, r) for r in [*RULES, [100, 700, 300]]] + [e["kg"] for e in season(C, s)]
        assert row == pytest.approx(want, rel=1e-9)
    assert run(C, 1, "all")["soft"] > 0
