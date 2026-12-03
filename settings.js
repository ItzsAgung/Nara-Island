let cfg=null;
const $=s=>document.querySelector(s);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* baca / tulis nilai, mendukung kunci bersarang seperti "pomo.focus" */
const get=k=>k.split('.').reduce((o,p)=>o&&o[p],cfg);
const set=(k,v)=>{const [a,b]=k.split('.');api.setCfg(b?{[a]:{...cfg[a],[b]:v}}:{[a]:v})};

const toggle=(k,t,d,o={})=>({k,t,d,type:'toggle',...o});
const seg=(k,t,d,opts,o={})=>({k,t,d,type:'seg',opts,...o});
const step=(k,t,d,min,max,st,fmt,o={})=>({k,t,d,type:'step',min,max,st,fmt,...o});
const list=(k,t,d,opts,o={})=>({k,t,d,type:'list',opts,...o});
const field=(k,t,d,type,o={})=>({k,t,d,type,...o});

const SECTIONS=[
 {id:'general',name:'General',ic:'sliders',bg:'#8e8e93',groups:[
  {title:'Startup',rows:[toggle('autostart','Start with Windows')]},
  {title:'Notch',rows:[
    seg('scale','Size','Scales the whole island',[['auto','Auto'],['100','100%'],['115','115%'],['130','130%'],['150','150%']],{wide:true}),
    toggle('autoShrink','Auto-shrink','Shrinks when the cursor is away, back to normal on hover, opens on click'),
    toggle('mascot','Mascot','A little friend that lives in the notch'),
    step('idleSec','Mascot shows after','When nothing is playing',10,600,10,v=>v+' s',{if:c=>c.mascot}),
    seg('theme','Theme','Calendar, widgets and highlights',[['blue','Blue & White'],['red','Red & White'],['pink','Pink & White'],['custom','Custom']],{wide:true}),
    seg('customMode','Custom style','Solid = one color + white. Two colors and Gradient use both colors you pick',[['solid','Solid'],['duo','Two colors'],['gradient','Gradient']],{wide:true,if:c=>c.theme==='custom'}),
    field('customPv','Preview',null,'themepv',{wide:true,if:c=>c.theme==='custom'}),
    field('customColor','Color 1','Drag on the wheel. Toward the middle = darker',  'wheel',{wide:true,if:c=>c.theme==='custom'}),
    field('customColor2','Color 2','Second color of the pair or the gradient',  'wheel',{wide:true,if:c=>c.theme==='custom'&&c.customMode!=='solid'})]},
  {title:'Language',rows:[seg('lang','Island language','Auto follows the Windows display language (Indonesian or English). Dates and labels shown on the island',[['auto','Auto (system)'],['id','Indonesia'],['en','English']])]},
  {title:'Notifications',rows:[toggle('notifications','Windows notifications','Messages and alerts from your apps (WhatsApp, Chrome, Outlook, ...) pop up in the notch. Test and fix access in About > Diagnostics')]},
  {title:'Sounds',rows:[toggle('sounds','Reminder sounds','Chimes for Pomodoro, Water and notifications')]}]},

 {id:'ring',name:'Status ring',ic:'ring',bg:'#30d158',custom:'ring'},

 {id:'display',name:'Display',ic:'monitor',bg:'#5e5ce6',groups:[
  {title:'Monitor',rows:[{k:'monitor',t:'Show island on',d:'Pick which screen the island sits on',type:'monitor'}]}]},

 {id:'appearance',name:'Appearance',ic:'half',bg:'#48484a',groups:[
  {title:'Notch style',custom:'style'},
  {title:'Glass',rows:[
    toggle('glass','Glass','Clear liquid glass: see-through with bright, light-bending edges'),
    toggle('liquid','Real refraction','Real-time capture of the screen behind the island, bent like real glass (follows videos and moving windows). Uses more GPU and RAM while on. Also hides the island from screen recordings',{if:c=>c.glass}),
    step('tint','Glass tint','How dark the glass is',0,90,5,v=>v+'%',{if:c=>c.glass}),
    toggle('coverTheme','Cover colors','Press the lyrics button (quote icon) on the music page to color the whole open island (Home, Water, To-do, etc.) with the album art colors. Press it again for plain black')]},
  {title:'Window',rows:[
    toggle('alwaysOnTop','Always on top','Keep Nara-Island above other apps'),
    toggle('hideFullscreen','Hide in full screen','Hide the island while another app is fullscreen')]},
  {title:'Notch',rows:[
    seg('openOn','Open the notch',null,[['hover','Hover'],['click','Click']],{if:c=>!c.autoShrink}),
    toggle('showArt','Album art','Show cover art on the music page'),
    toggle('stats','CPU & RAM','Shows CPU and RAM usage in the top bar of the open notch')]},
  {title:'Motion',rows:[seg('speed','Animation speed',null,[['normal','Normal'],['fast','Fast']])]}]},

 {id:'music',name:'Music and lyrics',ic:'note',bg:'#ff375f',groups:[
  {title:'Lyrics',rows:[
    toggle('lyrics','Show lyrics','Synced lyrics from LRCLIB (needs internet)'),
    toggle('pillLyrics','Lyrics in the pill','The closed island shows the current line',{if:c=>c.lyrics}),
    toggle('lyricsPanel','Lyrics panel','Show lyrics beside the player when open',{if:c=>c.lyrics}),
    toggle('miniLyric','Mini lyric line','When the lyrics panel is closed, the current line still runs under the artist name',{if:c=>c.lyrics}),
    step('lyricOffset','Lyrics timing','Move lyrics earlier (−) or later (+)',-5,5,.5,v=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1)+' s',{if:c=>c.lyrics})]}],
  note:'Controls and progress work with anything that shows up in the Windows media overlay: Spotify, YouTube in Chrome or Edge, and so on.'},

 {id:'widgets',name:'Widgets',ic:'grid',bg:'#0a84ff',groups:[
  {title:'Choose widgets',custom:'wpick',if:c=>c.pages.widgets!==false},
  {title:'Home cards',custom:'hpick',if:c=>c.pages.home!==false},
  {title:'Options',rows:[
    list('world.a','World clock, first city',null,WG.CITIES),
    list('world.b','World clock, second city',null,WG.CITIES),
    list('prayer.city','Prayer times city','Calculated on this PC, no internet. Kemenag RI method, so times can differ by a minute or two',WG.PCITIES.map(c=>[c[0],c[1]])),
    field('countdown.name','Countdown name','Leave empty for New Year','text'),
    field('countdown.date','Countdown date','Leave empty for the next 1 January','date')]},
  {title:'Pages in the notch',rows:[
    toggle('pages.home','Home','Greeting, clock and quick actions'),toggle('pages.music','Music'),toggle('pages.pomodoro','Pomodoro'),toggle('pages.todo','To-do'),toggle('pages.water','Water'),
    toggle('pages.calendar','Calendar'),toggle('pages.widgets','Widgets','Two widgets of your choice'),toggle('pages.shelf','Shelf','Drop files here, drag them out anytime')]}],
  note:'Switch pages with the tabs at the top, the dots, the arrows, or the mouse wheel while the notch is open.'},

 {id:'todo',name:'To-do',ic:'todo',bg:'#30d158',custom:'todo'},

 {id:'calendar',name:'Calendar',ic:'cal',bg:'#ff453a',groups:[
  {title:'Month view',rows:[seg('weekStart','Week starts on',null,[[1,'Monday'],[0,'Sunday']])]}]},

 {id:'pomodoro',name:'Pomodoro',ic:'timer',bg:'#7d5cff',groups:[
  {title:'Durations',rows:[
    step('pomo.focus','Focus',null,5,120,5,v=>v+' min'),
    step('pomo.short','Short break',null,1,30,1,v=>v+' min'),
    step('pomo.long','Long break',null,5,60,5,v=>v+' min'),
    step('pomo.every','Sessions before long break',null,2,8,1,v=>v)]},
  {title:'Behavior',rows:[toggle('pomo.auto','Start next phase automatically')]}]},

 {id:'water',name:'Water',ic:'drop',bg:'#0a84ff',groups:[
  {title:'Daily goal',rows:[
    step('water.goal','Goal',null,500,5000,250,v=>v+' ml'),
    step('water.glass','Glass size','Amount added with one tap',50,1000,50,v=>v+' ml')]},
  {title:'Reminders',rows:[step('water.remind','Remind me every','Off keeps it quiet',0,240,15,v=>v?v+' min':'Off'),
    {type:'btn',t:'Test reminder',d:'Shows the drink banner now (Snooze / Drank)',label:'Test',act:()=>api.drinkTest()}]}]},

 {id:'shelf',name:'Shelf',ic:'shelf',bg:'#ff9f0a',groups:[
  {title:'Shelf',rows:[
    toggle('pages.shelf','Shelf page','Keeps files you drop on the island so you can drag them out later'),
    toggle('shelfDrag','Open when dragging files','Drag a file toward the top-center of the screen and the island opens on the Shelf',{if:c=>c.pages.shelf!==false})]}],
  note:'Drop files or folders on the island to put them on the shelf (only the path is kept, nothing is copied). Click a tile to open it, right-click to copy the file, drag it out to use it anywhere. Select lets you copy or remove several at once.'},

 {id:'hud',name:'HUD & popups',ic:'bell',bg:'#32ade6',groups:[
  {title:'System HUD',rows:[
    toggle('hud.volume','Volume','The notch shows a speaker and a level bar when the volume changes'),
    toggle('hud.brightness','Brightness','A sun that turns as the screen gets brighter or dimmer')]}],
  note:'Brightness only works on laptop screens. Most external monitors do not report it to Windows. The Windows volume and brightness popups still show up as well.'},

 {id:'about',name:'About',ic:'info',bg:'#636366',bottom:true,custom:'about'}
];

let cur='general';
let upd={state:'idle'};                         // status pembaruan terakhir dari main (updater.js)
const updNew=()=>upd.state==='available'||upd.state==='downloading'||upd.state==='ready';

/* ---------- sidebar ---------- */
function drawNav(){
  const mk=s=>`<button class="ni ${s.id===cur?'on':''}" data-id="${s.id}"><span class="tile" style="background:${s.bg}">${svg(s.ic)}</span>${s.name}${s.id==='about'&&updNew()?'<i class="udot"></i>':''}</button>`;
  $('#nav').innerHTML=SECTIONS.filter(s=>!s.bottom).map(mk).join('');
  $('#nav2').innerHTML=SECTIONS.filter(s=>s.bottom).map(mk).join('');
}
document.addEventListener('click',e=>{const b=e.target.closest('.ni');if(b){cur=b.dataset.id;$('#c').scrollTop=0;document.querySelector('main').scrollTop=0;draw()}});
$('#x').onclick=()=>api.closeSelf();

/* ---------- warna (buat color wheel tema Custom) ---------- */
let wheelDrag=false;                                   // lagi geser di wheel: jangan gambar ulang halaman
const pvOv={};                                         // V0.5.3: warna yang lagi digeser, buat pratinjau langsung
function themePv(){                                    // gaya tema Custom: Solid / Two colors / Gradient
  const c1=pvOv.customColor||cfg.customColor||'#bf5af2',c2=pvOv.customColor2||cfg.customColor2||'#5ac8fa',m=cfg.customMode||'solid';
  return m==='gradient'?`linear-gradient(135deg,${c1},${c2})`:m==='duo'?`linear-gradient(90deg,${c1} 50%,${c2} 50%)`:`linear-gradient(90deg,${c1},color-mix(in srgb,${c1} 78%,#000))`;
}
function updPv(){const e=document.querySelector('.thpv');if(e)e.style.background=themePv()}
function hsv2rgb(h,s,v){const f=n=>{const k=(n+h/60)%6;return v-v*s*Math.max(0,Math.min(k,4-k,1))};return [f(5),f(3),f(1)].map(x=>Math.round(x*255))}
function rgb2hsv(hex){
  const r=parseInt(hex.slice(1,3),16)/255,g=parseInt(hex.slice(3,5),16)/255,b=parseInt(hex.slice(5,7),16)/255;
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;
  if(d){h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h=(h*60+360)%360}
  return [h,mx?d/mx:0,mx];
}
const rgb2hex=a=>'#'+a.map(x=>x.toString(16).padStart(2,'0')).join('');

/* ---------- kontrol ---------- */
function control(r){
  if(r.type==='btn'){const b=document.createElement('button');b.className='btn';b.textContent=r.label;b.onclick=()=>r.act();return b}
  const v=get(r.k);
  if(r.type==='toggle'){
    const l=document.createElement('label');l.className='sw';
    l.innerHTML='<input type="checkbox"><i></i>';const i=l.firstChild;i.checked=!!v;i.onchange=()=>set(r.k,i.checked);return l;
  }
  if(r.type==='seg'){
    const d=document.createElement('div');d.className='seg';
    r.opts.forEach(([val,label])=>{const b=document.createElement('button');b.textContent=label;
      b.className=String(v)===String(val)?'on':'';b.onclick=()=>set(r.k,val);d.appendChild(b)});return d;
  }
  if(r.type==='step'){
    const d=document.createElement('div');d.className='stp';
    const mk=(txt,dir)=>{const b=document.createElement('button');b.textContent=txt;
      b.onclick=()=>set(r.k,Math.round(Math.min(r.max,Math.max(r.min,(+v||0)+dir*r.st))*100)/100);return b};
    const s=document.createElement('span');s.textContent=r.fmt(+v||0);
    d.append(mk('−',-1),s,mk('+',1));return d;
  }
  if(r.type==='list'){
    const d=document.createElement('div');d.className='stp';
    const n=r.opts.length,i=Math.max(0,r.opts.findIndex(o=>String(o[0])===String(v)));
    const mk=(txt,dir)=>{const b=document.createElement('button');b.textContent=txt;
      b.onclick=()=>set(r.k,r.opts[(i+dir+n)%n][0]);return b};
    const s=document.createElement('span');s.textContent=r.opts[i][1];s.style.minWidth='120px';
    d.append(mk('−',-1),s,mk('+',1));return d;
  }
  if(r.type==='text'||r.type==='date'){
    const inp=document.createElement('input');inp.type=r.type;inp.value=v||'';
    if(r.type==='text'){inp.maxLength=24;inp.style.width='190px'}
    inp.onchange=()=>set(r.k,inp.value.trim());return inp;
  }
  if(r.type==='themepv'){const d=document.createElement('div');d.className='thpv';d.style.background=themePv();return d}
  if(r.type==='wheel'){
    const S=168,VMIN=.35,half=S/2;
    const box=document.createElement('div');box.className='wheelbox';
    const wrap=document.createElement('div');wrap.className='wheel';
    const cv=document.createElement('canvas'),dpr=window.devicePixelRatio||1;
    cv.width=cv.height=Math.round(S*dpr);cv.style.width=cv.style.height=S+'px';
    const g=cv.getContext('2d'),im=g.createImageData(cv.width,cv.height),R=cv.width/2;
    for(let y=0;y<cv.height;y++)for(let x=0;x<cv.width;x++){
      const dx=x+.5-R,dy=y+.5-R,d=Math.hypot(dx,dy);if(d>R)continue;
      const i=(y*cv.width+x)*4,[cr,cg,cb]=hsv2rgb((Math.atan2(dy,dx)*180/Math.PI+360)%360,1,d/R);
      im.data[i]=cr;im.data[i+1]=cg;im.data[i+2]=cb;im.data[i+3]=Math.max(0,Math.min(255,(R-d)*255));
    }
    g.putImageData(im,0,0);
    const mk=document.createElement('i');mk.className='mk';
    const sw=document.createElement('div');sw.className='wsw';
    const hx=document.createElement('div');hx.className='whex';
    const info=document.createElement('div');info.className='winfo';info.append(sw,hx);
    wrap.append(cv,mk);box.append(wrap,info);
    const show=(h,v,col)=>{                      // taruh penanda dan pratinjau warna
      const a=h*Math.PI/180,rad=v*half;
      mk.style.left=(half+Math.cos(a)*rad)+'px';mk.style.top=(half+Math.sin(a)*rad)+'px';
      sw.style.background=col;hx.textContent=col.toUpperCase();
    };
    const cur0=/^#[0-9a-f]{6}$/i.test(v||'')?v:(r.k==='customColor2'?'#5ac8fa':'#bf5af2'),hv=rgb2hsv(cur0);
    show(hv[0],Math.max(VMIN,Math.min(1,hv[2])),cur0);
    let last=0;
    const pick=(e,final)=>{
      const b=cv.getBoundingClientRect(),dx=e.clientX-b.left-half,dy=e.clientY-b.top-half;
      const h=(Math.atan2(dy,dx)*180/Math.PI+360)%360,val=Math.max(VMIN,Math.min(1,Math.hypot(dx,dy)/half));
      const col=rgb2hex(hsv2rgb(h,1,val));show(h,val,col);
      pvOv[r.k]=col;updPv();
      const n=Date.now();if(final||n-last>90){last=n;set(r.k,col)}
    };
    cv.addEventListener('pointerdown',e=>{wheelDrag=true;cv.setPointerCapture(e.pointerId);pick(e,false)});
    cv.addEventListener('pointermove',e=>{if(wheelDrag)pick(e,false)});
    const end=e=>{if(!wheelDrag)return;wheelDrag=false;pick(e,true);delete pvOv[r.k]};
    cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
    return box;
  }
  if(r.type==='monitor'){
    const s=document.createElement('select');
    api.displays().then(list=>{
      s.innerHTML='<option value="primary">Main display</option>'+list.map(d=>`<option value="${d.id}">${esc(d.label)}</option>`).join('');
      s.value=String(v);if(s.value!==String(v))s.value='primary';
    });
    s.onchange=()=>set(r.k,s.value);return s;
  }
}
function rowEl(r){
  const el=document.createElement('div');el.className='row'+(r.wide?' wide':'');
  el.innerHTML=`<div class="rt"><b>${r.t}</b>${r.d?`<small>${r.d}</small>`:''}</div>`;
  el.appendChild(control(r));return el;
}

/* ---------- bagian custom ---------- */
function cards(k,items,cls){
  const box=document.createElement('div');box.className='cards '+cls;
  items.forEach(([val,name,desc,pv])=>{
    const b=document.createElement('button');b.className='card'+(String(get(k))===String(val)?' on':'');
    b.innerHTML=`${pv}<b><span>${name}</span><i class="ck">${svg('check')}</i></b><small>${desc}</small>`;
    b.onclick=()=>set(k,val);box.appendChild(b);
  });return box;
}
const miniPv=(ring,extra='')=>`<div class="pv ${extra}"><div class="mini">${ring===null?'':`<span class="mr ${ring}"></span>`}10:08</div></div>`;
/* ringkasan status PowerShell (media + sistem) biar gampang dikirim kalau ada yang nggak jalan */
function fmtDiag(x){
  const ago=ms=>ms?((x.now-ms)/1000).toFixed(1)+' s ago':'never';
  const L=[`Island v${x.version} · Electron ${x.electron} · ${x.os}`,`PowerShell: ${x.ps} (mode: ${x.psMode.media}/${x.psMode.sys})`,''];
  const m=x.media,s=x.sys;
  L.push(`MEDIA   starts ${m.starts} · exits ${m.exits}${m.exit!==null?' (last code '+m.exit+')':''} · messages ${m.msgs} · last ${ago(m.lastMsg)}`);
  if(m.last)L.push(`        now: ${m.last.status||'-'} | ${m.last.title||'(no title)'} | ${m.last.artist||''} | ${m.last.app||''}`);
  if(m.last&&m.last.status&&m.last.status!=='none')L.push(`        cover: ${m.last.art?'ok, '+m.last.art+' bytes':'none yet'} · tries ${m.last.tries===undefined?'-':m.last.tries}${m.last.artWhy?' · '+m.last.artWhy:''}`);
  if(m.err)L.push('        error: '+m.err.trim().replace(/\n/g,'\n               '));
  L.push(`SYSTEM  starts ${s.starts} · exits ${s.exits}${s.exit!==null?' (last code '+s.exit+')':''} · messages ${s.msgs} · last ${ago(s.lastMsg)}`);
  if(s.last)L.push(`        now: volume ${s.last.vol} · muted ${s.last.mute} · brightness ${s.last.br} · battery ${s.last.bat&&s.last.bat.has?s.last.bat.pct+'%':'none'}`);
  if(s.err)L.push('        error: '+s.err.trim().replace(/\n/g,'\n               '));
  const n=x.notif;
  if(n){L.push(`NOTIFY  mode ${n.mode||'-'} · status ${n.status||'starting'} · shown ${n.shown} · starts ${n.starts} · exits ${n.exits}${n.exit!==null?' (last code '+n.exit+')':''}`);
    if(n.msg)L.push('        '+n.msg);if(n.err)L.push('        error: '+n.err.trim().replace(/\n/g,'\n               '))}
  L.push('','Log: '+x.logFile,x.log?x.log.trim():'(empty)');
  return L.join('\n');
}

let slot='left',hslot=0;
const HC_TILES=[['focus','Focus timer','timer','#7d5cff'],['task','Next task','todo','#30d158'],['water','Water','drop','#0a84ff'],['week','This week','cal','#ff453a'],
  ['prayer','Next prayer','crescent','#14a89a'],['focusDay','Focus today','timer','#bf5af2'],['world','World clock','globe','#5e5ce6'],['battery','Battery','battery','#34c759'],
  ['moon','Moon','half','#8e8e93'],['countdown','Countdown','hourglass','#ff9f0a'],['none','Empty','x','#48484a']];
const hcSlots=()=>{const a=Array.isArray(cfg.homeCards)?cfg.homeCards:[],d=['focus','task','water'];return [0,1,2].map(i=>HC_TILES.some(t=>t[0]===a[i])?a[i]:d[i])};
const custom={
  wpick(){
    const w=document.createElement('div');w.className='group';
    const tabs=document.createElement('div');tabs.className='wtabs';
    const sg=document.createElement('div');sg.className='seg';
    [['left','Left'],['right','Right']].forEach(([k,label])=>{
      const b=document.createElement('button');b.textContent=label;b.className=slot===k?'on':'';b.onclick=()=>{slot=k;draw()};sg.appendChild(b)});
    tabs.appendChild(sg);w.appendChild(tabs);
    const grid=document.createElement('div');grid.className='wgrid';
    WG.LIST.forEach(([id,name,ic,col])=>{
      const b=document.createElement('button');b.className='wcard'+(cfg.widgets[slot]===id?' on':'');
      const badge=cfg.widgets.left===id?'L':cfg.widgets.right===id?'R':'';
      b.innerHTML=`<span class="wi" style="--c:${col}">${svg(ic)}</span><span>${name}</span>${badge?`<i class="wb${cfg.widgets[slot]===id?'':' o'}">${badge}</i>`:''}`;
      b.onclick=()=>{
        const other=slot==='left'?'right':'left',nw={...cfg.widgets};
        if(nw[other]===id)nw[other]=nw[slot];          // tukar kalau widget itu sudah dipakai di sisi lain
        nw[slot]=id;api.setCfg({widgets:nw});
      };
      grid.appendChild(b);
    });
    w.appendChild(grid);return w;
  },
  hpick(){                                             // V0.5.3: 3 kartu di halaman Home
    const w=document.createElement('div');w.className='group';
    const tabs=document.createElement('div');tabs.className='wtabs';
    const sg=document.createElement('div');sg.className='seg';sg.style.width='270px';
    [0,1,2].forEach(i=>{const b=document.createElement('button');b.textContent='Card '+(i+1);b.className=hslot===i?'on':'';b.onclick=()=>{hslot=i;draw()};sg.appendChild(b)});
    tabs.appendChild(sg);w.appendChild(tabs);
    const cur=hcSlots(),grid=document.createElement('div');grid.className='wgrid';
    HC_TILES.forEach(([id,name,ic,col])=>{
      const at=id==='none'?-1:cur.indexOf(id),b=document.createElement('button');b.className='wcard'+(cur[hslot]===id?' on':'');
      b.innerHTML=`<span class="wi" style="--c:${col}">${svg(ic)}</span><span>${name}</span>${at>=0?`<i class="wb${at===hslot?'':' o'}">${at+1}</i>`:''}`;
      b.onclick=()=>{
        const a=[...cur],j=a.indexOf(id);
        if(j>=0&&j!==hslot&&id!=='none')a[j]=a[hslot];  // sudah dipakai di kartu lain: tukar
        a[hslot]=id;api.setCfg({homeCards:a});
      };
      grid.appendChild(b);
    });
    w.appendChild(grid);return w;
  },
  ring(){
    const g=document.createElement('div');g.className='group';
    const lab=document.createElement('div');lab.className='gt';lab.textContent='Ring next to the clock';
    g.appendChild(cards('ring',[
      ['auto','Auto','Battery on laptops',miniPv('')],
      ['water','Water','Today’s water',miniPv('w')],
      ['todo','To-do','Tasks done today',miniPv('t')],
      ['off','Off','No ring',miniPv(null)]],'c4'));
    const w=document.createElement('div');w.append(lab,g);return w;
  },
  style(){
    return cards('style',[
      ['classic','Classic','Joined to the top edge',miniPv('','bar')],
      ['floating','Floating','Floats just below the top edge',miniPv('','fl')]],'c2');
  },
  todo(){
    const w=document.createElement('div'),g=document.createElement('div');g.className='group';
    const add=document.createElement('div');add.className='add';
    add.innerHTML='<input type="text" id="ti" maxlength="80" placeholder="Add a task"><button class="btn pri" id="tb">Add</button>';
    g.appendChild(add);
    if(!cfg.todos.length)g.insertAdjacentHTML('beforeend','<div class="empty">No tasks yet. Add one above.</div>');
    cfg.todos.forEach(t=>{
      const r=document.createElement('div');r.className='td'+(t.d?' d':'');
      r.innerHTML=`<i class="cb">${svg('check')}</i><span>${esc(t.t)}</span><button class="del" title="Delete">${svg('trash')}</button>`;
      r.querySelector('.cb').onclick=()=>api.setCfg({todos:cfg.todos.map(x=>x.id===t.id?{...x,d:!x.d}:x)});
      r.querySelector('.del').onclick=()=>api.setCfg({todos:cfg.todos.filter(x=>x.id!==t.id)});
      g.appendChild(r);
    });
    w.appendChild(g);
    if(cfg.todos.some(t=>t.d)){const b=document.createElement('button');b.className='btn';b.style.margin='14px 0 0 2px';b.textContent='Clear completed';
      b.onclick=()=>api.setCfg({todos:cfg.todos.filter(t=>!t.d)});w.appendChild(b)}
    setTimeout(()=>{
      const i=$('#ti'),add=()=>{const v=i.value.trim();if(v){api.setCfg({todos:[...cfg.todos,{id:uid(),t:v,d:false}]});i.value=''}};
      $('#tb').onclick=add;i.onkeydown=e=>{if(e.key==='Enter')add()};
    });
    return w;
  },
  about(){
    const w=document.createElement('div');
    const d=document.createElement('div');d.className='group about';
    d.innerHTML='<h2>Nara-Island</h2><p id="ver"></p><div class="upd"><div class="urow"><span id="uS"></span><button class="btn" id="uC">Check for updates</button><button class="btn pri" id="uI" hidden>Update now</button></div><div class="ubar" hidden><i></i></div><pre id="uN" hidden></pre></div><p>Click the island to open it. Use the tabs at the top, the dots, the arrows or the mouse wheel to change pages. The gear button opens these settings.</p><p>Right-click the tray icon to quit. Click it to open these settings.</p>';
    api.version().then(v=>{const e=$('#ver');if(e){e.dataset.v=v;renderUpd()}});
    d.querySelector('#uC').onclick=()=>api.updCheck();d.querySelector('#uI').onclick=()=>api.updInstall();
    const gt=document.createElement('div');gt.className='gt';gt.textContent='Diagnostics';
    const g=document.createElement('div');g.className='group diag';
    g.innerHTML='<pre id="dg">Loading…</pre><div class="drow"><button class="btn" id="dgR">Refresh</button><button class="btn pri" id="dgC">Copy report</button><button class="btn" id="dgO">Open log folder</button><button class="btn" id="dgT">Test notification</button><button class="btn" id="dgP">Notification access</button></div>';
    w.append(d,gt,g);
    const load=()=>api.diag().then(x=>{const t=fmtDiag(x);$('#dg').textContent=t;$('#dg')._t=t}).catch(e=>{$('#dg').textContent='Could not read diagnostics: '+e})
    setTimeout(()=>{load();$('#dgR').onclick=load;$('#dgC').onclick=()=>{const t=$('#dg')._t||$('#dg').textContent;api.copy(t);$('#dgC').textContent='Copied';setTimeout(()=>{const b=$('#dgC');if(b)b.textContent='Copy report'},1500)};$('#dgO').onclick=()=>api.openLog();$('#dgT').onclick=()=>api.notifTest();$('#dgP').onclick=()=>api.notifPerm()});
    return w;
  }
};

/* ---------- gambar halaman ---------- */
function draw(){
  drawNav();
  const s=SECTIONS.find(x=>x.id===cur);
  $('#h').textContent=s.name;
  const c=$('#c');c.innerHTML='';
  if(s.custom){c.appendChild(custom[s.custom]());return}
  s.groups.filter(gr=>!gr.if||gr.if(cfg)).forEach(gr=>{
    const wrap=document.createElement('div');
    if(gr.title){const t=document.createElement('div');t.className='gt';t.textContent=gr.title;wrap.appendChild(t)}
    if(gr.custom){wrap.appendChild(custom[gr.custom]())}
    else{
      const g=document.createElement('div');g.className='group';
      gr.rows.filter(r=>!r.if||r.if(cfg)).forEach(r=>g.appendChild(rowEl(r)));
      wrap.appendChild(g);
    }
    c.appendChild(wrap);
  });
  if(s.note){const n=document.createElement('div');n.className='note';n.textContent=s.note;c.appendChild(n)}
}

/* ---------- pembaruan ---------- */
function renderUpd(){
  const ver=$('#ver');if(!ver)return;                           // halaman About lagi nggak kebuka
  const u=upd,t=u.checkedAt?new Date(u.checkedAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'';
  ver.innerHTML='Version '+esc(ver.dataset.v||'')+(updNew()?` <span class="updtag">Update available · v${esc(u.latest)}</span>`:'');
  const st={unconfigured:'Updates are not set up yet. Put your GitHub repo in package.json (updater.repo).',
    idle:'Not checked yet.',checking:'Checking…',none:`You're up to date${t?' · checked '+t:''}.`,
    available:`Version ${u.latest} is ready to download${u.size?' ('+(u.size/1048576).toFixed(0)+' MB)':''}.`,
    downloading:`Downloading… ${Math.round((u.progress||0)*100)}%`,ready:'Restarting to finish the update…',error:u.err||'Could not check for updates.'}[u.state]||'';
  $('#uS').textContent=st;
  const C=$('#uC'),I=$('#uI'),bar=document.querySelector('.ubar'),N=$('#uN');
  C.hidden=u.state==='unconfigured'||updNew();C.disabled=u.state==='checking';C.textContent=u.state==='error'?'Try again':'Check for updates';
  I.hidden=u.state!=='available';I.textContent=u.portable?'Update now':'Open download page';
  bar.hidden=u.state!=='downloading'&&u.state!=='ready';bar.firstChild.style.width=Math.round((u.state==='ready'?1:u.progress||0)*100)+'%';
  N.hidden=u.state!=='available'||!u.notes;N.textContent=u.notes||'';
}
api.updGet().then(u=>{upd=u;drawNav();renderUpd()});
api.onUpd(u=>{upd=u;drawNav();renderUpd()});

api.getCfg().then(c=>{cfg=c;draw()});
api.onCfg(c=>{
  cfg=c;
  const a=document.activeElement;
  if(a&&a.tagName==='INPUT'&&a.type==='text')return;   // jangan ganggu pas lagi ngetik
  if(wheelDrag)return;                                  // jangan ganggu pas lagi geser color wheel
  draw();
});
