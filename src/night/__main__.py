"""python -m night : writes reports/, assets/soft.png and web/data.json"""

import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import yaml

from .model import RULES, average

ROOT = Path(__file__).resolve().parents[2]
NAMES = {"all": "Everything tonight", "label": "500 kg every night", "wait": "Everything at sunrise", "cold": "As much as the cold left allows"}
SIZE = {"small": 600, "usual": 1100, "big": 1400}


def main() -> None:
    c = yaml.safe_load((ROOT / "config.yml").read_text())
    table = {}
    for q, kg in SIZE.items():
        for r in RULES:
            table[f"{r}-{q}"] = x = average({**c, "harvest": [kg, c["harvest"][1]]}, r, range(1, c["runs"] + 1))
            print(f"{q:6}{NAMES[r]:32}", {k: round(v, 1) for k, v in x.items()})
    print("cooled plates twice as large:", {r: round(average({**c, "bank": 2 * c["bank"]}, r, range(1, 101))["soft"], 1) for r in RULES})
    (ROOT / "reports/results.json").write_text(json.dumps(table, indent=1))
    (ROOT / "web/data.json").write_text(json.dumps({"config": c, "table": table, "size": SIZE}))
    xs = list(range(400, 1501, 100))
    fig, ax = plt.subplots(figsize=(8.8, 4.4))
    for r, col in zip(RULES, ["#c8372d", "#b98a2e", "#7a7f86", "#1f6f8b"]):
        ys = [average({**c, "harvest": [kg, c["harvest"][1]]}, r, range(1, 61))["soft"] for kg in xs]
        ax.plot(xs, ys, color=col, lw=2.4)
        ax.annotate(NAMES[r], (xs[-1], min(ys[-1], 38.5)), xytext=(6, {"label": -7, "cold": -9, "wait": 8, "all": 0}.get(r, 0)), textcoords="offset points", color=col, va="center")
    ax.set_xlim(400, 1960)
    ax.set_xticks(range(400, 1501, 200))
    ax.set_ylim(0, 40)
    ax.set_xlabel("Kilograms picked each evening")
    ax.set_ylabel("Soft when the truck comes, %")
    ax.set_title("One night's cold is only enough for part of a big harvest", loc="left")
    ax.spines[["top", "right"]].set_visible(False)
    fig.tight_layout()
    fig.savefig(ROOT / "assets/soft.png", dpi=130)


if __name__ == "__main__":
    main()
