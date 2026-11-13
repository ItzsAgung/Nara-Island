const {app,BrowserWindow,Tray,Menu,ipcMain,screen,shell,clipboard,desktopCapturer,nativeImage}=require('electron');
const path=require('path'),fs=require('fs'),os=require('os'),{spawn}=require('child_process');
const updater=require('./updater.js');

// hemat RAM: batas heap JavaScript, matiin renderer cadangan Chromium (satu proses ekstra yang nganggur), dan spellcheck
app.commandLine.appendSwitch('js-flags','--max-old-space-size=128 --max-semi-space-size=2 --optimize-for-size --expose-gc');   // --expose-gc: buat gc() manual pas idle (island.js, main.js)
app.commandLine.appendSwitch('disable-features','SpareRendererForSitePerProcess,Translate,OptimizationHints,MediaRouter,AutofillServerCommunication');
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('disable-component-update');
app.commandLine.appendSwitch('disable-breakpad');
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');
app.commandLine.appendSwitch('disk-cache-size','1');
app.commandLine.appendSwitch('media-cache-size','1');
const gotLock=app.requestSingleInstanceLock();
if(!gotLock)app.exit(0);

const defaults={
  lang:'id',autostart:false,scale:'auto',minimal:false,
  mascot:true,idleSec:60,theme:'blue',customColor:'#bf5af2',sounds:true,
  ring:'auto',monitor:'primary',
  style:'classic',glass:false,liquid:true,tint:25,openOn:'click',speed:'normal',
  alwaysOnTop:true,hideFullscreen:false,
  autoShrink:false,coverTheme:true,stats:true,hud:{volume:true,brightness:true},
  lyrics:true,pillLyrics:true,lyricsPanel:true,miniLyric:true,lyricOffset:0,showArt:true,notifications:true,
  pages:{home:true,music:true,pomodoro:true,todo:true,water:true,calendar:true,widgets:true},
  widgets:{left:'week',right:'prayer'},world:{a:'Asia/Tokyo',b:'Europe/London'},prayer:{city:'jakarta'},countdown:{name:'',date:''},
  pomo:{focus:25,short:5,long:15,every:4,auto:false},
  water:{goal:2000,glass:250,remind:0,remindLast:60,from:'08:00',to:'22:00'},
  weekStart:1,
  todos:[],waterLog:{d:'',ml:0},pomoLog:{d:'',sessions:0,min:0},pomoHist:{}
};
const isObj=v=>v&&typeof v==='object'&&!Array.isArray(v);
const merge=(a,b)=>{const o={...a};for(const k in b)o[k]=isObj(b[k])&&isObj(a[k])?merge(a[k],b[k]):b[k];return o};

let cfg,cfgFile,logFile,win,setWin,tray,ps,sysPs,notifPs,fsPs,lastSys=null,quitting=false,fullscreen=false;
const load=()=>{try{return merge(defaults,JSON.parse(fs.readFileSync(cfgFile,'utf8')))}catch{return merge(defaults,{})}};
const save=()=>{try{fs.writeFileSync(cfgFile,JSON.stringify(cfg,null,1))}catch{}};
const pre=()=>({preload:path.join(__dirname,'preload.js'),spellcheck:false});
const broadcast=()=>[win,setWin].forEach(w=>{if(w&&!w.isDestroyed()){w.webContents.send('cfg',cfg);w.webContents.send('fs',fullscreen)}});
const send=(ch,d)=>win&&!win.isDestroyed()&&win.webContents.send(ch,d);
const log=m=>{try{if(logFile)fs.appendFileSync(logFile,new Date().toISOString()+' '+m+'\n')}catch{}};   // island.log di folder data app

/* ---------- window island ---------- */
// ukuran window pada skala 100%. Sengaja lebih besar dari island terbuka (720x240) supaya bayangan dan kartu cover melayang muat dan nggak terpotong tepi window
const BASE_W=840,BASE_H=320;   // ukuran normal (kartu cover melayang melebarkan window sementara, lihat wideOn)
const scaleOf=()=>cfg.scale==='auto'?1:(+cfg.scale||100)/100;
const targetDisplay=()=>screen.getAllDisplays().find(d=>String(d.id)===String(cfg.monitor))||screen.getPrimaryDisplay();
let wideOn=false;   // v5.1: kartu cover melayang terbuka -> window selebar layar supaya kartu bisa digeser bebas (masih tembus klik di luar kartu/island)
function placeIsland(){
  if(!win||win.isDestroyed())return;
  const b=targetDisplay().bounds;
  if(wideOn){   // sengaja 1px lebih kecil dari layar supaya nggak dianggap jendela fullscreen oleh app lain; island tetap di tengah-atas
    win.setBounds({x:b.x+1,y:b.y,width:b.width-2,height:b.height-2});return;
  }
  const k=scaleOf(),W=Math.round(BASE_W*k),H=Math.round(BASE_H*k);
  win.setBounds({x:b.x+Math.round((b.width-W)/2),y:b.y,width:W,height:H});
}
ipcMain.on('wide',(e,v)=>{const n=!!v;if(n===wideOn)return;wideOn=n;placeIsland()});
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
function startFullscreenWatcher(){
  if(fsPs){try{fsPs.kill()}catch{};fsPs=null}
  if(!win||win.isDestroyed())return;
  const handles=[hwndString(win),setWin&&!setWin.isDestroyed()?hwndString(setWin):''].filter(Boolean).join(',');
  const env={...process.env,ISLAND_PARENT:String(process.pid),ISLAND_HWNDS:handles};
  const p=spawn(PSEXE,['-NoLogo','-NoProfile','-ExecutionPolicy','Bypass','-File',psFile('fullscreen.ps1')],{windowsHide:true,stdio:['ignore','pipe','pipe'],env});
  fsPs=p;let buf='';p.stdout.setEncoding('utf8');p.stdout.on('data',d=>{buf+=d;let i;while((i=buf.indexOf('\n'))>=0){const l=buf.slice(0,i).trim();buf=buf.slice(i+1);if(!l)continue;try{const o=JSON.parse(l);setFullscreen(!!o.fs)}catch{}}});
  p.stderr.setEncoding('utf8');p.stderr.on('data',d=>{const t=d.trim();if(t)log('fullscreen: '+t)});
  p.on('exit',()=>{if(fsPs===p)fsPs=null;if(!quitting)setTimeout(startFullscreenWatcher,2000)});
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

function createIsland(){
  win=new BrowserWindow({width:BASE_W,height:BASE_H,transparent:true,frame:false,resizable:false,skipTaskbar:true,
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
  setWin.on('closed',()=>{setWin=null;startFullscreenWatcher();try{require('electron').session.defaultSession.clearCache()}catch{}});
}

/* ---------- PowerShell: media (SMTC) dan sistem (volume, kecerahan, baterai) ---------- */
// PowerShell Windows dipanggil lewat path lengkap (nggak tergantung PATH). ISLAND_PSEXE cuma buat testing.
const PSEXE=process.env.ISLAND_PSEXE||(()=>{try{
  const p=path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
  return fs.existsSync(p)?p:'powershell'}catch{return 'powershell'}})();
const cmdFile=path.join(os.tmpdir(),'island-media-cmd-'+process.pid+'.txt');   // perintah play/next/prev/seek ke media.ps1
const diag={media:{starts:0,exits:0,exit:null,msgs:0,lastMsg:0,startedAt:0,err:'',last:null},
            sys:{starts:0,exits:0,exit:null,msgs:0,lastMsg:0,startedAt:0,err:''},
            notif:{starts:0,exits:0,exit:null,msgs:0,lastMsg:0,startedAt:0,err:'',status:'',mode:'',msg:'',shown:0}};
const psMode={media:'file',sys:'file',notif:'file'};   // 'file' = powershell -File; 'enc' = -EncodedCommand (kalau execution policy ngeblok file)
const POLICY=/disabled on this system|UnauthorizedAccess|PSSecurityException|AuthorizationManager|does not exist|Cannot find path/i;
// PowerShell nggak bisa baca file di dalam app.asar (versi .exe hasil packaging). Jadi script disalin dulu ke
// folder data app (%APPDATA%/dynamic-island/ps) dan dijalankan dari situ. Pakai BOM UTF-8 biar aman di PowerShell 5.1.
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
  const env={...process.env,ISLAND_PARENT:String(process.pid),ISLAND_CMD:cmdFile};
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
  sysPs=runPS('sys.ps1','sys',s=>{lastSys=s;send('sys',s)});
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
        send('notif',{type:'notification',id:'perm',app:'Shuzu Island',title:cfg.lang==='en'?'Notification access is off':'Akses notifikasi belum aktif',
          text:cfg.lang==='en'?'Open Settings > About > Notifications for the fix':'Buka Settings > About > Notifications untuk cara memperbaiki'})}
    }
  });
  const me=notifPs;
  me.on('exit',c=>{diag.notif.exits++;diag.notif.exit=c;log('notif.ps1 exit '+c);if(notifPs===me)notifPs=null;if(!quitting&&cfg&&cfg.notifications!==false)setTimeout(startNotifications,restartDelay('notif',10000))});
}
function stopNotifications(){const p=notifPs;notifPs=null;if(p){try{p.kill()}catch{}}}
ipcMain.on('notif:perm',()=>{try{shell.openExternal('ms-settings:privacy-notifications')}catch{}});
ipcMain.on('notif:test',()=>send('notif',{type:'notification',id:'test'+Date.now(),app:'Shuzu Island',
  title:cfg.lang==='en'?'Notification test':'Tes notifikasi',text:cfg.lang==='en'?'If you can see this, the island notification view works.':'Kalau ini muncul, tampilan notifikasi di island sudah jalan.'}));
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
const norm=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'');
async function bget(u,buf){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);
  try{const r=await fetch(u,{signal:c.signal,headers:{'User-Agent':'DynamicIsland/0.3 (electron)'}});
    if(!r.ok)return null;return buf?Buffer.from(await r.arrayBuffer()):await r.json()}
  catch{return null}finally{clearTimeout(t)}
}
// hasil dianggap cocok kalau judul DAN artisnya ada di teks yang diputar (biar nggak salah cover)
const sameSong=(hay,trk,art)=>{const a=norm(trk),b=norm(art);return a.length>=2&&hay.includes(a)&&b.length>=2&&hay.includes(b)};
async function findCover({title='',artist=''}){
  const ck=title+'|'+artist;if(coverCache.has(ck))return coverCache.get(ck);
  const a=clean(artist).replace(/\s*-\s*topic$/i,'').replace(/\s*vevo$/i,'').trim();
  let t=clean(title);
  if(a&&t.toLowerCase().startsWith(a.toLowerCase()+' - '))t=t.slice(a.length+3).trim();
  const hay=norm(title+' '+artist);
  const terms=[...new Set([(a+' '+t).trim(),clean(title),t].filter(Boolean))].slice(0,2);
  let answered=false,url=null;
  for(const q of terms){
    const j=await bget('https://itunes.apple.com/search?'+new URLSearchParams({term:q,media:'music',entity:'song',limit:'10'}));
    if(j){answered=true;const hit=(j.results||[]).find(x=>x.artworkUrl100&&sameSong(hay,x.trackName,x.artistName));
      if(hit){url=hit.artworkUrl100.replace(/\/\d+x\d+(bb)?\./,'/600x600bb.');break}}
  }
  if(!url)for(const q of terms){
    const j=await bget('https://api.deezer.com/search?'+new URLSearchParams({q,limit:'10'}));
    if(j){answered=true;const hit=(j.data||[]).find(x=>x.album&&(x.album.cover_big||x.album.cover_medium)&&sameSong(hay,x.title_short||x.title,x.artist&&x.artist.name));
      if(hit){url=hit.album.cover_big||hit.album.cover_medium;break}}
  }
  let res=null;
  if(url){const b=await bget(url,true);if(b&&b.length>800&&b.length<2500000)res=b.toString('base64')}
  if(res||answered)capSet(coverCache,ck,res,6);          // gagal jaringan nggak di-cache
  log('cover web: '+(res?'ketemu ('+Math.round(res.length*3/4)+' byte)':'nggak ketemu')+' untuk '+ck.slice(0,80));
  return res;
}
ipcMain.handle('cover',(e,q)=>findCover(q||{}).catch(()=>null));


/* ---------- autostart (Start with Windows) ---------- */
// v4.10: dulu cuma didaftarkan sekali saat toggle diubah. Kalau .exe dipindah/di-update, atau entri Run dimatiin dari Task Manager,
// Windows nggak menjalankan island lagi. Sekarang didaftarkan ulang tiap app jalan, diverifikasi, dan ada cadangan lewat reg.exe.
const AUTOSTART_ARG='--autostart';
const RUN_KEY='HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run',APPROVED_KEY=RUN_KEY.replace('\\Run','\\Explorer\\StartupApproved\\Run'),RUN_NAME='ShuzuIsland';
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

/* ---------- config & ipc ---------- */
ipcMain.handle('cfg:get',()=>cfg);
ipcMain.handle('version',()=>app.getVersion());
// pembaruan (updater.js): Settings > About
ipcMain.handle('upd:get',()=>updater.get());
ipcMain.handle('upd:check',()=>updater.check(true));
ipcMain.on('upd:install',()=>updater.install());
ipcMain.handle('displays',()=>{
  const pid=screen.getPrimaryDisplay().id;
  return screen.getAllDisplays().map((d,i)=>({id:String(d.id),label:`Display ${i+1} (${d.bounds.width}×${d.bounds.height})${d.id===pid?' · main':''}`}));
});
ipcMain.on('cfg:set',(e,p)=>{
  if('customColor' in p&&!/^#[0-9a-f]{6}$/i.test(String(p.customColor)))delete p.customColor;   // cuma #rrggbb
  if('theme' in p&&!['blue','red','pink','custom'].includes(p.theme))delete p.theme;
  cfg=merge(cfg,p);save();
  if('autostart' in p)applyAutostart(true);
  if('scale' in p||'monitor' in p)placeIsland();
  if('alwaysOnTop' in p)applyAlwaysOnTop();
  if('glass' in p||'liquid' in p)applyLiquid();
  if('hideFullscreen' in p)applyFullscreenVisibility();
  if('notifications' in p){if(cfg.notifications===false)stopNotifications();else startNotifications()}
  broadcast();
});
ipcMain.on('ignore',(e,v)=>win&&!win.isDestroyed()&&win.setIgnoreMouseEvents(v,{forward:true}));
ipcMain.on('focusable',(e,v)=>{
  if(!win||win.isDestroyed())return;
  win.setFocusable(!!v);
  if(v){win.focus();win.webContents.focus()}else win.blur();
});
ipcMain.on('settings:open',()=>{openSettings();setTimeout(startFullscreenWatcher,250)});
ipcMain.on('settings:close',()=>setWin&&setWin.close());

app.on('second-instance',(e,argv)=>{if(Array.isArray(argv)&&argv.includes(AUTOSTART_ARG))return;openSettings()});
app.whenReady().then(()=>{
  updater.init({version:app.getVersion(),send:s=>setWin&&!setWin.isDestroyed()&&setWin.webContents.send('upd',s)});
  if(!gotLock)return;
  cfgFile=path.join(app.getPath('userData'),'config.json');cfg=load();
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
  ['display-added','display-removed','display-metrics-changed'].forEach(ev=>screen.on(ev,placeIsland));
  tray=new Tray(path.join(__dirname,'icon.png'));tray.setToolTip('Shuzu Island');
  tray.setContextMenu(Menu.buildFromTemplate([{label:'Pengaturan',click:openSettings},{label:'Keluar',click:()=>app.quit()}]));
  tray.on('click',openSettings);
});
app.on('window-all-closed',e=>e.preventDefault());   // tetap hidup di tray walau settings ditutup
app.on('before-quit',()=>{quitting=true;ps&&ps.kill();sysPs&&sysPs.kill();notifPs&&notifPs.kill();fsPs&&fsPs.kill();try{fs.unlinkSync(cmdFile)}catch{}});
