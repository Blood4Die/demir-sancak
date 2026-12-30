// Okçunun yay çekişi ve büyücü yeteneklerinin görüntüleri. Hasar ve süreler game.js içinde, burada yalnızca görünüm var.

// ---- yay: gerilen kiriş, takılan ok, bırakışta titreme ----
const stringGeo = cyl(0.0045, 0.0045, 1, 5).translate(0, -0.5, 0), bowUp = new V3(0, -1, 0), bowV = new V3(), bowN = new V3();
function rigBow(g, h, mat) { // g: weaponFor grubu. Kiriş iki parça: uçlardan ok gezine
  const m = new THREE.MeshBasicMaterial({ color: mat }), a = add(g, stringGeo, m, 0, 0, 0, false), b = add(g, stringGeo, m, 0, 0, 0, false);
  const ar = add(g, cached('okgez', () => [P_(cyl(0.0085, 0.0085, 0.8, 6), 0x8a6238, K.wood, [0.4, 0, 0], [0, 0, 1.5708]), P_(cone(0.022, 0.09, 4), 0xd8dde2, K.metal, [0.84, 0, 0], [0, 0, -1.5708]), P_(box(0.11, 0.05, 0.005), 0xf3ead8, K.cloth, [0.08, 0, 0]), P_(box(0.11, 0.005, 0.05), 0xc8443a, K.cloth, [0.08, 0, 0])]), arrowMat, 0, 0, 0, false);
  g.userData.bow = { a, b, ar, h, body: g.children.filter(e => e.isMesh && ![a, b, ar].includes(e)) }; setBow(g, 0, false);
}
function setBow(g, pull, arrow) { // pull: 0..1
  const q = g.userData.bow; if (!q) return; const x = -0.03 - pull * 0.42, k = Math.max(0, pull), h = q.h * (1 - k * 0.07); for (const e of q.body) e.scale.set(1 + k * 0.06, 1 - k * 0.07, 1);
  for (const [e, s] of [[q.a, 1], [q.b, -1]]) { e.position.set(-0.03, s * h, 0); bowV.set(x + 0.03, -s * h, 0); e.scale.set(1, bowV.length(), 1); e.quaternion.setFromUnitVectors(bowUp, bowV.normalize()); } q.ar.visible = arrow; q.ar.position.set(x, 0, 0.012);
}
// Zaman çizgisi: çek (d), bırak, eli sadağa at, yeni oku tak
const BOW_RELOAD = 0.46;
const bowPull = (t, d) => t < d ? ease(clamp(t / d, 0, 1)) : -0.13 * Math.exp(-(t - d) * 13) * Math.cos((t - d) * 55);
const bowReach = (t, d) => t < d + 0.05 ? 0 : Math.sin(clamp((t - d - 0.05) / (BOW_RELOAD - 0.05), 0, 1) * Math.PI);
const bowArrow = (t, d) => t < d || t > d + 0.27;
pl.bowT = 9; pl.bowD = 0.2; pl.bowW = 0;
function draw(d, fn) { pl.bowT = 0; pl.bowD = d; pl.swing = Math.max(pl.swing, 1); after(d, () => { if (!pl.dead) { fn(); if (!third()) pl.shake = Math.max(pl.shake, 0.05); } }); } // ok çekişin sonunda çıkar

// İki kemikli kol: eli istenen noktaya götürür. hedef gövde uzayında
const ikD = new V3(), ikP = new V3(), ikU = new V3(), ikF = new V3(), ikM = new THREE.Matrix4(), ikQ = new THREE.Quaternion(), ikX = new V3(), ikY = new V3(), ikZ = new V3();
function basisQ(dir, z) { ikY.copy(dir).negate(); ikZ.copy(z).addScaledVector(ikY, -z.dot(ikY)).normalize(); ikX.crossVectors(ikY, ikZ); return ikQ.setFromRotationMatrix(ikM.makeBasis(ikX, ikY, ikZ)); }
function reachArm(arm, fore, at, pole, w) {
  const A = 0.3, B = 0.295; ikD.copy(at).sub(arm.position); const D = clamp(ikD.length(), 0.12, A + B - 0.005); ikD.normalize(); const ca = clamp((A * A + D * D - B * B) / (2 * A * D), -1, 1), cb = clamp((A * A + B * B - D * D) / (2 * A * B), -1, 1);
  ikP.copy(pole).addScaledVector(ikD, -pole.dot(ikD)).normalize(); ikU.copy(ikD).multiplyScalar(ca).addScaledVector(ikP, Math.sqrt(1 - ca * ca)); ikF.copy(ikD).multiplyScalar(D).addScaledVector(ikU, -A).normalize(); arm.quaternion.slerp(basisQ(ikU, ikF), w); fore.rotation.x = lerp(fore.rotation.x, -(Math.PI - Math.acos(cb)), w);
}
const poleR = new V3(0.75, 0.1, -0.65), upV = new V3(0, 1, 0.001), QUIV = new V3(0.2, 1.72, -0.2), hold = new V3();
// g: gövde, t: atıştan beri geçen süre, w: duruş ağırlığı, off: gövdenin nişandan sapması, pitch: bakış eğimi
function archerPose(g, t, d, w, off, pitch) {
  const u = g.userData, wp = u.weapon; if (!wp || !wp.userData.bow) return; const pull = bowPull(t, d), ready = t < d + BOW_RELOAD + 0.35; setBow(wp, pull * w, w > 0.3 && ready && bowArrow(t, d)); if (w < 0.01) return;
  const c = Math.cos(pitch); bowN.set(Math.sin(-off) * c, Math.sin(pitch), Math.cos(-off) * c); u.armL.quaternion.slerp(basisQ(bowN, upV), w); u.foreL.rotation.x = lerp(u.foreL.rotation.x, -0.03, w); u.foreL.rotation.z = 0;
  g.updateMatrixWorld(true); bowV.set(-0.03 - Math.max(0, pull) * 0.42, 0, 0); wp.localToWorld(bowV); g.worldToLocal(bowV); const q = bowReach(t, d);
  if (t > d && t < d + 0.14) { hold.copy(bowN).multiplyScalar(-0.42 * (1 - (t - d) / 0.14)); bowV.add(hold); } if (q > 0) { bowV.lerp(QUIV, ease(q)); bowV.y += q * 0.05; } reachArm(u.armR, u.foreR, bowV, poleR, w);
}

// ---- kısa ömürlü biçimler ----
const fxs = [], transient = (m, life, f) => { scene.add(m); fxs.push({ m, life, t: 0, f }); f(m, 0, 0); return m; };
const shellGeo = new THREE.SphereGeometry(1, 28, 18), tubeGeo = new THREE.CylinderGeometry(1, 1, 1, 28, 6, true).translate(0, 0.5, 0), discGeo = new THREE.PlaneGeometry(2, 2), shardGeo = new THREE.ConeGeometry(0.2, 1, 5).translate(0, 0.42, 0);
const SHELL_V = 'varying vec3 p,n,v; varying vec2 q; void main(){ p=position; q=uv; vec4 m=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; v=-m.xyz; gl_Position=projectionMatrix*m; }';
const energy = (c, k, tube) => new THREE.ShaderMaterial({
  uniforms: { uT: U.uT, uN: U.uN, uC: { value: new THREE.Color(c) }, uK: { value: k } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fog: false, vertexShader: SHELL_V, // yarı örtücü: renk gökte de çimde de kendi kalır
  fragmentShader: `uniform float uT,uK; uniform vec3 uC; varying vec3 p,n,v; varying vec2 q;${NOISE}
 void main(){ ${tube ? 'float f=fb(vec3(p.x*3.,q.y*3.2-uT*2.6,p.z*3.)),a=smoothstep(q.y*.75+.12,q.y*.75+.42,f)*(1.-q.y)*smoothstep(0.,.06,q.y+.02);' : 'float f=fb(p*3.4+vec3(0.,-uT*1.6,0.)),r=pow(1.-abs(dot(normalize(n),normalize(v))),2.2),a=r*.85+smoothstep(.5,.78,f)*.4;'} a*=uK; gl_FragColor=vec4(mix(uC,vec3(1.,.96,.88),clamp(a*a*.32,0.,.6))*a*1.2,min(a,1.)*.7); }`,
});
const iceMat = new THREE.MeshPhongMaterial({ color: 0x9adcff, emissive: 0x2468a0, specular: 0xffffff, shininess: 90, transparent: true, opacity: 0.86, flatShading: true });
const rockMat = new THREE.MeshPhongMaterial({ color: 0x3a2620, emissive: 0xa83208, flatShading: true });
const runeMat = c => new THREE.MeshBasicMaterial({ map: ringTex, color: c, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false });
for (const m of [new THREE.Mesh(shellGeo, energy(0xffffff, 1)), new THREE.Mesh(tubeGeo, energy(0xffffff, 1, 1)), new THREE.Mesh(shardGeo, iceMat), new THREE.Mesh(shardGeo, rockMat)]) { m.visible = false; m.position.y = -300; scene.add(m); } // gölgelendiriciler açılışta derlensin
function killFx(e) { scene.remove(e.m); if (e.end) e.end(); e.m.traverse(o => { if (o.material && o.material !== iceMat && o.material !== rockMat) o.material.dispose(); if (o.geometry && o.geometry.own) o.geometry.dispose(); }); }
const updateFx1 = updateFx;
updateFx = function (dt) { updateFx1(dt); for (let i = fxs.length; i--;) { const e = fxs[i]; e.t += dt; if (e.t >= e.life) { fxs.splice(i, 1); killFx(e); } else e.f(e.m, e.t / e.life, dt, e.t); } };
const shell = (p, r, c, life = 0.45, k = 1) => transient(new THREE.Mesh(shellGeo, energy(c, k)), life, (m, q) => { m.position.set(p.x, p.y, p.z); m.scale.setScalar(r * (0.12 + 0.88 * (1 - Math.pow(1 - q, 3)))); m.material.uniforms.uK.value = k * (1 - q) * (1 - q) * 1.5; });
const pillar = (p, r, h, c, life = 0.7, k = 1) => transient(new THREE.Mesh(tubeGeo, energy(c, k, 1)), life, (m, q) => { m.position.set(p.x, p.y, p.z); const s = Math.min(1, q * 7); m.scale.set(r * (0.75 + 0.35 * q), h * (0.3 + 0.7 * s), r * (0.75 + 0.35 * q)); m.rotation.y = q * 5; m.material.uniforms.uK.value = k * 1.6 * Math.min(1, (1 - q) * 2.2); });
function rune(p, r, c, life, yaw = null) { // yaw verilirse havada dikey durur, yoksa yere serilir
  const g = new THREE.Group(), a = new THREE.Mesh(discGeo, runeMat(c)), b = new THREE.Mesh(discGeo, runeMat(0xffffff)); g.add(a, b); b.scale.setScalar(0.55); g.position.set(p.x, p.y, p.z); if (yaw !== null || p.y > groundY(p.x, p.z) + 3) g.rotation.set(yaw === null ? -Math.PI / 2 : 0, yaw || 0, 0); else { const e = r * 0.7, h = groundY, n = new V3(h(p.x - e, p.z) - h(p.x + e, p.z), 2 * e, h(p.x, p.z - e) - h(p.x, p.z + e)).normalize(); g.position.y = Math.max(p.y, (h(p.x - e, p.z) + h(p.x + e, p.z) + h(p.x, p.z - e) + h(p.x, p.z + e)) / 4 + 0.16); g.quaternion.setFromUnitVectors(new V3(0, 0, 1), n); } // eğime yatar
  return transient(g, life, (m, q) => { const s = Math.min(1, q * 6); m.scale.setScalar(r * s * (1 + Math.max(0, q - 0.8))); a.rotation.z = q * 3.5; b.rotation.z = -q * 6; a.material.opacity = 0.95 * Math.min(1, (1 - q) * 3); b.material.opacity = 0.4 * Math.min(1, (1 - q) * 3); });
}
const gather = (p, r, c, n = 16) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.28, b = rand(-1, 1), k = Math.sqrt(1 - b * b), l = rand(0.18, 0.32); emit(p.x + Math.cos(a) * k * r, p.y + b * r, p.z + Math.sin(a) * k * r, -Math.cos(a) * k * r / l, -b * r / l, -Math.sin(a) * k * r / l, i % 3 ? c : 0xffffff, { life: l, size: 0.16, end: 0.4 }); } };

// ---- büyülerin görüntüsü. Kanaldakiler de görsün diye adıyla paylaşılır (coop.js) ----
const VFX = {
  cast(x, y, z, yaw, c) { const s = Math.sin(yaw), k = Math.cos(yaw), p = { x: x - s * 1.1, y: y + 1.35, z: z - k * 1.1 }; rune(p, 0.85, c, 0.42, yaw); gather(p, 1.1, c); flash(p, c, 2); },
  fire(x, y, z, r) {
    const p = { x, y, z }; shell(p, r, 0xff6a20, 0.5, 1.1); shell(p, r * 0.6, 0xffd070, 0.32, 1.3); pillar({ x, y: groundY(x, z), z }, r * 0.42, r * 1.25, 0xff5a18, 0.75); flash(p, 0xff7a2a, 5);
    for (let i = 0; i < 22; i++) { const a = rnd() * 6.28, q = rand(2, 7); emit(x, y + 0.2, z, Math.cos(a) * q, rand(2, 8), Math.sin(a) * q, pick([0xffb040, 0xff6a20, 0xffe0a0]), { life: rand(0.5, 1.2), size: rand(0.08, 0.2), end: 0.2, g: 10 }); }
  },
  frost(x, y, z, r) {
    const N = 38, m = new THREE.InstancedMesh(shardGeo, iceMat, N), L = [], o = new THREE.Object3D(); m.frustumCulled = false; for (let i = 0; i < N; i++) { const k = i < 8 ? 0 : i < 21 ? 1 : 2, n = [8, 13, 17][k], a = i / n * 6.28 + rand(-0.15, 0.15), d = r * [0.32, 0.6, 0.9][k] + rand(-0.3, 0.3), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; L.push({ X, Z, Y: groundY(X, Z) - 0.1, a, d, h: rand(0.9, 1.6) + k * 0.45, w: rand(1.3, 2.2), t0: d / 26 }); }
    rune({ x, y: y + 0.12, z }, r, 0x2a80d8, 1.5); shell({ x, y: y + 0.4, z }, r, 0x4ab0ff, 0.5, 0.9); flash({ x, y: y + 1, z }, 0x4aa8ff, 2.2); let broke = false;
    for (let i = 0; i < 46; i++) { const a = rnd() * 6.28, q = rand(0.4, 1) * r * 1.9; emit(x, y + rand(0.2, 0.9), z, Math.cos(a) * q, rand(0, 1.4), Math.sin(a) * q, i % 3 ? 0x5ab4ea : 0xbfeaff, { life: rand(0.6, 1.3), size: rand(0.25, 0.6), end: 1.6, drag: 2.2, a: 0.16 }); }
    transient(m, 1.75, (e, q, dt, t = 0) => {
      L.forEach((s, i) => { const k = clamp((t - s.t0) / 0.13, 0, 1), up = k < 1 ? ease(k) * 1.12 : 1, gone = clamp((t - 1.5) / 0.2, 0, 1); o.position.set(s.X, s.Y, s.Z); o.rotation.set(0, -s.a, 0); o.rotateZ(-0.42); o.scale.set(s.w * (1 - gone), Math.max(0.001, s.h * up * (1 - gone)), s.w * (1 - gone)); o.updateMatrix(); e.setMatrixAt(i, o.matrix); }); e.instanceMatrix.needsUpdate = true;
      if (t > 1.5 && !broke) { broke = true; for (const s of L) for (let j = 0; j < 3; j++) emit(s.X, s.Y + rand(0.2, s.h), s.Z, rand(-2.5, 2.5), rand(1, 4), rand(-2.5, 2.5), j ? 0xbfeaff : 0xffffff, { life: rand(0.4, 0.8), size: 0.13, end: 0.3, g: 9 }); }
    });
  },
  meteor(x, y, z) { // 0,45 sn sonra düşmeye başlar, 1,1 sn'de çarpar
    const S = { x: x + 7, y: y + 27, z: z - 3 }; rune({ x, y: y + 0.15, z }, 6.5, 0xff5a20, 1.25); rune({ x, y: y + 0.2, z }, 3.4, 0xffc060, 1.15); rune(S, 6, 0xff4a18, 1.2); const g = new THREE.Group(), rock = new THREE.Mesh(lump(1, 7), rockMat), fire = new THREE.Mesh(shellGeo, energy(0xff6a1c, 1.4)), halo = glow(0xff7a2a, 9, 0.8); rock.geometry.own = true; rock.scale.setScalar(1.15); fire.scale.set(1.75, 1.75, 1.75); g.add(rock, fire, halo); let hit = false;
    transient(g, 1.12, (e, q, dt, t = 0) => {
      const k = clamp((t - 0.45) / 0.65, 0, 1), f = k * k; e.visible = t > 0.4; e.position.set(lerp(S.x, x, f), lerp(S.y, y + 0.6, f), lerp(S.z, z, f)); rock.rotation.x += dt * 9; rock.rotation.y += dt * 6; if (!e.visible) { if (rnd() < dt * 60) gather(S, 5, 0xff8a3a, 3); return; }
      for (let i = 0; i < 9; i++) emit(e.position.x + rand(-0.8, 0.8), e.position.y + rand(-0.5, 1), e.position.z + rand(-0.8, 0.8), rand(0.5, 3), rand(3, 9), rand(-2, 0.5), pick([0xff5a14, 0xff9a30, 0xffd070]), { life: rand(0.3, 0.75), size: rand(0.6, 1.4), end: 0.2, a: 0.32 }); if (rnd() < dt * 40) emit(e.position.x, e.position.y + 1, e.position.z, 0.6, 2, 0, 0x3a2a2c, { life: 1.5, size: 1.6, end: 2.6, add: 0, a: 0.3 }); flash(e.position, 0xff7a2a, 5);
      if (t >= 1.09 && !hit) { hit = true; impact(x, y, z); }
    });
  },
  nova(x, y, z, i) {
    const p = { x, y, z }; shell({ x, y: y + 0.5, z }, 6.4, i % 2 ? 0xffa030 : 0xff5a1c, 0.48, 1); pillar(p, 5.4, 2.4 + i * 0.5, 0xff6a1c, 0.6, 0.85); pillar(p, 1.3, 5 + i, 0xffa040, 0.5, 0.9); if (!i) rune({ x, y: y + 0.15, z }, 6.5, 0xff8a30, 2); flash({ x, y: y + 1, z }, 0xff5a1a, 2.4);
    for (let j = 0; j < 40; j++) { const a = j / 40 * 6.28 + i, s = Math.sin(a), c = Math.cos(a); emit(x + c * 1.2, y + 0.3, z + s * 1.2, c * 9 - s * 8, rand(0.5, 2.5), s * 9 + c * 8, j % 3 ? 0xff6a20 : 0xffd070, { life: rand(0.4, 0.75), size: rand(0.3, 0.65), end: 0.2, drag: 1.4, a: 0.42 }); }
  },
  blink(x, y, z, X, Y, Z) {
    const c = 0x8a3cf0; pillar({ x, y, z }, 0.9, 3.2, c, 0.55, 1.1); gather({ x, y: y + 1.1, z }, 2.2, c, 26); rune({ x, y: y + 0.12, z }, 1.7, c, 0.6); rune({ x: X, y: Y + 0.12, z: Z }, 1.7, c, 0.7); shell({ x: X, y: Y + 1.1, z: Z }, 2.1, 0x9a50ff, 0.45, 1.1); pillar({ x: X, y: Y, z: Z }, 0.8, 3.4, 0xa860ff, 0.6, 1.1); flash({ x: X, y: Y + 1, z: Z }, c, 2);
    for (let i = 0; i < 46; i++) { const k = i / 46, a = i * 0.9, r = 0.4; emit(lerp(x, X, k) + Math.cos(a) * r, lerp(y, Y, k) + 1.1 + Math.sin(a) * r, lerp(z, Z, k), rand(-0.3, 0.3), rand(-0.2, 0.5), rand(-0.3, 0.3), i % 4 ? c : 0xffffff, { life: 0.25 + k * 0.45, size: rand(0.18, 0.4), end: 0.2 }); }
  },
};
function impact(x, y, z) {
  const p = { x, y: y + 0.3, z }; shell(p, 7, 0xff6a20, 0.6, 1.3); shell(p, 4, 0xffe0a0, 0.35, 1.4); pillar({ x, y, z }, 2.4, 9, 0xff6a1c, 1, 1.1); pillar({ x, y, z }, 5.6, 2, 0xff4a14, 1.1, 0.8); rune({ x, y: y + 0.14, z }, 5.5, 0xff4a18, 1.8); flash(p, 0xff8a3a, 7);
  const N = 14, m = new THREE.InstancedMesh(shardGeo, rockMat, N), o = new THREE.Object3D(), L = Array.from({ length: N }, (_, i) => { const a = i / N * 6.28 + rand(-0.2, 0.2), q = rand(3.5, 8); return { p: new V3(x, y + 0.3, z), v: new V3(Math.cos(a) * q, rand(6, 12), Math.sin(a) * q), s: rand(0.5, 1.3), r: rand(4, 12) }; }); m.frustumCulled = false;
  transient(m, 1.6, (e, q, dt, t = 0) => { L.forEach((s, i) => { s.v.y -= 20 * dt; s.p.addScaledVector(s.v, dt); const g = groundY(s.p.x, s.p.z); if (s.p.y < g) { s.p.y = g; s.v.set(s.v.x * 0.4, Math.abs(s.v.y) * 0.25, s.v.z * 0.4); } o.position.copy(s.p); o.rotation.set(t * s.r, t * s.r * 0.7, 0); o.scale.setScalar(s.s * Math.min(1, (1 - q) * 3) + 0.001); o.updateMatrix(); e.setMatrixAt(i, o.matrix); }); e.instanceMatrix.needsUpdate = true; });
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, q = rand(3, 9); emit(x, y + 0.3, z, Math.cos(a) * q, rand(0.5, 2.5), Math.sin(a) * q, 0x4a3836, { life: rand(1.2, 2.2), size: rand(1.2, 2), end: 2.2, drag: 2.2, add: 0, a: 0.24 }); }
}
const VFX_N = Object.keys(VFX);
function vfx(name, ...a) { const t = NET.tap; NET.tap = false; VFX[name](...a); NET.tap = t; if (NET.on && t) fx(['v', VFX_N.indexOf(name), ...a.map(v => Math.round(v * 100) / 100)]); }

// Yıldırım: kırık, dallanan ışın
function boltMesh(a, b, r, c, life) {
  const n = Math.max(4, Math.ceil(a.distanceTo(b) * 1.1)), pts = [], w = Math.min(0.75, a.distanceTo(b) * 0.09); for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); if (i && i < n) p.add(new V3(rand(-w, w), rand(-w, w), rand(-w, w))); pts.push(p); }
  const path = new THREE.CurvePath(); for (let i = 0; i < n; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1])); const g = new THREE.TubeGeometry(path, n * 2, r, 5); g.own = true; const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, fog: false })); m.frustumCulled = false; transient(m, life, (e, q) => { e.material.opacity = (1 - q) * (rnd() < 0.25 ? 0.35 : 1); }); return pts;
}
zap = function (a, b, color) {
  const c = new THREE.Color(color), light = c.clone().lerp(new THREE.Color(0xffffff), 0.75); boltMesh(a, b, 0.028, light, 0.3); const pts = boltMesh(a, b, 0.075, c, 0.26); boltMesh(a, b, 0.02, c, 0.4);
  for (let i = 0; i < 3; i++) { const p = pick(pts); boltMesh(p, p.clone().add(new V3(rand(-1.6, 1.6), rand(-0.4, 1.6), rand(-1.6, 1.6))), 0.016, light, 0.22); } shell(b, 1.1, color, 0.3, 1); flash(b, color, 4.5);
  for (let i = 0; i < 16; i++) emit(b.x, b.y, b.z, rand(-5, 5), rand(-2, 6), rand(-5, 5), i % 2 ? color : 0xffffff, { life: rand(0.2, 0.5), size: rand(0.07, 0.16), end: 0.2, g: 9 });
};
// Alev topunun kuyruğu: çevresinde dönen iki alev kolu
const trail1 = trail;
trail = function (s, dt) {
  trail1(s, dt); if (!(s.size > 0.3) || s.from === 'm' || s.size > 0.9) return; const p = s.g.position, d = bowV.copy(s.vel).normalize(), a = ikX.set(-d.z, 0, d.x).normalize(), b = ikY.crossVectors(a, d); s.spin = (s.spin || 0) + dt * 22;
  for (let j = 0; j < 2; j++) for (let k = 0; k < 3; k++) { const q = s.spin - k * dt * 7 + j * Math.PI, c = Math.cos(q) * 0.55, e = Math.sin(q) * 0.55, l = k / 3 * dt; emit(p.x + a.x * c + b.x * e - s.vel.x * l, p.y + a.y * c + b.y * e - s.vel.y * l, p.z + a.z * c + b.z * e - s.vel.z * l, 0, 0.3, 0, j ? 0xff9a30 : 0xff4a10, { life: 0.42, size: 0.32, end: 0.1, a: 0.55 }); }
};
const blast1 = blast;
blast = function (p, r, dmg, opt, color) { blast1(p, r, dmg, opt, color); if (color === 0xff6a2a && r < 5) VFX.fire(p.x, p.y, p.z, r); };

// ---- büyücünün duruşu ----
pl.cast = null;
const castPose = (k, d) => { pl.cast = { k, d, t: 0 }; }, foot = () => [pl.pos.x, pl.pos.y, pl.pos.z];
function magePose(dt) {
  const c = pl.cast; if (!c) return; if ((c.t += dt) >= c.d || pl.dead) { pl.cast = null; return; } const u = hero.userData, q = c.t / c.d, w = Math.min(1, q * 7, (1 - q) * 4), mix = (b, x, y, z) => { b.rotation.x = lerp(b.rotation.x, x, w); b.rotation.y = lerp(b.rotation.y, y, w); b.rotation.z = lerp(b.rotation.z, z, w); };
  if (c.k === 'up') { mix(u.armR, -2.75, 0, 0.35); mix(u.armL, -2.55, 0, -0.5); u.foreL.rotation.x = u.foreR.rotation.x = -0.15; mix(u.head, -0.45, 0, 0); hero.position.y += Math.sin(q * Math.PI) * 0.38; hero.rotation.x = lerp(hero.rotation.x, -0.1, w); mix(u.legL, 0.18, 0, -0.05); mix(u.legR, -0.12, 0, 0.05); }
  else if (c.k === 'slam') { const s = q < 0.3 ? q / 0.3 : 1; mix(u.armR, lerp(-2.7, -0.75, ease(s)), 0, 0.1); mix(u.armL, lerp(-1.6, -0.5, s), 0, -0.9); hero.rotation.x = lerp(hero.rotation.x, 0.24 * s, w); mix(u.legL, -0.45, 0, -0.08); mix(u.legR, 0.4, 0, 0.08); u.shinL.rotation.x = 0.6 * w; }
  else { const s = Math.sin(Math.min(1, q * 1.6) * Math.PI / 2); mix(u.armR, -1.62 * s, 0, -0.12); mix(u.armL, -1.5 * s, 0, 0.12); u.foreL.rotation.x = -0.2; hero.rotation.x = lerp(hero.rotation.x, 0.16, w); }
}
const animHero1 = animHero;
animHero = function (dt, speed) {
  const arch = P.cls === 'okcu'; if (hero && hero.userData.pre) { const u = hero.userData; u.armL.rotation.copy(u.pre[0]); u.armR.rotation.copy(u.pre[1]); } animHero1(dt, speed); if (!hero) return;
  if (arch) { const busy = pl.bowT < pl.bowD + BOW_RELOAD + 0.35 && !pl.dead && !(pl.rollT > 0); pl.bowW = lerp(pl.bowW, busy ? 1 : 0, Math.min(1, dt * (busy ? 24 : 7))); if (!hero.visible) return; const u = hero.userData; u.pre = [u.armL.rotation.clone(), u.armR.rotation.clone()]; const tw = -0.55 * pl.bowW; hero.rotation.y = lerp(hero.rotation.y, pl.yaw + Math.PI + tw, pl.bowW); u.head.rotation.y = lerp(u.head.rotation.y, -tw * 0.9, pl.bowW); archerPose(hero, pl.bowT, pl.bowD, pl.bowW, tw, clamp(pl.pitch + (pl.aimUp && pl.bowT < pl.bowD + 0.3 ? 0.9 : 0), -1, 1.2)); }
  else if (hero.visible && P.cls === 'buyucu') magePose(dt); else if (pl.cast) pl.cast = null;
};

// ---- yeteneklerin yeni görüntüleri, eski hasarlarıyla ----
const S0 = { ...SKILL_FX };
for (const [k, d] of [['triple', 0.2], ['poison', 0.24], ['pierce', 0.34]]) SKILL_FX[k] = () => { if (k !== 'triple') { const c = k === 'poison' ? 0x8af04a : 0xb08aff, e = eye().addScaledVector(look(), 0.9); gather(e, 0.9, c, 14); } draw(d, S0[k]); };
SKILL_FX.rain = () => { pl.aimUp = true; draw(0.24, () => { S0.rain(); const e = eye(); for (let i = 0; i < 5; i++) shoot({ from: 'x', pos: e, dir: new V3(look().x * 0.35 + rand(-0.1, 0.1), 1, look().z * 0.35 + rand(-0.1, 0.1)).normalize(), speed: 40, arrow: true, dmg: 0, tint: 0xffc04a }); after(0.3, () => { pl.aimUp = false; }); }); };
SKILL_FX.fireball = () => { castPose('push', 0.55); vfx('cast', ...foot(), pl.yaw, 0xe8480c); after(0.13, () => { if (!pl.dead) S0.fireball(); }); };
SKILL_FX.frost = () => { castPose('slam', 0.7); S0.frost(); vfx('frost', ...foot(), 7.5); pl.shake = Math.max(pl.shake, 0.25); };
SKILL_FX.meteor = () => { const p = aimPoint(); castPose('up', 1.15); vfx('cast', ...foot(), pl.yaw, 0xe83a0c); vfx('meteor', p.x, p.y, p.z); sfx('cast'); deep(60, 170, 1, 0.22); after(1.1, () => { pl.shake = 0.7; deep(80, 28, 1.1, 0.5, 'triangle'); blast(p, 6.5, power() * 3.4 * stats().skill, { stun: 0.8 }, 0xff6a2a); }); };
SKILL_FX.bolt = () => { castPose('push', 0.5); vfx('cast', ...foot(), pl.yaw, 0x4a5af0); S0.bolt(); };
SKILL_FX.blink = () => { const a = foot(); S0.blink(); vfx('blink', ...a, ...foot()); };
SKILL_FX.nova = () => { castPose('up', 1.9); for (let i = 0; i < 4; i++) after(0.1 + i * 0.5, () => { if (pl.dead) return; pl.shake = Math.max(pl.shake, 0.3); vfx('nova', ...foot(), i); blast(pl.pos, 6.5, power() * 1.05 * stats().skill, {}, 0xff7a2a); }); };

// ---- 50. seviye yetenekleri ----
SKILL_FX.doom = () => { pl.vy = 11; pl.onGround = false; sfx('swing'); for (let i = 0; i < 3; i++) after(1.15 + i * 0.45, () => { if (pl.dead) return; pl.shake = 0.7; deep(80, 28, 1, 0.5, 'triangle'); vfx('nova', ...foot(), i); vfx('fire', pl.pos.x, pl.pos.y + 0.4, pl.pos.z, 7); blast(pl.pos, 8, power() * 2.2 * stats().skill, { stun: 1.2 }, 0xff5a2a); }); };
SKILL_FX.hunt = () => { draw(0.2, () => { for (let k = 0; k < 10; k++) after(k * 0.16, () => { if (pl.dead) return; const e = eye(); sfx('bow'); pl.bowT = 0; for (let i = 0; i < 6; i++) { const a = i * 1.047 + k * 0.35; shoot({ from: 'x', vis: NET.on ? undefined : 1, pos: e, dir: new V3(Math.sin(a), 0.03, Math.cos(a)), speed: 40, arrow: true, dmg: 0, tint: 0x5ac8ff }); } for (const m of [...mobs]) if (!m.dead && Math.hypot(m.pos.x - pl.pos.x, m.pos.z - pl.pos.z) < 13 + m.r) hitMob(m, power() * 0.56 * stats().skill, { air: 1 }); }); }); };
SKILL_FX.armag = () => { const c = aimPoint(); castPose('up', 2.4); vfx('cast', ...foot(), pl.yaw, 0xe83a0c); for (let i = 0; i < 5; i++) after(i * 0.38, () => { const a = i * 2.5, r = i ? 3.6 : 0, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, p = new V3(x, groundY(x, z), z); vfx('meteor', p.x, p.y, p.z); after(1.1, () => { pl.shake = 0.6; deep(80, 28, 1, 0.4, 'triangle'); blast(p, 6, power() * 1.8 * stats().skill, { stun: 0.6 }, 0xff6a2b); }); }); };
SKILL_FX.heaven = () => { const s = stats(), n = Math.round(s.hp * 0.35 * Math.min(1.6, s.skill)); pl.hp = Math.min(s.hp, pl.hp + n); if (NET.on) netHeal(); sfx('heal'); log('+' + n + ' can', 'good'); for (let i = 0; i < 3; i++) after(0.3 + i * 0.55, () => { if (pl.dead) return; const p = pl.pos; ring(p, 11, 0xffe08a, 0.7); for (let k = 0; k < 8; k++) { const a = k * 0.785 + i * 0.4, r = 3 + i * 3, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; pillar({ x, y: groundY(x, z), z }, 0.9, 8, 0xffd860, 0.7, 1.1); } shell({ x: p.x, y: p.y + 0.6, z: p.z }, 11, 0xffd860, 0.5, 0.8); blast(p, 11, power() * 1.8 * stats().skill, { stun: 0.8 }, 0xffe08a); }); };
