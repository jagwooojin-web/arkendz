var e=`YA.CA.YB.CB.F.oYA.oUA.oVA.oAA.oYB.oUB.oVB.oAB.oF.gy.ga.gf.t.w.fs.py.pa.pf.zoom.sun.amb`.split(`.`),t={antialias:!1,alpha:!0,premultipliedAlpha:!0,powerPreference:`high-performance`},n=new Set,r=0,i=0;function a(e){let t=Math.min(.05,(e-(i||e))/1e3);i=e;for(let e of n)e._frame(t);n.size?r=requestAnimationFrame(a):(r=0,i=0)}var o=e=>new Promise((t,n)=>{let r=new Image;r.onload=()=>(r.decode?r.decode().catch(()=>0):Promise.resolve()).then(()=>t(r)),r.onerror=()=>n(Error(e)),r.src=e});function s(){if(typeof Worker>`u`||typeof OffscreenCanvas>`u`||typeof createImageBitmap>`u`)return null;try{let e=new Worker(new URL(new URL(`sheet-worker-_PhbAsiJ.js`,import.meta.url).href,``+import.meta.url),{type:`module`}),t=new Map,n=0;return e.onmessage=e=>{let n=t.get(e.data.id);t.delete(e.data.id),e.data.err?n[1](Error(e.data.err)):n[0](e.data)},e.onerror=()=>{for(let e of t.values())e[1](Error(`worker`));t.clear()},{read:r=>new Promise((i,a)=>{t.set(++n,[i,a]),e.postMessage({id:n,src:new URL(r,location.href).href})}),end:()=>e.terminate()}}catch{return null}}var c=()=>new Promise(e=>setTimeout(e,16));function l(i,l={}){let u=i.getContext(`webgl2`,t)||i.getContext(`webgl`,t);if(!u)return null;let d=typeof WebGL2RenderingContext<`u`&&u instanceof WebGL2RenderingContext,f={},p={y:[],c:[],f:null,bound:[]},m=null,h=0,g=0,_=null,v=0,y=!0,b=``,x=!1;function S(){let t=(e,t)=>{let n=u.createShader(e);if(u.shaderSource(n,t),u.compileShader(n),!u.getShaderParameter(n,u.COMPILE_STATUS))throw Error(u.getShaderInfoLog(n));return n},n=u.createProgram();if(u.attachShader(n,t(u.VERTEX_SHADER,`attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`)),u.attachShader(n,t(u.FRAGMENT_SHADER,(l.crisp?`#define CRISP ${(+l.crisp).toFixed(2)}\n`:``)+`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v; uniform sampler2D YA, CA, YB, CB, F;
uniform vec2 oYA, oUA, oVA, oAA, oYB, oUB, oVB, oAB, oF, gy, ga, gf; uniform float t, w, fs, py, pa, pf, zoom; uniform vec4 sun, amb;
vec2 inset(vec2 uv, float e){ return clamp(uv, e, 1. - e); }
vec2 mv(vec2 uv){ return (texture2D(F, (oF + inset(uv, pf)) / gf).rg * 2. - 1.) * fs; }
#ifdef CRISP
// 두 프레임을 섞으면 서로 조금 어긋난 잔무늬가 지워져서, 열쇠에서는 또렷하고 사이에서는 흐려지기를 되풀이한다(끊겨 보인다).
// 잔무늬만 따로 떼어, 섞여 옅어진 만큼 되돌려 놓는다
float soft(sampler2D Y, vec2 oy, vec2 uv){
  float e = py * 2.6; vec2 g = vec2(e, -e);
  return .25 * (texture2D(Y, (oy + inset(uv + g.xx, py)) / gy).r + texture2D(Y, (oy + inset(uv + g.xy, py)) / gy).r + texture2D(Y, (oy + inset(uv + g.yx, py)) / gy).r + texture2D(Y, (oy + inset(uv + g.yy, py)) / gy).r);
}
#endif
vec4 key(sampler2D Y, sampler2D C, vec2 oy, vec2 ou, vec2 ov, vec2 oa, vec2 uv){
  float y = texture2D(Y, (oy + inset(uv, py)) / gy).r; vec2 q = inset(uv, pa);
  float cb = texture2D(C, (ou + q) / ga).r - .50196, cr = texture2D(C, (ov + q) / ga).r - .50196;
  return vec4(y + 1.402 * cr, y - .344136 * cb - .714136 * cr, y + 1.772 * cb, texture2D(C, (oa + q) / ga).r);
}
void main(){
  vec2 u = (v - .5) / zoom + .5;                                   // 여백을 준 그림은 키워서 그린다
  vec2 f = mv(u); f = mv(u - t * f);                               // 지금 이 자리에 와 있는 무늬가 A에서는 어디 있었나
  vec4 c = mix(key(YA, CA, oYA, oUA, oVA, oAA, u - t * f), key(YB, CB, oYB, oUB, oVB, oAB, u + (1. - t) * f), w);
#ifdef CRISP
  { vec2 a = u - t * f, b = u + (1. - t) * f; float ya = texture2D(YA, (oYA + inset(a, py)) / gy).r - soft(YA, oYA, a), yb = texture2D(YB, (oYB + inset(b, py)) / gy).r - soft(YB, oYB, b);
    c.rgb += mix(ya, yb, w) * (1. / sqrt((1. - w) * (1. - w) + w * w) - 1.) * CRISP; }
#endif
  float al = clamp((c.a - .02) / .96, 0., 1.);
  al *= smoothstep(0., .03, min(min(v.x, 1. - v.x), min(v.y, 1. - v.y)));                      // 캔버스 가장자리에서 칼같이 잘리지 않게
  al *= step(0., u.x) * step(u.x, 1.) * step(0., u.y) * step(u.y, 1.);
  vec3 rgb = min(max(c.rgb, 0.), vec3(al));                        // 검은 바탕 위의 색 = 이미 투명도가 곱해진 색
  if (sun.w > 0.) {                                                // 태양 빛: 공이라고 보고 태양 쪽 면을 밝히고 반대쪽은 그늘지게 한다
    vec2 d = (v - .5) * 2.;
    float lam = dot(vec3(d, sqrt(1. - min(dot(d, d), 1.))), normalize(sun.xyz));
    float sh = mix(.15, 1., smoothstep(-.2, .5, lam));
    float glow = smoothstep(.5, .92, max(rgb.r, max(rgb.g, rgb.b)));           // 용암과 수정 빛은 밤 쪽에서도 스스로 빛난다
    float f = mix(1., mix(sh, 1., glow * .85), sun.w);
    rgb *= f; al *= mix(f, 1., smoothstep(.2, .5, al));
    vec3 nn = vec3(d, sqrt(1. - min(dot(d, d), 1.)));
    rgb *= mix(vec3(1.), mix(vec3(.9, .96, 1.07), vec3(1.07, 1., .92), smoothstep(-.1, .6, lam)), sun.w);     // 밝은 쪽은 따뜻하게, 그늘은 차갑게
    rgb += vec3(1., .93, .82) * pow(1. - nn.z, 2.5) * smoothstep(0., .7, dot(nn.xy, sun.xy)) * .4 * al * sun.w;  // 태양 쪽 가장자리에 걸리는 빛
    rgb = min(rgb, vec3(al));                        // 몸체는 그대로 막고, 번짐은 빛과 함께 옅어진다
    // 같은 공간에 있다는 표시: 그늘진 쪽이 뒤 배경의 빛을 머금고, 가장자리로 배경 빛이 감싸 들어오고, 멀수록 배경에 조금 잠긴다
    vec3 env = amb.rgb * al;
    rgb += env * (1. - smoothstep(-.2, .5, lam)) * 1.05 * sun.w;
    rgb += env * pow(1. - nn.z, 2.4) * 1.9 * sun.w;
    rgb = mix(rgb, rgb * .78 + env * 1.1, amb.a);
    rgb = min(rgb, vec3(al));
  }
  gl_FragColor = vec4(rgb, al);
}`)),u.linkProgram(n),!u.getProgramParameter(n,u.LINK_STATUS))throw Error(u.getProgramInfoLog(n));u.useProgram(n),u.bindBuffer(u.ARRAY_BUFFER,u.createBuffer()),u.bufferData(u.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),u.STATIC_DRAW);let r=u.getAttribLocation(n,`p`);u.enableVertexAttribArray(r),u.vertexAttribPointer(r,2,u.FLOAT,!1,0,0);for(let t of e)f[t]=u.getUniformLocation(n,t);u.uniform1i(f.YA,0),u.uniform1i(f.CA,1),u.uniform1i(f.YB,2),u.uniform1i(f.CB,3),u.uniform1i(f.F,4),u.pixelStorei(u.UNPACK_COLORSPACE_CONVERSION_WEBGL,u.NONE),u.pixelStorei(u.UNPACK_ALIGNMENT,1),u.clearColor(0,0,0,0)}function C(e,t){let n=u.createTexture();return u.activeTexture(u.TEXTURE7),u.bindTexture(u.TEXTURE_2D,n),u.texParameteri(u.TEXTURE_2D,u.TEXTURE_MIN_FILTER,u.LINEAR),u.texParameteri(u.TEXTURE_2D,u.TEXTURE_MAG_FILTER,u.LINEAR),u.texParameteri(u.TEXTURE_2D,u.TEXTURE_WRAP_S,u.CLAMP_TO_EDGE),u.texParameteri(u.TEXTURE_2D,u.TEXTURE_WRAP_T,u.CLAMP_TO_EDGE),t?d?u.texImage2D(u.TEXTURE_2D,0,u.R8,u.RED,u.UNSIGNED_BYTE,e):u.texImage2D(u.TEXTURE_2D,0,u.LUMINANCE,u.LUMINANCE,u.UNSIGNED_BYTE,e):u.texImage2D(u.TEXTURE_2D,0,u.RGB,u.RGB,u.UNSIGNED_BYTE,e),n}async function w(e){let t=u.createTexture(),n=()=>{u.activeTexture(u.TEXTURE7),u.bindTexture(u.TEXTURE_2D,t)};n(),u.texParameteri(u.TEXTURE_2D,u.TEXTURE_MIN_FILTER,u.LINEAR),u.texParameteri(u.TEXTURE_2D,u.TEXTURE_MAG_FILTER,u.LINEAR),u.texParameteri(u.TEXTURE_2D,u.TEXTURE_WRAP_S,u.CLAMP_TO_EDGE),u.texParameteri(u.TEXTURE_2D,u.TEXTURE_WRAP_T,u.CLAMP_TO_EDGE),u.texStorage2D(u.TEXTURE_2D,1,u.R8,e.w,e.h);for(let t=0;t<e.h&&!x;t+=256){n();let r=Math.min(256,e.h-t);u.texSubImage2D(u.TEXTURE_2D,0,0,t,e.w,r,u.RED,u.UNSIGNED_BYTE,e.out.subarray(t*e.w,(t+r)*e.w)),t/256%2&&await c()}return t}function T(){for(let e of[...p.y,...p.c,p.f])e&&u.deleteTexture(e);p.y=[],p.c=[],p.f=null,p.bound=[]}function E(){let e=Math.min(devicePixelRatio||1,l.dpr||2),t=Math.max(2,Math.round(i.clientWidth*e)),n=Math.max(2,Math.round(i.clientHeight*e));(i.width!==t||i.height!==n)&&(i.width=t,i.height=n),u.viewport(0,0,t,n),y=!0}try{S()}catch(e){return console.warn(e),null}typeof ResizeObserver<`u`&&new ResizeObserver(E).observe(i);let D={ready:!1,paused:!1,async load(e){let t=++v;b=e;let n=await(await fetch(`${e}-flip.json`)).json(),r=[...Array(n.sheets).keys()],i=[0];for(let e of n.delta)i.push(i[i.length-1]+e);let a=[...r.map(t=>`${e}-y${t}.webp`),...r.map(t=>`${e}-c${t}.webp`)],c=o(`${e}-flow.png`),l=[];if(u.getParameter(u.MAX_TEXTURE_SIZE)<Math.max(n.cell*n.ycols,n.cell*n.yrows))throw Error(`texture too large`);let h=d&&D.ready&&a.length>6?s():null,g=()=>t!==v||x;try{if(h)for(let e=0;e<a.length&&!g();e++)l.push(await w(await h.read(a[e])));else{let e=await Promise.all(a.map(o));if(!g())for(let t of e)l.push(C(t,!0))}}finally{h&&h.end()}let _=await c;return g()?(x||l.forEach(e=>u.deleteTexture(e)),!1):(T(),m={...n,cum:i,total:i[i.length-1]},p.y=l.slice(0,n.sheets),p.c=l.slice(n.sheets),p.f=C(_,!1),u.activeTexture(u.TEXTURE4),u.bindTexture(u.TEXTURE_2D,p.f),u.uniform2f(f.gy,m.ycols,m.yrows),u.uniform2f(f.ga,m.acols,m.arows),u.uniform2f(f.gf,m.fcols,m.frows),u.uniform1f(f.fs,m.fs),u.uniform1f(f.py,.5/m.cell),u.uniform1f(f.pa,1/m.cell),u.uniform1f(f.pf,.5/m.fcell),u.uniform1f(f.zoom,m.zoom||1),D.ready=!0,E(),D._frame(0),!0)},run(e){e?(n.add(D),r||=requestAnimationFrame(a)):n.delete(D)},get pos(){return h},set pos(e){h=(e%1+1)%1,y=!0},free(){++v,T(),m=null,D.ready=!1,u.clear(u.COLOR_BUFFER_BIT)},light(e,t,n,r){x||(u.uniform4f(f.sun,e,t,n,r),y=!0)},ambient(e,t,n,r){x||(u.uniform4f(f.amb,e,t,n,r),y=!0)},_frame(e){if(!m||x||(!_&&e>0&&(!l.still&&!D.paused&&(h+=e/m.turn*(l.speed||1)),g&&(h+=g*e,g*=.3**e,Math.abs(g)<1e-4&&(g=0)),(!l.still||g)&&(y=!0)),!y))return;y=!1,h=(h%1+1)%1;let t=h*m.total,n=Math.min(m.n-1,Math.floor(h*m.n));for(;n>0&&m.cum[n]>t;)n--;for(;n<m.n-1&&m.cum[n+1]<=t;)n++;let r=Math.min(1,Math.max(0,(t-m.cum[n])/Math.max(1e-6,m.delta[n]))),i=(n+1)%m.n,a=Math.min(1,Math.max(0,(r-.1)/.8)),o=a*a*(3-2*a),s=(e,t)=>{p.bound[e]!==t&&(u.activeTexture(u.TEXTURE0+e),u.bindTexture(u.TEXTURE_2D,t),p.bound[e]=t)},c=(e,t,...n)=>{let r=e%m.per;return u.uniform2f(t,r%m.ycols,Math.floor(r/m.ycols)),n.forEach((e,t)=>{let n=t*m.per+r;u.uniform2f(e,n%m.acols,Math.floor(n/m.acols))}),Math.floor(e/m.per)},d=c(n,f.oYA,f.oUA,f.oVA,f.oAA),v=c(i,f.oYB,f.oUB,f.oVB,f.oAB);s(0,p.y[d]),s(1,p.c[d]),s(2,p.y[v]),s(3,p.c[v]),u.uniform2f(f.oF,n%m.fcols,Math.floor(n/m.fcols)),u.uniform1f(f.t,r),u.uniform1f(f.w,o),u.drawArrays(u.TRIANGLE_STRIP,0,4)}};if(l.drag){let e=l.handle||i,t=()=>m?m.dir/(i.clientWidth*(m.zoom||1)*m.total):0;e.addEventListener(`pointerdown`,t=>{if(!(!m||l.mouseOnly&&t.pointerType!==`mouse`)){_={x:t.clientX,p:h,t:performance.now(),lx:t.clientX},g=0;try{e.setPointerCapture(t.pointerId)}catch{}e.classList.add(`grabbing`)}}),e.addEventListener(`pointermove`,e=>{if(!_)return;let r=performance.now(),i=t();h=_.p+(e.clientX-_.x)*i,y=!0;let a=(e.clientX-_.lx)*i/Math.max(.008,(r-_.t)/1e3);g=Math.max(-3,Math.min(3,g*.5+a*.5)),_.lx=e.clientX,_.t=r,n.has(D)||D._frame(0)});let r=()=>{_&&(performance.now()-_.t>120&&(g=0),_=null,e.classList.remove(`grabbing`))};e.addEventListener(`pointerup`,r),e.addEventListener(`pointercancel`,r)}return i.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),x=!0}),i.addEventListener(`webglcontextrestored`,()=>{x=!1,p.y=[],p.c=[],p.f=null,p.bound=[];try{S(),b&&D.load(b)}catch{}}),D}export{l as createPlanet};