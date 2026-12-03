const {contextBridge,ipcRenderer:ipc,webUtils}=require('electron');
contextBridge.exposeInMainWorld('api',{
  getCfg:()=>ipc.invoke('cfg:get'),
  setCfg:p=>ipc.send('cfg:set',p),
  onCfg:f=>ipc.on('cfg',(e,c)=>f(c)),
  onMedia:f=>ipc.on('media',(e,m)=>f(m)),
  onSys:f=>ipc.on('sys',(e,s)=>f(s)),
  onFs:f=>ipc.on('fs',(e,v)=>f(!!v)),
  onNotif:f=>ipc.on('notif',(e,n)=>f(n)),             // volume, kecerahan, baterai
  sys:()=>ipc.invoke('sys:get'),                  // data terakhir (buat renderer yang baru siap)
  quit:()=>ipc.send('app:quit'),                  // V0.6.1: tombol tutup app di Home
  quick:(k,on)=>ipc.invoke('quick:set',k,!!on),apGet:()=>ipc.invoke('ap:get'),   // V0.6.1: Battery saver ('bs') / Mode pesawat ('ap') on/off; status radio
  sysSet:c=>ipc.send('sys:set',c),                // V0.5.5: vol:<0..1> | br:<0..100> | mute:<0|1> (slider volume/kecerahan di island)
  ctl:c=>ipc.send('media:ctl',c),                 // toggle | next | prev | seek:<detik>
  lyrics:q=>ipc.invoke('lyrics',q),
  cover:q=>ipc.invoke('cover',q),                 // cover cadangan dari web (kalau Windows nggak ngasih thumbnail)
  ignore:v=>ipc.send('ignore',v),
  widen:()=>ipc.send('widen'),clog:m=>ipc.send('clog',String(m)),   // v5.2.3.fix: minta window menerapkan ulang ukuran lebar + catat langkah kartu ke island.log
  wide:v=>ipc.send('wide',!!v),                     // window island melebar selebar layar saat kartu cover terbuka (biar bisa digeser)                 // klik tembus
  focusable:v=>ipc.send('focusable',v),           // biar bisa ngetik di island
  openSettings:()=>ipc.send('settings:open'),
  closeSelf:()=>ipc.send('settings:close'),
  displays:()=>ipc.invoke('displays'),
  version:()=>ipc.invoke('version'),
  updGet:()=>ipc.invoke('upd:get'),updCheck:()=>ipc.invoke('upd:check'),updInstall:()=>ipc.send('upd:install'),
  onUpd:f=>ipc.on('upd',(e,s)=>f(s)),             // status pembaruan
  diag:()=>ipc.invoke('diag:get'),                // status pembaca media/sistem + isi log
  openLog:()=>ipc.send('diag:open'),
  grabBg:()=>ipc.invoke('bg:grab'),                // gambar layar di belakang island (liquid glass, cadangan)
  bgSrc:()=>ipc.invoke('bg:src'),bgWin:()=>ipc.invoke('bg:win'),   // v5.2.3: capture real-time (id sumber layar + posisi window di layar)
  onBgWin:f=>ipc.on('bgwin',(e,i)=>f(i)),onBgDisp:f=>ipc.on('bgdisp',()=>f()),
  notifPerm:()=>ipc.send('notif:perm'),notifTest:()=>ipc.send('notif:test'),
  copy:t=>ipc.send('clipboard',t),
  // V0.5.2: notif minum, Shelf
  onDrink:f=>ipc.on('drink',()=>f()),drinkTest:()=>ipc.send('drink:test'),
  islOpen:v=>ipc.send('isl:open',!!v),onDrag:f=>ipc.on('drag',(e,v)=>f(!!v)),
  pathOf:f=>{try{return webUtils.getPathForFile(f)}catch{return ''}},
  shelfAdd:p=>ipc.send('shelf:add',p),shelfRm:i=>ipc.send('shelf:rm',i),shelfClear:()=>ipc.send('shelf:clear'),
  shelfOpen:p=>ipc.invoke('shelf:open',p),shelfIcon:p=>ipc.invoke('shelf:icon',p),
  shelfDrag:p=>ipc.send('shelf:drag',p),shelfCopy:p=>ipc.send('shelf:copy',p)
});
