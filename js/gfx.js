// Görüntü altyapısı: çizici, yüzey dokuları (hepsi kodla üretilir), sis, gökyüzü, ekran efektleri, parçacıklar.
const V3 = THREE.Vector3;
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;

const SUN_DIR = new V3(-0.62, 0.5, 0.45).normalize();   // gölge yönü
const SUN_VIS = new V3(-0.62, 0.24, 0.45).normalize();  // gökte görünen güneş
const glv = v => `vec3(${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)})`;
// Tek okumada 3B gürültü veren doku (yarım hassasiyetli, yumuşak geçişli)
const noiseTex = (() => {
  const n = 256, v = new Float32Array(n * n), d = new Uint16Array(n * n * 4), F = new Float32Array(1), I = new Uint32Array(F.buffer);
  const hf = x => { if (x < 6.2e-5) return 0; F[0] = x; return ((I[0] >> 13) - 0x1c000) & 0x7fff; };
  for (let i = 0; i < v.length; i++) v[i] = Math.random();
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const j = (y * n + x) * 4; d[j] = hf(v[y * n + x]); d[j + 1] = hf(v[((y + 17) % n) * n + (x + 37) % n]); d[j + 3] = 0x3c00; }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.HalfFloatType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();
const U = { uT: { value: 0 }, uP: { value: new V3() }, uF: { value: new V3(0, 1, 3) }, uN: { value: noiseTex } };

// ---- güneşe doğru ısınan, çukurlarda koyulaşan sis ----
const FOG_FN = `
const vec3 AIR=vec3(${MAP.air.map(v => v.toFixed(3)).join()});
vec3 fogTint(vec3 dir){ float s=max(dot(normalize(dir),${glv(SUN_VIS)}),0.); return mix(vec3(.66,.52,.62),vec3(.93,.64,.43),clamp(pow(s,2.)*.85+.16,0.,1.))*(1.-.72*fogColor.r)*mix(AIR,vec3(1.05,.42,.5),fogColor.r)+vec3(.08,.05,.01)*pow(s,24.); }`; // fogColor.r: kızıl gecenin gücü (0-1)
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogDir;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogDir=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
uniform vec3 fogColor; uniform float fogNear; uniform float fogFar; varying vec3 vFogDir;${FOG_FN}
#endif`;
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
{ float fd=length(vFogDir), wy=cameraPosition.y+vFogDir.y; float ff=smoothstep(fogNear,fogFar,fd);
ff=max(ff,(1.-exp(-fd*.014))*smoothstep(9.,-6.,wy)*.55); gl_FragColor.rgb=mix(gl_FragColor.rgb,fogTint(vFogDir),ff); }
#endif`;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x000000, 30, 215);
const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 700);
camera.rotation.order = 'YXZ';
scene.add(camera);

// ---- yüzeyler ----
const NOISE = `
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
uniform sampler2D uN;
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 q=texture2D(uN,(i.xy+vec2(37.,17.)*i.z+f.xy+.5)/256.).rg;return mix(q.x,q.y,f.z);}
float fb(vec3 p){return n3(p)*.52+n3(p*2.1+7.)*.3+n3(p*4.3+3.)*.18;}`;
const SURFACE = `${NOISE}
uniform float uT; uniform vec3 uF; varying vec3 vLP; varying vec3 vWP; varying vec3 vWN;
#ifdef K_MULTI
varying float vK;
#endif
vec2 cobble(vec2 p){ vec2 n=floor(p),f=fract(p); float a=8.,b=8.,id=0.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j));vec2 o=vec2(h1(n+g+.5),h1(n+g+17.5))*.75+.12;float d=length(g+o-f);if(d<a){b=a;a=d;id=h1(n+g+3.5);}else if(d<b)b=d;} return vec2(b-a,id); }
vec3 bumpN(vec3 sp,vec3 n,float h){ vec3 a=dFdx(sp),b=dFdy(sp),r1=cross(b,n),r2=cross(n,a); float d=dot(a,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*n-g+1e-12*n); }
float surf(inout vec3 c,float dist,inout float gloss){

#ifdef K_MULTI
 if(dist>42.){ gloss=(vK>.5&&vK<1.5)?1.:0.; c*=.88; return 0.; }
#endif
 vec3 p=vLP,w=vWP,an=abs(vWN); float fade=1.-smoothstep(12.,60.,dist),h=0.; vec2 side=an.x>an.z?w.zy:w.xy;
#ifdef K_STONE
 vec2 q=(an.y>.65?w.xz:side)*vec2(1.05,2.1); float r=floor(q.y); q.x+=.5*mod(r,2.)+h1(vec2(r,3.))*.3; vec2 id=vec2(floor(q.x),r),f=fract(q),e=min(f,1.-f)/vec2(1.05,2.1);
 float m=smoothstep(.0,.045,min(e.x,e.y)+(n3(w*9.)-.5)*.02),rr=h1(id+.5),n=fb(w*2.3);
 c*=mix(1.,mix(.52,1.,m),fade)*(.78+.34*rr)*(.72+.5*n); c=mix(c,c*vec3(1.1,.97,.85),h1(id+9.));
 c=mix(c,vec3(.27,.33,.15)*(.6+.8*n),smoothstep(2.6,0.,w.y)*smoothstep(.42,.62,fb(w*.8+5.))*.75); h=(m*.03+n*.02+rr*.012)*fade;
#endif
#ifdef K_WOOD
 float g=n3(p*vec3(17.,1.4,17.)),k=n3(p*vec3(60.,3.,60.)); c*=.55+.55*g+.25*k; h=(g*.012+k*.004)*fade;
#endif
#ifdef K_PLASTER
 float f=fb(w*1.7),f2=fb(w*9.); c*=(.8+.3*f)*(.93+.14*f2); c*=mix(vec3(.62,.58,.5),vec3(1.),smoothstep(0.,1.3,w.y+f*.6)); h=f2*.012*fade;
#endif
#ifdef K_ROOF
 vec2 q=vec2((an.x>an.z?w.z:w.x)*2.4,w.y*3.1); float r=floor(q.y); q.x+=.5*mod(r,2.); vec2 id=vec2(floor(q.x),r),f=fract(q); float rr=h1(id+.5);
 float ed=smoothstep(0.,.1,min(f.x,1.-f.x)); c*=mix(1.,mix(.5,1.,smoothstep(0.,.3,1.-f.y+.02))*mix(.65,1.,ed),fade)*(.74+.42*rr)*(.8+.35*fb(w*2.)); h=((1.-f.y)*.05+ed*.012+rr*.015)*fade;
#endif
#ifdef K_GROUND
 vec3 g=vec3(w.xz,0.); float n=fb(g*.55),n2=fb(g*3.7),n4=n3(g*17.); c*=(.72+.34*n+.22*n2)*mix(1.,.84+.3*n4,fade); h=(n2*.06+n4*.003)*fade*fade;
 float st=smoothstep(.86,.66,vWN.y+.1*n2); if(st>.01){ vec3 rk=vec3(.46,.38,.37)*(.55+.8*fb(vec3(w.x*.25,w.y*.9,w.z*.25))); c=mix(c,rk,st); }
 if(w.y>20.) c=mix(c,vec3(.95,.88,.9),smoothstep(33.,40.,w.y+n*9.)*smoothstep(.5,.72,vWN.y+n2*.15));
 float mr=max(abs(w.x),abs(w.z)),mm=step(mr,${(MAP.pk ? -1 : TOWN + 0.5).toFixed(1)})*max(smoothstep(3.5,3.,min(abs(w.x),abs(w.z))+n2*.8),smoothstep(12.,11.2,length(w.xz)+n2*1.2));
 if(mm>.01){ vec2 cb=cobble(w.xz*1.75); float e=smoothstep(.03,.2,cb.x); vec3 cc=mix(vec3(.30,.25,.21),vec3(.60,.53,.48)*(.7+.5*cb.y)*(.75+.4*n2),mix(.75,e,fade)); c=mix(c,cc,mm); h=mix(h,e*.05*fade,mm); }
#endif
#ifdef K_LEAF
 float n=fb(p*4.2),k=n3(p*15.); c*=(.5+.72*n)*(.72+.55*k); h=(n*.1+k*.03)*fade;
#endif
#ifdef K_ROCK
 float n=fb(w*1.5),k=fb(w*6.); c*=(.5+.62*n)*(.72+.5*k); c=mix(c,vec3(.32,.37,.16)*(.6+.7*k),smoothstep(.45,.85,vWN.y+(n-.5)*.9)*.75); h=(n*.09+k*.03)*fade;
#endif
#ifdef K_CLOTH
 float f=fb(p*3.),v=sin(p.x*90.)*sin(p.y*90.); c*=.75+.4*f+.06*v*fade; h=f*.01;
#endif
#ifdef K_METAL
 float f=n3(p*vec3(40.,5.,40.)); c*=.72+.45*f; gloss=.8;
#endif
#ifdef K_MULTI
 if(vK>6.5&&vK<7.5){ vec2 q=vec2(atan(p.x,p.y)*2.228,p.z*3.6+p.y*.9); float r=floor(q.y); q.x+=.5*mod(r,2.); vec2 f=fract(q); float e=length(vec2(f.x-.5,f.y*.75)),b=smoothstep(.66,.3,e); c*=mix(.42,1.12,mix(.75,b,fade))*(.75+.5*fb(p*2.4))*(.85+.3*h1(vec2(floor(q.x),r))); h=b*.05*fade; gloss=.35; }
 else if(vK<.5){ float f=fb(p*7.); c*=.7+.45*f+.05*sin(p.x*170.)*sin(p.y*170.)*smoothstep(3.,1.,dist); h=f*.012; }
 else if(vK<1.5){ float f=n3(p*vec3(34.,6.,34.)),s=fb(p*9.); c*=.62+.42*f+.16*s; gloss=1.; h=f*.002; }
 else if(vK<2.5){ c*=.88+.2*fb(p*12.); gloss=.08; }
 else if(vK<3.5){ float f=n3(p*vec3(42.,42.,9.)),q=fb(p*5.); c*=(.5+.62*f)*(.7+.55*q); h=f*.014; }
 else if(vK<4.5){ float f=fb(p*3.5),q=fb(p*11.),cr=smoothstep(.035,.0,abs(fb(p*2.6+4.)-.5)); c*=(.5+.65*f)*(.7+.5*q)*(1.-.6*cr); h=f*.06+q*.02-cr*.03; }
 else if(vK<5.5){ float f=n3(p*vec3(60.,5.,60.)),q=n3(p*vec3(18.,3.,18.)); c*=.5+.5*f+.35*q; h=f*.005; gloss=.12; }
 else if(vK<6.5){ float f=fb(p*13.),q=fb(p*4.); c*=(.55+.5*f)*(.7+.5*q); h=f*.008; gloss=.05; }
#endif
#ifdef K_SKIN
 c*=.88+.2*fb(p*12.);
#endif
 return h;
}`;
function hook(s) {
  s.uniforms.uT = U.uT; s.uniforms.uN = U.uN; s.uniforms.uF = U.uF; if (this.userData.leg) { s.uniforms.uLeg = this.userData.leg; s.uniforms.uWind = this.userData.wind; }
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
uniform float uT; varying vec3 vLP; varying vec3 vWP; varying vec3 vWN;
#ifdef K_MULTI
attribute float aK; varying float vK;
#endif
#ifdef SKIRT
uniform vec4 uLeg; uniform float uWind;
#endif`).replace('#include <begin_vertex>', `#include <begin_vertex>
mat4 im=modelMatrix;
#ifdef USE_INSTANCING
im=modelMatrix*instanceMatrix;
#endif
#ifdef FLAG
{ float fx=position.x+1.2; transformed.z+=(sin(position.x*3.1-uT*5.5)*.13+sin(position.x*5.3+position.y*2.-uT*8.)*.04)*fx; transformed.y-=fx*fx*.035; }
#endif
#ifdef SKIRT
{ // kumaş bacakları izler: önü öndeki, arkası arkadaki bacağa göre açılır. uLeg: sol ve sağ kalça, sol ve sağ diz açısı
 float d=max(.9-position.y,0.),a=min(d,.43),b=max(d-.43,0.); float zl=-(a*sin(uLeg.x)+b*sin(uLeg.x+uLeg.z)),zr=-(a*sin(uLeg.y)+b*sin(uLeg.y+uLeg.w));
 float own=mix(zl,zr,smoothstep(-.1,.1,position.x)); float dz=mix(mix(own,min(zl,zr),.65),mix(own,max(zl,zr),.65),smoothstep(-.07,.07,position.z)); transformed.z+=dz; transformed.y+=abs(dz)*.2;
 float wk=uWind*smoothstep(.2,.8,d); transformed.xz*=1.-.52*wk; transformed.y-=.1*wk; transformed.z+=sin(uT*13.+position.y*11.+position.x*9.)*.022*wk; }
#endif
#ifdef CAPE
{ float cy=max(-position.y,0.); transformed.z-=(sin(uT*2.6+cy*4.5+position.x*3.)*.035+sin(uT*4.3-cy*3.+position.x*7.)*.018)*cy; transformed.x+=sin(uT*1.9+cy*3.)*.02*cy; }
#endif
vLP=position; vWP=(im*vec4(position,1.)).xyz; vWN=normalize(mat3(im)*normal);
#ifdef WIND
{ float a=max(position.y-1.,0.); float g=sin(uT*1.3+vWP.x*.11+vWP.z*.09)+.45*sin(uT*3.3+vWP.x*.5+position.y); transformed.x+=g*a*.018; transformed.z+=g*a*.011; transformed+=normal*sin(uT*5.+position.x*7.+position.z*5.)*.012; }
#endif
#ifdef K_MULTI
vK=aK;
#endif`);
  s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n#define SUNV ' + glv(SUN_VIS) + '\n' + SURFACE)
    .replace('#include <color_fragment>', `#include <color_fragment>
#if defined(K_LEAF) && defined(WIND)
{ float cd=(uF.z-3.)/1.1; if(cd>.6){ float k=smoothstep(cd+.6,cd+2.6,length(vViewPosition)); if(k<.99&&k<=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))) discard; } }
#endif
float gls=0.; vec3 base0=diffuseColor.rgb; float srfH=surf(diffuseColor.rgb,length(vViewPosition),gls);`)
    .replace('#include <specularmap_fragment>', 'float specularStrength=gls;')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
normal=bumpN(-vViewPosition,normal,srfH);
#ifdef GLOWM
totalEmissiveRadiance*=(vK>.5&&vK<1.5)?.35+1.5*smoothstep(.38,.72,fb(vec3(vLP.xz*13.,vLP.y*6.-uT*1.5))):0.;
#endif`)
    .replace('#include <tonemapping_fragment>', `{ float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.5);
#if defined(K_MULTI)
 gl_FragColor.rgb+=rim*vec3(.34,.24,.26)*(.35+gls*.6);
 if(vK>.5&&vK<1.5){ vec3 wr=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix); float y=wr.y*.5+.5;
  vec3 e=mix(vec3(.24,.17,.15),mix(vec3(1.05,.74,.52),vec3(.42,.46,.72),smoothstep(.52,.86,y)),smoothstep(.40,.53,y)); e+=vec3(1.5,1.15,.75)*pow(max(dot(wr,SUNV),0.),22.);
  gl_FragColor.rgb=gl_FragColor.rgb*.6+e*(base0*.62+.05); }
#elif defined(K_LEAF)
 gl_FragColor.rgb+=rim*base0*.35;
#endif
#ifdef K_MULTI
 if(vK>8.5) gl_FragColor.rgb=base0*(1.15+.25*sin(uT*4.+vLP.y*9.));
#ifdef GLINT
 if(vK>.5&&vK<1.5) gl_FragColor.rgb+=vec3(1.,.84,.55)*smoothstep(.05,0.,abs(fract(vLP.y*.6+vLP.x*.6-uT*.3)-.5))*.95;
#endif
#endif
}
#include <tonemapping_fragment>`);
}
// kind: stone wood plaster roof ground leaf rock cloth metal skin multi
function newMat(color, extra = {}, kind = 'cloth', ...flags) {
  const m = new THREE.MeshPhongMaterial({ color, flatShading: true, shininess: 38, specular: 0x9a8878, ...extra });
  m.defines = { ['K_' + kind.toUpperCase()]: 1 };
  for (const f of flags) m.defines[f] = 1;
  m.onBeforeCompile = hook;
  return m;
}
// Renk koduna göre yüzey türü
const KIND = { 0x9a8c80: 'stone', 0x776a63: 'stone', 0x7f7a72: 'stone', 0x8d877c: 'rock', 0x5f5650: 'rock', 0x6a4630: 'wood', 0x4a3324: 'wood', 0x5a3c28: 'wood', 0x7a5436: 'wood', 0xc9ab83: 'plaster', 0x8a4a34: 'roof', 0x7a4032: 'roof', 0x94543a: 'roof', 0x5a5560: 'roof', 0x3b3a40: 'metal', 0x9aa0a8: 'metal', 0x2a2228: 'wood' };
const mats = {}, mat = c => mats[c] || (mats[c] = newMat(c, {}, KIND[c] || 'cloth'));
const glowMat = color => new THREE.MeshBasicMaterial({ color });

function add(parent, geo, material, x = 0, y = 0, z = 0, cast = true) {
  const m = new THREE.Mesh(geo, typeof material === 'number' ? mat(material) : material);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true;
  parent.add(m);
  return m;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (a, b, h, n = 9, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);
const cone = (r, h, n = 9) => new THREE.ConeGeometry(r, h, n);
const ball = (r, a = 10, b = 7) => new THREE.SphereGeometry(r, a, b);

// Parça listesini tek geometride birleştirir: { g, c: renk ya da (x,y,z)=>çarpan, k: malzeme no, p, r, s }
// yumusak: geometrinin kendi normallerini korur (silindir ve küreler pürüzsüz görünür)
function bake(list, yumusak = false) {
  const pos = [], nor = [], col = [], kind = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), c = new THREE.Color(), v = new V3();
  for (const e of list) {
    const g = (e.g.index ? e.g.toNonIndexed() : e.g.clone());
    M.compose(new V3(...(e.p || [0, 0, 0])), Q.setFromEuler(new THREE.Euler(...(e.r || [0, 0, 0]))), new V3(...(e.s || [1, 1, 1])));
    if (e.m) M.premultiply(e.m);
    g.applyMatrix4(M); if (!yumusak || !g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); pos.push(v.x, v.y, v.z); nor.push(n.getX(i), n.getY(i), n.getZ(i));
      c.set(e.c === undefined ? 0xffffff : e.c); const f = e.f ? e.f(v.x, v.y, v.z) : 1; col.push(c.r * f, c.g * f, c.b * f); kind.push(e.k || 0);
    }
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); o.setAttribute('aK', new THREE.Float32BufferAttribute(kind, 1));
  return o;
}
// Duran nesneleri malzeme başına tek çizime indirir. userData.dyn olanlara dokunmaz.
function bakeStatic(root) {
  root.updateMatrixWorld(true);
  const by = new Map(), gone = [];
  (function walk(o) { if (o.userData.dyn) return; if (o.isMesh) { const k = o.material; if (!by.has(k)) by.set(k, []); by.get(k).push({ g: o.geometry, m: o.matrixWorld.clone() }); gone.push(o); } o.children.forEach(walk); })(root);
  gone.forEach(o => o.children.length ? 0 : o.parent.remove(o)); gone.forEach(o => o.parent && o.parent.remove(o));
  by.forEach((l, m) => { const e = new THREE.Mesh(bake(l), m); e.castShadow = !m.isMeshBasicMaterial; e.receiveShadow = true; scene.add(e); });
}

// ---- gökyüzü ----
const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 20), new THREE.ShaderMaterial({
  uniforms: { uT: U.uT, uN: U.uN, fogColor: { value: scene.fog.color } }, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform float uT; uniform vec3 fogColor; varying vec3 d;${NOISE}${FOG_FN}
  float cl(vec2 p){ vec3 q=vec3(p,uT*.012); return n3(q)*.5+n3(q*2.07+3.)*.26+n3(q*4.3+9.)*.14+n3(q*9.1)*.07+n3(q*18.7)*.035; }
  void main(){ vec3 r=normalize(d); float y=max(r.y,0.),s=max(dot(r,${glv(SUN_VIS)}),0.);
   vec3 c=mix(fogTint(r),mix(vec3(.60,.42,.56)*AIR,vec3(.30,.05,.07),fogColor.r),smoothstep(0.,.2,y)); c=mix(c,mix(vec3(.30,.32,.56)*AIR,vec3(.15,.025,.06),fogColor.r),smoothstep(.13,.45,y)); c=mix(c,mix(vec3(.11,.14,.33)*AIR,vec3(.04,.01,.035),fogColor.r),smoothstep(.4,1.,y));
   c+=vec3(.9,.45,.16)*pow(s,8.)*.2+vec3(1.,.75,.4)*pow(s,90.)*.35;
   vec2 st=floor(r.xz/(r.y+.4)*190.); c+=step(.9965,h1(st))*smoothstep(.45,.8,y)*(.35+.3*sin(uT*2.+h1(st+3.)*40.));
   if(r.y>.015){ vec2 u=r.xz/(r.y+.16)*1.35+vec2(uT*.006,0.); float a=cl(u),b=cl(u+${`vec2(${(SUN_VIS.x * 0.22).toFixed(3)},${(SUN_VIS.z * 0.22).toFixed(3)})`});
    float k=smoothstep(.47,.72,a)*smoothstep(.015,.14,r.y),l=clamp((a-b)*3.4+.45,0.,1.); vec3 cc=mix(vec3(.38,.27,.42),mix(vec3(1.,.66,.52),vec3(1.,.86,.62),s),l); cc+=vec3(1.,.55,.25)*pow(s,10.)*.18; cc*=mix(vec3(1.),vec3(.62,.16,.15),fogColor.r); c=mix(c,cc,k*.88); }
   c=mix(c,mix(vec3(1.,.95,.78)*1.2,vec3(1.1,.26,.14),fogColor.r),smoothstep(mix(.9985,.9955,fogColor.r),mix(.9991,.9961,fogColor.r),s)); gl_FragColor=vec4(c,1.); }`,
}));
sky.renderOrder = -5; sky.frustumCulled = false; scene.add(sky);

// ---- ışıklar ----
scene.add(new THREE.HemisphereLight(0xa9b4e6, 0x8a5f46, 0.86));
const sun = new THREE.DirectionalLight(0xffc48c, 1.18);
sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536);
Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 190 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 1.6;
scene.add(sun, sun.target);
const lamps = [0, 1].map(() => { const l = new THREE.PointLight(0xff8a3a, 0, 17, 1.6); scene.add(l); return l; });
const spell = new THREE.PointLight(0xffffff, 0, 15, 1.5); scene.add(spell);
function flash(p, color, power = 2.2) { power *= 0.45; spell.position.copy(p); spell.position.y += 0.6; spell.color.set(color); spell.intensity = Math.max(spell.intensity, power); }

// ---- ışıma dokusu ----
function canvasTex(size, draw) { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); return new THREE.CanvasTexture(c); }
const glowTex = canvasTex(128, (c, n) => { const g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.6)'); g.addColorStop(0.45, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, n, n); });
const ringTex = canvasTex(256, (c, n) => {
  const g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, 'rgba(255,255,255,.05)'); g.addColorStop(0.7, 'rgba(255,255,255,.12)'); g.addColorStop(0.88, 'rgba(255,255,255,.95)'); g.addColorStop(0.93, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, n, n);
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.translate(n / 2, n / 2); c.beginPath(); c.arc(0, 0, n * 0.36, 0, 7); c.stroke();
  for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(0, -n * 0.36); c.lineTo(n * 0.03, -n * 0.4); c.lineTo(0, -n * 0.43); c.lineTo(-n * 0.03, -n * 0.4); c.closePath(); c.stroke(); }
});
function glow(color, size, opacity = 1) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, opacity, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); return s; }

// ---- parçacıklar: hepsi tek çizim ----
const PMAX = 2400, parts = [], pGeo = new THREE.BufferGeometry(), pPos = new Float32Array(PMAX * 3), pCol = new Float32Array(PMAX * 3), pDat = new Float32Array(PMAX * 3);
for (const [n, a] of [['position', pPos], ['aC', pCol], ['aD', pDat]]) { const b = new THREE.BufferAttribute(a, 3); b.setUsage(THREE.DynamicDrawUsage); pGeo.setAttribute(n, b); }
const pMat = new THREE.ShaderMaterial({
  uniforms: { uH: { value: 700 } }, transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: 'attribute vec3 aC,aD; uniform float uH; varying vec3 c,k; void main(){ c=aC; k=aD; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(aD.x*uH/max(-m.z,.1),uH*.5); }',
  fragmentShader: 'varying vec3 c,k; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=k.z>.5?pow(max(1.-r,0.),1.7):smoothstep(1.,.55,r); a*=k.y; gl_FragColor=vec4(c*a*(k.z>.5?1.6:1.),k.z>.5?0.:a); }',
});
const pMesh = new THREE.Points(pGeo, pMat); pMesh.frustumCulled = false; pMesh.renderOrder = 5; scene.add(pMesh);
const pc = new THREE.Color();
// o: { life, size, end (son boy çarpanı), g (yerçekimi), drag, add, a }
function emit(x, y, z, vx, vy, vz, color, o) {
  if (parts.length >= PMAX) parts.shift();
  pc.set(color); parts.push({ x, y, z, vx, vy, vz, r: pc.r, gr: pc.g, b: pc.b, t: 0, life: 0.6, size: 0.1, end: 0, g: 0, drag: 0, add: 1, a: 1, ...o });
}
function updateParticles(dt) {
  let n = 0;
  for (let i = 0; i < parts.length; i++) {
    const q = parts[i]; q.t += dt; if (q.t >= q.life) continue;
    const d = Math.max(0, 1 - q.drag * dt), k = q.t / q.life; q.vx *= d; q.vz *= d; q.vy = q.vy * d - q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
    const j = n * 3; pPos[j] = q.x; pPos[j + 1] = q.y; pPos[j + 2] = q.z; pCol[j] = q.r; pCol[j + 1] = q.gr; pCol[j + 2] = q.b;
    pDat[j] = q.size * (1 + (q.end - 1) * k); pDat[j + 1] = q.a * Math.min(1, k * 8) * (1 - k * k); pDat[j + 2] = q.add; parts[n++] = q;
  }
  parts.length = n; pGeo.setDrawRange(0, n);
  for (const a of ['position', 'aC', 'aD']) pGeo.attributes[a].needsUpdate = true;
}

// ---- ekran efektleri: parlama, güneş huzmesi, renk, köşe karartma ----
const post = { on: true, rays: true, ok: renderer.capabilities.isWebGL2 };
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), quadScene = new THREE.Scene(), quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
quad.frustumCulled = false; quadScene.add(quad);
const pass = (uniforms, frag) => new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 u;' + frag });
const tx = () => ({ value: null });
const uS = { value: new THREE.Vector4(1, 1, 1, 1) }; // xy: kullanılan oran, zw: son geçerli nokta
const pBright = pass({ t: tx(), uS, px: { value: new THREE.Vector2() } }, 'uniform sampler2D t; uniform vec4 uS; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.); c+=texture2D(t,min(u*uS.xy+o*px,uS.zw)).rgb; } c*=.25; float m=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.80,1.02,m),1.); }');
const pBlur = pass({ t: tx(), dir: { value: new THREE.Vector2() } }, 'uniform sampler2D t; uniform vec2 dir; void main(){ vec3 c=texture2D(t,u).rgb*.227; c+=(texture2D(t,u+dir*1.385).rgb+texture2D(t,u-dir*1.385).rgb)*.316; c+=(texture2D(t,u+dir*3.231).rgb+texture2D(t,u-dir*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }');
const pRays = pass({ t: tx(), sun: { value: new THREE.Vector2() } }, 'uniform sampler2D t; uniform vec2 sun; void main(){ vec2 s=(sun-u)/26.*.9,p=u; vec3 c=vec3(0.); float w=1.; for(int i=0;i<26;i++){ p+=s; c+=texture2D(t,clamp(p,0.,1.)).rgb*w; w*=.94; } gl_FragColor=vec4(c/13.,1.); }');
const pFinal = pass({ uS, px: pBright.uniforms.px, aa: { value: 1 }, t: tx(), b1: tx(), b2: tx(), ry: tx(), k: { value: 0 }, uT: U.uT }, `uniform sampler2D t,b1,b2,ry; uniform float k,uT,aa; uniform vec4 uS; uniform vec2 px;
 vec3 T(vec2 p){ return texture2D(t,min(p,uS.zw)).rgb; }
 float L(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
 vec3 smoothEdge(vec2 p){ // kenar yumuşatma: MSAA'dan çok daha ucuz
  vec3 m=T(p); if(aa<.5) return m; float a=L(T(p+vec2(-1.,-1.)*px)),b=L(T(p+vec2(1.,-1.)*px)),c=L(T(p+vec2(-1.,1.)*px)),d=L(T(p+px)),l=L(m),lo=min(l,min(min(a,b),min(c,d))),hi=max(l,max(max(a,b),max(c,d)));
  if(hi-lo<max(.035,hi*.1)) return m;
  vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); g=clamp(g/(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03,.008)),-6.,6.)*px;
  vec3 A=.5*(T(p-g*.1667)+T(p+g*.1667)),B=A*.5+.25*(T(p-g*.5)+T(p+g*.5)); float n=L(B); return n<lo||n>hi?A:B; }
 void main(){
  vec3 c=smoothEdge(u*uS.xy); c+=texture2D(b1,u).rgb*.32+texture2D(b2,u).rgb*.42+texture2D(ry,u).rgb*vec3(1.,.72,.42)*k;
  c=mix(c,c*c*(3.-2.*min(c,1.)),.38); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.03); c=mix(c,c*vec3(.90,.94,1.14),(1.-smoothstep(0.,.45,l))*.55); c*=mix(vec3(1.),vec3(1.05,1.01,.94),smoothstep(.4,.9,l));
  vec2 v=u-.5; c*=1.-dot(v,v)*.62; c+=(fract(sin(dot(gl_FragCoord.xy+uT,vec2(12.9898,78.233)))*43758.5453)-.5)*.014; gl_FragColor=vec4(c,1.); }`);
let rt = null;
function makeTargets() {
  if (rt) Object.values(rt).forEach(r => r.dispose()); rt = null;
  if (!post.ok || !post.on) return;
  const s = renderer.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(4, s.x), h = Math.max(4, s.y), o = { depthBuffer: false, stencilBuffer: false }, small = d => new THREE.WebGLRenderTarget(Math.ceil(w / d), Math.ceil(h / d), o);
  const mo = { stencilBuffer: true }; // stencil açıkken derinlik 24 bit olur, uzakta titreme kalmaz
  const main = quality.level ? new THREE.WebGLRenderTarget(w, h, mo) : new THREE.WebGLMultisampleRenderTarget(w, h, mo); if (!quality.level) main.samples = 2;
  pFinal.uniforms.aa.value = 1;
  rt = { main, a: small(3), a2: small(3), b: small(9), b2: small(9), r: small(4) };
}
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  pMat.uniforms.uH.value = h * renderer.getPixelRatio() / (2 * Math.tan(camera.fov * Math.PI / 360));
  makeTargets();
}
addEventListener('resize', resize);
function blit(m, target) { quad.material = m; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); }
const sv = new V3(), cd = new V3();
function renderFrame() {
  if (!rt) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
  { const M = rt.main, w = Math.round(M.width * dyn.s), h = Math.round(M.height * dyn.s); M.viewport.set(0, 0, w, h); M.scissor.set(0, 0, w, h); M.scissorTest = dyn.s < 1; uS.value.set(w / M.width, h / M.height, (w - 0.5) / M.width, (h - 0.5) / M.height); pMat.uniforms.uH.value = h / (2 * Math.tan(camera.fov * Math.PI / 360)); }
  renderer.setRenderTarget(rt.main); renderer.render(scene, camera); renderFrame.calls = renderer.info.render.calls; renderFrame.tris = renderer.info.render.triangles;
  pBright.uniforms.t.value = rt.main.texture; pBright.uniforms.px.value.set(1 / rt.main.width, 1 / rt.main.height); blit(pBright, rt.a);
  const blur = (from, to, x, y) => { pBlur.uniforms.t.value = from.texture; pBlur.uniforms.dir.value.set(x / to.width, y / to.height); blit(pBlur, to); };
  blur(rt.a, rt.a2, 1, 0); blur(rt.a2, rt.a, 0, 1); blur(rt.a, rt.b, 1, 0); blur(rt.b, rt.b2, 0, 1); blur(rt.b2, rt.b, 1.8, 0); blur(rt.b, rt.b2, 0, 1.8);
  let k = 0;
  if (post.rays) {
    const f = camera.getWorldDirection(cd).dot(SUN_VIS); k = clamp((f - 0.35) * 1.6, 0, 1) * 0.2;
    if (k > 0.01) { sv.copy(camera.position).addScaledVector(SUN_VIS, 400).project(camera); pRays.uniforms.sun.value.set(sv.x / 2 + 0.5, sv.y / 2 + 0.5); pRays.uniforms.t.value = rt.a.texture; blit(pRays, rt.r); }
  }
  const q = pFinal.uniforms; q.t.value = rt.main.texture; q.b1.value = rt.a.texture; q.b2.value = rt.b2.texture; q.ry.value = rt.r.texture; q.k.value = k; blit(pFinal, null);
}

// ---- kalite ve akıcılık ----
// Akıcılık çözünürlükle korunur: kart yetişemezse sahne biraz küçük çizilip büyütülür. Bellek yeniden ayrılmadığı için geçiş hissedilmez.
const dyn = { s: 1, t: 0, n: 0, gpu: 0, late: 0, easy: 0, ref: 0, off: false, fps: 60, max: 1, wait: 1.5 };
const gpuClock = (() => {
  const gl = renderer.getContext(), e = post.ok && gl.getExtension('EXT_disjoint_timer_query_webgl2'), q = []; let open = null, k = 0;
  return {
    begin() { if (e && !open && q.length < 2 && k++ % 6 === 0) { open = gl.createQuery(); gl.beginQuery(e.TIME_ELAPSED_EXT, open); } },
    end() { if (open) { gl.endQuery(e.TIME_ELAPSED_EXT); q.push(open); open = null; } },
    poll() { if (!q.length || !gl.getQueryParameter(q[0], gl.QUERY_RESULT_AVAILABLE)) return; const x = q.shift(), ms = gl.getQueryParameter(x, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(x); if (ms > 0.2 && ms < 200) dyn.gpu = dyn.gpu ? dyn.gpu * 0.75 + ms * 0.25 : ms; },
  };
})();
const QKEY = 'demir-sancak-grafik', QNAMES = ['Yüksek', 'Orta', 'Düşük', 'En düşük'];
const quality = { level: 1, shadowEvery: 2, grass: 1, manual: false };
function setQuality(l) {
  quality.level = l; quality.shadowEvery = [1, 2, 3, 5][l]; quality.grass = [1, 0.7, 0.35, 0][l]; post.on = l < 3; post.rays = l < 2;
  Object.assign(dyn, { s: 1, t: 0, n: 0, gpu: 0, late: 0, easy: 0, ref: 0, off: false, max: 1, wait: 1 });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, [1.5, 1.1, 0.9, 0.7][l])); resize();
}
function adaptQuality(raw) { // her karede çağrılır, 0,7 saniyede bir karar verir
  if (raw > 0.25) return; if (dyn.wait > 0) { dyn.wait -= raw; gpuClock.poll(); return; } dyn.t += raw; dyn.n++; gpuClock.poll(); if (dyn.t < 0.7) return;
  const avg = dyn.t / dyn.n, late = avg > 0.0182; dyn.t = dyn.n = 0; dyn.fps = 1 / avg;
  if (quality.manual && quality.level === 0) return;
  if (dyn.gpu) {
    if (late && dyn.gpu > 10.5) { dyn.s = Math.max(0.55, dyn.s * clamp(Math.sqrt(10 / dyn.gpu), 0.8, 0.97)); dyn.easy = 0; }
    else if (dyn.gpu < 8.5 && dyn.s < 1 && ++dyn.easy > 2) dyn.s = Math.min(1, dyn.s * 1.05);
  } else if (!dyn.off) { // kart süresi ölçülemiyorsa kare hızına bak; düşürmek işe yaramıyorsa vazgeç
    if (late) { if (!dyn.late) dyn.ref = avg; dyn.easy = 0; if (dyn.s < 0.75 && avg > dyn.ref * 0.93) { dyn.off = true; dyn.s = 1; } else { dyn.max = Math.max(0.6, dyn.s - 0.03); dyn.s = Math.max(0.55, dyn.s - 0.08); } }
    else if (dyn.s < dyn.max && ++dyn.easy > 8) dyn.s = Math.min(dyn.max, dyn.s + 0.04);
  }
  dyn.late = late ? dyn.late + 1 : 0; if (quality.manual) return;
  if (dyn.s < 0.57 && dyn.late > 3 && quality.level < 3) setQuality(quality.level + 1);
  else if (quality.level === 1 && !late && dyn.gpu && dyn.gpu < 3.5 && dyn.s === 1 && ++dyn.easy > 8) setQuality(0);
}
{ let l = null; try { l = JSON.parse(localStorage.getItem(QKEY)); } catch (e) { } if (l >= 0 && l < 4 && l !== null) { quality.manual = true; setQuality(l); } else setQuality(1); }
// Her şeyi bir kez görünmeden çizer: gölgelendirici derleme ve veri yükleme takılmaları oyuna kalmaz.
function warmUp() {
  const old = []; scene.traverse(o => { old.push([o, o.visible, o.frustumCulled]); o.frustumCulled = false; if (!o.isLight) o.visible = true; });
  renderer.shadowMap.needsUpdate = true; renderFrame(); old.forEach(([o, v, f]) => { o.visible = v; o.frustumCulled = f; }); renderer.shadowMap.needsUpdate = true; renderFrame(); // hazırlık karesi ekranda kalmasın
}
// Bir modeli oyun ışığıyla küçük bir resme çizer (eşya simgeleri ve envanterdeki karakter).
const stageCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 30), STAGE = -400; let stageRT = null;
function snapshot(obj, w, h, cy, hy, out, ry = 0) {
  if (!stageRT || stageRT.width !== w || stageRT.height !== h) { if (stageRT) stageRT.dispose(); stageRT = new THREE.WebGLRenderTarget(w, h, { stencilBuffer: true }); }
  const par = obj.parent, pos = obj.position.clone(), rot = obj.rotation.clone(), vis = obj.visible, seen = scene.children.map(o => [o, o.visible]);
  for (const o of scene.children) if (!o.isLight) o.visible = false;
  scene.add(obj); obj.visible = true; obj.position.set(0, STAGE, 0); obj.rotation.set(0, ry, 0);
  const r = w / h; Object.assign(stageCam, { left: -hy * r, right: hy * r, top: hy, bottom: -hy }); stageCam.position.set(0, STAGE + cy + 0.6, 6); stageCam.lookAt(0, STAGE + cy, 0); stageCam.updateProjectionMatrix();
  const hemi = scene.children.find(o => o.isHemisphereLight), hi = hemi.intensity, sp = sun.position.clone(), st = sun.target.position.clone(); hemi.intensity = 1.05; sun.position.set(-3, STAGE + 5, 6); sun.target.position.set(0, STAGE, 0);
  renderer.setClearColor(0, 0); renderer.setRenderTarget(stageRT); renderer.render(scene, stageCam);
  const px = new Uint8Array(w * h * 4); renderer.readRenderTargetPixels(stageRT, 0, 0, w, h, px); renderer.setRenderTarget(null); renderer.setClearColor(0, 1);
  hemi.intensity = hi; sun.position.copy(sp); sun.target.position.copy(st); if (par) par.add(obj); else scene.remove(obj); obj.position.copy(pos); obj.rotation.copy(rot); seen.forEach(([o, v]) => o.visible = v); obj.visible = vis;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), d = x.createImageData(w, h); for (let y = 0; y < h; y++) d.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  x.putImageData(d, 0, 0); const o = out.getContext('2d'); o.clearRect(0, 0, out.width, out.height); o.imageSmoothingQuality = 'high'; o.drawImage(c, 0, 0, out.width, out.height); return out;
}
