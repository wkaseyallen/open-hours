// The stage: one canvas. It holds the Earth, the web of work, the town, and the scenes made of points (a home's needs, a week, the mind).
import * as THREE from 'three';
import { Town, PAL } from './town.js';
import { Earth } from './earth.js';
import { Web } from './web.js';
import { Matter } from './matter.js';
import { Post } from './post.js';
import { Real } from './real.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), REAL = ['town', 'earth', 'web', 'real'];
export class Stage {
  constructor(canvas, o = {}) {
    this.cv = canvas; const R = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.film }); R.setPixelRatio(Math.min(o.ratio || 2, window.devicePixelRatio || 1)); R.toneMapping = THREE.NoToneMapping; R.shadowMap.enabled = false; R.setClearColor('#030507', 1); this.post = new Post(R); this.matter = new Matter();
    this.veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { a: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform float a;void main(){gl_FragColor=vec4(.0118,.0196,.0275,a);}' })); this.veil.frustumCulled = false; this.vs = new THREE.Scene(); this.vs.add(this.veil); this.vc = new THREE.Camera();
    this.town = new THREE.Scene(); this.sun = new THREE.DirectionalLight('#f4fafc', 2.3); this.sun.position.set(-60, 90, 40); this.town.add(this.sun, this.sun.target); this.hemi = new THREE.HemisphereLight('#dbe6eb', '#101518', 1.15); this.town.add(this.hemi);
    this.A = new Town('A'); this.B = null; this.town.add(this.A.group); this.cam = new THREE.PerspectiveCamera(26, 1, 1, 900); this.split = 0; this.tau = 3 * 1440 + 14 * 60; this.sec = 0; this.view = { yaw: .32, pitch: .62, dist: 168, x: 0, y: 0, z: 1 }; this.fix = null; this.now = null; this.k = 1; this.size();
  }
  addEarth(d) { this.earth = new Earth(d, this.r); return this.earth; }
  addReal() { return this.real || (this.real = new Real(this.r)); }
  addWeb(d) { this.web = new Web(d); return this.web; }
  two() { if (!this.B) { this.B = new Town('B'); this.town.add(this.B.group); } return this.B; }
  size(w, h) { w = w || this.cv.clientWidth || 800; h = h || this.cv.clientHeight || 600; this.w = w; this.h = h; this.r.setSize(w, h, false); this.post.size(w, h); }
  // go to another scene. Scenes made of points turn into each other; everything else passes through a short dark moment.
  show(name, f, secs = 0) {
    const M = this.matter, was = this.now; if (was === name && (REAL.includes(name) || f === M.B)) return;
    if (!was || !secs) { this.now = name; this.from = null; this.k = 1; if (!REAL.includes(name)) M.hold(f); return; }
    if (!REAL.includes(was) && !REAL.includes(name)) { M.go(f, Math.max(secs, 1.6)); this.now = name; this.from = null; this.k = 1; return; }
    this.from = was; this.now = name; this.k = 0; this.secs = Math.min(secs, 1.15); if (!REAL.includes(name)) M.hold(f);
  }
  get mode() { return this.now === 'town' ? 'town' : this.now === 'earth' ? 'earth' : this.now === 'web' ? 'web' : this.now === 'real' ? 'real' : 'matter'; }
  get moving() { return this.k < 1 || this.matter.k < 1; }
  light() { const hr = (this.tau % 1440) / 60; this.dark = clamp(hr < 12 ? (7.6 - hr) / 1.4 : (hr - 17.6) / 1.8, 0, 1); if (!this.bg) this.bg = this.town.background = new THREE.Color('#030507'); return this.dark; }
  spot(x, y, z) { const v = new THREE.Vector3(x, y, z).project(this.cam); return { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h }; }
  aim(cam, w, h, shift = 0) { const v = this.view, d = v.dist * Math.max(1, 1.18 / (w / h)); cam.aspect = w / h; cam.position.set(v.x + Math.sin(v.yaw) * Math.cos(v.pitch) * d, v.y + Math.sin(v.pitch) * d, v.z + Math.cos(v.yaw) * Math.cos(v.pitch) * d); cam.lookAt(v.x, v.y, v.z); cam.clearViewOffset(); if (shift) cam.setViewOffset(w, h, shift * w, 0, w, h); cam.updateProjectionMatrix(); }
  render(dt = 0) {
    this.sec += dt; const w = this.w, h = this.h, P = this.post, R = this.r; P.size(w, h); P.begin(); if (this.k < 1) this.k = Math.min(1, this.k + dt / this.secs);
    const k = this.k, half = k < .5 && this.from, name = half ? this.from : this.now; R.autoClear = true; if (name) this.draw(name, dt); const a = k < 1 ? 1 - Math.abs(k * 2 - 1) : 0; P.mix.uniforms.glow.value = 1 + 5 * a * a; const q = Math.max(0, (a - .55) / .45); if (q > .002) { this.veil.material.uniforms.a.value = Math.min(1, q * 1.05); R.autoClear = false; R.render(this.vs, this.vc); R.autoClear = true; } P.end();
  }
  draw(name, dt) {
    const R = this.r, w = this.w, h = this.h; if (name === 'earth') return this.earth.render(this, dt); if (name === 'web') return this.web.render(this, dt); if (name === 'real') return this.real.render(this, dt);
    if (name !== 'town') { this.matter.draw(R, w, h, dt, this.mshift || 0, this.mshiftY || 0, 1); return; }
    const dark = this.light();
    if (this.split > 0 && this.B) { // left: B (today's rules), right: A (the plan)
      const x = Math.round(w * this.split), pr = 1, V = (a, b, c, d) => { this.post.view(a, b, c, d, true); }; const side = (T, O, a, ww) => { T.tick(this.tau, this.sec, dark); O.group.visible = false; T.group.visible = true; this.aim(this.cam, ww, h); V(a, 0, ww, h); R.setRenderTarget(this.post.main); R.render(this.town, this.cam); }; side(this.B, this.A, 0, x); side(this.A, this.B, x, w - x); this.post.view(0, 0, w, h, false); return;
    }
    this.A.group.visible = true; if (this.B) this.B.group.visible = false; this.A.tick(this.tau, this.sec, dark); this.aim(this.cam, w, h, this.shift || 0); R.render(this.town, this.cam);
  }
}
