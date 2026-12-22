import{t as e}from"./rolldown-runtime-DK3Fl9T5.js";var t=e({createPlanet:()=>p}),n=`attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`,r=`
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
}`,i=`YA.CA.YB.CB.F.oYA.oUA.oVA.oAA.oYB.oUB.oVB.oAB.oF.gy.ga.gf.t.w.fs.py.pa.pf.zoom.sun.amb`.split(`.`),a={antialias:!1,alpha:!0,premultipliedAlpha:!0,powerPreference:`high-performance`},o=new Set,s=0,c=0;function l(e){let t=Math.min(.05,(e-(c||e))/1e3);c=e;for(let e of o)e._frame(t);o.size?s=requestAnimationFrame(l):(s=0,c=0)}var u=e=>new Promise((t,n)=>{let r=new Image;r.onload=()=>(r.decode?r.decode().catch(()=>0):Promise.resolve()).then(()=>t(r)),r.onerror=()=>n(Error(e)),r.src=e});function d(){if(typeof Worker>`u`||typeof OffscreenCanvas>`u`||typeof createImageBitmap>`u`)return null;try{let e=new Worker(new URL(new URL(`sheet-worker-_PhbAsiJ.js`,import.meta.url).href,``+import.meta.url),{type:`module`}),t=new Map,n=0;return e.onmessage=e=>{let n=t.get(e.data.id);t.delete(e.data.id),e.data.err?n[1](Error(e.data.err)):n[0](e.data)},e.onerror=()=>{for(let e of t.values())e[1](Error(`worker`));t.clear()},{read:r=>new Promise((i,a)=>{t.set(++n,[i,a]),e.postMessage({id:n,src:new URL(r,location.href).href})}),end:()=>e.terminate()}}catch{return null}}var f=()=>new Promise(e=>setTimeout(e,16));function p(e,t={}){let c=e.getContext(`webgl2`,a)||e.getContext(`webgl`,a);if(!c)return null;let p=typeof WebGL2RenderingContext<`u`&&c instanceof WebGL2RenderingContext,m={},h={y:[],c:[],f:null,bound:[]},g=null,_=0,v=0,y=null,b=0,x=!0,S=``,C=!1;function w(){let e=(e,t)=>{let n=c.createShader(e);if(c.shaderSource(n,t),c.compileShader(n),!c.getShaderParameter(n,c.COMPILE_STATUS))throw Error(c.getShaderInfoLog(n));return n},a=c.createProgram();if(c.attachShader(a,e(c.VERTEX_SHADER,n)),c.attachShader(a,e(c.FRAGMENT_SHADER,(t.crisp?`#define CRISP ${(+t.crisp).toFixed(2)}\n`:``)+r)),c.linkProgram(a),!c.getProgramParameter(a,c.LINK_STATUS))throw Error(c.getProgramInfoLog(a));c.useProgram(a),c.bindBuffer(c.ARRAY_BUFFER,c.createBuffer()),c.bufferData(c.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),c.STATIC_DRAW);let o=c.getAttribLocation(a,`p`);c.enableVertexAttribArray(o),c.vertexAttribPointer(o,2,c.FLOAT,!1,0,0);for(let e of i)m[e]=c.getUniformLocation(a,e);c.uniform1i(m.YA,0),c.uniform1i(m.CA,1),c.uniform1i(m.YB,2),c.uniform1i(m.CB,3),c.uniform1i(m.F,4),c.pixelStorei(c.UNPACK_COLORSPACE_CONVERSION_WEBGL,c.NONE),c.pixelStorei(c.UNPACK_ALIGNMENT,1),c.clearColor(0,0,0,0)}function T(e,t){let n=c.createTexture();return c.activeTexture(c.TEXTURE7),c.bindTexture(c.TEXTURE_2D,n),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MIN_FILTER,c.LINEAR),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MAG_FILTER,c.LINEAR),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_WRAP_S,c.CLAMP_TO_EDGE),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_WRAP_T,c.CLAMP_TO_EDGE),t?p?c.texImage2D(c.TEXTURE_2D,0,c.R8,c.RED,c.UNSIGNED_BYTE,e):c.texImage2D(c.TEXTURE_2D,0,c.LUMINANCE,c.LUMINANCE,c.UNSIGNED_BYTE,e):c.texImage2D(c.TEXTURE_2D,0,c.RGB,c.RGB,c.UNSIGNED_BYTE,e),n}async function E(e){let t=c.createTexture(),n=()=>{c.activeTexture(c.TEXTURE7),c.bindTexture(c.TEXTURE_2D,t)};n(),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MIN_FILTER,c.LINEAR),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MAG_FILTER,c.LINEAR),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_WRAP_S,c.CLAMP_TO_EDGE),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_WRAP_T,c.CLAMP_TO_EDGE),c.texStorage2D(c.TEXTURE_2D,1,c.R8,e.w,e.h);for(let t=0;t<e.h&&!C;t+=256){n();let r=Math.min(256,e.h-t);c.texSubImage2D(c.TEXTURE_2D,0,0,t,e.w,r,c.RED,c.UNSIGNED_BYTE,e.out.subarray(t*e.w,(t+r)*e.w)),t/256%2&&await f()}return t}function D(){for(let e of[...h.y,...h.c,h.f])e&&c.deleteTexture(e);h.y=[],h.c=[],h.f=null,h.bound=[]}function O(){let n=Math.min(devicePixelRatio||1,t.dpr||2),r=Math.max(2,Math.round(e.clientWidth*n)),i=Math.max(2,Math.round(e.clientHeight*n));(e.width!==r||e.height!==i)&&(e.width=r,e.height=i),c.viewport(0,0,r,i),x=!0}try{w()}catch(e){return console.warn(e),null}typeof ResizeObserver<`u`&&new ResizeObserver(O).observe(e);let k={ready:!1,paused:!1,async load(e){let t=++b;S=e;let n=await(await fetch(`${e}-flip.json`)).json(),r=[...Array(n.sheets).keys()],i=[0];for(let e of n.delta)i.push(i[i.length-1]+e);let a=[...r.map(t=>`${e}-y${t}.webp`),...r.map(t=>`${e}-c${t}.webp`)],o=u(`${e}-flow.png`),s=[];if(c.getParameter(c.MAX_TEXTURE_SIZE)<Math.max(n.cell*n.ycols,n.cell*n.yrows))throw Error(`texture too large`);let l=p&&k.ready&&a.length>6?d():null,f=()=>t!==b||C;try{if(l)for(let e=0;e<a.length&&!f();e++)s.push(await E(await l.read(a[e])));else{let e=await Promise.all(a.map(u));if(!f())for(let t of e)s.push(T(t,!0))}}finally{l&&l.end()}let _=await o;return f()?(C||s.forEach(e=>c.deleteTexture(e)),!1):(D(),g={...n,cum:i,total:i[i.length-1]},h.y=s.slice(0,n.sheets),h.c=s.slice(n.sheets),h.f=T(_,!1),c.activeTexture(c.TEXTURE4),c.bindTexture(c.TEXTURE_2D,h.f),c.uniform2f(m.gy,g.ycols,g.yrows),c.uniform2f(m.ga,g.acols,g.arows),c.uniform2f(m.gf,g.fcols,g.frows),c.uniform1f(m.fs,g.fs),c.uniform1f(m.py,.5/g.cell),c.uniform1f(m.pa,1/g.cell),c.uniform1f(m.pf,.5/g.fcell),c.uniform1f(m.zoom,g.zoom||1),k.ready=!0,O(),k._frame(0),!0)},run(e){e?(o.add(k),s||=requestAnimationFrame(l)):o.delete(k)},get pos(){return _},set pos(e){_=(e%1+1)%1,x=!0},free(){++b,D(),g=null,k.ready=!1,c.clear(c.COLOR_BUFFER_BIT)},light(e,t,n,r){C||(c.uniform4f(m.sun,e,t,n,r),x=!0)},ambient(e,t,n,r){C||(c.uniform4f(m.amb,e,t,n,r),x=!0)},_frame(e){if(!g||C||(!y&&e>0&&(!t.still&&!k.paused&&(_+=e/g.turn*(t.speed||1)),v&&(_+=v*e,v*=.3**e,Math.abs(v)<1e-4&&(v=0)),(!t.still||v)&&(x=!0)),!x))return;x=!1,_=(_%1+1)%1;let n=_*g.total,r=Math.min(g.n-1,Math.floor(_*g.n));for(;r>0&&g.cum[r]>n;)r--;for(;r<g.n-1&&g.cum[r+1]<=n;)r++;let i=Math.min(1,Math.max(0,(n-g.cum[r])/Math.max(1e-6,g.delta[r]))),a=(r+1)%g.n,o=Math.min(1,Math.max(0,(i-.1)/.8)),s=o*o*(3-2*o),l=(e,t)=>{h.bound[e]!==t&&(c.activeTexture(c.TEXTURE0+e),c.bindTexture(c.TEXTURE_2D,t),h.bound[e]=t)},u=(e,t,...n)=>{let r=e%g.per;return c.uniform2f(t,r%g.ycols,Math.floor(r/g.ycols)),n.forEach((e,t)=>{let n=t*g.per+r;c.uniform2f(e,n%g.acols,Math.floor(n/g.acols))}),Math.floor(e/g.per)},d=u(r,m.oYA,m.oUA,m.oVA,m.oAA),f=u(a,m.oYB,m.oUB,m.oVB,m.oAB);l(0,h.y[d]),l(1,h.c[d]),l(2,h.y[f]),l(3,h.c[f]),c.uniform2f(m.oF,r%g.fcols,Math.floor(r/g.fcols)),c.uniform1f(m.t,i),c.uniform1f(m.w,s),c.drawArrays(c.TRIANGLE_STRIP,0,4)}};if(t.drag){let n=t.handle||e,r=()=>g?g.dir/(e.clientWidth*(g.zoom||1)*g.total):0;n.addEventListener(`pointerdown`,e=>{if(g){y={x:e.clientX,p:_,t:performance.now(),lx:e.clientX},v=0;try{n.setPointerCapture(e.pointerId)}catch{}n.classList.add(`grabbing`)}}),n.addEventListener(`pointermove`,e=>{if(!y)return;let t=performance.now(),n=r();_=y.p+(e.clientX-y.x)*n,x=!0;let i=(e.clientX-y.lx)*n/Math.max(.008,(t-y.t)/1e3);v=Math.max(-3,Math.min(3,v*.5+i*.5)),y.lx=e.clientX,y.t=t,o.has(k)||k._frame(0)});let i=()=>{y&&(performance.now()-y.t>120&&(v=0),y=null,n.classList.remove(`grabbing`))};n.addEventListener(`pointerup`,i),n.addEventListener(`pointercancel`,i)}return e.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),C=!0}),e.addEventListener(`webglcontextrestored`,()=>{C=!1,h.y=[],h.c=[],h.f=null,h.bound=[];try{w(),S&&k.load(S)}catch{}}),k}export{t as n,p as t};