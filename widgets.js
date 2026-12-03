// Widget island: logika murni (jadwal sholat, fase bulan, dll) + pembuat HTML.
// Nggak nyentuh DOM, jadi bisa dipakai island.js dan settings.js, dan bisa dites lewat node.
const WG=(()=>{
const SYN=29.530588853;
const pad=n=>String(n).padStart(2,'0'),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const hhmm=d=>pad(d.getHours())+':'+pad(d.getMinutes());
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());

/* ---------- daftar widget & kota ---------- */
const LIST=[ // [id, nama, ikon, warna tile di settings]
  ['week','This week','cal','#ff453a'],['prayer','Next prayer','crescent','#14a89a'],
  ['water','Water','drop','#0a84ff'],['focus','Focus today','timer','#7d5cff'],
  ['world','World clock','globe','#5e5ce6'],['battery','Battery','battery','#30d158'],
  ['moon','Moon','half','#8e8e93'],['countdown','Countdown','hourglass','#ff9f0a']];
const CITIES=[['Asia/Jakarta','Jakarta'],['Asia/Tokyo','Tokyo'],['Europe/London','London'],['America/New_York','New York'],
  ['America/Los_Angeles','Los Angeles'],['Europe/Paris','Paris'],['Asia/Dubai','Dubai'],['Asia/Singapore','Singapore'],
  ['Australia/Sydney','Sydney'],['Asia/Seoul','Seoul'],['Asia/Riyadh','Mecca'],['Europe/Istanbul','Istanbul']];
const PCITIES=[['jakarta','Jakarta',-6.2088,106.8456],['bogor','Bogor',-6.5950,106.8166],['bandung','Bandung',-6.9175,107.6191],
  ['semarang','Semarang',-6.9667,110.4167],['yogyakarta','Yogyakarta',-7.7956,110.3695],['surabaya','Surabaya',-7.2575,112.7521],
  ['denpasar','Denpasar',-8.6705,115.2126],['medan','Medan',3.5952,98.6722],['palembang','Palembang',-2.9761,104.7754],
  ['makassar','Makassar',-5.1477,119.4327]];

/* ---------- jadwal sholat (hitung offline, gaya Kemenag RI: Subuh 20°, Isya 18°, ihtiyat +2 menit) ---------- */
const D=Math.PI/180,sin=a=>Math.sin(a*D),cos=a=>Math.cos(a*D),tan=a=>Math.tan(a*D),
  asin=x=>Math.asin(x)/D,acos=x=>Math.acos(x)/D,atan2=(y,x)=>Math.atan2(y,x)/D,acot=x=>Math.atan(1/x)/D;
const fixA=a=>a-360*Math.floor(a/360),fixH=h=>h-24*Math.floor(h/24);
function julian(y,m,d){if(m<=2){y-=1;m+=12}const A=Math.floor(y/100),B=2-A+Math.floor(A/4);
  return Math.floor(365.25*(y+4716))+Math.floor(30.6001*(m+1))+d+B-1524.5}
function sunPos(jd){
  const d=jd-2451545,g=fixA(357.529+0.98560028*d),q=fixA(280.459+0.98564736*d),
    L=fixA(q+1.915*sin(g)+0.020*sin(2*g)),e=23.439-0.00000036*d,RA=fixH(atan2(cos(e)*sin(L),cos(L))/15);
  return{decl:asin(sin(e)*sin(L)),eqt:q/15-RA};
}
const PT_CACHE=new Map();                              // v0.5.4: hasil sama sepanjang hari -> hitung sekali (objek hasil nggak boleh diubah pemanggil)
function prayerTimes(date,lat,lng){
  const key=date.getFullYear()+'-'+date.getMonth()+'-'+date.getDate()+'|'+lat+'|'+lng,hit=PT_CACHE.get(key);
  if(hit)return hit;
  const r=prayerTimesCalc(date,lat,lng);
  if(PT_CACHE.size>12)PT_CACHE.delete(PT_CACHE.keys().next().value);
  PT_CACHE.set(key,r);return r;
}
function prayerTimesCalc(date,lat,lng){
  const y=date.getFullYear(),m=date.getMonth(),dd=date.getDate(),tz=-new Date(y,m,dd,12).getTimezoneOffset()/60;
  const sp=sunPos(julian(y,m+1,dd)-lng/360+0.5),decl=sp.decl,noon=12+tz-lng/15-sp.eqt;
  const T=a=>{const c=(-sin(a)-sin(decl)*sin(lat))/(cos(decl)*cos(lat));return Math.abs(c)>1?NaN:acos(c)/15};
  const A=f=>{const c=(sin(acot(f+tan(Math.abs(lat-decl))))-sin(decl)*sin(lat))/(cos(decl)*cos(lat));return Math.abs(c)>1?NaN:acos(c)/15};
  const base=new Date(y,m,dd).getTime();
  const at=(h,ih)=>new Date(base+Math.ceil(h*60+ih)*60000);   // ihtiyat lalu dibulatkan ke atas ke menit
  return{fajr:at(noon-T(20),2),sunrise:at(noon-T(0.833),-2),dhuhr:at(noon,2),asr:at(noon+A(1),2),maghrib:at(noon+T(0.833),2),isha:at(noon+T(18),2)};
}
function nextPrayer(now,cityId){
  const c=PCITIES.find(x=>x[0]===cityId)||PCITIES[0],t=prayerTimes(now,c[2],c[3]),seq=['fajr','dhuhr','asr','maghrib','isha'];
  const y=now.getFullYear(),m=now.getMonth(),d=now.getDate();
  for(let i=0;i<5;i++)if(t[seq[i]]>now){
    const prev=i?t[seq[i-1]]:prayerTimes(new Date(y,m,d-1),c[2],c[3]).isha;
    return{key:seq[i],at:t[seq[i]],prev,tomorrow:false,city:c[1]};
  }
  return{key:'fajr',at:prayerTimes(new Date(y,m,d+1),c[2],c[3]).fajr,prev:t.isha,tomorrow:true,city:c[1]};
}

/* ---------- fase bulan ---------- */
function moon(d){
  const age=(((d.getTime()-Date.UTC(2000,0,6,18,14))/864e5)%SYN+SYN)%SYN;
  return{age,ill:(1-Math.cos(2*Math.PI*age/SYN))/2,idx:Math.floor(age/SYN*8+.5)%8,full:(SYN/2-age+SYN)%SYN};
}
function moonSvg(m){
  const k=Math.cos(2*Math.PI*m.age/SYN),rx=(17*Math.abs(k)).toFixed(2),wax=m.age<SYN/2,cres=k>0;
  return `<svg class="wmo" viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="#2b2b31"/>`
    +`<path d="M20 3A17 17 0 0 ${wax?1:0} 20 37A${rx} 17 0 0 ${wax===cres?0:1} 20 3z" fill="#f3efe2"/></svg>`;
}

/* ---------- v0.5.4: waktu di zona lain tanpa membuat Intl.DateTimeFormat baru tiap render ---------- */
const TZF=new Map();
// sama persis dengan date.toLocaleString('en-US',{timeZone:z}) (z kosong = zona lokal)
const tzStr=(d,z)=>{
  let f=TZF.get(z||'');
  if(!f){f=new Intl.DateTimeFormat('en-US',z?{timeZone:z,year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'}:{year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'});TZF.set(z||'',f)}
  return f.format(d);
};

/* ---------- teks ---------- */
const T={
 id:{week:'Minggu ini',prayer:'Sholat berikutnya',water:'Air minum',focus:'Fokus hari ini',world:'Jam dunia',battery:'Baterai',moon:'Bulan',countdown:'Hitung mundur',
  allDone:'Semua tugas selesai',noTasks:'Belum ada tugas',left:n=>n+' tugas tersisa',fajr:'Subuh',sunrise:'Terbit',dhuhr:'Dzuhur',asr:'Ashar',maghrib:'Maghrib',isha:'Isya',
  in:'dalam',h:'j',m:'mnt',tomorrow:'besok',min:'mnt',sessions:'sesi',charging:'Mengisi',onBat:'Pakai baterai',plugged:'Tersambung',noBat:'Tanpa baterai',leftT:'tersisa',
  phases:['Bulan Baru','Sabit Awal','Kuartal Awal','Cembung Awal','Purnama','Cembung Akhir','Kuartal Akhir','Sabit Akhir'],lit:'terang',
  fullIn:n=>n<1?'Purnama malam ini':'Purnama '+n+' hari lagi',days:'hari',passed:'Sudah lewat',newYear:'Tahun Baru',today:'Hari ini',lang:'id-ID'},
 en:{week:'This week',prayer:'Next prayer',water:'Water',focus:'Focus today',world:'World clock',battery:'Battery',moon:'Moon',countdown:'Countdown',
  allDone:'All done today',noTasks:'No tasks yet',left:n=>n+(n===1?' task left':' tasks left'),fajr:'Fajr',sunrise:'Sunrise',dhuhr:'Dhuhr',asr:'Asr',maghrib:'Maghrib',isha:'Isha',
  in:'in',h:'h',m:'min',tomorrow:'tomorrow',min:'min',sessions:'sessions',charging:'Charging',onBat:'On battery',plugged:'Plugged in',noBat:'No battery',leftT:'left',
  phases:['New Moon','Waxing Crescent','First Quarter','Waxing Gibbous','Full Moon','Waning Gibbous','Last Quarter','Waning Crescent'],lit:'lit',
  fullIn:n=>n<1?'Full moon tonight':'Full moon in '+n+' d',days:'days',passed:'Passed',newYear:'New Year',today:'Today',lang:'en-GB'}
};
const head=t=>`<div class="wgt">${esc(t)}</div>`;
const hm=(min,t)=>{min=Math.max(0,Math.round(min));const h=Math.floor(min/60),m=min%60;return(h?h+' '+t.h+' ':'')+m+' '+t.m};

/* ---------- pembuat HTML tiap widget ---------- */
// x = {cfg, sys, now, ml, plog, hist, todos}
const R={
 week(x,t){
  const d=x.now,ws=x.cfg.weekStart,st=new Date(d.getFullYear(),d.getMonth(),d.getDate()-((d.getDay()-ws+7)%7));
  let days='';
  for(let i=0;i<7;i++){
    const dd=new Date(st.getFullYear(),st.getMonth(),st.getDate()+i),td=ymd(dd)===ymd(d);
    days+=`<div class="wd${td?' td':''}${dd.getDay()===0||dd.getDay()===6?' we':''}"><small>${dd.toLocaleDateString(t.lang,{weekday:'narrow'})}</small><b>${dd.getDate()}</b></div>`;
  }
  const n=x.todos.length,left=x.todos.filter(v=>!v.d).length;
  return head(t.week)+`<div class="wweek">${days}</div><div class="wsub"><i class="dot${left?' o':''}"></i>${n?(left?t.left(left):t.allDone):t.noTasks}</div>`;
 },
 prayer(x,t){
  const p=nextPrayer(x.now,x.cfg.prayer.city),c=PCITIES.find(z=>z[0]===x.cfg.prayer.city)||PCITIES[0],day=prayerTimes(x.now,c[2],c[3]);
  const seq=['fajr','dhuhr','asr','maghrib','isha'],names=seq.map(k=>t[k]),start=day.fajr.getTime(),end=day.isha.getTime();
  const pos=v=>{const q=clamp((v-start)/Math.max(1,end-start),0,1),xx=14+192*q,yy=69-47*Math.sin(Math.PI*q);return [xx,yy]};
  const nowPos=pos(x.now.getTime()),markers=seq.map((k,i)=>{const z=pos(day[k].getTime());return `<circle class="prayer-spot" cx="${z[0].toFixed(1)}" cy="${z[1].toFixed(1)}" r="2.5"/><text class="prayer-label" x="${z[0].toFixed(1)}" y="88" text-anchor="middle">${names[i]}</text>`}).join('');
  const mins=Math.max(0,(p.at-x.now)/60000);
  return head(t.prayer)+`<div class="prayer-visual"><svg viewBox="0 0 220 94" aria-label="${esc(t.prayer)}"><path class="prayer-arc" d="M14 69 Q110 -25 206 69"/>${markers}<circle class="prayer-glow" cx="${nowPos[0].toFixed(1)}" cy="${nowPos[1].toFixed(1)}" r="10"/></svg></div><div class="wrow"><b>${t[p.key]} · ${hhmm(p.at)}</b><span class="ac">${t.in} ${hm(mins,t)}</span></div><div class="wsub">${esc(p.city)}${p.tomorrow?' · '+t.tomorrow:''}</div>`;
 },
 water(x,t){
  const g=x.cfg.water.goal,f=Math.round(clamp(x.ml/g,0,1)*8);
  return head(t.water)+`<div class="wbig g">${x.ml}<small> / ${g} ml</small></div><div class="wsegs">${Array.from({length:8},(_,i)=>`<i${i<f?' class="f"':''}></i>`).join('')}</div>`;
 },
 focus(x,t){
  const vals=[];for(let i=6;i>=0;i--){const d=new Date(x.now.getFullYear(),x.now.getMonth(),x.now.getDate()-i);vals.push(x.hist[ymd(d)]||0)}
  const mx=Math.max(60,...vals);
  return head(t.focus)+`<div class="wbig g">${x.plog.min}<small> ${t.min}</small></div><div class="wsub">${x.plog.sessions} ${t.sessions}</div>`
    +`<div class="wbars">${vals.map((v,i)=>`<i class="${i===6?'t':v?'f':''}" style="height:${Math.max(14,v/mx*100)}%"></i>`).join('')}</div>`;
 },
 world(x,t){
  const nm=z=>(CITIES.find(c=>c[0]===z)||[z,z])[1],loc=new Date(tzStr(x.now));
  const row=(z,i)=>{
    let tm='--:--',df='';
    try{
      const there=new Date(tzStr(x.now,z)),diff=Math.round((there-loc)/60000);
      tm=pad(there.getHours())+':'+pad(there.getMinutes());
      df=diff===0?'':(diff>0?'+':'−')+(Math.abs(diff)/60).toFixed(Math.abs(diff)%60?1:0).replace('.0','')+' '+t.h;
    }catch{}
    return `<div class="wc"><div><b><i class="d${i}"></i>${esc(nm(z))}</b><small>${df||'&nbsp;'}</small></div><span>${tm}</span></div>`;
  };
  return head(t.world)+row(x.cfg.world.a,0)+row(x.cfg.world.b,1);
 },
 battery(x,t){
  const b=x.sys&&x.sys.bat;
  if(!b||!b.has)return head(t.battery)+`<div class="wbig g s">${t.plugged}</div><div class="wsub">${t.noBat}</div>`;
  const low=b.pct<=20&&!b.chg;
  return head(t.battery)+`<div class="wbat"><span class="wbr" style="--lv:${b.pct};--bc:${low?'var(--r)':'var(--g)'}"></span><div>`
    +`<div class="wbig g">${b.pct}%</div><div class="wsub">${b.chg?t.charging:t.onBat}${b.min>0?' · '+hm(b.min,t)+' '+t.leftT:''}</div></div></div>`;
 },
 moon(x,t){
  const m=moon(x.now);
  return head(t.moon)+`<div class="wmoon">${moonSvg(m)}<div><div class="wbig g s">${t.phases[m.idx]}</div>`
    +`<div class="wsub">${Math.round(m.ill*100)}% ${t.lit}</div><div class="wsub">${t.fullIn(Math.round(m.full))}</div></div></div>`;
 },
 countdown(x,t){
  const n=x.now,t0=new Date(n.getFullYear(),n.getMonth(),n.getDate());
  let tg=null;const s=x.cfg.countdown.date;
  if(/^\d{4}-\d{2}-\d{2}$/.test(s||'')){const [y,m,d]=s.split('-').map(Number);tg=new Date(y,m-1,d)}
  if(!tg||isNaN(tg))tg=new Date(n.getFullYear()+1,0,1);
  const days=Math.round((tg-t0)/864e5),name=x.cfg.countdown.name||t.newYear;
  return head(t.countdown)+`<div class="wbig g">${days<0?'–':days}<small> ${days<0?t.passed:t.days}</small></div>`
    +`<div class="wsub">${esc(name)}</div><div class="wsub">${tg.toLocaleDateString(t.lang,{day:'numeric',month:'short',year:'numeric'})}</div>`;
 }
};
/* ---------- V0.5.3: kartu ringkas buat Home: [judul, keterangan] ---------- */
const CARDS=['focus','task','water','week','prayer','focusDay','world','battery','moon','countdown','none'];
const C={
 week(x,t){const n=x.todos.length,left=x.todos.filter(v=>!v.d).length;return [t.week,n?(left?t.left(left):t.allDone):t.noTasks]},
 prayer(x,t){const p=nextPrayer(x.now,x.cfg.prayer.city);return [t[p.key]+' · '+hhmm(p.at),t.in+' '+hm((p.at-x.now)/60000,t)+' · '+p.city]},
 focusDay(x,t){return [t.focus,x.plog.min+' '+t.min+' · '+x.plog.sessions+' '+t.sessions]},
 world(x,t){
  const nm=z=>(CITIES.find(c=>c[0]===z)||[z,z])[1],at=z=>{try{const d=new Date(tzStr(x.now,z));return pad(d.getHours())+':'+pad(d.getMinutes())}catch{return '--:--'}};
  return [nm(x.cfg.world.a)+' · '+at(x.cfg.world.a),nm(x.cfg.world.b)+' · '+at(x.cfg.world.b)];
 },
 battery(x,t){const b=x.sys&&x.sys.bat;if(!b||!b.has)return [t.battery,t.noBat];return [b.pct+'%',(b.chg?t.charging:t.onBat)+(b.min>0?' · '+hm(b.min,t)+' '+t.leftT:'')]},
 moon(x,t){const m=moon(x.now);return [t.phases[m.idx],Math.round(m.ill*100)+'% '+t.lit]},
 countdown(x,t){
  const n=x.now,t0=new Date(n.getFullYear(),n.getMonth(),n.getDate());let tg=null;const s=x.cfg.countdown.date;
  if(/^\d{4}-\d{2}-\d{2}$/.test(s||'')){const [y,m,d]=s.split('-').map(Number);tg=new Date(y,m-1,d)}
  if(!tg||isNaN(tg))tg=new Date(n.getFullYear()+1,0,1);
  const days=Math.round((tg-t0)/864e5);return [days<0?t.passed:days+' '+t.days,x.cfg.countdown.name||t.newYear];
 }
};
const card=(id,x)=>{const t=T[x.cfg.lang]||T.id;return C[id]?C[id](x,t):['','']};
const cardName=(id,lang)=>{const t=T[lang]||T.id;return id==='focusDay'?t.focus:t[id]||id};

const render=(id,x)=>{const t=T[x.cfg.lang]||T.id;return R[id]?R[id](x,t):''};

return{LIST,CITIES,PCITIES,CARDS,render,card,cardName,prayerTimes,nextPrayer,moon,SYN};
})();
if(typeof module!=='undefined')module.exports=WG;
