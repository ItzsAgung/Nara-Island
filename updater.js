'use strict';
/* Auto-update untuk versi PORTABLE (tanpa install).
   Alur: cek rilis terbaru di GitHub -> kalau lebih baru, tombol "Update now" di Settings > About
   -> download .exe baru di sebelah .exe lama (xxx.exe.update) -> verifikasi -> app keluar,
   skrip kecil (.bat) nunggu app mati, menimpa .exe lama, lalu menjalankannya lagi.
   Repo diatur di package.json: "updater": { "repo": "pemilik/nama-repo" } (repo harus public). */
const fs=require('fs'),path=require('path'),os=require('os'),crypto=require('crypto');
const {Readable,Transform}=require('stream'),{pipeline}=require('stream/promises');
const cp=require('child_process');
const pkg=require('./package.json');

const REPO=String((pkg.updater&&pkg.updater.repo)||'').trim();
const API=process.env.DI_UPDATE_API||'https://api.github.com';     // bisa dioverride buat tes
const UA='DynamicIsland-Updater';
const EXE=process.env.PORTABLE_EXECUTABLE_FILE||'';                 // path .exe portable yang diklik user (diisi launcher electron-builder)
const configured=/^[\w.-]+\/[\w.-]+$/.test(REPO)&&!/^OWNER\//i.test(REPO);

const S={state:configured?'idle':'unconfigured',current:'',latest:'',notes:'',page:'',size:0,progress:0,err:'',portable:!!EXE,checkedAt:0};
let send=()=>{},asset=null,busy=false;

const nums=v=>String(v).replace(/^v/i,'').split('-')[0].split('.').map(n=>parseInt(n,10)||0);
const newer=(a,b)=>{const x=nums(a),y=nums(b);for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d>0}return false};
const pick=as=>{
  const ex=as.filter(a=>/\.exe$/i.test(a.name)&&a.browser_download_url);
  return ex.find(a=>/portable/i.test(a.name))||ex.find(a=>!/setup|install/i.test(a.name))||null;
};
const set=p=>{Object.assign(S,p);try{send({...S})}catch{}};
const get=()=>({...S});

async function check(manual){
  if(!configured||busy||S.state==='downloading'||S.state==='ready')return get();
  busy=true;set({state:'checking',err:''});
  try{
    const r=await fetch(`${API}/repos/${REPO}/releases/latest`,{headers:{Accept:'application/vnd.github+json','User-Agent':UA},signal:AbortSignal.timeout(15000)});
    if(r.status===404)throw new Error('No release has been published yet');
    if(!r.ok)throw new Error('GitHub answered '+r.status);
    const j=await r.json(),tag=String(j.tag_name||'');
    if(!tag)throw new Error('Release has no tag');
    if(newer(tag,S.current)){
      asset=pick(j.assets||[]);
      set({state:'available',latest:tag.replace(/^v/i,''),notes:String(j.body||'').slice(0,1500),page:j.html_url||'',size:asset?asset.size||0:0,checkedAt:Date.now()});
    }else{asset=null;set({state:'none',latest:tag.replace(/^v/i,''),notes:'',checkedAt:Date.now()})}
  }catch(e){
    const m=e&&e.name==='TimeoutError'?'Connection timed out':(e&&e.message)||String(e);
    if(manual)set({state:'error',err:m});else set({state:S.latest&&newer(S.latest,S.current)?'available':'idle'});   // cek otomatis gagal = diam aja
  }finally{busy=false}
  return get();
}

async function install(){
  if(S.state!=='available')return;
  const {shell}=require('electron');
  if(!EXE||!asset){                                    // bukan versi portable (atau rilis nggak punya .exe): buka halaman rilis
    shell.openExternal(S.page||`https://github.com/${REPO}/releases/latest`);return;
  }
  const tmp=EXE+'.update';
  set({state:'downloading',progress:0,err:''});
  try{
    const r=await fetch(asset.browser_download_url,{headers:{'User-Agent':UA,Accept:'application/octet-stream'}});
    if(!r.ok||!r.body)throw new Error('Download failed ('+r.status+')');
    const total=+r.headers.get('content-length')||asset.size||0;
    const h=crypto.createHash('sha256');let got=0,last=0;
    const tap=new Transform({transform(c,e,cb){
      h.update(c);got+=c.length;const n=Date.now();
      if(n-last>120){last=n;set({progress:total?Math.min(got/total,1):0})}
      cb(null,c);
    }});
    await pipeline(Readable.fromWeb(r.body),tap,fs.createWriteStream(tmp));
    // verifikasi: ukuran, sha256 (kalau GitHub ngasih), dan header file exe
    if(asset.size&&got!==asset.size)throw new Error('Downloaded file is incomplete');
    const dg=String(asset.digest||'');
    if(/^sha256:/i.test(dg)&&dg.slice(7).toLowerCase()!==h.digest('hex'))throw new Error('Checksum does not match');
    const fd=fs.openSync(tmp,'r'),b=Buffer.alloc(2);fs.readSync(fd,b,0,2,0);fs.closeSync(fd);
    if(b.toString('latin1')!=='MZ')throw new Error('Downloaded file is not a valid .exe');
  }catch(e){
    try{fs.unlinkSync(tmp)}catch{}
    const m=e&&e.code==='EACCES'||e&&e.code==='EPERM'?'No permission to write next to the app. Move it to a normal folder (e.g. Documents).':(e&&e.message)||String(e);
    set({state:'error',err:m});return;
  }
  set({state:'ready',progress:1});
  // skrip penukar: nunggu .exe lama bebas (app sudah keluar), timpa, jalanin lagi, lalu hapus dirinya sendiri
  const q=s=>s.replace(/%/g,'%%');
  const bat=path.join(os.tmpdir(),'di-update-'+process.pid+'.bat');
  fs.writeFileSync(bat,[
    '@echo off','setlocal',
    `set "OLD=${q(EXE)}"`,`set "NEW=${q(tmp)}"`,'set /a n=0',
    ':retry','ping -n 2 127.0.0.1 >nul',
    'move /y "%NEW%" "%OLD%" >nul 2>nul','if not errorlevel 1 goto done',
    'set /a n+=1','if %n% lss 60 goto retry','goto end',
    ':done','start "" "%OLD%"',
    ':end','(goto) 2>nul & del "%~f0"',''
  ].join('\r\n'));
  cp.spawn('cmd.exe',['/d','/s','/c','"'+bat+'"'],{detached:true,stdio:'ignore',windowsHide:true,windowsVerbatimArguments:true}).unref();
  setTimeout(()=>require('electron').app.quit(),500);
}

function init(o){
  S.current=String(o.version||'');send=o.send||send;
  try{if(EXE)fs.unlinkSync(EXE+'.update')}catch{}      // sisa download yang gagal
  if(configured){
    setTimeout(()=>check(false),20000);
    setInterval(()=>check(false),6*3600*1000).unref();
  }
}

module.exports={init,check,install,get,_t:{newer,pick}};
