/* ===== What's new (Dec 2026 update): a one-time pop-up for people who already use the planner.
   New buyers never see it (the welcome flow marks it seen). ?whatsnew forces it, for testing. ===== */
(function(){
const VER="2026-12",KEY="kofvi-adhd-new";
const seen=()=>{try{return (S.x.seenNew===VER)||localStorage.getItem(KEY)===VER}catch(e){return S.x.seenNew===VER}};
const mark=()=>{S.x.seenNew=VER;try{localStorage.setItem(KEY,VER)}catch(e){}save()};
if(typeof wlOpen==="function"){const _wl=wlOpen;wlOpen=function(){try{S.x.seenNew=VER;localStorage.setItem(KEY,VER)}catch(e){}return _wl.apply(this,arguments)}}
const force=/[?&]whatsnew\b/.test(location.search);
const ITEMS=[
 ["drop","Period tracker","A gentle cycle ring, predictions and a kind nudge if you forgot to log. Optional, you can put it away.","well-cycle"],
 ["heart","Symptoms log","Log how strong it was, what might have caused it and what helped.","well-symptoms"],
 ["flame","Workout log","Sets, reps and weight in a tap, with your personal bests.","well-lifts"],
 ["home","Plants & pets","Watering reminders for your plants, right next to your pets.","house-plants"]];
function draw(){let w=document.getElementById("wnWrap");if(!w){w=document.createElement("div");w.id="wnWrap";document.body.appendChild(w)}
 const th=(S.x.prefs||{}).theme==="chambray";
 w.hidden=false;w.innerHTML=`<div class="wnbox" role="dialog" aria-modal="true" aria-labelledby="wnT"><button class="wnx" data-wn="close" aria-label="Close">${I("x",18,2.4)}</button>
 <div class="wnkick">${I("wand",15,2.2)} New update</div><h2 id="wnT">Your planner just got <em>new pages</em></h2>
 <p class="wnlead">Everything you added is safe. Here's what's new:</p>
 <div class="wnlist">${ITEMS.map(([ic,t,s,h])=>`<button class="wnit" data-wn="go:${h}"><span class="wnic">${I(ic,18,2.2)}</span><span class="grow"><b>${t}</b><small>${s}</small></span>${I("right",16,2.4)}</button>`).join("")}</div>
 <div class="wnlook"><span class="wnsw"><i style="background:#79A3C3"></i><i style="background:#3A2119"></i><i style="background:#D2E2EC"></i><i style="background:#EBCDB7"></i></span><span class="grow"><b>New look: Chambray</b><small>Soft blue and espresso, with elegant headings.</small></span><button class="btn ${th?"ghost":""}" data-wn="look">${th?"Using it":"Try it"}</button></div>
 <div class="wnfoot"><button class="btn" data-wn="close">Got it</button></div></div>`}
function close(){const w=document.getElementById("wnWrap");if(w){w.hidden=true;w.innerHTML=""}mark()}
document.addEventListener("click",e=>{const b=e.target.closest("[data-wn]");if(!b)return;const a=b.dataset.wn;
 if(a==="close"||e.target.id==="wnWrap")close();
 else if(a==="look"){S.x.prefs=S.x.prefs||{};S.x.prefs.theme=(S.x.prefs.theme==="chambray"?"":"chambray");save();applyPrefs();render();draw()}
 else if(a.startsWith("go:")){close();location.hash=a.slice(3)}});
document.addEventListener("click",e=>{if(e.target.id==="wnWrap")close()});
document.addEventListener("keydown",e=>{const w=document.getElementById("wnWrap");if(e.key==="Escape"&&w&&!w.hidden)close()});
const isDemo=/[?&]demo\b/.test(location.search);let tries=0;
const t=setInterval(()=>{tries++;if(tries>40){clearInterval(t);return}
 try{const busy=document.querySelector("#frWrap:not([hidden]) .frbox")||(()=>{const g=document.getElementById("kGate");return g&&!g.hidden&&g.offsetParent!==null})()||(typeof KPULL!=="undefined"&&KPULL);
  if(busy)return;
  if(force){clearInterval(t);draw();return}
  if(isDemo){clearInterval(t);return}
  if(seen()){clearInterval(t);return}
  const user=S.x.welcomed||S.x.frDone;if(!user)return;
  clearInterval(t);draw()}catch(e){}},700);
})();
