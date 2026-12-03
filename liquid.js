/* Liquid glass sungguhan.
   Main process mengambil gambar layar di belakang island (window island sendiri disembunyikan dari capture).
   Gambar itu digambar ulang oleh shader WebGL ke dalam bentuk island: sedikit blur, warna lebih hidup,
   tepi membiaskan (membengkok) isi di belakangnya, ada pecahan warna tipis di rim, dan kilau specular
   dari kiri atas dan kanan bawah.
   v5.2.3: capture REAL-TIME. Layar di belakang island dibuka sebagai aliran video (getUserMedia desktop) dan tiap frame barunya
   langsung jadi tekstur shader, jadi kaca ikut bergerak bareng video/jendela/wallpaper di belakangnya. Lebih berat di GPU/RAM, tapi cuma
   selama Real refraction nyala. Kalau aliran video gagal dibuka, otomatis balik ke tangkapan layar berkala (cara lama).
   v0.5.4 (hemat RAM/GPU/CPU, efek visual sama):
   - Aliran capture dibatasi CAP (dulu 1920x1080): kaca di-blur shader, jadi resolusi segitu nggak kelihatan bedanya, tapi frame pool + tekstur jauh lebih kecil.
   - Frame rate capture turun ke FPS.idle saat island diam, naik ke FPS.busy saat island terbuka / kartu / animasi (applyConstraints, aman kalau gagal).
   - Kanvas WebGL cuma seukuran area island (SUB) selama kartu cover tertutup; melebar penuh hanya saat kartu terbuka (cardOn). Dulu selalu selebar layar.
   - Saat kartu terbuka, shader cuma menggambar kotak island + kotak kartu (scissor), bukan seluruh layar.
   - Nggak ada lagi alokasi per frame (DOMMatrixReadOnly), elemen DOM di-cache, uniform kartu dilewati kalau kartu nggak tampil.
   - FIX: kalau konteks WebGL hilang (driver reset, sleep/resume, RDP) kaca dulu mati selamanya dan island jadi transparan. Sekarang dibangun ulang otomatis. */
const Liquid=(()=>{
  /* ---- pengaturan hemat (ubah angka di sini kalau mau lebih tajam / lebih hemat) ---- */
  const CAP={w:1440,h:810};                  // resolusi maks aliran capture layar (1920x1080 = cara lama; 1280x720 = paling hemat)
  const FPS={busy:60,idle:30};               // fps capture: island terbuka/animasi vs diam
  const SUB={w:800,h:420};                   // kanvas kecil di area island (css px stage), dipakai selama kartu cover tertutup
  const SUBCANVAS=true,SCISSOR=true;         // false = perilaku lama (kanvas selebar window / gambar seluruh kanvas)
  let CW=720,CH=580,curTop=0;                // v5.1: ukuran STAGE (css px, dihitung di resize()), island di tengah-atas, kartu cover bisa di mana saja
  const R={x:0,y:0,w:720,h:580};             // v0.5.4: kotak kanvas di dalam stage (css px). Kecil di area island, penuh saat kartu terbuka
  let cardFull=false,cardT=0;                // kartu cover tampil -> kanvas melebar penuh
  const cvs=document.createElement('canvas');cvs.id='lg';
  let gl=null,prog=null,tex=null,U={},ok=false,has=false,until=0,raf=0,fails=0,timer=0,busy=false,winSize=[1,1],getCfg=()=>null,isOpen=()=>false;
  // --- real-time capture ---
  let live=null,liveStarting=false,liveFails=0,liveRetry=0,frameNew=false,liveSeen=false,texW=0,texH=0,lastUp=0,rateHi=true,rateT=0,rateFail=0;
  const BG={wx:0,wy:0,dw:0,dh:0};            // posisi window di dalam layar + ukuran layar (DIP), dari main process

  // lensa menu: posisi & lebar dikejar pegas, melar sesuai kecepatan (seperti tab bar iOS), membesar saat ditekan
  // Phase 2: share the lens spring constants with island.js.
  const LK=Anim.SPRING.lens.stiffness,LC=Anim.SPRING.lens.damping;
  const LS={on:false,x:0,w:36,vx:0,vw:0,tx:0,tw:36,y:15,h:28,s:0,p:0,pt:0,e:0};
  const lensBusy=()=>isOpen()&&LS.on&&(Math.abs(LS.tx-LS.x)>.05||Math.abs(LS.vx)>.5||Math.abs(LS.tw-LS.w)>.05||Math.abs(LS.vw)>.5||Math.abs(LS.p-LS.pt)>.01||Math.abs(LS.s-1)>.01);
  function lensStep(dt){
    dt=Math.min(dt,.04);const n=3,h=dt/n;
    for(let i=0;i<n;i++){
      LS.vx+=(LK*(LS.tx-LS.x)-LC*LS.vx)*h;LS.x+=LS.vx*h;
      LS.vw+=(LK*(LS.tw-LS.w)-LC*LS.vw)*h;LS.w+=LS.vw*h;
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
  // kartu cover melayang (#cvc): kotak kaca (#cvSurf = cover + panel lirik nyambung). Posisi dibaca dari layout (bisa digeser),
  // ukuran/transparansi dari transform + opacity CSS tiap frame, jadi kaca ikut animasi muncul-hilang dan ikut saat digeser.
  const CB=[0,0,0,0];                        // kotak kartu terakhir (pusat x,y + setengah lebar,tinggi) buat scissor
  let cardVis=false;
  function cardBox(el,cc,s,tx,ty,u){
    const w=el.offsetWidth,h=el.offsetHeight;
    // posisi pusat kotak di koordinat stage; skala animasi dihitung dari pusat kartu (transform-origin kartu = pusat grup)
    const gx=cc.offsetLeft+cc.offsetWidth/2,gy=cc.offsetTop+cc.offsetHeight/2;
    const bx=cc.offsetLeft+el.offsetLeft+w/2,by=cc.offsetTop+el.offsetTop+h/2;
    CB[0]=gx+(bx-gx)*s+tx;CB[1]=gy+(by-gy)*s+ty;CB[2]=w/2*s;CB[3]=h/2*s;
    gl.uniform4f(u,CB[0],CB[1],CB[2],CB[3]);
  }
  function cardOff(){gl.uniform4f(U.uCard,0,0,0,0);gl.uniform4f(U.uCard2,0,0,0,0);gl.uniform4f(U.uCard3,0,0,0,0);gl.uniform2f(U.uCardR,0,0);gl.uniform1f(U.uCardA,0);cardVis=false}
  function cardUniforms(){
    const cc=elCvc;
    if(!cc||!cardFull){cardOff();return}                     // kartu belum/nggak tampil: lewati getComputedStyle + layout
    const op=parseFloat(csCvc.opacity)||0;
    if(op<.01){cardOff();return}
    const t=parseTf(csCvc.transform,TV),s=t.a,tx=t.e,ty=t.f;
    // Nara-Island v0.5: kartu cover + panel lirik = SATU kotak kaca nyambung (#cvSurf melebar bareng panel lirik), bukan dua kotak terpisah
    if(elSurf){cardBox(elSurf,cc,s,tx,ty,U.uCard);cardVis=true}else{gl.uniform4f(U.uCard,0,0,0,0);cardVis=false}
    gl.uniform4f(U.uCard2,0,0,0,0);gl.uniform4f(U.uCard3,0,0,0,0);
    gl.uniform2f(U.uCardR,34*s,34*s);
    gl.uniform1f(U.uCardA,op);
  }
  /* cache elemen + parser transform tanpa alokasi (dulu: getElementById berulang + new DOMMatrixReadOnly tiap frame) */
  let elStage=null,elIsl=null,elClip=null,elCvc=null,elSurf=null,csClip=null,csCvc=null;
  const TC={s:'',a:1,d:1,e:0,f:0},TV={s:'',a:1,d:1,e:0,f:0};
  function refs(){
    if(elIsl)return;
    elStage=document.getElementById('stage');elIsl=document.getElementById('island');elClip=document.getElementById('clip');
    elCvc=document.getElementById('cvc');elSurf=document.getElementById('cvSurf');
    csClip=getComputedStyle(elClip);if(elCvc)csCvc=getComputedStyle(elCvc);
  }
  function parseTf(str,o){                    // "matrix(a,b,c,d,e,f)" / "matrix3d(...)" / "none"; hasil sama seperti DOMMatrixReadOnly .a .d .e .f
    if(str===o.s)return o;                    // transform sama seperti frame lalu: nggak perlu parse lagi
    o.s=str;o.a=1;o.d=1;o.e=0;o.f=0;
    if(!str||str==='none')return o;
    const i=str.indexOf('(');if(i<0)return o;
    const p=str.slice(i+1,str.length-1).split(',');
    if(str.charCodeAt(6)===51){if(p.length>=14){o.a=+p[0]||1;o.d=+p[5]||1;o.e=+p[12]||0;o.f=+p[13]||0}}
    else if(p.length>=6){o.a=+p[0]||1;o.d=+p[3]||1;o.e=+p[4]||0;o.f=+p[5]||0}
    return o;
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
uniform sampler2D T;uniform vec2 can;uniform vec2 org;uniform float stw;uniform vec2 sz;uniform vec2 rad;uniform vec4 map;uniform float dark;uniform float has;uniform vec2 tx;uniform vec4 uLens;uniform float uLe;uniform vec4 uCard;uniform vec4 uCard2;uniform vec4 uCard3;uniform vec2 uCardR;uniform float uCardA;uniform float uTop;
float lsdf(vec2 p){vec2 q=abs(p-uLens.xy)-(uLens.zw-vec2(uLens.w));return length(max(q,0.))+min(max(q.x,q.y),0.)-uLens.w;}
float sdf(vec2 p){vec2 c=vec2(stw*.5,uTop+sz.y*.5);vec2 h=sz*.5;float r=p.y<c.y?rad.x:rad.y;r=min(r,min(h.x,h.y));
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
  vec2 p=org+v*can;                            // koordinat STAGE (kanvas bisa lebih kecil dari stage)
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
  // membangun program shader + buffer + tekstur. Dipisah dari init() supaya bisa diulang setelah konteks WebGL hilang
  function build(){
    prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const loc=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
    ['T','can','org','stw','sz','rad','map','dark','has','tx','uLens','uLe','uCard','uCard2','uCard3','uCardR','uCardA','uTop'].forEach(k=>U[k]=gl.getUniformLocation(prog,k));
    tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));
    gl.uniform1i(U.T,0);
    texW=texH=0;has=false;
  }
  function init(host,opts){
    getCfg=opts.cfg;isOpen=opts.isOpen;
    try{
      gl=cvs.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'low-power',preserveDrawingBuffer:false});
      if(!gl)return false;
      build();
      // FIX v0.5.4: konteks hilang (reset driver, sleep/resume, RDP) dulu nggak ditangani: kaca mati selamanya dan island jadi transparan.
      cvs.addEventListener('webglcontextlost',e=>{
        e.preventDefault();ok=false;has=false;texW=texH=0;
        cancelAnimationFrame(raf);raf=0;stopLive();clearTimeout(timer);timer=0;
        document.body.classList.remove('lg');          // CSS cadangan (kaca bening) langsung menggantikan
      });
      cvs.addEventListener('webglcontextrestored',()=>{
        try{build();ok=true;lastSize='';resize();sync();poke(400)}catch(e){ok=false;console.warn('liquid restore gagal:',e&&e.message)}
      });
      host.insertBefore(cvs,host.firstChild);   // v4.11: host = #island (dulu #clip)
      ok=true;resize();return true;
    }catch(e){console.warn('liquid glass off:',e&&e.message);ok=false;return false}
  }
  let lastSize='';
  function resize(){
    if(!ok)return;const z=parseFloat(document.getElementById('stage').style.zoom)||1;
    CW=Math.max(1,Math.round((window.innerWidth||720)/z));CH=Math.max(1,Math.round((window.innerHeight||580)/z));
    // v0.5.4: kanvas cuma seukuran area island (lebar paritas sama stage supaya x bulat) selama kartu cover tertutup
    let rw=CW,rh=CH,rx=0;
    if(SUBCANVAS&&!cardFull){rw=Math.min(CW,SUB.w);rw=CW-2*Math.floor((CW-rw)/2);rh=Math.min(CH,SUB.h);rx=(CW-rw)/2}
    R.x=rx;R.y=0;R.w=rw;R.h=rh;
    let dpr=Math.min(2,(window.devicePixelRatio||1))*z;
    if(rw*rh*dpr*dpr>2.6e6)dpr=Math.max(.5,Math.sqrt(2.6e6/(rw*rh)));   // window melebar (kartu cover terbuka): batasi resolusi kanvas biar GPU tetap ringan
    const w=Math.round(rw*dpr),h=Math.round(rh*dpr);
    const sig=rx+'|'+rw+'|'+rh+'|'+w+'|'+h;
    if(sig!==lastSize){
      lastSize=sig;
      const st=cvs.style;st.left=rx+'px';st.top='0px';st.width=rw+'px';st.height=rh+'px';
      if(cvs.width!==w||cvs.height!==h){cvs.width=w;cvs.height=h}
    }
    gl.viewport(0,0,cvs.width,cvs.height);
  }
  // kartu cover tampil/hilang: kanvas melebar penuh selama kartu ada, kembali kecil sesudah animasi keluarnya selesai
  function cardOn(v){
    v=!!v;clearTimeout(cardT);
    if(v){if(!cardFull){cardFull=true;resize()}poke(900);return}
    cardT=setTimeout(()=>{if(cardFull){cardFull=false;resize();poke(300)}},460);
  }
  /* kotak scissor (piksel kanvas, asal kiri-bawah) buat island + kartu: shader cuma jalan di dalam kotak ini */
  const BX=[0,0,0,0,0,0,0,0];let nBx=0;
  function addBox(x0,y0,x1,y1){
    const bw=cvs.width,bh=cvs.height,kx=bw/R.w,ky=bh/R.h;
    let a=Math.floor((x0-R.x)*kx),b=Math.floor(bh-(y1-R.y)*ky),c=Math.ceil((x1-R.x)*kx),d=Math.ceil(bh-(y0-R.y)*ky);
    if(a<0)a=0;if(b<0)b=0;if(c>bw)c=bw;if(d>bh)d=bh;
    if(c<=a||d<=b)return;
    const o=nBx*4;BX[o]=a;BX[o+1]=b;BX[o+2]=c-a;BX[o+3]=d-b;nBx++;
  }
  function draw(){
    if(!ok)return;
    const c=getCfg();if(!c)return;
    refs();
    if(!cardFull&&elCvc&&elCvc.classList.contains('show')){cardOn(true);return}      // jaring pengaman: kartu tampil tapi kanvas belum lebar
    const z=parseFloat(elStage.style.zoom)||1;
    let w=Math.min(CW,elIsl.offsetWidth),h=Math.min(CH,elIsl.offsetHeight);
    // animasi bounce-close: kaca sekarang di luar #clip, jadi ukurannya disamakan dengan transform clip (origin atas-tengah)
    const tc=parseTf(csClip.transform,TC);w*=tc.a;h*=tc.d;
    const rt=parseFloat(csClip.borderTopLeftRadius)||0,rb=parseFloat(csClip.borderBottomLeftRadius)||0;
    const top=elIsl.offsetTop||0;curTop=top;
    const vw=window.innerWidth||1,vh=window.innerHeight||1;
    gl.useProgram(prog);
    gl.uniform2f(U.can,R.w,R.h);gl.uniform2f(U.org,R.x,R.y);gl.uniform1f(U.stw,CW);
    gl.uniform2f(U.sz,w,h);gl.uniform2f(U.rad,rt,rb);
    // posisi kanvas di dalam window (px viewport) -> koordinat tekstur
    if(liveSeen&&live&&BG.dw>0){           // video layar penuh: uv = (posisi window di layar + p*zoom) / ukuran layar
      gl.uniform4f(U.map,BG.wx/z,BG.wy/z,z/BG.dw,z/BG.dh);
    }else gl.uniform4f(U.map,0,0,z/vw,z/vh);
    gl.uniform1f(U.uTop,top);
    gl.uniform1f(U.dark,Math.min(.6,Math.max(0,(c.tint||0)/100*.42)));
    gl.uniform1f(U.has,has?1:0);
    lensUniforms(w);
    cardUniforms();
    gl.disable(gl.SCISSOR_TEST);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    if(SCISSOR&&cardFull){
      // kanvas penuh (kartu terbuka): gambar cuma kotak island + kotak kartu, bukan seluruh layar
      nBx=0;const M=6;
      addBox((CW-w)/2-M,top-M,(CW+w)/2+M,top+h+M);
      if(cardVis)addBox(CB[0]-CB[2]-M,CB[1]-CB[3]-M,CB[0]+CB[2]+M,CB[1]+CB[3]+M);
      gl.enable(gl.SCISSOR_TEST);
      for(let i=0;i<nBx;i++){gl.scissor(BX[i*4],BX[i*4+1],BX[i*4+2],BX[i*4+3]);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
      gl.disable(gl.SCISSOR_TEST);
    }else gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
  // gambar ulang selama transisi ukuran island (ukuran & radius berubah tiap frame), lalu berhenti
  function loop(ts){raf=0;const dt=lastTs?(ts-lastTs)/1000:.016;lastTs=ts||0;if(frameNew)uploadLive();lensStep(dt||.016);draw();if(performance.now()<until||lensBusy())raf=requestAnimationFrame(loop);else lastTs=0}
  function poke(ms=850){until=Math.max(until,performance.now()+ms);if(!raf&&ok)raf=requestAnimationFrame(loop);if(live)rateSoon(ms)}
  // v0.5.4: frame rate capture ikut aktivitas. Island terbuka/animasi = FPS.busy; diam = FPS.idle (separuh kerja capture + upload tekstur).
  function setRate(hi){
    if(hi===rateHi||!live||rateFail>=2)return;
    const tr=live.stream.getVideoTracks()[0];if(!tr||!tr.applyConstraints)return;
    const f=hi?FPS.busy:FPS.idle;rateHi=hi;
    try{tr.applyConstraints({frameRate:{ideal:f,max:f}}).catch(()=>{rateFail++;rateHi=true})}catch{rateFail++;rateHi=true}
  }
  function rateSoon(ms){
    setRate(true);clearTimeout(rateT);
    rateT=setTimeout(function down(){
      if(!live)return;
      if(isOpen()||cardFull||performance.now()<until){rateT=setTimeout(down,1200);return}
      setRate(false);
    },ms+1500);
  }

  // gambar masuk sebagai biner JPEG -> ImageBitmap -> tekstur, lalu bitmap langsung dibebaskan (tanpa <img>, tanpa data URL base64)
  async function load(data){
    let bmp;
    if(typeof data==='string'){bmp=await new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(new Error('img'));im.src=data})}
    else bmp=await createImageBitmap(new Blob([data],{type:'image/jpeg'}));
    if(liveSeen&&live){if(bmp.close)bmp.close();return}     // aliran real-time sudah jalan: tangkapan berkala nggak boleh menimpa tekstur
    try{gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bmp);
      texW=texH=0;winSize=[bmp.width,bmp.height];has=true}
    finally{if(bmp.close)bmp.close()}
  }
  const active=()=>{const c=getCfg();return ok&&c&&c.glass&&c.liquid&&!document.hidden&&!document.body.classList.contains('fs-hidden')};
  async function grab(){
    if(busy||!active()||(live&&liveSeen))return;busy=true;
    try{
      const u=await window.api.grabBg();
      if(u){await load(u);fails=0;document.body.classList.add('lg');poke(60)}
      else if(++fails>=3){has=false;document.body.classList.remove('lg')}
    }catch{if(++fails>=3){has=false;document.body.classList.remove('lg')}}
    busy=false;
  }
  // jadwal capture: tiap 2 detik saat terbuka, 15 detik saat pill; berhenti kalau glass/liquid mati
  function tick(){clearTimeout(timer);timer=setTimeout(async()=>{if(!(live&&liveSeen))await grab();tick()},isOpen()?2000:15000)}

  /* ---------- real-time capture ---------- */
  function uploadLive(){
    frameNew=false;
    const v=live&&live.video;if(!v||v.readyState<2||!v.videoWidth)return;
    try{
      gl.bindTexture(gl.TEXTURE_2D,tex);
      if(texW===v.videoWidth&&texH===v.videoHeight)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,v);
      else{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,v);texW=v.videoWidth;texH=v.videoHeight}
      if(!liveSeen){liveSeen=true;liveFails=0}
      has=true;document.body.classList.add('lg');
    }catch(e){console.warn('live upload',e&&e.message);stopLive();liveFails++}
  }
  function onVideoFrame(now){
    const lv=live;if(!lv)return;
    lv.rvfc=lv.video.requestVideoFrameCallback(onVideoFrame);
    // pill diam (island tertutup, kartu tertutup) cukup ~30 fps; terbuka / ada kartu / ada animasi = secepat capture
    const busyNow=isOpen()||document.body.classList.contains('cv')||performance.now()<until;
    if(!busyNow&&now-lastUp<(rateHi?33:22))return;   // idle: ~30 fps (stream 30 fps -> semua frame lolos)
    lastUp=now;frameNew=true;
    if(!raf&&ok)raf=requestAnimationFrame(loop);
  }
  async function refreshBgWin(){try{const i=await window.api.bgWin();if(i)Object.assign(BG,i)}catch{}}
  async function startLive(){
    if(live||liveStarting||liveFails>=3||!ok||!window.api||!window.api.bgSrc||!navigator.mediaDevices)return;
    if(performance.now()<liveRetry)return;
    liveStarting=true;
    try{
      const src=await window.api.bgSrc();
      if(!src||!src.id)throw new Error('no source');
      Object.assign(BG,src);
      if(!active())return;
      const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{mandatory:{
        chromeMediaSource:'desktop',chromeMediaSourceId:src.id,
        maxWidth:CAP.w,maxHeight:CAP.h,maxFrameRate:FPS.busy}}});
      if(!active()){stream.getTracks().forEach(t=>t.stop());return}
      const video=document.createElement('video');
      video.muted=true;video.playsInline=true;video.srcObject=stream;
      video.style.cssText='position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
      document.documentElement.appendChild(video);
      await video.play();
      const lv={stream,video,rvfc:0};live=lv;liveSeen=false;
      stream.getVideoTracks()[0].addEventListener('ended',()=>{if(live===lv){stopLive();liveRetry=performance.now()+1500;setTimeout(sync,1600)}});
      lv.rvfc=video.requestVideoFrameCallback(onVideoFrame);
      rateHi=true;rateFail=0;
      poke(1000);
    }catch(e){
      liveFails++;liveRetry=performance.now()+(liveFails<3?4000:0);
      console.warn('liquid live capture gagal, pakai tangkapan berkala:',e&&e.message);
    }finally{liveStarting=false}
  }
  function stopLive(){
    const lv=live;live=null;liveSeen=false;frameNew=false;texW=texH=0;clearTimeout(rateT);rateHi=true;
    if(!lv)return;
    try{if(lv.video.cancelVideoFrameCallback)lv.video.cancelVideoFrameCallback(lv.rvfc)}catch{}
    try{lv.stream.getTracks().forEach(t=>t.stop())}catch{}
    try{lv.video.pause();lv.video.srcObject=null;lv.video.remove()}catch{}
  }
  window.api&&window.api.onBgWin&&window.api.onBgWin(i=>{Object.assign(BG,i);poke(200)});
  window.api&&window.api.onBgDisp&&window.api.onBgDisp(()=>{stopLive();liveFails=0;liveRetry=0;setTimeout(sync,300)});
  addEventListener('resize',()=>{if(live)refreshBgWin()});
  function clearTexture(){
    if(!ok||!gl||!tex)return;
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));
    has=false;document.body.classList.remove('lg');
  }
  function sync(){
    const on=active();
    document.body.classList.toggle('lgx',!!(ok&&getCfg()&&getCfg().glass&&getCfg().liquid));
    if(!on){stopLive();liveFails=0;clearTexture();clearTimeout(timer);timer=0;return}
    if(!timer)tick();
    startLive();                // real-time; tangkapan berkala di bawah jadi gambar pertama + cadangan kalau aliran gagal
    grab();poke(300);
  }
  return {init,sync,poke,grab,resize,lens,press,cardOn,get ok(){return ok},get has(){return has}};
})();
