/* ===== CALENDAR SYNC (Sara 2026-12-09, for a buyer using Google/Outlook/Apple + booking apps):
   paste a calendar link once, its events show up on the Plan calendar and refresh by themselves.
   Timed events become calendar events (S.x.blocks), all-day ones become dated tasks; both carry src:<calendar id>
   so a refresh replaces them and removing the calendar takes them away again.
   Links are read on the server (Supabase calendar_fetch), because browsers can't read other sites' calendars.
   Also: a better .ics FILE import (time zones, repeats) and a clear "use it like an app" row. ===== */
(function(){
if(typeof P!=="undefined"){P.csin=P.csin||'<path d="M12 4v10M7.5 9.5L12 14l4.5-4.5"/><path d="M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/>';P.csout=P.csout||'<path d="M12 15V5M7.5 9.5L12 5l4.5 4.5"/><path d="M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/>';P.phone=P.phone||'<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>'}
const CS=()=>{const x=S.x;if(!x.cal||typeof x.cal!=="object")x.cal={};if(!Array.isArray(x.cal.subs))x.cal.subs=[];return x.cal};
const cloudOn=()=>{try{return !!(KCLOUD&&KSB&&KUSER&&KGRANT)}catch(e){return false}};
const isDemo=/[?&]demo\b/.test(location.search);
const COLORS=[["#DCEBFF","Blue"],["#DDF6E8","Green"],["#FFE1E1","Pink"],["#E9DEFF","Lilac"],["#FFF1B8","Yellow"],["#FFE3CC","Peach"]];
const PAST=14,AHEAD=180,MAXEV=600;

/* ---------- reading .ics ---------- */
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

/* events -> planner items. Timed: calendar events per day. All-day: one dated task per day (multi-day ones repeat each day, max 14). */
function toItems(list,src,color){const blocks=[],tasks=[];let n=0;const base=Date.now()*100;
 list.forEach(ev=>{
  if(ev.allDay){const days=Math.min(14,Math.max(1,Math.round((ev.end-ev.start)/864e5)));
   for(let i=0;i<days;i++){const d=new Date(ev.start);d.setDate(d.getDate()+i);tasks.push({id:base+(n++),t:ev.t,cat:"me",date:iso(d),rec:"none",en:1,min:30,done:false,src})}return}
  const s=ev.start,e=ev.end;const day=new Date(s);day.setHours(0,0,0,0);
  const sh=s.getHours()+s.getMinutes()/60;let eh=(e-day)/36e5;if(eh>24)eh=24;if(eh<=sh)eh=Math.min(24,sh+.5);
  blocks.push({d:iso(day),s:Math.round(sh*4)/4,e:Math.round(eh*4)/4,t:ev.t,c:color||"#DCEBFF",src})});
 return {blocks,tasks}}
function replaceSrc(src,items){S.x.blocks=(S.x.blocks||[]).filter(b=>b.src!==src).concat(items?items.blocks:[]);S.tasks=S.tasks.filter(t=>t.src!==src).concat(items?items.tasks:[])}

/* ---------- linked calendars ---------- */
let busy={};
async function fetchText(url){if(!cloudOn())throw new Error("signin");const {data,error}=await KSB.rpc("calendar_fetch",{p_url:url});if(error)throw new Error(error.message||"fetch");return String(data||"")}
async function syncOne(sub,quiet){if(busy[sub.id])return;busy[sub.id]=1;sub.err="";draw();
 try{const txt=await fetchText(sub.url);const evs=readICS(txt);const items=toItems(evs,sub.id,sub.c);replaceSrc(sub.id,items);sub.last=Date.now();sub.n=items.blocks.length+items.tasks.length;sub.err="";
  save();render();if(!quiet)toast(sub.n?sub.n+" events from "+sub.name+" are on your calendar":"Linked. "+sub.name+" has no events in the next 6 months")}
 catch(e){const m=String(e.message||e);sub.err=/signin/.test(m)?"Sign in to bring this calendar in.":/http|function .* does not exist|schema cache/i.test(m)?"Calendar links aren't switched on yet.":m.replace(/^.*?:\s*/,"").slice(0,140);save();if(!quiet)toast("Couldn't bring in "+sub.name+". "+sub.err)}
 finally{delete busy[sub.id];draw()}}
function syncDue(){if(!cloudOn())return;const c=CS();c.subs.forEach(s=>{if(!s.last||Date.now()-s.last>45*6e4)syncOne(s,true)})}
window.addEventListener("focus",()=>setTimeout(syncDue,800));
document.addEventListener("visibilitychange",()=>{if(!document.hidden)setTimeout(syncDue,800)});
setInterval(syncDue,30*6e4);
{let tries=0;const t=setInterval(()=>{tries++;if(cloudOn()){clearInterval(t);syncDue()}else if(tries>60)clearInterval(t)},1500)}

/* a better one-time .ics FILE import (times in the right time zone, repeats, all-day events) */
icsIn=function(text){const evs=readICS(text);const it=toItems(evs,undefined,"#DCEBFF");it.blocks.forEach(b=>delete b.src);it.tasks.forEach(t=>delete t.src);
 S.x.blocks=(S.x.blocks||[]).concat(it.blocks);S.tasks=S.tasks.concat(it.tasks);save();render();
 toast(evs.length?evs.length+" events brought in from your calendar":"No events in the next 6 months in that file")};

/* ---------- your planner inside your calendar (private link, Supabase calendar_feed) ---------- */
{const c=CS();try{const z=Intl.DateTimeFormat().resolvedOptions().timeZone;if(z&&c.tz!==z){c.tz=z;setTimeout(()=>{try{save()}catch(e){}},3000)}}catch(e){}
 if(!c.feed||typeof c.feed!=="object")c.feed={tasks:true,events:true,dates:true,bills:true}}
let feedErr="";
async function feedTok(fresh){if(!cloudOn())throw new Error("signin");const {data,error}=await KSB.rpc("calendar_feed_link",{p_new:!!fresh});
 if(error){feedErr=/function .* does not exist|schema cache/i.test(error.message||"")?"The calendar link isn't switched on yet.":"Couldn't make your link. Try again.";throw error}
 feedErr="";CS().feedTok=String(data);save();return data}
function feedURL(){const t=CS().feedTok;if(!t)return "";const cfg=window.KOFVI_CONFIG||{};return cfg.supabaseUrl+"/rest/v1/rpc/calendar_feed?t="+t+"&apikey="+encodeURIComponent(cfg.supabaseKey)}
const webcal=u=>u.replace(/^https:/,"webcal:");
const FEEDS=[["tasks","Tasks with a date"],["events","Calendar events"],["dates","Birthdays & special dates"],["bills","Bill due dates"]];

/* ---------- the sync window ---------- */
const HELP=[
 ["Google Calendar","On a computer, open calendar.google.com. Click the ⋮ next to your calendar on the left, then <b>Settings and sharing</b>. Scroll to <b>Integrate calendar</b> and copy <b>Secret address in iCal format</b>."],
 ["Outlook","Open outlook.com (or Outlook on the web), go to <b>Settings › Calendar › Shared calendars</b>. Under <b>Publish a calendar</b>, pick your calendar, choose <b>Can view all details</b>, press <b>Publish</b> and copy the <b>ICS</b> link."],
 ["Apple / iCloud Calendar","On iPhone or iPad: open <b>Calendar</b>, tap <b>Calendars</b>, tap the ⓘ next to your calendar, turn on <b>Public Calendar</b> and tap <b>Share Link</b> › <b>Copy</b>. On a Mac: right-click the calendar › <b>Sharing Settings</b> › tick <b>Public Calendar</b>."],
 ["Booking apps (Goldie, GlossGenius…)","Turn on the app's own Google Calendar or Apple Calendar sync first, so your appointments land in that calendar. Then link that calendar here using the steps above."]];
function rel(ms){if(!ms)return "not yet";const m=Math.round((Date.now()-ms)/6e4);return m<1?"just now":m<60?m+" min ago":m<1440?Math.round(m/60)+" h ago":Math.round(m/1440)+" days ago"}
function draw(){const w=document.getElementById("csWrap");if(!w||w.hidden)return;const c=CS();const on=cloudOn();
 w.innerHTML=`<div class="csbox" role="dialog" aria-modal="true" aria-labelledby="csT"><button class="wnx" data-cs="close" aria-label="Close">${I("x",18,2.4)}</button>
 <div class="wnkick">${I("plan",15,2.2)} Calendar sync</div>
 <h2 id="csT">Your calendars, <em>together</em></h2>
 <h3 class="csh">${I("csin",16,2.2)} Bring your other calendars in</h3>
 <p class="wnlead">Link Google, Outlook or Apple Calendar once. Their events show up on your Plan calendar and Today, and refresh by themselves whenever you open the planner.</p>
 ${c.subs.length?`<div class="cslist">${c.subs.map(s=>`<div class="csit"><i class="csdot" style="background:${esc(s.c)}"></i><div class="grow"><b>${esc(s.name)}</b><small>${busy[s.id]?"Bringing in events…":s.err?`<span class="cserr">${esc(s.err)}</span>`:(s.n||0)+" events · updated "+rel(s.last)}</small></div><button class="btn ghost sm" data-cs="sync:${s.id}" ${busy[s.id]?"disabled":""}>Refresh</button><button class="round" data-cs="del:${s.id}" aria-label="Remove ${esc(s.name)}" style="width:32px;height:32px">${I("x",14)}</button></div>`).join("")}</div>`:""}
 ${on?`<form class="csform" data-csform><label><span>Calendar link</span><input name="u" type="url" inputmode="url" autocomplete="off" placeholder="https://calendar.google.com/calendar/ical/…/basic.ics" required></label>
  <div class="csrow"><label class="grow"><span>Name</span><input name="n" maxlength="40" placeholder="Work, Salon bookings…"></label>
  <div class="cscol"><span>Color</span><div class="csswatch">${COLORS.map(([h,n],i)=>`<label title="${n}"><input type="radio" name="c" value="${h}" ${i===0?"checked":""}><i style="background:${h}"></i></label>`).join("")}</div></div></div>
  <button class="btn" type="submit">${I("plus",15,2.5)} Link this calendar</button></form>`
 :`<div class="csnote">${isDemo?"This is the demo. In your own planner you can paste your calendar links here.":"Sign in to link your calendars."}</div>`}
 <details class="cshelp"><summary>Where do I find my calendar link?</summary>${HELP.map(([h,t])=>`<div><b>${h}</b><p>${t}</p></div>`).join("")}<p class="cssmall">Your link is private, like a password: anyone who has it can see that calendar. You can turn it off any time in that calendar's settings. Change linked events in their own calendar: edits made to them here are replaced at the next refresh.</p></details>
 <h3 class="csh">${I("csout",16,2.2)} Show your planner in your calendar</h3>
 <p class="wnlead">Your tasks, events, birthdays and bills appear in Google, Outlook or Apple Calendar and stay up to date. Your calendar app checks for changes on its own schedule: Apple every hour or so, Google and Outlook can take several hours.</p>
 ${!on?`<div class="csnote">${isDemo?"This is the demo. In your own planner you get a private link here.":"Sign in to get your private calendar link."}</div>`:!c.feedTok?`<div class="csnote">${feedErr?esc(feedErr)+` <button class="btn ghost sm" data-cs="feed">Try again</button>`:"Making your private link…"}</div>`:`
 <div class="csbtns"><a class="btn" href="https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal(feedURL()))}" target="_blank" rel="noopener">Add to Google Calendar</a><a class="btn" href="${esc(webcal(feedURL()))}">Add to Apple Calendar</a><a class="btn" href="https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(feedURL())}&name=${encodeURIComponent("My Life Planner")}" target="_blank" rel="noopener">Add to Outlook</a></div>
 <div class="cslink"><input readonly value="${esc(feedURL())}" aria-label="Your private calendar link" onclick="this.select()"><button class="btn ghost sm" data-cs="copy">Copy link</button></div>
 <div class="csinc">${FEEDS.map(([k,n])=>`<label><input type="checkbox" data-csf="${k}" ${c.feed[k]!==false?"checked":""}> ${n}</label>`).join("")}</div>
 <p class="cssmall">Google: add it on a computer, then it shows on your phone too. Work or school Outlook: Add calendar › Subscribe from web, and paste the link. Keep this link private. <button class="cslinkbtn" data-cs="newlink">Make a new link</button> if you shared it by mistake (the old one stops working).</p>`}
 <div class="csfile"><div class="grow"><b>Just once, from a file</b><small>Bring in a .ics file, or download your plan to add it to your phone calendar.</small></div><label class="btn ghost sm" style="cursor:pointer">Import file<input type="file" accept=".ics,text/calendar" id="icsIn" hidden></label><button class="btn ghost sm" data-act="icsout">Download</button></div>
 </div>`}
function open(){let w=document.getElementById("csWrap");if(!w){w=document.createElement("div");w.id="csWrap";document.body.appendChild(w)}w.hidden=false;draw();setTimeout(()=>{const f=w.querySelector("input[name=u]");f&&!CS().subs.length&&matchMedia("(pointer:fine)").matches&&f.focus()},60);if(cloudOn()&&!CS().feedTok)feedTok().then(draw,()=>{})}
function close(){const w=document.getElementById("csWrap");if(w){w.hidden=true;w.innerHTML=""}}
window.kofviCalSync=open;
document.addEventListener("click",e=>{if(e.target.id==="csWrap"){close();return}
 const b=e.target.closest("[data-cs]");if(!b)return;const [a,id]=b.dataset.cs.split(":");
 if(a==="open"){e.preventDefault();document.querySelectorAll(".mmenu:not([hidden])").forEach(m=>m.hidden=true);open()}
 else if(a==="close")close();
 else if(a==="feed"){feedErr="";draw();feedTok().then(draw,draw)}
 else if(a==="copy"){const u=feedURL();(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>toast("Link copied. Paste it in your calendar app.")).catch(()=>{const i=document.querySelector(".cslink input");if(i){i.focus();i.select()}toast("Select the link and copy it")})}
 else if(a==="newlink"){if(!confirm("Make a new link? Calendars using the old link stop updating, and you'll need to add the new one."))return;feedTok(true).then(()=>{draw();toast("New link ready. Add it to your calendar again.")},()=>{draw();toast(feedErr)})}
 else if(a==="sync"){const s=CS().subs.find(z=>z.id===id);if(s)syncOne(s)}
 else if(a==="del"){const c=CS(),s=c.subs.find(z=>z.id===id);if(!s)return;if(!confirm("Remove "+s.name+"? Its events leave your planner. Nothing changes in the calendar itself."))return;
  c.subs=c.subs.filter(z=>z.id!==id);replaceSrc(id,null);save();render();draw();toast(s.name+" removed")}});
document.addEventListener("change",e=>{const k=e.target.dataset&&e.target.dataset.csf;if(!k)return;CS().feed[k]=e.target.checked;save();toast("Saved. Your calendar picks this up next time it checks.")});
document.addEventListener("submit",e=>{const f=e.target.closest("[data-csform]");if(!f)return;e.preventDefault();
 const url=f.u.value.trim().replace(/^webcals?:\/\//i,"https://");if(!/^https:\/\/\S+\.\S+/.test(url)){toast("Paste the full link, starting with https:// or webcal://");return}
 const c=CS();if(c.subs.some(s=>s.url===url)){toast("That calendar is already linked");return}
 const host=(url.match(/^https:\/\/([^/]+)/)||[])[1]||"";
 const guess=/google/.test(host)?"Google Calendar":/icloud/.test(host)?"Apple Calendar":/outlook|office|live\.com/.test(host)?"Outlook":"My calendar";
 const fc=f.querySelector("input[name=c]:checked");
 const sub={id:"cal"+Date.now().toString(36),url,name:f.n.value.trim()||guess,c:fc?fc.value:COLORS[c.subs.length%COLORS.length][0],last:0,n:0};
 /* check the link works before keeping it, so a wrong link never sits in the list */
 const btn=f.querySelector("button[type=submit]");btn.disabled=true;btn.textContent="Checking the link…";
 fetchText(url).then(txt=>{const evs=readICS(txt);c.subs.push(sub);const items=toItems(evs,sub.id,sub.c);replaceSrc(sub.id,items);sub.last=Date.now();sub.n=items.blocks.length+items.tasks.length;
   save();render();draw();toast(sub.n?sub.n+" events from "+sub.name+" are on your calendar":"Linked. "+sub.name+" has no events in the next 6 months")},
  e=>{const m=String(e.message||e);btn.disabled=false;btn.innerHTML=I("plus",15,2.5)+" Link this calendar";
   toast(/function .* does not exist|schema cache/i.test(m)?"Calendar links aren't switched on yet.":"That link didn't work: "+m.replace(/^.*?:\s*/,"").slice(0,120)+". Check you copied the whole link.")})});
document.addEventListener("keydown",e=>{const w=document.getElementById("csWrap");if(e.key==="Escape"&&w&&!w.hidden)close()});

/* entry points: Plan › ⋯ menu, Settings › Integrations, and a small label on linked events */

/* ---------- "use it like an app": phones and tablets in a browser tab get a small, dismissible bar on Today ---------- */
const standalone=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
const ios=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
const mobile=()=>ios()||/android/i.test(navigator.userAgent);
function howTo(){if(typeof kInstall==="function"){kInstall();return}
 let w=document.getElementById("csWrap");if(!w){w=document.createElement("div");w.id="csWrap";document.body.appendChild(w)}w.hidden=false;
 w.innerHTML=`<div class="csbox" role="dialog" aria-modal="true" aria-labelledby="csT"><button class="wnx" data-cs="close" aria-label="Close">${I("x",18,2.4)}</button><div class="wnkick">${I("phone",15,2.2)} Use it like an app</div><h2 id="csT">Add it to your <em>Home Screen</em></h2>
 ${ios()?`<ol class="ksteps"><li>Open the planner in <b>Safari</b>.</li><li>Tap <b>Share</b> (the square with an arrow).</li><li>Tap <b>Add to Home Screen</b>, then <b>Add</b>.</li><li>Open it from the new icon. It works offline too.</li></ol>`:`<ol class="ksteps"><li>Open the planner in <b>Chrome</b>.</li><li>Tap the <b>⋮</b> menu.</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li><li>Open it from the new icon.</li></ol>`}
 <div class="wnfoot"><button class="btn" data-cs="close">Got it</button></div></div>`}
window.kofviHowToInstall=howTo;
function bar(){try{const old=document.getElementById("csApp");
  const want=view==="home"&&mobile()&&!standalone()&&!(S.x.cal&&S.x.cal.appBarOff);
  if(!want){if(old)old.remove();return}
  const main=document.querySelector("main");if(!main||old&&old.parentElement===main)return;
  const b=document.createElement("div");b.id="csApp";b.className="csapp";
  b.innerHTML=`<span class="csappic">${I("phone",18,2.2)}</span><span class="grow"><b>Use it like an app</b><small>Add it to your Home Screen: own icon, full screen, works offline.</small></span><button class="btn sm" data-cs="install">Show me</button><button class="round" data-cs="appoff" aria-label="Hide this" style="width:30px;height:30px">${I("x",14)}</button>`;
  main.prepend(b)}catch(e){}}
document.addEventListener("click",e=>{const b=e.target.closest("[data-cs]");if(!b)return;const a=b.dataset.cs;
 if(a==="install")howTo();else if(a==="appoff"){CS().appBarOff=1;save();const x=document.getElementById("csApp");if(x)x.remove()}});
if(typeof render==="function"){const _r=render;render=function(){const out=_r.apply(this,arguments);bar();return out}}
setTimeout(bar,600);
})();
