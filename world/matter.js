// One body of light. The same 90,000 points become the knot, a person's week, a home, the mind, a town or the Earth.
import * as THREE from 'three';
const TAU = Math.PI * 2, STR = 600, PER = 150, N = STR * PER, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, sm = t => t * t * (3 - 2 * t);
const rng = s => () => (s = (s * 48271) % 2147483647) / 2147483647;
const VS = `
attribute vec3 a0,a1,b0,b1;attribute vec4 ac,bc;attribute float seed,str;
uniform mat4 MA,MB;uniform float oA,oB,k,t,sA,sB,px,fA,fB,line,hush,wA,wB;varying vec4 c;
vec3 curl(vec3 p){return vec3(sin(p.y*2.1+t*.3)+cos(p.z*1.7),sin(p.z*2.3-t*.2)+cos(p.x*1.9),sin(p.x*2.2+t*.25)+cos(p.y*1.6));}
float ord(float o){return smoothstep(0.,1.,clamp(o*1.7-str*.7,0.,1.));}
void main(){
  float q=clamp(k*1.7-seed*.7,0.,1.);q=q*q*(3.-2.*q);
  vec3 A=(MA*vec4(mix(a0,a1,ord(oA)),1.)).xyz*sA,B=(MB*vec4(mix(b0,b1,ord(oB)),1.)).xyz*sB;
  float w=sin(3.14159*q);vec3 p=mix(A,B,q)+curl(mix(A,B,.5)*4.+seed*3.)*w*.055;
  float u=mix(ac.w,bc.w,step(.5,q)),f=mix(fA,fB,q),run=fract(u-t*(.045+.05*str)+str*7.);
  float pulse=f*(pow(run,18.)*2.6+.25*pow(fract(run*3.),8.));
  float b=mix(ac.x,bc.x,q),am=mix(ac.y*wA*ord(oA)+ac.y*(1.-wA),bc.y*wB*ord(oB)+bc.y*(1.-wB),q),deep=clamp(1.35+ (p.z+1.)*1.1,.12,1.6);b*=mix(mix(1.,mix(.36,1.,ord(oA)),wA),mix(1.,mix(.36,1.,ord(oB)),wB),q);
  vec3 col=mix(vec3(.80,.90,.96),vec3(1.,.66,.10),am);
  c=vec4(col*(b*(1.+pulse)+w*.10)*deep,1.);float z0=mix(ac.z,bc.z,q);if(line>.5)c.rgb*=(line-1.)*step(0.,min(ac.z*step(q,.999),bc.z*step(.001,q)));c.rgb*=hush;
  gl_Position=projectionMatrix*vec4(p,1.);gl_PointSize=clamp(px*mix(abs(ac.z),abs(bc.z),q)*.13*(1.+.6*min(pulse,3.))/max(.08,-p.z),1.3,40.);
}`;
const look = new THREE.Object3D(), eye = new THREE.Vector3(), at = new THREE.Vector3();
export class Matter {
  constructor() {
    this.n = N; const g = this.geo = new THREE.BufferGeometry(), at3 = n => { const a = new THREE.BufferAttribute(new Float32Array(N * 3), 3); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }, at4 = n => { const a = new THREE.BufferAttribute(new Float32Array(N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.a = { p: at3('a0'), q: at3('a1'), c: at4('ac') }; this.b = { p: at3('b0'), q: at3('b1'), c: at4('bc') }; g.setAttribute('position', this.a.p);
    const r = rng(77), sd = new Float32Array(N), st = new Float32Array(N); for (let s = 0; s < STR; s++) { const h = r(); for (let j = 0; j < PER; j++) { sd[s * PER + j] = r(); st[s * PER + j] = h; } } g.setAttribute('seed', new THREE.BufferAttribute(sd, 1)); g.setAttribute('str', new THREE.BufferAttribute(st, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const un = this.u = { MA: { value: new THREE.Matrix4() }, MB: { value: new THREE.Matrix4() } }; for (const k of ['oA', 'oB', 'k', 't', 'sA', 'sB', 'px', 'fA', 'fB', 'wA', 'wB']) un[k] = { value: 0 }; un.hush = { value: 1 };
    const mk = (line, fs) => new THREE.ShaderMaterial({ uniforms: Object.assign({ line: { value: line } }, un), vertexShader: VS, fragmentShader: fs, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
    this.dots = new THREE.Points(g, mk(0, 'varying vec4 c;void main(){vec2 q=gl_PointCoord-.5;float d=dot(q,q)*4.;if(d>1.)discard;float a=(1.-d);gl_FragColor=vec4(c.rgb*a*a,1.);}'));
    const ix = new Uint32Array(STR * (PER - 1) * 2); let i = 0; for (let s = 0; s < STR; s++) for (let j = 0; j < PER - 1; j++) { ix[i++] = s * PER + j; ix[i++] = s * PER + j + 1; }
    const gl = new THREE.BufferGeometry(); for (const k in g.attributes) gl.setAttribute(k, g.attributes[k]); gl.setIndex(new THREE.BufferAttribute(ix, 1)); gl.boundingSphere = g.boundingSphere; this.wires = new THREE.LineSegments(gl, mk(1, 'varying vec4 c;void main(){gl_FragColor=vec4(c.rgb,1.);}'));
    this.dots.frustumCulled = this.wires.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.dots, this.wires); this.cam = new THREE.PerspectiveCamera(30, 1, .02, 60);
    this.A = this.B = null; this.k = 1; this.t = 0; this.forms = {};
  }
  // A form: {p, q, c, line, flow, order, view:{yaw,pitch,dist,x,y,z,fov}, mat?}
  blank() { return { p: new Float32Array(N * 3), q: null, c: new Float32Array(N * 4), line: 0, flow: 0, order: 0, view: { yaw: 0, pitch: .2, dist: 10, x: 0, y: 0, z: 0, fov: 30 } }; }
  put(slot, f) { slot.p.array.set(f.p); slot.q.array.set(f.q || f.p); slot.c.array.set(f.c); slot.p.needsUpdate = slot.q.needsUpdate = slot.c.needsUpdate = true; }
  hold(f) { this.A = this.B = f; this.k = 1; this.put(this.b, f); }                                // show it now
  go(f, secs) { if (!this.B) return this.hold(f); if (this.k < .5 && this.A) { /* keep the start */ } else { this.A = this.B; this.put(this.a, this.A); } this.B = f; this.put(this.b, f); this.k = 0; this.secs = secs || 2; }
  refresh(f) { if (f === this.B) this.put(this.b, f); if (f === this.A && this.k < 1) this.put(this.a, f); }
  pose(f, m, w, h) { if (f.mat) { m.copy(f.mat()); return; } const v = f.view, d = v.dist * Math.max(1, (v.wide || 1.18) / (w / h)); at.set(v.x || 0, v.y || 0, v.z || 0); eye.set(at.x + Math.sin(v.yaw) * Math.cos(v.pitch) * d, at.y + Math.sin(v.pitch) * d, at.z + Math.cos(v.yaw) * Math.cos(v.pitch) * d); look.position.copy(eye); look.up.set(0, 1, 0); m.lookAt(eye, at, look.up); m.setPosition(eye); m.invert(); f._d = d; }
  draw(R, w, h, dt, shiftX = 0, shiftY = 0, hush = 1) {
    const u = this.u, A = this.A || this.B, B = this.B; if (!B) return; this.t += dt; if (this.k < 1) this.k = Math.min(1, this.k + dt / this.secs);
    this.pose(A, u.MA.value, w, h); this.pose(B, u.MB.value, w, h); u.sA.value = 1 / (A.mat ? A.dist() : A._d); u.sB.value = 1 / (B.mat ? B.dist() : B._d); u.oA.value = A.order; u.oB.value = B.order; u.wA.value = A.kind === 'knot' ? 1 : 0; u.wB.value = B.kind === 'knot' ? 1 : 0; u.fA.value = A.flow; u.fB.value = B.flow; u.k.value = this.k; u.t.value = this.t; u.hush.value = hush;
    const e = sm(this.k), fa = A.mat ? A.fov() : A.view.fov, fb = B.mat ? B.fov() : B.view.fov, fov = lerp(fa, fb, e); this.cam.fov = fov; this.cam.aspect = w / h; this.cam.clearViewOffset(); if (shiftX || shiftY) this.cam.setViewOffset(w, h, shiftX * w, shiftY * h, w, h); this.cam.updateProjectionMatrix();
    u.px.value = h * R.getPixelRatio() / Math.tan(fov * Math.PI / 360) * .5; const c1 = x => clamp(x, 0, 1), same = A.line > 0 && B.line > 0 && A.kind === B.kind, ln = same ? lerp(A.line, B.line, e) : this.k >= 1 ? B.line : A.line * c1(1 - this.k * 6) + B.line * c1((this.k - .82) / .18); this.wires.visible = ln > .004; this.wires.material.uniforms.line.value = 1 + ln; R.render(this.scene, this.cam);
  }
  spot(f, x, y, z, w, h) { const m = new THREE.Matrix4(); this.pose(f, m, w, h); const v = new THREE.Vector3(x, y, z).applyMatrix4(m).multiplyScalar(1 / (f._d || 1)).applyMatrix4(this.cam.projectionMatrix); return { x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h, z: v.z }; }

  // ---- The knot: every strand is work that leaves homes and comes back as things and care ------------------------------------
  // rows: [{share, near, region, nation, world}] for each need. order 0 = as it is, 1 = undone.
  knot(rows, prev) {
    const f = prev || this.blank(), r = rng(4242); f.q = f.q || new Float32Array(N * 3); f.kind = 'knot'; f.line = .17; f.flow = 1; f.view = Object.assign({ yaw: .4, pitch: .34, dist: 21, x: 0, y: 0, z: 0, fov: 30, wide: 1.25 }, prev && prev.view);
    const list = []; rows.forEach((q, i) => ['near', 'region', 'nation', 'world'].forEach((k, j) => list.push([i, j, q.share * q[k]]))); const tot = list.reduce((a, q) => a + q[2], 0); let acc = 0, s = 0; const nR = rows.length;
    const ropes = rows.map(() => { const m = []; for (let k = 1; k <= 5; k++) m.push([0, 1, 2].map(() => [(r() - .5) * 2 / Math.pow(k, .75), r() * TAU])); return m; });
    // each need is a rope of strands: a closed, looping path, with two directions across it
    const path = ropes.map(m => { const C = new Float32Array(400 * 9), P = u => { const v = [0, 1, 2].map(d => { let x = 0; for (let k = 0; k < 5; k++) x += m[k][d][0] * Math.sin((k + 1) * u * TAU + m[k][d][1]); return x * 4.6; }), l = Math.hypot(...v) || 1, q = 6.4 * Math.tanh(l / 6.4) / l; return [v[0] * q, v[1] * q * .82, v[2] * q]; }, X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), U = new THREE.Vector3(.3, 1, .2); for (let n = 0; n < 400; n++) { const A = P(n / 400), B = P((n + 1) / 400); X.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize(); Y.crossVectors(X, U).normalize(); Z.crossVectors(X, Y); C.set([A[0], A[1], A[2], Y.x, Y.y, Y.z, Z.x, Z.y, Z.z], n * 9); } return C; });
    f.who = new Uint8Array(STR); for (const [i, j, w] of list) {
      acc += w / tot * STR; const end = Math.min(STR, Math.round(acc)); for (; s < end; s++) {
        f.who[s] = i; const R = [1.25 + 1.0 * r(), 2.6, 3.6, 4.8][j] * (.86 + .28 * r()), ph = (i + r() * .92) / nR * TAU + j * .11, tilt = (r() - .5) * .34, o1 = r() * TAU, rr = .05 + .27 * Math.sqrt(r()), sp = r() < .5 ? 1 : -1, am = [1, .55, .0, .0][j], br = .07 + .10 * r();
        for (let n = 0; n < PER; n++) {
          const u = n / (PER - 1), a = u * TAU, z = (s * PER + n) * 3, C = path[i], q0 = Math.floor(u * 400) % 400 * 9, tw = o1 + a * 3, cr = Math.cos(tw) * rr, sr = Math.sin(tw) * rr; for (let d = 0; d < 3; d++) f.p[z + d] = C[q0 + d] + C[q0 + 3 + d] * cr + C[q0 + 6 + d] * sr;
          const th = a * sp + Math.PI, x = R * (1 + Math.cos(th)), y = R * Math.sin(th) * 1.02 + x * tilt; f.q[z] = x * Math.cos(ph); f.q[z + 1] = y; f.q[z + 2] = x * Math.sin(ph);
          const c = (s * PER + n) * 4; f.c[c] = br * (j === 0 ? .8 : j === 1 ? 1.3 : 1.9); f.c[c + 1] = am; f.c[c + 2] = .013 + .010 * (n % 7 === 0); f.c[c + 3] = u;
        }
      }
    }
    return f;
  }

  // ---- The mind: its real network. Brightness of a thread is the size of a learned weight ------------------------------------------
  mind(w, sizes, prev) {
    const f = prev || this.blank(), r = rng(9), [I, H, , O] = sizes; f.kind = 'mind'; f.line = .5; f.flow = 1.4; f.view = Object.assign({ yaw: .25, pitch: .5, dist: 21, x: 0, y: -.1, z: 0, fov: 30, wide: 1.2 }, prev && prev.view); const Rr = [5.2, 3.3, 1.7, .5], Y = [-1.1, .5, 1.5, 2.1], pt = (l, i, n) => { const a = i / n * TAU + l * .21; return [Math.cos(a) * Rr[l], Y[l] + Math.sin(a * 3 + l) * .12, Math.sin(a) * Rr[l]]; };
    const L = []; let p = 0; const lay = (l, a, b) => { for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) L.push([Math.abs(w[p]), w[p++], l, i, a, j, b]); p += b; }; lay(0, I, H); lay(1, H, H); lay(2, H, O); L.sort((a, b) => b[0] - a[0]); const top = L.slice(0, 470).concat(L.slice(-10).map(q => [0].concat(q.slice(1)))), m = top[8][0] || 1;
    for (let s = 0; s < STR; s++) {
      const q = top[s]; let A, B, br, am; if (q && s < 470) { A = pt(q[2], q[3], q[4]); B = pt(q[2] + 1, q[5], q[6]); br = .05 + .32 * Math.min(1, q[0] / m); am = q[1] > 0 ? 1 : 0; } else { const l = s % 4, n = [I, H, H, O][l], c = pt(l, Math.floor((s - 470) / 4) % n, n); A = B = c; br = .5; am = l === 3 ? 1 : 0; }
      for (let n = 0; n < PER; n++) { const u = n / (PER - 1), z = (s * PER + n) * 3, c = (s * PER + n) * 4; if (A === B) { const a = r() * TAU, e = Math.acos(2 * r() - 1), R = .13; f.p[z] = A[0] + Math.sin(e) * Math.cos(a) * R; f.p[z + 1] = A[1] + Math.cos(e) * R; f.p[z + 2] = A[2] + Math.sin(e) * Math.sin(a) * R; f.c[c + 2] = -.010; f.c[c] = br * .5; } else { const h = Math.sin(u * Math.PI) * .9; f.p[z] = lerp(A[0], B[0], u); f.p[z + 1] = lerp(A[1], B[1], u) + h; f.p[z + 2] = lerp(A[2], B[2], u); f.c[c + 2] = .011; } f.c[c] = A === B ? .22 : br; f.c[c + 1] = am; f.c[c + 3] = u; }
    }
    return f;
  }

  // ---- One person's week: seven rings of 24 hours around a figure ---------------------------------------------------------------
  week(q, prev) { // q: hours a week {work, commute, unpaid}
    const f = prev || this.blank(); f.line = 0; f.flow = 0; f.view = Object.assign({ yaw: .3, pitch: .52, dist: 11.2, x: 0, y: .35, z: 0, fov: 30, wide: 1.2 }, prev && prev.view); const r = rng(31), work = q.work + q.commute, days = Math.min(5, Math.max(1, Math.ceil(q.work / 8 - .05))), perDay = work / days, NF = 24000;
    if (!prev) { this.fig = body(NF, r); } f.p.set(this.fig, 0); for (let i = 0; i < NF; i++) { f.c[i * 4] = .42; f.c[i * 4 + 1] = 0; f.c[i * 4 + 2] = -.010; f.c[i * 4 + 3] = 0; }
    const cells = 7 * 24, per = Math.floor((N - NF) / cells); let i = NF; for (let d = 0; d < 7; d++) for (let h = 0; h < 24; h++) {
      const on = d < days, ch = q.unpaid / 7; let kind = h < 7.7 ? 'rest' : 'free'; const mid = h + .5; if (mid > 7.7) { if (on && mid - 8 < perDay) kind = 'work'; else { const start = on ? 8 + perDay : 8.5; if (mid - start >= 0 && mid - start < ch + .5) kind = 'home'; else if (mid > 12 && mid < 13 || mid > 18 && mid < 19) kind = on && mid - 8 < perDay ? 'work' : 'rest'; } }
      const R = 1.35 + d * .33, a0 = h / 24 * TAU - Math.PI / 2, a1 = (h + .86) / 24 * TAU - Math.PI / 2, tall = { free: .30, work: .16, home: .08, rest: .03 }[kind], br = { free: 2.2, work: 2.0, home: .5, rest: .22 }[kind], am = kind === 'work' ? 1 : 0;
      for (let n = 0; n < per; n++, i++) { const a = lerp(a0, a1, r()), y = r() * tall, rr = R + (r() - .5) * .2, z = i * 3, c = i * 4; f.p[z] = Math.cos(a) * rr; f.p[z + 1] = y - .02; f.p[z + 2] = Math.sin(a) * rr; f.c[c] = br * (.5 + .5 * y / tall); f.c[c + 1] = am; f.c[c + 2] = -.010; f.c[c + 3] = r(); }
    }
    for (; i < N; i++) { f.p[i * 3 + 1] = -50; f.c[i * 4] = 0; } return f;
  }

  // ---- One home: everything it needs, how many hours that takes and how far away it happens -----------------------------------------
  home(rows, prev) { // rows: [{h: people hours, m: robot hours, far: 0..1}]
    const f = prev || this.blank(), r = rng(12); f.kind = 'home'; f.line = .3; f.flow = 1.1; f.view = Object.assign({ yaw: .5, pitch: .56, dist: 16.5, x: 0, y: .3, z: 0, fov: 30, wide: 1.25 }, prev && prev.view); const HN = 120, n0 = STR - HN, T = rows.reduce((a, q) => a + q.h + q.m, 0) || 1, full = Math.max(T, prev && prev.full || 0); f.full = full; if (!this.hut) this.hut = hut(HN * PER, rng(5)); f.p.set(this.hut); for (let i = 0; i < HN * PER; i++) { f.c[i * 4] = .30; f.c[i * 4 + 1] = i % 9 === 0 ? 1 : 0; f.c[i * 4 + 2] = -.009; f.c[i * 4 + 3] = 0; }
    f.nodes = []; let s = HN; const per = Math.floor(n0 / rows.length); rows.forEach((q, i) => {
      const a = i / rows.length * TAU + .2, R = 2.3 + 3.6 * q.far, x = Math.cos(a) * R, zz = Math.sin(a) * R; f.nodes.push([x, .1, zz]); const live = Math.min(per, Math.round((q.h + q.m) / full * n0 * 1.15) + 1), mach = q.m / Math.max(.01, q.h + q.m);
      for (let j = 0; j < per; j++, s++) { const on = j < live, bot = j < live * mach, spin = r() * TAU, wob = (r() - .5) * .5, H = .7 + R * .22 + r() * .5, rad = .12 + .34 * Math.sqrt(r()) * Math.sqrt((q.h + q.m) / 8); for (let n = 0; n < PER; n++) { const u = n / (PER - 1), k = Math.min(1, u / .62), z = (s * PER + n) * 3, c = (s * PER + n) * 4; if (u < .62) { const e = k * k * (3 - 2 * k); f.p[z] = x * (.12 + .88 * e) + Math.sin(k * Math.PI) * wob * -Math.sin(a); f.p[z + 1] = Math.sin(k * Math.PI) * H + .35 * (1 - e); f.p[z + 2] = zz * (.12 + .88 * e) + Math.sin(k * Math.PI) * wob * Math.cos(a); } else { const v = (u - .62) / .38 * TAU + spin; f.p[z] = x + Math.cos(v) * rad; f.p[z + 1] = .02 + .02 * j / per; f.p[z + 2] = zz + Math.sin(v) * rad; } f.c[c] = on ? (u < .62 ? .10 : .20) : 0; f.c[c + 1] = bot ? 0 : 1; f.c[c + 2] = bot ? .007 : .010; f.c[c + 3] = u; } }
    });
    for (; s < STR; s++) for (let n = 0; n < PER; n++) { f.p[(s * PER + n) * 3 + 1] = -50; f.c[(s * PER + n) * 4] = 0; } return f;
  }

  // ---- Dust in the shape of a town or the Earth, so that it can turn into the real scenes -------------------------------------------
  town(stage) { const f = this.blank(), r = rng(3); for (let i = 0; i < N; i++) { const k = r(), R = k < .3 ? Math.sqrt(r()) * 20 : [30, 40, 50, 60, 70][Math.floor(r() * 5)] + (r() - .5) * 6, a = r() * TAU; f.p[i * 3] = Math.cos(a) * R; f.p[i * 3 + 1] = r() * r() * (k < .3 ? 1 : 5); f.p[i * 3 + 2] = Math.sin(a) * R; f.c[i * 4] = .5; f.c[i * 4 + 1] = k < .3 && r() < .5 ? 1 : 0; f.c[i * 4 + 2] = -.010; } f.mat = () => stage.cam.matrixWorldInverse; f.dist = () => stage.view.dist; f.fov = () => stage.cam.fov; return f; }
  earth(globe) { const f = this.blank(), r = rng(8), P = globe.land.geometry.attributes.position, m = new THREE.Matrix4(); for (let i = 0; i < N; i++) { const j = P.count > N ? Math.floor(i * P.count / N) : i % P.count; f.p[i * 3] = P.getX(j); f.p[i * 3 + 1] = P.getY(j); f.p[i * 3 + 2] = P.getZ(j); f.c[i * 4] = .55; f.c[i * 4 + 1] = r() < .06 ? 1 : 0; f.c[i * 4 + 2] = -.010; } f.mat = () => m.multiplyMatrices(globe.cam.matrixWorldInverse, globe.root.matrixWorld); f.dist = () => globe.cam.position.length(); f.fov = () => globe.cam.fov; return f; }
}

// A standing figure, sampled from simple rounded parts.
function body(n, r) {
  const parts = [[[0, 1.66, 0], [0, 1.72, 0], .115, 1.2], [[0, 1.46, 0], [0, 1.56, 0], .055, .3], [[-.13, 1.36, 0], [.13, 1.36, 0], .105, 1.2], [[0, 1.02, 0], [0, 1.34, 0], .155, 2.4], [[-.07, .95, 0], [.07, .95, 0], .125, 1.1], [[-.235, 1.36, 0], [-.30, 1.06, .02], .052, .8], [[-.30, 1.06, .02], [-.31, .80, .09], .044, .7], [[.235, 1.36, 0], [.30, 1.06, .02], .052, .8], [[.30, 1.06, .02], [.31, .80, .09], .044, .7], [[-.10, .90, 0], [-.12, .50, .02], .082, 1.2], [[-.12, .50, .02], [-.13, .08, -.02], .058, 1], [[.10, .90, 0], [.12, .50, .02], .082, 1.2], [[.12, .50, .02], [.13, .08, -.02], .058, 1], [[-.13, .04, -.02], [-.14, .03, .13], .042, .3], [[.13, .04, -.02], [.14, .03, .13], .042, .3]], W = parts.reduce((a, q) => a + q[3], 0), o = new Float32Array(n * 3); let i = 0, acc = 0;
  for (const [A, B, R, w] of parts) { acc += w / W * n; for (; i < Math.min(n, Math.round(acc)); i++) { const t = r() * 1.3 - .15, k = clamp(t, 0, 1), e = Math.acos(2 * r() - 1), a = r() * TAU; const s = [Math.sin(e) * Math.cos(a), Math.cos(e), Math.sin(e) * Math.sin(a)]; for (let d = 0; d < 3; d++) o[i * 3 + d] = lerp(A[d], B[d], k) + s[d] * R * (d === 2 ? .8 : 1); } } return o;
}
// A small house: edges bright, walls thin.
function hut(n, r) {
  const w = .62, d = .5, h = .62, t = 1.08, E = [[[-w, 0, -d], [w, 0, -d]], [[-w, 0, d], [w, 0, d]], [[-w, 0, -d], [-w, 0, d]], [[w, 0, -d], [w, 0, d]], [[-w, h, -d], [w, h, -d]], [[-w, h, d], [w, h, d]], [[-w, 0, -d], [-w, h, -d]], [[w, 0, -d], [w, h, -d]], [[-w, 0, d], [-w, h, d]], [[w, 0, d], [w, h, d]], [[-w, t, 0], [w, t, 0]], [[-w, h, -d], [-w, t, 0]], [[-w, h, d], [-w, t, 0]], [[w, h, -d], [w, t, 0]], [[w, h, d], [w, t, 0]], [[-.1, 0, d], [-.1, .4, d]], [[.1, 0, d], [.1, .4, d]], [[-.1, .4, d], [.1, .4, d]]], o = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const k = r(); let p; if (k < .62) { const [A, B] = E[Math.floor(r() * E.length)], u = r(); p = [0, 1, 2].map(j => lerp(A[j], B[j], u) + (r() - .5) * .012); } else if (k < .85) { const s = r() < .5 ? -1 : 1, u = r(), v = r(); p = [lerp(-w, w, u), lerp(h, t, v), s * d * (1 - v)]; } else { const s = r() < .5 ? -1 : 1; p = r() < .5 ? [lerp(-w, w, r()), r() * h, s * d] : [s * w, r() * h, lerp(-d, d, r())]; } o.set(p, i * 3); } return o;
}
