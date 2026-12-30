/* ===== What's new + version numbers (Sara 2026-12-09: "let users know about updates and start versioning").
   Every update gets a version in VERSIONS (newest first) and a line in app/adhd/CHANGELOG.md.
   People who already use the planner see a pop-up once per new version, listing everything they missed.
   New buyers never see it (the welcome flow marks the current version as seen).
   Settings shows the version with a "What's new" button. ?whatsnew forces the pop-up, for testing. ===== */
(function(){
const VERSIONS=[
 {v:"1.6",date:"Dec 30, 2026",title:"Real days, <em>your own numbers</em>",items:[
  ["check","Each day starts fresh","Water, meds, mood and energy now start empty each morning, and habit ticks clear each Monday. Yesterday's numbers are kept for your history.","go:home"],
  ["plan","History from what you really did","Plan › Year and Goals › Look back now fill in from your own ticks, habits, savings, books and workouts, day by day.","go:goals-review"],
  ["run","Log your body, food, steps and sleep","Wellness has a Check in button for weight and smart-scale numbers, and Log today for steps, calories and protein, carbs and fat.","go:well"],
  ["money","More than one income","Money › Where it went: add each income, like pay, a side job or a bonus. Set it for every month or just one month.","go:money"]]},
 {v:"1.5.3",date:"Dec 30, 2026",title:"Your <em>monthly income</em>",items:[
  ["money","Type your monthly income","Money › Where it went now has a Monthly income box. Type your take-home pay and \"free\" this month updates. You can also change it in Settings › Money.","go:money"]]},
 {v:"1.5.2",date:"Dec 30, 2026",title:"Repeats that <em>fit real weeks</em>",items:[
  ["plan","Repeating meetings with a time","Type \"Team meeting every Monday at 10am\" in Quick add. It shows at 10 AM every Monday, in your to-do list and in Plan › Calendar.","go:plan"],
  ["check","Skip or change just one day","Open a repeating item and tap \"Skip Jan 4\" or \"Change Jan 4 only\". Every other week stays as it was.","go:plan-calendar"],
  ["clock","Drag one day or all of them","Drag a repeating item in the calendar and choose: just that day, or every repeat.","go:plan-calendar"],
  ["plan","Daily repeats with a time on the week view","A standup at 9:30 every weekday now shows on the calendar grid at 9:30.","go:plan-calendar"]]},
 {v:"1.5.1",date:"Dec 29, 2026",title:"Ticks that <em>stay ticked</em>",items:[
  ["check","Routine ticks stay put on every device","Tick a morning step on your phone and it stays ticked when your laptop opens, even if the laptop was last used yesterday.","go:well-routines"],
  ["home","One copy of each planned chore","A planned chore makes the same to-do on all your devices, so it never shows up twice.","go:house-chores"]]},
 {v:"1.5",date:"Dec 29, 2026",title:"Your phone and computer, <em>in step</em>",items:[
  ["shield","Changes are combined, never replaced","Edit on your phone and your laptop, even at the same time. Every change is kept, item by item.","go:today"],
  ["phone","Safe to reopen an old tab","A tab or Home Screen app left open for days catches up first, so it can't undo newer work.","go:today"],
  ["clock","Updates appear by themselves","Changes from your other devices show up within half a minute, and as soon as you come back to the planner.","go:today"]]},
 {v:"1.4",date:"Dec 28, 2026",title:"Your period tracker, <em>clearer</em>",items:[
  ["drop","Clearer period card","It now says Period · day 3 or Cycle day 12, the day your last period started and when the next one is expected.","go:well-cycle"],
  ["check","Mark when it ends","Tap My period ended, or set how long it usually lasts and it ends by itself.","go:well-cycle"],
  ["plan","Change your cycle length","Tap Change cycle length on the card. Your own number is then used for predictions, and you can switch back to your average any time.","go:well-cycle"]]},
 {v:"1.3",date:"Dec 28, 2026",title:"Repeats, <em>your way</em>",items:[
  ["repeat","Every few days","To-dos can now repeat every 3 days, every 10 days, any number you like. Or type \"every 3 days\" in Quick add.","go:plan-calendar"],
  ["house","Chores in your to-do list","Plan a chore for some days and it shows up in your to-do list. Tick it there or on the chart.","go:house-chores"],
  ["sun","Routines with their own days","A routine step can happen every day, on days you pick, or every few days. Ticks start fresh each morning.","go:well-routines"]]},
 {v:"1.2",date:"Dec 9, 2026",title:"Your calendars, <em>all in one place</em>",items:[
  ["plan","Calendar sync","See your Google, Outlook or Apple Calendar events right inside your planner. They refresh by themselves.","sync:in"],
  ["csout","Your planner in your phone calendar","Tasks, events, birthdays and bills can show up in Google, Apple or Outlook Calendar.","sync:out"],
  ["check","Synced events are marked","A tiny sync icon shows which events came from your other calendar.","go:plan-calendar"],
  ["phone","Use it like an app","On your phone, add the planner to your Home Screen and it opens full screen, like an app.","go:today"]]},
 {v:"1.1",date:"Dec 8, 2026",title:"Your planner just got <em>new pages</em>",look:true,items:[
  ["drop","Period tracker","A gentle cycle ring, predictions and a kind nudge if you forgot to log. Optional, you can put it away.","go:well-cycle"],
  ["heart","Symptoms log","Log how strong it was, what might have caused it and what helped.","go:well-symptoms"],
  ["flame","Workout log","Sets, reps and weight in a tap, with your personal bests.","go:well-lifts"],
  ["home","Plants & pets","Watering reminders for your plants, right next to your pets.","go:house-plants"]]},
 {v:"1.0",date:"Nov 2026",title:"First release",items:[]}];
const CUR=VERSIONS[0].v,KEY="kofvi-adhd-ver",OLDKEY="kofvi-adhd-new";
window.KOFVI_ADHD_VERSION=CUR;
const num=v=>{if(!v)return 0;const p=v.split(".");while(p.length<3)p.push("0");return p.slice(0,3).reduce((a,b)=>a*1000+(+b||0),0)};
function lastSeen(){let v=S.x.seenVer;try{v=v||localStorage.getItem(KEY)}catch(e){}
 if(!v){let o=S.x.seenNew;try{o=o||localStorage.getItem(OLDKEY)}catch(e){}if(o==="2026-12")v="1.1"}return v||""}
const mark=()=>{S.x.seenVer=CUR;try{localStorage.setItem(KEY,CUR)}catch(e){}save()};
if(typeof wlOpen==="function"){const _wl=wlOpen;wlOpen=function(){try{S.x.seenVer=CUR;localStorage.setItem(KEY,CUR)}catch(e){}return _wl.apply(this,arguments)}}
const force=/[?&]whatsnew\b/.test(location.search);
let MODE="new";
const row=([ic,t,s,a])=>`<button class="wnit" data-wn="${a}"><span class="wnic">${I(ic,18,2.2)}</span><span class="grow"><b>${t}</b><small>${s}</small></span>${I("right",16,2.4)}</button>`;
function lookCard(){const th=(S.x.prefs||{}).theme==="chambray";
 return `<div class="wnlook"><span class="wnsw"><i style="background:#79A3C3"></i><i style="background:#3A2119"></i><i style="background:#D2E2EC"></i><i style="background:#EBCDB7"></i></span><span class="grow"><b>New look: Chambray</b><small>Soft blue and espresso, with elegant headings.</small></span><button class="btn ${th?"ghost":""}" data-wn="look">${th?"Using it":"Try it"}</button></div>`}
function draw(){let w=document.getElementById("wnWrap");if(!w){w=document.createElement("div");w.id="wnWrap";document.body.appendChild(w)}
 const seen=num(lastSeen());
 let list=MODE==="all"?VERSIONS.filter(x=>x.items.length):VERSIONS.filter(x=>x.items.length&&(force||num(x.v)>seen));
 if(!list.length)list=[VERSIONS[0]];
 const top=list[0],rest=list.slice(1);
 const body=MODE==="all"
  ?`<h2 id="wnT">All updates</h2><p class="wnlead">You're on version ${CUR}. Everything you added is always kept.</p>${list.map(x=>`<div class="wnver"><span class="wnvtag">${x.v}</span><b>${x.date}</b></div><div class="wnlist">${x.items.map(row).join("")}</div>`).join("")}<div class="wnver"><span class="wnvtag">1.0</span><b>${VERSIONS[VERSIONS.length-1].date}</b><span class="wnold">First release</span></div>`
  :`<h2 id="wnT">${top.title}</h2><p class="wnlead">Everything you added is safe. Here's what's new:</p><div class="wnlist">${top.items.map(row).join("")}</div>${top.look?lookCard():""}
   ${rest.map(x=>`<div class="wnver"><span class="wnvtag">${x.v}</span><b>Also new since your last visit</b></div><div class="wnlist">${x.items.map(row).join("")}</div>${x.look?lookCard():""}`).join("")}`;
 w.hidden=false;w.innerHTML=`<div class="wnbox" role="dialog" aria-modal="true" aria-labelledby="wnT"><button class="wnx" data-wn="close" aria-label="Close">${I("x",18,2.4)}</button>
 <div class="wnkick">${I("bell",15,2.2)} ${MODE==="all"?"Version history":`Update ${top.v} · ${top.date}`}</div>${body}
 <div class="wnfoot">${MODE==="all"?`<button class="btn ghost" data-wn="mode:new">Back</button>`:`<button class="btn ghost" data-wn="mode:all">All updates</button>`}<button class="btn" data-wn="close">Got it</button></div></div>`;
 w.querySelector(".wnbox").scrollTop=0}
function close(){const w=document.getElementById("wnWrap");if(w){w.hidden=true;w.innerHTML=""}MODE="new";mark()}
function openNew(){MODE="new";draw()}
window.kofviWhatsNew=openNew;
document.addEventListener("click",e=>{if(e.target.id==="wnWrap"){close();return}const b=e.target.closest("[data-wn]");if(!b)return;const a=b.dataset.wn;
 if(a==="close")close();
 else if(a==="open"){MODE="new";draw()}
 else if(a==="history"){MODE="all";draw()}
 else if(a.startsWith("mode:")){MODE=a.slice(5);draw()}
 else if(a==="look"){S.x.prefs=S.x.prefs||{};S.x.prefs.theme=(S.x.prefs.theme==="chambray"?"":"chambray");save();applyPrefs();render();draw()}
 else if(a.startsWith("go:")){close();location.hash=a.slice(3)}
 else if(a.startsWith("sync:")){close();if(window.kofviCalSync)window.kofviCalSync(a.slice(5))}});
document.addEventListener("keydown",e=>{const w=document.getElementById("wnWrap");if(e.key==="Escape"&&w&&!w.hidden)close()});
/* Version line in Settings */
if(typeof viewSettings==="function"){const _vs=viewSettings;viewSettings=function(){const h=_vs.apply(this,arguments),i=h.lastIndexOf("</div>");if(i<0)return h;
 return h.slice(0,i)+`<div class="card c12 wnset"><span class="wnic">${I("bell",18,2.2)}</span><div class="grow"><b>Planner version ${CUR}</b><span>Updated ${VERSIONS[0].date}. Updates arrive by themselves, your things stay put.</span></div><button class="btn sm" data-wn="open">What's new</button><button class="btn ghost sm" data-wn="history">All updates</button></div>`+h.slice(i)}}
const isDemo=/[?&]demo\b/.test(location.search);let tries=0;
const t=setInterval(()=>{tries++;if(tries>40){clearInterval(t);return}
 try{const busy=document.querySelector("#frWrap:not([hidden]) .frbox")||(()=>{const g=document.getElementById("kGate");return g&&!g.hidden&&getComputedStyle(g).display!=="none"})()||(typeof KPULL!=="undefined"&&KPULL);
  if(busy)return;
  if(force){clearInterval(t);draw();return}
  if(isDemo){clearInterval(t);return}
  if(lastSeen()===CUR){clearInterval(t);return}
  const user=S.x.welcomed||S.x.frDone;if(!user)return;
  clearInterval(t);draw()}catch(e){}},700);
})();
