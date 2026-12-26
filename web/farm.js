// A tomato farm below flat-topped hills. The cold room is drawn with its front wall taken away.
import * as T from 'three'
import { builder, canvas, tex, speck, blotch, S, P, r0, steel } from './stage.js'
import { merge } from './merge.js'

export const KG = 50, COL = 9, ROW = 5, DEEP = 3 // one drawn crate stands for 50 kg
const M4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), one = new T.Vector3(1, 1, 1), c1 = new T.Color(), c2 = new T.Color()
const mix = (a, b, k) => a + (b - a) * k, soft = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
// colours of the sky by hour: top, middle, horizon
const SKY = [[0, '#070d2a', '#13214f', '#27376f'], [4.6, '#0a1236', '#2a2f66', '#5b456f'], [6.3, '#2f4a86', '#c08593', '#ffb07a'], [8, '#4384c4', '#93c0e2', '#efe6d6'], [13, '#3a7fc6', '#8bbfe6', '#dfeaea'], [16.5, '#4a7fbd', '#b7bfc9', '#ffdba6'], [18, '#34437f', '#d17c74', '#ffae58'], [19.3, '#141d50', '#4d3b74', '#c0605f'], [21, '#0a1236', '#18265a', '#34396f'], [24, '#070d2a', '#13214f', '#27376f']].map(r => [r[0], ...r.slice(1).map(x => new T.Color(x))])

const leafC = red => canvas(256, 256, g => {
  for (let i = 0; i < 95; i++) { const x = 28 + 200 * r0(i * 3 + 1), y = 24 + 205 * r0(i * 5 + 2); if (Math.hypot(x - 128, y - 128) > 112) continue; const k = r0(i * 7), n = 5; g.save(); g.translate(x, y); g.rotate(6.28 * k); g.fillStyle = ['#2f5b2a', '#3f7434', '#55893c', '#26491f', '#6b9a45'][i % 5]; for (let j = 0; j < n; j++) { g.save(); g.rotate((j - 2) * .5); g.beginPath(); g.ellipse(0, -15, 5.5, 15, 0, 0, 7); g.fill(); g.restore() } g.restore() }
  if (red) for (let i = 0; i < 12; i++) { const x = 60 + 136 * r0(i * 11 + 4), y = 70 + 140 * r0(i * 13 + 5), r = 8 + 4 * r0(i), G = g.createRadialGradient(x - 3, y - 3, 1, x, y, r); G.addColorStop(0, '#ff9a7a'); G.addColorStop(.4, '#e5361f'); G.addColorStop(1, '#8f1710'); g.fillStyle = G; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
})
const soilC = () => canvas(1024, 1024, (g, w, h) => { g.fillStyle = '#80604a'; g.fillRect(0, 0, w, h); blotch(g, w, h, 46, '60,40,28', .2, 170); blotch(g, w, h, 40, '190,130,90', .16, 150); speck(g, w, h, 34000, ['#a86f4d', '#5a3021', '#c39470', '#3f2016'], .6, 3) })

export function makeFarm() {
  const scene = new T.Scene(), room = new T.Group(); scene.add(room); const B = builder(room), { add, box, cyl, bar, pipe, sheet, shade } = B
  scene.fog = new T.Fog('#27376f', 26, 120)

  // sky, stars, moon
  const sky = new T.Mesh(new T.SphereGeometry(190, 40, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, c: { value: new T.Color() }, s: { value: new T.Vector3(0, 1, 0) }, night: { value: 1 }, cloud: { value: 0 }, t: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 a,b,c,s;uniform float night,cloud,t;varying vec3 d;
      float h(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float A=h(vec3(i,1.)),B=h(vec3(i+vec2(1,0),1.)),C=h(vec3(i+vec2(0,1),1.)),D=h(vec3(i+1.,1.));return mix(mix(A,B,f.x),mix(C,D,f.x),f.y);}
      void main(){vec3 k=normalize(d);float y=max(k.y,0.);vec3 o=mix(c,b,smoothstep(0.,.2,y));o=mix(o,a,smoothstep(.12,.62,y));
      float g=max(dot(k,s),0.);o+=vec3(1.,.72,.42)*(pow(g,12.)*.35+pow(g,700.)*3.)*(1.-night)*(1.-cloud*.8);
      vec3 z=floor(k*150.);float w=h(z);vec3 f=fract(k*150.)-.5;o+=vec3(.9,.95,1.)*step(.9955,w)*smoothstep(.32,.0,length(f))*night*smoothstep(.05,.3,y)*(1.-cloud*.7)*(1.1+w*0.);
      vec2 u=k.xz/(k.y+.12)*1.3+vec2(t,t*.3);float m=n(u)*.5+n(u*2.1)*.28+n(u*4.3)*.15+n(u*9.)*.07;m=smoothstep(.62-cloud*.42,.95-cloud*.4,m)*smoothstep(.02,.2,k.y);
      vec3 cc=mix(mix(vec3(.93),b,.45),b*.75,night);o=mix(o,cc*(1.-cloud*.22),m*.85);gl_FragColor=vec4(o,1.);}` })); scene.add(sky)
  const moonM = new T.MeshBasicMaterial({ map: tex(canvas(256, 256, g => { g.fillStyle = '#f3efdf'; g.fillRect(0, 0, 256, 256); blotch(g, 256, 256, 26, '150,150,150', .3, 40) })), transparent: true, fog: false }), moon = new T.Mesh(new T.SphereGeometry(4.2, 32, 20), moonM); scene.add(moon)

  // hills like those around Junnar and Nashik: flat tops, steep sides
  const hills = [[-120, 26, 3, .30], [-86, 17, 8, .52], [-58, 8.5, 17, .74]].map(([z, h, s, k], n) => { const sh = new T.Shape(), W = 190; sh.moveTo(-W, -3); let x = -W; let y = 2; sh.lineTo(x, y); while (x < W) { const top = h * (.35 + .75 * r0(s + x * .13)); x += 5 + 8 * r0(s + x); sh.lineTo(x, y + (top - y) * .4); x += 2.5; sh.lineTo(x, top); const run = 8 + 24 * r0(s * 2 + x); for (let i = 1; i <= 4; i++) sh.lineTo(x + run * i / 4, top + .5 * r0(x + i)); x += run; y = 1 + h * .22 * r0(s * 3 + x); sh.lineTo(x + 2.5, top * .62); x += 9; sh.lineTo(x, y) } sh.lineTo(W, -3); const m = new T.MeshBasicMaterial({ fog: false }), o = new T.Mesh(new T.ShapeGeometry(sh), m); o.position.z = z; scene.add(o); return { m, k } })

  // ground, field and yard
  const soil = tex(soilC(), 26, 26); soil.wrapS = soil.wrapT = T.MirroredRepeatWrapping; const ground = add(new T.PlaneGeometry(260, 260), S('#d8c2ae', { map: soil, bumpMap: soil, bumpScale: 1.4, roughness: 1 }), 0, 0, 0); ground.rotation.x = -Math.PI / 2; ground.castShadow = false
  const slab = canvas(512, 512, (g, w, h) => { g.fillStyle = '#a79b8c'; g.fillRect(0, 0, w, h); blotch(g, w, h, 26, '60,50,40', .16, 90); speck(g, w, h, 9000, ['#7b7064', '#d2c6b4', '#5a5148'], .5, 2) }); box(8.2, .14, 4.6, S('#fff', { map: tex(slab, 2, 1), roughness: .95 }), 1.3, .05, .35)
  const plant = [], card = new T.PlaneGeometry(1, 1.25), leaf = red => new T.MeshStandardMaterial({ map: tex(leafC(red)), alphaTest: .45, side: T.DoubleSide, roughness: .85 }), stakes = []
  for (let r = 0; r < 17; r++) for (let i = 0; i < 64; i++) { const z = -5.6 - r * 1.75, x = -32 + i * 1.02 + .3 * r0(i + r * 70); if (Math.abs(x - 11) < .8) continue; plant.push([x, z, r * 64 + i]); if (i % 3 === 0) stakes.push([x, z]) }
  for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) { const x = 8.4 + r * 1.5, z = 3.4 - i * .95; plant.push([x, z, 5000 + r * 20 + i]); if (i % 3 === 0) stakes.push([x, z]) }
  for (let r = 0; r < 5; r++) for (let i = 0; i < 10; i++) { const x = -7.2 - r * 1.5, z = 2.6 - i * .95; plant.push([x, z, 6000 + r * 20 + i]); if (i % 3 === 0) stakes.push([x, z]) }
  const field = B.inst(card, leaf(true), plant.length * 2); plant.forEach(([x, z, n], i) => { for (let k = 0; k < 2; k++) { const s = .92 + .4 * r0(n + k * .3); M4.compose(v.set(x, .55 * s, z), q.setFromEuler(e.set(0, k * 1.57 + r0(n) * 1.2 - .5, .1 * r0(n * 3))), new T.Vector3(s, s, s)); field.setMatrixAt(i * 2 + k, M4); field.setColorAt(i * 2 + k, c1.setScalar(.72 + .4 * r0(n * 5 + k))) } }); field.castShadow = false
  const st = B.inst(new T.CylinderGeometry(.018, .022, 1.7, 6), S('#9a7a52'), stakes.length); stakes.forEach(([x, z], i) => { M4.makeTranslation(x, .8, z); st.setMatrixAt(i, M4) })

  // a neem tree with a string of bulbs to the cold room
  const bark = S('#5b4334', { roughness: .95 }), tree = [-4.7, -3.1]; pipe([[tree[0], -.1, tree[1]], [tree[0] + .1, 1.4, tree[1]], [tree[0] - .1, 2.7, tree[1] + .1], [tree[0] + .3, 4, tree[1]]], .2, bark); for (const [a, b, d] of [[-1.5, 4.6, .4], [1.5, 4.7, -.3], [.3, 5.3, .9], [-.6, 5.1, -1]]) pipe([[tree[0] - .05, 2.5, tree[1]], [tree[0] + a * .5, 3.5, tree[1] + d * .5], [tree[0] + a, b, tree[1] + d]], .085, bark)
  const crown = B.inst(new T.PlaneGeometry(1.35, 1.35), leaf(false), 330); for (let i = 0; i < 330; i++) { const a = 6.283 * r0(i * 3), b = Math.acos(2 * r0(i * 5) - 1), r = .55 + .45 * Math.sqrt(r0(i * 7)); M4.compose(v.set(tree[0] + 2.5 * r * Math.sin(b) * Math.cos(a), 4.9 + 1.35 * r * Math.cos(b), tree[1] + 1.9 * r * Math.sin(b) * Math.sin(a)), q.setFromEuler(e.set(r0(i) * 3, r0(i * 2) * 6, r0(i * 4) * 3)), one); crown.setMatrixAt(i, M4); crown.setColorAt(i, c1.setScalar(.5 + .55 * r0(i * 9))) }
  const bulbM = new T.MeshBasicMaterial({ color: '#ffd28a', fog: false }), bulbs = [], wire = S('#1c1c1c'), rope = (a, b, n, sag) => { const at = k => [mix(a[0], b[0], k), mix(a[1], b[1], k) - sag * 4 * k * (1 - k), mix(a[2], b[2], k)]; pipe([0, .2, .4, .6, .8, 1].map(at), .012, wire); for (let i = 1; i < n; i++) bulbs.push(at(i / n)) }
  cyl(.045, .05, 3.3, S('#6e5a44'), -5.4, 1.6, 3.1); rope([-1.98, 2.85, .95], [-5.4, 3.2, 3.1], 8, .3); rope([-1.98, 2.85, .95], [tree[0] + .25, 3.2, tree[1] + .2], 7, .25); const bi = B.inst(new T.SphereGeometry(.055, 14, 10), bulbM, bulbs.length); bulbs.forEach((p, i) => { M4.makeTranslation(p[0], p[1] - .07, p[2]); bi.setMatrixAt(i, M4) }); bi.castShadow = false

  // the cold room, 6.4 m long
  const wall = S('#e9efe9', { roughness: .5 }), rib = canvas(256, 64, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 64); for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(80,100,110,.28)'; g.fillRect(i * 16, 0, 2, 64); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(i * 16 + 2, 0, 2, 64) } }), inner = S('#dfeaf0', { map: tex(rib, 1.6, 1), roughness: .45 }), foam = S('#f2d79b', { roughness: .95 }), teal = S('#1f6b67', { roughness: .45, metalness: .2 })
  const X0 = -1.95, X1 = 4.55, Z0 = -1.35, Z1 = .95, Y0 = .3, Y1 = 2.72, cx = (X0 + X1) / 2, L = X1 - X0
  box(L, .16, Z1 - Z0, wall, cx, .22, -.2); box(L - .2, .02, Z1 - Z0 - .14, steel('#b9c2c4'), cx, .31, -.16); box(L, Y1 - Y0, .12, inner, cx, (Y0 + Y1) / 2, Z0 + .06); for (const x of [X0 + .06, X1 - .06]) box(.12, Y1 - Y0, Z1 - Z0, wall, x, (Y0 + Y1) / 2, -.2); box(L, .14, Z1 - Z0, wall, cx, Y1 + .02, -.2)
  for (const [w, h, x, y] of [[L - .24, .05, cx, .28], [L - .24, .05, cx, Y1 + .02], [.05, Y1 - Y0, X0 + .06, (Y0 + Y1) / 2], [.05, Y1 - Y0, X1 - .06, (Y0 + Y1) / 2]]) box(w, h, .012, foam, x, y, Z1 + .004)
  for (const x of [X0, X1]) for (const z of [Z0, Z1]) box(.09, Y1 - Y0 + .3, .09, teal, x, (Y0 + Y1) / 2 + .03, z); for (const z of [Z0, Z1]) { box(L, .09, .09, teal, cx, Y1 + .1, z); box(L, .1, .09, teal, cx, .14, z) }
  // open door on the right
  const door = new T.Group(); door.position.set(X1 + .05, 0, Z1); door.rotation.y = -.5; room.add(door); box(1.05, 2.2, .1, wall, .55, 1.48, 0, door); box(.05, .4, .05, steel(), .98, 1.45, .09, door); box(.95, .06, .02, teal, .55, 2.2, .06, door); box(.95, .06, .02, teal, .55, .76, .06, door)
  // machine box and pipe
  box(.75, 1.25, .8, S('#cdd6d4', { roughness: .5 }), X0 - .48, .82, -.75); cyl(.26, .26, .03, S('#23282b'), X0 - .48, .95, -.34).rotation.x = Math.PI / 2; const fan = new T.Group(); fan.position.set(X0 - .48, .95, -.32); fan.userData.live = true; room.add(fan); for (let i = 0; i < 4; i++) { const b = box(.2, .09, .01, S('#8d989b'), .11, 0, 0, null ?? (() => { const g = new T.Group(); g.rotation.z = i * 1.571; fan.add(g); return g })()); b.rotation.x = .4 } pipe([[X0 - .48, 1.45, -.8], [X0 - .48, 2.3, -.8], [X0 + .1, 2.4, -.8]], .035, S('#b86f3c', { metalness: .7, roughness: .35 }))
  // solar panels on the roof
  const pvC = canvas(256, 384, g => { g.fillStyle = '#10204a'; g.fillRect(0, 0, 256, 384); for (let x = 0; x < 6; x++) for (let y = 0; y < 9; y++) { const G = g.createLinearGradient(x * 42, y * 42, x * 42 + 42, y * 42 + 42); G.addColorStop(0, '#1d3c86'); G.addColorStop(1, '#122a63'); g.fillStyle = G; g.fillRect(x * 42 + 3, y * 42 + 4, 38, 38); g.fillStyle = 'rgba(200,215,235,.5)'; for (const k of [12, 25]) g.fillRect(x * 42 + 3 + k, y * 42 + 4, 1.4, 38) } }), pv = P('#fff', { map: tex(pvC), roughness: .16, clearcoat: 1, metalness: .15 }), alu = steel('#cfd4d6')
  const rack = new T.Group(); rack.position.set(cx, Y1 + .78, -.45); rack.rotation.x = .5; room.add(rack); for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 1.13; box(1.09, .04, 1.72, alu, x, 0, 0, rack); const p = add(new T.PlaneGeometry(1.03, 1.66), pv, x, .023, 0, rack); p.rotation.x = -Math.PI / 2 } for (let i = 0; i < 4; i++) { const x = X0 + .3 + i * (L - .6) / 3; bar(.022, 1.1, alu, x, Y1 + .6, -1.2, 'y'); bar(.022, .34, alu, x, Y1 + .25, .25, 'y') }

  // cold plates under the roof, with ice that grows and melts
  const iceM = P('#cfefff', { roughness: .22, transmission: 0, transparent: true, opacity: .93, emissive: '#3fb4ff', emissiveIntensity: .12 }), ices = [], iceG = n => { const g = new T.BoxGeometry(.52, .44, .22, 14, 12, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ex = 1 - .55 * Math.max(0, Math.abs(x) / .26 - .8) * 5 * .5, wob = .03 * Math.sin(x * 23 + n) * Math.cos(y * 19 + n * 2), drip = y < -.2 ? -.12 * Math.max(0, Math.sin(x * 34 + n * 1.7)) ** 3 * (1 - Math.abs(z) * 5) : 0; p.setXYZ(i, x * (1 - .06 * Math.abs(y) * 4), y + drip, z * ex + Math.sign(z) * wob) } g.computeVertexNormals(); return g }, plateM = steel('#7f8b90'); for (let i = 0; i < 9; i++) { const x = X0 + .52 + i * (L - 1.04) / 8; box(.56, .46, .025, plateM, x, 2.37, .5); for (const s of [-1, 1]) bar(.012, .2, plateM, x + s * .2, 2.62, .5, 'y'); const ice = add(iceG(i), iceM, x, 2.37, .5); ice.userData.live = true; ice.castShadow = false; ices.push(ice) }

  // crates and tomatoes
  const N = COL * ROW * DEEP + 45, crateG = (() => { const g = new T.Group(), m = S('#fff'), bb = builder(g); bb.box(.56, .03, .36, m, 0, .015, 0, g, .004); for (const y of [.075, .15, .235]) { for (const z of [-.175, .175]) bb.box(.56, y > .2 ? .05 : .035, .014, m, 0, y, z, g, .003); for (const x of [-.273, .273]) bb.box(.014, y > .2 ? .05 : .035, .35, m, x, y, 0, g, .003) } for (const x of [-.27, -.09, .09, .27]) for (const z of [-.176, .176]) bb.box(.03, .25, .016, m, x, .13, z, g, .003); merge(g); return g.children.find(o => o.isMesh).geometry })()
  const crates = B.inst(crateG, S('#fff', { roughness: .5 }), N), PER = 14, fruit = B.inst(new T.SphereGeometry(.058, 10, 8), P('#fff', { roughness: .3, clearcoat: .6, envMapIntensity: .7 }), N * PER); fruit.castShadow = false
  const spotFor = i => { const col = Math.floor(i / (ROW * DEEP)), k = i % (ROW * DEEP), row = Math.floor(k / DEEP), d = k % DEEP; return [X0 + .52 + col * (L - 1.04) / (COL - 1), .32 + row * .285, .42 - d * .42] }, yard = i => { const col = Math.floor(i / 6), d = i % 2, row = Math.floor(i % 6 / 2); return [-2.25 - col * .62, (col ? .02 : .13) + row * .285, 2.35 - d * .42] }
  const cold = new T.Color('#2f7fc4'), mid = new T.Color('#4fb2a6'), warm = new T.Color('#f0832b')
  let used = 0; const put = (i, p, t) => { M4.compose(v.set(...p), q.setFromEuler(e.set(0, .05 * (r0(i) - .5), 0)), one); crates.setMatrixAt(i, M4); const k = Math.max(0, Math.min(1, (t - 8) / 21)); c1.copy(k < .35 ? cold : mid).lerp(k < .35 ? mid : warm, k < .35 ? k / .35 : (k - .35) / .65); crates.setColorAt(i, c1); for (let j = 0; j < PER; j++) { const n = i * 20 + j; M4.makeTranslation(p[0] - .2 + (j % 5) * .1 + .02 * r0(n), p[1] + .225 + .02 * r0(n + 1), p[2] - .11 + Math.floor(j / 5) * .11); fruit.setMatrixAt(i * PER + j, M4); fruit.setColorAt(i * PER + j, c2.set(['#d92c18', '#c4200f', '#e6431f'][n % 3])) } }
  // inside and waiting are lists of [kg, temperature]
  function stock(inside, waiting) { let i = 0, n = 0; const lay = (list, at, max) => { n = 0; for (const [kg, t] of list) for (let k = Math.round(kg / KG); k > 0 && n < max; k--) put(i++, at(n++), t) }; lay(inside, spotFor, COL * ROW * DEEP); const inn = n; lay(waiting, yard, 45); crates.count = i; fruit.count = i * PER; for (const o of [crates, fruit]) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true } used = i; return [inn, n] }

  // trolley that brought the harvest
  const cart = new T.Group(); cart.position.set(-6.1, 0, .2); cart.rotation.y = .5; room.add(cart); { const red = S('#a83226', { roughness: .5 }), tyre = S('#1b1b1b', { roughness: .9 }); box(2.6, .1, 1.4, S('#7a5a3c', { map: tex(canvas(256, 128, g => { g.fillStyle = '#8a6a4a'; g.fillRect(0, 0, 256, 128); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(30,18,10,.5)'; g.fillRect(0, i * 21, 256, 2) } })) }), 0, .78, 0, cart); for (const z of [-.7, .7]) box(2.6, .34, .05, red, 0, .99, z, cart); box(.05, .34, 1.4, red, -1.3, .99, 0, cart); for (const x of [-.45, .45]) for (const z of [-.78, .78]) { const w = cyl(.36, .36, .2, tyre, x, .36, z, cart); w.rotation.x = Math.PI / 2; const h = cyl(.17, .17, .22, S('#d8c9a0'), x, .36, z, cart); h.rotation.x = Math.PI / 2 } bar(.04, 1.1, red, 1.8, .7, 0, 'x', cart) }
  // farm house far behind, one window lit
  { const h = new T.Group(); h.position.set(15, 0, -30); room.add(h); box(5, 2.5, 3.6, S('#b9a58c'), 0, 1.25, 0, h); const roof = add(new T.CylinderGeometry(.01, 2.9, 1.5, 4, 1), S('#8c4630'), 0, 3.2, 0, h); roof.rotation.y = Math.PI / 4; roof.scale.set(1.35, 1, 1); box(.8, .8, .06, new T.MeshBasicMaterial({ color: '#ffc873' }), -1, 1.4, 1.82, h) }
  shade(7.6, 3.6, cx, .125, 0, .5); shade(3.6, 1.9, -3.1, .012, 1.95, .55)

  const keep = [crates, fruit, field, st, crown, bi, fan, ...ices]; merge(room, o => keep.includes(o))
  const key = new T.DirectionalLight('#fff', 2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -9, right: 9, top: 8, bottom: -7, near: 1, far: 50 }); key.shadow.bias = -.0005; key.shadow.normalBias = .03; key.shadow.radius = 4; scene.add(key, key.target); key.target.position.set(0, .8, 0)
  const hemi = new T.HemisphereLight('#8aa4ff', '#4b2f26', 1); scene.add(hemi); const lampA = B.point('#dff4ff', 7, .1, 1.7, 2.3, 7), lampB = B.point('#dff4ff', 7, 2.7, 1.7, 2.3, 7), yardL = B.point('#ffb765', 14, -3.6, 2.7, 2.6, 8)

  // time of day, cloud from 0 to 1
  const F = { scene, room, stock, crates, get used() { return used }, spotFor, yard }
  F.time = (h, sun) => {
    let i = 1; while (SKY[i][0] < h) i++; const A = SKY[i - 1], C = SKY[i], k = (h - A[0]) / (C[0] - A[0]), U = sky.material.uniforms; for (const [n, j] of [['a', 1], ['b', 2], ['c', 3]]) U[n].value.copy(A[j]).lerp(C[j], k)
    const day = soft(5.6, 7.6, h) * (1 - soft(17.4, 19.2, h)), night = 1 - soft(4.6, 6.2, h) * (1 - soft(18.2, 20, h)), cloud = Math.max(0, Math.min(1, (1 - sun) * 1.35)); U.night.value = night; U.cloud.value = cloud * (1 - .6 * night)
    if (day > 0) { const g = c1.setRGB(.55, .58, .62); for (const n of ['a', 'b']) U[n].value.lerp(g, cloud * .55 * day) }
    const a = Math.PI * (h - 6.2) / 11.8, sunP = v.set(-Math.cos(a) * -1, Math.sin(a) * .9 + .06, .55).normalize(); U.s.value.set(-sunP.x * -1, Math.max(.04, sunP.y), -.75).normalize()
    const mh = ((h - 18.5 + 24) % 24) / 11.5; moon.position.set(mix(70, -62, mh), 20 + 34 * Math.sin(Math.PI * Math.min(1, mh)), -130); moonM.opacity = night * (1 - cloud * .4); moon.visible = night > .02 && mh < 1.05
    if (day > .04) { key.position.copy(sunP).multiplyScalar(22); key.color.set('#ffb066').lerp(c2.set('#fff1dc'), soft(.12, .6, sunP.y)); key.intensity = day * (.7 + 3.6 * (1 - cloud * .75)) } else { key.position.set(mix(9, -9, Math.min(1, mh)), 15, 11); key.color.set('#8fb0ff'); key.intensity = 1.5 * (1 - day / .04) * (1 - cloud * .3) }
    hemi.color.copy(U.b.value).lerp(c2.set('#a9bfff'), .5); hemi.intensity = mix(1.5, 1.9, day); hemi.groundColor.set('#6b5a4c'); scene.environmentIntensity = mix(.28, .75, day); const lit = 1 - soft(6, 7.5, h) * (1 - soft(17, 18.3, h)); lampA.intensity = lampB.intensity = mix(1.5, 7, lit); yardL.intensity = 9 * lit; bulbM.color.set('#ffd28a').multiplyScalar(mix(.5, 1.9, lit))
    for (const { m, k: q } of hills) m.color.copy(U.c.value).lerp(c2.copy(U.a.value).multiplyScalar(mix(.42, .5, day)), q); scene.fog.color.copy(U.c.value).lerp(U.b.value, .4)
    F.fan = sun * day; F.t = (F.t ?? 0) + .0015; U.t.value = F.t
  }
  F.ice = k => { for (const [i, o] of ices.entries()) { const s = Math.max(.02, Math.min(1, k * 1.12 - .12 * r0(i))); o.scale.set(mix(.62, 1, s), mix(.4, 1, s), mix(.2, 1, s)); o.visible = k > .015 } iceM.emissiveIntensity = .05 + .12 * k }
  F.pick = r => r.intersectObject(crates)[0]?.instanceId ?? null
  F.frame = (n, dt) => { fan.rotation.z -= dt * 14 * (F.fan ?? 0) }
  return F
}
