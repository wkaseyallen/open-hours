// Glow and lens: everything is drawn into one picture first, then its bright parts are spread softly.
import * as THREE from 'three';
const V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post {
  constructor(r) {
    this.r = r; const o = (s) => ({ type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: !!s, samples: s });
    this.main = new THREE.WebGLRenderTarget(4, 4, o(4)); this.main.texture.colorSpace = THREE.SRGBColorSpace; this.main.isXRRenderTarget = true;
    this.a = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, o(0))); this.b = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, o(0)));
    this.scene = new THREE.Scene(); this.cam = new THREE.Camera(); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad); const M = (f, un) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: un, depthTest: false, depthWrite: false });
    this.blur = M('varying vec2 u;uniform sampler2D s;uniform vec2 d;uniform float cut;vec3 g(vec2 p){vec3 c=min(texture2D(s,p).rgb,vec3(3.));return c*smoothstep(cut,cut+.35,max(c.r,max(c.g,c.b))+(cut<=0.?1.:0.));}void main(){vec3 c=g(u)*.227;c+=(g(u+d*1.385)+g(u-d*1.385))*.316;c+=(g(u+d*3.23)+g(u-d*3.23))*.0702;gl_FragColor=vec4(c,1.);}', { s: { value: null }, d: { value: new THREE.Vector2() }, cut: { value: 0 } });
    this.mix = M('varying vec2 u;uniform sampler2D s,a,b;uniform float glow,lens;void main(){vec2 q=u-.5;float r=dot(q,q);vec2 o=q*r*lens;vec3 c=vec3(texture2D(s,u+o).r,texture2D(s,u).g,texture2D(s,u-o).b);c+=glow*(texture2D(a,u).rgb*.55+texture2D(b,u).rgb*.75);float m=max(c.r,max(c.g,c.b));float n=m<.6?m:.6+.4*(1.-exp(-(m-.6)/.42));vec3 e=c*(n/max(m,1e-4));c=mix(e,vec3(n),.42*smoothstep(1.4,7.,m));c*=1.-r*.55;float z=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);gl_FragColor=vec4(c+(z-.5)/255.,1.);}', { s: { value: null }, a: { value: null }, b: { value: null }, glow: { value: 1 }, lens: { value: .0012 } });
    this.on = true; this.cut = .34; this.soft = 1;
  }
  size(w, h) { const p = this.r.getPixelRatio(); w = Math.round(w * p); h = Math.round(h * p); if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.main.setSize(w, h); for (const t of this.a) t.setSize(w >> 2, h >> 2); for (const t of this.b) t.setSize(w >> 4, h >> 4); }
  // part of the picture to draw into, in CSS pixels from the top left
  view(x, y, w, h, cut) { const p = this.r.getPixelRatio(), t = this.main, H = this.h; t.viewport.set(x * p, H - (y + h) * p, w * p, h * p); t.scissor.copy(t.viewport); t.scissorTest = !!cut; }
  begin() { this.r.setRenderTarget(this.main); }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  end() {
    const R = this.r, B = this.blur, U = B.uniforms, go = (src, to, x, y, cut) => { U.s.value = src.texture; U.d.value.set(x, y); U.cut.value = cut; this.pass(B, to); }, ac = R.autoClear; R.autoClear = true;
    go(this.main, this.a[0], 4 / this.w, 0, this.cut); go(this.a[0], this.a[1], 0, 4 / this.h, 0); go(this.a[1], this.b[0], 16 / this.w, 0, 0); go(this.b[0], this.b[1], 0, 16 / this.h, 0); go(this.b[1], this.b[0], 28 / this.w, 0, 0); go(this.b[0], this.b[1], 0, 28 / this.h, 0);
    const m = this.mix.uniforms; m.glow.value *= this.soft; this.cut = .34; this.soft = 1; m.s.value = this.main.texture; m.a.value = this.a[1].texture; m.b.value = this.b[1].texture; this.pass(this.mix, null); R.autoClear = ac;
  }
}
