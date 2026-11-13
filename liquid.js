/* Liquid glass sungguhan.
   Main process mengambil gambar layar di belakang island (window island sendiri disembunyikan dari capture).
   Gambar itu digambar ulang oleh shader WebGL ke dalam bentuk island: sedikit blur, warna lebih hidup,
   tepi membiaskan (membengkok) isi di belakangnya, ada pecahan warna tipis di rim, dan kilau specular
   dari kiri atas dan kanan bawah. Digambar hanya saat ada yang berubah (transisi ukuran / capture baru),
   bukan terus-menerus, supaya CPU dan GPU tetap ringan. */
const Liquid=(()=>{
  let CW=720,CH=580,curTop=0;                // v5.1: kanvas = seukuran window (css px, dihitung di resize()), island di tengah-atas, kartu cover bisa di mana saja
  const cvs=document.createElement('canvas');cvs.id='lg';
  let gl=null,prog=null,tex=null,U={},ok=false,has=false,until=0,raf=0,fails=0,timer=0,busy=false,winSize=[1,1],getCfg=()=>null,isOpen=()=>false;

  // lensa menu: posisi & lebar dikejar pegas, melar sesuai kecepatan (seperti tab bar iOS), membesar saat ditekan
  const LS={on:false,x:0,w:36,vx:0,vw:0,tx:0,tw:36,y:15,h:28,s:0,p:0,pt:0,e:0};
  const lensBusy=()=>isOpen()&&LS.on&&(Math.abs(LS.tx-LS.x)>.05||Math.abs(LS.vx)>.5||Math.abs(LS.tw-LS.w)>.05||Math.abs(LS.vw)>.5||Math.abs(LS.p-LS.pt)>.01||Math.abs(LS.s-1)>.01);
  function lensStep(dt){
    dt=Math.min(dt,.04);const n=3,h=dt/n;
    for(let i=0;i<n;i++){
      LS.vx+=(260*(LS.tx-LS.x)-20*LS.vx)*h;LS.x+=LS.vx*h;
      LS.vw+=(300*(LS.tw-LS.w)-24*LS.vw)*h;LS.w+=LS.vw*h;
    }
    const k1=1-Math.exp(-dt*14);LS.p+=(LS.pt-LS.p)*k1;
    LS.s+=((LS.on?1:0)-LS.s)*(1-Math.exp(-dt*16));
    LS.e+=(Math.min(1,Math.abs(LS.vx)/650)-LS.e)*(1-Math.exp(-dt*18));
    if(Math.abs(LS.tx-LS.x)<.05&&Math.abs(LS.vx)<.5){LS.x=LS.tx;LS.vx=0}
    if(Math.abs(LS.tw-LS.w)<.05&&Math.abs(LS.vw)<.5){LS.w=LS.tw;LS.vw=0}
    if(Math.abs(LS.p-LS.pt)<.01)LS.p=LS.pt;if(Math.abs(LS.s-(LS.on?1:0))<.01)LS.s=LS.on?1:0;
  }
  let lastTs=0;
  function lensUniforms(w){
    if(!isOpen()||LS.s<.02){gl.uniform4f(U.uLens,0,0,0,0);gl.uniform1f(U.uLe,0);return}
    const st=Math.min(24,Math.abs(LS.vx)*.04),press=LS.p,sc=.55+.45*LS.s;
    const hw=(LS.w+st)/2*sc+press*5,hh=(LS.h+Math.min(5,Math.abs(LS.vx)*.007)+press*5)/2*sc;
    gl.uniform4f(U.uLens,(CW-w)/2+LS.x,curTop+LS.y,hw,hh);
    gl.uniform1f(U.uLe,Math.min(1,LS.e+press*.6));
  }
  // kartu cover melayang (#cvc): dua kotak kaca (cover #cvArt + panel player #cvPl). Posisi dibaca dari layout (bisa digeser),
  // ukuran/transparansi dari transform + opacity CSS tiap frame, jadi kaca ikut animasi muncul-hilang dan ikut saat digeser.
  function cardBox(el,cc,s,tx,ty,u){
    const w=el.offsetWidth,h=el.offsetHeight;
    // posisi pusat kotak di koordinat stage; skala animasi dihitung dari pusat kartu (transform-origin kartu = pusat grup)
    const gx=cc.offsetLeft+cc.offsetWidth/2,gy=cc.offsetTop+cc.offsetHeight/2;
    const bx=cc.offsetLeft+el.offsetLeft+w/2,by=cc.offsetTop+el.offsetTop+h/2;
    gl.uniform4f(u,gx+(bx-gx)*s+tx,gy+(by-gy)*s+ty,w/2*s,h/2*s);
  }
  function cardUniforms(){
    const cc=document.getElementById('cvc');
    let op=0;
    if(cc){op=parseFloat(getComputedStyle(cc).opacity)||0}
    if(!cc||op<.01){gl.uniform4f(U.uCard,0,0,0,0);gl.uniform4f(U.uCard2,0,0,0,0);gl.uniform4f(U.uCard3,0,0,0,0);gl.uniform2f(U.uCardR,0,0);gl.uniform1f(U.uCardA,0);return}
    const cs=getComputedStyle(cc);let s=1,tx=0,ty=0;
    if(cs.transform&&cs.transform!=='none'){try{const m=new DOMMatrixReadOnly(cs.transform);s=m.a||1;tx=m.e;ty=m.f}catch{}}
    const a=document.getElementById('cvFr');       // v5.2: satu bingkai kaca (cover + panel di dalamnya)
    if(a)cardBox(a,cc,s,tx,ty,U.uCard);else gl.uniform4f(U.uCard,0,0,0,0);
    gl.uniform4f(U.uCard2,0,0,0,0);
    const l=document.getElementById('cvLyP');   // v5.2: panel lirik (kartu diperbesar)
    if(l&&l.offsetWidth>2)cardBox(l,cc,s,tx,ty,U.uCard3);else gl.uniform4f(U.uCard3,0,0,0,0);
    gl.uniform2f(U.uCardR,34*s,34*s);
    gl.uniform1f(U.uCardA,op);
  }
  function lens(r,instant){
    if(!r){LS.on=false;poke(400);return}
    const first=!LS.on||instant;
    LS.tx=r.x;LS.tw=r.w;LS.y=r.y;LS.h=r.h;
    if(first){LS.x=LS.tx;LS.w=LS.tw;LS.vx=LS.vw=0;if(!LS.on)LS.s=0}
    LS.on=true;poke(900);
  }
  function press(v){LS.pt=v?1:0;poke(600)}

  const VS='attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0.,1.);}';
  const FS=`precision highp float;
varying vec2 v;
uniform sampler2D T;uniform vec2 can;uniform vec2 sz;uniform vec2 rad;uniform vec4 map;uniform float dark;uniform float has;uniform vec2 tx;uniform vec4 uLens;uniform float uLe;uniform vec4 uCard;uniform vec4 uCard2;uniform vec4 uCard3;uniform vec2 uCardR;uniform float uCardA;uniform float uTop;
float lsdf(vec2 p){vec2 q=abs(p-uLens.xy)-(uLens.zw-vec2(uLens.w));return length(max(q,0.))+min(max(q.x,q.y),0.)-uLens.w;}
float sdf(vec2 p){vec2 c=vec2(can.x*.5,uTop+sz.y*.5);vec2 h=sz*.5;float r=p.y<c.y?rad.x:rad.y;r=min(r,min(h.x,h.y));
  vec2 q=abs(p-c)-(h-vec2(r));return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float cbox(vec2 p,vec4 b,float r){if(b.z<=0.)return 1e4;vec2 q=abs(p-b.xy)-(b.zw-vec2(r));return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float csdf(vec2 p){return min(min(cbox(p,uCard,uCardR.x),cbox(p,uCard2,uCardR.y)),cbox(p,uCard3,uCardR.y));}
float sdfAll(vec2 p){return min(sdf(p),csdf(p));}
vec3 smp(vec2 p){vec2 uv=(map.xy+p)*map.zw;return texture2D(T,clamp(uv,vec2(.001),vec2(.999))).rgb;}
vec3 blur(vec2 p,float r){
  vec3 c=smp(p)*.28;
  c+=smp(p+vec2(r,0.))*.12+smp(p-vec2(r,0.))*.12+smp(p+vec2(0.,r))*.12+smp(p-vec2(0.,r))*.12;
  c+=smp(p+vec2(r,r)*.7)*.06+smp(p-vec2(r,r)*.7)*.06+smp(p+vec2(r,-r)*.7)*.06+smp(p+vec2(-r,r)*.7)*.06;
  return c;}
void main(){
  vec2 p=v*can;
  float dI=sdf(p),dC=csdf(p);
  float d=min(dI,dC);
  float a=1.-smoothstep(-.8,.8,d);
  if(a<=0.){gl_FragColor=vec4(0.);return;}
  if(dC<dI)a*=uCardA;                          // kartu cover memudar/muncul bareng animasi CSS-nya
  vec2 e=vec2(1.,0.);
  vec2 n=normalize(vec2(sdfAll(p+e.xy)-sdfAll(p-e.xy),sdfAll(p+e.yx)-sdfAll(p-e.yx))+1e-5);
  float depth=max(-d,0.);
  float W=min(18.,min(sz.x,sz.y)*.2);
  float t=clamp(1.-depth/W,0.,1.);
  float bend=t*t*(.55+.45*t)*26.;            // seberapa jauh isi di tepi "ditarik"
  vec3 col;
  if(has>.5){
    float br=1.6+t*2.4;
    float cr=blur(p+n*bend*1.00,br).r;
    float cg=blur(p+n*bend*1.07,br).g;
    float cb=blur(p+n*bend*1.15,br).b;
    col=vec3(cr,cg,cb);
    float l=dot(col,vec3(.299,.587,.114));
    col=mix(vec3(l),col,1.32);                // warna lebih hidup, seperti kaca iOS
    col=(col-.5)*1.03+.5;col*=1.05;
    float l2=dot(col,vec3(.299,.587,.114));col*=1.-smoothstep(.5,.9,l2)*.3;   // wallpaper terang: sedikit digelapkan biar teks putih tetap terbaca
  }else col=vec3(.5,.55,.62);
  col=mix(col,vec3(.03,.045,.07),dark);     // gelap tipis (Glass tint)
  col+=vec3(.05)*max(1.-(p.y-uTop)/sz.y,0.)*.6;           // sedikit terang di atas
  // cahaya: kiri-atas terang, kanan-bawah agak redup (dua sisi, seperti iOS)
  float ang=dot(n,normalize(vec2(-.62,-.78)));
  float s1=pow(max(ang,0.),1.6),s2=pow(max(-ang,0.),1.8)*.6;
  float edgeTop=(rad.x<1.)?smoothstep(0.,7.,p.y-uTop):1.;   // gaya notch: sisi atas menempel layar, rimnya nggak perlu
  float rim=(1.-smoothstep(0.,1.7,depth))*edgeTop;
  col+=vec3(1.)*rim*(.22+.78*(s1+s2))*.95;
  float glow=t*t*t*edgeTop;
  col+=vec3(.9,.95,1.)*glow*(.10+.34*(s1+s2));
  col=mix(col,vec3(1.),pow(t,4.)*.05);
  col=clamp(col,0.,1.);
  if(uLens.z>0.){                              // lensa menu: kaca kecil yang membiaskan + memperbesar isi di bawahnya
    float ld=lsdf(p);
    col*=1.-.20*(1.-smoothstep(0.,10.,ld))*step(0.,ld);          // bayangan lembut di sekitar lensa
    float la=1.-smoothstep(-.7,.7,ld);
    if(la>0.){
      vec2 ln=normalize(vec2(lsdf(p+e.xy)-lsdf(p-e.xy),lsdf(p+e.yx)-lsdf(p-e.yx))+1e-5);
      float dp=max(-ld,0.);
      float tl=clamp(1.-dp/max(3.,uLens.w*.6),0.,1.);
      float bl=tl*tl*(.5+.5*tl)*(10.+9.*uLe);
      vec2 sp=uLens.xy+(p-uLens.xy)*(.82-.07*uLe);               // isi diperbesar
      vec3 lc;
      if(has>.5){
        float r1=.8+tl*1.7;
        lc=vec3(blur(sp+ln*bl,r1).r,blur(sp+ln*bl*1.1,r1).g,blur(sp+ln*bl*1.22,r1).b);
        float l=dot(lc,vec3(.299,.587,.114));lc=mix(vec3(l),lc,1.4);
        float l2=dot(lc,vec3(.299,.587,.114));lc*=1.-smoothstep(.5,.9,l2)*.28;
        lc=mix(lc,col,.38)+vec3(.05+.05*uLe);
      }else lc=col+vec3(.1);
      float g=dot(ln,normalize(vec2(-.62,-.78)));
      float q1=pow(max(g,0.),1.5),q2=pow(max(-g,0.),1.7)*.6;
      float rm=1.-smoothstep(0.,1.5,dp);
      lc+=vec3(1.)*rm*(.28+.72*(q1+q2))*.95;
      lc+=vec3(.9,.95,1.)*tl*tl*tl*(.08+.32*(q1+q2));
      col=mix(col,clamp(lc,0.,1.),la);
    }
  }
  gl_FragColor=vec4(col*a,a);
}`;

  function sh(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s}
  function init(host,opts){
    getCfg=opts.cfg;isOpen=opts.isOpen;
    try{
      gl=cvs.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'low-power',preserveDrawingBuffer:false});
      if(!gl)return false;
      prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
      if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
      const loc=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
      ['T','can','sz','rad','map','dark','has','tx','uLens','uLe','uCard','uCard2','uCard3','uCardR','uCardA','uTop'].forEach(k=>U[k]=gl.getUniformLocation(prog,k));
      tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));
      gl.uniform1i(U.T,0);
      host.insertBefore(cvs,host.firstChild);   // v4.11: host = #island (dulu #clip)
      ok=true;resize();return true;
    }catch(e){console.warn('liquid glass off:',e&&e.message);ok=false;return false}
  }
  function resize(){
    if(!ok)return;const z=parseFloat(document.getElementById('stage').style.zoom)||1;
    CW=Math.max(1,Math.round((window.innerWidth||720)/z));CH=Math.max(1,Math.round((window.innerHeight||580)/z));
    let dpr=Math.min(2,(window.devicePixelRatio||1))*z;
    if(CW*CH*dpr*dpr>2.6e6)dpr=Math.max(.5,Math.sqrt(2.6e6/(CW*CH)));   // window melebar (kartu cover terbuka): batasi resolusi kanvas biar GPU tetap ringan
    const w=Math.round(CW*dpr),h=Math.round(CH*dpr);if(cvs.width!==w||cvs.height!==h){cvs.width=w;cvs.height=h}
    gl.viewport(0,0,cvs.width,cvs.height);
  }
  function draw(){
    if(!ok)return;
    const isl=document.getElementById('island'),clip=document.getElementById('clip'),c=getCfg();if(!c)return;
    const z=parseFloat(document.getElementById('stage').style.zoom)||1;
    const cs=getComputedStyle(clip);
    let w=Math.min(CW,isl.offsetWidth),h=Math.min(CH,isl.offsetHeight);
    // animasi bounce-close: kaca sekarang di luar #clip, jadi ukurannya disamakan dengan transform clip (origin atas-tengah)
    if(cs.transform&&cs.transform!=='none'){try{const m=new DOMMatrixReadOnly(cs.transform);w*=m.a||1;h*=m.d||1}catch{}}
    const rt=parseFloat(cs.borderTopLeftRadius)||0,rb=parseFloat(cs.borderBottomLeftRadius)||0;
    const top=isl.offsetTop||0;curTop=top;
    const vw=window.innerWidth||1,vh=window.innerHeight||1;
    gl.useProgram(prog);
    gl.uniform2f(U.can,CW,CH);gl.uniform2f(U.sz,w,h);gl.uniform2f(U.rad,rt,rb);
    // posisi kanvas di dalam window (px viewport) -> koordinat tekstur
    gl.uniform4f(U.map,0,0,z/vw,z/vh);gl.uniform1f(U.uTop,top);
    gl.uniform1f(U.dark,Math.min(.6,Math.max(0,(c.tint||0)/100*.42)));
    gl.uniform1f(U.has,has?1:0);
    lensUniforms(w);
    cardUniforms();
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
  // gambar ulang selama transisi ukuran island (ukuran & radius berubah tiap frame), lalu berhenti
  function loop(ts){raf=0;const dt=lastTs?(ts-lastTs)/1000:.016;lastTs=ts||0;lensStep(dt||.016);draw();if(performance.now()<until||lensBusy())raf=requestAnimationFrame(loop);else lastTs=0}
  function poke(ms=850){until=Math.max(until,performance.now()+ms);if(!raf&&ok)raf=requestAnimationFrame(loop)}

  // gambar masuk sebagai biner JPEG -> ImageBitmap -> tekstur, lalu bitmap langsung dibebaskan (tanpa <img>, tanpa data URL base64)
  async function load(data){
    let bmp;
    if(typeof data==='string'){bmp=await new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(new Error('img'));im.src=data})}
    else bmp=await createImageBitmap(new Blob([data],{type:'image/jpeg'}));
    try{gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bmp);
      winSize=[bmp.width,bmp.height];has=true}
    finally{if(bmp.close)bmp.close()}
  }
  const active=()=>{const c=getCfg();return ok&&c&&c.glass&&c.liquid&&!document.hidden&&!document.body.classList.contains('fs-hidden')};
  async function grab(){
    if(busy||!active())return;busy=true;
    try{
      const u=await window.api.grabBg();
      if(u){await load(u);fails=0;document.body.classList.add('lg');poke(60)}
      else if(++fails>=3){has=false;document.body.classList.remove('lg')}
    }catch{if(++fails>=3){has=false;document.body.classList.remove('lg')}}
    busy=false;
  }
  // jadwal capture: tiap 2 detik saat terbuka, 15 detik saat pill; berhenti kalau glass/liquid mati
  function tick(){clearTimeout(timer);timer=setTimeout(async()=>{await grab();tick()},isOpen()?2000:15000)}
  function clearTexture(){
    if(!ok||!gl||!tex)return;
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));
    has=false;document.body.classList.remove('lg');
  }
  function sync(){
    const on=active();
    document.body.classList.toggle('lgx',!!(ok&&getCfg()&&getCfg().glass&&getCfg().liquid));
    if(!on){clearTexture();clearTimeout(timer);timer=0;return}
    if(!timer)tick();
    grab();poke(300);
  }
  return {init,sync,poke,grab,resize,lens,press,get ok(){return ok},get has(){return has}};
})();
