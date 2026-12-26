import { $, calm, makeStage, makeSound, veil } from './stage.js'
import { makeFarm, KG } from './farm.js'
import D from './data.json'
import { RULES, middle, arrive, day, finish, three, tonight, roomFor, MORNING, EVENING } from './model.js'

const C = D.config, SEEDS = [28, 26, 75], NAME = { all: 'Everything tonight', label: '500 kg every night', wait: 'Everything at sunrise', cold: 'What the cold allows' }, num = x => Math.round(x).toLocaleString('en-IN'), pct = x => `${Math.round(x)}%`
const st = makeStage($('gl'), 'farm.jpg'), snd = makeSound($('sound')); let H = null, mode = 'intro', round = 0, g = null, rule = 'cold', size = 'usual', film = null, clock = 0, paintN = 0
const tall = () => innerWidth < innerHeight, sum = q => q.reduce((a, b) => a + b.kg, 0), when = h => { const m = h % 1 ? '30' : '00', H = Math.floor(h) % 24; return `${H % 12 || 12}:${m} ${H < 12 ? 'am' : 'pm'}` }
const VIEW = { intro: () => tall() ? [[-.2, 2.3, 13.6], [.5, 1.0, 0], 60] : [[-2.3, 1.75, 9.6], [-1.75, 2.05, 0], 55], play: () => tall() ? [[-.9, 2.7, 14.4], [-.7, -1.5, 0], 58] : innerWidth < 1.55 * innerHeight ? [[-1.3, 2.4, 10.7], [-1.75, 1.75, 0], 53] : [[-1.35, 2.35, 8.8], [-1.6, 1.85, 0], 53], cmp: () => tall() ? [[-.2, 2.7, 13.4], [0, -1.6, 0], 58] : [[-.3, 2.6, 9.9], [-.1, .55, 0], 52] }
const show = m => { for (const k of ['intro', 'play', 'cmp']) $(k).hidden = k !== m; $('fade').hidden = m !== 'intro' }, goto = (m, t = 1.6) => { mode = m; st.fly(...VIEW[m](), t, .1) }
const snap = s => ({ h: s.h, bank: s.bank, air: s.air, inside: s.inside.map(b => [b.kg, b.t]), waiting: s.waiting.map(b => [b.kg, b.t]) })
function paint(f, sun, h = f.h) {
  if (!H) return; H.time(h, sun); H.ice(f.bank / C.bank); H.stock(f.inside, f.waiting); const w = f.waiting.reduce((a, b) => a + b[0], 0), t = w ? f.waiting.reduce((a, b) => a + b[0] * b[1], 0) / w : 0
  st.pins(mode === 'intro' ? [] : [{ at: [1.3, 1.98, 1.1], html: `${f.air.toFixed(0)} °C<span>in the room</span>`, cls: `tag big ${f.air > 11 ? 'warm' : ''}` }, { at: [5.1, 3.25, 1.1], html: `${f.bank.toFixed(0)} kWh<span>of cold left</span>`, cls: `tag big ${f.bank < 1 ? 'warm' : 'ice'}` }, ...(w ? [{ at: [-2.9, 1.5, 2.4], html: `${num(w)} kg<span>outside, ${t.toFixed(0)} °C</span>`, cls: 'tag big' }] : [])])
}

// ---------- three evenings ----------
function begin() { const m = middle(C, SEEDS[round++ % SEEDS.length]); g = { ...m, seed: SEEDS[(round - 1) % SEEDS.length], n: 0, kg: 0, frames: null, picks: [] }; show('play'); goto('play', mode === 'intro' ? 1.8 : .8); snd.room(.03, 300); evening() }
function evening() {
  const e = g.es[4 + g.n]; arrive(C, g.s, e.kg); g.e = e; g.old = g.s.inside.map(b => [b.kg, b.t]); g.kg = 0; g.frames = null; $('head').textContent = `Evening ${g.n + 1} of 3`
  $('msg').innerHTML = `${num(e.kg)} kg of tomatoes came in from the field at 31&nbsp;°C. ${num(sum(g.s.inside))} kg from earlier days are already cold inside. The sun is back at 7 am.`
  $('pick').hidden = false; $('kg').max = e.kg; $('kg').step = C.crate; $('kg').value = 0; $('end').innerHTML = ''; const night = 13, need = C.wall * (C.air[0] - C.air[1] / 2 - C.target) * night + g.s.inside.reduce((a, b) => a + b.kg * (C.cp * (b.t - C.target) + C.breath * night), 0); g.need = need; $('hint').textContent = `Tonight the walls and the old crates use about ${Math.round(need)} kWh. Every 100 kg of new tomatoes needs about 2.6 kWh.`
  $('acts').innerHTML = '<button class="go" id="shutdoor">Close the door for the night</button>'; $('shutdoor').onclick = night_; nums(g.s); load()
}
const nums = f => $('nums').innerHTML = `<div class="${f.bank < 1 ? 'bad' : ''}"><b>${f.bank.toFixed(0)}<small> of ${C.bank} kWh</small></b><span>cold in the plates</span></div><div class="${f.air > 11 ? 'bad' : ''}"><b>${f.air.toFixed(0)} °C</b><span>in the room</span></div>`
function load() { const k = g.e.kg - g.kg; $('kg').value = g.kg; $('kgin').textContent = `${num(g.kg)} kg go in tonight`; $('kgout').textContent = k ? `${num(k)} kg wait outside under a wet cloth and go in at 7\u00a0am` : 'Nothing waits outside'; const f = snap(g.s); f.inside = g.kg ? [...g.old, [g.kg, C.field]] : g.old; f.waiting = k ? [[k, C.field]] : []; paint(f, .8, 18.75); st.shadows() }
const change = kg => { kg = Math.max(0, Math.min(g.e.kg, Math.round(kg / C.crate) * C.crate)); if (kg !== g.kg) { snd.tone([kg > g.kg ? 240 : 190], 'triangle', .1, .08, .12); g.kg = kg; load() } }
$('kg').oninput = () => change(+$('kg').value); $('less').onclick = () => change(g.kg - 100); $('plus').onclick = () => change(g.kg + 100)
function night_() { g.picks.push(g.kg); $('pick').hidden = true; $('acts').innerHTML = ''; const fr = []; day(C, g.s, g.e, g.kg, true, s => fr.push(snap(s))); g.frames = fr; clock = calm ? 47 : 0; paintN = -1; snd.tone([150, 110], 'sine', .12, .2, .5) }
const word = s => s > .85 ? 'clear' : s > .6 ? 'partly cloudy' : 'cloudy'
function run(dt) {
  clock = Math.min(47, clock + dt * (clock < 27 ? 6.2 : 7.4)); const i = Math.floor(clock), f = g.frames[i], h = (EVENING + .75 + clock * .5 * (47.25 / 47)) % 24; H?.time(h, g.e.sun); if (i !== paintN) { paintN = i; $('head').textContent = when(f.h); nums(f); const out = f.waiting.length; $('msg').textContent = f.h < MORNING || f.h >= EVENING ? f.bank < 1 ? 'The ice is gone. Nothing cools the room until the sun is back, and all crates get warmer.' : 'The plates cool the crates. The ice gets thinner.' : f.h < 9 ? 'Seven o’clock. The truck takes the oldest crates, and the rest of the harvest goes in.' : `A ${word(g.e.sun)} day. The panels freeze the plates again.`; paint(f, g.e.sun, h); if (i && g.frames[i - 1].bank >= 1 && f.bank < 1) snd.bad(); if (f.h === MORNING + .5) snd.good() }
  if (clock >= 47) dawn()
}
function dawn() {
  const fr = g.frames, nightF = fr.filter(f => f.h <= MORNING || f.h > EVENING), dry = nightF.find(f => f.bank < .05), top = Math.max(...fr.map(f => f.air)), low = Math.min(...nightF.map(f => f.bank)); g.frames = null; g.n++
  $('head').textContent = 'A day later'; $('msg').textContent = dry ? `The ice was gone at ${when(dry.h)}, and the room went up to ${top.toFixed(0)} °C. The old crates got warm too.` : low > 5 ? `The ice lasted until sunrise, with ${low.toFixed(0)} kWh left over. A few more crates could have gone in.` : `The ice lasted until sunrise, with only ${low.toFixed(0)} kWh to spare. That was a good guess.`
  $('acts').innerHTML = `<button class="go" id="next">${g.n < 3 ? 'Next evening' : 'Open the last truck'}</button>`; $('next').onclick = g.n < 3 ? evening : result; $('next').focus({ preventScroll: true })
}
function result() {
  const you = finish(C, g.s, g.es), rows = [['You', you, 1], ...RULES.map(r => [NAME[r], three(C, g.seed, r)])].sort((a, b) => a[1] - b[1]), best = Math.min(...rows.filter(r => !r[2]).map(r => r[1])); you <= best + .3 ? snd.good() : snd.tone([392, 330]); $('nums').innerHTML = ''
  $('head').textContent = `${pct(you)} went soft`; $('msg').textContent = you <= best + .3 ? 'No rule did better. You put in only as much as the ice could cool.' : Math.max(...g.picks.map((k, i) => k / g.es[4 + i].kg)) > .85 ? 'A full room looks safe, but too many warm crates at once melt the ice and warm up everything.' : 'Close. Tomatoes that wait outside get old quickly, so every free kilowatt-hour of cold should be used.'
  $('end').innerHTML = `<p class="small">Soft when the truck comes, same three evenings</p><table>${rows.map(r => `<tr class="${r[2] ? 'me' : ''}"><td>${r[0]}</td><td>${r[1].toFixed(1)}%</td></tr>`).join('')}</table>`; $('acts').innerHTML = '<button class="go" id="more">Compare four rules</button><button id="again">Three more evenings</button>'; $('more').onclick = compare; $('again').onclick = begin; $('more').focus({ preventScroll: true })
}
st.click = r => { if (mode !== 'play' || !g || $('pick').hidden || !H) return; const i = H.pick(r); if (i === null) return; const old = g.old.reduce((a, b) => a + Math.round(b[0] / KG), 0), inn = old + Math.round(g.kg / KG); if (i >= inn) change(g.kg + 100); else if (i >= old) change(g.kg - 100) }
st.hover = r => { if (H) $('gl').style.cursor = mode === 'play' && !$('pick').hidden && H.pick(r) !== null ? 'pointer' : '' }

// ---------- four rules ----------
const row = (r, q = size) => D.table[`${r}-${q}`]
function compare() { veil(() => { show('cmp'); goto('cmp', 0); snd.room(.03, 280); table() }) }
function table() {
  $('tabs').innerHTML = RULES.map(r => `<button data-r="${r}" aria-pressed="${r === rule}"><span>${NAME[r]}</span><b>${pct(row(r).soft)}</b><span>went soft</span></button>`).join(''); $('tabs').querySelectorAll('button').forEach(b => b.onclick = () => { rule = b.dataset.r; table(); $('tabs').querySelector(`[data-r=${rule}]`).focus() })
  const x = row(rule); $('say').textContent = { all: `The room looks safest, so all crates go in. The plates are empty ${x.dry < 3 ? 'for only' : 'for'} ${x.dry.toFixed(0)} hours a day${x.dry < 3 ? ', so this works when the harvest is small.' : ', and the old crates warm up with the new ones.'}`, label: 'One fixed number is easy to remember and works well. It wastes some cold on quiet days and asks too much after a cloudy one.', wait: 'The night air cools the crates for free and the ice always lasts. But a night outside costs tomatoes about two days of life.', cold: 'Read how much ice is left, take off what the walls and old crates need, and fill the rest with new crates. The others go in at 7 am.' }[rule]
  $('knob').innerHTML = `<span>Harvest</span>${Object.keys(D.size).map(t => `<button data-t="${t}" aria-pressed="${t === size}">${num(D.size[t])} kg</button>`).join('')}<button id="back">Play again</button>`; $('knob').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { size = b.dataset.t; table(); $('knob').querySelector(`[data-t="${size}"]`).focus() }); $('back').onclick = begin
  const c = { ...C, harvest: [D.size[size], C.harvest[1]] }, fr = [], es = middle(c, 28).es; three(c, 28, rule, s => fr.push(snap(s))); film = { fr, es }; clock = calm ? 16 : 0; paintN = -1; roll()
}
function roll() { const n = film.fr.length, i = Math.min(n - 1, Math.floor(clock)), sun = film.es[4 + Math.floor(i / 48)].sun, h = (EVENING + clock * .5) % 24; H?.time(h, sun); if (i !== paintN) { paintN = i; paint(film.fr[i], sun, h); $('time').textContent = when(Math.floor(h * 2) / 2) } }
let k = 0; st.frame = (n, dt) => { if ($('info').open) return; const move = mode === 'play' && g?.frames || mode === 'cmp' && film && !calm; if (mode === 'play' && g?.frames) run(dt); if (mode === 'cmp' && film && !calm) { clock = (clock + dt * 6.5) % film.fr.length; roll() } H?.frame(n, dt); if (move && ++k % 5 === 0) st.shadows() }
st.resized = () => { if (!H || !st.home) return; st.fly(...VIEW[mode](), 0, .1) }
$('start').onclick = begin; $('skip').onclick = compare; $('about').onclick = () => $('info').showModal(); $('shut').onclick = () => $('info').close(); st.free = .5
document.fonts.load('700 40px Head').finally(() => { if (st.gl) { H = makeFarm(); const m = middle(C, 28); H.time(18.9, .85); H.ice(1); H.stock(m.s.inside.map(b => [b.kg, b.t]), [[1500, 31]]); st.scene(H.scene, { exposure: .95, bloom: .35, threshold: 1.05, vignette: .7 }) } st.start(); st.fly(...VIEW.intro(), 0, .25); if (H) { st.bake(H.scene, H.room, [0, 4, 6], .5); H.time(18.9, .85); st.shadows() } })
window.__go = { change, get g() { return g }, skip: x => { clock = x; paintN = -1; mode === 'cmp' ? roll() : run(0) }, table: r => { rule = r; table() } }
