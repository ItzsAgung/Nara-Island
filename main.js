const {app,BrowserWindow,Tray,Menu,ipcMain,screen,shell,clipboard,desktopCapturer,nativeImage}=require('electron');
const path=require('path'),fs=require('fs'),os=require('os'),{spawn,execFile}=require('child_process');
const updater=require('./updater.js');

// hemat RAM: batas heap JavaScript, matiin renderer cadangan Chromium (satu proses ekstra yang nganggur), dan spellcheck
app.commandLine.appendSwitch('js-flags','--max-old-space-size=128 --max-semi-space-size=2 --optimize-for-size --expose-gc');   // --expose-gc: buat gc() manual pas idle (island.js, main.js)
app.commandLine.appendSwitch('disable-features','SpareRendererForSitePerProcess,Translate,OptimizationHints,MediaRouter,AutofillServerCommunication,CalculateNativeWinOcclusion');   // v0.5.4: + pelacak oklusi native (overlay selalu di atas, thread-nya cuma buang CPU)
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('disable-component-update');
app.commandLine.appendSwitch('disable-breakpad');
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');
app.commandLine.appendSwitch('disk-cache-size','1');
app.commandLine.appendSwitch('media-cache-size','1');
const gotLock=app.requestSingleInstanceLock();
if(!gotLock)app.exit(0);

const defaults={
  lang:'auto',langMig:1,autostart:false,scale:'auto',
  mascot:true,idleSec:60,theme:'blue',customColor:'#bf5af2',customColor2:'#5ac8fa',customMode:'solid',homeCards:['focus','task','water'],sounds:true,
  ring:'auto',monitor:'primary',
  style:'classic',glass:false,liquid:true,tint:25,openOn:'click',speed:'normal',
  alwaysOnTop:true,hideFullscreen:false,
  autoShrink:false,coverTheme:true,stats:true,hud:{volume:true,brightness:true},
  lyrics:true,pillLyrics:true,lyricsPanel:true,miniLyric:true,lyricOffset:0,showArt:true,notifications:true,
  pages:{home:true,music:true,pomodoro:true,todo:true,water:true,calendar:true,widgets:true,shelf:true},shelf:[],shelfDrag:true,
  widgets:{left:'week',right:'prayer'},world:{a:'Asia/Tokyo',b:'Europe/London'},prayer:{city:'jakarta'},countdown:{name:'',date:''},
  pomo:{focus:25,short:5,long:15,every:4,auto:false},
  water:{goal:2000,glass:250,remind:0,remindLast:60,from:'08:00',to:'22:00'},
  weekStart:1,
  todos:[],waterLog:{d:'',ml:0},pomoLog:{d:'',sessions:0,min:0},pomoHist:{},
  bsOrig:null,apOff:[]      // V0.6.1: nilai asli ambang Battery saver, dan daftar radio yang dimatikan Mode pesawat (buat dinyalakan lagi)
};
const isObj=v=>v&&typeof v==='object'&&!Array.isArray(v);
const merge=(a,b)=>{const o={...a};for(const k in b)o[k]=isObj(b[k])&&isObj(a[k])?merge(a[k],b[k]):b[k];return o};

let cfg,cfgFile,logFile,win,setWin,tray,ps,sysPs,notifPs,fsPs,lastSys=null,quitting=false,fullscreen=false;
const load=()=>{try{const c=merge(defaults,JSON.parse(fs.readFileSync(cfgFile,'utf8')));
  // V0.6.2: bahasa island sekarang ikut bahasa sistem ('auto'). Config lama yang masih 'id' (nilai bawaan dulu) dipindah ke 'auto' sekali saja; pilihan 'en' dibiarkan.
  try{const raw=JSON.parse(fs.readFileSync(cfgFile,'utf8'));if(!raw.langMig){c.langMig=1;if(c.lang==='id')c.lang='auto'}}catch{}
  return c}catch{return merge(defaults,{})}};
// bahasa sistem Windows (bahasa tampilan pertama di daftar). electronLanguages cuma en-US di build, jadi app.getLocale() selalu 'en-US' di .exe: pakai daftar bahasa OS.
const sysLang=()=>{try{const l=(app.getPreferredSystemLanguages&&app.getPreferredSystemLanguages()[0])||(app.getSystemLocale&&app.getSystemLocale())||app.getLocale()||'';return /^(id|in)\b/i.test(String(l))?'id':'en'}catch{return 'en'}};
const langOf=v=>v==='id'||v==='en'?v:sysLang();            // 'auto' (atau nilai aneh) -> bahasa sistem
const lang=()=>langOf(cfg&&cfg.lang);
const forIsland=c=>({...c,lang:langOf(c.lang)});            // island selalu menerima 'id' / 'en'; jendela Settings menerima nilai asli (auto / id / en)
// v0.5.4: tulis ke disk ditunda 350 ms dan digabung (dulu writeFileSync sinkron di proses utama tiap perubahan, mis. tiap klik +gelas / geser warna). Dibilas saat keluar.
let saveT=0;
const saveNow=()=>{clearTimeout(saveT);saveT=0;try{fs.writeFileSync(cfgFile,JSON.stringify(cfg,null,1))}catch{}};
const save=()=>{clearTimeout(saveT);saveT=setTimeout(saveNow,350)};
const pre=()=>({preload:path.join(__dirname,'preload.js'),spellcheck:false});
const broadcast=()=>[win,setWin].forEach(w=>{if(w&&!w.isDestroyed()){w.webContents.send('cfg',w===win?forIsland(cfg):cfg);w.webContents.send('fs',fullscreen)}});
const send=(ch,d)=>win&&!win.isDestroyed()&&win.webContents.send(ch,d);
const log=m=>{try{if(logFile)fs.appendFileSync(logFile,new Date().toISOString()+' '+m+'\n')}catch{}};   // island.log di folder data app

/* ---------- window island ---------- */
// ukuran window pada skala 100%. Sengaja lebih besar dari island terbuka (720x240) supaya bayangan dan kartu cover melayang muat dan nggak terpotong tepi window
const BASE_W=840,BASE_H=440;   // BASE_H: tinggi normal window. BASE_W cuma dipakai buat ukuran awal; lebar window sebenarnya selalu selebar layar (lihat placeIsland)
const scaleOf=()=>cfg.scale==='auto'?1:(+cfg.scale||100)/100;
const targetDisplay=()=>screen.getAllDisplays().find(d=>String(d.id)===String(cfg.monitor))||screen.getPrimaryDisplay();
let wideOn=false;   // v5.1: kartu cover melayang terbuka -> window setinggi layar supaya kartu bisa digeser bebas (masih tembus klik di luar kartu/island)
// v5.2.3.fix (bug island geter kiri/kanan): dulu window berganti lebar 840px <-> selebar layar tiap kartu cover dibuka/ditutup. Windows menampilkan
// frame lama yang menempel di sudut kiri-atas window baru sampai layout baru selesai digambar, jadi island loncat ke kiri (kartu dibuka) atau ke kanan
// (kartu ditutup) selama beberapa frame sebelum kembali ke tengah. Sekarang LEBAR window nggak pernah berubah: selalu selebar layar (1px lebih kecil
// tiap sisi supaya nggak dianggap jendela fullscreen oleh app lain), tetap di tengah. Yang berubah cuma TINGGI (normal -> setinggi layar buat kartu).
// Window tumbuh/menyusut ke bawah dengan sudut kiri-atas tetap, island menempel di atas, jadi nggak ada yang bergeser. Area transparan tetap tembus klik.
function placeIsland(){
  if(!win||win.isDestroyed())return;
  const b=targetDisplay().bounds;
  const H=wideOn?b.height-2:Math.round(BASE_H*scaleOf());
  win.setBounds({x:b.x+1,y:b.y,width:b.width-2,height:H});
  pushBgWin();
}
// v5.2.3: posisi window di dalam layar (DIP) buat capture real-time: video layar penuh, shader memotong bagian di belakang island
function bgWinInfo(){
  if(!win||win.isDestroyed())return null;
  const wb=win.getBounds(),d=screen.getDisplayMatching(wb);
  return{wx:wb.x-d.bounds.x,wy:wb.y-d.bounds.y,dw:d.bounds.width,dh:d.bounds.height};
}
function pushBgWin(){const i=bgWinInfo();if(i)send('bgwin',i)}
// v5.2.3.fix: perubahan ukuran window (sekarang cuma tinggi) dicek ulang. Di Windows (terutama layar dengan skala 125%/150% dan pelebaran pertama kali) setBounds bisa
// telat atau hasilnya meleset; kalau ukuran window belum sama dengan target, diterapkan lagi (sampai 5x tiap 250 ms). Semuanya dicatat di island.log.
let wideT=0;
const wideTarget=()=>{const b=targetDisplay().bounds;return{x:b.x+1,y:b.y,width:b.width-2,height:b.height-2}};
function verifyWide(tries){
  clearTimeout(wideT);
  if(!wideOn||!win||win.isDestroyed())return;
  const t=wideTarget(),g=win.getBounds();
  const ok=Math.abs(g.width-t.width)<=2&&Math.abs(g.height-t.height)<=2&&Math.abs(g.x-t.x)<=2&&Math.abs(g.y-t.y)<=2;
  if(!ok){log('wide: ukuran window belum pas ('+JSON.stringify(g)+' target '+JSON.stringify(t)+'), setBounds ulang #'+(tries+1));placeIsland()}
  else if(tries>0)log('wide: ukuran window sudah pas setelah '+(tries*250)+' ms');
  if(!ok&&tries<5)wideT=setTimeout(()=>verifyWide(tries+1),250);
}
ipcMain.on('wide',(e,v)=>{const n=!!v;if(n===wideOn)return;wideOn=n;log('wide: '+(n?'setinggi layar':'tinggi normal')+' diminta');placeIsland();if(n)verifyWide(0)});
ipcMain.on('widen',()=>{if(!wideOn)return;log('wide: renderer minta terapkan ulang ukuran (belum setinggi layar), bounds sekarang '+JSON.stringify(win&&!win.isDestroyed()?win.getBounds():null));placeIsland();verifyWide(0)});
ipcMain.on('clog',(e,m)=>log(String(m).slice(0,300)));
function applyAlwaysOnTop(){
  if(!win||win.isDestroyed())return;
  const on=cfg?.alwaysOnTop!==false;
  win.setAlwaysOnTop(on,on?'screen-saver':'normal');
}
function applyFullscreenVisibility(){
  if(!win||win.isDestroyed())return;
  const hide=!!cfg?.hideFullscreen&&fullscreen;
  if(hide){if(win.isVisible())win.hide();}
  else if(!win.isVisible()){win.show();applyAlwaysOnTop();placeIsland();win.setIgnoreMouseEvents(true,{forward:true});}
  // Keep the renderer's fade/ignore state synchronized with the native window.
  if(win.webContents&&!win.webContents.isDestroyed())win.webContents.send('fs',fullscreen);
}
function setFullscreen(v){
  v=!!v;
  if(v===fullscreen)return;
  fullscreen=v;
  applyFullscreenVisibility();
}
function hwndString(w){
  try{const b=w.getNativeWindowHandle();return b.length>=8?b.readBigInt64LE(0).toString():b.readInt32LE(0).toString()}catch{return ''}
}
// v0.5.4: watcher cuma di-restart kalau mode baca tombol mouse berubah (Shelf drag nyala/mati). Dulu juga di-restart tiap Settings dibuka dan ditutup
// (satu PowerShell baru + kompilasi C# tiap kali = lonjakan CPU), dan proses lama yang sengaja dimatikan malah menjadwalkan restart sendiri (dobel).
// Jendela island/Settings sekarang dikenali lewat PID proses (bukan daftar HWND), jadi nggak perlu restart buat itu.
let fsFails=0,fsBtnMode=null;
function startFullscreenWatcher(){
  if(fsPs){const o=fsPs;fsPs=null;try{o.kill()}catch{}}
  if(!win||win.isDestroyed())return;
  fsBtnMode=shelfDragOn();
  const handles=[hwndString(win),setWin&&!setWin.isDestroyed()?hwndString(setWin):''].filter(Boolean).join(',');
  const env={...process.env,ISLAND_PARENT:String(process.pid),ISLAND_HWNDS:handles,ISLAND_BTN:fsBtnMode?'1':'0'};
  const p=spawn(PSEXE,['-NoLogo','-NoProfile','-ExecutionPolicy','Bypass','-File',psFile('fullscreen.ps1')],{windowsHide:true,stdio:['ignore','pipe','pipe'],env});
  fsPs=p;let buf='';p.stdout.setEncoding('utf8');p.stdout.on('data',d=>{fsFails=0;buf+=d;let i;while((i=buf.indexOf('\n'))>=0){const l=buf.slice(0,i).trim();buf=buf.slice(i+1);if(!l)continue;try{const o=JSON.parse(l);if('btn' in o)onBtn(!!o.btn);else setFullscreen(!!o.fs)}catch{}}});
  p.stderr.setEncoding('utf8');p.stderr.on('data',d=>{const t=d.trim();if(t)log('fullscreen: '+t)});
  p.on('exit',()=>{
    if(fsPs!==p)return;                                   // dimatikan sengaja (restart) = jangan jadwalkan restart lagi
    fsPs=null;if(quitting)return;
    fsFails++;setTimeout(startFullscreenWatcher,Math.min(30000,2000*fsFails));   // mati sendiri: coba lagi dengan jeda makin lama (dulu tiap 2 dtk selamanya)
  });
}
/* ---------- liquid glass: ambil gambar layar di belakang island (buat dibiaskan shader) ---------- */
// Window island disembunyikan dari capture (setContentProtection), jadi yang kebaca cuma wallpaper / aplikasi di belakangnya.
const liquidOn=()=>!!(cfg&&cfg.glass&&cfg.liquid);
function applyLiquid(){try{if(win&&!win.isDestroyed())win.setContentProtection(liquidOn())}catch(e){log('liquid: '+e.message)}}
let capBusy=false;
async function grabBehind(){
  if(!liquidOn()||!win||win.isDestroyed()||capBusy||!win.isVisible())return null;   // disembunyikan (fullscreen) = nggak perlu capture
  capBusy=true;
  try{
    const b=win.getBounds(),d=screen.getDisplayMatching(b),sf=d.scaleFactor||1;
    // kaca di-blur shader, jadi tangkapan layar penuh cukup kecil (hemat RAM: ~2.5 MB, dulu ~9 MB per capture)
    const maxW=1280,maxH=720,ratio=Math.min(1,maxW/(d.size.width*sf),maxH/(d.size.height*sf));
    const sz={width:Math.max(640,Math.round(d.size.width*sf*ratio)),height:Math.max(360,Math.round(d.size.height*sf*ratio))};
    const srcs=await desktopCapturer.getSources({types:['screen'],thumbnailSize:sz,fetchWindowIcons:false});
    const s=srcs.find(x=>String(x.display_id)===String(d.id))||srcs[0];
    if(!s||s.thumbnail.isEmpty())return null;
    const ts=s.thumbnail.getSize(),k=ts.width/(d.size.width||ts.width);
    const x=Math.max(0,Math.round((b.x-d.bounds.x)*k)),y=Math.max(0,Math.round((b.y-d.bounds.y)*k));
    const w=Math.min(ts.width-x,Math.round(b.width*k)),h=Math.min(ts.height-y,Math.round(b.height*k));
    if(w<8||h<8)return null;
    let img=s.thumbnail.crop({x,y,width:w,height:h});
    const tw=Math.min(w,Math.round(b.width*.8));              // cukup tajam buat kaca yang di-blur, tetap ringan
    if(tw<w)img=img.resize({width:tw,quality:'good'});
    return img.toJPEG(66);                                    // Buffer biner: nggak ada string base64 (+33%) di IPC
  }catch(e){log('liquid grab: '+e.message);return null}
  finally{capBusy=false}
}
ipcMain.handle('bg:grab',()=>grabBehind());
// v5.2.3: Real refraction real-time. Renderer minta id sumber layar (tanpa thumbnail), lalu membuka aliran video layar lewat getUserMedia.
// Window island dikecualikan dari capture oleh setContentProtection, jadi yang tertangkap cuma yang ada di belakangnya.
ipcMain.handle('bg:src',async()=>{
  if(!liquidOn()||!win||win.isDestroyed())return null;
  try{
    const wb=win.getBounds(),d=screen.getDisplayMatching(wb);
    const srcs=await desktopCapturer.getSources({types:['screen'],thumbnailSize:{width:0,height:0},fetchWindowIcons:false});
    const s=srcs.find(x=>String(x.display_id)===String(d.id))||srcs[0];
    if(!s)return null;
    return{id:s.id,...bgWinInfo()};
  }catch(e){log('liquid src: '+e.message);return null}
});
ipcMain.handle('bg:win',()=>bgWinInfo());

function createIsland(){
  win=new BrowserWindow({width:targetDisplay().bounds.width-2,height:BASE_H,transparent:true,frame:false,resizable:false,skipTaskbar:true,
    focusable:false,hasShadow:false,alwaysOnTop:true,webPreferences:pre()});
  applyAlwaysOnTop();applyLiquid();
  win.setIgnoreMouseEvents(true,{forward:true});   // klik tembus, kecuali pas kursor di atas pill
  placeIsland();
  win.loadFile('island.html');
  win.webContents.on('did-start-loading',()=>{if(wideOn){wideOn=false;placeIsland()}});   // halaman dimuat ulang = kartu tertutup, window kembali normal
  win.webContents.on('did-fail-load',(e,code,desc,url,main)=>{if(code===-3||main===false)return;log('island load gagal: '+desc);setTimeout(()=>{if(win&&!win.isDestroyed())win.loadFile('island.html')},2000)});
  win.webContents.on('render-process-gone',(e,d)=>{log('island renderer mati: '+d.reason);setTimeout(()=>{if(win&&!win.isDestroyed())win.loadFile('island.html')},1000)});
}

/* ---------- window pengaturan ---------- */
function openSettings(){
  if(setWin){setWin.show();return setWin.focus()}
  setWin=new BrowserWindow({width:940,height:660,frame:false,resizable:false,show:false,backgroundColor:'#1c1c1e',
    title:'Island Settings',icon:path.join(__dirname,'icon.png'),webPreferences:pre()});
  setWin.once('ready-to-show',()=>setWin.show());
  setWin.loadFile('settings.html');
  setWin.on('closed',()=>{setWin=null;try{require('electron').session.defaultSession.clearCache()}catch{}});
}

/* ---------- PowerShell: media (SMTC) dan sistem (volume, kecerahan, baterai) ---------- */
// PowerShell Windows dipanggil lewat path lengkap (nggak tergantung PATH). ISLAND_PSEXE cuma buat testing.
const PSEXE=process.env.ISLAND_PSEXE||(()=>{try{
  const p=path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
  return fs.existsSync(p)?p:'powershell'}catch{return 'powershell'}})();
const cmdFile=path.join(os.tmpdir(),'island-media-cmd-'+process.pid+'.txt');   // perintah play/next/prev/seek ke media.ps1
const sysCmdFile=path.join(os.tmpdir(),'island-sys-cmd-'+process.pid+'.txt');   // V0.5.5: perintah volume/kecerahan/mute ke sys.ps1 (slider di island)
const diag={media:{starts:0,exits:0,exit:null,msgs:0,lastMsg:0,startedAt:0,err:'',last:null},
            sys:{starts:0,exits:0,exit:null,msgs:0,lastMsg:0,startedAt:0,err:''},
            notif:{starts:0,exits:0,exit:null,msgs:0,lastMsg:0,startedAt:0,err:'',status:'',mode:'',msg:'',shown:0}};
const psMode={media:'file',sys:'file',notif:'file'};   // 'file' = powershell -File; 'enc' = -EncodedCommand (kalau execution policy ngeblok file)
const POLICY=/disabled on this system|UnauthorizedAccess|PSSecurityException|AuthorizationManager|does not exist|Cannot find path/i;
// PowerShell nggak bisa baca file di dalam app.asar (versi .exe hasil packaging). Jadi script disalin dulu ke
// folder data app (%APPDATA%/Nara-Island/ps) dan dijalankan dari situ. Pakai BOM UTF-8 biar aman di PowerShell 5.1.
function psFile(file){
  const src=path.join(__dirname,file);
  if(!/\.asar[\\/]/i.test(src))return src;                 // jalan dari folder biasa (npm start): langsung pakai
  try{
    const dir=path.join(app.getPath('userData'),'ps');fs.mkdirSync(dir,{recursive:true});
    const dst=path.join(dir,file),txt='\ufeff'+fs.readFileSync(src,'utf8').replace(/^\ufeff/,'');
    let cur='';try{cur=fs.readFileSync(dst,'utf8')}catch{}
    if(cur!==txt)fs.writeFileSync(dst,txt,'utf8');
    return dst;
  }catch(e){log('psFile '+file+': '+e.message);return src}
}
function runPS(file,key,onLine){
  const st=diag[key];st.starts++;st.startedAt=Date.now();
  const env={...process.env,ISLAND_PARENT:String(process.pid),ISLAND_CMD:cmdFile,ISLAND_SYSCMD:sysCmdFile};
  let args;
  if(psMode[key]==='enc'){
    const txt=fs.readFileSync(path.join(__dirname,file),'utf8');
    args=['-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(txt,'utf16le').toString('base64')];
  }else args=['-NoLogo','-NoProfile','-ExecutionPolicy','Bypass','-File',psFile(file)];
  log(key+': start ('+psMode[key]+')');
  const p=spawn(PSEXE,args,{windowsHide:true,stdio:['ignore','pipe','pipe'],env});
  let buf='';
  p.stdout.setEncoding('utf8');
  p.stdout.on('data',d=>{buf+=d;let i;
    while((i=buf.indexOf('\n'))>=0){const l=buf.slice(0,i).trim();buf=buf.slice(i+1);
      if(!l)continue;
      try{const o=JSON.parse(l);st.msgs++;st.lastMsg=Date.now();onLine(o)}catch{log(key+': baris bukan JSON: '+l.slice(0,120))}}});
  p.stderr.setEncoding('utf8');
  p.stderr.on('data',d=>{
    const t=d.trim();if(!t)return;
    st.err=(st.err+'\n'+t).slice(-700);log(key+': '+t);      // error PowerShell dicatat, nggak dibuang
    if(psMode[key]==='file'&&POLICY.test(t)){psMode[key]='enc';log(key+': execution policy ngeblok file, pindah ke -EncodedCommand')}
  });
  p.on('error',e=>{st.err=('spawn error: '+e.message);log(key+' spawn error: '+e.message)});
  return p;
}
function restartDelay(key,base){return Math.min(30000,base*Math.max(1,diag[key].exits))}
function startMedia(){
  ps=runPS('media.ps1','media',m=>{
    diag.media.last={status:m.status,title:m.title,artist:m.artist,app:m.app,tries:m.at,artWhy:m.aw,art:m.art?Math.round(m.art.length*3/4):(diag.media.last&&diag.media.last.title===m.title?diag.media.last.art:0)};
    send('media',m);
  });
  ps.on('exit',c=>{diag.media.exits++;diag.media.exit=c;log('media.ps1 exit '+c);ps=null;if(!quitting)setTimeout(startMedia,restartDelay('media',3000))});
}
function startSys(){
  sysPs=runPS('sys.ps1','sys',s=>{lastSys=s;send('sys',s);if(s.bat&&s.bat.chg&&Number.isInteger(cfg.bsOrig)&&Date.now()-bsFail>60000)setSaver(false).catch(()=>{})});
  sysPs.on('exit',c=>{diag.sys.exits++;diag.sys.exit=c;log('sys.ps1 exit '+c);sysPs=null;if(!quitting)setTimeout(startSys,restartDelay('sys',5000))});
}
let notifAsked=false;
function startNotifications(){
  if(notifPs||(cfg&&cfg.notifications===false))return;
  notifPs=runPS('notif.ps1','notif',n=>{
    if(!n)return;
    if(n.type==='notification'){diag.notif.shown++;send('notif',n)}
    else if(n.type==='status'){
      diag.notif.status=n.status||'';diag.notif.mode=n.mode||'';diag.notif.msg=n.message||'';
      log('notif: '+n.status+(n.mode?' ('+n.mode+')':'')+(n.message?' - '+n.message:''));
      // Windows belum ngasih akses: kasih tahu lewat island sekali, dan buka halaman izin
      if(n.status==='denied'&&!notifAsked){notifAsked=true;
        send('notif',{type:'notification',id:'perm',app:'Nara-Island',title:lang()==='en'?'Notification access is off':'Akses notifikasi belum aktif',
          text:lang()==='en'?'Open Settings > About > Notifications for the fix':'Buka Settings > About > Notifications untuk cara memperbaiki'})}
    }
  });
  const me=notifPs;
  me.on('exit',c=>{diag.notif.exits++;diag.notif.exit=c;log('notif.ps1 exit '+c);if(notifPs===me)notifPs=null;if(!quitting&&cfg&&cfg.notifications!==false)setTimeout(startNotifications,restartDelay('notif',10000))});
}
function stopNotifications(){const p=notifPs;notifPs=null;if(p){try{p.kill()}catch{}}}
ipcMain.on('notif:perm',()=>{try{shell.openExternal('ms-settings:privacy-notifications')}catch{}});
ipcMain.on('notif:test',()=>send('notif',{type:'notification',id:'test'+Date.now(),app:'Nara-Island',
  title:lang()==='en'?'Notification test':'Tes notifikasi',text:lang()==='en'?'If you can see this, the island notification view works.':'Kalau ini muncul, tampilan notifikasi di island sudah jalan.'}));
// kalau pembaca media diam lama, kasih tahu island supaya nampilin petunjuk (bukan cuma "tidak ada media")
setInterval(()=>{
  const st=diag.media;if(quitting||!st.startedAt)return;
  if(Date.now()-Math.max(st.lastMsg,st.startedAt)>8000)send('media',{status:'none',title:'',artist:'',album:'',app:'',pos:0,dur:0,key:'',err:'nodata'});
},4000);
ipcMain.handle('sys:get',()=>lastSys);
// v5.2 hemat RAM: sampah memori proses utama dibuang tiap 90 detik (cuma kalau gc() tersedia)
setInterval(()=>{try{if(!quitting&&global.gc)global.gc()}catch{}},90000).unref();
ipcMain.handle('diag:get',()=>{
  let tail='';try{tail=fs.readFileSync(logFile,'utf8').slice(-2500)}catch{}
  return{version:app.getVersion(),electron:process.versions.electron,os:os.type()+' '+os.release(),ps:PSEXE,psMode,
    media:diag.media,sys:{...diag.sys,last:lastSys},notif:diag.notif,log:tail,logFile,now:Date.now()};
});
ipcMain.on('diag:open',()=>{try{shell.showItemInFolder(logFile)}catch{}});
ipcMain.on('clipboard',(e,t)=>{try{clipboard.writeText(String(t).slice(0,20000))}catch{}});
// V0.5.5: slider volume/kecerahan di island. Cuma tiga perintah yang diterima: vol:<0..1>, br:<0..100>, mute:<0|1>
ipcMain.on('sys:set',(e,c)=>{
  if(typeof c==='string'&&/^(vol:(0|1|0?\.\d+|1\.0+)|br:\d{1,3}|mute:[01])$/.test(c)){try{fs.appendFileSync(sysCmdFile,c+'\n')}catch(err){log('sys cmd write: '+err.message)}}
});
/* ---------- V0.6.1: tombol tutup app, Battery saver, Mode pesawat ---------- */
ipcMain.on('app:quit',()=>app.quit());
const SYS32=path.join(process.env.SystemRoot||'C:\\Windows','System32');
const pcfg=a=>new Promise(r=>execFile(path.join(SYS32,'powercfg.exe'),a,{windowsHide:true,timeout:8000},(e,o)=>r(e?null:String(o))));
const BS=['SCHEME_CURRENT','SUB_ENERGYSAVER','ESBATTTHRESHOLD'];
let bsBusy=false,bsFail=0;
// Battery saver: Windows nggak punya API resmi buat menyalakannya. Yang dipakai: ambang "nyala otomatis" di rencana daya aktif (mode baterai) dinaikkan ke 100%
// (= langsung aktif selama pakai baterai), dan dikembalikan ke nilai asli (cfg.bsOrig) saat dimatikan atau saat charger dicolok. Status aslinya dibaca sys.ps1.
async function setSaver(on){
  if(bsBusy)return false;bsBusy=true;
  try{
    let v;
    if(on){
      if(!Number.isInteger(cfg.bsOrig)){
        const o=await pcfg(['/query',...BS]),m=o&&o.match(/0x[0-9a-f]{8}/gi);
        cfg.bsOrig=m?parseInt(m[m.length-1],16):20;save();            // angka hex terakhir di hasil query = nilai DC (baterai)
      }
      v=100;
    }else v=Number.isInteger(cfg.bsOrig)&&cfg.bsOrig<100?cfg.bsOrig:20;
    if(await pcfg(['/setdcvalueindex',...BS,String(v)])===null||await pcfg(['/setactive','SCHEME_CURRENT'])===null){bsFail=Date.now();log('battery saver: powercfg gagal');return false}
    if(!on){cfg.bsOrig=null;save()}
    log('battery saver: '+(on?'nyala (ambang 100, asli '+cfg.bsOrig+')':'mati (ambang kembali ke '+v+')'));
    return true;
  }finally{bsBusy=false}
}
// Mode pesawat: radio.ps1 (Windows.Devices.Radios) mematikan/menyalakan semua radio. Satu proses PowerShell per perintah.
function runRadio(args){return new Promise(res=>{
  const p=spawn(PSEXE,['-NoLogo','-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',psFile('radio.ps1'),...args],{windowsHide:true,stdio:['ignore','pipe','pipe']});
  let out='',err='';const t=setTimeout(()=>{try{p.kill()}catch{}},30000);
  p.stdout.setEncoding('utf8');p.stdout.on('data',d=>out+=d);
  p.stderr.setEncoding('utf8');p.stderr.on('data',d=>err+=d);
  p.on('error',e=>{clearTimeout(t);log('radio spawn error: '+e.message);res(null)});
  p.on('close',()=>{clearTimeout(t);if(err.trim())log('radio: '+err.trim().slice(0,300));
    try{res(JSON.parse(out.trim().split(/\r?\n/).pop()))}catch{res(null)}});
})}
let apBusy=false;
async function setAirplane(on){
  if(apBusy)return null;apBusy=true;
  try{
    let r;
    if(on){r=await runRadio(['on']);if(r&&Array.isArray(r.off)&&r.off.length){cfg.apOff=r.off;save()}}       // daftar kosong (sudah mati semua) nggak menimpa daftar lama
    else{const n=(Array.isArray(cfg.apOff)?cfg.apOff:[]).filter(x=>typeof x==='string'&&x&&!x.includes('|'));
      r=await runRadio(n.length?['off',n.join('|')]:['off']);if(r&&r.ap===0){cfg.apOff=[];save()}}
    return r;
  }finally{apBusy=false}
}
ipcMain.handle('ap:get',async()=>(await runRadio(['get']))||{ap:-1,n:0});
ipcMain.handle('quick:set',async(e,k,on)=>{
  on=!!on;
  try{
    if(k==='bs')return{ok:await setSaver(on)};
    if(k==='ap'){const r=await setAirplane(on);return r?{ok:r.ap===(on?1:0),ap:r.ap,n:r.n}:{ok:false}}
  }catch(err){log('quick '+k+': '+err.message)}
  return{ok:false};
});
ipcMain.on('media:ctl',(e,c)=>{
  if(typeof c==='string'&&/^(toggle|next|prev|seek:\d+(\.\d+)?)$/.test(c)){try{fs.appendFileSync(cmdFile,c+'\n')}catch(err){log('cmd write: '+err.message)}}
});

/* ---------- lirik (LRCLIB, sinkron per baris) ---------- */
// cache dibatasi (yang paling lama dibuang) supaya RAM nggak naik terus makin banyak lagu yang diputar
const capSet=(m,k,v,max)=>{m.delete(k);m.set(k,v);if(m.size>max)m.delete(m.keys().next().value)};
const lyCache=new Map();
const clean=(s='')=>s
  .replace(/\s*[\(\[【][^\)\]】]*?(official|video|audio|lyrics?|visuali[sz]er|remaster|\bhd\b|4k|\bm\/?v\b)[^\)\]】]*?[\)\]】]/gi,'')
  .replace(/\s*[-–|]\s*(official.*|topic|vevo)$/i,'')
  .replace(/\s*[\(\[]?\b(?:ft|feat|featuring)\b\.?\s.*$/i,'')
  .replace(/\s{2,}/g,' ').trim();
function parseLrc(lrc){
  const out=[];
  for(const raw of lrc.split(/\r?\n/)){
    const ts=[...raw.matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)];
    if(!ts.length)continue;
    const text=raw.replace(/\[[^\]]*\]/g,'').replace(/<\d+:\d+(?:[.:]\d+)?>/g,'').replace(/\s{2,}/g,' ').trim();
    for(const m of ts)out.push({t:+m[1]*60+parseFloat(m[2].replace(':','.')),text});
  }
  const off=lrc.match(/^\s*\[offset:\s*([+-]?\d+)\s*\]/mi);       // [offset:+500] = lirik digeser (ms)
  if(off){const o=+off[1]/1000;for(const l of out)l.t=Math.max(0,l.t-o)}
  return out.sort((a,b)=>a.t-b.t);
}
async function jget(u){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);
  try{const r=await fetch(u,{signal:c.signal,headers:{'User-Agent':'DynamicIsland/0.3 (electron)'}});return r.ok?await r.json():null}
  catch{return null}finally{clearTimeout(t)}
}
async function findLyrics({title='',artist='',dur=0}){
  const ck=title+'|'+artist;if(lyCache.has(ck))return lyCache.get(ck);
  let a=clean(artist).replace(/\s*-\s*topic$/i,''),t=clean(title);
  if(a&&t.toLowerCase().startsWith(a.toLowerCase()+' - '))t=t.slice(a.length+3).trim();
  const base='https://lrclib.net/api/search?';
  let list=await jget(base+new URLSearchParams({track_name:t,artist_name:a}));
  if(!Array.isArray(list)||!list.length)list=await jget(base+new URLSearchParams({q:(a+' '+t).trim()}));
  if(!Array.isArray(list)||!list.length)list=await jget(base+new URLSearchParams({q:t}));
  let res=null;
  if(Array.isArray(list)){
    // lirik harus punya durasi yang sama dengan lagunya (versi lain: radio edit, sped up, intro beda = lirik geser).
    // Toleransi 3 detik, dan baris terakhir lirik nggak boleh lewat dari durasi lagu.
    const d=x=>Math.abs((x.duration||0)-dur),TOL=3;
    const cands=list.filter(x=>x.syncedLyrics).sort((x,y)=>d(x)-d(y));
    for(const x of cands){
      if(dur&&d(x)>TOL)break;
      const l=parseLrc(x.syncedLyrics);
      if(!l.length)continue;
      if(dur&&l[l.length-1].t>dur+4)continue;
      res=l;log('lyrics: "'+t+'" - '+a+' -> id '+x.id+', durasi lirik '+x.duration+' dtk vs lagu '+dur+' dtk, '+l.length+' baris, baris pertama '+l[0].t.toFixed(1)+' dtk, terakhir '+l[l.length-1].t.toFixed(1)+' dtk');break;
    }
    if(!res)log('lyrics: "'+t+'" - '+a+' -> tidak ada versi yang cocok (durasi lagu '+dur+' dtk, kandidat: '+cands.slice(0,4).map(x=>x.duration).join(',')+')');
  }
  if(res&&!res.length)res=null;
  if(res||Array.isArray(list))capSet(lyCache,ck,res,30);   // gagal jaringan nggak di-cache
  return res;
}
ipcMain.handle('lyrics',(e,q)=>findLyrics(q||{}).catch(()=>null));

/* ---------- cover cadangan (kalau Windows/aplikasinya nggak ngasih thumbnail) ---------- */
// Dicari lewat iTunes Search lalu Deezer (tanpa API key), diunduh di sini dan dikirim sebagai base64 supaya
// canvas di island nggak "tainted" waktu ngambil warna cover.
const coverCache=new Map();
const norm=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/\p{M}+/gu,'').replace(/[^\p{L}\p{N}]+/gu,'');   // V0.5.2: huruf non-Latin (Korea, Jepang, Arab, ...) ikut dikenali
async function bget(u,buf){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);
  try{const r=await fetch(u,{signal:c.signal,headers:{'User-Agent':'DynamicIsland/0.3 (electron)'}});
    if(!r.ok)return null;return buf?Buffer.from(await r.arrayBuffer()):await r.json()}
  catch{return null}finally{clearTimeout(t)}
}
// hasil dianggap cocok kalau judul DAN artisnya ada di teks yang diputar (biar nggak salah cover)
// V0.5.5: judul 1 huruf (mis. "M." - Anil Emre Daldal) dulu selalu ditolak (a.length>=2), jadi cover-nya nggak pernah ketemu.
// Sekarang judul pendek boleh cocok asal PERSIS sama dengan judul yang diputar (wantT) dan artisnya cocok.
const sameSong=(hay,trk,art,wantT)=>{const a=norm(trk),b=norm(art);if(b.length<2||!hay.includes(b))return false;if(a.length>=2)return hay.includes(a);return a.length===1&&a===wantT};
async function findCover({title='',artist='',app:srcApp=''}){
  const ck=title+'|'+artist;if(coverCache.has(ck))return coverCache.get(ck);
  const a=clean(artist).replace(/\s*-\s*topic$/i,'').replace(/\s*vevo$/i,'').trim();
  let t=clean(title);
  if(a&&t.toLowerCase().startsWith(a.toLowerCase()+' - '))t=t.slice(a.length+3).trim();
  const hay=norm(title+' '+artist),wantT=norm(t);
  const terms=[...new Set([(a+' '+t).trim(),clean(title),t].filter(Boolean))].slice(0,2);
  let answered=false,url=null;
  for(const q of terms){
    const j=await bget('https://itunes.apple.com/search?'+new URLSearchParams({term:q,media:'music',entity:'song',limit:'10'}));
    if(j){answered=true;const hit=(j.results||[]).find(x=>x.artworkUrl100&&sameSong(hay,x.trackName,x.artistName,wantT));
      if(hit){url=hit.artworkUrl100.replace(/\/\d+x\d+(bb)?\./,'/600x600bb.');break}}
  }
  if(!url)for(const q of terms.slice(0,1)){                       // V0.5.2: toko iTunes Indonesia (banyak lagu lokal nggak ada di toko US)
    const j=await bget('https://itunes.apple.com/search?'+new URLSearchParams({term:q,media:'music',entity:'song',limit:'10',country:'ID'}));
    if(j){answered=true;const hit=(j.results||[]).find(x=>x.artworkUrl100&&sameSong(hay,x.trackName,x.artistName,wantT));
      if(hit){url=hit.artworkUrl100.replace(/\/\d+x\d+(bb)?\./,'/600x600bb.');break}}
  }
  if(!url)for(const q of terms){
    const j=await bget('https://api.deezer.com/search?'+new URLSearchParams({q,limit:'10'}));
    if(j){answered=true;const hit=(j.data||[]).find(x=>x.album&&(x.album.cover_big||x.album.cover_medium)&&sameSong(hay,x.title_short||x.title,x.artist&&x.artist.name,wantT));
      if(hit){url=hit.album.cover_big||hit.album.cover_medium;break}}
  }
  let res=null;
  if(url){const b=await bget(url,true);if(b&&b.length>800&&b.length<2500000)res=b.toString('base64')}
  if(!res){                                                        // V0.5.2: cadangan terakhir = thumbnail video YouTube yang judulnya sama
    try{const yt=await ytCover(title,artist,srcApp);if(yt){res=yt;answered=true}}catch(e){log('cover yt: '+e.message)}
  }
  if(res)capSet(coverCache,ck,res,6);                          // V0.5.2: gagal nggak di-cache, supaya percobaan ulang dari island benar-benar mencari lagi          // gagal jaringan nggak di-cache
  log('cover web: '+(res?'ketemu ('+Math.round(res.length*3/4)+' byte)':'nggak ketemu')+' untuk '+ck.slice(0,80));
  return res;
}
// V0.5.2: cover dari YouTube. Cari video yang judulnya sama, pakai thumbnail-nya. Video "Topic" = cover album persegi di tengah gambar
// (renderer memotong kotak tengah), video biasa = frame video. Aplikasi bukan browser harus cocok juga nama channel-nya biar nggak salah cover.
const isBrowser=a=>/chrome|msedge|edge|firefox|opera|brave|vivaldi|arc|zen|thorium|yandex/i.test(String(a||''));
async function ytCover(title,artist,srcApp){
  const a=clean(artist).replace(/\s*-\s*topic$/i,'').trim(),t=clean(title),want=norm(title),wantT=norm(t);
  if(wantT.length<1&&want.length<1)return null;
  const short=wantT.length<2;                                         // V0.5.5: judul 1 huruf: wajib persis sama DAN channel-nya artis yang sama
  if(short&&norm(a).length<2)return null;
  const q=(a&&!norm(t).includes(norm(a))?a+' ':'')+t;
  const c=new AbortController(),tm=setTimeout(()=>c.abort(),9000);
  let html='';
  try{
    const r=await fetch('https://www.youtube.com/results?'+new URLSearchParams({search_query:q,hl:'en',gl:'US'}),{signal:c.signal,headers:{
      'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
      'Accept-Language':'en-US,en;q=0.8','Cookie':'CONSENT=YES+1; SOCS=CAI'}});
    if(!r.ok)return null;html=await r.text();
  }catch{return null}finally{clearTimeout(tm)}
  const un=s=>{try{return JSON.parse('"'+s+'"')}catch{return s}};
  const wantA=norm(a),cands=[];
  const re=/"videoRenderer":\{"videoId":"([\w-]{11})"/g;let m,n=0;
  while((m=re.exec(html))&&n<12){
    n++;
    const seg=html.slice(m.index,m.index+3500);
    const tt=/"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/.exec(seg);if(!tt)continue;
    const got=norm(un(tt[1]));
    const titleOk=short?(got===want||got===wantT):got.length>=2&&(got===want||got===wantT||(wantT.length>=4&&(got.includes(wantT)||wantT.includes(got))));
    if(!titleOk)continue;
    const ow=/"ownerText":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/.exec(seg);
    const ownerOk=!!(ow&&wantA.length>=2&&norm(un(ow[1])).includes(wantA));
    cands.push({id:m[1],ownerOk});
  }
  let hit=cands.find(x=>x.ownerOk)||(!short&&isBrowser(srcApp)?cands[0]:null);
  if(!hit){log('cover yt: nggak ada video yang cocok untuk '+(title+'|'+artist).slice(0,80));return null}
  const topic=/-\s*topic$/i.test(String(artist||'').trim());
  const sizes=topic?['maxresdefault','hqdefault']:['maxresdefault','mqdefault','hqdefault'];
  for(const s of sizes){
    const b=await bget('https://i.ytimg.com/vi/'+hit.id+'/'+s+'.jpg',true);
    if(b&&b.length>3000&&b.length<2500000){log('cover yt: '+s+' ('+b.length+' byte) untuk '+(title+'|'+artist).slice(0,60));return b.toString('base64')}
  }
  return null;
}
ipcMain.handle('cover',(e,q)=>findCover(q||{}).catch(()=>null));


/* ---------- autostart (Start with Windows) ---------- */
// v4.10: dulu cuma didaftarkan sekali saat toggle diubah. Kalau .exe dipindah/di-update, atau entri Run dimatiin dari Task Manager,
// Windows nggak menjalankan island lagi. Sekarang didaftarkan ulang tiap app jalan, diverifikasi, dan ada cadangan lewat reg.exe.
const AUTOSTART_ARG='--autostart';
const RUN_KEY='HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run',APPROVED_KEY=RUN_KEY.replace('\\Run','\\Explorer\\StartupApproved\\Run'),RUN_NAME='NaraIsland';
function loginTarget(){
  if(process.env.PORTABLE_EXECUTABLE_FILE)return{path:process.env.PORTABLE_EXECUTABLE_FILE,args:[AUTOSTART_ARG]};
  if(app.isPackaged)return{path:process.execPath,args:[AUTOSTART_ARG]};
  return{path:process.execPath,args:[app.getAppPath(),AUTOSTART_ARG]};
}
function regRun(on){
  const t=loginTarget(),cmd='"'+t.path+'" '+t.args.map(a=>/\s/.test(a)?'"'+a+'"':a).join(' ');
  const run=(a)=>{try{return require('child_process').spawnSync('reg.exe',a,{windowsHide:true,encoding:'utf8'})}catch(e){return{status:-1,stderr:String(e.message)}}};
  if(on){
    const r=run(['add',RUN_KEY,'/v',RUN_NAME,'/t','REG_SZ','/d',cmd,'/f']);
    // 02 00 00 00 ... = enabled di StartupApproved (kalau pernah dimatiin lewat Task Manager > Startup, nilainya 03 ...)
    run(['add',APPROVED_KEY,'/v',RUN_NAME,'/t','REG_BINARY','/d','020000000000000000000000','/f']);
    log('autostart: reg add '+(r.status===0?'ok':'gagal ('+(r.stderr||r.status)+')')+' -> '+cmd);
  }else{
    run(['delete',RUN_KEY,'/v',RUN_NAME,'/f']);run(['delete',APPROVED_KEY,'/v',RUN_NAME,'/f']);
  }
}
function applyAutostart(fromUser){
  if(process.platform!=='win32'||!cfg)return;
  const on=!!cfg.autostart,t=loginTarget();
  try{
    // lagi mati dan user nggak baru mengubahnya: nggak ada yang perlu dibersihkan (hemat start-up, nggak spawn reg.exe)
    if(!on&&!fromUser&&!app.getLoginItemSettings(t).openAtLogin)return;
    app.setLoginItemSettings({openAtLogin:on,...t});
    // entri bawaan Electron kadang namanya beda antar versi build; entri kita sendiri (RUN_NAME) jadi jaring pengaman.
    // Dua entri aman: instance kedua langsung keluar lewat single-instance lock.
    regRun(on);
    const st=app.getLoginItemSettings(t);
    log('autostart: '+(on?'ON':'OFF')+', Electron openAtLogin='+st.openAtLogin+', exe='+t.path);
  }catch(e){log('autostart error: '+e.message)}
}


/* ---------- V0.5.2: Shelf ---------- */
const SH_MAX=40,shIconCache=new Map();
const shHas=p=>typeof p==='string'&&Array.isArray(cfg.shelf)&&cfg.shelf.some(x=>x.path===p);
ipcMain.on('shelf:add',(e,paths)=>{
  if(!Array.isArray(paths))return;
  const cur=Array.isArray(cfg.shelf)?cfg.shelf.slice():[];let added=0;
  for(const p of paths.slice(0,SH_MAX)){
    try{
      if(typeof p!=='string'||!path.isAbsolute(p)||cur.length>=SH_MAX)continue;
      if(cur.some(x=>x.path.toLowerCase()===p.toLowerCase()))continue;
      const st=fs.statSync(p),dir=st.isDirectory();
      cur.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),path:p,name:path.basename(p)||p,dir,ext:dir?'':path.extname(p).slice(1,6).toLowerCase()});
      added++;
    }catch{}
  }
  if(added){cfg.shelf=cur;save();broadcast()}
  log('shelf: tambah '+added+' dari '+paths.length);
});
ipcMain.on('shelf:rm',(e,ids)=>{if(!Array.isArray(ids)||!Array.isArray(cfg.shelf))return;const s=new Set(ids);cfg.shelf=cfg.shelf.filter(x=>!s.has(x.id));save();broadcast()});
ipcMain.on('shelf:clear',()=>{cfg.shelf=[];save();broadcast()});
ipcMain.handle('shelf:open',async(e,p)=>{try{if(!shHas(p)||!fs.existsSync(p))return 'gone';return (await shell.openPath(p))?'err':''}catch{return 'err'}});
ipcMain.handle('shelf:icon',async(e,p)=>{
  if(!shHas(p))return null;
  if(shIconCache.has(p))return shIconCache.get(p);
  let url=null;
  try{
    if(typeof nativeImage.createThumbnailFromPath==='function'){
      try{const t=await nativeImage.createThumbnailFromPath(p,{width:96,height:96});if(t&&!t.isEmpty())url=t.toDataURL()}catch{}
    }
    if(!url){const ic=await app.getFileIcon(p,{size:'large'});if(ic&&!ic.isEmpty())url=ic.resize({width:64,height:64}).toDataURL()}
  }catch{}
  if(shIconCache.size>80)shIconCache.delete(shIconCache.keys().next().value);
  if(url)shIconCache.set(p,url);
  return url;
});
// tarik tile keluar: drag file asli (ikon diambil dari cache supaya drag mulai seketika, tombol mouse masih ditahan)
ipcMain.on('shelf:drag',(e,paths)=>{
  try{
    if(!Array.isArray(paths))return;
    const ok=paths.filter(p=>shHas(p)&&fs.existsSync(p)).slice(0,SH_MAX);if(!ok.length)return;
    const du=shIconCache.get(ok[0]);let icon=null;
    try{if(du)icon=nativeImage.createFromDataURL(du).resize({width:48,height:48})}catch{}
    if(!icon||icon.isEmpty())icon=nativeImage.createFromPath(path.join(__dirname,'icon.png')).resize({width:32,height:32});
    e.sender.startDrag(ok.length>1?{files:ok,file:ok[0],icon}:{file:ok[0],icon});
  }catch(err){log('shelf drag: '+err.message)}
});
// salin file (bukan teks jalur) ke clipboard Windows, tinggal Paste di Explorer
ipcMain.on('shelf:copy',(e,paths)=>{
  try{
    if(!Array.isArray(paths))return;
    const ok=paths.filter(p=>shHas(p)&&fs.existsSync(p)).slice(0,SH_MAX);if(!ok.length)return;
    const p=spawn(PSEXE,['-NoLogo','-NoProfile','-ExecutionPolicy','Bypass','-Command','$p=@($env:ISLAND_PATHS -split "\\|"|Where-Object{$_});Set-Clipboard -LiteralPath $p'],
      {windowsHide:true,stdio:'ignore',env:{...process.env,ISLAND_PATHS:ok.join('|')}});
    p.on('error',err=>log('shelf copy: '+err.message));
  }catch(err){log('shelf copy: '+err.message)}
});

/* ---------- V0.5.2: Shelf, deteksi file yang lagi ditarik ke island ---------- */
// Windows nggak mengirim drop ke window klik-tembus, dan window island klik-tembus kecuali kursor di atas island (event mouse berhenti selama drag).
// Jadi fullscreen.ps1 melapor tombol kiri mouse. Selama tombol ditahan (bukan dimulai di area island) dan kursor masuk area atas-tengah layar,
// window dibuat menerima drop; begitu keluar area / tombol dilepas dikembalikan. Renderer yang memutuskan: cuma drag file (dragenter + Files) yang membuka Shelf.
let islOpenState=false,btnWatchT=0,btnStart=null,btnT0=0,dragArmed=false;
ipcMain.on('isl:open',(e,v)=>{islOpenState=!!v});
const shelfDragOn=()=>!!(cfg&&cfg.shelfDrag!==false&&cfg.pages&&cfg.pages.shelf!==false);
function inDropZone(p){
  const d=targetDisplay().bounds,k=scaleOf(),z=islOpenState?{w:760,h:260}:{w:420,h:96};
  return p.y>=d.y&&p.y<=d.y+z.h*k&&Math.abs(p.x-(d.x+d.width/2))<=z.w*k/2;
}
function dragTick(){
  if(!win||win.isDestroyed()||!win.isVisible()||!btnStart)return;
  const p=screen.getCursorScreenPoint();
  const want=!btnStart.inZone&&Math.hypot(p.x-btnStart.x,p.y-btnStart.y)>28&&Date.now()-btnT0>160&&inDropZone(p);
  if(want!==dragArmed){dragArmed=want;try{win.setIgnoreMouseEvents(!want,{forward:true})}catch{}if(want)log('shelf: area drop aktif');send('drag',want)}
}
function onBtn(down){
  clearInterval(btnWatchT);btnWatchT=0;
  if(down){
    if(!shelfDragOn()||!win||win.isDestroyed())return;
    const p=screen.getCursorScreenPoint();btnStart={x:p.x,y:p.y,inZone:inDropZone(p)};btnT0=Date.now();
    btnWatchT=setInterval(dragTick,40);
  }else{btnStart=null;if(dragArmed){dragArmed=false;send('drag',false)}}
}
ipcMain.on('drink:test',()=>send('drink',1));

/* ---------- config & ipc ---------- */
ipcMain.handle('cfg:get',e=>win&&!win.isDestroyed()&&e.sender===win.webContents?forIsland(cfg):cfg);
ipcMain.handle('version',()=>app.getVersion());
// pembaruan (updater.js): Settings > About
ipcMain.handle('upd:get',()=>updater.get());
ipcMain.handle('upd:check',()=>updater.check(true));
ipcMain.on('upd:install',()=>updater.install());
ipcMain.handle('displays',()=>{
  const pid=screen.getPrimaryDisplay().id;
  return screen.getAllDisplays().map((d,i)=>({id:String(d.id),label:`Display ${i+1} (${d.bounds.width}×${d.bounds.height})${d.id===pid?' · main':''}`}));
});
const trayMenu=()=>{if(tray&&!tray.isDestroyed())tray.setContextMenu(Menu.buildFromTemplate(lang()==='en'?[{label:'Settings',click:openSettings},{label:'Quit',click:()=>app.quit()}]:[{label:'Pengaturan',click:openSettings},{label:'Keluar',click:()=>app.quit()}]))};   // V0.6.2: menu tray ikut bahasa
ipcMain.on('cfg:set',(e,p)=>{
  if('lang' in p&&!['auto','id','en'].includes(p.lang))delete p.lang;
  if('customColor' in p&&!/^#[0-9a-f]{6}$/i.test(String(p.customColor)))delete p.customColor;   // cuma #rrggbb
  if('theme' in p&&!['blue','red','pink','custom'].includes(p.theme))delete p.theme;
  if('customColor2' in p&&!/^#[0-9a-f]{6}$/i.test(String(p.customColor2)))delete p.customColor2;
  if('customMode' in p&&!['solid','duo','gradient'].includes(p.customMode))delete p.customMode;
  if('homeCards' in p){const ok=['focus','task','water','week','prayer','focusDay','world','battery','moon','countdown','none'];   // V0.5.3: 3 kartu Home
    if(!Array.isArray(p.homeCards)||p.homeCards.length!==3||!p.homeCards.every(v=>ok.includes(v)))delete p.homeCards}
  cfg=merge(cfg,p);save();
  if('autostart' in p)applyAutostart(true);
  if('lang' in p)trayMenu();
  if('scale' in p||'monitor' in p)placeIsland();
  if('alwaysOnTop' in p)applyAlwaysOnTop();
  if('glass' in p||'liquid' in p)applyLiquid();
  if('hideFullscreen' in p)applyFullscreenVisibility();
  if(('shelfDrag' in p||'pages' in p)&&fsPs&&shelfDragOn()!==fsBtnMode)startFullscreenWatcher();   // v0.5.4: polling tombol mouse 50 ms cuma kalau Shelf drag aktif
  if('notifications' in p){if(cfg.notifications===false)stopNotifications();else startNotifications()}
  broadcast();
});
ipcMain.on('ignore',(e,v)=>win&&!win.isDestroyed()&&win.setIgnoreMouseEvents(v,{forward:true}));
ipcMain.on('focusable',(e,v)=>{
  if(!win||win.isDestroyed())return;
  win.setFocusable(!!v);
  if(v){win.focus();win.webContents.focus()}else win.blur();
});
ipcMain.on('settings:open',()=>{openSettings()});
ipcMain.on('settings:close',()=>setWin&&setWin.close());

app.on('second-instance',(e,argv)=>{if(Array.isArray(argv)&&argv.includes(AUTOSTART_ARG))return;openSettings()});
app.whenReady().then(()=>{
  updater.init({version:app.getVersion(),send:s=>setWin&&!setWin.isDestroyed()&&setWin.webContents.send('upd',s)});
  if(!gotLock)return;
  cfgFile=path.join(app.getPath('userData'),'config.json');
  // Nara-Island v0.5: nama app berubah -> folder data baru. Kalau belum ada config, salin pengaturan lama dari Shuzu Island (sekali saja, kalau ada).
  try{if(!fs.existsSync(cfgFile)){for(const d of ['Shuzu Island','shuzu-island']){const o=path.join(app.getPath('appData'),d,'config.json');if(fs.existsSync(o)){fs.mkdirSync(path.dirname(cfgFile),{recursive:true});fs.copyFileSync(o,cfgFile);break}}}}catch{}
  cfg=load();
  logFile=path.join(app.getPath('userData'),'island.log');
  try{if(fs.statSync(logFile).size>200000)fs.unlinkSync(logFile)}catch{}
  log('start v'+app.getVersion());
  applyAutostart();
  // diluncurkan Windows saat login: desktop, monitor, dan GPU sering belum siap. Tunggu sebentar supaya window transparan
  // nggak dibuat di layar yang belum ada (hasilnya island "nggak kebuka"). Peluncuran manual tetap langsung.
  const boot=async()=>{
    const fromLogin=process.argv.includes(AUTOSTART_ARG);
    if(fromLogin){for(let i=0;i<20&&!screen.getAllDisplays().length;i++)await new Promise(r=>setTimeout(r,500));await new Promise(r=>setTimeout(r,3500))}
    createIsland();
    // tempatkan ulang beberapa kali: ukuran/posisi monitor saat login bisa berubah setelah window dibuat
    [1500,5000,12000,30000].forEach(ms=>setTimeout(()=>{try{placeIsland();applyAlwaysOnTop()}catch{}},ms));
    startFullscreenWatcher();startMedia();startSys();startNotifications();
  };
  boot().catch(e=>{log('boot error: '+e.message);if(!win||win.isDestroyed())createIsland()});
  ['display-added','display-removed','display-metrics-changed'].forEach(ev=>screen.on(ev,()=>{placeIsland();send('bgdisp',1)}));   // v5.2.3: layar berubah -> capture real-time dibuka ulang
  tray=new Tray(path.join(__dirname,'icon.png'));tray.setToolTip('Nara-Island');
  trayMenu();
  tray.on('click',openSettings);
});
app.on('window-all-closed',e=>e.preventDefault());   // tetap hidup di tray walau settings ditutup
app.on('before-quit',()=>{quitting=true;if(saveT)saveNow();ps&&ps.kill();sysPs&&sysPs.kill();notifPs&&notifPs.kill();fsPs&&fsPs.kill();try{fs.unlinkSync(cmdFile)}catch{}try{fs.unlinkSync(sysCmdFile)}catch{}});
