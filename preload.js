const {contextBridge,ipcRenderer:ipc}=require('electron');
contextBridge.exposeInMainWorld('api',{
  getCfg:()=>ipc.invoke('cfg:get'),
  setCfg:p=>ipc.send('cfg:set',p),
  onCfg:f=>ipc.on('cfg',(e,c)=>f(c)),
  onMedia:f=>ipc.on('media',(e,m)=>f(m)),
  onSys:f=>ipc.on('sys',(e,s)=>f(s)),
  onFs:f=>ipc.on('fs',(e,v)=>f(!!v)),
  onNotif:f=>ipc.on('notif',(e,n)=>f(n)),             // volume, kecerahan, baterai
  sys:()=>ipc.invoke('sys:get'),                  // data terakhir (buat renderer yang baru siap)
  ctl:c=>ipc.send('media:ctl',c),                 // toggle | next | prev | seek:<detik>
  lyrics:q=>ipc.invoke('lyrics',q),
  cover:q=>ipc.invoke('cover',q),                 // cover cadangan dari web (kalau Windows nggak ngasih thumbnail)
  ignore:v=>ipc.send('ignore',v),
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
  grabBg:()=>ipc.invoke('bg:grab'),                // gambar layar di belakang island (liquid glass)
  notifPerm:()=>ipc.send('notif:perm'),notifTest:()=>ipc.send('notif:test'),
  copy:t=>ipc.send('clipboard',t)
});
