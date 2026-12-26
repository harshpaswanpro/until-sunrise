// The same model as in src/night/model.py. A test checks that both give equal results.
export const RULES = ['all', 'label', 'wait', 'cold'], DT = .5, EVENING = 18, MORNING = 7
class Luck {
  constructor(seed) { this.s = Math.imul(seed, 2654435761) >>> 0 }
  u() { this.s = (this.s + 0x6D2B79F5) >>> 0; let t = this.s; t = Math.imul(t ^ t >>> 15, t | 1) >>> 0; t = (t ^ t + (Math.imul(t ^ t >>> 7, t | 61) >>> 0)) >>> 0; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  n() { const a = this.u(), b = this.u(); return Math.sqrt(-2 * Math.log(1 - a)) * Math.cos(2 * Math.PI * b) }
}
const even = x => { const f = Math.floor(x), d = x - f; return d > .5 || d === .5 && f % 2 ? f + 1 : f }
export function season(c, seed) { const r = new Luck(seed), out = [], [lo, hi] = c.clear; let u = .7; for (let i = 0; i < c.days; i++) { let kg = c.harvest[0] * Math.exp(c.harvest[1] * r.n()); kg = c.crate * Math.max(10, Math.min(90, even(kg / c.crate))); u = .4 * u + .6 * r.u() ** .6; out.push({ kg, sun: lo + (hi - lo) * u }) } return out }
export const outside = (c, h) => c.air[0] + c.air[1] * Math.cos(2 * Math.PI * (h - 15) / 24), sunlight = h => h > 6.5 && h < 17.5 ? Math.max(0, Math.sin(Math.PI * (h - 6.5) / 11)) : 0
export const start = c => ({ h: EVENING, d: 0, bank: c.bank, air: c.target, inside: [], waiting: [], sold: 0, good: 0, dry: 0 })
const ageing = (c, t) => c.q10 ** ((t - c.target) / 10)
function step(c, s, sun) {
  const out = outside(c, s.h), k = c.cp / c.slow; let heat = c.wall * out, ua = c.wall; for (const b of s.inside) { heat += b.kg * (k * b.t + c.breath * ageing(c, b.t)); ua += b.kg * k }
  const made = c.panel * sunlight(s.h) * sun; let air = Math.max(c.target, heat / (ua + c.plate)), cold = heat - ua * air; if (cold > s.bank / DT + made) { cold = s.bank / DT + made; air = (heat - cold) / ua; s.dry += DT }
  s.bank = Math.max(0, Math.min(c.bank, s.bank + (made - cold) * DT)); s.air = air
  for (const b of s.inside) { b.age += ageing(c, b.t) * DT / 24; b.t += (air - b.t) * (1 - Math.exp(-DT / c.slow)) } for (const b of s.waiting) { b.age += ageing(c, b.t) * DT / 24; b.t += (out - c.wet - b.t) * (1 - Math.exp(-DT / c.slow_out)) }
  s.h += DT; if (s.h >= 24) s.h -= 24
}
export const firm = (c, age) => 1 / (1 + Math.exp((age - c.half) / c.steep))
export function move(s, kg) { while (kg > 0 && s.waiting.length) { const b = s.waiting[0], x = Math.min(kg, b.kg); s.inside.push({ ...b, kg: x }); b.kg -= x; kg -= x; if (b.kg <= 0) s.waiting.shift() } }
export function roomFor(c, s) { const night = MORNING + 24 - EVENING, leak = c.wall * (c.air[0] - c.air[1] / 2 - c.target) * night, owed = s.inside.reduce((a, b) => a + b.kg * (c.cp * (b.t - c.target) + c.breath * night), 0); return Math.max(0, (s.bank - leak - owed) / (c.cp * (c.field - c.target) + c.breath * night)) }
export function tonight(c, s, rule) { const have = s.waiting.reduce((a, b) => a + b.kg, 0); return Math.min(have, { all: have, label: c.label, wait: 0 }[rule] ?? c.crate * Math.floor(roomFor(c, s) / c.crate)) }
export function day(c, s, e, kg, morning, each) {
  move(s, kg); for (let i = 0; i < 48; i++) {
    if (s.h === MORNING) { for (const q of ['inside', 'waiting']) { for (const b of s[q]) if (s.d + 1 - b.d >= c.stay) { s.sold += b.kg; s.good += b.kg * firm(c, b.age) } s[q] = s[q].filter(b => s.d + 1 - b.d < c.stay) } if (morning) move(s, 1e9) }
    step(c, s, e.sun); each?.(s)
  } s.d++
}
export const arrive = (c, s, kg) => s.waiting.push({ kg, t: c.field, age: 0, d: s.d })
// three evenings in the middle of a season; the page plays them one by one
export function middle(c, seed) { const s = start(c), es = season(c, seed); for (const e of es.slice(0, 4)) { arrive(c, s, e.kg); day(c, s, e, tonight(c, s, 'cold'), true) } s.sold = s.good = 0; return { s, es } }
export function finish(c, s, es) { for (const e of es.slice(7, 12)) day(c, s, e, 0, true); return 100 * (1 - s.good / s.sold) }
export function three(c, seed, choose, each) { const { s, es } = middle(c, seed), own = Array.isArray(choose); es.slice(4, 7).forEach((e, i) => { arrive(c, s, e.kg); day(c, s, e, own ? Math.min(choose[i], e.kg) : tonight(c, s, choose), own || choose !== 'all', each) }); return finish(c, s, es) }
