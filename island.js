const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const pad=n=>String(n).padStart(2,'0'),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);

/* ---------- teks (id / en) ---------- */
const TX={
 id:{lang:'id-ID',shrink:'Auto-kecil',quitQ:'Keluar?',quitT:'Tutup aplikasi',quitT2:'Klik lagi untuk menutup aplikasi',todoK1:'Daftar ',todoK2:'Tugas',todoSub:'Tugas selesai hari ini',slT:'Kecerahan & volume',lyT:'Lirik',rzT:'Tarik buat ubah ukuran (klik dua kali = normal)',muteT:'Bisukan',brT:'Kecerahan',volT:'Volume',
  noMedia:'Tidak ada media yang diputar',paused:' (dijeda)',pomo:'Pomodoro',todo:'To-do',water:'Air minum',cal:'Kalender',wid:'Widget',
  focus:'Fokus',short:'Istirahat pendek',long:'Istirahat panjang',longSeg:'Panjang',ready:'Siap',running:'Berjalan',pausedP:'Dijeda',start:'Mulai',pause:'Jeda',resume:'Lanjut',
  round:'Putaran ini',sessions:'sesi',noTasks:'Belum ada tugas',add:'Tambah',done:'selesai',more:'lainnya',of:'dari',min:'mnt',
  today:'Hari ini',wT1:'Pengingat',wT2:'Air',wset:'Atur minum',wGoal:'Target (ml)',wFrom:'Ingatkan dari',wTo:'Sampai jam',wInt:'Jeda pengingat (menit)',save:'Simpan',cancel:'Batal',edit:'Ubah Tugas',editOn:'Mode Edit',delDone:'Hapus',chgOn:'Charger Plugged',chgOff:'Charger Unplugged',next:'Berikutnya',remOff:'Pengingat mati',goalHit:'Target tercapai',drinkBtn:'Minum',placeholder:'Tulis tugas lalu Enter',focusDone:'Fokus selesai. Waktunya istirahat',breakDone:'Istirahat selesai. Ayo fokus',drink:'Waktunya minum air',
  pg_home:'Beranda',hcNone:'Kosong',hcEdit:'Ganti kartu',hcDone:'Selesai',allDone:'Semua selesai',left:'tersisa',pg_music:'Musik',pg_pomodoro:'Pomodoro',pg_todo:'To-do',pg_water:'Air minum',pg_calendar:'Kalender',pg_widgets:'Widget',pg_settings:'Pengaturan',pg_shelf:'Shelf',
  dkT:'Waktunya Minum',dkS:'Tetap terhidrasi!',dkSn:'Tunda',dkOk:'Sudah',dkSz:'Diingatkan lagi 10 menit',
  shSel:'Pilih',shSelOn:'Selesai',shClr:'Hapus semua',shClr2:'Yakin?',shCopy:'Salin',shRmN:'Hapus',shFolder:'Folder',shFile:'File',
  shE1:'Taruh file di sini',shE2:'Tarik keluar kapan saja · klik buka, klik kanan salin',shCopied:'File disalin, tinggal Paste',shGone:'File sudah tidak ada',shFull:'Shelf penuh (maks 40)',
  fin:'Selesai',mediaErr:'Pembaca media bermasalah',mediaErrHint:'Buka Pengaturan > About buat lihat detailnya'},
 en:{lang:'en-GB',shrink:'Auto-shrink',quitQ:'Quit?',quitT:'Quit Nara-Island',quitT2:'Click again to quit',todoK1:'Todo',todoK2:'List',todoSub:'Task Done Today',slT:'Brightness & volume',lyT:'Lyrics',rzT:'Drag to resize (double-click = reset)',muteT:'Mute',brT:'Brightness',volT:'Volume',
  noMedia:'Not Playing',paused:' (paused)',pomo:'Pomodoro',todo:'To-do',water:'Water',cal:'Calendar',wid:'Widgets',
  focus:'Focus',short:'Short break',long:'Long break',longSeg:'Long',ready:'Ready',running:'Running',pausedP:'Paused',start:'Start',pause:'Pause',resume:'Resume',
  round:'This round',sessions:'sessions',noTasks:'No tasks yet',add:'Add',done:'done',more:'more',of:'of',min:'min',
  today:'Today',wT1:'Water',wT2:'Reminder',wset:'Drink settings',wGoal:'Goal (ml)',wFrom:'Remind from',wTo:'Until',wInt:'Remind every (min)',save:'Save',cancel:'Cancel',edit:'Edit Task',editOn:'Edit Mode',delDone:'Delete',chgOn:'Charger Plugged',chgOff:'Charger Unplugged',next:'Next',remOff:'Reminder off',goalHit:'Goal reached',drinkBtn:'Drink',placeholder:'Type a task, press Enter',focusDone:'Focus done. Time for a break',breakDone:'Break over. Back to focus',drink:'Time to drink water',
  pg_home:'Home',hcNone:'Empty',hcEdit:'Edit cards',hcDone:'Done',allDone:'All done',left:'left',pg_music:'Music',pg_pomodoro:'Pomodoro',pg_todo:'To-do',pg_water:'Water',pg_calendar:'Calendar',pg_widgets:'Widgets',pg_settings:'Settings',pg_shelf:'Shelf',
  dkT:'Time to Drink',dkS:'Stay hydrated!',dkSn:'Snooze',dkOk:'Drank',dkSz:'Snoozed for 10 min',
  shSel:'Select',shSelOn:'Done',shClr:'Clear all',shClr2:'Sure?',shCopy:'Copy',shRmN:'Remove',shFolder:'Folder',shFile:'File',
  shE1:'Drop files here',shE2:'Drag out anytime · click to open, right-click to copy',shCopied:'Files copied, just Paste',shGone:'File no longer exists',shFull:'Shelf is full (max 40)',
  fin:'Done',mediaErr:'Media reader problem',mediaErrHint:'Open Settings > About for details'}
};
let cfg=null;
const tr=k=>(TX[cfg&&cfg.lang]||TX.id)[k];

/* ---------- state ---------- */
const isl=$('#island'),body=document.body;
let media={status:'none',key:''},mAt=0,art='',shownArt='',pending=null,pendingSys=null;
let lyr=[],lyrIdx=-1,wasLy=false,chgPill=null,chgT;
let open=false,page='home',toast=null,toastT,ntfCur=null,ntfQ=[],ntfT,miniTx='',ntfShown=null,mas=false,hov=false,focusing=false,editMode=false,hmEdit=false,hmPick=-1,hmSig='',fullscreen=false,drk=null,drkT=0;
function applyFsHidden(){
  const hidden=!!cfg?.hideFullscreen&&fullscreen;
  const was=body.classList.contains('fs-hidden');
  body.classList.toggle('fs-hidden',hidden);
  if(hidden)api.ignore(true);
  if(hidden!==was)try{Liquid.sync()}catch{}      // v5.2.3: capture real-time berhenti saat island disembunyikan (fullscreen), jalan lagi saat muncul
}
let idleT,leaveT,hoverT,shrinkT,lastWheel=0,lastRemind=Date.now(),lastDay='';
let bat={level:1,charging:false},lastCharging=null,dockSig='',hSig='';
let sys=null,hudK=null,hudT,brRot=0;            // volume / kecerahan / baterai dari sys.ps1
let acRGB=null,artT;                             // warna dominan cover
let cvOpen=false,cvArt='',cvT;                   // kartu cover melayang (v4.11)
const P={phase:'focus',n:1,run:false,end:0,left:1500,total:1500};
const ORDER=['home','music','pomodoro','todo','water','calendar','widgets','shelf'];
const DI={home:'home',music:'note',pomodoro:'timer',todo:'todo',water:'drop',calendar:'cal',widgets:'grid',shelf:'shelf'};
const plist=()=>{const l=ORDER.filter(k=>cfg.pages[k]!==false);return l.length?l:['music']};
const playing=()=>media.status==='Playing';
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const waterMl=()=>cfg.waterLog.d===today()?cfg.waterLog.ml:0;
const plog=()=>cfg.pomoLog.d===today()?cfg.pomoLog:{sessions:0,min:0};
const mmss=s=>{s=Math.max(0,Math.floor(s));return pad(Math.floor(s/60))+':'+pad(s%60)};
const cv=document.createElement('canvas').getContext('2d');
/* Phase 2: install easing CSS vars (--ease-*, --spring-*). --sp remains visually identical. */
Anim.installCssVars();
// Phase 2: temporarily promote a layer, then release it to limit GPU memory use.
function promote(el,ms=600){
  if(!el)return;
  el.style.willChange='transform,opacity';
  setTimeout(()=>{el.style.willChange=''},ms);
}

const tw=s=>{cv.font='600 13px "Segoe UI Variable Text","Segoe UI",system-ui,sans-serif';return cv.measureText(s).width};

/* ---------- ikon statis ---------- */
$$('[data-ring]').forEach(e=>e.innerHTML='<span class="ring"></span><span class="bolt">'+svg('bolt')+'</span>');
$('#navL').innerHTML=svg('chevL');$('#navR').innerHTML=svg('chevR');
$('#bLy').innerHTML=svg('quote');$('#bPrev').innerHTML=svg('prev');$('#bNext').innerHTML=svg('next');
$('#bPlay').innerHTML='<span class="ic ip">'+svg('play')+'</span><span class="ic ia">'+svg('pause')+'</span>';   // dua ikon ditumpuk, CSS yang morph
$('#pRst').innerHTML=svg('reset');$('#wUndo').innerHTML=svg('reset');$('#art').innerHTML=svg('note');$('#gear').innerHTML=svg('gear');
$('#hEdit').title=''; $('#wSetBtn').innerHTML=svg('gear');$('#wSetX').innerHTML=svg('x');$('#wSetGl').innerHTML=svg('drop');

/* ---------- bentuk & ukuran pill ---------- */
function pillTxt(){
  if(chgPill)return chgPill;
  if(toast)return toast;
  if(playing()&&cfg.pillLyrics&&cfg.lyrics&&cfg.lyricsPanel&&lyr.length&&lyrIdx>=0)return{icon:'note',text:lyr[lyrIdx].text||'♪'};
  return null;
}
const lyricsShown=()=>open&&page==='music'&&cfg.lyrics&&cfg.lyricsPanel&&lyr.length>0;
let lastTx='',lastIc='';
function setTx(p){
  if(p.text!==lastTx){const t=$('#tx');t.getAnimations().forEach(a=>a.cancel());t.classList.remove('sw');t.textContent=p.text;t.classList.add('sw');lastTx=p.text}
  if(p.icon!==lastIc){$('#ti').innerHTML=svg(p.icon);lastIc=p.icon}
}
function layout(){
  if(!cfg)return;
  const pt=pillTxt(),ly=lyricsShown();
  // auto-shrink: mengecil kalau kursor nggak di island (notifikasi & HUD tetap muncul normal)
  const shr=!!cfg.autoShrink&&!hov&&!open&&!toast&&!hudK&&!ntfCur&&!drk;
  let v;
  if(open)v='exp';else if(hudK)v='hud';else if(chgPill)v='chg';else if(drk)v='drk';else if(ntfCur)v='ntf';else if(toast)v='txt';else if(shr&&!pt)v='idle';else if(pt)v='txt';else if(mas&&!playing())v='mas';else v='idle';   // V0.6.3: baris lirik tetap tampil walau lagi mengecil
  let w,h,rb;
  if(v==='exp'){w=ly?720:600;h=240+(slOpen?SL_H:0);rb=34}
  else if(v==='hud'){w=300;h=44;rb=22}
  else if(v==='chg'){w=290;h=54;rb=27}
  else if(v==='ntf'){w=clamp(Math.ceil(Math.max(tw(ntfCur.title)*1.08,tw(ntfCur.text)*.95,tw(ntfCur.app)*.8))+104,300,540);h=60;rb=30}
  else if(v==='drk'){w=500;h=78;rb=36}                      // V0.5.2: banner minum (logo animasi + Tunda / Sudah)
  else if(v==='txt'){w=clamp(Math.ceil(tw(pt.text))+70,toast?220:176,700);h=36;rb=18}   // lebar ngikutin panjang baris lirik
  else if(v==='mas'){w=140;h=34;rb=17}                       // V0.6.3: maskot muncul: pill jauh lebih kecil (dulu 200x46)
  else if(shr){w=P.run?186:146;h=34;rb=17}                    // V0.6.3: mengecil = pill ring + jam (146x34), bukan strip kosong lagi
  else{w=P.run?214:164;h=36;rb=18}                          // V0.6.3: pill normal lebih kecil (dulu 190x36 / 236 saat Pomodoro), Minimal notch dihapus
  isl.style.width=w+'px';isl.style.height=h+'px';
  isl.style.setProperty('--rb',rb+'px');isl.style.setProperty('--rt',cfg.style==='floating'?rb+'px':'0px');
  isl.dataset.v=(v==='txt'&&toast)?'toast':v;
  isl.dataset.n=ntfCur?'1':'';
  isl.classList.toggle('open',v==='exp');isl.classList.toggle('sl',slOpen&&v==='exp');
  ['idle','txt','mas','hud','chg','ntf','drk'].forEach(k=>$('#p-'+k).classList.toggle('on',k===v));
  if(v==='txt')setTx(pt);
  body.classList.toggle('ly',ly);
  updMini();updNtfo();updDrko();
  if(ly!==wasLy){wasLy=ly;applyTint();setTimeout(markLyr,650)}
}
// v5.2 hemat RAM: buang sampah JS (gc() aktif lewat --expose-gc) sebentar setelah island/kartu menutup dan tiap 2 menit; animasi nggak disentuh
let gcT;
function idleGc(){clearTimeout(gcT);gcT=setTimeout(()=>{try{if(window.gc&&!open&&!cvOpen)window.gc()}catch{}},2500)}
setInterval(()=>{try{if(window.gc&&!open&&!cvOpen)window.gc()}catch{}},120000);
function setOpen(v){
  if(open===v)return;
  open=v;try{api.islOpen(v)}catch{}Liquid.grab();Liquid.poke();if(v){mas=false;if(!plist().includes(page))page=plist()[0];renderPages(true);$('#backdrop').classList.add('on')}
  else{$('#backdrop').classList.remove('on');hmEdit=false;hmPick=-1;idleGc();if(slOpen)setSl(false,true);try{masReset()}catch{}}
  layout();arm();
}
function bounceClose(){
  if(!open)return;
  if(Anim.isReduced()){setOpen(false);return}
  const clip=$('#clip');
  promote(clip);
  clip.getAnimations().forEach(a=>a.cancel());
  clip.classList.remove('bounce-close');clip.classList.add('bounce-close');
  setTimeout(()=>{clip.classList.remove('bounce-close');setOpen(false)},440);
}
$('#backdrop').onclick=e=>{if(e.target===e.currentTarget)bounceClose()};
function scheduleClose(){
  clearTimeout(leaveT);
  leaveT=setTimeout(()=>{if(!hov&&!focusing)setOpen(false)},cfg.openOn==='hover'?700:1500);
}
isl.onmouseenter=()=>{hov=true;Liquid.grab();clearTimeout(leaveT);clearTimeout(shrinkT);api.ignore(false);arm();
  if(cfg.autoShrink&&!open)layout();                                      // kesentuh: balik ke ukuran normal
  if(cfg.openOn==='hover'&&!cfg.autoShrink&&!open&&!drk)hoverT=setTimeout(()=>setOpen(true),160)};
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
let lpress=0;
// Phase 2: CSS lens properties share Anim's global spring scheduler.
const lensM=Anim.motion({
  onFrame:()=>{
    const L=$('#lens');if(!L)return;
    const x=lensM.get('x'),w=lensM.get('w'),p=lensM.get('p');
    const vx=Math.abs(lensM.props.x?.vel||0),vw=Math.abs(lensM.props.w?.vel||0);
    const st=Math.min(22,vx*.04);
    L.style.width=(w+st)+'px';
    L.style.transform=`translateX(${(x-st/2).toFixed(2)}px)`;
    const sx=1+p*.14+Math.min(.08,vx*.0001);
    const sy=1+p*.12+Math.min(.06,vw*.00008);
    L.style.scale=`${sx.toFixed(3)} ${sy.toFixed(3)}`;
  }
});
const clKick=()=>{}; // kept as a no-op for legacy call sites
function moveLens(opening){
  const L=$('#lens'),b=$('#dock button.on');if(!L)return;
  if(!b||!cfg.glass||!b.offsetWidth){L.style.opacity='0';if(Liquid.ok)Liquid.lens(null);return}
  const first=lensPage==='';
  // Liquid shader lens remains responsible for its separate refraction surface.
  if(cfg.glass&&Liquid.ok){const T=$('#top');Liquid.lens({x:T.offsetLeft+b.offsetLeft+b.offsetWidth/2,w:b.offsetWidth+6,y:T.offsetTop+b.offsetTop+b.offsetHeight/2,h:28},first||!!opening)}
  L.style.opacity='1';L.style.transition='opacity .2s';
  lensM.to('x',b.offsetLeft,'lens');
  lensM.to('w',b.offsetWidth+4,'lens');
  if(first||opening){lensM.jump('x',b.offsetLeft);lensM.jump('w',b.offsetWidth+4)}
  if(opening){body.classList.remove('dock-anim');void body.offsetWidth;body.classList.add('dock-anim')}
  lensPage=page;
}
let animPg=null;   // V0.5.1: halaman terakhir yang sudah dianimasikan masuk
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
  if(page==='shelf')renderShelf(true);

  // Phase 2: animate only the incoming page; skip the initial opening render.
  // V0.5.1 fix kedip: renderPages() juga dipanggil tiap config berubah (tambah air, centang to-do, dst). Dulu halaman aktif ikut
  // dianimasikan masuk lagi (opacity 0 -> 1) tiap kali, jadi layar kedip. Sekarang animasi masuk hanya kalau halamannya memang ganti.
  const curEl=document.querySelector('.page.cur');
  const pgChanged=animPg!==page;animPg=page;
  if(curEl&&!opening&&pgChanged&&!Anim.isReduced()){
    curEl.style.transition='none';
    const a=Anim.animate(curEl,[
      {transform:'translate3d(30px,0,0) scale(.985)',opacity:0},
      {transform:'none',opacity:1}
    ],{ease:'enter',duration:360,fill:'none'});
    if(a)a.finished.then(()=>{curEl.style.transition=''}).catch(()=>{curEl.style.transition=''});
  }else if(curEl){curEl.style.transition=''}
}
function setPage(k){if(k!=='home'){hmEdit=false;hmPick=-1;try{masReset()}catch{}}if(k!=='music'&&slOpen)setSl(false);page=k;renderPages();layout();arm()}
function go(d){const l=plist();setPage(l[(l.indexOf(page)+d+l.length)%l.length])}
$('#navL').onclick=e=>{e.stopPropagation();go(-1)};
$('#navR').onclick=e=>{e.stopPropagation();go(1)};
const pick=e=>{e.stopPropagation();const b=e.target.closest('button');if(b)setPage(b.dataset.k)};
$('#dock').onclick=pick;$('#dots').onclick=pick;
$('#dock').addEventListener('pointerdown',e=>{if(e.button===0&&cfg&&cfg.glass){Liquid.press(true);lpress=1;lensM.to('p',1,'snappy')}});
['pointerup','pointercancel','blur'].forEach(t=>addEventListener(t,()=>{Liquid.press(false);lpress=0;lensM.to('p',0,'snappy')}));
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
/* V0.5.1: animasi "Charger Plugged": pill melebar, baterai muncul membal lalu terisi, petir berdenyut, teks + persen menyusul, glow hijau berdenyut.
   Isi pill dibuat ulang tiap kejadian supaya animasi CSS selalu mulai dari awal. */
function chargeEvent(charging){
  const lvRaw=(sys&&sys.bat&&sys.bat.has)?sys.bat.pct/100:bat.level,lv=Math.max(0,Math.min(1,+lvRaw||0)),fill=Math.max(.12,lv);
  const cls=charging?'on':(lv<=.2?'off low':'off');
  isl.dataset.c=charging?'on':'off';
  isl.classList.remove('charge-pulse');void isl.offsetWidth;isl.classList.add('charge-pulse');
  setTimeout(()=>isl.classList.remove('charge-pulse'),1700);
  chgPill={icon:'bolt',text:charging?tr('chgOn'):tr('chgOff')};
  $('#p-chg').innerHTML=`<span class="cb ${cls}" style="--cl:${fill.toFixed(3)}"><span class="cw"><i class="cf"></i></span><span class="cz">${svg('bolt')}</span></span>`
    +`<span class="ct"><b>${esc(chgPill.text)}</b><em>${Math.round(lv*100)}%</em></span>`;
  clearTimeout(chgT);layout();
  chgT=setTimeout(()=>{chgPill=null;layout()},charging?3400:2600);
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
  if(acRGB)for(const el of [$('#tint'),$('#cvSurf')]){const s=el.style;s.setProperty('--acr',acRGB[0]);s.setProperty('--acg',acRGB[1]);s.setProperty('--acb',acRGB[2])}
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
  // V0.5.5: kartu cover TIDAK lagi menutup sendiri waktu lagu habis / ganti (art dikosongkan sebentar). Kartu tetap tampil:
  // cover lama bertahan sampai cover lagu berikutnya ketemu, lalu diganti dengan animasi (updCard). Tutup cuma kalau Show cover dimatikan.
  if(cvOpen){if(!cfg.showArt)setCard(false);else if(art!==cvArt)updCard()}
  updProg();
}
let coverT;
// kalau Windows/aplikasinya belum ngasih thumbnail, cari cover dari web (iTunes/Deezer) lewat proses utama
// V0.5.2: ikut kirim nama aplikasi + album (main tahu itu browser/YouTube atau bukan) dan coba lagi kalau belum ketemu (jaringan telat, thumbnail telat)
async function fetchCover(m,n=0){
  if(art||!cfg||!(cfg.showArt||cfg.coverTheme)||m.key!==media.key)return;
  const k=m.key,r=await api.cover({title:m.title,artist:m.artist,album:m.album,app:m.app}).catch(()=>null);
  if(k!==media.key||art)return;
  if(!r){if(n<3){clearTimeout(coverT);coverT=setTimeout(()=>fetchCover(m,n+1),n===0?9000:n===1?25000:60000)}return}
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
  if(t!==miniTx){miniTx=t;el.getAnimations().forEach(a=>a.cancel());el.classList.remove('sw');el.textContent=t;if(t)el.classList.add('sw')}
}
/* ---------- notifikasi Windows di notch ---------- */
const ntfHtml=n=>`<span class="ni">${svg('bell')}</span><span class="nc"><small>${esc(n.app)}</small><b>${esc(n.title)}</b>${n.text?`<span>${esc(n.text)}</span>`:''}</span>`;
function updNtfo(){
  const o=$('#ntfo');if(!o)return;
  const show=!!(ntfCur&&open);
  if(show&&ntfShown!==ntfCur){o.getAnimations().forEach(a=>a.cancel());o.innerHTML=ntfHtml(ntfCur)}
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
let lyEl=null;                                         // v0.5.4: baris lirik yang sedang menyala (cuma 2 elemen yang disentuh tiap ganti baris)
function markLyr(){
  try{cvMarkLy()}catch{}                              // v5.2: kartu cover ikut (lirik mini + panel lirik)
  const ps=$('#ly').children;if(!ps.length){lyEl=null;return}
  const want=lyrIdx>=0?ps[lyrIdx]||null:null;
  if(want!==lyEl){if(lyEl)lyEl.classList.remove('on');if(want)want.classList.add('on');lyEl=want}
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
function pop(b,cls){if(!b)return;b.getAnimations().forEach(a=>a.cancel());b.classList.remove('pop','go');b.classList.add(cls);b.onanimationend=()=>b.classList.remove('pop','go')}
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
const CV_MIN=240,CV_MAX=520,CV_DEF=308,CV_GAP=0,CV_LR=1.12,CV_H=440/308,CV_SD=130/308;     // CV_SD: tinggi panel slider di widget relatif ke lebar kartu      // CV_H: tinggi bingkai relatif ke lebarnya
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
  // v5.2.3.fix: batas = yang lebih kecil antara layar dan window yang benar-benar ada sekarang, supaya kartu nggak pernah ditaruh di luar area window yang kelihatan
  const z=stageZ(),vw=Math.min(screen.width,window.innerWidth||screen.width)/z,vh=Math.min(screen.height,window.innerHeight||screen.height)/z,w=cvW,h=Math.max(cvc.offsetHeight||0,cvHt()+(cvSl?Math.round(cvW*CV_SD):0));
  const lo=-(vw/2-w/2-6),hi=vw/2+w/2-cvTot()-6;                // batas kiri/kanan: seluruh grup (kartu + panel lirik) harus muat di layar
  const x=clamp(cvX,lo,Math.max(lo,hi));
  const y=clamp(cvY===null?(isl.offsetTop||0)+240+(slOpen?SL_H:0)+12:cvY,4,Math.max(4,vh-h-6));
  cvc.style.setProperty('--cvx',x+'px');cvc.style.setProperty('--cvy',y+'px');
  return{x,y};
}
// V0.5.5: cover kartu. Lagu baru -> cover lama TETAP tampil sampai cover baru selesai dimuat, lalu bertukar dengan animasi (blur + zoom).
// Kalau cover lagu baru nggak ketemu dalam 12 dtk, kartu tampil dengan ikon not (kartu tetap ada, nggak menutup).
let cvEmptyT=0,cvKey='';
function cvShow(a,anim){
  cvArt=a;cvImg.style.backgroundImage=a?`url("${artUrl(a)}")`:'';cvc.classList.toggle('noart',!a);
  if(anim&&a&&cvOpen&&!Anim.isReduced())Anim.animate(cvImg,[
    {opacity:0,transform:'scale(1.1)',filter:'blur(10px)'},
    {opacity:1,transform:'scale(1)',filter:'blur(0)'}
  ],{ease:'enter',duration:460});
}
function updCard(now){
  if(art){
    clearTimeout(cvEmptyT);cvEmptyT=0;
    if(now){cvKey=media.key;cvShow(art,false);return}            // kartu baru dibuka: langsung pasang (nggak ada kedipan kosong)
    if(art===cvArt)return;
    const a=art,k=media.key,fresh=!!cvArt&&k!==cvKey,im=new Image();
    const go=()=>{im.onload=im.onerror=null;if(!cvOpen||art!==a)return;cvKey=k;cvShow(a,fresh)};
    im.onload=im.onerror=go;im.src=artUrl(a);                      // dimuat dulu supaya nggak ada kotak kosong waktu bertukar
    return;
  }
  if(!cvArt){cvc.classList.add('noart');return}
  if(!cvEmptyT)cvEmptyT=setTimeout(()=>{cvEmptyT=0;if(cvOpen&&!art){cvKey=media.key;cvShow('',false)}},12000);
}
const setTxt=(el,t)=>{if(el.textContent!==t)el.textContent=t};
/* lirik di kartu (v5.2): baris kecil di bawah artis + panel lirik besar di kanan (gaya lirik di island) */
const cvLyL=$('#cvLyL'),cvLyIn=$('#cvLyIn'),cvMlT=$('#cvMlT');
let cvMiniTx='',cvLyEl=null;
function cvMini(){
  const t=(cfg&&cfg.lyrics&&lyr.length&&lyrIdx>=0&&lyr[lyrIdx])?(lyr[lyrIdx].text||'♪'):'';
  if(t===cvMiniTx)return;
  cvMiniTx=t;cvMlT.getAnimations().forEach(a=>a.cancel());cvMlT.classList.remove('sw');cvMlT.textContent=t;if(t)cvMlT.classList.add('sw');
}
function cvClrLy(){cvLyL.innerHTML='';cvMiniTx='';cvMlT.textContent=''}
function cvMarkLy(){
  cvMini();
  if(!cvOpen||!cvLy)return;
  if(cvLyL.children.length!==lyr.length)cvLyL.innerHTML=lyr.map(l=>`<p>${esc(l.text)||'♪'}</p>`).join('');
  const ps=cvLyL.children;if(!ps.length){cvLyEl=null;return}
  const want=lyrIdx>=0?ps[lyrIdx]||null:null;
  if(want!==cvLyEl){if(cvLyEl)cvLyEl.classList.remove('on');if(want)want.classList.add('on');cvLyEl=want}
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
// v5.2.3: tombol lirik di kartu = saklar yang sama dengan tombol lirik di halaman Musik: panel lirik kartu + Cover colors (cfg.lyricsPanel) nyala/mati bareng
$('#cvLyB').onclick=e=>{e.stopPropagation();const v=!cvLy;setCvLy(v);api.setCfg({lyricsPanel:v})};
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
  const none=media.status==='none'||!media.title;
  setTxt($('#cvTt'),none?tr('noMedia'):media.title);setTxt($('#cvAr'),none?'':(media.artist||''));
  setTxt($('#cvEl'),mmss(p));setTxt($('#cvRm'),d?'-'+mmss(d-p):'--:--');
  $('#cvFill').style.width=d?Math.min(100,p/d*100)+'%':'0%';
}
// v5.2.3 fix animasi kartu: window melebar lewat IPC (asinkron). Dulu kartu langsung diposisikan + dianimasikan saat window masih 840px,
// jadi kartu muncul terpotong di tepi kiri window lalu "meluncur" ke posisinya begitu window selesai melebar (lihat video bug).
// Sekarang kartu menunggu window benar-benar selebar layar (event resize), baru diposisikan dan dianimasikan jatuh dari bawah island.
// v5.2.3.fix: v5.2.3 punya pengaman 700 ms "tampil walau belum lebar". Di Windows, pelebaran window transparan sebesar layar pertama kali
// bisa makan 1-2 detik (tergantung GPU/DWM), jadi pengaman itu justru memunculkan kartu saat layout masih sempit: kartu muncul mendadak
// terpotong di tepi kiri, diam sampai window akhirnya melebar, lalu pindah ke posisi benar (itulah bug di video). Sekarang:
//  - kartu TIDAK PERNAH tampil sebelum window benar-benar lebar (lebar DAN tinggi), tanpa batas waktu 700 ms;
//  - resize yang terlewat ditangkap polling 50 ms; proses utama diminta menerapkan ulang ukuran di 0,6 dan 1,5 detik (api.widen);
//  - pengaman terakhir 4 detik (window menolak melebar): tampil, tapi dibatasi ukuran window yang ada (cvPlace);
//  - klik tutup saat masih menunggu nggak memainkan animasi keluar (dulu bisa bikin kartu berkedip di posisi salah).
let cvWaitT=0,cvWaitH=null,cvWaitP=0,cvNarrowOk=false;   // cvNarrowOk: window gagal melebar (pengaman 4 dtk), kartu tetap boleh tampil di window sempit
const cvWideOk=()=>window.innerWidth>=screen.width-8&&window.innerHeight>=screen.height-8;
const cvLog=m=>{try{api.clog&&api.clog(m)}catch{}};
function cvCancelWait(){
  if(cvWaitH){removeEventListener('resize',cvWaitH);cvWaitH=null}
  clearTimeout(cvWaitT);clearInterval(cvWaitP);cvWaitP=0;
}
function cvWaitWide(cb){
  cvCancelWait();
  const t0=performance.now(),dim=()=>'window='+window.innerWidth+'x'+window.innerHeight+' layar='+screen.width+'x'+screen.height+' dpr='+window.devicePixelRatio;
  let done=false,armed=false,n1=false,n2=false;
  cvNarrowOk=false;
  const fin=why=>{
    if(done)return;done=true;cvCancelWait();
    if(why.startsWith('timeout'))cvNarrowOk=true;
    cvLog('card: tampil +'+Math.round(performance.now()-t0)+'ms ('+why+') '+dim());
    cb();
  };
  if(cvWideOk()){fin('sudah lebar');return}
  cvLog('card: menunggu window setinggi layar '+dim());
  const chk=()=>{
    if(done||armed||!cvWideOk())return;
    armed=true;                                          // 2 frame: tunggu layout + kanvas kaca ikut melebar
    requestAnimationFrame(()=>requestAnimationFrame(()=>{armed=false;if(!done&&cvWideOk())fin('lebar')}));
  };
  cvWaitH=chk;addEventListener('resize',cvWaitH);
  cvWaitP=setInterval(()=>{
    if(done)return;
    chk();
    const dt=performance.now()-t0;
    if(dt>600&&!n1){n1=true;try{api.widen&&api.widen()}catch{}}
    if(dt>1500&&!n2){n2=true;try{api.widen&&api.widen()}catch{}}
    if(dt>4000)fin('timeout, window tidak melebar');
  },50);
}
function setCard(v){
  v=!!(v&&art&&cfg&&cfg.showArt&&open&&page==='music');
  if(v===cvOpen){if(v&&art!==cvArt)updCard();return}
  cvOpen=v;clearTimeout(cvT);
  cvc.getAnimations().forEach(a=>a.cancel());
  if(v){
    Liquid.cardOn(true);api.wide(true);cvc.classList.remove('mv');      // v0.5.4: kanvas kaca melebar penuh selama kartu ada
    if(cvLy!==!!cfg.lyricsPanel){cvLy=!!cfg.lyricsPanel;cvSave()}   // V0.5.1: kartu dibuka mengikuti status tombol lirik
    cvSize();updCard(true);updCardInfo();
    cvWaitWide(()=>{
      if(!cvOpen)return;
      promote(cvc,800);
      Liquid.resize();cvSize();cvPlace();cvMarkLy();
      cvc.classList.add('show');cvGuard();
      Anim.animate(cvc,[
        {transform:'translateY(-46px) scale(.4)',opacity:0,filter:'blur(6px)'},
        {transform:'translateY(0) scale(1)',opacity:1,filter:'blur(0)'}
      ],{ease:'overshoot',duration:420});
      setTimeout(cvMarkLy,120);
      for(const ms of [500,1600])setTimeout(()=>{if(!cvOpen)return;const r=cvc.getBoundingClientRect();cvLog('card: +'+ms+'ms rect='+Math.round(r.left)+','+Math.round(r.top)+' '+Math.round(r.width)+'x'+Math.round(r.height)+' window='+window.innerWidth+'x'+window.innerHeight)},ms);
      Liquid.poke(1000);
    });
  }else{
    cvCancelWait();cvc.classList.remove('nw');Liquid.cardOn(false);       // v0.5.4: kanvas kembali kecil setelah animasi keluar selesai
    const wasShown=cvc.classList.contains('show');
    promote(cvc,800);
    cvc.classList.remove('show');
    if(wasShown)Anim.animate(cvc,[
      {transform:'translateY(0) scale(1)',opacity:1,filter:'blur(0)'},
      {transform:'translateY(-24px) scale(.92)',opacity:0,filter:'blur(4px)'}
    ],{ease:'exit',duration:220});
    cvDrag=null;cvc.classList.remove('drag');
    if(cvSl){cvSl=false;clearTimeout(cvSlT);$('#cvSlB').classList.remove('on');$('#cvSlB').setAttribute('aria-expanded','false');$('#cvSd').setAttribute('aria-hidden','true');setTimeout(()=>{if(!cvOpen){cvc.classList.remove('sd','mvy')}},260)}
    cvHov=false;if(!hov&&!focusing)api.ignore(true);
    cvT=setTimeout(()=>{if(!cvOpen){clearTimeout(cvEmptyT);cvEmptyT=0;cvKey='';cvc.classList.remove('noart');cvImg.style.backgroundImage='';cvArt='';cvLyL.innerHTML='';api.wide(false);idleGc()}},700);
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

/* ---------- V0.5.5: panel slider kecerahan & volume (tombol di kanan bawah halaman Musik) ---------- */
// Tombol (ikon slider + panah bawah) membuka panel ke BAWAH island: dua bar, kecerahan dan volume. Bar bisa digeser; ikon speaker = mute.
// Perintah dikirim ke sys.ps1 (api.sysSet). Selama digeser, bar mengikuti jari/kursor; sesudah dilepas ikut nilai Windows lagi.
// V0.6: tombol yang sama juga ada di widget (kartu cover, kanan baris kontrol) dengan panel di bawah kontrol. Satu keadaan, dua tampilan:
//  tiap jenis (vol / br) punya daftar baris (panel island + panel kartu) yang selalu menampilkan nilai yang sama.
// V0.6: lebar bar dan angkanya digerakkan pegas 'glide' (Anim) mengejar nilai terbaru, bukan transition CSS. Nilai dari Windows datang
//  per langkah (mis. 10% tiap tekan tombol), jadi dulu bar melompat; sekarang meluncur. Selama digeser, bar langsung ikut kursor (tanpa pegas).
const SL_H=136;
let slOpen=false,slX=0,cvSl=false;
const slV={vol:null,br:null},slHold={vol:0,br:0},slSent={vol:-1,br:-1},slTm={};
let slDrag=null;
$('#bSl').innerHTML='<span class="sli">'+svg('sldr')+'</span><span class="slc">'+svg('chevD')+'</span>';
$('#cvSlB').innerHTML='<span class="sli">'+svg('sldr')+'</span><span class="slc">'+svg('chevD')+'</span>';
const mkRow=(r,b,v,i)=>({r:$(r),b:$(b),v:$(v),i:$(i)});
const slRows={
  vol:[mkRow('#slVo','#slVoB','#slVoV','#slVoI'),mkRow('#cvSlVo','#cvSlVoB','#cvSlVoV','#cvSlVoI')],
  br:[mkRow('#slBr','#slBrB','#slBrV','#slBrI'),mkRow('#cvSlBr','#cvSlBrB','#cvSlBrV','#cvSlBrI')]};
const slSys=k=>!sys?null:k==='vol'?(sys.vol<0?null:(sys.mute?0:sys.vol)):(sys.br<0?null:sys.br);
const slShow={vol:0,br:0},slNA={vol:true,br:true},slM=Anim.motion();
function slDraw(k){
  const c=clamp(slShow[k],0,1),w=(c*100).toFixed(2)+'%',t=slNA[k]?'--':Math.round(c*100)+'%';
  for(const R of slRows[k]){R.b.firstElementChild.style.width=w;setTxt(R.v,t)}
}
const slOnU={vol:v=>{slShow.vol=v;slDraw('vol')},br:v=>{slShow.br=v;slDraw('br')}};
function slGo(k,c,instant){
  if(!slM.props[k])slM.to(k,c,'glide',{onUpdate:slOnU[k]});     // pertama kali: langsung di nilainya (tanpa meluncur dari nol)
  else if(instant)slM.jump(k,c);
  else slM.to(k,c,'glide');
}
function slPaint(){
  for(const k of ['vol','br']){
    const live=slSys(k),drag=!!(slDrag&&slDrag.k===k),local=slV[k]!==null&&(drag||performance.now()<slHold[k]);
    const val=local?slV[k]:live,c=val===null?0:clamp(val,0,1);
    slNA[k]=val===null;
    const ic=k==='br'?'sun':(c<=.005?'volx':'vol');
    const ttl=live===null?(k==='br'?(cfg.lang==='en'?'Brightness is not available on this display':'Kecerahan tidak tersedia di layar ini'):(cfg.lang==='en'?'Volume is not available':'Volume tidak tersedia')):'';
    for(const R of slRows[k]){
      R.r.classList.toggle('off',live===null);
      if(R.r.title!==ttl)R.r.title=ttl;
      R.b.setAttribute('aria-valuenow',Math.round(c*100));
      if(R.i.dataset.ic!==ic){R.i.dataset.ic=ic;R.i.innerHTML=svg(ic)}
    }
    slGo(k,c,val===null||drag);
    if(val===null||drag)slDraw(k);
  }
  qPaint();
}
function slSend(k,force){
  const go=()=>{slTm[k]=0;const v=slV[k];if(v===null||v===slSent[k])return;slSent[k]=v;api.sysSet(k==='vol'?'vol:'+v.toFixed(2):'br:'+Math.round(v*100))};
  if(force){clearTimeout(slTm[k]);go();return}
  if(slTm[k])return;
  go();slTm[k]=setTimeout(()=>{slTm[k]=0;if(slV[k]!==slSent[k])slSend(k,true)},70);          // maksimal ~14 perintah/detik, nilai terakhir selalu terkirim
}
function slFrom(e,k,R){
  const r=R.b.getBoundingClientRect();
  slV[k]=Math.round(clamp((e.clientX-r.left)/(r.width||1),0,1)*100)/100;
  slPaint();slSend(k);
}
for(const k of ['vol','br'])for(const R of slRows[k]){
  const b=R.b;
  b.addEventListener('pointerdown',e=>{
    if(e.button!==0||R.r.classList.contains('off'))return;
    e.stopPropagation();e.preventDefault();
    slDrag={k,id:e.pointerId,R};slSent[k]=-1;
    try{b.setPointerCapture(e.pointerId)}catch{}
    R.r.classList.add('drag');slFrom(e,k,R);
  });
  b.addEventListener('pointermove',e=>{if(slDrag&&slDrag.id===e.pointerId&&slDrag.R===R)slFrom(e,k,R)});
  const end=e=>{
    if(!slDrag||slDrag.id!==e.pointerId||slDrag.R!==R)return;
    try{b.releasePointerCapture(e.pointerId)}catch{}
    slSend(k,true);slDrag=null;slHold[k]=performance.now()+900;R.r.classList.remove('drag');
    setTimeout(slPaint,950);
  };
  b.addEventListener('pointerup',end);b.addEventListener('pointercancel',end);
  b.addEventListener('wheel',e=>{                                    // scroll di atas bar = geser 5%
    if(R.r.classList.contains('off'))return;
    e.preventDefault();e.stopPropagation();
    const cur=slV[k]!==null&&performance.now()<slHold[k]?slV[k]:slSys(k);if(cur===null)return;
    slV[k]=Math.round(clamp(cur+(e.deltaY<0?.05:-.05),0,1)*100)/100;slHold[k]=performance.now()+900;slPaint();slSend(k);
    setTimeout(slPaint,950);
  },{passive:false});
}
for(const R of slRows.vol)R.i.onclick=e=>{                           // ikon speaker: mute / buka mute
  e.stopPropagation();if(!sys||sys.vol<0)return;
  if(sys.mute)api.sysSet('mute:0');
  else if(sys.vol<=.005){slV.vol=.3;slHold.vol=performance.now()+900;api.sysSet('vol:0.30')}
  else api.sysSet('mute:1');
};
function setSl(v,instant){
  v=!!v;if(v===slOpen)return;
  slOpen=v;clearTimeout(slX);
  if(v){isl.classList.add('slx');slPaint();apRefresh()}
  else slX=setTimeout(()=>isl.classList.remove('slx'),instant?0:760);   // tinggi #exp ditahan 240px selama island menyusut, baru dilepas
  $('#bSl').classList.toggle('on',v);$('#bSl').setAttribute('aria-expanded',v);
  $('#sld').setAttribute('aria-hidden',!v);
  if(cvOpen&&cvY===null)setTimeout(cvPlace,0);
  layout();Liquid.poke(900);
}
$('#bSl').onclick=e=>{e.stopPropagation();setSl(!slOpen)};
$('#sld').addEventListener('click',e=>e.stopPropagation());
$('#sld').addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
// V0.6: panel di widget (kartu cover). Kartu memanjang ke bawah; kalau mepet tepi bawah layar, kartu naik halus (cvPlace + .mvy).
let cvSlT=0;
function setCvSl(v,instant){
  v=!!v&&cvOpen;if(v===cvSl)return;
  cvSl=v;clearTimeout(cvSlT);
  $('#cvSlB').classList.toggle('on',v);$('#cvSlB').setAttribute('aria-expanded',v);$('#cvSd').setAttribute('aria-hidden',!v);
  if(v){slPaint();apRefresh()}
  if(instant){cvc.classList.toggle('sd',v);cvc.classList.remove('mvy');cvPlace();return}
  cvc.classList.add('mvy');cvc.classList.toggle('sd',v);
  cvPlace();cvMarkLy();Liquid.poke(1100);
  cvSlT=setTimeout(()=>{cvc.classList.remove('mvy');cvPlace();cvMarkLy()},640);
}
$('#cvSlB').onclick=e=>{e.stopPropagation();setCvSl(!cvSl)};
$('#cvSd').addEventListener('click',e=>e.stopPropagation());

/* ---------- V0.6.1: Battery saver + Mode pesawat (baris tombol di bawah bar volume, di panel island dan panel widget) ---------- */
// Satu keadaan, dua tampilan, sama seperti slider. Battery saver dibaca dari sys.ps1 (sys.bs: 1 aktif, 0 mati, -1 nggak terbaca) dan, seperti di Windows,
// cuma bisa diubah waktu laptop pakai baterai (nggak sedang dicas). Mode pesawat dibaca lewat radio.ps1 (api.apGet) tiap panel dibuka.
// Setelah diklik, tombol langsung menampilkan keadaan yang diminta (qOpt) sampai hasilnya datang; kalau gagal, kembali ke keadaan sebenarnya.
const QS={bs:{rows:[$('#slBs'),$('#cvBs')],ic:'leaf'},ap:{rows:[$('#slAp'),$('#cvAp')],ic:'plane'}};
let apSt=null,apAt=0;
const qOpt={bs:false,ap:false},qHold={bs:0,ap:0};
for(const k in QS)for(const b of QS[k].rows)b.firstElementChild.innerHTML=svg(QS[k].ic);
function qPaint(){
  const en=!!cfg&&cfg.lang==='en',now=performance.now();
  const bsOk=!!sys&&sys.bs>=0&&!!sys.bat&&!!sys.bat.has&&!sys.bat.chg,apOk=!!apSt&&apSt.n>0&&apSt.ap>=0;
  const st={
    bs:{ok:bsOk,on:now<qHold.bs?qOpt.bs:!!sys&&sys.bs===1,lb:'Battery saver',
      ti:bsOk?'':(en?'Only available on battery power':'Hanya bisa saat memakai baterai (tidak sedang dicas)')},
    ap:{ok:apOk,on:now<qHold.ap?qOpt.ap:!!apSt&&apSt.ap===1,lb:en?'Airplane mode':'Mode pesawat',
      ti:apOk?'':(apSt?(en?'No Wi-Fi/Bluetooth radio found':'Radio Wi-Fi/Bluetooth tidak ditemukan'):(en?'Reading radio status...':'Membaca status radio...'))}};
  for(const k in QS)for(const b of QS[k].rows){
    const s=st[k],on=s.ok&&!!s.on;
    b.classList.toggle('on',on);b.classList.toggle('off',!s.ok);b.setAttribute('aria-pressed',on);
    if(b.title!==s.ti)b.title=s.ti;
    const t=b.lastElementChild;if(t.textContent!==s.lb)t.textContent=s.lb;
  }
}
function apRefresh(){
  const t=Date.now();if(t-apAt<6000)return;apAt=t;
  api.apGet().then(s=>{if(s&&typeof s.ap==='number'){apSt=s;qPaint()}}).catch(()=>{});
}
async function qToggle(k){
  const b=QS[k].rows[0];
  if(b.classList.contains('off')||b.classList.contains('busy'))return;
  const on=!b.classList.contains('on');
  qOpt[k]=on;qHold[k]=performance.now()+40000;
  for(const r of QS[k].rows)r.classList.add('busy');
  qPaint();
  let res=null;try{res=await api.quick(k,on)}catch{}
  for(const r of QS[k].rows)r.classList.remove('busy');
  if(k==='ap'&&res&&typeof res.ap==='number'){apSt={ap:res.ap,n:res.n};apAt=Date.now()}
  qHold[k]=res&&res.ok?performance.now()+2500:0;       // berhasil: tahan sebentar sampai sys.ps1 ikut melapor
  qPaint();setTimeout(qPaint,2600);
}
for(const k in QS)for(const b of QS[k].rows)b.onclick=e=>{e.stopPropagation();qToggle(k)};

/* ---------- volume, kecerahan & baterai (HUD) ---------- */
// v3.3: nilai dianimasikan di sini (requestAnimationFrame) mengejar nilai terbaru dari sys.ps1, jadi gerakannya
// halus walau data masuk tiap 40-200 ms. Isi bar pakai transform (GPU), bukan width, dan animasi nggak di-restart tiap data baru.
const HV={vol:{c:0,t:0},br:{c:0,t:0}};
// Phase 2: shared spring for the sun rotation (W=9 equivalent).
const sunM=Anim.motion({onFrame:()=>{
  const r=$('#hRays');if(r)r.style.transform=`rotate(${sunM.get('angle').toFixed(2)}deg)`;
}});
function paintHud(){
  const f=$('#hFill');if(!f)return;
  if(hudK==='br'){
    const c=clamp(HV.br.c,0,1);
    f.style.transform=`scaleX(${HV.br.c.toFixed(4)})`;
    // sunM writes #hRays through its own frame callback.
    $('#hCore').setAttribute('r',(3.4+c*2).toFixed(2));$('#hSun').style.setProperty('--br',c.toFixed(3));
  }else if(hudK==='vol'){
    const o=HV.vol,c=clamp(o.c,0,1),d=o.t-o.c,v=$('#hVol').style;
    f.style.transform=`scaleX(${c.toFixed(4)})`;
    v.setProperty('--w1',clamp((c-.02)/.14,0,1).toFixed(3));
    v.setProperty('--w2',clamp((c-.34)/.14,0,1).toFixed(3));
    v.setProperty('--w3',clamp((c-.67)/.14,0,1).toFixed(3));
    v.setProperty('--bump',clamp(Math.abs(d)*4,0,.16).toFixed(3));
    v.setProperty('--ws',clamp(d*26,-2.4,2.4).toFixed(2)+'px');
  }
}
const hudM=Anim.motion({onFrame:()=>paintHud()});
function setHv(n,v,first){
  const o=HV[n];if(v===null)return;
  if(first)o.c=o.t=v;
  else{if(hudK!==n){o.c=o.t;hudM.jump(n,o.c)}o.t=v}
  // V0.6: kecerahan pakai pegas 'glide' (mulus, ±0,4 dtk) karena nilainya datang per langkah; volume tetap 'rigid' (responsif)
  hudM.to(n,v,n==='br'?'glide':'rigid',{onUpdate:value=>{o.c=value;paintHud()}});
  if(n==='br'){
    if(first||hudK!=='br')sunM.jump('angle',o.c*540);
    else sunM.to('angle',clamp(o.t,0,1)*540,'sun');
  }
}
const hudKick=()=>{}; // Motion schedules its own frames

function gotSys(s){
  const p=sys;sys=s;
  if(p&&p.bat&&s.bat&&p.bat.chg!==s.bat.chg)chargeEvent(!!s.bat.chg);
  updRing();renderStats();if(open&&page==='widgets')renderWidgets();
  const first=!p||!cfg;                                                 // data pertama cuma disimpan, nggak memicu HUD
  setHv('vol',s.vol<0?null:(s.mute?0:s.vol),first);setHv('br',s.br<0?null:s.br,first);
  if(first)return;
  if(slOpen||cvSl)slPaint();
  if(open||cvSl)return;                                                  // V0.5.5: island terbuka (slider di panel) -> HUD pill nggak perlu muncul. V0.6: panel slider di widget terbuka juga sama
  if(cfg.hud.volume&&s.vol>=0&&p.vol>=0&&(Math.abs(s.vol-p.vol)>=.005||s.mute!==p.mute))showHud('vol');
  if(cfg.hud.brightness&&s.br>=0&&p.br>=0&&Math.abs(s.br-p.br)>=.005)showHud('br');
  if(hudK)hudKick();
}
function showHud(k){
  // V0.6: sys.ps1 sekarang mengirim sampel kecerahan sampai ~15x/dtk selama kecerahan berubah. Kalau HUD kind ini sudah tampil, cukup
  // perbarui target + perpanjang timer: nggak perlu layout()/promote() ulang tiap sampel (itu yang bikin animasi bar ikut tersendat).
  const again=hudK===k;
  if(k==='br')sunM.to('angle',clamp(HV.br.t,0,1)*540,'sun');
  if(k==='vol')$('#hVol').dataset.lv=(sys.mute||sys.vol<=.005)?0:1;      // 0 = speaker dicoret (mute / nol)
  clearTimeout(hudT);hudT=setTimeout(()=>{hudK=null;layout()},1800);
  if(again)return;
  promote($('#p-hud'),2000);
  hudK=k;
  $('#p-hud').dataset.k=k;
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
/* V0.5.3: 3 kartu Home bisa diganti. Tombol pensil = mode edit, klik kartu = pilih isi baru (daftar sama dengan Widget + Fokus/To-do/Air) */
const HC_DEF=['focus','task','water'];
const HC_IC={focus:'timer',task:'todo',water:'drop',week:'cal',prayer:'crescent',focusDay:'timer',world:'globe',battery:'battery',moon:'half',countdown:'hourglass',none:'x'};
const HC_GO={task:'todo',week:'calendar',focusDay:'pomodoro',prayer:'widgets',world:'widgets',battery:'widgets',moon:'widgets',countdown:'widgets'};
const hcSlots=()=>{const a=Array.isArray(cfg.homeCards)?cfg.homeCards:[];return [0,1,2].map(i=>WG.CARDS.includes(a[i])?a[i]:HC_DEF[i])};
const hcName=id=>id==='focus'?tr('focus'):id==='task'?tr('pg_todo'):id==='water'?tr('pg_water'):id==='none'?tr('hcNone'):WG.cardName(id,cfg.lang);
function hcData(id,x){                                  // [judul, keterangan, ikon di kanan]
  if(id==='focus'){
    const mm=mmss(Math.ceil(P.left));
    return [P.phase==='focus'?tr('focus'):tr(P.phase),P.run?`${tr('running')} · ${mm}`:P.left<P.total?`${tr('pausedP')} · ${mm}`:`${tr('start')} ${Math.round(P.total/60)} ${tr('min')}`,P.run?'pause':'play'];
  }
  if(id==='task'){
    const n=cfg.todos.length,nxt=cfg.todos.find(t=>!t.d),left=cfg.todos.filter(t=>!t.d).length;
    return [!n?tr('noTasks'):nxt?nxt.t:tr('allDone'),!n?tr('add'):nxt?`${left} ${tr('left')}`:`${n} ${tr('done')}`,'chevR'];
  }
  if(id==='water')return [tr('water'),`${waterMl()} / ${cfg.water.goal} ml`,'plus'];
  if(id==='none')return [tr('add'),'',''];
  const c=WG.card(id,x);return [c[0],c[1],'chevR'];
}
function hcAct(id){
  if(id==='focus'){P.run?pPause():pStart();return}                    // mulai / jeda fokus langsung dari Home
  if(id==='water'){addWater(cfg.water.glass);return}                  // +1 gelas, bisa di-undo dari halaman Air minum
  const p=HC_GO[id];if(p&&cfg.pages[p]!==false)setPage(p);
}
function hcBuild(slots){
  $('#hmCards').innerHTML=slots.map((id,i)=>`<button class="hm-card${id==='none'?' nn':''}" data-i="${i}" data-c="${id}"><i class="ic">${id==='water'?'<i class="wlogo"></i>':svg(id==='none'?'plus':HC_IC[id])}</i><span class="tx"><b></b><small></small></span><i class="go"></i></button>`).join('');
}
function hcPick(){
  const pk=$('#hmPick'),on=hmEdit&&hmPick>=0;
  pk.hidden=!on;$('#hmCards').hidden=on;
  if(!on){pk.dataset.sig='';return}
  const cur=hcSlots()[hmPick],sig=cur+cfg.lang+hmPick;
  if(pk.dataset.sig===sig)return;pk.dataset.sig=sig;
  pk.innerHTML=WG.CARDS.map(id=>`<button class="hp${id===cur?' on':''}" data-c="${id}"><i class="ic">${svg(HC_IC[id])}</i><span>${esc(hcName(id))}</span>${id===cur?`<i class="hpk">${svg('check')}</i>`:''}</button>`).join('');
  const o=pk.querySelector('.on');if(o)pk.scrollTop=Math.max(0,o.offsetTop-52);
}
function renderHome(){
  if(!cfg)return;
  const d=new Date(),slots=hcSlots(),sig=slots.join();
  if(sig!==hmSig){hmSig=sig;hcBuild(slots)}
  [['#hGreet',masMsg||greeting(d.getHours())],
   ['#hTime',pad(d.getHours())+':'+pad(d.getMinutes())],
   ['#hDate',d.toLocaleDateString(tr('lang'),{weekday:'long',day:'numeric',month:'long'})]
  ].forEach(([q,v])=>{const e=$(q);if(e.textContent!==v)e.textContent=v});
  $('#hGreet').classList.toggle('say',!!masMsg);
  const x={cfg,sys,now:d,plog:plog(),todos:cfg.todos};
  $('#hmCards').classList.toggle('ed',hmEdit);
  [...$('#hmCards').children].forEach((el,i)=>{
    const r=hcData(slots[i],x),b=el.querySelector('b'),s=el.querySelector('small'),go=el.querySelector('.go'),g=hmEdit?'edit':r[2];
    if(b.textContent!==r[0])b.textContent=r[0];if(s.textContent!==r[1])s.textContent=r[1];
    if(el.dataset.g!==g){el.dataset.g=g;go.innerHTML=g?svg(g):''}
  });
  const eb=$('#hEdit'),k=hmEdit?'on':'off';
  if(eb.dataset.k!==k){eb.dataset.k=k;eb.classList.toggle('on',hmEdit);eb.innerHTML=svg(hmEdit?'check':'edit')}
  eb.title=hmEdit?tr('hcDone'):tr('hcEdit');
  hcPick();
  $('#hShrink').classList.toggle('on',!!cfg.autoShrink);
  quitPaint();
}
$('#hmCards').onclick=e=>{
  const b=e.target.closest('.hm-card');if(!b)return;e.stopPropagation();
  if(hmEdit){hmPick=+b.dataset.i;hcPick();return}
  hcAct(b.dataset.c);
};
$('#hmPick').onclick=e=>{
  e.stopPropagation();const b=e.target.closest('.hp');if(!b)return;
  const id=b.dataset.c,a=hcSlots(),j=a.indexOf(id);
  if(j>=0&&j!==hmPick&&id!=='none')a[j]=a[hmPick];      // kartu itu sudah dipakai di slot lain: tukar posisi
  a[hmPick]=id;hmPick=-1;api.setCfg({homeCards:a});
};
$('#hmPick').addEventListener('wheel',e=>e.stopPropagation(),{passive:true});   // scroll daftar, jangan pindah halaman
$('#hEdit').onclick=e=>{e.stopPropagation();hmEdit=!hmEdit;hmPick=-1;renderHome()};
$('#hShrink').onclick=e=>{e.stopPropagation();api.setCfg({autoShrink:!cfg.autoShrink})};
// V0.6.1: tombol tutup app. Klik pertama = siaga (merah, "Keluar?", 2,8 dtk), klik kedua = app ditutup (nggak keluar karena salah pencet)
let quitT=0;
function quitPaint(){
  const b=$('#hQuit'),arm=b.classList.contains('arm');
  b.lastElementChild.textContent=tr('quitQ');
  b.title=arm?tr('quitT2'):tr('quitT');
  b.parentNode.classList.toggle('arm',arm);                    // V0.6.2: baris Auto-shrink + power: saat siaga, label toggle menyusut supaya "Keluar?" muat
}
$('#hQuit').firstElementChild.innerHTML=svg('power');
$('#hQuit').onclick=e=>{
  e.stopPropagation();const b=$('#hQuit');
  if(b.classList.contains('arm')){clearTimeout(quitT);api.quit();return}
  b.classList.add('arm');quitPaint();
  quitT=setTimeout(()=>{b.classList.remove('arm');quitPaint()},2800);
};

/* ---------- V0.6: maskot Home (gadis kimono sakura) bereaksi ke mouse ----------
   - kursor masuk: dia "menoleh" (gambar miring 3D ke arah kursor, pakai pegas Anim), pipi merona, aura pink, beberapa kelopak + hati
   - kursor bergerak: kemiringan mengikuti kursor
   - klik: ditekan (gepeng sedikit) lalu memantul + kelopak + hati + ucapan di baris sapaan. Dielus 5x cepat = malu (pipi merah penuh + goyang)
   - kursor keluar: kembali ke pose awal. Semua animasi cuma transform/opacity, jalan hanya saat kursor di atasnya, dan mati di "Reduce motion". */
const masCat=$('#hmCat'),masBox=$('#masBox'),masFx=$('#masFx');
const MAS_SAY={
 id:{pat:['Eh? Ada apa~','Hehe, geli…','Jangan lihat terus…','Kamu bikin aku malu','Semangat ya! ♡','Aku di sini kok','Sakura-nya jatuh ♡'],shy:['M-malu tau…!','Udah ah, malu…!'],hi:'Hm? ♡'},
 en:{pat:['Eh? What is it~','Hehe, that tickles…','Stop staring…','You\'re making me shy','Good luck today! ♡','I\'m right here','Sakura petals~ ♡'],shy:['S-so embarrassing…!','O-okay, enough…!'],hi:'Hm? ♡'}};
const MAS_HEART='<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 2.8 4.5 6.4 4.5c2 0 3.5 1 4.6 2.6l1 1.4 1-1.4c1.1-1.6 2.6-2.6 4.6-2.6 3.6 0 5.5 3.7 4 7.2C19.5 16.4 12 21 12 21z"/></svg>';
let masMsg='',masMsgT=0,masPats=0,masPatT=0,masBlT=0,masHv=false,masDown=false,masPose=null;
const masRest=()=>{const m=masM;return['rx','ry','rz','tx','ty'].every(n=>Math.abs(m.get(n))<.02)&&Math.abs(m.get('sx')-1)<.001&&Math.abs(m.get('sy')-1)<.001};
const masM=Anim.motion({
  onFrame:()=>masPaint(),
  onSettle:()=>{if(!masHv&&!masDown&&masRest())masBox.style.transform=''}      // diam di pose awal: lepas transform 3D (hemat GPU)
});
for(const [n,v] of [['rx',0],['ry',0],['rz',0],['tx',0],['ty',0],['sx',1],['sy',1],['bl',0]])masM.jump(n,v);
function masPaint(){
  const g=n=>masM.get(n);
  masBox.style.transform=`perspective(540px) translate3d(${g('tx').toFixed(2)}px,${g('ty').toFixed(2)}px,0) rotateX(${g('rx').toFixed(2)}deg) rotateY(${g('ry').toFixed(2)}deg) rotateZ(${g('rz').toFixed(2)}deg) scale(${g('sx').toFixed(4)},${g('sy').toFixed(4)})`;
  masBox.style.setProperty('--bl',clamp(g('bl'),0,1).toFixed(3));
}
// dorongan sesaat pada kecepatan pegas (dipakai buat memantul / goyang); pegas lalu mengembalikan ke targetnya
function masKick(n,v,preset='bouncy'){const p=masM.props[n];if(!p)return;p.vel+=v;masM.to(n,p.tgt,preset)}
function masLook(e){
  const r=masCat.getBoundingClientRect();if(!r.width)return;
  const nx=clamp((e.clientX-(r.left+r.width/2))/(r.width/2),-1,1),ny=clamp((e.clientY-(r.top+r.height*.42))/(r.height*.58),-1,1);
  masM.to('ry',nx*10,'smooth');masM.to('rx',-ny*6,'smooth');masM.to('rz',nx*1.6,'smooth');
  masM.to('tx',nx*3.5,'smooth');masM.to('ty',masDown?4:ny*2,'smooth');
  if(!masDown){masM.to('sx',1.025,'smooth');masM.to('sy',1.025,'smooth')}
}
function masSpawn(n,kind){
  if(Anim.isReduced()||!masFx)return;
  const W=masCat.offsetWidth||120,H=masCat.offsetHeight||138,old=masFx.querySelectorAll('.sp');
  for(let i=0;i<old.length-18;i++)old[i].remove();                    // batas jumlah partikel
  for(let i=0;i<n;i++){
    const ht=kind==='ht',el=document.createElement('i');el.className='sp '+(ht?'ht':'pe');if(ht)el.innerHTML=MAS_HEART;
    const x0=W*(.28+Math.random()*.44),y0=H*(.1+Math.random()*.26),dx=(Math.random()-.5)*(ht?38:76),R=Math.random()*2-1;
    masFx.appendChild(el);
    const a=el.animate(ht
      ?[{transform:`translate3d(${x0}px,${y0}px,0) scale(.3)`,opacity:0},{opacity:1,offset:.22},{transform:`translate3d(${x0+dx}px,${y0-44-Math.random()*26}px,0) scale(${(.9+Math.random()*.45).toFixed(2)})`,opacity:0}]
      :[{transform:`translate3d(${x0}px,${y0}px,0) rotate(0deg)`,opacity:0},{opacity:.95,offset:.14},{transform:`translate3d(${x0+dx}px,${y0+58+Math.random()*52}px,0) rotate(${(R*320).toFixed(0)}deg)`,opacity:0}],
      {duration:(ht?1100:1500)+Math.random()*650,delay:i*75,easing:'cubic-bezier(.22,.7,.3,1)',fill:'both'});
    a.onfinish=a.oncancel=()=>el.remove();
  }
}
function masSay(t){
  masMsg=t;clearTimeout(masMsgT);
  masMsgT=setTimeout(()=>{masMsg='';if(open&&page==='home')renderHome()},2400);
  renderHome();
}
const masBlush=(v,hold)=>{masM.to('bl',v,'gentle');clearTimeout(masBlT);if(hold)masBlT=setTimeout(()=>masM.to('bl',masHv?.5:0,'gentle'),hold)};
function masPat(){
  const now=performance.now(),L=MAS_SAY[cfg&&cfg.lang==='en'?'en':'id'];
  masPats=now-masPatT<1500?masPats+1:1;masPatT=now;
  const shy=masPats>=5;
  masKick('ty',-95);masKick('sy',.95);masKick('sx',-.45);masKick('rz',(masPats%2?1:-1)*(shy?150:70));
  masSpawn(shy?6:3,'pe');masSpawn(shy?4:2,'ht');
  if(shy){masPats=0;masSay(L.shy[Math.floor(Math.random()*L.shy.length)]);masBlush(1,1800)}
  else{masSay(L.pat[Math.floor(Math.random()*L.pat.length)]);masBlush(.9,1100)}
}
function masReset(){
  masHv=false;masDown=false;masPats=0;clearTimeout(masBlT);clearTimeout(masMsgT);masMsg='';
  masCat.classList.remove('hv');
  for(const [n,v] of [['rx',0],['ry',0],['rz',0],['tx',0],['ty',0],['sx',1],['sy',1],['bl',0]])masM.jump(n,v);
  masBox.style.transform='';masBox.style.setProperty('--bl','0');
  masFx.querySelectorAll('.sp').forEach(e=>e.remove());
}
function masLeave(){
  if(!masHv&&!masDown)return;
  masHv=false;masDown=false;masCat.classList.remove('hv');
  for(const [n,v] of [['rx',0],['ry',0],['rz',0],['tx',0],['ty',0]])masM.to(n,v,'smooth');
  masM.to('sx',1,'smooth');masM.to('sy',1,'smooth');masBlush(0);
}
masCat.addEventListener('pointerenter',e=>{
  if(!open||page!=='home'||masHv)return;
  masHv=true;masCat.classList.add('hv');
  masLook(e);masBlush(.5);masSpawn(2,'pe');masSpawn(1,'ht');
});
masCat.addEventListener('pointermove',e=>{if(masHv)masLook(e)});
masCat.addEventListener('pointerleave',masLeave);
masCat.addEventListener('pointerdown',e=>{
  if(e.button!==0||!open)return;
  e.stopPropagation();masDown=true;
  masM.to('sx',1.045,'snappy');masM.to('sy',.925,'snappy');masM.to('ty',4,'snappy');
  try{masCat.setPointerCapture(e.pointerId)}catch{}
});
masCat.addEventListener('pointerup',e=>{
  if(!masDown)return;
  masDown=false;try{masCat.releasePointerCapture(e.pointerId)}catch{}
  masM.to('sx',masHv?1.025:1,'bouncy');masM.to('sy',masHv?1.025:1,'bouncy');
  const r=masCat.getBoundingClientRect();
  if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)masPat();
  else masLeave();
});
masCat.addEventListener('pointercancel',()=>{masDown=false;masLeave()});
masCat.addEventListener('click',e=>e.stopPropagation());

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
/* v0.5.4 FIX: dulu renderP() jalan 4x per detik selama timer berjalan dan tiap kali menulis ulang #segs.innerHTML (DOM baru, sampah memori,
   dan transisi warna segmen nggak pernah sempat jalan) plus belasan textContent. Sekarang: teks cuma ditulis kalau berubah, segmen cuma
   dibangun ulang kalau fase/putaran/bahasa berubah, dan renderP dipanggil sekali per detik (bar progres tetap halus tiap 250 ms lewat pBar). */
let segSig='',pBarW='',pLastSec=-1;
function pBar(){const w=(P.total?(1-P.left/P.total)*100:0).toFixed(2)+'%';if(w!==pBarW){pBarW=w;$('#pFill').style.width=w}}
function renderP(){
  const ph=P.phase,m=Math.round(P.total/60);
  setTxt($('#pLabel'),ph==='focus'?`${tr('focus')} · ${P.n} ${tr('of')} ${cfg.pomo.every}`:tr(ph));
  setTxt($('#pTime'),mmss(Math.ceil(P.left)));
  setTxt($('#pMin'),`${m} ${tr('min')}`);
  setTxt($('#pState'),P.run?tr('running'):P.left<P.total?tr('pausedP'):tr('ready'));
  pBar();
  setTxt($('#pGo'),P.run?tr('pause'):P.left<P.total?tr('resume'):tr('start'));
  setTxt($('#pRound'),tr('round'));
  const sig=ph+'|'+P.n+'|'+cfg.pomo.every+'|'+cfg.lang;
  if(sig!==segSig){segSig=sig;
    $('#segs').innerHTML=Array.from({length:cfg.pomo.every},(_,i)=>{
      const n=i+1,c=n<P.n||(n===P.n&&ph!=='focus')?'done':n===P.n&&ph==='focus'?'cur':'';
      return `<div class="seg ${c}"><i></i>${n}</div>`}).join('')+`<div class="seg lg ${ph==='long'?'cur':''}"><i></i>${tr('longSeg')}</div>`;
  }
  const l=plog(),h=Math.floor(l.min/60),mm=l.min%60;
  setTxt($('#pTot'),`${h?h+' h ':''}${mm} ${tr('min')} · ${l.sessions} ${tr('sessions')}`);
  setTxt($('#pc'),P.run?mmss(Math.ceil(P.left)):'');
  pLastSec=Math.ceil(P.left);
  if(open&&page==='home')renderHome();
}
$('#pGo').onclick=()=>P.run?pPause():pStart();
$('#pRst').onclick=pReset;
setInterval(()=>{if(P.run){P.left=Math.max(0,(P.end-Date.now())/1000);if(P.left<=0)pFinish();else{pBar();if(Math.ceil(P.left)!==pLastSec)renderP()}}},250);

/* ---------- to-do ---------- */
function renderTodo(){
  const list=[...cfg.todos],n=list.length,done=list.filter(t=>t.d).length;
  $('#tList').innerHTML=n?list.slice(0,3).map((t,i)=>`<div class="ti${t.d?' d':''}" data-id="${t.id}"><i class="ck">${svg('check')}</i><span>${esc(t.t)}</span>${editMode?`<span class="ted"><button class="tu" data-i="${i}">${svg('chevU')}</button><button class="td2" data-i="${i}">${svg('chevD')}</button><button class="tx2" data-i="${i}">${svg('x')}</button></span>`:''}</div>`).join('')+(n>3?`<div class="more">+${n-3} ${tr('more')}</div>`:''):`<div class="empty">${tr('noTasks')}</div>`;
  $('#tSum').textContent=`${done} ${tr('of')} ${n} ${tr('done')}`;$('#todoCount').textContent=done+'/'+n;$('#todoSub').textContent=tr('todoSub');{const tk=$('.todo-kicker');if(tk.firstChild&&tk.firstChild.nodeValue!==tr('todoK1'))tk.firstChild.nodeValue=tr('todoK1');const ts=tk.querySelector('span');if(ts&&ts.textContent!==tr('todoK2'))ts.textContent=tr('todoK2')}$('#tAdd').textContent='+ '+tr('add');$('#tIn').placeholder=tr('placeholder');$('#tEdit').innerHTML=svg(editMode?'check':'todo')+' '+(editMode?tr('editOn'):tr('edit'));$('#tDone').hidden=!done;$('#tDone').textContent=tr('delDone');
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
  $('#wT1').textContent=tr('wT1');$('#wT2').textContent=tr('wT2');{const wi=$('#wIc');if(!wi.firstChild)wi.innerHTML='<i class="wlogo"></i>'}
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
  if(r>0){const d=new Date(),cur=pad(d.getHours())+':'+pad(d.getMinutes()),w=cfg.water,inWin=(w.from||'08:00')<=cur&&cur<=(w.to||'22:00');if(inWin&&Date.now()-lastRemind>=r*60000){lastRemind=Date.now();if(waterMl()<w.goal)drkShow()}}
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
let ac,acT=0;
function chime(){
  if(!cfg.sounds)return;
  try{ac=ac||new AudioContext();if(ac.state==='suspended')ac.resume().catch(()=>{});
    [[880,0],[1175,.17]].forEach(([f,t])=>{const o=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime+t;
      o.type='sine';o.frequency.value=f;o.connect(g);g.connect(ac.destination);
      g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(.18,s+.02);g.gain.exponentialRampToValueAtTime(.0001,s+.55);o.start(s);o.stop(s+.6)});
    clearTimeout(acT);acT=setTimeout(()=>{try{ac.suspend()}catch{}},1600);   // v0.5.4: bunyi selesai <1 dtk -> thread audio dihentikan (hemat CPU/baterai)
  }catch{}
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


/* ---------- V0.5.2: notifikasi minum (banner: logo animasi, Tunda / Sudah) ---------- */
// Muncul di pill (island tertutup) atau sebagai banner jatuh dari atas (island terbuka). Tampil sampai ditekan, maksimal 30 detik.
// Tunda = diingatkan lagi 10 menit. Sudah = tambah satu gelas ke catatan hari ini.
const SNOOZE_MS=10*60000;
function drkHtml(){
  const w=cfg.water,ml=waterMl();
  return `<div class="dk"><span class="dk-lg"><i class="wlogo"></i></span>`
    +`<span class="dk-tx"><b>${esc(tr('dkT'))}</b><small>${esc(tr('dkS'))} · ${ml}/${w.goal} ml</small></span>`
    +`<span class="dk-bt"><button class="dk-sn" data-a="snooze">${esc(tr('dkSn'))}</button><button class="dk-ok" data-a="drank">${esc(tr('dkOk'))}</button></span></div>`;
}
function updDrko(){
  const o=$('#drko');if(!o)return;
  const show=!!(drk&&open);
  if(show&&!o.firstChild)o.innerHTML=drkHtml();
  if(!show&&o.firstChild)o.innerHTML='';
  o.hidden=!show;
}
function drkShow(){
  if(!cfg||drk)return;
  drk=true;chime();
  $('#p-drk').innerHTML=drkHtml();
  clearTimeout(drkT);drkT=setTimeout(drkEnd,30000);
  layout();
}
function drkEnd(){clearTimeout(drkT);if(!drk)return;drk=null;layout()}      // isi pill dibiarkan, biar nggak kosong dulu waktu memudar
function drkAct(a){
  if(a==='drank'){
    const g=cfg.water.glass,ml=waterMl()+g;addWater(g);drkEnd();
    setTimeout(()=>notify('drop','+'+g+' ml · '+ml+'/'+cfg.water.goal+' ml'),320);
  }else{
    const r=cfg.water.remind||60;lastRemind=Date.now()-Math.max(0,r*60000-SNOOZE_MS);drkEnd();
    setTimeout(()=>notify('bell',tr('dkSz')),320);
  }
}
const drkClick=e=>{e.stopPropagation();const b=e.target.closest('button[data-a]');if(b)drkAct(b.dataset.a)};
$('#p-drk').onclick=drkClick;$('#drko').onclick=drkClick;
api.onDrink(()=>{lastRemind=Date.now();drkShow()});                           // tombol "Test" di Settings > Water

/* ---------- V0.5.2: Shelf (taruh file, tarik keluar kapan saja) ---------- */
// Yang disimpan cuma jalur file, bukan salinan. Tarik file dari Explorer ke island buat menaruh (island terbuka sendiri ke halaman Shelf),
// tarik tile keluar ke Explorer / aplikasi lain buat memakainya. Klik = buka, klik kanan = salin file, tombol Select = banyak sekaligus.
let shSel=false,shSig='',shClrT=0,shDrag=false,shSeen=null;
const shPick=new Set(),shIcons=new Map();
const shItems=()=>cfg&&Array.isArray(cfg.shelf)?cfg.shelf:[];
const shById=id=>shItems().find(x=>x.id===id);
const shPaths=ids=>ids.map(i=>(shById(i)||{}).path).filter(Boolean);
const shKind=x=>x.dir?tr('shFolder'):(x.ext?x.ext.toUpperCase():tr('shFile'));
function shHead(){
  const n=shItems().length,k=shPick.size,cl=$('#shClr'),cp=$('#shCopy'),sure=cl.classList.contains('sure');
  $('#shT').textContent='Shelf';$('#shSel').textContent=shSel?tr('shSelOn'):tr('shSel');
  $('#shSel').hidden=!n;$('#shSel').classList.toggle('on',shSel);
  cp.hidden=!(shSel&&k);cp.textContent=tr('shCopy')+(k>1?' '+k:'');
  cl.hidden=!n;cl.textContent=(shSel&&k)?tr('shRmN')+(k>1?' '+k:''):(sure?tr('shClr2'):tr('shClr'));
  cl.classList.toggle('sure',sure&&!(shSel&&k));
}
function renderShelf(force){
  if(!cfg)return;
  if(!(open&&page==='shelf')){shSig='';return}                                // cuma digambar kalau halamannya kelihatan
  const it=shItems();
  for(const id of [...shPick])if(!shById(id))shPick.delete(id);
  if(!it.length)shSel=false;
  const sig=it.map(x=>x.id).join()+'|'+cfg.lang+'|'+shSel+'|'+[...shPick].join();
  $('#shE1').textContent=tr('shE1');$('#shE2').textContent=tr('shE2');$('#shIc').innerHTML=svg('tray');
  if(!force&&sig===shSig){shHead();return}
  shSig=sig;
  const first=shSeen===null,prev=shSeen||new Set();shSeen=new Set(it.map(x=>x.id));
  $('#shEmpty').hidden=it.length>0;$('#shList').hidden=!it.length;
  $('#shList').innerHTML=it.map(x=>{
    const ic=shIcons.get(x.path);
    return `<div class="sh-it${shPick.has(x.id)?' on':''}${!first&&!prev.has(x.id)?' new':''}" data-id="${esc(x.id)}" draggable="true" title="${esc(x.path)}">`
      +`<button class="sh-x" title="${esc(tr('shRmN'))}">${svg('x')}</button><i class="sh-ck">${svg('check')}</i>`
      +`<span class="sh-th">${ic?`<img src="${ic}" alt="" draggable="false">`:svg(x.dir?'folder':'file')}</span>`
      +`<b>${esc(x.name)}</b><small>${esc(shKind(x))}</small></div>`;
  }).join('');
  it.forEach(x=>{
    if(shIcons.has(x.path))return;
    shIcons.set(x.path,'');                                                    // tanda "lagi diminta"
    api.shelfIcon(x.path).then(u=>{
      if(!u){shIcons.delete(x.path);return}
      shIcons.set(x.path,u);
      const el=document.querySelector(`#shList .sh-it[data-id="${CSS.escape(x.id)}"] .sh-th`);
      if(el)el.innerHTML=`<img src="${u}" alt="" draggable="false">`;
    }).catch(()=>shIcons.delete(x.path));
  });
  shHead();
}
$('#shSel').onclick=e=>{e.stopPropagation();shSel=!shSel;shPick.clear();renderShelf(true)};
$('#shCopy').onclick=e=>{e.stopPropagation();const ps=shPaths([...shPick]);if(ps.length){api.shelfCopy(ps);notify('copy',tr('shCopied'))}};
$('#shClr').onclick=e=>{e.stopPropagation();
  if(shSel&&shPick.size){api.shelfRm([...shPick]);shPick.clear();return}
  const b=$('#shClr');
  if(b.classList.contains('sure')){clearTimeout(shClrT);b.classList.remove('sure');api.shelfClear();return}
  b.classList.add('sure');shHead();clearTimeout(shClrT);shClrT=setTimeout(()=>{b.classList.remove('sure');shHead()},2500);
};
$('#shList').onclick=e=>{
  e.stopPropagation();
  const el=e.target.closest('.sh-it');if(!el)return;
  const id=el.dataset.id,x=shById(id);if(!x)return;
  if(e.target.closest('.sh-x')){shPick.delete(id);api.shelfRm([id]);return}
  if(shSel){shPick.has(id)?shPick.delete(id):shPick.add(id);renderShelf(true);return}
  api.shelfOpen(x.path).then(r=>{if(r==='gone'){notify('x',tr('shGone'));api.shelfRm([id])}}).catch(()=>{});
};
$('#shList').oncontextmenu=e=>{
  e.preventDefault();e.stopPropagation();
  const el=e.target.closest('.sh-it'),x=el&&shById(el.dataset.id);
  if(x){api.shelfCopy([x.path]);notify('copy',tr('shCopied'))}
};
// tarik tile keluar: drag file asli dari sisi proses utama (Explorer, browser, chat, dst. langsung menerimanya)
$('#shList').addEventListener('dragstart',e=>{
  const el=e.target.closest('.sh-it');if(!el)return;
  e.preventDefault();
  const x=shById(el.dataset.id);if(!x)return;
  api.shelfDrag(shSel&&shPick.has(x.id)?shPaths([...shPick]):[x.path]);
});
// scroll mouse menggeser daftar ke samping kalau isinya melebar (kalau nggak, tetap pindah halaman)
$('#shList').addEventListener('wheel',e=>{
  const l=e.currentTarget;if(l.scrollWidth<=l.clientWidth+2)return;
  l.scrollLeft+=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;e.stopPropagation();e.preventDefault();
},{passive:false});

// ---- file ditarik dari luar ----
const hasFiles=e=>{const t=e.dataTransfer&&e.dataTransfer.types;return !!t&&[...t].includes('Files')};
let shDragT=0;
function shDragOn(){
  if(!cfg||cfg.pages.shelf===false)return;
  clearTimeout(leaveT);
  if(!shDrag){shDrag=true;body.classList.add('sh-drag');
    if(!open){page='shelf';setOpen(true)}else if(page!=='shelf')setPage('shelf')}
}
function shDragOff(ms){
  clearTimeout(shDragT);
  shDragT=setTimeout(()=>{
    if(!shDrag)return;shDrag=false;body.classList.remove('sh-drag');
    clearTimeout(leaveT);leaveT=setTimeout(()=>{if(!hov&&!focusing&&!shDrag)setOpen(false)},3500);   // sempat kelihatan hasilnya dulu
  },ms);
}
addEventListener('dragenter',e=>{if(!hasFiles(e))return;e.preventDefault();shDragOn()});
addEventListener('dragover',e=>{if(!hasFiles(e))return;e.preventDefault();e.dataTransfer.dropEffect='copy';shDragOn();shDragOff(800)});
addEventListener('dragleave',e=>{if(!hasFiles(e))return;shDragOff(800)});
addEventListener('drop',e=>{
  if(!hasFiles(e))return;
  e.preventDefault();shDragOff(0);                                              // preventDefault: jangan sampai window berpindah ke file yang dijatuhkan
  if(!cfg||cfg.pages.shelf===false)return;
  const ps=[...e.dataTransfer.files].map(f=>api.pathOf(f)).filter(Boolean);
  if(!ps.length)return;
  if(shItems().length+ps.length>40)notify('tray',tr('shFull'));
  api.shelfAdd(ps);
});
// proses utama: tombol mouse dilepas = drag selesai. Window dikembalikan jadi klik-tembus kalau kursor nggak di atas island
api.onDrag(on=>{
  if(on)return;
  shDragOff(0);
  setTimeout(()=>{if(!hov&&!focusing&&!cvHov&&!cvDrag)api.ignore(true)},300);
});

/* ---------- apply config ---------- */
/* V0.6.2: teks & tooltip statis di island.html ikut bahasa (id / en), supaya nggak ada sisa bahasa lain */
function applyI18n(){
  document.documentElement.lang=cfg.lang==='en'?'en':'id';
  const T=(sel,k)=>{const v=tr(k);$$(sel).forEach(e=>{if(e.textContent!==v)e.textContent=v})};
  const A=(sel,at,k)=>{const v=tr(k);$$(sel).forEach(e=>{if(e.getAttribute(at)!==v)e.setAttribute(at,v)})};
  T('#hShrink span','shrink');
  A('#bSl,#cvSlB','title','slT');A('#cvMl,#cvLyB','title','lyT');A('#cvRzL,#cvRzR','title','rzT');A('#slVoI,#cvSlVoI','title','muteT');
  A('#slBrB,#cvSlBrB','aria-label','brT');A('#slVoB,#cvSlVoB','aria-label','volT');
}
function apply(c){
  const prev=cfg;cfg=c;applyI18n();
  // V0.5.1: tombol lirik di halaman Musik juga menutup/membuka panel lirik di kartu cover (satu saklar, sama seperti tombol lirik di kartu)
  if(prev&&!!prev.lyricsPanel!==!!c.lyricsPanel){if(cvOpen)setCvLy(c.lyricsPanel);else{cvLy=!!c.lyricsPanel;cvSave()}}
  body.dataset.t=c.theme;
  if(c.theme==='custom'&&/^#[0-9a-f]{6}$/i.test(c.customColor||'')){
    // V0.5.3: Solid = warna 1 + putih (seperti dulu), Two colors / Gradient = warna 1 + warna 2
    const m=['solid','duo','gradient'].includes(c.customMode)?c.customMode:'solid',c2=/^#[0-9a-f]{6}$/i.test(c.customColor2||'')?c.customColor2:'#ffffff';
    body.style.setProperty('--a1',c.customColor);body.style.setProperty('--a2',m==='solid'?'#ffffff':c2);body.dataset.gm=m;
  }else{body.style.removeProperty('--a1');body.style.removeProperty('--a2');delete body.dataset.gm}
  body.classList.toggle('glass',!!c.glass);Liquid.sync();body.classList.toggle('fl',c.style==='floating');
  applyFsHidden();
  const r=document.documentElement.style;
  r.setProperty('--tint',c.tint/100);r.setProperty('--tm',c.speed==='fast'?'.3s':'.5s');
  $('#stage').style.zoom=c.scale==='auto'?1:(+c.scale||100)/100;
  if(P.n>c.pomo.every)P.n=1;
  if(!P.run&&P.left===P.total)P.total=P.left=pDur(P.phase);
  if(!c.lyrics){lyr=[];lyrIdx=-1;$('#ly').innerHTML='';try{cvClrLy()}catch{}}
  else if((!prev||!prev.lyrics)&&media.key&&!lyr.length)loadLyrics(media);
  renderPages();renderTodo();renderWater();renderP();renderCal();updRing();renderStats();updMedia();applyTint();lastClk='';clock();layout();arm();renderShelf();
  if(c.notifications===false&&(ntfCur||ntfQ.length)){ntfQ=[];endNtf()}
}
Liquid.init($('#stage'),{cfg:()=>cfg,isOpen:()=>open});
// v5.1: window island melebar saat kartu cover terbuka (supaya bisa digeser ke mana saja) dan balik lagi saat ditutup: kanvas kaca & tangkapan layar ikut disesuaikan
let rszT=0;
// v5.2.3.fix: selama window nggak lebar (mis. lagi mengecil sesudah kartu ditutup, lalu kartu dibuka lagi), kartu disembunyikan (.nw) dan muncul lagi
// di posisi yang benar begitu window lebar lagi. Tanpa ini kartu sempat kelihatan terpotong / di tempat salah selama transisi ukuran window.
const cvGuard=()=>cvc.classList.toggle('nw',cvOpen&&!cvNarrowOk&&!cvWideOk());
addEventListener('resize',()=>{Liquid.resize();Liquid.poke(500);cvGuard();if(cvOpen)cvPlace();clearTimeout(rszT);rszT=setTimeout(()=>Liquid.grab(),50)});
// pengaman: kalau kursor keluar dari window, jangan sampai window (yang bisa selebar layar) tetap menangkap klik
document.documentElement.addEventListener('mouseleave',()=>{if(!focusing&&!cvDrag&&!shDrag){cvHov=false;api.ignore(true)}});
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
  progTimer=setTimeout(progressTick,!cfg?700:(open||cvOpen)?250:(playing()&&cfg.pillLyrics&&cfg.lyrics&&cfg.lyricsPanel&&lyr.length)?700:2000);
}
progressTick();
