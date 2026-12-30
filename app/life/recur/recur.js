/* ===== REPEATS (Life Atlas 1.14, Sara 2026-12-30, buyer Kathrine) =====
   One rule shape for events, to-dos, chores and routine steps: {rep, days:[0-6], nn, start:'YYYY-MM-DD', skip:[dates]}
   rep: none | daily | weekdays | weekly | biweekly | monthly | days | every (every nn days)
   Events: the series lives in S.evr; real events are made in S.events for the next 180 days (id "<series>~<date>",
   ser:<series>), so every view, the calendar link and the safe sync see them as normal events.
   A day changed on its own becomes x:1 (kept as it is) and its date goes in the series' skip list. */
const kAdd=(k,n)=>{const d=pd(k);d.setDate(d.getDate()+n);return ymd(d)};
const kDiff=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
const RORD=[1,2,3,4,5,6,0];
function occ(r,k){if(!r||!r.rep||r.rep==='none'||!k)return false;const st=r.start||k;if(k<st)return false;if((r.skip||[]).includes(k))return false;
 const d=pd(k),w=d.getDay(),s=pd(st);
 switch(r.rep){case 'daily':return true;case 'weekdays':return w>0&&w<6;case 'weekly':return w===s.getDay();
  case 'biweekly':return w===s.getDay()&&Math.round(kDiff(st,k)/7)%2===0;
  case 'monthly':{const dim=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();return d.getDate()===Math.min(s.getDate(),dim)}
  case 'days':return (r.days||[]).map(Number).includes(w);
  case 'every':return kDiff(st,k)%Math.max(2,+r.nn||2)===0}return false}
function nextOcc(r,from){for(let i=0;i<400;i++){const k=kAdd(from,i);if(occ(r,k))return k}return ''}
function firstOn(r,from){const o={...r,skip:[],start:from};return nextOcc(o,from)||from}
const ordN=n=>n+(n%10===1&&n!==11?'st':n%10===2&&n!==12?'nd':n%10===3&&n!==13?'rd':'th');
function recTxt(r){if(!r||!r.rep||r.rep==='none')return 'Just once';const s=r.start?pd(r.start):TODAY;
 return ({daily:'Every day',weekdays:'Weekdays',weekly:'Every '+DOW[s.getDay()],biweekly:'Every other '+DOW[s.getDay()],monthly:'Every month on the '+ordN(s.getDate()),
  days:'Every '+RORD.filter(d=>(r.days||[]).map(Number).includes(d)).map(d=>DOW[d]).join(', ').replace(/, ([^,]*)$/,' & $1'),every:'Every '+Math.max(2,+r.nn||2)+' days'})[r.rep]||''}
const REPS=[['none','Just once'],['daily','Every day'],['weekdays','Weekdays'],['weekly','Every week'],['biweekly','Every 2 weeks'],['monthly','Every month'],['days','Pick days'],['every','Every few days']];
/* 1.15 calm: the 4 most used choices show, the rest wait under "More" (shown straight away if one of them is picked) */
const RMAIN=['none','daily','weekly','monthly'];
function rPick(r,o={}){r=r||{};const cur=r.rep||'none',list=o.list||REPS,nm=o.none||'Just once';const main=list.filter(([v])=>RMAIN.includes(v)).length>=3?RMAIN:list.slice(0,4).map(([v])=>v);const extra=list.some(([v])=>!main.includes(v));const open=!main.includes(cur);
 return `<div class="rpk${open?' rmore-on':''}" data-rpk><span class="rpkl">${o.label||'Repeats'}</span><div class="rchips">${list.map(([v,l])=>`<label class="rchip${main.includes(v)?'':' rx'}"><input type="radio" name="rrep" value="${v}" ${v===cur?'checked':''}><span>${v==='none'?nm:l}</span></label>`).join('')}${extra?`<button type="button" class="rchip rmore" data-rmore><span>More</span></button>`:''}</div>
 <div class="rdays" ${cur==='days'?'':'hidden'}>${RORD.map(d=>`<label class="rday"><input type="checkbox" name="rday" value="${d}" ${(r.days||[]).map(Number).includes(d)?'checked':''}><span>${DOW[d]}</span></label>`).join('')}</div>
 <label class="rnn" ${cur==='every'?'':'hidden'}>Every <input name="rnn" type="number" min="2" max="90" inputmode="numeric" value="${Math.max(2,+r.nn||3)}"> days</label>
 ${o.todo?`<label class="rtodo" ${cur==='none'?'hidden':''}><input type="checkbox" name="rtodo" ${r.todo?'checked':''}> Also show it in my to-do list on those days</label>`:''}</div>`}
function rRead(f){const c=f&&f.querySelector('[name=rrep]:checked');if(!c)return null;const rep=c.value;
 const days=[...f.querySelectorAll('[name=rday]:checked')].map(x=>+x.value);const nn=Math.max(2,Math.min(90,+(f.querySelector('[name=rnn]')||{}).value||3));
 const todo=!!(f.querySelector('[name=rtodo]')||{}).checked;
 if(rep==='days'&&!days.length)return {rep:'none',todo};return {rep,days:rep==='days'?days:undefined,nn:rep==='every'?nn:undefined,todo}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rmore]');if(!b)return;e.preventDefault();e.stopPropagation();const p=b.closest('[data-rpk]');p.classList.add('rmore-on');const f=p.querySelector('.rx input');f&&f.focus()},true);
document.addEventListener('change',e=>{const p=e.target.closest&&e.target.closest('[data-rpk]');if(!p||e.target.name!=='rrep')return;const v=e.target.value;
 const dd=p.querySelector('.rdays');if(dd){dd.hidden=v!=='days';if(v==='days'&&!p.querySelector('[name=rday]:checked')){const f=p.closest('form'),di=f&&f.querySelector('[name=d],[name=jd]');const w=di&&di.value?pd(di.value).getDay():TODAY.getDay();const b=p.querySelector(`[name=rday][value="${w}"]`);if(b)b.checked=true}}
 const nn=p.querySelector('.rnn');if(nn)nn.hidden=v!=='every';const td=p.querySelector('.rtodo');if(td)td.hidden=v==='none'});
function setRule(o,rr,from){['rep','days','nn','start','last'].forEach(k=>delete o[k]);if(!rr||rr.rep==='none'){delete o.skip;return}
 o.rep=rr.rep;if(rr.days)o.days=rr.days;if(rr.nn)o.nn=rr.nn;o.start=(rr.rep==='days'||rr.rep==='weekdays')?firstOn(o,from):from;o.skip=(o.skip||[]).filter(k=>k>=ymd(TODAY))}
const RH=x=>!!(x&&x.rep&&x.rep!=='none'&&!occ(x,ymd(TODAY)));
const hashS=s=>{let h=5381;for(const c of String(s))h=(h*33+c.charCodeAt(0))>>>0;return h.toString(36)};

/* ---------- events ---------- */
let RTAP=0,RMV=null;
window.addEventListener('pointerup',()=>{RTAP=Date.now()},true);
const serOf=v=>v&&v.ser&&!v.x?(S.evr||[]).find(r=>r.id===v.ser):null;
const evOk=v=>(v.id||'').split('~')[1];
function evFreeze(r,inc){const t=ymd(TODAY);S.events=S.events.filter(v=>{if(v.ser!==r.id||v.x)return true;const k=evOk(v);if(k<t||(inc&&k===t&&v.id!==inc)){v.x=1;return true}return false})}
function evSync(){if(!Array.isArray(S.evr))S.evr=[];if(!Array.isArray(S.events))S.events=[];let ch=false;
 const t=ymd(TODAY),lo=kAdd(t,-14),hi=kAdd(t,180),old=kAdd(t,-60),by={};S.evr.forEach(r=>by[r.id]=r);const have=new Set(S.events.map(v=>v.id));
 S.events=S.events.filter(v=>{if(!v.ser||v.x)return true;const r=by[v.ser],k=evOk(v);
  if(!r||!occ(r,k)||k<old){ch=true;return false}
  const moved=v.d!==k||(!r.ad&&(v.s!==r.s||v.e!==r.e));
  if(moved){if(!RMV&&Date.now()-RTAP<4000){RMV={id:v.id};setTimeout(mvAsk,30)}else if(!RMV){v.d=k;v.s=r.s;v.e=r.e;ch=true}return true}
  if(v.t!==r.t||v.c!==r.c||(v.n||'')!==(r.n||'')||!!v.ad!==!!r.ad){v.t=r.t;v.c=r.c;v.n=r.n||'';v.ad=r.ad?1:0;if(r.ad){v.s='00:00';v.e='23:59'}ch=true}return true});
 S.evr.forEach(r=>{let k=r.start>lo?r.start:lo;for(let i=0;i<400&&k<=hi;i++,k=kAdd(k,1)){if(!occ(r,k))continue;const id=r.id+'~'+k;if(have.has(id))continue;
  S.events.push({id,ser:r.id,d:k,s:r.ad?'00:00':r.s,e:r.ad?'23:59':r.e,t:r.t,c:r.c,n:r.n||'',ad:r.ad?1:0});have.add(id);ch=true}});
 return ch}
function evRegen(r){evFreeze(r);evSync()}
function mvAsk(){const v=RMV&&S.events.find(x=>x.id===RMV.id),r=serOf(v);if(!v||!r){RMV=null;return}const k=evOk(v);
 const to=(v.d!==k?wkD(v.d)+(r.ad?'':', '):'')+(r.ad?'':t12(v.s));
 modal(`<div class="in rmv"><h2>Move <span class="it">${esc(v.t)}</span>?</h2><p>Repeats: ${recTxt(r)}.</p><div class="rmvb"><button class="btn" data-rmv="one">Just ${wkD(k)}, to ${esc(to)}</button><button class="btn ghost" data-rmv="all">All repeats</button><button class="btn ghost2" data-rmv="no">Cancel</button></div></div>`)}
function shiftRule(r,delta,from){if(!delta)return;
 if(r.rep==='days'){const a=pd(from).getDay(),z=((a+delta)%7+7)%7;r.days=[...new Set((r.days||[]).map(Number).map(d=>d===a?z:d))];r.start=firstOn(r,r.start<ymd(TODAY)?ymd(TODAY):r.start);return}
 if(r.rep==='weekdays'||r.rep==='daily')return;r.start=kAdd(r.start,delta)}
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rmv]');if(!b)return;e.stopPropagation();e.preventDefault();
 const v=RMV&&S.events.find(x=>x.id===RMV.id),r=serOf(v),a=b.dataset.rmv;RMV=null;closeM();if(!v||!r){render();return}const k=evOk(v);
 if(a==='one'){change(()=>{v.x=1;r.skip=[...new Set([...(r.skip||[]),k])]},'Only '+wkD(k)+' moved')}
 else if(a==='all'){change(()=>{const delta=kDiff(k,v.d);if(!r.ad){r.s=v.s;r.e=v.e}shiftRule(r,delta,k);v.d=k;v.s=r.s;v.e=r.e;evRegen(r)},'Every repeat moved')}
 else{v.d=k;v.s=r.ad?'00:00':r.s;v.e=r.ad?'23:59':r.e;render()}},true);
/* editor: a repeat box on top, the Repeats choice under the times */
const _evEdit=evEdit;
evEdit=function(id,pre){_evEdit(id,pre);const f=$('#evf');if(!f)return;const v=id?evById(id):null;if(v&&v.src)return;const r=serOf(v);
 if(v&&v.x){const n=document.createElement('p');n.className='tiny mute rone';n.textContent='Changed for this day only. The rest of the repeats stay as they are.';f.prepend(n);return}
 const cat=[...f.childNodes].find(n=>n.nodeType===3&&/Category/.test(n.textContent));const box=document.createElement('div');box.innerHTML=rPick(r||{rep:'none'});
 f.insertBefore(box.firstElementChild,cat||f.querySelector('.evcats'));
 if(r){const k=evOk(v),sk=(r.skip||[]).filter(x=>x>=kAdd(ymd(TODAY),-14)).sort();const top=document.createElement('div');top.className='oneall';
  top.innerHTML=`<div class="oneall-t">↻ Repeats: ${recTxt(r)}. Changes below apply to <b>every</b> repeat.</div><div class="oneall-b"><button type="button" data-roa="move">Change ${wkD(k)} only</button><button type="button" data-roa="skip">Skip ${wkD(k)}</button></div>${sk.length?`<div class="oneall-s">Skipped: ${sk.map(x=>`<button type="button" data-roa="un:${x}" title="Bring it back">${wkD(x)} ✕</button>`).join('')}</div>`:''}`;
  f.prepend(top);const del=f.querySelector('[data-evdel]');if(del)del.textContent='Delete all repeats'}};
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-roa]');if(!b)return;e.stopPropagation();e.preventDefault();
 const f=$('#evf'),v=f&&evById(f.dataset.id),r=serOf(v);if(!r)return;const k=evOk(v),a=b.dataset.roa;
 if(a==='skip'){change(()=>{r.skip=[...new Set([...(r.skip||[]),k])];evSync()},wkD(k)+' skipped · tap ↶ to undo');closeM();return}
 if(a==='move'){change(()=>{v.x=1;r.skip=[...new Set([...(r.skip||[]),k])]});closeM();setTimeout(()=>{evEdit(v.id);toast('Now change the day or time for '+wkD(k)+' only')},60);return}
 if(a.startsWith('un:')){const x=a.slice(3);change(()=>{r.skip=(r.skip||[]).filter(y=>y!==x);evSync()},wkD(x)+' is back');closeM();setTimeout(()=>evEdit(v.id),60)}},true);
window.addEventListener('submit',e=>{const f=e.target;if(f.id!=='evf')return;const rr=rRead(f);const id=f.dataset.id,v=id?evById(id):null,r=serOf(v);
 if(!r&&(!rr||rr.rep==='none'))return;e.preventDefault();e.stopImmediatePropagation();const g=n=>f.querySelector(`[name=${n}]`);
 const t=g('t').value.trim();if(!t)return;let s=g('s').value||'09:00',en=g('e').value||'10:00';if(toH(en)<=toH(s))en=hm(Math.min(23.75,toH(s)+1));
 const o={t,s,e:en,c:(f.querySelector('[name=c]:checked')||{}).value||'Personal',n:g('n').value.trim(),ad:g('ad').checked?1:0};if(o.ad){o.s='00:00';o.e='23:59'}const d=g('d').value||ymd(TODAY);
 if(!r){/* new repeating event, or a one-time event that now repeats */const nr={id:'r'+uid(),...o};setRule(nr,rr,d);
  change(()=>{if(v)S.events=S.events.filter(x=>x!==v);S.evr=[...(S.evr||[]),nr];evSync()},'Repeating event added · '+recTxt(nr));closeM();return}
 const k=evOk(v);
 if(rr.rep==='none'){/* stop repeating: this day stays as a one-time event */change(()=>{evFreeze(r,v.id);S.evr=S.evr.filter(x=>x!==r);S.events=S.events.filter(x=>!(x.ser===r.id&&!x.x));S.events.push({id:uid(),...o,d})},'Saved as a one-time event');closeM();return}
 change(()=>{const delta=kDiff(k,d);Object.assign(r,o);const keep=r.skip||[];const same=rr.rep===r.rep&&String(rr.days||'')===String(r.days||'')&&(rr.nn||0)===(r.nn||0);
  if(same)shiftRule(r,delta,k);else{setRule(r,rr,d);r.skip=keep.filter(x=>x>=ymd(TODAY))}evRegen(r)},'Saved for every repeat');closeM()},true);
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-evdel]');if(!b)return;const v=evById(b.dataset.evdel),r=serOf(v);if(!r)return;e.stopPropagation();e.preventDefault();
 change(()=>{S.evr=S.evr.filter(x=>x!==r);S.events=S.events.filter(x=>!(x.ser===r.id&&!x.x))},'Every repeat deleted · tap ↶ to undo');closeM()},true);
/* Quick add: Repeats in the Event and Task forms */
const _qfields=qfields;
qfields=function(k){let h=_qfields(k);if(k==='Event')h=h.replace('<label class="fld">Place or note',rPick({rep:'none'})+'<label class="fld">Place or note');
 if(k==='Task')h=h.replace('<button class="btn">Add task</button>',rPick({rep:'none'})+'<button class="btn">Add task</button>');return h};
window.addEventListener('submit',e=>{const f=e.target;if(f.id!=='qaf')return;const k=f.dataset.k||($('#qk .on')||{}).dataset?.qk;if(k!=='Event'&&k!=='Task')return;const rr=rRead(f);if(!rr||rr.rep==='none')return;
 e.preventDefault();e.stopImmediatePropagation();const g=n=>(f.querySelector(`[name=${n}]`)||{}).value?.trim()||'';if(!g('t'))return;
 if(k==='Event'){let s=g('s')||'09:00',en=g('e')||'10:00';if(toH(en)<=toH(s))en=hm(Math.min(23.75,toH(s)+1));const nr={id:'r'+uid(),t:g('t'),s,e:en,c:g('c')||'Personal',n:g('n'),ad:0};setRule(nr,rr,g('d')||ymd(TODAY));
  change(()=>{S.evr=[...(S.evr||[]),nr];evSync()},'Repeating event added · '+recTxt(nr))}
 else{const t={id:uid(),t:g('t'),a:g('a')||'Personal',when:'later',min:15,done:false};setRule(t,rr,ymd(TODAY));change(()=>{S.tasks.push(t);taskSync()},'Repeating to-do added · '+recTxt(t))}
 closeM()},true);
/* typed: "Team meeting every Monday at 10am", "Water plants every 3 days", "Gym Mon and Thu 7am" */
function rParse(s){const L=s.toLowerCase();let rr=null,m;const dn=['sun','mon','tue','wed','thu','fri','sat'];const dRe='(sun|mon|tue|wed|thu|fri|sat)[a-z]*';
 if(m=L.match(/\bevery\s+(\d{1,2})\s+days?\b/))rr={rep:'every',nn:+m[1],m:m[0]};
 else if(m=L.match(/\b(every\s+(other|second|2nd)\s+week|every\s+(2|two)\s+weeks|biweekly|fortnightly)\b/))rr={rep:'biweekly',m:m[0]};
 else if(m=L.match(new RegExp('\\bevery\\s+(other|second|2nd)\\s+'+dRe+'\\b')))rr={rep:'biweekly',dw:dn.indexOf(m[2]),m:m[0]};
 else if(m=L.match(/\b(every\s+weekday|weekdays|every\s+work\s*day|mon(day)?\s*(-|–|to|through)\s*fri(day)?)\b/))rr={rep:'weekdays',m:m[0]};
 else if(m=L.match(/\b(every\s*day|daily|each\s+day)\b/))rr={rep:'daily',m:m[0]};
 else if(m=L.match(/\b(every\s+month|monthly)\b/))rr={rep:'monthly',m:m[0]};
 else if(m=L.match(new RegExp('\\b(every|each|on)?\\s*'+dRe+'s?((\\s*(,|&|and)\\s*'+dRe+'s?)*)\\b'))){const ds=[...m[0].matchAll(new RegExp(dRe,'g'))].map(x=>dn.indexOf(x[1]));
  if(/^(every|each)/.test(m[0].trim())||ds.length>1)rr=ds.length>1?{rep:'days',days:[...new Set(ds)],m:m[0]}:{rep:'weekly',dw:ds[0],m:m[0]}}
 if(!rr&&(m=L.match(/\b(every\s+week|weekly)\b/)))rr={rep:'weekly',m:m[0]};
 if(!rr)return null;const tm=s.match(/\b(?:at\s+)?(\d{1,2})(?::(\d\d))?\s?(am|pm)\b/i)||s.match(/\b(?:at\s+)?(\d{1,2}):(\d\d)\b/i)||s.match(/\bat\s+(\d{1,2})\b/i);let st=null;
 if(tm){let h=+tm[1];if(tm[3])h=h%12+(tm[3].toLowerCase()==='pm'?12:0);else if(h>=1&&h<=6)h+=12;if(h<24)st=String(h).padStart(2,'0')+':'+(tm[2]||'00')}
 const cut=x=>x.replace(/[-–,]+$/,'').trim();let t=s.slice(0,L.indexOf(rr.m))+' '+s.slice(L.indexOf(rr.m)+rr.m.length);if(tm)t=t.replace(tm[0],' ');t=cut(t.replace(/\s+(at|on)\s*$/i,'').replace(/\s{2,}/g,' '));
 let start=ymd(TODAY);if(rr.dw!=null)start=nextOcc({rep:'days',days:[rr.dw],start:start},start);if(/\btomorrow\b/i.test(t)){start=kAdd(ymd(TODAY),1);t=cut(t.replace(/\btomorrow\b/i,''))}
 return {rr:{rep:rr.rep,days:rr.days,nn:rr.nn},st,t:t||'Repeat',start}}
const _parseQuick=parseQuick;
parseQuick=function(s){const p=rParse(s);if(!p)return _parseQuick(s);
 if(p.st){const h=toH(p.st);const nr={id:'r'+uid(),t:p.t,s:p.st,e:hm(Math.min(23.75,h+1)),c:/meet|call|stand|sync|work|client|interview/i.test(p.t)?'Work':'Personal',n:'',ad:0};setRule(nr,p.rr,p.start);
  change(()=>{S.evr=[...(S.evr||[]),nr];evSync()},`"${p.t}" added · ${recTxt(nr)} at ${t12(p.st)}`);return}
 const t={id:uid(),t:p.t,a:'Personal',when:'later',min:15,done:false};setRule(t,p.rr,p.start);change(()=>{S.tasks.push(t);taskSync()},`"${p.t}" added · ${recTxt(t)}`)};

/* ---------- to-dos, chores, routine steps ---------- */
const LKEYS=()=>Object.keys(S.L||{}).filter(k=>/^r_|^(plants|pets|reset|am|pm)$/.test(k));
function taskSync(){let ch=false;const t=ymd(TODAY);
 (S.tasks||[]).forEach(x=>{if(!x.rep||x.rep==='none')return;if(!x.start){x.start=t;ch=true}
  let noMiss=false;if(x.ext){if(x.ext===t)return;delete x.ext;noMiss=true;ch=true}/* 1.15: "Do today" on a missed repeat keeps it on today's list for that day */
  if(occ(x,t)){if(x.last!==t){x.last=t;x.when='today';x.done=false;delete x.on;delete x.doneOn;delete x.miss;ch=true}return}
  if(!noMiss&&!x.done){const m=x.when==='today'&&x.last&&x.last<t?x.last:x.when==='later'&&x.on&&x.on<t?x.on:'';if(m&&x.miss!==m){x.miss=m;ch=true}}/* 1.15: its day went by undone */
  if(x.when!=='later'||!x.on||x.on<=t){const nx=nextOcc(x,kAdd(t,1));x.when='later';x.on=nx||undefined;x.done=false;ch=true}});
 return ch}
function listSync(){let ch=false;const t=ymd(TODAY);if(!S.L)return false;const want={};
 LKEYS().forEach(k=>(S.L[k]||[]).forEach(x=>{if(!x||!x.rep||x.rep==='none')return;if(!x.start){x.start=t;ch=true}
  if(occ(x,t)&&x.last!==t){x.last=t;if(x.done){x.done=false;ch=true}x.cd=false;ch=true}
  if(x.todo&&k!=='am'&&k!=='pm'){if(!x.tk){x.tk='ck-'+hashS(k+'|'+x.t);ch=true}
   if(x.tkm&&!(S.tasks||[]).some(y=>y.id===x.tk)){x.todo=false;delete x.tkm;ch=true;return}/* its to-do was deleted */
   want[x.tk]={k,x}}}));
 S.tasks=S.tasks||[];
 S.tasks=S.tasks.filter(tk=>{if(!tk.ck)return true;if(want[tk.id])return true;ch=true;return false});
 Object.entries(want).forEach(([id,{k,x}])=>{let tk=S.tasks.find(y=>y.id===id);
  if(!tk){tk={id,t:x.t,a:'Home',min:15,done:false,when:'later',ck:k};S.tasks.push(tk);x.tkm=1;ch=true}
  const rule={rep:x.rep,days:x.days,nn:x.nn,start:x.start,skip:x.skip};
  if(tk.t!==x.t||tk.rep!==x.rep||String(tk.days||'')!==String(x.days||'')||(tk.nn||0)!==(x.nn||0)||tk.start!==x.start||tk.ck!==k){tk.t=x.t;tk.ck=k;['rep','days','nn','start','skip'].forEach(f=>{if(rule[f]==null)delete tk[f];else tk[f]=rule[f]});delete tk.last;ch=true}
  if(tk.when==='today'&&tk.last===t){const cd=!!x.cd;if(!!tk.done!==cd){x.done=!!tk.done;x.cd=x.done;ch=true}else if(!!x.done!==cd){tk.done=!!x.done;x.cd=tk.done;ch=true}}});
 return ch}
function recSync(){let ch=false;try{ch=evSync()|listSync()|taskSync();ch=listSync()|ch}catch(err){console.warn('repeats',err)}return ch}
const _render=render;
render=function(){if(recSync())save();_render()};
/* edit sheets: tasks, chores, plants, pets, Sunday reset, routine steps */
const _tk=ANY.tk;
ANY.tk=k=>{const r=_tk(k);if(!r||!r[0])return r;const t=r[0];
 if(t.ck)return [t,r[1].replace(/<label>When<select[\s\S]*?<\/select><\/label>/,'')+`<p class="tiny mute rone">↻ ${recTxt(t)} · from your chore list. Change how often in Household.</p>`,v=>{t.t=v.t;t.a=v.a;t.min=+v.min||10;const it=(S.L[t.ck]||[]).find(x=>x.tk===t.id);if(it)it.t=v.t},()=>{const it=(S.L[t.ck]||[]).find(x=>x.tk===t.id);if(it)it.todo=false;S.tasks=S.tasks.filter(x=>x!==t)},r[4]];
 return [t,r[1].replace(/<label>When<select/,t.rep?'<label hidden>When<select':'<label>When<select')+rPick(t),v=>{const rr=rRead($('#anyf'));const was=t.rep;const wasK=[t.rep,String(t.days||''),t.nn||0].join('|');r[2](v);
  if(rr&&rr.rep!=='none'){const nowK=[rr.rep,String(rr.days||''),rr.nn||0].join('|');if(nowK!==wasK){setRule(t,rr,ymd(TODAY));delete t.last}}else if(was){setRule(t,null);t.when=v.when==='later'?'later':'today';delete t.on}},r[3],r[4]]};
const _le=ANY.le;
ANY.le=k=>{const r=_le(k);if(!r||!r[0])return r;const [l]=k.split('|'),x=r[0];if(!/^r_|^(plants|pets|reset|am|pm)$/.test(l))return r;const rout=l==='am'||l==='pm';
 const pick=rPick(x,rout?{label:'Which days',none:'Every day',list:REPS.filter(([v])=>v!=='daily')}:{label:'How often',none:'No set days',todo:true});
 return [x,r[1]+pick,v=>{const rr=rRead($('#anyf'));const wasK=[x.rep,String(x.days||''),x.nn||0].join('|');r[2](v);
  if(rr&&rr.rep!=='none'){const nowK=[rr.rep,String(rr.days||''),rr.nn||0].join('|');if(nowK!==wasK){setRule(x,rr,ymd(TODAY));delete x.last}if(!rout)x.todo=!!rr.todo}else{setRule(x,null);delete x.last;delete x.todo}},r[3],r[4]]};

window.addEventListener('submit',e=>{const f=e.target;if(f.id!=='qaf')return;const k=f.dataset.k||($('#qk .on')||{}).dataset?.qk;if(k!=='Jot')return;
 const to=(f.querySelector('[name=to]:checked')||{}).value||'brain';if(to!=='today'&&to!=='day')return;const ta=f.querySelector('[name=jt]');if(!ta)return;
 const L=(ta.value||'').split('\n').map(x=>x.trim()).filter(Boolean),rep=L.filter(x=>rParse(x)),rest=L.filter(x=>!rParse(x));if(!rep.length)return;
 rep.forEach(x=>parseQuick(x));if(rest.length){ta.value=rest.join('\n');return}e.preventDefault();e.stopImmediatePropagation();closeM()},true);
