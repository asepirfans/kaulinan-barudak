// Karakter kartun: satu bahan bernuansa cat, garis tepi gelap, dan muka yang digambar di shader dari bobot ekspresi (jiwa.js).
import * as THREE from 'three';
import { KUNCI } from './jiwa.js';

const buka = (s, T) => new T(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer);
/** Terang-gelap dua tingkat dengan peralihan lembut, seperti sapuan kuas. */
const tangga = (() => { let t; return () => { if (t) return t; const n = 64, a = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const x = i / (n - 1), s = (e, w) => THREE.MathUtils.smoothstep(x, e - w, e + w), v = .10 + .62 * s(.52, .045) + .28 * s(.80, .10); a.set([v * 255, v * 255, v * 255, 255], i * 4); } t = new THREE.DataTexture(a, n, 1); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }; })();

/** Ciri muka tiap orang; nilai bawaannya muka netral. Yang tidak disebut di berkas karakter pakai angka ini. */
const CIRI = { mataL: 1, mataT: 1, jarak: 1, mataY: 0, miring: 0, sayup: 0, iris: 1, bulu: 0, alis: 1, alisY: 0, alisS: 0, alisL: 1, alisP: 1, mulut: 1, mulutY: 0, bibir: 0, bintik: 0, tahiX: 0, tahiY: 0, ompong: 0, kumis: 0, keriput: 0, hidungL: 1, hidungY: 0, merona: 1, plester: 0, tawa: 1 }, NC = Object.keys(CIRI);
const MUKA = /* glsl */`
uniform float uE[${KUNCI.length}]; uniform float uC[${NC.length}]; uniform vec2 uLirik; uniform vec3 uRambutW; varying vec3 vMuka;
${NC.map((k, i) => `#define c_${k} uC[${i}]`).join('\n')}
${KUNCI.map((k, i) => `#define e_${k} uE[${i}]`).join('\n')}
float isi(float d){ float w=max(fwidth(d),1e-5); return 1.-smoothstep(-w*.7,w*.7,d); }
float kurva(float x,float w){ return sqrt(max(0.,1.-x*x/(w*w))); }
vec3 gambarMuka(vec3 kulit){
  if(vMuka.z<.02) return kulit;
  float buka1=clamp(e_mangap+e_kaget*.75+e_ketawa*.9,0.,1.);
  vec2 q=vec2(atan(vMuka.x,vMuka.z+.012)*.135,vMuka.y);
  vec3 c=kulit, garis=vec3(.050,.018,.016);
  if(c_keriput>0.){ float a=abs(q.x); vec2 p=vec2(a,q.y); float lg=length(p-vec2(.012,.046))-(.034+.003*e_senyum+.004*e_ketawa); float ad=isi(abs(lg)-.0011)*step(.030,a)*smoothstep(.030,.042,q.y)*(1.-smoothstep(.062,.072,q.y)); for(int j=0;j<3;j++){ float f=float(j)-1.; vec2 u=p-vec2(.0505*c_jarak+.029*c_mataL,.116+c_mataY); ad=max(ad,isi(abs(u.y-f*(.0022+u.x*.42))-.0008)*step(.001,u.x)*(1.-step(.0125,u.x))); } c=mix(c,c*vec3(.62,.50,.46),ad*.75*c_keriput); }
  if(c_bintik>0.) for(int j=0;j<8;j++){ float f=float(j), l=.0205*sqrt((f+.4)/8.); vec2 o=vec2(.047,.0835)+l*vec2(1.25*cos(f*2.4),.62*sin(f*2.4)); c=mix(c,c*vec3(.66,.47,.38),.8*c_bintik*isi(length(vec2(abs(q.x+.002),q.y)-o)-.0017-.0005*sin(f*5.))); }
  if(c_tahiY>0.) c=mix(c,vec3(.10,.035,.025),isi(length(q-vec2(c_tahiX,c_tahiY))-.0027));
  // pipi merona
  for(int i=0;i<2;i++){ float s=i==0?1.:-1.; vec2 p=(q-vec2(s*.081,.066+.006*e_ketawa))/vec2(.027,.019); c=mix(c,c*vec3(1.16,.66,.60),c_merona*(.42+.35*clamp(e_senyum+e_ketawa,0.,1.)+.2*e_monyong)*exp(-dot(p,p)*1.3)); }
  // hidung: bayangan kecil di bawah
  { vec2 p=(q-vec2(0.,.0725+c_hidungY))/vec2(.0125*c_hidungL,.0036); c=mix(c,c*vec3(.70,.55,.52),.75*(1.-smoothstep(.35,1.2,length(p)))); }
  for(int i=0;i<2;i++){
    float s=i==0?1.:-1.; vec2 p=vec2((q.x-s*.0505*c_jarak)*s,q.y-.1165-c_mataY), pb=p, uk=vec2(c_mataL,c_mataT); p.y-=c_miring*p.x;                        // p.x>0 ke arah luar muka
    p/=uk; float rx=.0235, ry=.0315*(1.+.14*e_kaget), x=clamp(p.x/rx,-1.,1.), k=kurva(p.x,rx);
    float tutup=clamp(e_kedip,0.,1.), hepi=clamp(e_ketawa*1.05,0.,1.)*c_tawa, sayu=clamp(e_sedih,0.,1.);
    float atas=mix(1.-.30*e_sipit-.12*e_senyum-.16*sayu-.12*e_ngotot-.20*e_nyengir*(s>0.?1.:.2),.10,hepi), bawah=mix(1.-.30*e_senyum-.42*e_sipit-.25*e_ngotot-.25*e_nyengir,-.02,hepi);
    atas=mix(atas,-.42,tutup); bawah=mix(bawah,.42,tutup*(1.-hepi)); atas=max(atas,-bawah); atas-=(.07+c_sayup*(1.-hepi))*(1.-e_kaget)*(1.-tutup);
    float miring=(.0065*(e_ngotot)-.0060*sayu-.0045*e_cemas)*x*(1.-tutup);
    float yT=ry*atas*k+miring*step(.02,atas)+hepi*.010*(k-.35), yB=-ry*bawah*k+hepi*.010*(k-.35);
    float dalam=max(max(p.y-yT,yB-p.y),abs(p.x)-rx), m=isi(dalam);
    vec2 g=uLirik*vec2(s,1.)*vec2(.0135,.0120)+vec2(-.0012,-.001); vec2 o=(p-g)*uk/c_iris; float r=length(o*vec2(1.,.90)), ri=.0196*(1.-.20*e_kaget);
    vec3 mt=vec3(1.,.965,.91)*mix(.72,1.,smoothstep(0.,.013,yT-p.y));                    // putih mata, teduh di bawah kelopak
    vec3 ir=mix(vec3(.045,.016,.012),vec3(.235,.085,.034),smoothstep(.004,-.014,o.y)); ir=mix(ir,vec3(.012,.006,.006),isi(r-ri*.52)); ir=mix(ir,vec3(.022,.008,.007),1.-isi(r-ri*.88));
    mt=mix(mt,ir,isi(r-ri));
    vec2 sg=vec2(s,1.); mt=mix(mt,vec3(1.),isi(length((o*sg-vec2(-.0066,.0080))*vec2(1.,.9))-.0055)); mt=mix(mt,vec3(1.,.93,.82),.85*isi(length(o*sg-vec2(.0065,-.0072))-.0021));
    c=mix(c,mt,m);
    float tbl=.0030*(.55+.45*k)+.0012*max(x,0.), dT=abs(p.y-yT-tbl*.4)-tbl, luar=abs(p.x)-rx-.0012; c=mix(c,garis,isi(max(dT,luar)));
    { vec2 a=vec2(rx*.94,yT*.2+ry*.10*atas), b=a+vec2(.0062,.0052-.004*sayu); vec2 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); c=mix(c,garis,isi(length(pa-ba*h)-.0021*(1.-h*.75))); if(c_bulu>.5){ a=vec2(rx*.80,yT+.0035); b=a+vec2(.0085,.0085-.005*sayu); pa=p-a; ba=b-a; h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); c=mix(c,garis,isi(length(pa-ba*h)-.0021*(1.-h*.7))); a=vec2(rx*.99,yT*.2+ry*.12*atas); b=a+vec2(.0095,.0050-.004*sayu); pa=p-a; ba=b-a; h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); c=mix(c,garis,isi(length(pa-ba*h)-.0021*(1.-h*.7))); } }   // ujung bulu mata
    c=mix(c,garis,.38*isi(max(abs(p.y-yB+.0008)-.0008,abs(p.x)-rx*.62))*(1.-hepi));
    // alis
    p=pb; p.x/=c_alisP; float satu=s>0.?e_alisKi:0.; float yb=.0535+c_alisY+.0315*(c_mataT-1.)+.013*e_kaget+.011*e_alis+.012*satu+.004*e_ketawa-.0085*e_ngotot-.003*e_sipit-.003*sayu;
    float u=clamp((p.x+.0215)/.050,0.,1.), sl=(.0155*e_ngotot-.0170*sayu-.0150*e_cemas+.004*e_nyengir*s)*(u-.42)+c_alisS*(u-.42)+.0085*c_alisL*(1.-e_ngotot*.8)*(1.-pow(2.*u-.95,2.));
    float tb=.0047*c_alis*mix(1.05,.32,smoothstep(.45,1.,u))*smoothstep(-.10,.14,u); float da=max(abs(p.y-yb-sl)-tb,abs(p.x-.0035)-.0255); c=mix(c,uRambutW*.75,isi(da));
  }
  if(c_kumis>.5){ vec2 p=vec2(abs(q.x),q.y-.0590-c_mulutY-.004*e_ketawa-.003*e_senyum); float x=p.x/.037, h=.0088*(1.-x*x)*smoothstep(-.02,.12,x)+.001; float d=max(abs(p.y+.010*x*x+.0016*sin(x*26.)*x)-h,p.x-.037); c=mix(c,uRambutW*.8,isi(d)); }
  // mulut
  { float hn=e_nyengir; vec2 p=q-vec2(.004*hn,.0415+c_mulutY+.002*e_senyum); float w=c_mulut*(.0275+.0085*e_senyum+.0125*e_ketawa+.004*e_nyengir-.0115*e_monyong-.0065*e_kaget-.002*e_sedih+.003*e_ngotot); float x=p.x/w, k=kurva(p.x,w);
    float lk=.0078*e_senyum+.0075*e_ketawa-.0088*e_sedih-.0040*e_ngotot-.0030*e_cemas+.0025*hn+.0018, md=lk*(x*x-.35)+.0070*hn*x+.0014*e_cemas*sin(x*7.);
    float bk=clamp(e_mangap*.85+e_kaget*.85+e_ketawa*1.05+e_cemas*.10+e_ngotot*.10,0.,1.15), oa=(.0052*e_mangap+.0095*e_kaget+.0010*e_ketawa+.0030*e_ngotot+.0025*e_cemas)*k, ob=(.0215*bk)*pow(k,.8)+.0012*e_monyong*k;
    float yT=md+oa, yB=md-ob, d=max(max(p.y-yT,yB-p.y),abs(p.x)-w); if(c_bibir!=0.){ float tl=.0066*pow(k,.7), at=yT+tl*(.62-.30*exp(-x*x*40.)), bw=yB-tl*1.05; c=mix(c,c_bibir>1.?vec3(.60,.055,.075):c*vec3(.80,.50,.48),min(c_bibir,1.)*isi(max(max(p.y-at,bw-p.y),abs(p.x)-w*.97))); } vec3 dl=mix(vec3(.21,.026,.030),vec3(.10,.012,.018),smoothstep(-.02,.002,p.y));
    float ld=isi(length((p-vec2(0.,yB+.0010))/vec2(.62*w,.0085))*.0085-.0085); dl=mix(dl,vec3(.80,.225,.215),ld*step(.3,bk));
    float gg=isi(max(p.y-yT,yT-.0068*min(1.,bk*1.6)-p.y)); dl=mix(dl,vec3(1.,.965,.90),gg*step(.12,bk)); if(c_ompong>.5) dl=mix(dl,vec3(.12,.014,.02),gg*isi(abs(p.x-.0042)-.0036)*step(.12,bk)); c=mix(c,dl,isi(d));
    float t=.0019*(.45+.55*k)+.0009*e_monyong; float g1=isi(max(min(abs(p.y-yT),abs(p.y-yB))-t,abs(p.x)-w)); c=mix(c,vec3(.17,.040,.035),g1);
    for(int i=0;i<2;i++){ float s=i==0?1.:-1.; float ye=lk*.65+.0070*hn*s; c=mix(c,vec3(.17,.040,.035),.8*isi(length((p-vec2(s*w,ye))*vec2(1.,.8))-.0021)); }
    vec2 bb=(p-vec2(0.,yB-.0085))/vec2(.0125,.0022); c=mix(c,c*vec3(.80,.62,.58),.55*exp(-dot(bb,bb))); }
  if(c_plester>.5){ vec2 p=q-vec2(-.066,.078); p=mat2(.92,-.39,.39,.92)*p; float d=length(max(abs(p)-vec2(.0125,.0025),0.))-.0040; c=mix(c,vec3(.93,.62,.36),isi(d)); c=mix(c,vec3(1.,.84,.62),isi(max(abs(p.x)-.0052,abs(p.y)-.0050))); c=mix(c,c*.62,isi(abs(d)-.0007)); }
  return c;
}`;

/** Isi bayangan: di kampung cahaya langitnya datang dari peta lingkungan yang tidak dipakai bahan ini, jadi dinaikkan. */
export const isian = { value: 1 };
/** Bahan cat. jenis: 'badan' | 'kaos' | 'kepala'. */
export function cat(jenis, o = {}) {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: tangga(), side: THREE.DoubleSide, shadowSide: THREE.BackSide }), u = m.userData.u = { uE: { value: new Float32Array(KUNCI.length) }, uLirik: { value: new THREE.Vector2() }, uRambutW: { value: new THREE.Color(o.rambut || '#2b1c1a') }, uSablon: { value: o.sablon || null }, uKepala: { value: o.kepala || new THREE.Vector4(0, 0, 0, 1) }, uKaos: { value: o.kaos || new THREE.Vector3(1, 0, 0) }, uC: { value: o.ciri || Float32Array.from(NC, (k) => CIRI[k]) }, uDet: { value: o.detail || null } }; m.shadowSide = THREE.FrontSide; 
  m.userData.pesan = o; m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.userData.u, { uIsi: isian }); const mk = jenis === 'kepala', ks = jenis === 'kaos', dt = !!o.detail;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${mk ? `uniform float uE[${KUNCI.length}]; uniform vec4 uKepala; varying vec3 vMuka;` : ''}${ks ? 'uniform vec3 uKaos; varying vec3 vMuka;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${mk ? GESER : ''}${ks ? 'vMuka = position / uKaos.x - vec3(0., uKaos.y, 0.);' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= uIsi;').replace('#include <common>', `#include <common>\nuniform float uIsi;\n${mk ? MUKA : ''}${ks ? 'uniform vec3 uKaos; uniform sampler2D uSablon; varying vec3 vMuka;' : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${mk ? 'diffuseColor.rgb = gambarMuka(diffuseColor.rgb);' : ''}${ks ? `
        bool dpn = vMuka.z > .004; vec2 su = dpn ? vec2(.25 + vMuka.x / .60, .27 - (vMuka.y - .775 + uKaos.z) / .30) : vec2(.75 - vMuka.x / .47, .5 - (vMuka.y - .745 + uKaos.z * .8) / .235); bool dl = dpn ? (su.x > .004 && su.x < .496) : (su.x > .504 && su.x < .996); vec4 sb = textureGrad(uSablon, su, dFdx(vMuka.xy) * vec2(2., -4.), dFdy(vMuka.xy) * vec2(2., -4.)); if (dl && su.y > .01 && su.y < .99) diffuseColor.rgb = mix(diffuseColor.rgb, sb.rgb, sb.a);` : ''}`)
      .replace('#include <opaque_fragment>', `
        float tp = 1. - saturate(dot(normal, normalize(vViewPosition))); outgoingLight += diffuseColor.rgb * vec3(1., .80, .52) * smoothstep(.62, .80, tp) * .34 * smoothstep(-.3, .5, normal.y);
        #include <opaque_fragment>`);
    if (dt) {   // detail panggangan Blender: rg = arah lipatan, b = bayangan celah
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vUvD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUvD = uv;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uDet; varying vec2 vUvD; vec3 detail;').replace('#include <color_fragment>', 'detail = texture2D(uDet, vUvD).rgb;\n#include <color_fragment>').replace('#include <alphatest_fragment>', `{ float cl = detail.b * 1.12; diffuseColor.rgb *= mix(vec3(.42, .27, .29), vec3(1.), smoothstep(.10, .88, cl)) * (1. + max(0., cl - 1.) * .9); ${ks || o.mundur ? 'if (!gl_FrontFacing) diffuseColor.rgb *= vec3(.55, .44, .46);' : ''} }\n#include <alphatest_fragment>`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec2 nx = detail.xy * 2. - 1.; vec3 Nd = normalize(vNormal), Td = normalize(vTgD.xyz); normal = normalize(Td * nx.x + cross(Nd, Td) * vTgD.w * nx.y + Nd * sqrt(max(.02, 1. - dot(nx, nx)))) * faceDirection; }');
      s.vertexShader = s.vertexShader.replace('varying vec2 vUvD;', 'varying vec2 vUvD; attribute vec4 tangen; varying vec4 vTgD;').replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\nvTgD = vec4(normalMatrix * (skinMatrix * vec4(tangen.xyz, 0.)).xyz, tangen.w);'); s.fragmentShader = s.fragmentShader.replace('varying vec2 vUvD;', 'varying vec2 vUvD; varying vec4 vTgD;'); }
    if (o.maju) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 mj = projectionMatrix * vec4(mvPosition.xy, mvPosition.z + .018, 1.); gl_Position.z = mj.z / mj.w * gl_Position.w;');   // kaos menang tipis dari celana waktu jongkok
    if (o.mundur) { s.uniforms.uMundur = { value: o.mundur }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uMundur;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 md = projectionMatrix * vec4(mvPosition.xy, mvPosition.z - .045 * smoothstep(-.04, .02, position.y - uMundur), 1.); gl_Position.z = md.z / md.w * gl_Position.w;'); }   // baju di pundak selalu kalah dari kerudung
  }; m.customProgramCacheKey = () => 'cat-' + jenis + !!o.maju + !!o.detail + !!o.mundur; return m;
}
/** Kulit muka ikut bergerak: rahang turun waktu mangap, pipi naik waktu senyum. */
const GESER = `vMuka = (position - uKepala.xyz) / uKepala.w; { float mg = clamp(uE[${KUNCI.indexOf('mangap')}] * .8 + uE[${KUNCI.indexOf('kaget')}] * .7 + uE[${KUNCI.indexOf('ketawa')}] * .8, 0., 1.), sn = clamp(uE[${KUNCI.indexOf('senyum')}] * .6 + uE[${KUNCI.indexOf('ketawa')}], 0., 1.), dp = smoothstep(.0, .08, vMuka.z);
  transformed.y -= uKepala.w * mg * .012 * dp * smoothstep(.050, .008, vMuka.y) * smoothstep(-.03, .0, vMuka.y); vec2 pp = (vec2(abs(vMuka.x), vMuka.y) - vec2(.070, .062)) / vec2(.035, .026); transformed += normal * uKepala.w * (sn * .0075) * dp * exp(-dot(pp, pp)); }`;
/** Garis tepi: badan digambar sekali lagi dari belakang, sedikit lebih gemuk. */
function garis(kepala, mundur = 0) {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }); m.userData.u = {};
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, m.userData.u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${kepala ? `uniform float uE[${KUNCI.length}]; uniform vec4 uKepala; vec3 vMuka;` : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${kepala ? GESER : ''}`)
    .replace('#include <skinbase_vertex>', '#include <skinbase_vertex>\nvec3 objectNormal = normal;\n#include <skinnormal_vertex>').replace('#include <project_vertex>', '#include <project_vertex>\nvec3 nG = normalize(normalMatrix * objectNormal); mvPosition.xyz += nG * .0021 * clamp(-mvPosition.z * .42, .75, 4.); mvPosition.z -= .0016; gl_Position = projectionMatrix * mvPosition;' + (mundur ? `\nvec4 md = projectionMatrix * vec4(mvPosition.xy, mvPosition.z - .045 * smoothstep(-.04, .02, position.y - ${mundur.toFixed(4)}), 1.); gl_Position.z = md.z / md.w * gl_Position.w;` : ''));
  s.vertexShader = s.vertexShader.replace(/#if defined \( USE_ENVMAP \) \|\| defined \( USE_SKINNING \)[\s\S]*?#endif/, '#include <skinbase_vertex>\nvec3 objectNormal = normal;\n#include <skinnormal_vertex>');
  s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = diffuseColor.rgb * vec3(.20, .12, .13) + vec3(.018, .006, .008);'); };
  m.customProgramCacheKey = () => 'garis' + !!kepala + mundur.toFixed(4); return m;
}
export function rakit(d, sablon, ringan = false, detail = null) {
  const g = new THREE.Group(), T = {}, daftar = []; for (const [n, p, x] of d.tulang) { const b = T[n] = new THREE.Bone(); b.name = n; b.userData.x = new THREE.Vector3(...x); b.position.copy(b.userData.x); if (p) { b.position.sub(T[p].userData.x); T[p].add(b); } else g.add(b); daftar.push(b); }
  g.updateMatrixWorld(true); const rangka = new THREE.Skeleton(daftar), w = new THREE.Color();
  for (const [n, b] of Object.entries(d.bagian)) {
    const G = new THREE.BufferGeometry(), P = Float32Array.from(buka(b.p, Int16Array), (v) => v / 16000), c8 = buka(b.c, Uint8Array), C = new Float32Array(c8.length / 4 * 3); for (let i = 0; i < c8.length / 4; i++) { w.setRGB(c8[i * 4] / 255, c8[i * 4 + 1] / 255, c8[i * 4 + 2] / 255, THREE.SRGBColorSpace); w.toArray(C, i * 3); }
    G.setAttribute('position', new THREE.BufferAttribute(P, 3)); const n8 = buka(b.n, Int8Array), N = new Float32Array(P.length); for (let i = 0; i < P.length / 3; i++) for (let k = 0; k < 3; k++) N[i * 3 + k] = n8[i * 4 + k] / 127; G.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    G.setAttribute('color', new THREE.BufferAttribute(C, 3)); G.setAttribute('skinWeight', new THREE.BufferAttribute(buka(b.w, Uint8Array), 4, true)); G.setAttribute('skinIndex', new THREE.BufferAttribute(buka(b.j, Uint8Array), 4)); if (b.t) { G.setAttribute('uv', new THREE.BufferAttribute(buka(b.t, Uint16Array), 2, true)); G.setAttribute('tangen', new THREE.BufferAttribute(buka(b.g, Int8Array), 4, true)); } G.setIndex(new THREE.BufferAttribute(buka(ringan ? b.r : b.i, Uint16Array), 1));
    const md = n === 'kaos' && d.turun ? T.upperarmL.userData.x.y - .07 * d.s : 0, w4 = d.muka, x = T.head.userData.x, m = cat(n === 'kaos' && d.polos ? 'badan' : n, { sablon, detail: b.t ? detail : null, maju: n === 'kaos' && !d.turun, mundur: md, kepala: new THREE.Vector4(x.x, x.y, x.z, d.s * d.h), kaos: new THREE.Vector3(d.s, d.dy, d.turun), ciri: Float32Array.from(NC, (k) => w4[k] ?? CIRI[k]), rambut: d.rambut }), gr = garis(n === 'kepala', md); if (n === 'kepala') gr.userData.u = m.userData.u;
    for (const [nm, mt] of [[n, m], ['garis_' + n, gr]]) { let g2 = G; if (nm !== n && !ringan && !(b.t && (n === 'kaos' || d.turun))) { g2 = G.clone(); g2.setIndex(new THREE.BufferAttribute(buka(b.r, Uint16Array), 1)); } const o = new THREE.SkinnedMesh(g2, mt); o.name = nm; o.frustumCulled = false; o.receiveShadow = nm === n; o.castShadow = nm === n && n !== 'kepala'; g.add(o); o.bind(rangka, new THREE.Matrix4()); }
  }
  g.userData.telapak = {}; for (const S of 'LR') { const f = T['foot' + S].userData.x, t = T['toe' + S].userData.x, k = new THREE.Vector3(t.x - f.x, 0, t.z - f.z).normalize(), p = (b, z) => new THREE.Vector3(f.x, 0, f.z).addScaledVector(k, z * d.s).sub(b); g.userData.telapak[S] = { tumit: p(f, -.040), bola: p(f, .062), jari: p(t, .120), tepi: [] };
    const B = d.bagian.badan, P = buka(B.p, Int16Array), L = [], n = Math.sign(f.x); for (let i = 0; i < P.length; i += 3) { const x = P[i] / 16000, y = P[i + 1] / 16000, z = P[i + 2] / 16000; if (x * n > 0 && y < .005 * d.s) L.push([x, y, z]); }   // tepi sol yang sebenarnya, dari jaringnya sendiri
    for (let a = 0; a < 10; a++) { const u = Math.sin(a * Math.PI / 5), w = Math.cos(a * Math.PI / 5); let m = -9, q; for (const v of L) { const e = v[0] * u + v[2] * w; if (e > m) { m = e; q = v; } } const jr = q[2] > t.z, b = jr ? t : f; g.userData.telapak[S].tepi.push({ jr, p: new THREE.Vector3(q[0] - b.x, -b.y, q[2] - b.z) }); } }
  return g;
}
/** Bayangan kontak: dua noda lembut tepat di bawah sandal, memudar waktu kaki diangkat. */
let noda; const bahanNoda = () => noda ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), w = x.createRadialGradient(32, 32, 4, 32, 32, 31); w.addColorStop(0, 'rgba(255,255,255,1)'); w.addColorStop(.55, 'rgba(255,255,255,.62)'); w.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = w; x.fillRect(0, 0, 64, 64); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: '#2a0c06', transparent: true, depthWrite: false, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false }); })();
export class Jejak extends THREE.Mesh {
  constructor() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(24), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(32).fill(1), 4)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 2, 1, 0, 3, 2, 4, 6, 5, 4, 7, 6]); super(g, bahanNoda()); this.name = 'jejak'; this.frustumCulled = false; this.matrixAutoUpdate = false; this.matrixWorldAutoUpdate = false; this.renderOrder = 1; }
  /** a: tumit, b: ujung jari (dunia), h: tinggi telapak dari tanah, y: tinggi tanah */
  taruh(i, a, b, h, y, s) { const p = this.geometry.attributes.position, c = this.geometry.attributes.color, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, m = 1 + h * 2.5, ux = dx / l, uz = dz / l, pj = (l / 2 + .030 * s) * m, lb = .062 * s * m, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], k) => { p.setXYZ(i * 4 + k, x + ux * pj * u - uz * lb * v, y + .008, z + uz * pj * u + ux * lb * v); c.setW(i * 4 + k, .62 * Math.max(0, 1 - h / .30) ** 2); }); p.needsUpdate = c.needsUpdate = true; }
}
/** Tiap orang punya muka sendiri: bahan kepala digandakan, bobotnya diisi tiap frame. */
export function mukaSendiri(badan, ciri = null) {
  let k = null, gr = null; badan.traverse((o) => { if (o.name === 'kepala') k = o; else if (o.name === 'garis_kepala') gr = o; }); if (!k) return null;
  const u = { ...k.material.userData.u, uE: { value: new Float32Array(KUNCI.length) }, uLirik: { value: new THREE.Vector2() } }; if (ciri) { const c = Float32Array.from(u.uC.value); for (const n in ciri) c[NC.indexOf(n)] = ciri[n]; u.uC = { value: c }; } const a = k.material = cat('kepala', k.material.userData.pesan); a.userData.u = u; const b = gr.material = garis(true); b.userData.u = u;
  const tulis = (n, lirik) => { KUNCI.forEach((x, i) => { u.uE.value[i] = n[x] || 0; }); u.uLirik.value.set(Math.max(-1, Math.min(1, lirik.x * 1.5)), Math.max(-1, Math.min(1, lirik.y * 1.6))); }; tulis.bobot = u.uE.value; return tulis;
}
