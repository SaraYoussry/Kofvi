/* ===== EASIER PLANNING (Life Atlas 1.15, Sara 2026-12-30) =====
   Calm rule (a buyer found the planner overwhelming): show fewer choices at once, take nothing away.
   1. + opens one line: type it the way you'd say it ("Dentist Fri 3pm", "Coffee $4.50", "Gym every Mon & Thu 7am"),
      see exactly what will be saved, tap Add. The full forms (and Water, Journal, lists) are one tap away under it.
   2. Move a to-do: Today, Tomorrow, Next week, a day you pick or Someday (task sheet, + Add › To-do, and "Move" on
      to-dos from earlier days).
   3. Missed repeats: a repeating to-do whose day went by undone shows one quiet line: Do today / Skip.
   4. Repeat picker: 4 common choices, the rest under "More" (recur.js rPick). */
const QDAY='(sun(?:day)?|mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?)';
const QMONR='(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const qDi=w=>['sun','mon','tue','wed','thu','fri','sat'].indexOf(w.slice(0,3).toLowerCase());
const qMi=w=>['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].indexOf(w.slice(0,3).toLowerCase());
const qNum={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10};
const qNextMon=()=>kAdd(ymd(TODAY),((8-TODAY.getDay())%7)||7);
function qYmd(y,m,d){const x=new Date(y,m,d);return x.getMonth()===m?ymd(x):''}
/* a day in the text -> {k, m (the words matched)} */
function qWhen(s){const L=s.toLowerCase(),t=ymd(TODAY),Y=TODAY.getFullYear();let m;
 if(m=L.match(/\b(the\s+)?day\s+after\s+tomorrow\b/))return {k:kAdd(t,2),m:m[0]};
 if(m=L.match(/\b(today|tonight|this\s+(?:morning|afternoon|evening))\b/))return {k:t,m:m[0]};
 if(m=L.match(/\b(tomorrow|tmrw|tmr)\b/))return {k:kAdd(t,1),m:m[0]};
 if(m=L.match(/\byesterday\b/))return {k:kAdd(t,-1),m:m[0]};
 if(m=L.match(/\bin\s+(\d{1,2}|an?|one|two|three|four|five|six|seven|eight|nine|ten)\s+(day|week|month)s?\b/)){const n=qNum[m[1]]||+m[1];
  if(m[2]==='day')return {k:kAdd(t,n),m:m[0]};if(m[2]==='week')return {k:kAdd(t,7*n),m:m[0]};const x=new Date(TODAY);x.setMonth(x.getMonth()+n);return {k:ymd(x),m:m[0]}}
 if(m=L.match(/\bnext\s+week\b/))return {k:qNextMon(),m:m[0]};
 if(m=L.match(/\b(this\s+|next\s+)?weekend\b/)){let o=(6-TODAY.getDay()+7)%7;if(TODAY.getDay()===0)o=0;if(m[1]&&/next/.test(m[1])&&o<7)o+=7;return {k:kAdd(t,o),m:m[0]}}
 const fix=k=>k&&k<t?k.replace(/^\d{4}/,String(+k.slice(0,4)+1)):k;
 if(m=L.match(new RegExp('\\b(?:on\\s+)?'+QMONR+'\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(20\\d\\d))?\\b'))){const k=qYmd(m[3]?+m[3]:Y,qMi(m[1]),+m[2]);if(k)return {k:m[3]?k:fix(k),m:m[0]}}
 if(m=L.match(new RegExp('\\b(?:on\\s+)?(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?'+QMONR+'\\b'))){const k=qYmd(Y,qMi(m[2]),+m[1]);if(k)return {k:fix(k),m:m[0]}}
 if(m=L.match(/\b(?:on\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/)){const y=m[3]?(m[3].length===2?2000+ +m[3]:+m[3]):Y;const k=qYmd(y,+m[1]-1,+m[2]);if(k)return {k:m[3]?k:fix(k),m:m[0]}}
 if(m=L.match(/\b(?:on\s+)?the\s+(\d{1,2})(?:st|nd|rd|th)\b/)){let k=qYmd(Y,TODAY.getMonth(),+m[1]);if(!k||k<t){const x=new Date(Y,TODAY.getMonth()+1,1);k=qYmd(x.getFullYear(),x.getMonth(),+m[1])}if(k)return {k,m:m[0]}}
 if(m=L.match(new RegExp('\\b(?:on\\s+|this\\s+|(next)\\s+)?'+QDAY+'\\b'))){let o=(qDi(m[2])-TODAY.getDay()+7)%7;if(m[1]&&o===0)o=7;return {k:kAdd(t,o),m:m[0]}}
 return null}
/* a time in the text -> {s, e, m} */
function qTime(s){let m;const L=s.toLowerCase();const H=(h,mi,ap)=>{h=+h;if(ap){ap=ap[0];h=h%12+(ap==='p'?12:0)}return h+(+mi||0)/60};
 if(m=L.match(/\b(\d{1,2})(?::(\d\d))?\s?(am|pm|a\.m\.|p\.m\.)?\s?(?:-|–|to|until|till)\s?(\d{1,2})(?::(\d\d))?\s?(am|pm|a\.m\.|p\.m\.)/)){
  const e=H(m[4],m[5],m[6]);let st=H(m[1],m[2],m[3]||m[6]);if(!m[3]&&st>e)st=H(m[1],m[2],'am');if(st<24&&e<=24&&e>st)return {s:hm(st),e:hm(Math.min(23.75,e)),m:m[0]}}
 let st=null;
 if(m=L.match(/\b(?:at\s+|@\s?)?(\d{1,2})(?::(\d\d))?\s?(am|pm|a\.m\.|p\.m\.)/))st=H(m[1],m[2],m[3]);
 else if(m=L.match(/\b(?:at\s+|@\s?)?([01]?\d|2[0-3]):([0-5]\d)\b/)){st=H(m[1],m[2]);if(st>=1&&st<6)st+=12}
 else if(m=L.match(/\b(?:at|@)\s?(\d{1,2})\b(?!\s*(?:days?|weeks?|months?|min|h\b|hours?|\/))/)){let h=+m[1];if(h>=1&&h<=6)h+=12;else if(h===12)h=12;if(h<24)st=h}
 else if(m=L.match(/\b(?:at\s+)?noon\b/))st=12;
 if(st==null||st>=24)return null;let len=1,dm;const rest=L.replace(m[0],' ');
 if(dm=rest.match(/\bfor\s+(\d+(?:\.\d+)?|an?|one|two|three)\s*(h|hr|hrs|hours?|m|mins?|minutes?)\b/)){const n=qNum[dm[1]]||+dm[1];len=/^h/.test(dm[2])?n:n/60}
 return {s:hm(st),e:hm(Math.min(23.75,st+Math.max(.25,len))),m:m[0],dm:dm?dm[0]:''}}
const qCut=(s,x)=>{if(!x)return s;const i=s.toLowerCase().indexOf(x.toLowerCase());return i<0?s:s.slice(0,i)+' '+s.slice(i+x.length)};
const qTidy=s=>{s=s.replace(/\s{2,}/g,' ').trim();for(let i=0;i<3;i++)s=s.replace(/^(?:on|at|by|for|from|to|in|this|next|-|–|,)\s+/i,'').replace(/\s+(?:on|at|by|for|from|to|in|this|next|the|-|–|,|starting)$/i,'').replace(/^[-–,:\s]+|[-–,:\s]+$/g,'');return s?s[0].toUpperCase()+s.slice(1):s};
const QWORK=/\b(meet(ing)?|call|stand-?up|sync|work|client|interview|1:1|one on one|review|presentation|office|deadline|shift)\b/i;
const QHEALTH=/\b(doctor|dr\.?|dentist|gym|yoga|pilates|therapy|therapist|physio|run|workout|appointment|checkup|check-up|vet|hospital|clinic|massage)\b/i;
const QSOCIAL=/\b(dinner with|drinks|party|brunch|coffee with|lunch with|date night|date with|birthday|wedding|concert|movie)\b/i;
const QFAM=/\b(parents?|teacher|mom|mum|dad|kids?|school|family|grandma|grandpa|nana|son|daughter|pickup|pick up)\b/i;
const QHOME=/\b(clean|laundry|plumber|electrician|repair|fix|groceries|grocery|dishes|vacuum|bins|trash|garden|mow)\b/i;
function qArea(t){return QFAM.test(t)?'Family':QWORK.test(t)?'Work':QHEALTH.test(t)?'Health':QSOCIAL.test(t)?'Social':QHOME.test(t)?'Home':'Personal'}
function qSpendCat(t){const cats=(S.cats||[]).map(c=>c.n);const L=t.toLowerCase();const hit=cats.find(c=>L.includes(c.toLowerCase()));if(hit)return hit;
 const by=re=>cats.find(c=>re.test(c));const k=[[/\b(coffee|latte|lunch|dinner|breakfast|brunch|cafe|café|restaurant|takeout|take-out|pizza|sushi|burger|bar|drinks)\b/,/dining|eat|food|restaurant|coffee/i],
  [/\b(grocer|groceries|supermarket|market|milk|bread)\b/,/grocer|food/i],[/\b(uber|lyft|taxi|cab|gas|fuel|petrol|bus|train|metro|subway|parking|toll)\b/,/transport|car|travel|gas/i],
  [/\b(clothes|shoes|amazon|target|shop|shopping|dress)\b/,/shop/i],[/\b(movie|cinema|concert|game|tickets?|netflix|spotify)\b/,/fun|entertain|subscri/i],
  [/\b(nails|hair|spa|skincare|makeup|massage|facial)\b/,/self|beauty|care/i],[/\b(rent|mortgage)\b/,/rent|housing|mortgage/i],[/\b(electric|water bill|internet|phone bill|utilities)\b/,/bill|utilit/i]];
 for(const [w,c] of k)if(w.test(L)){const x=by(c);if(x)return x}
 return by(/^other|misc/i)||cats[0]||'Other'}
/* one line -> what it will become (nothing is saved here) */
function qParse(line){line=line.replace(new RegExp('\\b('+QDAY+'s?|tomorrow|today)\\s+(night|morning|evening|afternoon)\\b','i'),'$1');let s=' '+line.trim()+' ';if(!line.trim())return null;let m;const t0=ymd(TODAY);
 if(m=s.match(/(?:[$€£]\s?(\d+(?:[.,]\d{1,2})?)|\b(\d+(?:\.\d{1,2})?)\s?(?:dollars|bucks|usd)\b)/i)){const a=parseFloat((m[1]||m[2]).replace(',','.'));if(a>0){let r=qCut(s,m[0]);const w=qWhen(r);let d=t0;if(w&&w.k<=t0){d=w.k;r=qCut(r,w.m)}
  const t=qTidy(r.replace(/\b(spent|paid|for)\b/gi,' '))||'Spending';return {kind:'spend',t,a,c:qSpendCat(line),d}}}
 if(/\b(someday|some day|sometime|one day|later)\s*$/i.test(s.trim())){return {kind:'todo',t:qTidy(s.replace(/\b(someday|some day|sometime|one day|later)\s*$/i,'')),a:qArea(s),d:'',some:1}}
 const tm=qTime(s);if(tm){s=qCut(s,tm.m);if(tm.dm)s=qCut(s,tm.dm)}
 const rp=rParse(s);if(rp){let t=' '+rp.t+' ',start=rp.start;const w=qWhen(t);if(w&&w.k>=t0){t=qCut(t,w.m);start=w.k}
  t=qTidy(t)||'Repeat';
  if(tm)return {kind:'rev',t,s:tm.s,e:tm.e,c:qArea(line),rr:rp.rr,start};return {kind:'rtodo',t,a:qArea(line),rr:rp.rr,start}}
 const w=qWhen(s);let d='';if(w){d=w.k;s=qCut(s,w.m)}
 const t=qTidy(s)||(tm?'Event':'');if(!t)return null;
 if(tm)return {kind:'event',t,d:d||t0,s:tm.s,e:tm.e,c:qArea(line)};
 const mm=line.match(/\b(\d+(?:\.\d)?)\s*(hours?|hrs?|h|minutes?|mins?)\b/i);const min=mm?Math.round(/^h/i.test(mm[2])?+mm[1]*60:+mm[1]):0;
 return {kind:'todo',t,a:qArea(line),d:d&&d<t0?t0:d,min:min>0&&min<=600?min:0}}
const qDL=k=>{if(!k)return 'Someday';const t=ymd(TODAY);if(k===t)return 'Today';if(k===kAdd(t,1))return 'Tomorrow';if(k===kAdd(t,-1))return 'Yesterday';const d=pd(k);return d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})};
const qFrom=k=>{const t=ymd(TODAY);return k===t?'starting today':k===kAdd(t,1)?'starting tomorrow':'starting '+qDL(k)};
const qTR=(s,e)=>{const a=t12(s),b=t12(e);const pa=a.slice(-2),pb=b.slice(-2);return (pa===pb?a.slice(0,-3):a)+' – '+b};
function qRule(x){const o={...x.rr,start:x.start};if(o.rep==='days'||o.rep==='weekdays')o.start=firstOn(o,x.start||ymd(TODAY));return o}
function qDesc(x){switch(x.kind){
 case 'spend':return ['Spending',`${usd(x.a)} · ${esc(x.t)}`,`${esc(x.c)} · ${qDL(x.d)}`];
 case 'event':return ['Event',esc(x.t),`${qDL(x.d)} · ${qTR(x.s,x.e)} · ${x.c}`];
 case 'rev':{const r=qRule(x);return ['Repeating event',esc(x.t),`${recTxt(r)} · ${qTR(x.s,x.e)} · ${qFrom(nextOcc(r,r.start)||r.start)}`]}
 case 'rtodo':{const r=qRule(x);return ['Repeating to-do',esc(x.t),`${recTxt(r)} · ${qFrom(nextOcc(r,r.start||ymd(TODAY))||r.start)}`]}
 default:return ['To-do',esc(x.t),(x.some?'Someday':!x.d||x.d===ymd(TODAY)?'Today':qDL(x.d))+(x.min?' · '+(x.min>=60&&x.min%30===0?x.min/60+' h':x.min+' min'):'')]}}
function qMake(x){const t0=ymd(TODAY);switch(x.kind){
 case 'spend':S.tx.push({id:uid(),d:x.d,n:x.t,c:x.c,a:x.a});break;
 case 'event':S.events.push({id:uid(),d:x.d,s:x.s,e:x.e,t:x.t,c:x.c,n:''});break;
 case 'rev':{const nr={id:'r'+uid(),t:x.t,s:x.s,e:x.e,c:x.c,n:'',ad:0};setRule(nr,x.rr,x.start||t0);S.evr=[...(S.evr||[]),nr];break}
 case 'rtodo':{const k={id:uid(),t:x.t,a:x.a,when:'later',min:15,done:false};setRule(k,x.rr,x.start||t0);S.tasks.push(k);break}
 default:{const k={id:uid(),t:x.t,a:x.a,min:x.min||15,done:false};if(x.some)k.when='later';else if(x.d&&x.d>t0){k.when='later';k.on=x.d}else k.when='today';S.tasks.push(k)}}}
function qSaved(L){if(L.length>1)return `Added ${L.length} things`;const x=L[0];return ({spend:`Logged ${usd(x.a)}`,event:`"${x.t}" is on ${qDL(x.d)}`,rev:`"${x.t}" repeats · ${recTxt(qRule(x))}`,rtodo:`"${x.t}" repeats · ${recTxt(qRule(x))}`})[x.kind]||(x.some?`"${x.t}" saved for someday`:!x.d||x.d===ymd(TODAY)?`"${x.t}" added to today`:`"${x.t}" lands on ${qDL(x.d)}`)}
/* ---------- the calm Add sheet ---------- */
const QEX=['Dentist Fri 3pm','Coffee $4.50','Gym every Mon & Thu 7am'];
function qOne(pre){modal(`<div class="in qone"><h2>Add <span class="it">something</span></h2><p class="qhint">Type it the way you'd say it. You'll see where it goes before it's saved.</p>
 <form id="qof" autocomplete="off"><textarea id="qot" rows="1" enterkeyhint="done" placeholder="e.g. Dentist Fri 3pm" aria-label="What do you want to add?">${esc(pre||'')}</textarea><div id="qop" aria-live="polite"></div><button class="btn" id="qob" disabled>Add</button></form>
 <div class="qmore"><span class="tiny mute">Or open</span><button type="button" data-qf="Task">To-do</button><button type="button" data-qf="Event">Event</button><button type="button" data-qf="Spending">Spending</button><button type="button" data-qmx aria-expanded="false">More</button></div>
 <div class="qmore qmx" hidden><button type="button" data-qf="Jot">Brain dump &amp; lists</button><button type="button" data-qf="Journal">Journal</button><button type="button" data-qf="Water">Water</button></div></div>`);
 qPrev();setTimeout(()=>{const a=$('#qot');if(a){a.focus();a.setSelectionRange(a.value.length,a.value.length)}},60)}
function qLines(){const a=$('#qot');return a?a.value.split('\n').map(x=>x.trim()).filter(Boolean):[]}
function qPrev(){const a=$('#qot'),p=$('#qop'),b=$('#qob');if(!a||!p)return;a.style.height='auto';a.style.height=Math.min(160,a.scrollHeight)+'px';const L=qLines();
 if(!L.length){p.innerHTML=`<div class="qtry"><span class="tiny mute">Try</span>${QEX.map(x=>`<button type="button" data-qex="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;b.disabled=true;b.textContent='Add';return}
 const X=L.map(qParse).filter(Boolean);p.innerHTML=X.map((x,i)=>{const [k,h,sub]=qDesc(x);return `<div class="qrow"><div class="qtx"><span class="qk qk-${x.kind}">${k}</span><b>${h}</b><small>${sub}</small></div>${X.length===1?`<button type="button" class="qch" data-qch="${i}">Change</button>`:''}</div>`}).join('');
 b.disabled=!X.length;b.textContent=X.length>1?`Add ${X.length} things`:'Add'}
document.addEventListener('input',e=>{if(e.target.id==='qot')qPrev()});
document.addEventListener('keydown',e=>{if(e.target.id==='qot'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();const f=$('#qof');if(f&&qLines().length)f.requestSubmit()}});
window.addEventListener('submit',e=>{if(e.target.id!=='qof')return;e.preventDefault();e.stopImmediatePropagation();const X=qLines().map(qParse).filter(Boolean);if(!X.length)return;
 closeM();change(()=>{X.forEach(qMake);evSync();taskSync()},qSaved(X))},true);
const QFT={Task:'Add a <span class="it">to-do</span>',Event:'Add an <span class="it">event</span>',Spending:'Log <span class="it">spending</span>',Jot:'Brain dump <span class="it">&amp; lists</span>',Water:'Add <span class="it">water</span>',Journal:'Today\'s <span class="it">journal</span>'};
function qForm(k,x){_qadd(k);const box=$('#mbox .in');if(box){const h=box.querySelector('h2'),pp=box.querySelector('h2+p');if(h&&QFT[k])h.innerHTML=QFT[k];if(pp)pp.remove()}if(box&&!box.querySelector('.qback'))box.insertAdjacentHTML('afterbegin','<button type="button" class="qback" data-qback>‹ Back to quick add</button>');$('#mbox').classList.add('qform');
 if(!x)return;const f=$('#qaf');if(!f)return;const set=(n,v)=>{const i=f.querySelector(`[name=${n}]`);if(i&&v!=null){i.value=v;i.dispatchEvent(new Event('change',{bubbles:true}))}};
 set('t',x.t);if(k==='Event'){set('d',x.d||x.start);set('s',x.s);set('e',x.e);set('c',x.c)}if(k==='Task'){set('a',x.a);set('w',x.some?'later':x.d&&x.d>ymd(TODAY)?'date':'today');if(x.d)set('wd',x.d)}
 if(k==='Spending'){set('a',String(x.a));set('c',x.c)}
 if(x.rr){const r=f.querySelector(`[name=rrep][value="${x.rr.rep}"]`);if(r){const pk=r.closest('[data-rpk]');pk&&pk.classList.add('rmore-on');r.checked=true;r.dispatchEvent(new Event('change',{bubbles:true}))}
  if(x.rr.days)f.querySelectorAll('[name=rday]').forEach(c=>c.checked=x.rr.days.includes(+c.value));if(x.rr.nn)set('rnn',x.rr.nn);if(k==='Event'&&x.start)set('d',x.start)}}
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-qex],[data-qch],[data-qf],[data-qmx],[data-qback]');if(!b||!b.closest('#mbox'))return;e.stopPropagation();const d=b.dataset;
 if(d.qex!=null){const a=$('#qot');a.value=d.qex;qPrev();a.focus();return}
 if(d.qmx!=null){const m=$('.qmx');m.hidden=!m.hidden;b.setAttribute('aria-expanded',String(!m.hidden));b.classList.toggle('on',!m.hidden);return}
 if(d.qback!=null){$('#mbox').classList.remove('qform');qOne('');return}
 if(d.qf){qForm(d.qf);return}
 if(d.qch!=null){const x=qParse(qLines()[0]||'');if(!x)return;qForm(x.kind==='spend'?'Spending':x.kind==='event'||x.kind==='rev'?'Event':'Task',x)}},true);
const _qadd=qadd;
qadd=function(kind){if(!kind||kind==='Jot'){qOne();return}qForm(kind)};
/* ---------- When: Today, Tomorrow, Next week, a day, Someday ---------- */
function qWhenSel(cur,on,o={}){const t=ymd(TODAY);let v=cur==='overdue'?'overdue':cur==='later'?(on?(on===kAdd(t,1)?'tomorrow':on===qNextMon()?'nextweek':'date'):'later'):'today';
 const opts=[['today','Today'],['tomorrow','Tomorrow'],['nextweek','Next week'],['date','Pick a day…'],['later','Someday'],...(cur==='overdue'?[['overdue','Carried over']]:[])];
 return `<label${o.hide?' hidden':''}>When<select name="${o.name||'when'}" data-qws>${opts.map(([a,b])=>`<option value="${a}" ${a===v?'selected':''}>${b}</option>`).join('')}</select></label><label class="qwd"${v==='date'?'':' hidden'}>Day<input type="date" name="wd" min="${t}" value="${on||kAdd(t,2)}"></label>`}
function qApplyWhen(k,w,wd){const t=ymd(TODAY);delete k.on;
 if(w==='tomorrow'){k.when='later';k.on=kAdd(t,1)}else if(w==='nextweek'){k.when='later';k.on=qNextMon()}
 else if(w==='date'){if(wd&&wd>t){k.when='later';k.on=wd}else k.when='today'}else if(w==='later'||w==='overdue')k.when=w;else k.when='today'}
const qWhenMsg=k=>k.when==='today'?'Moved to today':k.when==='later'?(k.on?'Moved to '+qDL(k.on):'Saved for someday'):'Saved';
document.addEventListener('change',e=>{const s=e.target;if(!s.matches||!s.matches('[data-qws]'))return;const l=s.closest('form')&&s.closest('form').querySelector('.qwd');if(l)l.hidden=s.value!=='date'});
const _qfields2=qfields;
qfields=function(k){let h=_qfields2(k);if(k==='Task')h=h.replace(/<label class="fld">When<select name="w">[\s\S]*?<\/select><\/label>/,qWhenSel('today','',{name:'w'}).replace('<label','<label class="fld"').replace('<label class="qwd"','<label class="fld qwd"'));return h};
window.addEventListener('submit',e=>{const f=e.target;if(f.id!=='qaf'||(f.dataset.k||'')!=='Task')return;const g=n=>((f.querySelector(`[name=${n}]`)||{}).value||'').trim();
 const rr=rRead(f);if(rr&&rr.rep!=='none')return;/* repeats.js saves repeating ones */
 e.preventDefault();e.stopImmediatePropagation();if(!g('t'))return;const k={id:uid(),t:g('t'),a:g('a')||'Personal',min:15,done:false};qApplyWhen(k,g('w'),g('wd'));
 change(()=>S.tasks.push(k),k.when==='today'?'Task added':k.on?`Lands in your to-dos on ${qDL(k.on)}`:'Saved for someday');closeM()},true);
const _tk2=ANY.tk;
ANY.tk=id=>{const r=_tk2(id);if(!r||!r[0])return r;const t=r[0];
 const html=r[1].replace(/<label( hidden)?>When<select name="when">[\s\S]*?<\/select><\/label>/,(m0,hid)=>qWhenSel(t.when,t.on,{hide:!!hid}));
 return [t,html,v=>{const pw=t.when,po=t.on;r[2](v);if(t.ck)return;if(t.rep){if(!['today','later','overdue'].includes(t.when)){t.when=pw;if(po)t.on=po;else delete t.on}return}qApplyWhen(t,v.when,v.wd);delete t.miss;delete t.ext},r[3],r[4]]};
function qMove(id){const k=(S.tasks||[]).find(x=>x.id===id);if(!k)return;const t=ymd(TODAY);
 modal(`<div class="in qmv"><h2>Move <span class="it">${esc(k.t)}</span></h2><div class="qmvb">${[['today','Today',qDL(t).replace('Today',pd(t).toLocaleDateString('en-US',{weekday:'long'}))],['tomorrow','Tomorrow',pd(kAdd(t,1)).toLocaleDateString('en-US',{weekday:'long'})],['nextweek','Next week','Mon, '+wkD(qNextMon())],['later','Someday','No date']].map(([v,a,b])=>`<button type="button" data-qmv="${v}" data-id="${id}"><b>${a}</b><small>${b}</small></button>`).join('')}</div>
 <form id="qmvf" data-id="${id}" class="qmvd"><label>Or pick a day<input type="date" name="wd" min="${t}" value="${kAdd(t,2)}"></label><button class="btn sm">Move</button></form></div>`);setTimeout(()=>{const a=document.activeElement;if(a&&a.name==='wd')a.blur()},70)}
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-qmove],[data-qmv]');if(!b)return;e.preventDefault();e.stopPropagation();
 if(b.dataset.qmove){qMove(b.dataset.qmove);return}const k=S.tasks.find(x=>x.id===b.dataset.id);if(!k)return;closeM();const c={...k};qApplyWhen(c,b.dataset.qmv);change(()=>{qApplyWhen(k,b.dataset.qmv);delete k.miss},qWhenMsg(c))},true);
window.addEventListener('submit',e=>{const f=e.target;if(f.id!=='qmvf')return;e.preventDefault();e.stopImmediatePropagation();const k=S.tasks.find(x=>x.id===f.dataset.id);if(!k)return;const wd=f.wd.value;closeM();const c={...k};qApplyWhen(c,'date',wd);change(()=>{qApplyWhen(k,'date',wd);delete k.miss},qWhenMsg(c))},true);
/* ---------- missed repeats ---------- */
function missHTML(){const M=(S.tasks||[]).filter(x=>x.miss&&x.rep&&!x.done&&!(x.ext===ymd(TODAY))&&!(x.ck&&((S.L||{})[x.ck]||[]).some(y=>y.tk===x.id&&y.done)));if(!M.length)return '';
 return `<div class="qmiss">${M.map(x=>`<div class="qmr"><span><b>${esc(x.t)}</b><small>Missed ${x.miss===kAdd(ymd(TODAY),-1)?'yesterday':qDL(x.miss).replace(/^(\w+),.*/,'$1')}${x.miss<kAdd(ymd(TODAY),-6)?', '+wkD(x.miss):''} · next ${qDL(x.on||nextOcc(x,kAdd(ymd(TODAY),1)))}</small></span><button type="button" data-qmiss="do" data-id="${x.id}">Do today</button><button type="button" data-qmiss="skip" data-id="${x.id}">Skip</button></div>`).join('')}</div>`}
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-qmiss]');if(!b)return;e.preventDefault();e.stopPropagation();const k=S.tasks.find(x=>x.id===b.dataset.id);if(!k)return;
 if(b.dataset.qmiss==='skip'){change(()=>{delete k.miss},'Skipped. See you next time.');return}
 change(()=>{k.ext=ymd(TODAY);k.last=ymd(TODAY);k.when='today';k.done=false;delete k.miss},`"${k.t}" is on today's list`)},true);
const _modal=modal;
modal=function(h){$('#mbox').classList.remove('qform');_modal(h)};
