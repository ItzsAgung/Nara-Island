const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const pad=n=>String(n).padStart(2,'0'),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);

/* ---------- teks (id / en) ---------- */
const TX={
 id:{lang:'id-ID',noMedia:'Tidak ada media yang diputar',paused:' (dijeda)',pomo:'Pomodoro',todo:'To-do',water:'Air minum',cal:'Kalender',wid:'Widget',
  focus:'Fokus',short:'Istirahat pendek',long:'Istirahat panjang',longSeg:'Panjang',ready:'Siap',running:'Berjalan',pausedP:'Dijeda',start:'Mulai',pause:'Jeda',resume:'Lanjut',
  round:'Putaran ini',sessions:'sesi',noTasks:'Belum ada tugas',add:'Tambah',done:'selesai',more:'lainnya',of:'dari',min:'mnt',
  today:'Hari ini',wT1:'Pengingat',wT2:'Air',wset:'Atur minum',wGoal:'Target (ml)',wFrom:'Ingatkan dari',wTo:'Sampai jam',wInt:'Jeda pengingat (menit)',save:'Simpan',cancel:'Batal',edit:'Edit Task',editOn:'Mode Edit',delDone:'Hapus',chgOn:'Charger terpasang',chgOff:'Charger dilepas',next:'Berikutnya',remOff:'Pengingat mati',goalHit:'Target tercapai',drinkBtn:'Minum',placeholder:'Tulis tugas lalu Enter',focusDone:'Fokus selesai. Waktunya istirahat',breakDone:'Istirahat selesai. Ayo fokus',drink:'Waktunya minum air',
  pg_home:'Beranda',allDone:'Semua selesai',left:'tersisa',pg_music:'Musik',pg_pomodoro:'Pomodoro',pg_todo:'To-do',pg_water:'Air minum',pg_calendar:'Kalender',pg_widgets:'Widget',pg_settings:'Pengaturan',
  fin:'Selesai',mediaErr:'Pembaca media bermasalah',mediaErrHint:'Buka Pengaturan > About buat lihat detailnya'},
 en:{lang:'en-GB',noMedia:'Not Playing',paused:' (paused)',pomo:'Pomodoro',todo:'To-do',water:'Water',cal:'Calendar',wid:'Widgets',
  focus:'Focus',short:'Short break',long:'Long break',longSeg:'Long',ready:'Ready',running:'Running',pausedP:'Paused',start:'Start',pause:'Pause',resume:'Resume',
  round:'This round',sessions:'sessions',noTasks:'No tasks yet',add:'Add',done:'done',more:'more',of:'of',min:'min',
  today:'Today',wT1:'Water',wT2:'Reminder',wset:'Drink settings',wGoal:'Goal (ml)',wFrom:'Remind from',wTo:'Until',wInt:'Remind every (min)',save:'Save',cancel:'Cancel',edit:'Edit Task',editOn:'Edit Mode',delDone:'Delete',chgOn:'Charger plugged',chgOff:'Charger unplugged',next:'Next',remOff:'Reminder off',goalHit:'Goal reached',drinkBtn:'Drink',placeholder:'Type a task, press Enter',focusDone:'Focus done. Time for a break',breakDone:'Break over. Back to focus',drink:'Time to drink water',
  pg_home:'Home',allDone:'All done',left:'left',pg_music:'Music',pg_pomodoro:'Pomodoro',pg_todo:'To-do',pg_water:'Water',pg_calendar:'Calendar',pg_widgets:'Widgets',pg_settings:'Settings',
  fin:'Done',mediaErr:'Media reader problem',mediaErrHint:'Open Settings > About for details'}
};
let cfg=null;
const tr=k=>(TX[cfg&&cfg.lang]||TX.id)[k];

/* ---------- state ---------- */
const isl=$('#island'),body=document.body;
let media={status:'none',key:''},mAt=0,art='',shownArt='',pending=null,pendingSys=null;
let lyr=[],lyrIdx=-1,wasLy=false,chgPill=null,chgT;
let open=false,page='home',toast=null,toastT,ntfCur=null,ntfQ=[],ntfT,miniTx='',ntfShown=null,mas=false,hov=false,focusing=false,editMode=false,fullscreen=false;
function applyFsHidden(){
  const hidden=!!cfg?.hideFullscreen&&fullscreen;
  body.classList.toggle('fs-hidden',hidden);
  if(hidden)api.ignore(true);
}
let idleT,leaveT,hoverT,shrinkT,lastWheel=0,lastRemind=Date.now(),lastDay='';
let bat={level:1,charging:false},lastCharging=null,dockSig='',hSig='';
let sys=null,hudK=null,hudT,brRot=0;            // volume / kecerahan / baterai dari sys.ps1
let acRGB=null,artT;                             // warna dominan cover
let cvOpen=false,cvArt='',cvT;                   // kartu cover melayang (v4.11)
const P={phase:'focus',n:1,run:false,end:0,left:1500,total:1500};
const ORDER=['home','music','pomodoro','todo','water','calendar','widgets'];
const DI={home:'home',music:'note',pomodoro:'timer',todo:'todo',water:'drop',calendar:'cal',widgets:'grid'};
const plist=()=>{const l=ORDER.filter(k=>cfg.pages[k]!==false);return l.length?l:['music']};
const playing=()=>media.status==='Playing';
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const waterMl=()=>cfg.waterLog.d===today()?cfg.waterLog.ml:0;
const plog=()=>cfg.pomoLog.d===today()?cfg.pomoLog:{sessions:0,min:0};
const mmss=s=>{s=Math.max(0,Math.floor(s));return pad(Math.floor(s/60))+':'+pad(s%60)};
const cv=document.createElement('canvas').getContext('2d');
const tw=s=>{cv.font='600 13px "Segoe UI Variable Text","Segoe UI",system-ui,sans-serif';return cv.measureText(s).width};

/* ---------- ikon statis ---------- */
$$('[data-ring]').forEach(e=>e.innerHTML='<span class="ring"></span><span class="bolt">'+svg('bolt')+'</span>');
$('#navL').innerHTML=svg('chevL');$('#navR').innerHTML=svg('chevR');
$('#bLy').innerHTML=svg('quote');$('#bPrev').innerHTML=svg('prev');$('#bNext').innerHTML=svg('next');
$('#bPlay').innerHTML='<span class="ic ip">'+svg('play')+'</span><span class="ic ia">'+svg('pause')+'</span>';   // dua ikon ditumpuk, CSS yang morph
$('#pRst').innerHTML=svg('reset');$('#wUndo').innerHTML=svg('reset');$('#art').innerHTML=svg('note');$('#gear').innerHTML=svg('gear');
$('#hcFocus .ic').innerHTML=svg('timer');$('#hcTask .ic').innerHTML=svg('todo');$('#hcWater .ic').innerHTML=svg('drop');
$('#hcTask .go').innerHTML=svg('chevR');$('#hcWater .go').innerHTML=svg('plus');$('#chgIc').innerHTML=svg('bolt');$('#wSetBtn').innerHTML=svg('gear');$('#wSetX').innerHTML=svg('x');$('#wSetGl').innerHTML=svg('drop');

/* ---------- bentuk & ukuran pill ---------- */
function pillTxt(){
  if(chgPill)return chgPill;
  if(toast)return toast;
  if(playing()&&cfg.pillLyrics&&cfg.lyrics&&lyr.length&&lyrIdx>=0)return{icon:'note',text:lyr[lyrIdx].text||'♪'};
  return null;
}
const lyricsShown=()=>open&&page==='music'&&cfg.lyrics&&cfg.lyricsPanel&&lyr.length>0;
let lastTx='',lastIc='';
function setTx(p){
  if(p.text!==lastTx){const t=$('#tx');t.classList.remove('sw');void t.offsetWidth;t.textContent=p.text;t.classList.add('sw');lastTx=p.text}
  if(p.icon!==lastIc){$('#ti').innerHTML=svg(p.icon);lastIc=p.icon}
}
function layout(){
  if(!cfg)return;
  const pt=pillTxt(),ly=lyricsShown();
  // auto-shrink: mengecil kalau kursor nggak di island (notifikasi & HUD tetap muncul normal)
  const shr=!!cfg.autoShrink&&!hov&&!open&&!toast&&!hudK&&!ntfCur;
  let v;
  if(open)v='exp';else if(hudK)v='hud';else if(chgPill)v='chg';else if(ntfCur)v='ntf';else if(toast)v='txt';else if(shr)v='idle';else if(pt)v='txt';else if(mas&&!playing())v='mas';else v='idle';
  let w,h,rb;
  if(v==='exp'){w=ly?720:600;h=240;rb=34}
  else if(v==='hud'){w=300;h=44;rb=22}
  else if(v==='chg'){w=270;h=52;rb=26}
  else if(v==='ntf'){w=clamp(Math.ceil(Math.max(tw(ntfCur.title)*1.08,tw(ntfCur.text)*.95,tw(ntfCur.app)*.8))+104,300,540);h=60;rb=30}
  else if(v==='txt'){w=clamp(Math.ceil(tw(pt.text))+74,toast?230:200,700);h=38;rb=19}   // lebar ngikutin panjang baris lirik
  else if(v==='mas'){w=190;h=36;rb=18}
  else if(shr){w=P.run?150:playing()?112:98;h=24;rb=12}
  else{const mn=cfg.minimal&&!playing()&&!P.run;w=P.run?236:mn?132:190;h=mn?30:36;rb=h/2}
  isl.style.width=w+'px';isl.style.height=h+'px';
  isl.style.setProperty('--rb',rb+'px');isl.style.setProperty('--rt',cfg.style==='floating'?rb+'px':'0px');
  isl.dataset.v=(v==='txt'&&toast)?'toast':v;
  isl.dataset.n=ntfCur?'1':'';
  isl.classList.toggle('open',v==='exp');
  ['idle','txt','mas','hud','chg','ntf'].forEach(k=>$('#p-'+k).classList.toggle('on',k===v));
  if(v==='txt')setTx(pt);
  body.classList.toggle('ly',ly);
  updMini();updNtfo();
  if(ly!==wasLy){wasLy=ly;applyTint();setTimeout(markLyr,650)}
}
// v5.2 hemat RAM: buang sampah JS (gc() aktif lewat --expose-gc) sebentar setelah island/kartu menutup dan tiap 2 menit; animasi nggak disentuh
let gcT;
function idleGc(){clearTimeout(gcT);gcT=setTimeout(()=>{try{if(window.gc&&!open&&!cvOpen)window.gc()}catch{}},2500)}
setInterval(()=>{try{if(window.gc&&!open&&!cvOpen)window.gc()}catch{}},120000);
function setOpen(v){
  if(open===v)return;
  open=v;Liquid.grab();Liquid.poke();if(v){mas=false;if(!plist().includes(page))page=plist()[0];renderPages(true);$('#backdrop').classList.add('on')}
  else{$('#backdrop').classList.remove('on');idleGc()}
  layout();arm();
}
function bounceClose(){
  if(!open)return;
  const clip=$('#clip');
  clip.classList.remove('bounce-close');void clip.offsetWidth;clip.classList.add('bounce-close');
  setTimeout(()=>{clip.classList.remove('bounce-close');setOpen(false)},230);
}
$('#backdrop').onclick=e=>{if(e.target===e.currentTarget)bounceClose()};
function scheduleClose(){
  clearTimeout(leaveT);
  leaveT=setTimeout(()=>{if(!hov&&!focusing)setOpen(false)},cfg.openOn==='hover'?700:1500);
}
isl.onmouseenter=()=>{hov=true;Liquid.grab();clearTimeout(leaveT);clearTimeout(shrinkT);api.ignore(false);arm();
  if(cfg.autoShrink&&!open)layout();                                      // kesentuh: balik ke ukuran normal
  if(cfg.openOn==='hover'&&!cfg.autoShrink&&!open)hoverT=setTimeout(()=>setOpen(true),160)};
isl.onmouseleave=()=>{hov=false;clearTimeout(hoverT);if(!focusing&&!cvHov&&!cvDrag)api.ignore(true);arm();
  if(open)scheduleClose();
  else if(cfg.autoShrink){clearTimeout(shrinkT);shrinkT=setTimeout(layout,350)}};
isl.onclick=e=>{e.stopPropagation();if(!open)setOpen(true)};
isl.addEventListener('wheel',e=>{
  if(!open)return;const now=Date.now(),d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
  if(now-lastWheel<380||Math.abs(d)<8)return;lastWheel=now;go(d>0?1:-1)},{passive:true});

/* mascot muncul kalau idle lama dan nggak ada lagu */
function arm(){clearTimeout(idleT);if(mas){mas=false;layout()}idleT=setTimeout(tickIdle,(cfg?cfg.idleSec:60)*1000)}
function tickIdle(){
  if(!open&&!hov&&cfg.mascot&&!playing()&&!toast){mas=true;layout()}else idleT=setTimeout(tickIdle,5000);
}

/* ---------- halaman / mode / dock ---------- */
// pil kaca (lensa) di menu: geser ke tombol aktif dengan pegas, melar lalu mengerut (mode glass)
let lensPage='';
const CL={x:0,w:36,vx:0,vw:0,tx:0,tw:36,p:0,raf:0,t:0};let lpress=0;
function clStep(ts){
  const dt=Math.min(.04,(ts-CL.t)/1000||.016);CL.t=ts;const n=3,h=dt/n;
  for(let i=0;i<n;i++){CL.vx+=(260*(CL.tx-CL.x)-20*CL.vx)*h;CL.x+=CL.vx*h;CL.vw+=(300*(CL.tw-CL.w)-24*CL.vw)*h;CL.w+=CL.vw*h}
  CL.p+=(lpress-CL.p)*(1-Math.exp(-dt*14));
  const L=$('#lens'),sp=Math.abs(CL.vx),st=Math.min(22,sp*.04);
  if(L){L.style.width=(CL.w+st)+'px';L.style.transform=`translateX(${(CL.x-st/2).toFixed(2)}px)`;
    L.style.scale=`${(1+CL.p*.14+Math.min(.08,sp*.0001)).toFixed(3)} ${(1+CL.p*.12+Math.min(.06,sp*.00008)).toFixed(3)}`}
  const busy=sp>.5||Math.abs(CL.vw)>.5||Math.abs(CL.tx-CL.x)>.05||Math.abs(CL.tw-CL.w)>.05||Math.abs(CL.p-lpress)>.01;
  CL.raf=busy?requestAnimationFrame(clStep):0;
}
const clKick=()=>{if(!CL.raf){CL.t=performance.now();CL.raf=requestAnimationFrame(clStep)}};
function moveLens(opening){
  const L=$('#lens'),b=$('#dock button.on');if(!L)return;
  if(!b||!cfg.glass||!b.offsetWidth){L.style.opacity='0';if(Liquid.ok)Liquid.lens(null);return}
  const first=lensPage==='',same=lensPage===page;
  // lensa liquid glass (shader): pegas + melar saat bergerak, posisi dihitung dari tombol aktif
  if(cfg.glass&&Liquid.ok){const T=$('#top');Liquid.lens({x:T.offsetLeft+b.offsetLeft+b.offsetWidth/2,w:b.offsetWidth+6,y:T.offsetTop+b.offsetTop+b.offsetHeight/2,h:28},first||!!opening)}
  // lensa kaca CSS (cadangan / Real refraction mati): gerakan pegas yang sama, tampilan lebih sederhana
  L.style.opacity='1';L.style.transition='opacity .2s';
  CL.tx=b.offsetLeft;CL.tw=b.offsetWidth+4;
  if(first||opening){CL.x=CL.tx;CL.w=CL.tw;CL.vx=CL.vw=0}
  if(opening){body.classList.remove('dock-anim');void body.offsetWidth;body.classList.add('dock-anim')}
  clKick();
  lensPage=page;
}
function renderPages(opening){
  const l=plist();if(!l.includes(page))page=l[0];
  const ci=l.indexOf(page);
  $$('.page').forEach(p=>{const i=l.indexOf(p.dataset.p);p.classList.toggle('cur',p.dataset.p===page);p.classList.toggle('bf',i>=0&&i<ci)});
  const sig=l.join()+cfg.lang;
  if(sig!==dockSig){dockSig=sig;
    $('#dock').innerHTML='<i id="lens" aria-hidden="true"></i>'+l.map(k=>`<button data-k="${k}" title="${tr('pg_'+k)}">${svg(DI[k])}</button>`).join('');lensPage='';
    $('#dots').innerHTML=l.map(k=>`<button class="dt" data-k="${k}" title="${tr('pg_'+k)}"></button>`).join('');
    $('#gear').title=tr('pg_settings')}
  // dot aktif memanjang (lebarnya dianimasikan CSS), dot lama mengecil lagi
  $$('#dock button,#dots .dt').forEach(b=>b.classList.toggle('on',b.dataset.k===page));
  moveLens(opening);
  body.classList.toggle('one',l.length<2);body.classList.toggle('pg-home',page==='home');
  if(page==='home')renderHome();
  if(page==='calendar')renderCal();
  if(page==='widgets')renderWidgets();
}
function setPage(k){page=k;renderPages();layout();arm()}
function go(d){const l=plist();setPage(l[(l.indexOf(page)+d+l.length)%l.length])}
$('#navL').onclick=e=>{e.stopPropagation();go(-1)};
$('#navR').onclick=e=>{e.stopPropagation();go(1)};
const pick=e=>{e.stopPropagation();const b=e.target.closest('button');if(b)setPage(b.dataset.k)};
$('#dock').onclick=pick;$('#dots').onclick=pick;
$('#dock').addEventListener('pointerdown',e=>{if(e.button===0&&cfg&&cfg.glass){Liquid.press(true);lpress=1;clKick()}});
['pointerup','pointercancel','blur'].forEach(t=>addEventListener(t,()=>{Liquid.press(false);lpress=0;clKick()}));
$('#gear').onclick=e=>{e.stopPropagation();api.openSettings()};

/* ---------- ring status ---------- */
function updRing(){
  let v=null,c='var(--g)',chg=false;
  if(cfg.ring==='water'){v=Math.min(1,waterMl()/cfg.water.goal);c='var(--b)'}
  else if(cfg.ring==='todo'){const n=cfg.todos.length;v=n?cfg.todos.filter(x=>x.d).length/n:0}
  else if(cfg.ring==='auto'){
    if(sys&&sys.bat){if(sys.bat.has){v=sys.bat.pct/100;chg=sys.bat.chg}}     // PC desktop tanpa baterai: ring disembunyiin
    else{v=bat.level;chg=bat.charging}
    if(v!==null&&v<=.2&&!chg)c='var(--r)';
  }
  $$('[data-ring]').forEach(e=>{e.hidden=v===null;e.classList.toggle('chg',chg);
    e.style.setProperty('--lv',Math.round((v||0)*100));e.style.setProperty('--c',c)});
}
if(navigator.getBattery)navigator.getBattery().then(b=>{
  const u=()=>{const next=!!b.charging,changed=lastCharging!==null&&next!==lastCharging;bat={level:b.level,charging:next};lastCharging=next;if(cfg){updRing();if(changed)chargeEvent(next)}};u();b.onlevelchange=u;b.onchargingchange=u}).catch(()=>{});
function chargeEvent(charging){
  isl.classList.remove('charge-pulse');void isl.offsetWidth;isl.classList.add('charge-pulse');
  setTimeout(()=>isl.classList.remove('charge-pulse'),1100);
  chgPill={icon:'bolt',text:charging?tr('chgOn'):tr('chgOff')};
  $('#chgTx').textContent=chgPill.text;clearTimeout(chgT);layout();
  chgT=setTimeout(()=>{chgPill=null;layout()},2600);
}

/* ---------- jam ---------- */
let lastClk='',lastClkSt=null;
function clock(){
  if(!cfg)return;
  const d=new Date(),t=pad(d.getHours())+':'+pad(d.getMinutes()),st=body.classList.contains('st');
  // teks jam & tanggal cuma ditulis ulang kalau menitnya berganti (dulu tiap detik, termasuk saat island tertutup)
  if(t!==lastClk||st!==lastClkSt){
    lastClk=t;lastClkSt=st;
    $('#clk').textContent=$('#clk2').textContent=t;
    $('#dt').textContent=d.toLocaleDateString(tr('lang'),st?{weekday:'short',day:'numeric',month:'short'}:{weekday:'short',day:'numeric',month:'short',year:'numeric'});   // CPU & RAM lagi tampil: tahun dilepas biar muat
  }
  if(open&&page==='home')renderHome();
  const day=today();if(day!==lastDay){lastDay=day;renderCal();renderWater();renderP();updRing()}
  if(open&&page==='widgets')renderWidgets();
}

/* ---------- warna cover (tema mode hitam) ---------- */
function rgb2hsl(r,g,b){
  r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let h=0,s=0;
  if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h/=6}
  return[h,s,l];
}
function hsl2rgb(h,s,l){
  if(!s){const v=Math.round(l*255);return[v,v,v]}
  const f=(p,q,t)=>{if(t<0)t+=1;if(t>1)t-=1;return t<1/6?p+(q-p)*6*t:t<1/2?q:t<2/3?p+(q-p)*(2/3-t)*6:p};
  const q=l<.5?l*(1+s):l+s-l*s,p=2*l-q;
  return[f(p,q,h+1/3),f(p,q,h),f(p,q,h-1/3)].map(v=>Math.round(v*255));
}
const mimeOf=b=>b.startsWith('iVBOR')?'png':b.startsWith('UklGR')?'webp':b.startsWith('R0lGOD')?'gif':b.startsWith('Qk')?'bmp':'jpeg';
const artUrl=b=>'data:image/'+mimeOf(b)+';base64,'+b;
function pickColor(im){
  const N=24,c=document.createElement('canvas');c.width=c.height=N;
  const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,N,N);
  const d=x.getImageData(0,0,N,N).data;let r=0,g=0,b=0,w=0,ar=0,ag=0,ab=0;
  for(let i=0;i<d.length;i+=4){
    const R=d[i],G=d[i+1],B=d[i+2],mx=Math.max(R,G,B),mn=Math.min(R,G,B),s=mx?(mx-mn)/mx:0,vv=mx/255;
    ar+=R;ag+=G;ab+=B;
    const k=s*s*(vv>.18?vv:0)+1e-4;                // utamakan piksel yang berwarna dan cukup terang
    r+=R*k;g+=G*k;b+=B*k;w+=k;
  }
  const n=d.length/4;
  if(w/n<.02){                                      // cover hitam-putih/abu-abu
    const [h,s,l]=rgb2hsl(ar/n,ag/n,ab/n);return hsl2rgb(h,Math.min(s,.2),clamp(l,.3,.42));
  }
  const [h,s,l]=rgb2hsl(r/w,g/w,b/w);
  return hsl2rgb(h,clamp(s,.5,.9),clamp(l,.34,.5));
}
// Cover asli (bisa 600x600+) cuma dipakai sekali buat ambil warna, lalu diganti versi 512x512 JPEG (~40-60 KB, cukup tajam buat kartu cover besar).
// Dulu base64 penuh + bitmap penuh ditahan terus di RAM renderer selama lagunya diputar.
function setCoverColor(b64,key){
  const im=new Image();
  const done=()=>{im.onload=im.onerror=null;im.removeAttribute('src')};
  im.onload=()=>{
    if(key!==undefined&&key!==media.key){done();return}             // lagu sudah ganti selagi gambar dimuat
    try{acRGB=pickColor(im)}catch{acRGB=null}
    try{
      const S=512,c=document.createElement('canvas');c.width=c.height=S;
      const w=im.naturalWidth||S,h=im.naturalHeight||S,m=Math.min(w,h),x=c.getContext('2d');
      x.drawImage(im,(w-m)/2,(h-m)/2,m,m,0,0,S,S);
      const u=c.toDataURL('image/jpeg',.86);c.width=c.height=0;
      if(u.length>100&&u.length<b64.length)art=u.slice(u.indexOf(',')+1);
    }catch{}
    done();applyTint();updMedia();
  };
  im.onerror=()=>{done();acRGB=null;applyTint()};
  im.src=artUrl(b64);
}
function applyTint(){
  // v4.11: tombol lirik (ikon kutip) sekarang jadi saklar Cover colors untuk SEMUA halaman island yang terbuka
  // (Home, Pomodoro, To-do, Air, Kalender, Widget, Musik). Mati = hitam polos. Pill (island tertutup) tetap hitam.
  // Toggle Cover colors di Settings tetap jadi saklar utamanya.
  const on=!!(acRGB&&cfg&&cfg.coverTheme&&cfg.lyricsPanel&&media.status!=='none'&&media.title);
  body.classList.toggle('cth',on);
  if(acRGB)for(const el of [$('#tint'),$('#cvFr'),$('#cvLyP')]){const s=el.style;s.setProperty('--acr',acRGB[0]);s.setProperty('--acg',acRGB[1]);s.setProperty('--acb',acRGB[2])}
}

/* ---------- musik ---------- */
const LYR_LEAD=.2;                               // detik: kompensasi telat polling + IPC, biar baris lirik pas waktunya
let scrub=null;                                   // posisi (detik) selagi bar ditahan/digeser, null = nggak lagi scrub
function curPos(){
  if(scrub!==null)return scrub;
  if(media.status==='none')return 0;
  const p=(media.pos||0)+(playing()?(performance.now()-mAt)/1000:0);
  return media.dur?Math.min(p,media.dur):p;
}
function updProg(){
  const p=curPos(),d=media.dur||0;
  $('#el').textContent=mmss(p);$('#rm').textContent=d?'-'+mmss(d-p):'--:--';
  $('#fill').style.width=d?Math.min(100,p/d*100)+'%':'0%';
  if(cvOpen)updCardInfo(p,d);
}
function updMedia(){
  const none=media.status==='none'||!media.title;
  $('#tt').textContent=none?(media.err?tr('mediaErr'):tr('noMedia')):media.title;
  $('#ar').textContent=none?(media.err?tr('mediaErrHint'):''):(media.artist||'')+(playing()?'':tr('paused'));
  body.classList.toggle('pl',playing());          // ikon play/pause dianimasikan CSS lewat class ini
  const a=art&&cfg.showArt?art:'';
  if(a!==shownArt){shownArt=a;const el=$('#art');el.style.backgroundImage=a?`url("${artUrl(a)}")`:'';el.classList.toggle('has',!!a)}
  $('#bLy').classList.toggle('on',!!cfg.lyricsPanel);
  if(cvOpen){if(!a)setCard(false);else if(art!==cvArt)updCard()}
  updProg();
}
let coverT;
// kalau Windows/aplikasinya belum ngasih thumbnail, cari cover dari web (iTunes/Deezer) lewat proses utama
async function fetchCover(m){
  if(art||!cfg||!(cfg.showArt||cfg.coverTheme)||m.key!==media.key)return;
  const k=m.key,r=await api.cover({title:m.title,artist:m.artist}).catch(()=>null);
  if(!r||k!==media.key||art)return;
  art=r;setCoverColor(r,k);updMedia();
}
function gotMedia(m){
  const changed=m.key!==media.key,was=playing();
  if(changed){
    art='';lyr=[];lyrIdx=-1;$('#ly').innerHTML='';try{cvClrLy()}catch{}if(m.key&&cfg.lyrics)loadLyrics(m);
    clearTimeout(artT);artT=setTimeout(()=>{if(!art){acRGB=null;applyTint()}},10000);   // lagu baru tanpa cover: tema balik polos
    clearTimeout(coverT);if(m.key&&m.status!=='none'&&m.title)coverT=setTimeout(()=>fetchCover(m),2200);
  }
  if(m.art){art=m.art;setCoverColor(m.art,m.key)}
  // jam lagu dijaga tetap menerus: data dari Windows datang tiap ~0,8 dtk dan posisinya kadang mundur/maju 0,1-0,5 dtk
  // (pembulatan + telat IPC), yang bikin baris lirik bolak-balik. Selisih kecil dicampur pelan, selisih besar (seek) langsung diikuti.
  if(!changed&&was&&m.status==='Playing'&&scrub===null&&m.dur&&media.dur===m.dur){
    const exp=curPos(),df=m.pos-exp;
    if(Math.abs(df)<1.2)m={...m,pos:exp+df*.35};
  }
  media=m;mAt=performance.now();
  if(m.status==='none'||!m.title){acRGB=null;art=''}
  updMedia();applyTint();
  if(changed||was!==playing()){layout();arm()}
}
api.onMedia(m=>{if(cfg)return gotMedia(m);
  pending=(pending&&pending.key===m.key&&pending.art&&!m.art)?{...m,art:pending.art}:m});   // cover cuma dikirim sekali per lagu, jangan sampai kebuang

/* ---------- lirik mini di bawah artis (panel lirik tertutup) ---------- */
function updMini(){
  const el=$('#mlt');if(!el)return;
  const on=!!(cfg&&cfg.lyrics&&cfg.miniLyric!==false&&lyr.length&&!lyricsShown());
  body.classList.toggle('ml-on',on);
  const t=on&&lyrIdx>=0&&lyr[lyrIdx]?(lyr[lyrIdx].text||'♪'):'';
  if(t!==miniTx){miniTx=t;el.textContent=t;el.classList.remove('sw');void el.offsetWidth;if(t)el.classList.add('sw')}
}
/* ---------- notifikasi Windows di notch ---------- */
const ntfHtml=n=>`<span class="ni">${svg('bell')}</span><span class="nc"><small>${esc(n.app)}</small><b>${esc(n.title)}</b>${n.text?`<span>${esc(n.text)}</span>`:''}</span>`;
function updNtfo(){
  const o=$('#ntfo');if(!o)return;
  const show=!!(ntfCur&&open);
  if(show&&ntfShown!==ntfCur){o.innerHTML=ntfHtml(ntfCur);o.style.animation='none';void o.offsetWidth;o.style.animation=''}
  o.hidden=!show;ntfShown=show?ntfCur:null;
}
function showNtf(n){
  ntfCur=n;chime();
  const p=$('#p-ntf');p.innerHTML=ntfHtml(n);
  clearTimeout(ntfT);
  const ms=Math.min(9000,4200+(n.title.length+n.text.length)*35);      // teks panjang tampil lebih lama
  ntfT=setTimeout(endNtf,ms);
  layout();
}
function endNtf(){
  clearTimeout(ntfT);ntfCur=null;layout();
  if(ntfQ.length)ntfT=setTimeout(()=>{if(!ntfCur&&ntfQ.length)showNtf(ntfQ.shift())},380);
}
$('#ntfo').onclick=e=>{e.stopPropagation();endNtf()};

async function loadLyrics(m){
  const k=m.key,r=await api.lyrics({title:m.title,artist:m.artist,album:m.album,dur:m.dur});
  if(k!==media.key||!cfg.lyrics)return;
  lyr=r&&r.length?r:[];buildLyr();updMedia();layout();
}
function buildLyr(){
  $('#ly').innerHTML=lyr.map(l=>`<p>${esc(l.text)||'♪'}</p>`).join('');
  lyrIdx=-1;lyrTick();markLyr();
}
function markLyr(){
  try{cvMarkLy()}catch{}                              // v5.2: kartu cover ikut (lirik mini + panel lirik)
  const ps=$('#ly').children;if(!ps.length)return;
  [...ps].forEach((p,i)=>p.classList.toggle('on',i===lyrIdx));
  const el=ps[Math.max(0,lyrIdx)],box=$('.lyr').clientHeight;
  $('#ly').style.transform=`translateY(${box/2-(el.offsetTop+el.offsetHeight/2)}px)`;
}
function lyrTick(){
  if(!lyr.length)return;
  const p=curPos()+LYR_LEAD+(cfg.lyricOffset||0);let i=lyrIdx;
  if(i<0||lyr[i].t>p||(lyr[i+1]&&lyr[i+1].t<=p)){i=-1;for(let k=0;k<lyr.length;k++){if(lyr[k].t<=p)i=k;else break}}
  if(i!==lyrIdx){lyrIdx=i;markLyr();layout()}
}
new ResizeObserver(()=>markLyr()).observe($('.lyr'));

// animasi klik tombol: class dipasang sebentar lalu dicabut lagi pas animasinya selesai
function pop(b,cls){b.classList.remove('pop','go');void b.offsetWidth;b.classList.add(cls);b.onanimationend=()=>b.classList.remove('pop','go')}
$('#bPlay').onclick=()=>{
  pop($('#bPlay'),'pop');
  if(media.status==='none')return;
  api.ctl('toggle');media={...media,pos:curPos(),status:playing()?'Paused':'Playing'};mAt=performance.now();updMedia();layout();
};
$('#bPrev').onclick=()=>{pop($('#bPrev'),'go');api.ctl('prev')};
$('#bNext').onclick=()=>{pop($('#bNext'),'go');api.ctl('next')};
$('#bLy').onclick=()=>api.setCfg({lyricsPanel:!cfg.lyricsPanel});

/* ---------- kartu cover melayang (v5.1) ---------- */
// Cover kecil dipencet -> kartu muncul melayang: cover besar + panel player di bawahnya (judul, durasi, prev/play/next).
// Bisa digeser (tarik bagian mana saja yang bukan tombol/bar), posisinya diingat. Cover dipencet (tanpa geser) = tutup.
// Kartu hidup sendiri: tetap tampil walau island menutup. Saat kartu terbuka window island melebar jadi selebar layar (tetap tembus klik).
// Mode hitam: cover penuh + panel gelap. Mode Glass: bingkai & panel kaca bening (Real refraction = shader di liquid.js).
const cvc=$('#cvc'),cvImg=$('#cvImg');
let cvX=0,cvY=null,cvDrag=null,cvHov=false;      // cvX: geser dari tengah, cvY: jarak dari atas (null = default tepat di bawah island)
try{const sp=JSON.parse(localStorage.getItem('cvPos')||'null');if(sp&&isFinite(sp.x)&&isFinite(sp.y)){cvX=sp.x;cvY=sp.y}}catch{}
const stageZ=()=>parseFloat($('#stage').style.zoom)||1;
// v5.2: ukuran kartu (lebar cover, 240..520px) + mode lirik (panel lirik di kanan). Diingat antar sesi.
const CV_MIN=240,CV_MAX=520,CV_DEF=308,CV_GAP=12,CV_LR=1.12,CV_H=440/308;      // CV_H: tinggi bingkai relatif ke lebarnya
let cvW=CV_DEF,cvLy=false,cvMvT;
try{const z=JSON.parse(localStorage.getItem('cvSz')||'null');if(z&&isFinite(z.w))cvW=clamp(Math.round(z.w),CV_MIN,CV_MAX);cvLy=!!(z&&z.ly)}catch{}
const cvLW=()=>Math.round(cvW*CV_LR);
const cvTot=()=>cvW+(cvLy?CV_GAP+cvLW():0);
const cvHt=()=>Math.round(cvW*CV_H);
const cvSave=()=>{try{localStorage.setItem('cvSz',JSON.stringify({w:cvW,ly:cvLy}))}catch{}};
function cvSize(){
  const st=cvc.style;st.setProperty('--cvw',cvW+'px');st.setProperty('--k',(cvW/CV_DEF).toFixed(4));
  st.setProperty('--cvlw',cvLW()+'px');st.setProperty('--cvt',cvTot()+'px');
  cvc.classList.toggle('ly',cvLy);$('#cvLyB').classList.toggle('on',cvLy);
}
$('#cvLyB').innerHTML=svg('quote');$('#cvPrev').innerHTML=svg('prev');$('#cvNext').innerHTML=svg('next');
$('#cvPlay').innerHTML='<span class="ic ip">'+svg('play')+'</span><span class="ic ia">'+svg('pause')+'</span>';
function cvPlace(){
  // batas pakai ukuran layar (bukan ukuran window) supaya hasilnya sama sebelum dan sesudah window melebar
  const z=stageZ(),vw=screen.width/z,vh=screen.height/z,w=cvW,h=cvc.offsetHeight||cvHt();
  const lo=-(vw/2-w/2-6),hi=vw/2+w/2-cvTot()-6;                // batas kiri/kanan: seluruh grup (kartu + panel lirik) harus muat di layar
  const x=clamp(cvX,lo,Math.max(lo,hi));
  const y=clamp(cvY===null?(isl.offsetTop||0)+240+12:cvY,4,Math.max(4,vh-h-6));
  cvc.style.setProperty('--cvx',x+'px');cvc.style.setProperty('--cvy',y+'px');
  return{x,y};
}
function updCard(){
  cvArt=art;
  cvImg.style.backgroundImage=art?`url("${artUrl(art)}")`:'';
}
const setTxt=(el,t)=>{if(el.textContent!==t)el.textContent=t};
/* lirik di kartu (v5.2): baris kecil di bawah artis + panel lirik besar di kanan (gaya lirik di island) */
const cvLyL=$('#cvLyL'),cvLyIn=$('#cvLyIn'),cvMlT=$('#cvMlT');
let cvMiniTx='';
function cvMini(){
  const t=(cfg&&cfg.lyrics&&lyr.length&&lyrIdx>=0&&lyr[lyrIdx])?(lyr[lyrIdx].text||'♪'):'';
  if(t===cvMiniTx)return;
  cvMiniTx=t;cvMlT.textContent=t;cvMlT.classList.remove('sw');void cvMlT.offsetWidth;if(t)cvMlT.classList.add('sw');
}
function cvClrLy(){cvLyL.innerHTML='';cvMiniTx='';cvMlT.textContent=''}
function cvMarkLy(){
  cvMini();
  if(!cvOpen||!cvLy)return;
  if(cvLyL.children.length!==lyr.length)cvLyL.innerHTML=lyr.map(l=>`<p>${esc(l.text)||'♪'}</p>`).join('');
  const ps=cvLyL.children;if(!ps.length)return;
  for(let i=0;i<ps.length;i++)ps[i].classList.toggle('on',i===lyrIdx);
  const el=ps[Math.max(0,lyrIdx)],box=cvLyIn.clientHeight;
  cvLyL.style.transform=`translateY(${box/2-(el.offsetTop+el.offsetHeight/2)}px)`;
}
function setCvLy(v){
  v=!!v;if(v===cvLy)return;
  cvLy=v;cvSave();
  cvc.classList.add('mv');clearTimeout(cvMvT);cvMvT=setTimeout(()=>cvc.classList.remove('mv'),700);   // kartu geser halus kalau harus mundur supaya muat
  cvSize();cvPlace();cvMarkLy();Liquid.poke(1000);
  setTimeout(cvMarkLy,80);                                  // hitung ulang posisi lirik setelah panel mulai melebar
}
$('#cvLyB').onclick=e=>{e.stopPropagation();setCvLy(!cvLy)};
$('#cvMl').onclick=e=>{e.stopPropagation();setCvLy(!cvLy)};

/* ubah ukuran: tarik pegangan di tepi kiri/kanan. Rasio tetap (cover persegi), isi ikut membesar/mengecil. Klik dua kali = ukuran normal */
let rz=null;
function cvMaxW(){
  const z=stageZ(),vw=screen.width/z,vh=screen.height/z,f=cvLy?1+CV_LR:1;
  return clamp(Math.min((vw-12-(cvLy?CV_GAP:0))/f,(vh-22)/CV_H),CV_MIN,CV_MAX);
}
function rzStart(e,side){
  if(e.button!==0||!cvOpen)return;
  e.stopPropagation();e.preventDefault();
  const p=cvPlace(),z=stageZ(),vw=screen.width/z;
  rz={id:e.pointerId,side,sx:e.clientX,w:cvW,L:vw/2+p.x-cvW/2,y:p.y,el:e.currentTarget};
  try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}
  cvc.classList.add('rz');
}
function rzMove(e){
  if(!rz||e.pointerId!==rz.id)return;
  const z=stageZ(),vw=screen.width/z,dx=(e.clientX-rz.sx)/z,f=cvLy?1+CV_LR:1;
  const w=clamp(Math.round(rz.w+(rz.side==='r'?dx:-dx)/f),CV_MIN,cvMaxW());
  const L=rz.side==='r'?rz.L:rz.L+(rz.w-w)*f;               // dari pegangan kiri: tepi kanan grup tetap di tempat
  cvW=w;cvX=L+w/2-vw/2;
  cvSize();cvPlace();cvMarkLy();Liquid.poke(160);
}
function rzEnd(e){
  if(!rz||e.pointerId!==rz.id)return;
  try{rz.el.releasePointerCapture(e.pointerId)}catch{}
  rz=null;cvc.classList.remove('rz');
  const p=cvPlace();cvX=p.x;cvY=p.y;cvSave();
  try{localStorage.setItem('cvPos',JSON.stringify({x:cvX,y:cvY}))}catch{}
  if(!cvHov&&!hov&&!focusing&&!cvDrag)api.ignore(true);
}
function rzReset(){
  if(!cvOpen)return;
  const z=stageZ(),vw=screen.width/z,p=cvPlace(),L=vw/2+p.x-cvW/2,f=cvLy?1+CV_LR:1;
  cvW=CV_DEF;cvX=L+cvW/2-vw/2;cvSize();const q=cvPlace();cvX=q.x;cvY=q.y;cvSave();
  try{localStorage.setItem('cvPos',JSON.stringify({x:cvX,y:cvY}))}catch{}
  cvMarkLy();Liquid.poke(600);
}
for(const [id,side] of [['#cvRzL','l'],['#cvRzR','r']]){
  const el=$(id);
  el.addEventListener('pointerdown',e=>rzStart(e,side));el.addEventListener('pointermove',rzMove);
  el.addEventListener('pointerup',rzEnd);el.addEventListener('pointercancel',rzEnd);el.addEventListener('dblclick',rzReset);
}
new ResizeObserver(()=>{if(cvOpen&&cvLy)cvMarkLy()}).observe(cvLyIn);

function updCardInfo(p,d){
  if(!cvOpen)return;
  if(p===undefined){p=curPos();d=media.dur||0}
  setTxt($('#cvTt'),media.title||'');setTxt($('#cvAr'),media.artist||'');
  setTxt($('#cvEl'),mmss(p));setTxt($('#cvRm'),d?'-'+mmss(d-p):'--:--');
  $('#cvFill').style.width=d?Math.min(100,p/d*100)+'%':'0%';
}
function setCard(v){
  v=!!(v&&art&&cfg&&cfg.showArt&&open&&page==='music');
  if(v===cvOpen){if(v&&art!==cvArt)updCard();return}
  cvOpen=v;clearTimeout(cvT);
  if(v){api.wide(true);cvc.classList.remove('mv');cvSize();cvPlace();updCard();updCardInfo();cvMarkLy();cvc.classList.add('show');setTimeout(cvMarkLy,120)}
  else{
    cvc.classList.remove('show');cvDrag=null;cvc.classList.remove('drag');
    cvHov=false;if(!hov&&!focusing)api.ignore(true);         // kartu hilang: jangan sampai window (selebar layar) masih menangkap klik
    cvT=setTimeout(()=>{if(!cvOpen){cvImg.style.backgroundImage='';cvArt='';cvLyL.innerHTML='';api.wide(false);idleGc()}},700);   // bitmap dibebaskan & window mengecil setelah animasi tutup
  }
  body.classList.toggle('cv',v);
  Liquid.grab();Liquid.poke(1000);
}
$('#art').onclick=e=>{e.stopPropagation();setCard(!cvOpen)};

// geser kartu: pointer capture, ambang 5px supaya tap biasa nggak dianggap geser
cvc.addEventListener('pointerdown',e=>{
  if(e.button!==0||!cvOpen||e.target.closest('button,#cvBar,#cvMl,.cvrz'))return;
  const p=cvPlace();
  cvDrag={id:e.pointerId,sx:e.clientX,sy:e.clientY,x:p.x,y:p.y,moved:false,onArt:!!e.target.closest('#cvArt'),ly:e.target.closest('#cvLyL p')};
  try{cvc.setPointerCapture(e.pointerId)}catch{}
});
cvc.addEventListener('pointermove',e=>{
  if(!cvDrag||e.pointerId!==cvDrag.id)return;
  const dx=e.clientX-cvDrag.sx,dy=e.clientY-cvDrag.sy;
  if(!cvDrag.moved){if(Math.hypot(dx,dy)<5)return;cvDrag.moved=true;cvc.classList.add('drag')}
  const z=stageZ();cvX=cvDrag.x+dx/z;cvY=cvDrag.y+dy/z;cvPlace();Liquid.poke(160);
});
function cvEnd(e){
  if(!cvDrag||e.pointerId!==cvDrag.id)return;
  const d=cvDrag;cvDrag=null;cvc.classList.remove('drag');
  try{cvc.releasePointerCapture(e.pointerId)}catch{}
  if(d.moved){const p=cvPlace();cvX=p.x;cvY=p.y;try{localStorage.setItem('cvPos',JSON.stringify({x:cvX,y:cvY}))}catch{}}
  else if(d.onArt&&e.type==='pointerup')setCard(false);
  else if(d.ly&&e.type==='pointerup'){const i=[...cvLyL.children].indexOf(d.ly);if(i>=0&&lyr[i])seekTo(lyr[i].t-LYR_LEAD-(cfg.lyricOffset||0))}
  if(!cvHov&&!hov&&!focusing)api.ignore(true);
}
cvc.addEventListener('pointerup',cvEnd);cvc.addEventListener('pointercancel',cvEnd);
// klik-tembus: kursor di kartu = window menangkap klik, kursor keluar = tembus lagi
cvc.onmouseenter=()=>{cvHov=true;api.ignore(false)};
cvc.onmouseleave=()=>{cvHov=false;if(!hov&&!focusing&&!cvDrag)api.ignore(true)};
// klik dua kali di panel player = kembalikan kartu ke posisi awal (di bawah island)
$('#cvPl').ondblclick=e=>{if(e.target.closest('button,#cvBar,#cvMl'))return;cvX=0;cvY=null;try{localStorage.removeItem('cvPos')}catch{}cvPlace();Liquid.poke(400)};
// kontrol di panel: pakai handler tombol yang sama dengan halaman Musik
$('#cvPrev').onclick=e=>{e.stopPropagation();$('#bPrev').onclick()};
$('#cvNext').onclick=e=>{e.stopPropagation();$('#bNext').onclick()};
$('#cvPlay').onclick=e=>{e.stopPropagation();$('#bPlay').onclick()};
$('#cvBar').onclick=e=>{e.stopPropagation();if(!media.dur)return;const r=e.currentTarget.getBoundingClientRect();seekTo(clamp((e.clientX-r.left)/r.width,0,1)*media.dur)};

// lompat ke detik tertentu (dipakai bar durasi dan klik lirik)
function seekTo(s){
  if(!media.dur)return;
  s=clamp(s,0,media.dur);
  api.ctl('seek:'+s.toFixed(1));media={...media,pos:s};mAt=performance.now();updProg();lyrIdx=-2;lyrTick();
}
// bar durasi: tahan mouse -> bar membesar + ada bulatan di ujung, geser buat ubah durasi, lepas -> balik ke ukuran biasa
const barEl=$('#bar'),progEl=barEl.parentElement;
const barAt=e=>{const r=barEl.getBoundingClientRect();return clamp((e.clientX-r.left)/r.width,0,1)*media.dur};
barEl.addEventListener('pointerdown',e=>{
  if(e.button!==0||!media.dur)return;
  e.stopPropagation();barEl.setPointerCapture(e.pointerId);
  scrub=barAt(e);progEl.classList.add('drag');updProg();lyrTick();
});
barEl.addEventListener('pointermove',e=>{
  if(scrub===null)return;
  scrub=barAt(e);updProg();lyrTick();
});
const endScrub=(e,commit)=>{
  if(scrub===null)return;
  const s=scrub;scrub=null;progEl.classList.remove('drag');
  try{barEl.releasePointerCapture(e.pointerId)}catch{}
  if(commit)seekTo(s);else{updProg();lyrIdx=-2;lyrTick()}
};
barEl.addEventListener('pointerup',e=>endScrub(e,true));
barEl.addEventListener('pointercancel',e=>endScrub(e,false));
// klik baris lirik -> langsung lompat ke durasi baris itu (offset lirik ikut dihitung)
$('#ly').addEventListener('click',e=>{
  const p=e.target.closest('p');if(!p||!lyr.length)return;
  e.stopPropagation();
  const i=[...$('#ly').children].indexOf(p);
  if(i>=0&&lyr[i])seekTo(lyr[i].t-LYR_LEAD-(cfg.lyricOffset||0));
});

/* ---------- volume, kecerahan & baterai (HUD) ---------- */
// v3.3: nilai dianimasikan di sini (requestAnimationFrame) mengejar nilai terbaru dari sys.ps1, jadi gerakannya
// halus walau data masuk tiap 40-200 ms. Isi bar pakai transform (GPU), bukan width, dan animasi nggak di-restart tiap data baru.
const HV={vol:{c:0,t:0},br:{c:0,t:0}};let hudRaf=0,hudT0=0;
const SUN={a:0,v:0};                      // sudut putar matahari (derajat) dan kecepatannya: pegas teredam, jadi muternya mengalir dan berhenti pelan
function setHv(n,v,first){
  const o=HV[n];if(v===null)return;
  if(first)o.c=o.t=v;
  else{if(hudK!==n)o.c=o.t;o.t=v}       // HUD-nya lagi nggak tampil: mulai dari nilai sebelumnya, bukan nilai basi
  if(n==='br'&&(first||hudK!=='br')){SUN.a=o.c*540;SUN.v=0}
}
function paintHud(){
  const f=$('#hFill');
  if(hudK==='br'){
    const c=clamp(HV.br.c,0,1);
    f.style.transform=`scaleX(${c.toFixed(4)})`;
    $('#hRays').style.transform=`rotate(${SUN.a.toFixed(2)}deg)`;       // makin terang makin muter ke kanan, makin redup ke kiri
    $('#hCore').setAttribute('r',(3.4+c*2).toFixed(2));$('#hSun').style.setProperty('--br',c.toFixed(3));
  }else if(hudK==='vol'){
    const o=HV.vol,c=clamp(o.c,0,1),d=o.t-o.c,v=$('#hVol').style;
    f.style.transform=`scaleX(${c.toFixed(4)})`;
    // gelombang speaker muncul pelan sesuai level; speaker "kembung" sebentar selama volume masih bergerak
    v.setProperty('--w1',clamp((c-.02)/.14,0,1).toFixed(3));
    v.setProperty('--w2',clamp((c-.34)/.14,0,1).toFixed(3));
    v.setProperty('--w3',clamp((c-.67)/.14,0,1).toFixed(3));
    v.setProperty('--bump',clamp(Math.abs(d)*4,0,.16).toFixed(3));
    v.setProperty('--ws',clamp(d*26,-2.4,2.4).toFixed(2)+'px');
  }
}
function hudStep(ts){
  const dt=clamp((ts-hudT0)/1000,.001,.05);hudT0=ts;
  const k=1-Math.exp(-dt*16);let busy=false;                            // konstanta waktu sekitar 60 ms
  for(const o of[HV.vol,HV.br]){const d=o.t-o.c;if(Math.abs(d)<.0008)o.c=o.t;else{o.c+=d*k;busy=true}}
  // matahari: pegas teredam kritis (tanpa mantul) ngejar sudut target. Tetap dihitung per frame walau nilai kecerahan loncat 10% sekali tekan
  {const W=9,tgt=clamp(HV.br.t,0,1)*540,sub=3,h=dt/sub;
   for(let i=0;i<sub;i++){SUN.v+=(W*W*(tgt-SUN.a)-2*W*SUN.v)*h;SUN.a+=SUN.v*h}
   if(Math.abs(tgt-SUN.a)<.05&&Math.abs(SUN.v)<.05){SUN.a=tgt;SUN.v=0}else busy=true}
  paintHud();hudRaf=busy?requestAnimationFrame(hudStep):0;
}
const hudKick=()=>{if(!hudRaf){hudT0=performance.now();hudRaf=requestAnimationFrame(hudStep)}};
function gotSys(s){
  const p=sys;sys=s;
  if(p&&p.bat&&s.bat&&p.bat.chg!==s.bat.chg)chargeEvent(!!s.bat.chg);
  updRing();renderStats();if(open&&page==='widgets')renderWidgets();
  const first=!p||!cfg;                                                 // data pertama cuma disimpan, nggak memicu HUD
  setHv('vol',s.vol<0?null:(s.mute?0:s.vol),first);setHv('br',s.br<0?null:s.br,first);
  if(first)return;
  if(cfg.hud.volume&&s.vol>=0&&p.vol>=0&&(Math.abs(s.vol-p.vol)>=.005||s.mute!==p.mute))showHud('vol');
  if(cfg.hud.brightness&&s.br>=0&&p.br>=0&&Math.abs(s.br-p.br)>=.005)showHud('br');
  if(hudK)hudKick();
}
function showHud(k){
  hudK=k;
  $('#p-hud').dataset.k=k;
  if(k==='vol')$('#hVol').dataset.lv=(sys.mute||sys.vol<=.005)?0:1;      // 0 = speaker dicoret (mute / nol)
  clearTimeout(hudT);hudT=setTimeout(()=>{hudK=null;layout()},1800);
  layout();paintHud();hudKick();
}
api.onSys(s=>cfg?gotSys(s):pendingSys=s);
api.onFs(v=>{fullscreen=!!v;applyFsHidden()});

/* ---------- CPU & RAM (bar atas island terbuka) ---------- */
function setStat(id,v){
  const el=$(id),e=el.querySelector('em'),t=Math.round(v)+'%';
  if(e.textContent===t)return;
  e.textContent=t;el.querySelector('i').style.transform=`scaleX(${clamp(v/100,0,1).toFixed(3)})`;el.classList.toggle('hi',v>=85);
}
function renderStats(){
  const on=!!(cfg&&cfg.stats!==false&&sys&&sys.cpu>=0&&sys.ram>=0);
  $('#stt').hidden=!on;body.classList.toggle('st',on);
  if(on){setStat('#sCpu',sys.cpu);setStat('#sRam',sys.ram)}
}

/* ---------- widget ---------- */
function renderWidgets(){
  const x={cfg,sys,now:new Date(),ml:waterMl(),plog:plog(),hist:cfg.pomoHist||{},todos:cfg.todos};
  [['#wgL',cfg.widgets.left],['#wgR',cfg.widgets.right]].forEach(([id,k])=>{
    const h=WG.render(k,x),el=$(id);if(el._h!==h){el._h=h;el.innerHTML=h}
  });
}

/* ---------- home ---------- */
const greeting=h=>cfg.lang==='en'
  ?(h<5?'Good night':h<12?'Good morning':h<18?'Good afternoon':'Good evening')
  :(h<4?'Selamat malam':h<11?'Selamat pagi':h<15?'Selamat siang':h<18?'Selamat sore':'Selamat malam');
function renderHome(){
  if(!cfg)return;
  const d=new Date(),n=cfg.todos.length,nxt=cfg.todos.find(t=>!t.d),left=cfg.todos.filter(t=>!t.d).length;
  const mm=mmss(Math.ceil(P.left));
  const ps=P.run?`${tr('running')} · ${mm}`:P.left<P.total?`${tr('pausedP')} · ${mm}`:`${tr('start')} ${Math.round(P.total/60)} ${tr('min')}`;
  [['#hGreet',greeting(d.getHours())],
   ['#hTime',pad(d.getHours())+':'+pad(d.getMinutes())],
   ['#hDate',d.toLocaleDateString(tr('lang'),{weekday:'long',day:'numeric',month:'long'})],
   ['#hcFocus b',P.phase==='focus'?tr('focus'):tr(P.phase)],['#hcFocus small',ps],
   ['#hcTask b',!n?tr('noTasks'):nxt?nxt.t:tr('allDone')],['#hcTask small',!n?tr('add'):nxt?`${left} ${tr('left')}`:`${n} ${tr('done')}`],
   ['#hcWater b',tr('water')],['#hcWater small',`${waterMl()} / ${cfg.water.goal} ml`]
  ].forEach(([q,v])=>{const e=$(q);if(e.textContent!==v)e.textContent=v});
  const g=P.run?'pause':'play';if(g!==hSig){hSig=g;$('#hcFocus .go').innerHTML=svg(g)}
  $('#hShrink').classList.toggle('on',!!cfg.autoShrink);
}
$('#hcFocus').onclick=e=>{e.stopPropagation();P.run?pPause():pStart()};      // mulai / jeda fokus langsung dari Home
$('#hcTask').onclick=e=>{e.stopPropagation();setPage('todo')};
$('#hcWater').onclick=e=>{e.stopPropagation();addWater(cfg.water.glass)};     // +1 gelas, bisa di-undo dari halaman Air minum
$('#hShrink').onclick=e=>{e.stopPropagation();api.setCfg({autoShrink:!cfg.autoShrink})};

/* ---------- pomodoro ---------- */
const pDur=ph=>(ph==='focus'?cfg.pomo.focus:ph==='short'?cfg.pomo.short:cfg.pomo.long)*60;
function pStart(){P.run=true;P.end=Date.now()+P.left*1000;layout();renderP()}
function pPause(){P.left=Math.max(0,(P.end-Date.now())/1000);P.run=false;layout();renderP()}
function pReset(){P.phase='focus';P.n=1;P.run=false;P.total=P.left=pDur('focus');layout();renderP()}
function pFinish(){
  const was=P.phase;P.run=false;
  if(was==='focus'){
    const l=plog(),d=today(),hist=cfg.pomoHist||{};
    api.setCfg({pomoLog:{d,sessions:l.sessions+1,min:l.min+cfg.pomo.focus},pomoHist:{[d]:(hist[d]||0)+cfg.pomo.focus}});
    P.phase=P.n>=cfg.pomo.every?'long':'short';notify('timer',tr('focusDone'));
  }else{P.n=was==='long'?1:P.n+1;P.phase='focus';notify('timer',tr('breakDone'))}
  P.total=P.left=pDur(P.phase);
  if(cfg.pomo.auto)pStart();else{layout();renderP()}
}
function renderP(){
  const ph=P.phase,m=Math.round(P.total/60);
  $('#pLabel').textContent=ph==='focus'?`${tr('focus')} · ${P.n} ${tr('of')} ${cfg.pomo.every}`:tr(ph);
  $('#pTime').textContent=mmss(Math.ceil(P.left));
  $('#pMin').textContent=`${m} ${tr('min')}`;
  $('#pState').textContent=P.run?tr('running'):P.left<P.total?tr('pausedP'):tr('ready');
  $('#pFill').style.width=(P.total?(1-P.left/P.total)*100:0)+'%';
  $('#pGo').textContent=P.run?tr('pause'):P.left<P.total?tr('resume'):tr('start');
  $('#pRound').textContent=tr('round');
  $('#segs').innerHTML=Array.from({length:cfg.pomo.every},(_,i)=>{
    const n=i+1,c=n<P.n||(n===P.n&&ph!=='focus')?'done':n===P.n&&ph==='focus'?'cur':'';
    return `<div class="seg ${c}"><i></i>${n}</div>`}).join('')+`<div class="seg lg ${ph==='long'?'cur':''}"><i></i>${tr('longSeg')}</div>`;
  const l=plog(),h=Math.floor(l.min/60),mm=l.min%60;
  $('#pTot').textContent=`${h?h+' h ':''}${mm} ${tr('min')} · ${l.sessions} ${tr('sessions')}`;
  $('#pc').textContent=P.run?mmss(Math.ceil(P.left)):'';
  if(open&&page==='home')renderHome();
}
$('#pGo').onclick=()=>P.run?pPause():pStart();
$('#pRst').onclick=pReset;
setInterval(()=>{if(P.run){P.left=Math.max(0,(P.end-Date.now())/1000);if(P.left<=0)pFinish();else renderP()}},250);

/* ---------- to-do ---------- */
function renderTodo(){
  const list=[...cfg.todos],n=list.length,done=list.filter(t=>t.d).length;
  $('#tList').innerHTML=n?list.slice(0,3).map((t,i)=>`<div class="ti${t.d?' d':''}" data-id="${t.id}"><i class="ck">${svg('check')}</i><span>${esc(t.t)}</span>${editMode?`<span class="ted"><button class="tu" data-i="${i}">${svg('chevU')}</button><button class="td2" data-i="${i}">${svg('chevD')}</button><button class="tx2" data-i="${i}">${svg('x')}</button></span>`:''}</div>`).join('')+(n>3?`<div class="more">+${n-3} ${tr('more')}</div>`:''):`<div class="empty">${tr('noTasks')}</div>`;
  $('#tSum').textContent=`${done} ${tr('of')} ${n} ${tr('done')}`;$('#todoCount').textContent=done+'/'+n;$('#todoSub').textContent='Task Done Today';$('#tAdd').textContent='+ '+tr('add');$('#tIn').placeholder=tr('placeholder');$('#tEdit').innerHTML=svg(editMode?'check':'todo')+' '+(editMode?tr('editOn'):tr('edit'));$('#tDone').hidden=!done;$('#tDone').textContent=tr('delDone');
}
$('#tList').onclick=e=>{const r=e.target.closest('.ti');if(!r)return;const b=e.target.closest('button'),i=b&&+b.dataset.i;if(b&&b.classList.contains('tu')){if(i>0){const a=[...cfg.todos];[a[i],a[i-1]]=[a[i-1],a[i]];api.setCfg({todos:a})}return}if(b&&b.classList.contains('td2')){if(i<cfg.todos.length-1){const a=[...cfg.todos];[a[i],a[i+1]]=[a[i+1],a[i]];api.setCfg({todos:a})}return}if(b&&b.classList.contains('tx2')){api.setCfg({todos:cfg.todos.filter(t=>t.id!==r.dataset.id)});return}if(!editMode)api.setCfg({todos:cfg.todos.map(t=>t.id===r.dataset.id?{...t,d:!t.d}:t)})};
$('#tEdit').onclick=e=>{e.stopPropagation();editMode=!editMode;renderTodo()};$('#tDone').onclick=e=>{e.stopPropagation();api.setCfg({todos:cfg.todos.filter(t=>!t.d)});editMode=false};
function closeIn(){
  const i=$('#tIn');if(i.hidden)return;
  i.value='';i.hidden=true;$('#tAdd').hidden=false;focusing=false;api.focusable(false);
  if(!hov){api.ignore(true);if(open)scheduleClose()}
}
$('#tAdd').onclick=()=>{
  focusing=true;$('#tAdd').hidden=true;$('#tIn').hidden=false;api.focusable(true);setTimeout(()=>$('#tIn').focus(),80);
};
$('#tIn').onkeydown=e=>{
  e.stopPropagation();
  if(e.key==='Enter'){const v=e.target.value.trim();if(v)api.setCfg({todos:[...cfg.todos,{id:uid(),t:v,d:false}]});closeIn()}
  else if(e.key==='Escape')closeIn();
};
$('#tIn').onblur=closeIn;

/* ---------- air minum ---------- */
const addWater=n=>api.setCfg({waterLog:{d:today(),ml:Math.max(0,waterMl()+n)}});
const fmtL=ml=>{let s=(ml/1000).toFixed(2);if(s.endsWith('0'))s=s.slice(0,-1);return s};   // 0.0, 0.25, 1.5
const ARC=2*Math.PI*48,ARC75=ARC*.75;                                                      // busur 270 derajat
function renderWater(){
  const w=cfg.water,g=w.glass,ml=waterMl(),p=Math.min(1,ml/w.goal),pc=Math.round(p*100);
  $('#wT1').textContent=tr('wT1');$('#wT2').textContent=tr('wT2');$('#wIc').innerHTML=svg('drop');
  $('#wMl').textContent=fmtL(ml);$('#wGoal').textContent=`/ ${fmtL(w.goal)} L`;
  $('#wFill').style.width=p*100+'%';
  let nx;
  if(ml>=w.goal)nx=tr('goalHit');
  else if(w.remind>0)nx=tr('next')+' '+new Date(lastRemind+w.remind*60000).toLocaleTimeString(tr('lang'),{hour:'2-digit',minute:'2-digit',hour12:false});
  else nx=tr('remOff');
  $('#wMeta').innerHTML=`${tr('today')} · <b>${pc}%</b> · ${nx}`;
  $('#wBell').classList.toggle('on',w.remind>0);$('#wKn').innerHTML=svg('bell');
  const arc=$('#wArc');arc.style.strokeDasharray=`${p*ARC75} ${ARC}`;arc.style.opacity=p>0?1:0;
  $('#wKnob').style.transform=`rotate(${135+270*p}deg)`;
  $('#wPct').textContent=pc;$('#wCups').innerHTML=`${svg('drop')}${Math.floor(ml/g)}/${Math.max(1,Math.ceil(w.goal/g))}`;
  $('#wAdd').innerHTML=svg('drop','i')+tr('drinkBtn')+' <small>+'+g+'</small>';$('#wAdd2').textContent='+'+g*2;$('#wAdd3').textContent='+1000';$('#wAdd4').textContent='+1250';
}
$('#wBell').onclick=e=>{e.stopPropagation();const w=cfg.water;
  if(w.remind>0)api.setCfg({water:{remind:0,remindLast:w.remind}});
  else{lastRemind=Date.now();api.setCfg({water:{remind:w.remindLast||60}})}};
$('#wSetBtn').onclick=e=>{e.stopPropagation();openWSet()};
const openWSet=()=>{const w=cfg.water;[['lblGoal','wGoal'],['lblFrom','wFrom'],['lblTo','wTo'],['lblInt','wInt']].forEach(([i,k])=>{const n=$('#'+i).firstChild;if(n&&n.nodeType===3)n.nodeValue=tr(k)});$('#wSetGoalTx').textContent=waterMl()+' / '+w.goal+' ml';$('#wGoalIn').value=w.goal;$('#wFromIn').value=w.from||'08:00';$('#wToIn').value=w.to||'22:00';$('#wIntIn').value=w.remindLast||60;$('#wSet').hidden=false;focusing=true;api.focusable(true)};
const closeWSet=()=>{$('#wSet').hidden=true;focusing=false;api.focusable(false)};
$('#wSetX').onclick=e=>{e.stopPropagation();closeWSet()};$('#wSetCancel').onclick=e=>{e.stopPropagation();closeWSet()};
$('#wSetSave').onclick=e=>{e.stopPropagation();const g=clamp(Math.round(+$('#wGoalIn').value||2000),500,10000),fr=/^\d{2}:\d{2}$/.test($('#wFromIn').value)?$('#wFromIn').value:'08:00',to=/^\d{2}:\d{2}$/.test($('#wToIn').value)?$('#wToIn').value:'22:00',iv=clamp(Math.round(+$('#wIntIn').value||60),0,240);api.setCfg({water:{goal:g,from:fr,to:to,remindLast:iv,remind:iv}});closeWSet();renderWater();notify('drop',(cfg.lang==='en'?'Water reminder on':'Pengingat minum nyala')+' · '+fr+'–'+to)};
$('#wAdd').onclick=()=>addWater(cfg.water.glass);
$('#wAdd2').onclick=()=>addWater(cfg.water.glass*2);
$('#wAdd3').onclick=()=>addWater(1000);
$('#wAdd4').onclick=()=>addWater(1250);
$('#wUndo').onclick=()=>addWater(-cfg.water.glass);
setInterval(()=>{
  const r=cfg&&cfg.water.remind;
  if(r>0){const d=new Date(),cur=pad(d.getHours())+':'+pad(d.getMinutes()),w=cfg.water,inWin=(w.from||'08:00')<=cur&&cur<=(w.to||'22:00');if(inWin&&Date.now()-lastRemind>=r*60000){lastRemind=Date.now();if(waterMl()<w.goal)notify('drop',tr('drink'))}}
  if(cfg)renderWater();                                  // segarkan jam "Next"
},30000);

/* ---------- kalender ---------- */
function renderCal(){
  const d=new Date(),loc=tr('lang'),ws=cfg.weekStart;
  $('#cW').textContent=d.toLocaleDateString(loc,{weekday:'long'});
  $('#cD').textContent=d.getDate();
  $('#cM').textContent=d.toLocaleDateString(loc,{month:'long',year:'numeric'});
  const lead=(new Date(d.getFullYear(),d.getMonth(),1).getDay()-ws+7)%7,days=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
  let h='';
  for(let i=0;i<7;i++)h+=`<span class="h">${new Date(2024,0,7+((i+ws)%7)).toLocaleDateString(loc,{weekday:'narrow'})}</span>`;
  h+='<span></span>'.repeat(lead);
  for(let n=1;n<=days;n++){
    const dow=(ws+((lead+n-1)%7))%7,cls=(n===d.getDate()?'td':'')+(dow===0||dow===6?' we':'');
    h+=`<span${cls.trim()?` class="${cls.trim()}"`:''}>${n}</span>`;
  }
  $('#cG').innerHTML=h;
}

/* ---------- notifikasi di pill + bunyi ---------- */
let ac;
function chime(){
  if(!cfg.sounds)return;
  try{ac=ac||new AudioContext();
    [[880,0],[1175,.17]].forEach(([f,t])=>{const o=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime+t;
      o.type='sine';o.frequency.value=f;o.connect(g);g.connect(ac.destination);
      g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(.18,s+.02);g.gain.exponentialRampToValueAtTime(.0001,s+.55);o.start(s);o.stop(s+.6)})}catch{}
}
function notify(icon,text){
  chime();clearTimeout(toastT);toast={icon,text};layout();
  toastT=setTimeout(()=>{toast=null;layout()},4500);
}
api.onNotif(n=>{
  if(!n||n.type!=='notification'||(cfg&&cfg.notifications===false))return;
  const app=String(n.app||'').trim()||'Windows';
  let title=String(n.title||'').trim(),text=String(n.text||'').trim();
  if(!title){title=text||app;text=''}
  if(title.length>90)title=title.slice(0,89)+'…';
  if(text.length>140)text=text.slice(0,139)+'…';
  const item={id:String(n.id||''),app,title,text};
  if(item.id&&(ntfQ.some(q=>q.id===item.id)||(ntfCur&&ntfCur.id===item.id)))return;
  if(ntfCur){if(ntfQ.length<6)ntfQ.push(item);return}
  showNtf(item);
});

/* ---------- apply config ---------- */
function apply(c){
  const prev=cfg;cfg=c;
  body.dataset.t=c.theme;
  if(c.theme==='custom'&&/^#[0-9a-f]{6}$/i.test(c.customColor||'')){body.style.setProperty('--a1',c.customColor);body.style.setProperty('--a2','#ffffff')}
  else{body.style.removeProperty('--a1');body.style.removeProperty('--a2')}
  body.classList.toggle('glass',!!c.glass);Liquid.sync();body.classList.toggle('fl',c.style==='floating');
  applyFsHidden();
  const r=document.documentElement.style;
  r.setProperty('--tint',c.tint/100);r.setProperty('--tm',c.speed==='fast'?'.3s':'.5s');
  $('#stage').style.zoom=c.scale==='auto'?1:(+c.scale||100)/100;
  if(P.n>c.pomo.every)P.n=1;
  if(!P.run&&P.left===P.total)P.total=P.left=pDur(P.phase);
  if(!c.lyrics){lyr=[];lyrIdx=-1;$('#ly').innerHTML='';try{cvClrLy()}catch{}}
  else if((!prev||!prev.lyrics)&&media.key&&!lyr.length)loadLyrics(media);
  renderPages();renderTodo();renderWater();renderP();renderCal();updRing();renderStats();updMedia();applyTint();lastClk='';clock();layout();arm();
  if(c.notifications===false&&(ntfCur||ntfQ.length)){ntfQ=[];endNtf()}
}
Liquid.init($('#stage'),{cfg:()=>cfg,isOpen:()=>open});
// v5.1: window island melebar saat kartu cover terbuka (supaya bisa digeser ke mana saja) dan balik lagi saat ditutup: kanvas kaca & tangkapan layar ikut disesuaikan
let rszT=0;
addEventListener('resize',()=>{Liquid.resize();Liquid.poke(500);if(cvOpen)cvPlace();clearTimeout(rszT);rszT=setTimeout(()=>Liquid.grab(),50)});
// pengaman: kalau kursor keluar dari window, jangan sampai window (yang bisa selebar layar) tetap menangkap klik
document.documentElement.addEventListener('mouseleave',()=>{if(!focusing&&!cvDrag){cvHov=false;api.ignore(true)}});
isl.addEventListener('transitionrun',e=>{if(e.target===isl||e.target.id==='clip')Liquid.poke()});
api.getCfg().then(c=>{
  apply(c);
  if(pending){gotMedia(pending);pending=null}
  api.sys().then(s=>{if(s)gotSys(s)}).catch(()=>{});
  if(pendingSys){gotSys(pendingSys);pendingSys=null}
});
api.onCfg(apply);
setInterval(clock,1000);
let progTimer=0;
// pewaktu bar durasi & lirik. Harus selalu menjadwalkan dirinya lagi: dulu `return` saat cfg belum termuat (panggilan pertama
// terjadi sebelum getCfg selesai), jadi pewaktu ini mati selamanya dan baris lirik nggak pernah maju.
function progressTick(){
  clearTimeout(progTimer);
  if(cfg){try{if((open&&page==='music')||cvOpen)updProg();lyrTick()}catch(e){console.warn('progressTick',e&&e.message)}}
  // terbuka: 250 ms (bar durasi halus). Tertutup: 700 ms hanya kalau lirik di pill memang tampil, selain itu 2 detik
  progTimer=setTimeout(progressTick,!cfg?700:(open||cvOpen)?250:(playing()&&cfg.pillLyrics&&cfg.lyrics&&lyr.length)?700:2000);
}
progressTick();
