/* ===== LIFE ATLAS CALENDAR SYNC (Sara 2026-12-10, same as the ADHD planner's 1.2):
   1) bring calendars in: paste a Google / Outlook / Apple calendar link; events land in S.events with src:<calendar id>,
      refresh on open (45 min) and every 30 min. Read on the server by calendar_fetch (browsers can't read other sites).
   2) planner in my calendar: a private link (life_calendar_feed) that Google, Apple and Outlook subscribe to.
   Lives inside the cloud script, so KSB/KUSER/KGRANT are in scope. ===== */
(function(){
const LI=(k,s=18,w=2)=>{const P={check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',plus:'<path d="M12 5v14M5 12h14"/>',cal:'<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',csin:'<path d="M12 4v10M7.5 9.5L12 14l4.5-4.5"/><path d="M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/>',csout:'<path d="M12 15V5M7.5 9.5L12 5l4.5 4.5"/><path d="M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/>'};return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${P[k]||''}</svg>`};
const CS=()=>{if(!S.cal||typeof S.cal!=="object")S.cal={};if(!Array.isArray(S.cal.subs))S.cal.subs=[];if(!S.cal.feed||typeof S.cal.feed!=="object")S.cal.feed={events:true,bills:true};return S.cal};
const cloudOn=()=>{try{return !!(KCLOUD&&KSB&&KUSER&&KGRANT)}catch(e){return false}};
const isDemo=/[?&]demo\b/.test(location.search);
const PAST=14,AHEAD=180,MAXEV=600;
const iso=d=>ymd(d);
const WIN={"Eastern Standard Time":"America/New_York","Central Standard Time":"America/Chicago","Mountain Standard Time":"America/Denver","US Mountain Standard Time":"America/Phoenix","Pacific Standard Time":"America/Los_Angeles","Alaskan Standard Time":"America/Anchorage","Hawaiian Standard Time":"Pacific/Honolulu","Atlantic Standard Time":"America/Halifax","GMT Standard Time":"Europe/London","W. Europe Standard Time":"Europe/Berlin","Romance Standard Time":"Europe/Paris","Central Europe Standard Time":"Europe/Budapest","Egypt Standard Time":"Africa/Cairo","E. Europe Standard Time":"Europe/Bucharest","Arabian Standard Time":"Asia/Dubai","Arab Standard Time":"Asia/Riyadh","India Standard Time":"Asia/Kolkata","China Standard Time":"Asia/Shanghai","Tokyo Standard Time":"Asia/Tokyo","AUS Eastern Standard Time":"Australia/Sydney","Canada Central Standard Time":"America/Regina","UTC":"UTC"};
function zoneOK(z){try{new Intl.DateTimeFormat("en-US",{timeZone:z});return true}catch(e){return false}}
function zoneOff(z,ms){/* minutes the zone is ahead of UTC at that moment */
 const f=new Intl.DateTimeFormat("en-US",{timeZone:z,hourCycle:"h23",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit"});
 const p={};f.formatToParts(new Date(ms)).forEach(x=>p[x.type]=x.value);
 return (Date.UTC(+p.year,+p.month-1,+p.day,+p.hour%24,+p.minute,+p.second)-ms)/6e4}
/* wall-clock parts (y,mo,d,h,mi) in zone -> JS Date (this device's time) */
function toLocal(w,zone){
 if(zone==="Z"){return new Date(Date.UTC(w.y,w.mo,w.d,w.h,w.mi))}
 if(zone&&zoneOK(zone)){const g=Date.UTC(w.y,w.mo,w.d,w.h,w.mi);let o=zoneOff(zone,g);let u=g-o*6e4;const o2=zoneOff(zone,u);if(o2!==o)u=g-o2*6e4;return new Date(u)}
 return new Date(w.y,w.mo,w.d,w.h,w.mi)}
function unesc(v){return v.replace(/\\n/gi," ").replace(/\\([,;\\])/g,"$1").trim()}
function prop(lines,name){/* first property line -> {v,params} */
 for(const l of lines){const m=l.match(/^([A-Z-]+)((?:;[^:]*)?):(.*)$/i);if(m&&m[1].toUpperCase()===name){const ps={};m[2].split(";").slice(1).forEach(x=>{const [k,...r]=x.split("=");ps[k.toUpperCase()]=r.join("=").replace(/^"|"$/g,"")});return {v:m[3],p:ps}}}return null}
function props(lines,name){return lines.map(l=>l.match(/^([A-Z-]+)((?:;[^:]*)?):(.*)$/i)).filter(m=>m&&m[1].toUpperCase()===name).map(m=>{const ps={};m[2].split(";").slice(1).forEach(x=>{const [k,...r]=x.split("=");ps[k.toUpperCase()]=r.join("=").replace(/^"|"$/g,"")});return {v:m[3],p:ps}})}
function dtOf(pr){/* -> {w,zone,allDay} */
 if(!pr)return null;const v=pr.v.trim();const m=v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/);if(!m)return null;
 const w={y:+m[1],mo:+m[2]-1,d:+m[3],h:+(m[4]||0),mi:+(m[5]||0)};
 const allDay=!m[4]||pr.p.VALUE==="DATE";let zone=m[7]?"Z":(pr.p.TZID||"");
 if(zone&&zone!=="Z"){zone=zone.replace(/^\/+/,"");if(!zoneOK(zone))zone=WIN[zone]||WIN[zone.replace(/^.*\//,"")]||""}
 return {w,zone,allDay}}
function durMs(v){const m=(v||"").match(/^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);if(!m)return null;
 return (((+(m[2]||0)*7+ +(m[3]||0))*24+ +(m[4]||0))*60+ +(m[5]||0))*6e4+ +(m[6]||0)*1e3}
const DAYS=["SU","MO","TU","WE","TH","FR","SA"];
const dayKey=w=>w.y*10000+w.mo*100+w.d;
/* every start (wall clock in the event's zone) of a repeating event, up to `until` (a wall-clock date) */
function expand(st,rule,stop){
 const R={};rule.split(";").forEach(x=>{const [k,v]=x.split("=");if(k)R[k.toUpperCase()]=v||""});
 const F=R.FREQ,I=Math.max(1,+R.INTERVAL||1),COUNT=R.COUNT?+R.COUNT:Infinity;
 let UNT=null;if(R.UNTIL){const u=dtOf({v:R.UNTIL,p:{}});if(u)UNT=dayKey(u.w)}
 const BYDAY=(R.BYDAY||"").split(",").filter(Boolean).map(x=>{const m=x.match(/^([+-]?\d+)?([A-Z]{2})$/i);return m?{n:m[1]?+m[1]:0,d:DAYS.indexOf(m[2].toUpperCase())}:null}).filter(Boolean);
 const BYMD=(R.BYMONTHDAY||"").split(",").filter(Boolean).map(Number),BYMO=(R.BYMONTH||"").split(",").filter(Boolean).map(n=>+n-1);
 const s0=new Date(Date.UTC(st.y,st.mo,st.d)),out=[];let n=0;
 const mondayOf=t=>{const x=new Date(t);x.setUTCDate(x.getUTCDate()-((x.getUTCDay()+6)%7));return x};const wk0=mondayOf(s0);
 for(let k=0;k<40000;k++){const c=new Date(s0);c.setUTCDate(c.getUTCDate()+k);
  const y=c.getUTCFullYear(),mo=c.getUTCMonth(),d=c.getUTCDate(),wd=c.getUTCDay(),key=y*10000+mo*100+d;
  if(key>stop||(UNT&&key>UNT)||n>=COUNT)break;
  const dim=new Date(Date.UTC(y,mo+1,0)).getUTCDate(),nth=Math.floor((d-1)/7)+1,nthBack=-(Math.floor((dim-d)/7)+1);
  const dayHit=b=>b.d===wd&&(!b.n||b.n===nth||b.n===nthBack);
  let ok=false;
  if(F==="DAILY"){ok=k%I===0&&(!BYDAY.length||BYDAY.some(dayHit))&&(!BYMO.length||BYMO.includes(mo))}
  else if(F==="WEEKLY"){const wk=Math.round((mondayOf(c)-wk0)/(7*864e5));ok=wk%I===0&&(BYDAY.length?BYDAY.some(b=>b.d===wd):wd===s0.getUTCDay())}
  else if(F==="MONTHLY"){const mn=(y-st.y)*12+(mo-st.mo);ok=mn%I===0&&(BYMD.length?BYMD.some(x=>x===d||(x<0&&dim+x+1===d)):BYDAY.length?BYDAY.some(dayHit):d===st.d)}
  else if(F==="YEARLY"){const yn=y-st.y;ok=yn%I===0&&(BYMO.length?BYMO.includes(mo):mo===st.mo)&&(BYMD.length?BYMD.includes(d):BYDAY.length?BYDAY.some(dayHit):d===st.d)}
  else{ok=k===0}
  if(k===0&&!ok){/* DTSTART always counts as the first one */ok=true}
  if(ok){n++;out.push({y,mo,d,h:st.h,mi:st.mi})}
  if(out.length>MAXEV*4)break}
 return out}
/* text -> [{t, allDay, start:Date, end:Date}] inside the window */
function readICS(text){
 const lines=String(text||"").replace(/\r\n?/g,"\n").replace(/\n[ \t]/g,"").split("\n");
 const evs=[];let cur=null,depth=0;
 lines.forEach(l=>{const u=l.toUpperCase();
  if(u==="BEGIN:VEVENT"){cur=[];depth=0;return}
  if(!cur)return;
  if(u.startsWith("BEGIN:")){depth++;return}if(u.startsWith("END:")&&u!=="END:VEVENT"){depth--;return}
  if(u==="END:VEVENT"){evs.push(cur);cur=null;return}
  if(depth===0)cur.push(l)});
 const from=new Date(TODAY);from.setDate(from.getDate()-PAST);const to=new Date(TODAY);to.setDate(to.getDate()+AHEAD);
 const stopKey=(()=>{const x=new Date(to);x.setDate(x.getDate()+2);return x.getFullYear()*10000+x.getMonth()*100+x.getDate()})();
 const overrides={},base=[];
 evs.forEach(L=>{const rid=prop(L,"RECURRENCE-ID");const uid=(prop(L,"UID")||{v:""}).v;if(rid){const r=dtOf(rid);if(r)(overrides[uid]=overrides[uid]||{})[dayKey(r.w)]=L}else base.push(L)});
 const out=[];
 const push=(L,st,durms,allDay,zone)=>{
  if((prop(L,"STATUS")||{v:""}).v.toUpperCase()==="CANCELLED")return;
  const t=unesc((prop(L,"SUMMARY")||{v:"Busy"}).v)||"Busy";
  let s,e;if(allDay){s=new Date(st.y,st.mo,st.d);e=new Date(s.getTime()+Math.max(864e5,durms||864e5))}else{s=toLocal(st,zone);e=new Date(s.getTime()+(durms==null?36e5:durms))}
  if(e<from||s>to)return;out.push({t,allDay,start:s,end:e})};
 const one=L=>{const ds=dtOf(prop(L,"DTSTART"));if(!ds)return null;const de=dtOf(prop(L,"DTEND"));const du=prop(L,"DURATION");
  let ms=null;if(de){if(ds.allDay)ms=new Date(de.w.y,de.w.mo,de.w.d)-new Date(ds.w.y,ds.w.mo,ds.w.d);else ms=toLocal(de.w,de.zone||ds.zone)-toLocal(ds.w,ds.zone)}else if(du)ms=durMs(du.v);
  if(ms!=null&&ms<0)ms=null;return {ds,ms}};
 base.forEach(L=>{const o=one(L);if(!o)return;const {ds,ms}=o;const uid=(prop(L,"UID")||{v:""}).v;const rr=prop(L,"RRULE");
  if(!rr){push(L,ds.w,ms,ds.allDay,ds.zone);return}
  const ex=new Set();props(L,"EXDATE").forEach(p=>p.v.split(",").forEach(v=>{const x=dtOf({v,p:p.p});if(x)ex.add(dayKey(x.w))}));
  const ov=overrides[uid]||{};
  expand(ds.w,rr.v,stopKey).forEach(w=>{const k=dayKey(w);if(ex.has(k))return;
   if(ov[k]){const oo=one(ov[k]);if(oo)push(ov[k],oo.ds.w,oo.ms,oo.ds.allDay,oo.ds.zone);return}
   push(L,w,ms,ds.allDay,ds.zone)})});
 /* moved single instances whose original day is outside the expansion still count */
 out.sort((a,b)=>a.start-b.start);return out.slice(0,MAXEV)}


const hm=d=>String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
/* events -> S.events. Timed: one per day. All-day: one all-day event per day (multi-day ones repeat each day, max 14). */
function toItems(list,src,name){const out=[];let n=0;
 list.forEach(ev=>{
  if(ev.allDay){const days=Math.min(14,Math.max(1,Math.round((ev.end-ev.start)/864e5)));
   for(let i=0;i<days;i++){const d=new Date(ev.start);d.setDate(d.getDate()+i);out.push({id:src+"-"+(n++),d:iso(d),s:"00:00",e:"23:59",ad:1,t:ev.t,c:"Synced",n:name,src})}return}
  const s=ev.start;let e=ev.end;const end=new Date(s);end.setHours(23,59,0,0);if(e>end)e=end;if(e<=s)e=new Date(s.getTime()+30*6e4);
  out.push({id:src+"-"+(n++),d:iso(s),s:hm(s),e:hm(e)<=hm(s)?"23:59":hm(e),t:ev.t,c:"Synced",n:name,src})});
 return out}
function replaceSrc(src,items){S.events=S.events.filter(e=>e.src!==src).concat(items||[])}
let busy={};
async function fetchText(url){if(!cloudOn())throw new Error("signin");const {data,error}=await KSB.rpc("calendar_fetch",{p_url:url});if(error)throw new Error(error.message||"fetch");return String(data||"")}
async function syncOne(sub,quiet){if(busy[sub.id])return;busy[sub.id]=1;sub.err="";draw();
 try{const txt=await fetchText(sub.url);const items=toItems(readICS(txt),sub.id,sub.name);replaceSrc(sub.id,items);sub.last=Date.now();sub.n=items.length;sub.err="";
  save();render();if(!quiet)toast(sub.n?sub.n+" events from "+sub.name+" are in your planner":"Linked. "+sub.name+" has no events in the next 6 months")}
 catch(e){sub.err=friendly(String(e.message||e),{prov:/google/.test(sub.url)?"google":/icloud/.test(sub.url)?"apple":/outlook|office/.test(sub.url)?"outlook":"",pub:/\/public\/basic\.ics/.test(sub.url)});save();if(!quiet)toast("Couldn't bring in "+sub.name+". "+sub.err)}
 finally{delete busy[sub.id];draw()}}
function syncDue(){if(!cloudOn())return;CS().subs.forEach(s=>{if(!s.last||Date.now()-s.last>45*6e4)syncOne(s,true)})}
window.addEventListener("focus",()=>setTimeout(syncDue,800));
document.addEventListener("visibilitychange",()=>{if(!document.hidden)setTimeout(syncDue,800)});
setInterval(syncDue,30*6e4);
{let tries=0;const t=setInterval(()=>{tries++;if(cloudOn()){clearInterval(t);syncDue()}else if(tries>60)clearInterval(t)},1500)}
{try{const c=CS(),z=Intl.DateTimeFormat().resolvedOptions().timeZone;if(z&&c.tz!==z){c.tz=z;setTimeout(()=>{try{save()}catch(e){}},3000)}}catch(e){}}
let feedErr="";
async function feedTok(fresh){if(!cloudOn())throw new Error("signin");const {data,error}=await KSB.rpc("calendar_feed_link",{p_new:!!fresh});
 if(error){feedErr=/function .* does not exist|schema cache/i.test(error.message||"")?"The calendar link isn't switched on yet.":"Couldn't make your link. Try again.";throw error}
 feedErr="";CS().feedTok=String(data);save();return data}
function feedURL(){const t=CS().feedTok;if(!t)return "";const cfg=window.KOFVI_CONFIG||{};return cfg.supabaseUrl+"/rest/v1/rpc/life_calendar_feed?t="+t+"&apikey="+encodeURIComponent(cfg.supabaseKey)}
const webcal=u=>u.replace(/^https:/,"webcal:");
const FEEDS=[["events","Calendar events"],["bills","Bill due dates"]];
const PROV={
 google:{n:"Google Calendar",open:["Open Google Calendar settings","https://calendar.google.com/calendar/r/settings"],steps:[
  "On a computer, open <b>Google Calendar › Settings</b> (button below).",
  "On the left, under <b>Settings for my calendars</b>, click the calendar you want.",
  "Scroll down to <b>Integrate calendar</b>.",
  "You'll see several links there. Copy the <b>last</b> one, <b>Secret address in iCal format</b>: click the eye, then copy. It has <b>private-</b> in it. (The “Public address” above it won't work.)"]},
 outlook:{n:"Outlook",open:["Open Outlook calendar settings","https://outlook.live.com/calendar/0/options/calendar/SharedCalendars"],steps:[
  "Open <b>Outlook on the web › Settings › Calendar › Shared calendars</b> (button below).",
  "Under <b>Publish a calendar</b>, pick your calendar and <b>Can view all details</b>.",
  "Press <b>Publish</b>.",
  "Copy the <b>ICS</b> link (not the HTML one)."]},
 apple:{n:"Apple Calendar",steps:[
  "On iPhone or iPad, open the <b>Calendar</b> app and tap <b>Calendars</b> at the bottom.",
  "Tap the <b>ⓘ</b> next to the calendar you want.",
  "Turn on <b>Public Calendar</b>.",
  "Tap <b>Share Link…</b> › <b>Copy</b>. (On a Mac: right-click the calendar › Share Calendar › tick Public Calendar › copy the link.)"]},
 booking:{n:"Booking app",steps:[
  "In your booking app (Goldie, GlossGenius and others), turn on its <b>Google Calendar</b> or <b>Apple Calendar</b> sync.",
  "Your appointments now land in that calendar (Goldie makes its own calendar called “Goldie”).",
  "Pick <b>Google</b> or <b>Apple</b> above and link that calendar. New bookings then reach your planner too."]}};
let TAB="in",PICK="",LERR="",LOK=null,SENT="";
function rel(ms){if(!ms)return "not yet";const m=Math.round((Date.now()-ms)/6e4);return m<1?"just now":m<60?m+" min ago":m<1440?Math.round(m/60)+" h ago":Math.round(m/1440)+" days ago"}
/* catch the usual wrong pastes before asking the server */
function checkLink(raw){let u=String(raw||"").trim().replace(/^webcals?:\/\//i,"https://").replace(/^http:\/\//i,"https://");
 if(!u)return {err:"Paste your calendar link first."};
 if(!/^https:\/\/[^\s/]+\.[^\s/]+/.test(u))return {err:"That isn't a full link. It should start with https:// or webcal://"};
 let x;try{x=new URL(u)}catch(e){return {err:"That isn't a full link. Copy it again."}}
 const h=x.hostname.toLowerCase(),path=x.pathname;
 if(/(^|\.)google\.com$/.test(h)){
  if(/\/public\/basic\.ics$/i.test(path))return {err:"That's the Public address. Scroll a little further down in Integrate calendar and copy the last link, “Secret address in iCal format” (it has private- in it)."};
  if(/\/calendar\/ical\/.+\.ics$/i.test(path))return {url:u,prov:"google"};
  return {err:"That's the address of the Google Calendar page, not the calendar link. In Settings › your calendar › Integrate calendar, copy “Secret address in iCal format”."}}
 if(/(^|\.)(outlook\.live\.com|outlook\.office365\.com|outlook\.office\.com)$/.test(h)){
  if(/\/calendar\.html$/i.test(path)){u=u.replace(/\/calendar\.html(\?|$)/i,"/calendar.ics$1");return {url:u,prov:"outlook"}}
  if(/\.ics$/i.test(path))return {url:u,prov:"outlook"};
  return {err:"That's the address of the Outlook page, not the calendar link. In Settings › Calendar › Shared calendars › Publish a calendar, copy the ICS link."}}
 if(/(^|\.)icloud\.com$/.test(h)){
  if(/\/published\//.test(path))return {url:u,prov:"apple"};
  return {err:"That's an iCloud page or invite link. In the Calendar app, turn on Public Calendar for that calendar and copy its Share Link."}}
 return {url:u,prov:""}}
function friendly(m,chk){m=String(m||"");
 if(/function .* does not exist|schema cache/i.test(m))return "Calendar links aren't switched on yet.";
 if(/signin|Sign in/i.test(m))return "Sign in to link your calendars.";
 if(/error (401|403|404|410)/.test(m))return chk&&chk.pub?"This is your calendar's public address, and the calendar isn't public, so Google refused it. Copy “Secret address in iCal format” instead (it has “private-” in it).":chk&&chk.prov==="apple"?"Apple said no. Check Public Calendar is still on, and copy the Share Link again.":chk&&chk.prov==="outlook"?"Outlook said no. Check the calendar is still published, and copy the ICS link again.":"That calendar said no. Copy the link again, the whole thing.";
 if(/not a calendar file/i.test(m))return "That link opens a web page, not a calendar. Follow the steps above to copy the calendar's iCal (.ics) link.";
 if(/too big/i.test(m))return "That calendar is too big to bring in.";
 if(/timed? ?out|timeout|resolve|connect/i.test(m))return "That calendar didn't answer. Check the link, or try again in a minute.";
 return m.replace(/^.*?:\s*/,"").slice(0,140)}
const step=(n,t,body)=>`<div class="csstep"><span class="csn">${n}</span><div class="grow"><b class="cst">${t}</b>${body}</div></div>`;
function tabIn(c,on){const P=PROV[PICK];
 if(LOK)return `<div class="csdone" role="status"><span class="csdoneic">${LI("check",30,3)}</span><h3>${esc(LOK.name)} is linked</h3><p>${LOK.n?`<b>${LOK.n} events</b> are now in Planning and on Home, each with a small sync mark. They update by themselves whenever you open the planner.`:"There are no events in the next 6 months yet. New ones will show up by themselves."}</p><button class="btn" data-cs="seecal">See my calendar</button><button class="cslinkbtn" data-cs="another">Link another calendar</button></div>`;
 return `${c.subs.length?`<div class="cslist">${c.subs.map(s=>`<div class="csit"><i class="csdot"></i><div class="grow"><b>${esc(s.name)}</b><small>${busy[s.id]?"Bringing in events…":s.err?`<span class="cserr">${esc(s.err)}</span>`:(s.n||0)+((s.n===1)?" event":" events")+" · updated "+rel(s.last)}</small></div><button class="btn ghost sm" data-cs="sync:${s.id}" ${busy[s.id]?"disabled":""}>Refresh</button><button class="csx" data-cs="del:${s.id}" aria-label="Remove ${esc(s.name)}">${LI("x",14)}</button></div>`).join("")}</div><p class="cssub">Add another calendar:</p>`:`<p class="wnlead">Your Google, Outlook or Apple events show up in Planning and on Home, and update by themselves.</p>`}
 ${step(1,"Which calendar do you use?",`<div class="cspick">${Object.entries(PROV).map(([k,v])=>`<button class="cspb" data-cs="pick:${k}" aria-pressed="${PICK===k}">${v.n}</button>`).join("")}</div>`)}
 ${P?step(2,PICK==="booking"?"Send your bookings to a calendar":"Copy its private calendar link",`<ol class="csol">${P.steps.map(t=>`<li>${t}</li>`).join("")}</ol>${PICK==="google"?`<figure class="csshot"><img src="__GSHOT__" alt="Google Calendar: the Secret address in iCal format box, with the eye and copy buttons circled" width="700" height="97"><figcaption>Look for this box at the bottom. Click the eye, then the copy button.</figcaption></figure>`:""}${P.open?`<a class="btn ghost sm" href="${P.open[1]}" target="_blank" rel="noopener">${P.open[0]} ↗</a>`:""}`):""}
 ${P&&PICK!=="booking"?step(3,"Paste it here",on?`<form class="csform" data-csform><input name="u" type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="${PICK==="google"?"https://calendar.google.com/calendar/ical/…/private-…/basic.ics":PICK==="outlook"?"https://outlook.live.com/owa/calendar/…/calendar.ics":"webcal://p…-caldav.icloud.com/published/2/…"}" aria-label="Calendar link">${LERR?`<p class="csmsg" role="alert">${esc(LERR)}</p>`:""}<button class="btn" type="submit">${LI("plus",15,2.5)} Link this calendar</button></form><p class="cssmall">This link is private, like a password. Change these events in ${esc(P.n)}: the planner shows them and keeps them up to date.</p>`:`<div class="csnote">${isDemo?"This is the demo. In your own planner you paste your link here.":"Sign in to link your calendars."}</div>`):""}`}
function tabOut(c,on){
 if(!on)return `<p class="wnlead">Your events and bill due dates show up in Google, Outlook or Apple Calendar.</p><div class="csnote">${isDemo?"This is the demo. In your own planner you can add it to your calendar app here.":"Sign in to add your planner to your calendar."}</div>`;
 if(!c.feedTok)return `<div class="csnote">${feedErr?esc(feedErr)+` <button class="btn ghost sm" data-cs="feed">Try again</button>`:"Getting your private link ready…"}</div>`;
 const u=feedURL();
 return `<p class="wnlead">Your events and bill due dates show up in your calendar app and stay up to date.</p>
 ${SENT?`<div class="csdone" role="status"><span class="csdoneic">${LI("check",30,3)}</span><h3>Almost done</h3><p>${SENT==="apple"?"Your Calendar app opened. Tap <b>Subscribe</b> (then OK).":`${SENT==="google"?"Google Calendar":"Outlook"} opened in a new tab. Press <b>Add</b> there.`} “My Life Atlas” then appears in your calendar list.</p><button class="btn" data-cs="close">Done</button><button class="cslinkbtn" data-cs="sent:">It didn't open? Try again</button></div>`:""}
 ${SENT?"":step(1,"Tap your calendar app",`<div class="csbtns"><a class="btn" data-cs="sent:google" href="https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal(u))}" target="_blank" rel="noopener">Google Calendar</a><a class="btn" data-cs="sent:apple" href="${esc(webcal(u))}">Apple Calendar</a><a class="btn" data-cs="sent:outlook" href="https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(u)}&name=${encodeURIComponent("My Life Atlas")}" target="_blank" rel="noopener">Outlook</a></div><p class="cssmall">Google: do this once on a computer, then it shows on your phone too.</p>`)}
 ${SENT?"":step(2,"Say yes to subscribe",`<p class="cssmall cs0">Your calendar asks to add “My Life Atlas”. Confirm, and you're done. Changes reach your calendar app when it next checks: Apple about every hour, Google and Outlook every few hours.</p>`)}
 ${SENT?"":`<details class="csmore"><summary>What shows up</summary><div class="csinc">${FEEDS.map(([k,n])=>`<label><input type="checkbox" data-csf="${k}" ${c.feed[k]!==false?"checked":""}> ${n}</label>`).join("")}</div></details>
 <details class="csmore"><summary>Another app, or work Outlook?</summary><p class="cssmall cs0">Copy this link and add it as a calendar “from URL” or “Subscribe from web”.</p><div class="cslink"><input readonly value="${esc(u)}" aria-label="Your private calendar link" onclick="this.select()"><button class="btn ghost sm" data-cs="copy">Copy</button></div><p class="cssmall">Keep it private. Shared it by mistake? <button class="cslinkbtn" data-cs="newlink">Make a new link</button> (the old one stops working).</p></details>`}`}
function draw(){const w=document.getElementById("csWrap");if(!w||w.hidden)return;const c=CS();const on=cloudOn();
 const keep=(w.querySelector("input[name=u]")||{}).value||"";
 w.innerHTML=`<div class="csbox" role="dialog" aria-modal="true" aria-labelledby="csT"><button class="csclose" data-cs="close" aria-label="Close">${LI("x",18,2.4)}</button>
 <div class="cskick">${LI("cal",15,2.2)} Calendar sync</div>
 <h2 id="csT">Your calendars, <em>together</em></h2>
 <div class="cstabs" role="tablist"><button role="tab" data-cs="tab:in" aria-selected="${TAB==="in"}">${LI("csin",16,2.2)} <span>Bring calendars in</span></button><button role="tab" data-cs="tab:out" aria-selected="${TAB==="out"}">${LI("csout",16,2.2)} <span>Planner in my calendar</span></button></div>
 <div class="cspanel" role="tabpanel">${TAB==="in"?tabIn(c,on):tabOut(c,on)}</div></div>`;
 const f=w.querySelector("input[name=u]");if(f&&keep)f.value=keep}
function open(tab){let w=document.getElementById("csWrap");if(!w){w=document.createElement("div");w.id="csWrap";document.body.appendChild(w)}if(tab)TAB=tab;LERR="";LOK=null;SENT="";w.hidden=false;draw();if(cloudOn()&&!CS().feedTok)feedTok().then(draw,()=>{})}
function close(){const w=document.getElementById("csWrap");if(w){w.hidden=true;w.innerHTML=""}}
window.kofviCalSync=open;
document.addEventListener("click",e=>{if(e.target.id==="csWrap"){close();return}
 const b=e.target.closest("[data-cs]");if(!b)return;const [a,id]=b.dataset.cs.split(":");
 if(a==="open"){e.preventDefault();open()}
 else if(a==="close")close();
 else if(a==="tab"){TAB=id;LOK=null;SENT="";draw()}
 else if(a==="seecal"){LOK=null;close();go("planning")}
 else if(a==="another"){LOK=null;PICK="";draw()}
 else if(a==="sent"){SENT=id;draw()}
 else if(a==="pick"){PICK=id;LERR="";LOK=null;draw()}
 else if(a==="feed"){feedErr="";draw();feedTok().then(draw,draw)}
 else if(a==="copy"){const u=feedURL();(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>toast("Link copied. Paste it in your calendar app.")).catch(()=>{const i=document.querySelector(".cslink input");if(i){i.focus();i.select()}toast("Select the link and copy it")})}
 else if(a==="newlink"){if(!confirm("Make a new link? Calendars using the old link stop updating, and you'll need to add the new one."))return;feedTok(true).then(()=>{draw();toast("New link ready. Add it to your calendar again.")},()=>{draw();toast(feedErr)})}
 else if(a==="sync"){const s=CS().subs.find(z=>z.id===id);if(s)syncOne(s)}
 else if(a==="del"){const c=CS(),s=c.subs.find(z=>z.id===id);if(!s)return;if(!confirm("Remove "+s.name+"? Its events leave your planner. Nothing changes in the calendar itself."))return;
  c.subs=c.subs.filter(z=>z.id!==id);replaceSrc(id,null);save();render();draw();toast(s.name+" removed")}},true);
document.addEventListener("change",e=>{const k=e.target.dataset&&e.target.dataset.csf;if(!k)return;CS().feed[k]=e.target.checked;save();toast("Saved. Your calendar picks this up next time it checks.")});
document.addEventListener("submit",e=>{const f=e.target.closest("[data-csform]");if(!f)return;e.preventDefault();
 const chk=checkLink(f.u.value);const showErr=m=>{LERR=m;draw();const i=document.querySelector("#csWrap input[name=u]");i&&i.focus()};
 if(chk.err){showErr(chk.err);return}
 const url=chk.url,c=CS();if(c.subs.some(s=>s.url===url)){showErr("That calendar is already linked.");return}
 const prov=chk.prov||PICK,base=(PROV[prov]&&prov!=="booking"?PROV[prov].n:"My calendar");
 let name=base,k=2;while(c.subs.some(s=>s.name===name))name=base+" "+(k++);
 const sub={id:"cal"+Date.now().toString(36),url,name,last:0,n:0};
 LERR="";const btn=f.querySelector("button[type=submit]");btn.disabled=true;btn.textContent="Checking the link…";f.classList.add("busy");
 fetchText(url).then(txt=>{c.subs.push(sub);const items=toItems(readICS(txt),sub.id,sub.name);replaceSrc(sub.id,items);sub.last=Date.now();sub.n=items.length;
   PICK="";LOK={name:sub.name,n:sub.n};save();render();draw();toast(sub.n?sub.n+" events from "+sub.name+" are in your planner":"Linked. "+sub.name+" has no events in the next 6 months")},
  er=>showErr(friendly(er.message||er,chk)))});
document.addEventListener("keydown",e=>{const w=document.getElementById("csWrap");if(e.key==="Escape"&&w&&!w.hidden)close()});
})();
