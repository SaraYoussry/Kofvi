/* ===== EXTRA PAGES (Sara 2026-12-08, after comparing with a competitor):
   Wellness > Symptoms log, Wellness > Workout log (sets x reps x weight), Household > Plants (watering schedule + pets peek).
   Time blocking and the grocery list from the meal plan already exist (Today "Your day", Plan calendar, Meals & recipes). ===== */
(function(){
const CLOUD=!!(window.KOFVI_CONFIG&&!/[?&]demo\b/.test(location.search));
function XE(){const x=S.x;["symlog","lifts","plants"].forEach(k=>{if(!Array.isArray(x[k]))x[k]=[]});return x}
{const x=XE();if(!CLOUD&&!x._exSeeded){x._exSeeded=1;
 x.symlog.push({d:DS(0),t:"11:30",s:"Headache",sev:2,trig:"Skipped breakfast",help:"Water + snack"},{d:DS(-1),t:"16:00",s:"Restless",sev:3,trig:"Too much coffee",help:"Walk outside"},{d:DS(-2),t:"21:00",s:"Can't sleep",sev:3,trig:"Phone in bed",help:"Read a book"},{d:DS(-4),t:"10:00",s:"Headache",sev:3,trig:"Screen time",help:"Break + water"},{d:DS(-6),t:"14:00",s:"Brain fog",sev:2,trig:"Short sleep",help:"Nap 20 min"},{d:DS(-9),t:"09:00",s:"Anxious",sev:2,trig:"Big deadline",help:"Brain dump"});
 x.lifts.push({d:DS(0),ex:"Goblet squat",sets:[{r:12,w:25},{r:10,w:30},{r:10,w:30}]},{d:DS(0),ex:"Push-ups",sets:[{r:12,w:0},{r:10,w:0}]},{d:DS(-3),ex:"Goblet squat",sets:[{r:12,w:25},{r:10,w:25}]},{d:DS(-3),ex:"Dumbbell row",sets:[{r:10,w:20},{r:10,w:20},{r:8,w:25}]},{d:DS(-7),ex:"Glute bridge",sets:[{r:15,w:0},{r:15,w:0}]},{d:DS(-7),ex:"Dumbbell row",sets:[{r:10,w:20},{r:10,w:20}]});
 x.plants.push({n:"Monstera",spot:"Living room",every:7,last:DS(-7),light:"Bright, indirect",tip:"Wipe the leaves once a month"},{n:"Pothos",spot:"Kitchen shelf",every:5,last:DS(-2),light:"Low to medium",tip:"Water when the top inch is dry"},{n:"Snake plant",spot:"Bedroom",every:14,last:DS(-10),light:"Any",tip:"Let the soil dry out fully"},{n:"Basil",spot:"Windowsill",every:2,last:DS(-1),light:"Full sun",tip:"Pinch the tops so it grows bushy"})}}
const W=HUB.well.subs,Ho=HUB.house.subs;
W.some(x=>x[0]==="symptoms")||W.push(["symptoms","Symptoms log"]);
W.some(x=>x[0]==="lifts")||W.push(["lifts","Workout log"]);
Ho.some(x=>x[0]==="plants")||Ho.push(["plants","Plants & pets"]);
const SYM=["Headache","Brain fog","Restless","Anxious","Low mood","Can't sleep","Tired","Stomach ache","Migraine","Overwhelmed","Irritable","Dizzy"];
COLL.symlog={arr:()=>XE().symlog,title:"symptom",fields:[["s","Symptom","select",SYM.map(s=>[s,s]).concat([["Other","Other"]])],["own","Or type your own","text"],["sev","How strong 1-5","number"],["d","Date","date"],["t","Time (e.g. 14:30)","text"],["trig","What might have caused it?","text"],["help","What helped?","text"]],blank:()=>({d:iso(TODAY),t:new Date().toTimeString().slice(0,5),s:"Headache",sev:2,trig:"",help:""}),top:1,post:o=>{const w=(o.own||"").trim();delete o.own;if(w)o.s=w;o.sev=Math.max(1,Math.min(5,+o.sev||1));return o}};
COLL.plants={arr:()=>XE().plants,title:"plant",fields:[["n","Plant","text"],["spot","Where it lives","text"],["every","Water every (days)","number"],["last","Last watered","date"],["light","Light","text"],["tip","Care note","text"]],blank:()=>({n:"",spot:"",every:7,last:iso(TODAY),light:"",tip:""})};
COLL.lifts={arr:()=>XE().lifts,title:"exercise",fields:[["ex","Exercise","text"],["d","Date","date"],["r","Reps in first set","number"],["w","Weight (0 = bodyweight)","number"]],blank:()=>({ex:"",d:iso(TODAY),r:10,w:0}),top:1,post:o=>{if(!o.sets){o.sets=[{r:+o.r||10,w:+o.w||0}]}delete o.r;delete o.w;return o}};
const unit=()=>S.unit==="kg"?"kg":"lb";
const sevC=v=>["","#9CC8EA","#7FB7E0","#E9B872","#E58F6F","#D9596B"][v]||"#ccc";
/* ---- Symptoms log ---- */
PAGES["well:symptoms"]=()=>{const L=XE().symlog.slice().sort((a,b)=>(b.d+b.t)<(a.d+a.t)?-1:1),wk=[...Array(14)].map((_,i)=>DS(i-13));
 const cnt={},trg={},hel={};L.filter(z=>daysTo(z.d)>=-30).forEach(z=>{cnt[z.s]=(cnt[z.s]||0)+1;if(z.trig)trg[z.trig]=(trg[z.trig]||0)+1;if(z.help)hel[z.help]=(hel[z.help]||0)+1});
 const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,4);
 return `<div class="grid exs">
 <div class="card c8">${hd("Last 14 days · tap a day's dot to see it","How you've felt",`<button class="btn" data-ce="symlog:-1">${I("plus",15,2.6)} Log a symptom</button>`)}
  <div class="sym14">${wk.map(d=>{const dd=L.filter(z=>z.d===d);return `<div class="${d===iso(TODAY)?"on":""}"><span class="syd">${dd.map(z=>`<i style="--c:${sevC(z.sev)};--h:${z.sev*18}px" data-tip="${esc(z.s)} · ${z.sev}/5${z.trig?" · "+esc(z.trig):""}"></i>`).join("")||"<i class=\"none\"></i>"}</span><em>${WD[parse(d).getDay()].slice(0,1)}</em><small>${parse(d).getDate()}</small></div>`}).join("")}</div>
  <div class="symleg"><span><i style="--c:${sevC(1)}"></i>Mild</span><span><i style="--c:${sevC(3)}"></i>Medium</span><span><i style="--c:${sevC(5)}"></i>Strong</span></div></div>
 <div class="card c4">${hd("Last 30 days","Patterns","")}
  <p class="cysub">Most often</p><div class="symtop">${top(cnt).map(([k,v])=>`<div><b>${esc(k)}</b><span>${v}×</span></div>`).join("")||'<p class="muted">Nothing logged yet.</p>'}</div>
  <p class="cysub">Possible triggers</p><div class="cychips">${top(trg).map(([k])=>`<span class="tagx">${esc(k)}</span>`).join("")||'<span class="muted">Add a trigger when you log</span>'}</div>
  <p class="cysub">What helped</p><div class="cychips">${top(hel).map(([k])=>`<span class="tagx ok">${esc(k)}</span>`).join("")||'<span class="muted">Note what helps, it builds your own toolkit</span>'}</div></div>
 <div class="card c12">${hd("Newest first","Your log","")}<div class="list">${L.slice(0,12).map(z=>`<div class="item symrow"><span class="symsev" style="--c:${sevC(z.sev)}">${z.sev}</span><div class="grow"><b>${esc(z.s)}</b><span>${fmt(parse(z.d))}${z.t?" · "+esc(z.t):""}${z.trig?" · maybe "+esc(z.trig).toLowerCase():""}</span></div>${z.help?`<span class="tagx ok">${esc(z.help)}</span>`:""}${edBtn("symlog",XE().symlog.indexOf(z))}</div>`).join("")||'<p class="muted">No symptoms logged. Tap "Log a symptom" when something comes up, and you\'ll start to see patterns to share with your doctor.</p>'}</div></div>
 <p class="cypriv c12">Handy to bring to a doctor or therapist appointment. Not a diagnosis.</p></div>`};
/* ---- Workout log: sets x reps x weight ---- */
PAGES["well:lifts"]=()=>{const L=XE().lifts,td=iso(TODAY),today=L.filter(z=>z.d===td),u=unit();
 const best={};L.forEach(z=>z.sets.forEach(s=>{const k=z.ex;if(!best[k]||s.w>best[k].w||(s.w===best[k].w&&s.r>best[k].r))best[k]={w:s.w,r:s.r,d:z.d}}));
 const vol=d=>L.filter(z=>z.d===d).reduce((a,z)=>a+z.sets.reduce((b,s)=>b+s.r*(s.w||1),0),0);
 const days=[...new Set(L.map(z=>z.d))].sort().slice(-8);const mx=Math.max(1,...days.map(vol));
 const exCard=(z,i)=>{const prev=L.filter(y=>y.ex===z.ex&&y.d<z.d).sort((a,b)=>a.d<b.d?1:-1)[0];return `<div class="liftc">${edBtn("lifts",i)}<b>${esc(z.ex)}</b>${prev?`<span class="muted small">Last time ${fmt(parse(prev.d))}: ${prev.sets.map(s=>s.r+(s.w?"×"+s.w:"")).join(", ")}</span>`:""}
  <div class="sets">${z.sets.map((s,j)=>`<div class="set"><em>Set ${j+1}</em><span class="cystep"><button data-act="lfr:${i}:${j}:-1" aria-label="Fewer reps">−</button><b>${s.r}</b><button data-act="lfr:${i}:${j}:1" aria-label="More reps">+</button></span><small>reps</small><span class="cystep"><button data-act="lfw:${i}:${j}:-5" aria-label="Less weight">−</button><b>${s.w||"BW"}</b><button data-act="lfw:${i}:${j}:5" aria-label="More weight">+</button></span><small>${s.w?u:""}</small><button class="cyx" data-act="lfdel:${i}:${j}" aria-label="Remove set">${I("x",12,2.6)}</button></div>`).join("")}</div>
  <button class="btn ghost sm" data-act="lfadd:${i}">${I("plus",14,2.6)} Add a set</button></div>`};
 return `<div class="grid exs">
 <div class="card c8">${hd(fmt(TODAY),"Today's workout",`<button class="btn" data-ce="lifts:-1">${I("plus",15,2.6)} Add exercise</button>`)}
  ${today.length?`<div class="lifts">${today.map(z=>exCard(z,L.indexOf(z))).join("")}</div>`:`<p class="muted">Nothing logged today. Add an exercise, then tap + to add sets as you go.</p>${L.length?`<div class="cychips">${[...new Set(L.map(z=>z.ex))].slice(0,6).map(e=>`<button data-act="lfagain:${esc(e)}">${I("plus",12,2.6)} ${esc(e)}</button>`).join("")}</div>`:""}`}</div>
 <div class="card c4">${hd("Your best set so far","Personal bests","")}<div class="list">${Object.entries(best).map(([k,b])=>`<div class="between pbrow"><span>${esc(k)}</span><b>${b.w?b.w+" "+u+" × "+b.r:b.r+" reps"}</b></div>`).join("")||'<p class="muted">Your bests show here.</p>'}</div>
  <p class="cysub" style="margin-top:18px">Volume, last sessions</p><div class="volb">${days.map(d=>`<div data-tip="${fmt(parse(d))}: ${vol(d)}"><i style="height:${Math.max(6,vol(d)/mx*100)}%"></i><em>${parse(d).getDate()}</em></div>`).join("")}</div></div>
 <div class="card c12">${hd("Earlier sessions","History","")}<div class="lhist">${[...new Set(L.filter(z=>z.d!==td).map(z=>z.d))].sort().reverse().slice(0,5).map(d=>`<div><b>${fmt(parse(d))}</b>${L.filter(z=>z.d===d).map(z=>`<span>${esc(z.ex)} <em>${z.sets.map(s=>s.r+(s.w?"×"+s.w:"")).join(" · ")}</em></span>`).join("")}</div>`).join("")||'<p class="muted">No earlier sessions yet.</p>'}</div></div></div>`};
/* ---- Household > Plants & pets ---- */
PAGES["house:plants"]=()=>{const L=XE().plants,pets=S.x.pets||[];
 const due=L.filter(p=>p.every-(-daysTo(p.last))<=0);
 return `<div class="grid exs">
 <div class="card c12">${hd(due.length?`${due.length} thirsty today`:"Everyone is watered","Plants",addBtn("plants","Add a plant"))}
  <div class="plantgrid">${L.map((p,i)=>{const ago=-daysTo(p.last),left=p.every-ago,pc=Math.max(0,Math.min(1,left/p.every));return `<div class="plant ${left<=0?"due":""}">${edBtn("plants",i)}<p class="kick">${esc(p.spot||"")}${p.light?" · "+esc(p.light):""}</p><b>${esc(p.n)}</b>
   <div class="drops" data-tip="${left<=0?"Water today":left+" days until water"}">${[...Array(5)].map((_,k)=>`<i class="${k<Math.round(pc*5)?"f":""}"></i>`).join("")}</div>
   <span class="muted small">${left<=0?(left===0?"Water today":"Water today · "+(-left)+" day"+(-left>1?"s":"")+" late"):left===1?"Water tomorrow":"Water in "+left+" days"} · every ${p.every} days</span>${p.tip?`<p class="ptip">${esc(p.tip)}</p>`:""}
   <button class="btn ${left<=0?"":"ghost"} sm" data-act="plwater:${i}">${I("drop",14,2.4)} ${left<=0?"Watered":"Watered early"}</button></div>`}).join("")}<button class="plant newcard" data-ce="plants:-1">${I("plus",26,2)}<b>Add a plant</b></button></div></div>
 <div class="card c12">${hd("Full pet pages live in Wellness","Pets",`<a class="btn ghost" href="#well-pets">Open pets ${I("right",14,2.4)}</a>`)}
  <div class="petpeek">${pets.map((p,i)=>`<div><span class="petav" style="background:${p.c}">${(p.kind||"").toLowerCase().includes("cat")?"🐱":(p.kind||"").toLowerCase().includes("dog")?"🐶":"🐾"}</span><div class="grow"><b>${esc(p.n)}</b><span class="muted small">Next vet ${fmt(parse(p.vet))}</span></div>${tick("pets",i,"fed",p.fed,"Fed today")}<span class="small">Fed today</span></div>`).join("")||'<p class="muted">No pets yet. Add them in Wellness > Pets.</p>'}</div></div></div>`};
Object.assign(HACT,{
 plwater:([i])=>{const p=XE().plants[+i];if(p){p.last=iso(TODAY);toast(p.n+" is happy")}},
 lfr:([i,j,n])=>{const s=XE().lifts[+i].sets[+j];s.r=Math.max(1,s.r+(+n))},
 lfw:([i,j,n])=>{const s=XE().lifts[+i].sets[+j];s.w=Math.max(0,(+s.w||0)+(+n))},
 lfadd:([i])=>{const z=XE().lifts[+i],l=z.sets[z.sets.length-1]||{r:10,w:0};z.sets.push({r:l.r,w:l.w})},
 lfdel:([i,j])=>{const z=XE().lifts[+i];z.sets.splice(+j,1);if(!z.sets.length)XE().lifts.splice(+i,1)},
 lfagain:([e])=>{const L=XE().lifts,prev=L.filter(z=>z.ex===e).sort((a,b)=>a.d<b.d?1:-1)[0];L.unshift({d:iso(TODAY),ex:e,sets:prev?prev.sets.map(s=>({...s})):[{r:10,w:0}]});toast("Same as last time. Adjust as you go")}});
/* bell: thirsty plants */
const _nl2=nList;nList=function(){const L=_nl2();try{if(!isHid("house","plants")&&!isHid("house")){const d=XE().plants.filter(p=>p.every-(-daysTo(p.last))<=0);if(d.length)L.push({k:"plants"+iso(TODAY),ic:"drop",c:"blue",t:d.length===1?`Water the ${d[0].n}`:`${d.length} plants need water`,s:d.map(p=>p.n).join(", "),href:"#house-plants"})}}catch(e){}return L};
})();
