/* ===== Kofvi account layer for The Wedding Edit (kofvi.com/planner/wedding/ only).
   Sign in by email (link or 6-digit code), Etsy access code unlock, sync to the planners table,
   RSVP page publishing (rsvp_pages) and RSVP replies (rsvp_replies) merged into the guest list.
   Inert in the demo (?demo) and in the claude.ai preview: no KOFVI_CONFIG -> local only, exactly as before. ===== */
const KPRODUCT='wedding-planner';
const KCFG=window.KOFVI_CONFIG||{};
const KCLOUD=!!(KCFG.supabaseUrl&&KCFG.supabaseKey&&window.supabase)&&!/[?&]demo\b/.test(location.search);
let KSB=null,KUSER=null,KGRANT=false,KPULL=false,KPT=null,KSYNC='',KEMAIL='',KRSVPJ='';
/* shared plans (1.1): KPLAN = whose plan is open (owner id); KBT/KBJ = the server copy we last saw (for safe merging) */
/* A plan is an owner + a product row: 'wedding-planner' (their first wedding) or 'wedding-planner#xxxxxx' (more weddings, for wedding planners).
   KPLAN is its key: the owner id for the first wedding (as in 1.0), owner|product for the others. */
let KPO=null,KPP='wedding-planner',KPLAN=null,KPROD=false,KPLANS=[],KALLM=[],KMEM=[],KBT='',KBJ='',KPUSHING=false,KSHAREOK=true,KJOINED=0,KINV=null,KTICK=0,KDOWN=false;
const KAPPV='1.2';
const KBASE='https://kofvi.com/planner/wedding/';
{const st=document.createElement('style');st.textContent=`
#kGate{position:fixed;inset:0;z-index:200;display:grid;place-items:center;background:rgba(246,244,240,.96);backdrop-filter:blur(8px);padding:18px;overflow:auto}
#kGate[hidden]{display:none}
.kbox{background:#fff;border:1px solid var(--ink,#161614);border-radius:26px;max-width:440px;width:100%;padding:28px 26px;box-shadow:0 30px 60px -30px rgba(0,0,0,.35)}
.kbox h2{font-family:"Instrument Serif",serif;font-weight:400;font-size:36px;letter-spacing:-.02em;margin:6px 0 8px;line-height:1.05}
.kbox p{color:var(--mute,#6B6862);margin:0 0 14px;font-size:15px;line-height:1.5}
.kbrand{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.klang{width:auto!important;flex:none;min-height:0;margin-left:auto;align-self:center;font:inherit;font-size:13px;font-weight:600;border:1px solid var(--line,#E6E2DA);border-radius:999px;padding:6px 10px;background:#fff;color:var(--ink,#161614)}.kbrand b{font-family:"Instrument Serif",serif;font-weight:400;font-size:24px}.kbrand b em{color:var(--mute,#6B6862)}.kbrand small{color:var(--mute,#6B6862);font-size:12px;letter-spacing:.08em;text-transform:uppercase}
.kform{display:grid;gap:12px}.kform label{display:grid;gap:6px;font-size:13px;font-weight:600}.kform label small{font-weight:400;color:var(--mute,#6B6862)}
.kform input{font:inherit;font-size:16px;font-weight:500;border:1px solid var(--ink,#161614);border-radius:12px;padding:11px 14px;min-height:46px}
.kform .btn{width:100%;justify-content:center;min-height:48px}
.kerr{color:#B0402B!important;font-weight:600}.kok{color:#3F5A2B!important}
.ksteps{display:flex;gap:8px;margin:2px 0 4px}.ksteps span{flex:1;font-size:12px;font-weight:600;padding:7px 10px;border-radius:999px;background:#F1EFEA;color:var(--mute,#6B6862);text-align:center}.ksteps .on{background:var(--ink,#161614);color:#fff}.ksteps .done{background:#E4EBDD;color:#3F5A2B}
.kseg{display:grid;grid-template-columns:1fr 1fr;gap:4px;background:#F1EFEA;border-radius:999px;padding:4px;margin:0 0 14px}.kseg button{all:unset;cursor:pointer;text-align:center;font-size:14px;font-weight:600;padding:10px 8px;border-radius:999px;color:var(--mute,#6B6862)}.kseg button[aria-pressed=true]{background:#fff;color:var(--ink,#161614);box-shadow:0 1px 4px rgba(0,0,0,.12)}
.kform input.kbig{font-size:28px;letter-spacing:.4em;text-align:center;min-height:64px;font-weight:600}
.khelp{margin:16px 0 0;padding:14px 16px 14px 32px;background:#F6F4F0;border-radius:14px;font-size:13.5px;line-height:1.55;color:var(--mute,#6B6862)}.khelp li+li{margin-top:4px}
.kotp{display:flex;gap:8px;margin-top:4px}.kotp .btn{width:auto!important;flex:none;padding:0 22px}.kotp input{flex:1;letter-spacing:.3em;font-size:20px;text-align:center}
.kfoot{font-size:13px!important;margin:16px 0 0!important;text-align:center}.kfoot a,.kfoot button{color:var(--ink,#161614);font-weight:600;background:none;border:0;font:inherit;font-weight:600;cursor:pointer;text-decoration:underline;padding:0}
.kacct{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--mute,#6B6862);padding:8px 10px 0;text-decoration:none}.kacct i{width:7px;height:7px;border-radius:50%;background:#6E8B4E;flex:none}.kacct.saving i{background:#D9A441}.kacct.error i,.kacct.offline i{background:#B98F7A}
.kcard .krow{display:flex;align-items:center;gap:12px;justify-content:space-between;padding:12px 0;border-top:1px solid var(--line,#E6E2DA)}.kcard .krow:first-of-type{border-top:0}.kcard .krow b{display:block;font-weight:600}.kcard .krow small{display:block;color:var(--mute,#6B6862);font-size:13px}
.ksteps{margin:0 0 14px;padding-left:20px;line-height:1.6}`;document.head.appendChild(st)}

/* ---- sync ---- */
const kSet=st=>{KSYNC=st;const el=document.getElementById('kAcct');if(el)el.outerHTML=kAcctLine()};
window.__kAcct=()=>kAcctLine();
const kAcctLine=()=>{if(!KCLOUD||!KUSER)return '';const t={saving:'Saving…',synced:KPLAN&&(!kOwn()||KMEM.some(m=>m.member))?'Saved for everyone on this plan':'Saved to your account',offline:'Offline. Saved on this device',error:"Couldn't save. Trying again soon"}[KSYNC]||'Saved to your account';return `<a id="kAcct" class="kacct ${KSYNC}" href="#setup"><i></i><span>${t}</span></a>`};
/* the account layer changes a few bookkeeping fields: keep undo's baseline in step so this never reads as the buyer's own change */
const kKeep=()=>{const j=JSON.stringify(S);LAST=j;try{localStorage.setItem(K,j)}catch(e){}};
const kKey=(o,pr)=>!pr||pr===KPRODUCT?o:o+'|'+pr;
const kSetPlan=k=>{KPLAN=k||null;const i=k?k.indexOf('|'):-1;KPO=k?(i<0?k:k.slice(0,i)):null;KPP=i<0?KPRODUCT:k.slice(i+1)};
const kOwn=()=>!!(KUSER&&KPO&&KPO===KUSER.id);
const kShared=()=>KMEM.length>0||!kOwn();
const kWho=e=>{const m=KALLM.find(x=>x.email===String(e||'').toLowerCase()&&x.name);return m?m.name.split(/[ ,]/)[0]:String(e||'Someone').split('@')[0]};
/* ---- safe merging when two people edit at once ----
   base = the server copy we last saw. Whatever only one side changed is kept; when both changed the same field, the newest save wins.
   Lists with ids (guests, tables, vendors...) merge item by item, so two people adding guests both keep theirs. */
const KLOCAL=['view','look','calf','dseen','nseen','nread','_t','_uid','_by'];
const kEq=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b);
const kObj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const kIds=a=>Array.isArray(a)&&a.every(x=>kObj(x)&&x.id!=null);
function kMerge(b,l,r){if(kEq(l,r))return l;if(kEq(b,l))return r;if(kEq(b,r))return l;
  if(kObj(l)&&kObj(r)){const B=kObj(b)?b:{},o={};new Set([...Object.keys(l),...Object.keys(r)]).forEach(k=>{const iL=k in l,iR=k in r,iB=k in B;
    if(iL&&iR)o[k]=kMerge(B[k],l[k],r[k]);else if(iL){if(!(iB&&kEq(B[k],l[k])))o[k]=l[k]}else if(!(iB&&kEq(B[k],r[k])))o[k]=r[k]});return o}
  if(Array.isArray(l)&&Array.isArray(r)){const bb=Array.isArray(b)?b:[];
    if(kIds(l)&&kIds(r)&&kIds(bb)){const bm=new Map(bb.map(x=>[x.id,x])),rm=new Map(r.map(x=>[x.id,x])),lm=new Map(l.map(x=>[x.id,x])),o=[];
      l.forEach(x=>{if(rm.has(x.id))o.push(kMerge(bm.get(x.id),x,rm.get(x.id)));else if(!(bm.has(x.id)&&kEq(bm.get(x.id),x)))o.push(x)});
      r.forEach(x=>{if(!lm.has(x.id)&&!(bm.has(x.id)&&kEq(bm.get(x.id),x)))o.push(x)});return o}
    if(l.length===r.length&&r.length===bb.length)return l.map((x,i)=>kMerge(bb[i],x,r[i]));
    const pre=a=>a.length>=bb.length&&bb.every((x,i)=>kEq(a[i],x));
    if(pre(l)&&pre(r)){const ln=l.slice(bb.length);return l.concat(r.slice(bb.length).filter(x=>!ln.some(y=>kEq(x,y))))}
    return l}
  return l}
const kStrip=o=>{const c=Object.assign({},o);KLOCAL.forEach(k=>delete c[k]);return JSON.stringify(c)};
function kMergeTop(b,l,r){const m=kMerge(b||r,l,r);KLOCAL.forEach(k=>{if(k in l)m[k]=l[k];else delete m[k]});return m}
function kBase(t,obj){KBT=t;KBJ=JSON.stringify(obj);try{if(KBJ.length<1.5e6)localStorage.setItem('kofvi-wed-base',JSON.stringify({p:KPLAN,t,j:KBJ}));else localStorage.removeItem('kofvi-wed-base')}catch(e){try{localStorage.removeItem('kofvi-wed-base')}catch(e2){}}}
function kLoadBase(){try{const b=JSON.parse(localStorage.getItem('kofvi-wed-base')||'null');if(b&&b.p===KPLAN&&b.j){KBT=b.t;KBJ=b.j;return true}}catch(e){}return false}
const kBusy=()=>{if(KDOWN||document.querySelector('#layer .drawer,#layer .wel,.dragging'))return true;const a=document.activeElement;return !!a&&a!==document.body&&(/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||a.isContentEditable)&&!(a.closest&&a.closest('#kGate'))};
addEventListener('pointerdown',()=>{KDOWN=true},true);addEventListener('pointerup',()=>{KDOWN=false},true);addEventListener('pointercancel',()=>{KDOWN=false},true);
function kApply(obj){S=obj;S._uid=KPLAN;const j=JSON.stringify(S);LAST=j;try{localStorage.setItem(K,j)}catch(e){}applyS();UND.length=0;try{$('#undo').classList.remove('on')}catch(e){}
  if(P.selT&&!(S.tables||[]).some(t=>t.id===P.selT))P.selT=null;render()}
/* fetch the server copy and merge it with ours. Returns true (we still have changes to save), false (all in sync), 'busy', 'gone' or 'error'. */
async function kRefresh(quiet){const {data,error}=await KSB.from('planners').select('data,updated_at').eq('user_id',KPO).eq('product',KPP).maybeSingle();
  if(error)return 'error';if(!data||!data.data)return 'gone';if(data.updated_at===KBT)return kStrip(S)!==KBJ&&KBJ?true:false;if(kBusy())return 'busy';
  const r=data.data,base=KBJ?JSON.parse(KBJ):r,before=kStrip(S),m=kMergeTop(base,S,r);kBase(data.updated_at,r);
  const need=kStrip(m)!==kStrip(r);if(kStrip(m)!==before){kApply(m);if(!quiet&&r._by&&KUSER&&r._by!==KUSER.email)toast(KF('{name} updated the plan',{name:kWho(r._by)}))}else{S._uid=KPLAN;kKeep()}
  return need}
window.__kofviPush=()=>{if(!KCLOUD||!KSB||!KUSER||KPULL||!KGRANT||!KPLAN)return;kSet('saving');clearTimeout(KPT);KPT=setTimeout(()=>kPushNow(0),1500)};
async function kPushNow(n){KPT=null;if(KPUSHING){KPT=setTimeout(()=>kPushNow(n),700);return}KPUSHING=true;let again=false;
  try{const t=new Date().toISOString();S._uid=KPLAN;S._by=(KUSER&&KUSER.email)||'';kKeep();let res;
    if(KBT)res=await KSB.from('planners').update({data:S,updated_at:t}).eq('user_id',KPO).eq('product',KPP).eq('updated_at',KBT).select('updated_at');
    else if(kOwn())res=await KSB.from('planners').upsert({user_id:KPO,product:KPP,data:S,updated_at:t},{onConflict:'user_id,product'}).select('updated_at');
    else res={data:[]};
    if(res.error){kSet(navigator.onLine?'error':'offline');if(navigator.onLine)KPT=setTimeout(()=>kPushNow(0),15000);return}
    if(res.data&&res.data.length){kBase(res.data[0].updated_at,S);S._t=Date.parse(KBT);kKeep();kSet('synced');kRsvpPublish();return}
    /* someone else saved first: take their changes, keep ours, save again */
    const r=await kRefresh(true);
    if(r==='busy'){KPT=setTimeout(()=>kPushNow(n),2500);return}if(r==='gone')return kLost();if(r==='error'){kSet('error');KPT=setTimeout(()=>kPushNow(0),15000);return}
    if(r===true&&n<4)again=true;else kSet('synced')}
  catch(e){kSet(navigator.onLine?'error':'offline')}finally{KPUSHING=false}
  if(again)kPushNow(n+1)}
window.__kofviFlush=async()=>{if(KPT){clearTimeout(KPT);await kPushNow(0)}let i=0;while(KPUSHING&&i++<40)await new Promise(r=>setTimeout(r,150))};
async function kPull(){if(!KSB||!KUSER||!KGRANT||!KPLAN)return;KPULL=true;let push=false;
  try{const {data,error}=await KSB.from('planners').select('data,updated_at').eq('user_id',KPO).eq('product',KPP).maybeSingle();
    if(error){kSet(navigator.onLine?'error':'offline');return}
    if(data&&data.data&&data.data.std){const rt=Date.parse(data.updated_at),r=data.data;
      if(S._uid===KPLAN){/* our copy of this plan: merge, so changes made offline are kept */const base=kLoadBase()?JSON.parse(KBJ):(S._t>=rt?r:JSON.parse(JSON.stringify(S)));
        const m=kMergeTop(base,S,r);kBase(data.updated_at,r);push=kStrip(m)!==kStrip(r);if(kStrip(m)!==kStrip(S))kApply(m)}
      else{const d=JSON.parse(JSON.stringify(r));KLOCAL.forEach(k=>{if(k in S)d[k]=S[k];else delete d[k]});d._uid=KPLAN;kBase(data.updated_at,r);kApply(d)}
      S._t=rt;kKeep()}
    else if(!kOwn()){KGRANT=false;kNotReady();return}
    else if(S._uid!==KPLAN){/* a brand-new account or a new wedding: start from a clean plan, not whatever this device had */let f='';try{f=localStorage.getItem('kofvi-wed-fresh')}catch(e){}
      if(f!==KPLAN&&(S.seen||S._uid)){try{localStorage.removeItem(K);localStorage.setItem('kofvi-wed-fresh',KPLAN)}catch(e){}location.reload();return}
      S._uid=KPLAN;KBT='';KPULL=false;window.__kofviPush()}
    kSet('synced')}finally{KPULL=false}
  if(push)window.__kofviPush()}
/* live updates: while a plan is shared, check for other people's changes every few seconds */
async function kPoll(){if(!KUSER||!KGRANT||!KPLAN||document.hidden||KPT||KPUSHING||KPULL)return;KTICK++;
  if(KTICK%6===0||!kShared()||location.hash==='#setup')await kLoadPlans(true);if(!kShared())return;
  const {data,error}=await KSB.from('planners').select('updated_at').eq('user_id',KPO).eq('product',KPP).maybeSingle();if(error)return;if(!data)return kLost();
  if(data.updated_at!==KBT){const r=await kRefresh();if(r===true)window.__kofviPush();else if(r==='gone')kLost();if(r!=='busy')kRsvpPull()}}
/* ---- shared plans: who is on which plan ---- */
async function kLoadPlans(quiet){if(!KSHAREOK&&quiet)return;let j=0;try{const r=await KSB.rpc('plan_join');if(r.error){KSHAREOK=false}else{KSHAREOK=true;j=r.data||0}}catch(e){KSHAREOK=false}
  if(!KSHAREOK){KALLM=[];KMEM=[];KPLANS=KPROD?[{key:KUSER.id,owner:KUSER.id,product:KPRODUCT,mine:true}]:[];return 0}
  const {data:m,error}=await KSB.from('plan_members').select('owner,product,email,name,owner_email,member,invited_at,joined_at').like('product',KPRODUCT+'%').order('invited_at',{ascending:true});
  if(error)return j;const before=JSON.stringify(KALLM);KALLM=m||[];
  let mine=[];if(KPROD){const {data:op}=await KSB.from('planners').select('product,std:data->std').eq('user_id',KUSER.id).like('product',KPRODUCT+'%');
    mine=(op||[]).map(r=>({key:kKey(KUSER.id,r.product),owner:KUSER.id,product:r.product,mine:true,std:r.std}));if(!mine.some(p=>p.product===KPRODUCT))mine.unshift({key:KUSER.id,owner:KUSER.id,product:KPRODUCT,mine:true});
    if(KPLAN&&kOwn()&&!mine.some(p=>p.key===KPLAN))mine.push({key:KPLAN,owner:KUSER.id,product:KPP,mine:true});mine.sort((x,y)=>(x.product===KPRODUCT?0:1)-(y.product===KPRODUCT?0:1))}
  const sh=KALLM.filter(x=>x.member===KUSER.id&&x.owner!==KUSER.id);
  KPLANS=mine.concat(sh.map(x=>({key:kKey(x.owner,x.product),owner:x.owner,product:x.product,by:x.owner_email,at:x.joined_at})));
  const others=sh.map(x=>x.owner);if(others.length){const {data:pl}=await KSB.from('planners').select('user_id,product,std:data->std').like('product',KPRODUCT+'%').in('user_id',others);(pl||[]).forEach(r=>{const p=KPLANS.find(x=>x.key===kKey(r.user_id,r.product));if(p)p.std=r.std})}
  KPLANS.forEach(p=>{if(p.std)p.names=[p.std.a,p.std.b].filter(Boolean).join(' & ')});
  if(KPLAN){KMEM=KALLM.filter(x=>x.owner===KPO&&x.product===KPP&&x.member!==KUSER.id);if(!kOwn()){const me=KALLM.find(x=>x.owner===KPO&&x.product===KPP&&x.member===KUSER.id);if(!me&&KGRANT)return kLost()}}
  if(KGRANT)kNewPlans();if(quiet&&JSON.stringify(KALLM)!==before&&location.hash==='#setup'&&!kBusy())render();return j}
/* someone added me to their plan while I was on another one: offer to open it */
function kNewPlans(){let k=null;try{k=JSON.parse(localStorage.getItem('kofvi-wed-known')||'null')}catch(e){}const ids=KPLANS.map(p=>p.key);try{localStorage.setItem('kofvi-wed-known',JSON.stringify(ids))}catch(e){}
  const fresh=KPLANS.filter(p=>!p.mine&&p.key!==KPLAN&&!(k||[]).includes(p.key));if(!fresh.length||(!k&&!KPROD))return false;const p=fresh[fresh.length-1];
  const show=()=>{if(kBusy())return setTimeout(show,2000);$('#layer').innerHTML=`<div class="drawer" data-dclose><aside><div class="ch"><h3>${p.names?KF("You've been added to {names}'s plan",{names:esc(p.names)}):"You've been added to a shared plan"}</h3><button class="ib" data-dclose aria-label="Close">✕</button></div>
    <p class="meta" style="margin:0 0 16px">${KF('{who} shared their wedding plan with you. You can switch between them any time in Setup › Your weddings.',{who:esc(p.by||KTR('Someone'))})}</p><div class="kbtns"><button class="btn" data-kact="switch" data-o="${esc(p.key)}">Open it now</button><button class="ghost" data-dclose>Later</button></div></aside></div>`};show();return true}
function kChoosePlan(){let st='';try{st=localStorage.getItem('kofvi-wed-plan')||''}catch(e){}
  if(KJOINED>0){const n=KPLANS.filter(p=>!p.mine).sort((a,b)=>String(b.at).localeCompare(String(a.at)))[0];if(n)return n.key}
  if(st&&(KPLANS.some(p=>p.key===st)||(KPROD&&st.startsWith(KUSER.id+'|'+KPRODUCT+'#'))))return st;return KPLANS.length?KPLANS[0].key:null}
async function kSwitch(key){if(key===KPLAN)return;await window.__kofviFlush();if(!navigator.onLine||KSYNC==='error'||KSYNC==='offline'||KPT){toast("You're offline. Your changes are saved on this device; switch weddings once you're back online.");return}try{localStorage.setItem('kofvi-wed-plan',key);localStorage.removeItem(K);localStorage.removeItem('kofvi-wed-base')}catch(e){}location.hash='#home';location.reload()}
function kLost(){if(kOwn())return;try{localStorage.removeItem('kofvi-wed-plan');localStorage.removeItem(K);localStorage.removeItem('kofvi-wed-base')}catch(e){}KGRANT=false;
  kGate(`<h2>You're no longer on this plan</h2><p>The person who shared it removed you, or you left it. Nothing in the plan was deleted, and they can add you again any time.</p><button class="btn" type="button" data-kact="reload" style="width:100%;justify-content:center;min-height:48px">Continue</button>`)}
function kNotReady(){const p=KPLANS.find(x=>x.key===KPLAN)||{};kGate(`<h2>This plan isn't ready yet</h2><p>${KF("{who} hasn't opened their planner yet. Ask them to open it once, then come back here.",{who:esc(p.by||KTR('The person who invited you'))})}</p>
  <button class="btn" type="button" data-kact="reload" style="width:100%;justify-content:center;min-height:48px">Try again</button><p class="kfoot"><button type="button" data-kact="signout">Sign out</button></p>`)}

/* ---- RSVP: publish the guest-facing page, collect replies ---- */
const kNorm=n=>String(n||'').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g,'').replace(/[^\p{L}\s'-]/gu,'').replace(/['-]/g,'').replace(/\s+/g,' ').trim();
const kHash=async n=>{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('kofvi-rsvp:'+kNorm(n)));return [...new Uint8Array(b)].slice(0,6).map(x=>x.toString(16).padStart(2,'0')).join('')};
const kAbs=u=>!u?KBASE+'img/c2.webp':/^img\//.test(u)?KBASE+u:u;
async function kRsvpData(){const Q=rq(),ev=evList();const inv={};
  for(const g of G){inv[await kHash(g.n)]=ev.filter(e=>invited(g,e)).map(e=>e.id)}
  const bi={};['meal','diet','events','plus','song','note'].forEach(k=>{bi[k]=bq(k)});
  return {a:S.std.a,b:S.std.b,d:S.std.d,p:(S.std.p||'').split(' · ')[0],img:kAbs(S.rimg.rsvp||S.std.img),q:{meal:!!Q.meal,diet:!!Q.diet,events:!!Q.events,plus:!!Q.plus,song:!!Q.song,note:!!Q.note},bi,custom:(Q.custom||[]).map(c=>({id:c.id,q:c.q,t:c.t,o:c.o||[]})),ev:ev.map(e=>({id:e.id,n:e.n,day:e.day||'',tm:e.tm||''})),inv,only:!!S.ronly,look:S.look||'Outline',lang:S.rlang||KI.lang}}
async function kRsvpPublish(){if(!KSB||!KUSER||!KGRANT||!KPLAN||S.mode!=='own')return;try{const d=await kRsvpData();const j=JSON.stringify(d);if(j===KRSVPJ)return;
  let code=rcode();let {error}=await KSB.from('rsvp_pages').upsert({code,owner:KPO,product:KPP,data:d,updated_at:new Date().toISOString()},{onConflict:'code'});
  if(error&&/row-level|duplicate|policy/i.test(error.message||'')){S.rcode=null;code=rcode();({error}=await KSB.from('rsvp_pages').upsert({code,owner:KPO,product:KPP,data:d,updated_at:new Date().toISOString()},{onConflict:'code'}))}
  if(!error)KRSVPJ=j}catch(e){}}
async function kRsvpPull(){if(!KSB||!KUSER||!KGRANT||!KPLAN)return;try{const done=new Set(S.rin||[]);
  const {data,error}=await KSB.from('rsvp_replies').select('id,reply,created_at').eq('owner',KPO).eq('code',S.rcode||'-').order('id',{ascending:true}).limit(1000);if(error||!data)return;
  const fresh=data.filter(r=>!done.has(r.id));if(!fresh.length)return;
  const hs={};for(const g of G)hs[await kHash(g.n)]=g;
  const names=[];fresh.forEach(r=>{try{kApplyReply(r.reply||{},hs,r.id,Date.parse(r.created_at));names.push((r.reply&&r.reply.name)||'A guest')}catch(e){}(S.rin=S.rin||[]).push(r.id)});
  save();render();toast(names.length===1?KF('{name} just RSVPed',{name:names[0].split(' ')[0]}):names.length+' new RSVPs in your guest list')}catch(e){}}
function kApplyReply(r,hs,rid,at){const a=r.a==='Declined'?'Declined':'Attending';let g=hs[r.h]||G.find(x=>kNorm(x.n)===kNorm(r.name));if(!g&&S.ronly)return;
  if(!g){const id='r'+rid;g={id,n:String(r.name||'Guest').slice(0,80),email:'',side:'Both',rs:a,meal:'',diet:'',ph:''};S.added=S.added||[];S.added.push(g);G.push(g);hs[r.h]=g}
  const v={rs:a};if(a==='Attending'){if(r.meal)v.meal=String(r.meal).slice(0,60);if(r.diet!=null)v.diet=String(r.diet).slice(0,60)}
  Object.assign(g,v);S.ge=S.ge||{};S.ge[g.id]=Object.assign(S.ge[g.id]||{},v);S.rs[g.id]=a;if(a!=='Attending')delete S.seat[g.id];
  const an={at:at||Date.now()};['plus','song','note'].forEach(k=>{if(r[k])an[k]=String(r[k]).slice(0,500)});Object.entries(r.c||{}).forEach(([k,x])=>{if(x)an[k]=String(x).slice(0,300)});S.rans=S.rans||{};S.rans[g.id]=an;
  S.gevr=S.gevr||{};const e={};evList().forEach(ev=>{e[ev.id]=a==='Declined'?'no':(r.ev&&r.ev[ev.id]==='yes'?'yes':(r.ev&&r.ev[ev.id]==='no'?'no':undefined))});Object.keys(e).forEach(k=>e[k]===undefined&&delete e[k]);S.gevr[g.id]=e}

/* ---- sign-in and unlock gate ---- */
function kGate(html){let g=document.getElementById('kGate');if(!g){g=document.createElement('div');g.id='kGate';document.body.appendChild(g)}g.hidden=false;
  g.innerHTML=`<div class="kbox" role="dialog" aria-modal="true" aria-label="Kofvi account"><div class="kbrand"><b data-noi18n>The Wedding <em>Edit</em></b><small>by Kofvi</small>${KI.LANGS.length>1?`<select id="kLang" class="klang" aria-label="Language">${KI.LANGS.map(([c,n])=>`<option value="${c}"${c===KI.lang?' selected':''}>${n}</option>`).join('')}</select>`:''}</div>${html}</div>`;setTimeout(()=>{const f=g.querySelector('input');f&&f.focus()},50)}
function kUngate(){const g=document.getElementById('kGate');if(g){g.hidden=true;g.innerHTML=''}}
function kLogin(msg,mode){if(!mode&&!msg){try{const g=JSON.parse(sessionStorage.getItem('kofvi-wed-gate')||'null');sessionStorage.removeItem('kofvi-wed-gate');if(g){mode=g.m;if(g.e)setTimeout(()=>{const f=document.getElementById('kEmail');if(f&&!f.value)f.value=g.e;const c=document.getElementById('kCode');if(c&&g.c)c.value=g.c},0)}}catch(e){}}const pend=kPend();if(!msg&&pend&&mode!=='start')return kCodeScreen(pend.email);if(!mode&&/[?&]invite\b/.test(location.search))mode='inv';
  if(mode==='inv')return kGate(`<div class="ksteps"><span class="on">1 Your email</span><span>2 Your code</span></div><h2>Join a shared plan</h2><p>Someone added you to their wedding plan. Type the email they invited, and we'll send you a short code. No access code needed.</p>
  <form id="kLoginF" class="kform" data-mode="inv"><label>The email you were invited with<input id="kEmail" type="email" required autocomplete="email" placeholder="you@example.com" value="${esc(kLastEmail())}"></label>
  <button class="btn" type="submit" id="kBtn">Email me my code</button><div id="kMsg">${msg?`<p class="kerr">${esc(msg)}</p>`:''}</div></form>
  <p class="kfoot">Bought the planner on Etsy? <button type="button" data-kact="mode" data-m="new">Sign in here</button></p>`);
  mode=(mode==='new'||mode==='back')?mode:(kWasHere()?'back':'new');
  kGate(`<div class="ksteps"><span class="on">1 Your details</span><span>2 Your code</span></div><h2>Sign in to your planner</h2><p>No password needed. We email you a short code, you type it here, and you're in.</p>
  <div class="kseg" role="group"><button type="button" data-kact="mode" data-m="new" aria-pressed="${mode==='new'}">First time here</button><button type="button" data-kact="mode" data-m="back" aria-pressed="${mode==='back'}">I've signed in before</button></div>
  <form id="kLoginF" class="kform" data-mode="${mode}"><label>Your email<input id="kEmail" type="email" required autocomplete="email" placeholder="you@example.com" value="${esc(kLastEmail())}"></label>
  ${mode==='new'?'<label>Access code <small>from the PDF you downloaded on Etsy</small><input id="kCode" required autocomplete="off" placeholder="e.g. KOFVI-WED-XXXX"></label>':''}
  <button class="btn" type="submit" id="kBtn">Email me my code</button><div id="kMsg">${msg?`<p class="kerr">${esc(msg)}</p>`:''}</div></form>
  <p class="kfoot">Invited to someone's plan? <button type="button" data-kact="mode" data-m="inv">Join it here</button></p>
  <p class="kfoot" style="margin-top:6px!important">Just looking? <a href="?demo">Try the demo</a>, no sign-in needed · <a href="/planner/">All Kofvi planners</a></p>`)}
function kCodeScreen(email,note){KEMAIL=email;kGate(`<div class="ksteps"><span class="done">1 Your details</span><span class="on">2 Your code</span></div><h2>Check your email</h2>
  <p>${KF('We sent a sign-in code to <b>{email}</b>. Open that email, then type the code here.',{email:esc(email)})}</p>
  <div class="kform"><label>Code from the email<input id="kOtp" class="kbig" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="••••••"></label>
  <button class="btn" type="button" data-kact="otp" id="kOtpBtn">Open my planner</button><div id="kOtpMsg">${note?`<p class="kok">${esc(note)}</p>`:''}</div></div>
  <ul class="khelp"><li>No email after a minute? Check <b>Spam</b> or <b>Promotions</b>.</li><li>The code works on any phone, tablet or computer. Just type it here.</li><li>Each code works once, for one hour. Use the newest email.</li></ul>
  <p class="kfoot"><button type="button" data-kact="resend">Send a new code</button> · <button type="button" data-kact="restart">Use a different email</button></p>`)}
function kPend(){try{const p=JSON.parse(localStorage.getItem('kofvi-wed-pending')||'null');if(p&&Date.now()-p.t<3600e3)return p}catch(e){}return null}
function kSetPend(email,code,inv){try{if(email)localStorage.setItem('kofvi-wed-pending',JSON.stringify({email,code:code||'',inv:!!inv,t:Date.now()}));else localStorage.removeItem('kofvi-wed-pending');if(email)localStorage.setItem('kofvi-wed-email',email)}catch(e){}}
function kLastEmail(){try{return localStorage.getItem('kofvi-wed-email')||''}catch(e){return ''}}
function kWasHere(){return !!kLastEmail()}
async function kSend(email,code,inv){if(code){const {data:prod,error}=await KSB.rpc('code_product',{p_code:code});if(error)return "We couldn't check the code. Check your connection and try again.";if(!prod)return "That access code isn't right. Copy it exactly as it appears in your Etsy PDF.";if(prod!==KPRODUCT)return 'This code is for a different Kofvi planner. Open that planner from kofvi.com/planner.';try{localStorage.setItem('kofvi-pending-code',code)}catch(e){}}
  const {error}=await KSB.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+location.pathname,shouldCreateUser:!!code||!!inv,data:code?{access_code:code}:undefined}});
  if(error){if(inv&&/database error|access code|saving new user/i.test(error.message))return "This email hasn't been invited yet. Ask the person who shared the plan to add this exact email, then try again.";
    if(/signups not allowed|not found|otp_disabled/i.test(error.message))return inv?"This email hasn't been invited yet. Ask the person who shared the plan to add this exact email, then try again.":"We don't have an account for this email yet. Tap “First time here” and add the access code from your Etsy PDF.";if(/rate limit/i.test(error.message))return 'Too many emails were sent just now. Please wait a few minutes, then try again.';if(/security purposes|seconds/i.test(error.message))return 'Please wait a minute before asking for another code.';return error.message}
  kSetPend(email,code,inv);return ''}
function kUnlock(msg){kGate(`<h2>Unlock your planner</h2><p>${KF("You're signed in as <b>{email}</b>, but The Wedding Edit isn't on your account yet. Enter the access code from your Etsy download.",{email:esc(KUSER.email||'')})}</p><p style="font-size:14px">${KF("Were you invited to someone's plan? Ask them to add <b>{email}</b> in Setup › Share this plan, then tap {check}.",{email:esc(KUSER.email||KTR('this email')),check:`<button type="button" data-kact="reload" style="all:unset;cursor:pointer;font-weight:600;text-decoration:underline;color:var(--ink,#161614)">${KTR('Check again')}</button>`})}</p>
  <form id="kUnlockF" class="kform"><label>Access code<input id="kUCode" required autocomplete="off" placeholder="e.g. KOFVI-WED-XXXX"></label><button class="btn" type="submit" id="kUBtn">Unlock</button>${msg?`<p class="kerr">${esc(msg)}</p>`:''}</form>
  <p class="kfoot"><a href="?demo">Try the demo</a> · <a href="/planner/">All Kofvi planners</a> · <button type="button" data-kact="signout">Sign out</button></p>`)}
async function kDoLogin(){const email=document.getElementById('kEmail').value.trim(),ce=document.getElementById('kCode'),code=ce?ce.value.trim():'',out=document.getElementById('kMsg'),btn=document.getElementById('kBtn'),inv=document.getElementById('kLoginF').dataset.mode==='inv';if(!email)return;
  btn.disabled=true;btn.textContent='Sending…';let err;try{err=await kSend(email,code,inv)}catch(e){err="We couldn't reach the sign-in service. Check your connection and try again."}
  if(err){out.innerHTML=`<p class="kerr">${esc(err)}</p>`;btn.disabled=false;btn.textContent='Email me my code';return}kCodeScreen(email)}
async function kResend(){const p=kPend()||{email:KEMAIL,code:''};if(!p.email)return kLogin('', 'start');const m=document.getElementById('kOtpMsg');m.innerHTML='<p class="kok">Sending a new code…</p>';let err;try{err=await kSend(p.email,p.code,p.inv)}catch(e){err="We couldn't reach the sign-in service. Check your connection and try again."}
  m.innerHTML=err?`<p class="kerr">${esc(err)}</p>`:'<p class="kok">New code sent. Use the code from the newest email.</p>'}
async function kDoOtp(){const i=document.getElementById('kOtp'),b=document.getElementById('kOtpBtn'),m=document.getElementById('kOtpMsg');const token=(i&&i.value||'').replace(/\D/g,'');if(!KEMAIL)return;if(!token){m.innerHTML='<p class="kerr">Type the code from the email first.</p>';return}b.disabled=true;b.textContent='Checking…';
  const {error}=await KSB.auth.verifyOtp({email:KEMAIL,token,type:'email'});
  if(error){b.disabled=false;b.textContent='Open my planner';m.innerHTML=`<p class="kerr">${/expired|invalid/i.test(error.message)?"That code didn't work. Use the code from the newest email (each code works once, for one hour), or tap “Send a new code”.":esc(error.message)}</p>`;return}kSetPend('');b.textContent='Opening…'}
async function kHas(){try{const pc=localStorage.getItem('kofvi-pending-code');if(pc){await KSB.rpc('redeem_access_code',{p_code:pc});localStorage.removeItem('kofvi-pending-code')}}catch(e){}
  const {data,error}=await KSB.from('user_products').select('product').eq('user_id',KUSER.id).eq('product',KPRODUCT).maybeSingle();if(error)return null;KPROD=!!data;return KPROD}
async function kDoUnlock(){const code=document.getElementById('kUCode').value.trim(),btn=document.getElementById('kUBtn');if(!code)return;btn.disabled=true;btn.textContent='Checking…';
  const {data:prod}=await KSB.rpc('code_product',{p_code:code});if(prod&&prod!==KPRODUCT)return kUnlock('This code is for a different Kofvi planner. Open that planner from kofvi.com/planner.');
  const {data,error}=await KSB.rpc('redeem_access_code',{p_code:code});if(error||data!==KPRODUCT)return kUnlock(error?"We couldn't check the code. Check your connection and try again.":"That access code isn't right. Copy it exactly as it appears in your Etsy download.");await kOpen()}
async function kOpen(){const ok=await kHas();if(ok===null){if(S._uid){kSetPlan(S._uid);kLoadBase();KGRANT=true;kUngate();kSet('offline');render();return}kLogin("We couldn't reach your account. Check your connection and refresh.");return}
  kSetPend('');try{KUSER&&KUSER.email&&localStorage.setItem('kofvi-wed-email',KUSER.email)}catch(e){}
  KJOINED=await kLoadPlans();kSetPlan(kChoosePlan());if(!KPLAN){KGRANT=false;kUnlock();return}try{localStorage.setItem('kofvi-wed-plan',KPLAN)}catch(e){}
  KMEM=KALLM.filter(x=>x.owner===KPO&&x.product===KPP&&x.member!==KUSER.id);KGRANT=true;await kPull();if(!KGRANT)return;
  if(/[?&](code|invite)\b/.test(location.search))history.replaceState(null,'',location.pathname+location.hash);
  kUngate();kSet('synced');render();if(!S.seen&&kOwn())setTimeout(welcome,300);else if(!kNewPlans())setTimeout(kNews,500);kRsvpPublish();kRsvpPull()}
async function kBoot(){KSB=window.supabase.createClient(KCFG.supabaseUrl,KCFG.supabaseKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce'}});
  let ses=null;try{ses=(await KSB.auth.getSession()).data.session}catch(e){}
  if(!ses){if(!navigator.onLine&&S._uid){KUSER={id:String(S._uid).split('|')[0],email:''};kSetPlan(S._uid);kLoadBase();KGRANT=true;kUngate();kSet('offline');return}
    kLogin(/error_description=([^&]+)/.test(location.href)?decodeURIComponent(RegExp.$1.replace(/\+/g,' ')):/[?&]code=/.test(location.search)&&!kPend()?"That button opened in a different app than the one you signed in from. Ask for a new code below, then type the code from the email.":'')}
  else{KUSER=ses.user;await kOpen()}
  KSB.auth.onAuthStateChange((ev,s)=>{if(ev==='SIGNED_IN'&&s&&(!KUSER||KUSER.id!==s.user.id)){KUSER=s.user;kOpen()}if(ev==='SIGNED_OUT'){KUSER=null;KGRANT=false;kLogin()}});
  addEventListener('focus',()=>{if(KUSER&&KGRANT&&KPLAN&&!KPT&&!KPUSHING&&!kBusy())kRefresh().then(r=>{if(r===true)window.__kofviPush();else if(r==='gone')kLost();kRsvpPull()})});
  setInterval(kPoll,5000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)kPoll()});
  setInterval(()=>{if(KUSER&&KGRANT&&!document.hidden)kRsvpPull()},60000);
  addEventListener('online',()=>{if(KUSER)window.__kofviPush()})}
document.addEventListener('change',e=>{if(e.target&&e.target.id==='kLang'){const f=document.getElementById('kLoginF'),em=document.getElementById('kEmail'),cd=document.getElementById('kCode');
  try{if(f)sessionStorage.setItem('kofvi-wed-gate',JSON.stringify({m:f.dataset.mode,e:em?em.value:'',c:cd?cd.value:''}))}catch(x){}KI.set(e.target.value);location.reload()}},true);
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&e.target.id==='kOtp'){e.preventDefault();kDoOtp()}},true);
document.addEventListener('submit',e=>{if(e.target.id==='kLoginF'){e.preventDefault();kDoLogin()}else if(e.target.id==='kUnlockF'){e.preventDefault();kDoUnlock()}},true);
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-kact]');if(!t)return;e.stopPropagation();const a=t.dataset.kact;
  if(a==='signout'&&KSB){if(confirm('Sign out on this device? Your plan stays safe in your account.')){KSB.auth.signOut();try{localStorage.removeItem(K);localStorage.removeItem('kofvi-wed-base');localStorage.removeItem('kofvi-wed-plan')}catch(e){}}}
  else if(a==='otp')kDoOtp();else if(a==='resend')kResend();else if(a==='restart'){kSetPend('');kLogin('','start')}else if(a==='mode'){const f=document.getElementById('kEmail');const v=f?f.value:'';kLogin('',t.dataset.m);const g=document.getElementById('kEmail');if(g&&v)g.value=v}else if(a==='install')kInstall();else if(a==='reload')location.reload();else if(a==='invite')kInvite();else if(a==='rm')kRemove(t.dataset.e);else if(a==='leave')kLeave();
  else if(a==='copyinv')kCopy(kInvMsg(t.dataset.e,t.dataset.n),'Invite copied. Paste it in a text or email.');else if(a==='switch')kSwitch(t.dataset.o);else if(a==='news')kNews(true);else if(a==='newplan')kNewPlan();else if(a==='delplan')kDelPlan(t.dataset.o);else if(a==='invdone'){KINV=null;render()}},true);

/* ---- Home Screen + offline ---- */
let KBIP=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();KBIP=e});
const kStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const kIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function kInstall(){if(KBIP){KBIP.prompt();KBIP.userChoice.finally(()=>{KBIP=null;render()});return}
  $('#layer').innerHTML=`<div class="drawer" data-dclose><aside><div class="ch"><h3>Add it to your Home Screen</h3><button class="ib" data-dclose aria-label="Close">✕</button></div><p class="meta" style="margin:0 0 12px">Then it opens like an app, full screen, with one tap.</p>${kIOS()?`<ol class="ksteps"><li>Open <b>kofvi.com/planner/wedding</b> in <b>Safari</b>.</li><li>Tap the <b>Share</b> button (the square with an arrow).</li><li>Tap <b>Add to Home Screen</b>, then <b>Add</b>.</li></ol>`:`<ol class="ksteps"><li>Open <b>kofvi.com/planner/wedding</b> in <b>Chrome</b> or <b>Edge</b>.</li><li>Open the browser menu (⋮).</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li></ol>`}<button class="btn" data-dclose>Got it</button></aside></div>`}
if(KCLOUD&&'serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));

/* ---- Share this plan (Setup) ---- */
const kNames=()=>[S.std&&S.std.a,S.std&&S.std.b].filter(Boolean).join(' & ')||KTR('this wedding');
const KINVURL='kofvi.com/planner/wedding/?invite';
const kInvMsg=(email,name)=>KF(name?'Hi {name}!':'Hi!',{name:String(name||'').split(/[ ,]/)[0]})+' '+KF("I've added you to {names}'s wedding plan in The Wedding Edit, so we can plan it together.\n\n1. Open {url}\n2. Type this email: {email}\n3. Type the short code we email you.\n\nIt works on any phone, tablet or computer, and everything we change saves for both of us.",{names:kNames(),url:KINVURL,email});
async function kCopy(txt,msg){try{await navigator.clipboard.writeText(txt)}catch(e){const ta=document.createElement('textarea');ta.value=txt;ta.style.cssText='position:fixed;opacity:0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy')}catch(e2){}ta.remove()}toast(msg)}
async function kInvite(){const e=document.getElementById('kInvE'),n=document.getElementById('kInvN'),m=document.getElementById('kInvMsg'),b=document.getElementById('kInvB');const email=(e.value||'').trim().toLowerCase(),name=(n.value||'').trim();
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){m.innerHTML='<p class="kerr">Type their full email address, like name@gmail.com.</p>';e.focus();return}
  b.disabled=true;b.textContent='Adding…';const {data,error}=await KSB.rpc('plan_invite',{p_product:KPP,p_email:email,p_name:name||null});b.disabled=false;b.textContent='Add to this plan';
  const msg=error?"We couldn't add them. Check your connection and try again.":{self:"That's your own email. Add the other person's email.",exists:'This email is already on your plan.',limit:'A plan can have up to 10 people. Remove someone to add a new person.','bad-email':'Type their full email address, like name@gmail.com.',denied:"Only the person who owns this plan can add people."}[data]||'';
  if(msg){m.innerHTML=`<p class="kerr">${esc(msg)}</p>`;return}KINV={email,name};await kLoadPlans();render();toast(KF('{name} added. Now send them the invite.',{name:kFirst(name)||email}))}
async function kRemove(email){const x=KMEM.find(m=>m.email===email);if(!x)return;if(!confirm(KF("Remove {name} from this plan? They won't be able to open it any more. Nothing in the plan is deleted.",{name:x.name||x.email})))return;
  const {error}=await KSB.from('plan_members').delete().eq('owner',KPO).eq('product',KPP).eq('email',email);if(error){toast("Couldn't remove them. Try again.");return}if(KINV&&KINV.email===email)KINV=null;await kLoadPlans();render();toast(KF('{name} removed from the plan',{name:x.name||x.email}))}
async function kLeave(){if(!confirm(KF("Leave {names}'s plan? You won't see it any more unless they add you again.",{names:kNames()})))return;await window.__kofviFlush();
  const {error}=await KSB.from('plan_members').delete().eq('owner',KPO).eq('product',KPP).eq('member',KUSER.id);if(error){toast("Couldn't leave the plan. Try again.");return}
  try{localStorage.removeItem('kofvi-wed-plan');localStorage.removeItem(K);localStorage.removeItem('kofvi-wed-base')}catch(e){}location.hash='#home';location.reload()}
const kFirst=n=>String(n||'').split(/[ ,]/)[0];
const kChip=(t,c)=>`<span class="kchip ${c||''}">${t}</span>`;
const kPerson=(title,sub,chip,btns)=>`<div class="krow kper"><div class="kav">${esc((title||'?').trim()[0]||'?').toUpperCase()}</div><div style="flex:1;min-width:0"><b>${esc(title)}</b>${sub?`<small>${esc(sub)}</small>`:''}</div>${chip}${btns||''}</div>`;
function kShareCard(){if(!KCLOUD||!KUSER||!KPLAN)return '';
  if(!KSHAREOK)return kOwn()?`<div class="card kcard" style="margin-top:16px"><span class="eyebrow">Plan together</span><h3 style="margin:4px 0 6px">Share this plan</h3><p class="meta" style="margin:0">Sharing is being switched on for your account. Please check again in a little while.</p></div>`:'';
  const me=KUSER.email||'You';let rows='';
  if(kOwn()){rows=kPerson('You',me,kChip('Owner','own'))+KMEM.map(m=>kPerson(m.name||m.email,m.name?m.email:'',m.member?kChip('Joined','ok'):kChip('Invited','wait'),
      `<span class="kbtns">${m.member?'':`<button class="ghost" data-kact="copyinv" data-e="${esc(m.email)}" data-n="${esc(m.name||'')}">Copy invite</button>`}<button class="ghost" data-kact="rm" data-e="${esc(m.email)}" aria-label="${esc(KF('Remove {name}',{name:m.name||m.email}))}">Remove</button></span>`)).join('')}
  else{const own=(KPLANS.find(p=>p.key===KPLAN)||{}).by||'';rows=kPerson(own||'Plan owner','',kChip('Owner','own'))+kPerson('You',me,kChip('Can edit','ok'))+KMEM.map(m=>kPerson(m.name||m.email,m.name?m.email:'',m.member?kChip('Can edit','ok'):kChip('Invited','wait'))).join('')}
  const inv=KINV&&KMEM.some(m=>m.email===KINV.email&&!m.member)?`<div class="kinv"><b>${KF('Now send {name} the invite',{name:esc(kFirst(KINV.name)||KINV.email)})}</b><p class="meta" style="margin:4px 0 10px">${KF('They open the link, type <b>{email}</b>, and type the code we email them. No access code needed.',{email:esc(KINV.email)})}</p>
    <pre class="kmsg">${esc(kInvMsg(KINV.email,KINV.name))}</pre><div class="kbtns" style="flex-wrap:wrap"><button class="btn" data-kact="copyinv" data-e="${esc(KINV.email)}" data-n="${esc(KINV.name)}">Copy invite</button>
    <a class="ghost" href="mailto:${encodeURIComponent(KINV.email)}?subject=${encodeURIComponent(KTR('Our wedding plan in The Wedding Edit'))}&body=${encodeURIComponent(kInvMsg(KINV.email,KINV.name))}">Email it</a><button class="ghost" data-kact="invdone">Done</button></div></div>`:'';
  const form=kOwn()?`<div class="kform kinvf"><label>Their email<input id="kInvE" type="email" autocomplete="off" placeholder="name@example.com"></label><label><span>Name or role <small>(optional)</small></span><input id="kInvN" type="text" autocomplete="off" placeholder="e.g. Mason, groom"></label>
    <button class="btn" type="button" data-kact="invite" id="kInvB">Add to this plan</button><div id="kInvMsg"></div></div>`:`<div class="krow"><div><b>Leave this plan</b><small>You can be added again any time.</small></div><button class="ghost" data-kact="leave">Leave</button></div>`;
  return `<div class="card kcard kshare" id="kShare" style="margin-top:16px"><div class="ch"><div><span class="eyebrow">Plan together</span><h3 style="margin:4px 0 0">${kOwn()?'Share this plan':KF("You're on {names}'s plan",{names:esc(kNames())})}</h3></div></div>
  <p class="meta" style="margin:6px 0 4px">${kOwn()?'Add your partner, your wedding planner or family. Each person signs in with their own email, on their own phone, tablet or computer, and you all edit this same plan. Changes show up for everyone within seconds.':'Everyone below can open and edit this plan. Your changes save for all of them within seconds.'}</p>
  ${rows}${inv}${form}</div>`}
function kPlansCard(){if(!KCLOUD||!KUSER||(!KPROD&&KPLANS.length<2))return '';
  const row=p=>kPerson(p.names||(p.mine?'New wedding':'Shared plan'),p.mine?(p.product===KPRODUCT?'Your first wedding':'Your wedding'):KF('Shared by {who}',{who:p.by||''}),
    p.key===KPLAN?kChip('Open now','ok'):`<span class="kbtns"><button class="ghost" data-kact="switch" data-o="${esc(p.key)}">Open</button>${p.mine&&p.product!==KPRODUCT?`<button class="ghost" data-kact="delplan" data-o="${esc(p.key)}">Delete</button>`:''}</span>`);
  return `<div class="card kcard" id="kPlans" style="margin-top:16px"><div class="ch"><div><span class="eyebrow">Your weddings</span><h3 style="margin:4px 0 0">${KPLANS.length>1?'Switch wedding':'Planning more than one wedding?'}</h3></div></div>
  <p class="meta" style="margin:6px 0 4px">${KPROD?'Wedding planners: give each couple their own plan, then share it with them. Every wedding keeps its own guests, budget, seating and RSVP page.':'Plans other people shared with you.'}</p>
  ${KPLANS.map(row).join('')}${KPROD?`<div class="krow"><div><b>Start a new wedding</b><small>A fresh, empty plan. Your other weddings stay as they are.</small></div><button class="btn" data-kact="newplan">+ New wedding</button></div>`:''}</div>`}
async function kNewPlan(){if(!KPROD)return;const id=Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>'abcdefghjkmnpqrstuvwxyz23456789'[x%31]).join('');await kSwitch(kKey(KUSER.id,KPRODUCT+'#'+id))}
async function kDelPlan(key){const p=KPLANS.find(x=>x.key===key);if(!p||!p.mine||p.product===KPRODUCT)return;
  if(!confirm(p.names?KF("Delete {names}'s wedding plan? Everything in it is deleted for you and everyone it's shared with. This can't be undone.",{names:p.names}):"Delete this wedding plan? Everything in it is deleted for you and everyone it's shared with. This can't be undone."))return;
  await KSB.from('plan_members').delete().eq('owner',KUSER.id).eq('product',p.product);await KSB.from('rsvp_pages').delete().eq('owner',KUSER.id).eq('product',p.product);
  const {error}=await KSB.from('planners').delete().eq('user_id',KUSER.id).eq('product',p.product);if(error){toast("Couldn't delete it. Try again.");return}await kLoadPlans();render();toast(KF('{name} deleted',{name:p.names||KTR('The wedding')}))}
/* ---- version + What's new ---- */
function kNews(force){let seen='';try{seen=localStorage.getItem('kofvi-wed-v')||''}catch(e){}if(!force&&(seen===KAPPV||!S.seen))return;if(!force&&kBusy())return setTimeout(kNews,2000);try{localStorage.setItem('kofvi-wed-v',KAPPV)}catch(e){}
  const joined=!kOwn()&&KJOINED>0;
  $('#layer').innerHTML=`<div class="drawer" data-dclose><aside><div class="ch"><h3>${joined?KF("Welcome to {names}'s plan",{names:esc(kNames())}):KF("What's new in {v}",{v:KAPPV})}</h3><button class="ib" data-dclose aria-label="Close">✕</button></div>
  ${joined?`<p class="meta" style="margin:0 0 12px">${KF('{who} shared this plan with you. Everything you add or change saves for everyone on the plan, on every device.',{who:esc((KPLANS.find(p=>p.key===KPLAN)||{}).by||KTR('They'))})}</p><button class="btn" data-dclose>Start planning</button>`:
  `<p class="meta" style="margin:0 0 12px">Version ${KAPPV} · December 2026</p><ul class="knews"><li><b>Your language.</b> The Wedding Edit now speaks English, Ukrainian, French and Spanish. Change it in Setup › Language.</li><li><b>RSVP page in your guests' language.</b> Pick it on the RSVP page. Dates and times show the local way.</li><li><b>Your currency everywhere.</b> The currency you choose in Setup now shows on every amount, including the Ukrainian hryvnia.</li><li><b>Share your plan.</b> Add your partner, your wedding planner or family in Setup › Share this plan.</li><li><b>Live updates.</b> Changes from others show up within seconds while the plan is open.</li><li><b>Wedding planners: several weddings.</b> Start a new plan for each couple in Setup › Your weddings, then share it with them.</li></ul>
  <div class="kbtns"><a class="btn" href="#setup" data-dclose>Open Setup</a><button class="ghost" data-dclose>Got it</button></div>`}</aside></div>`}
{const st=document.createElement('style');st.textContent=`
.kchip{flex:none;font-size:12px;font-weight:600;padding:4px 10px;border-radius:999px;background:#F1EFEA;color:var(--mute,#6B6862)}.kchip.ok{background:#E4EBDD;color:#3F5A2B}.kchip.wait{background:#F6EBD5;color:#7A5A1E}.kchip.own{background:var(--ink,#161614);color:#fff}
.kcard .kper{justify-content:flex-start;flex-wrap:wrap}.kav{width:36px;height:36px;border-radius:50%;flex:none;display:grid;place-items:center;font-weight:600;background:#EEEBE5;color:var(--ink,#161614)}
.kbtns{display:flex;gap:8px;align-items:center}.kbtns a.btn{text-decoration:none}.kbtns .ghost,.kbtns .btn{white-space:nowrap}a.ghost{text-decoration:none;display:inline-flex;align-items:center}
.kinvf{margin-top:14px;padding-top:14px;border-top:1px solid var(--line,#E6E2DA);grid-template-columns:1fr 1fr;align-items:end}.kinvf .btn,.kinvf #kInvMsg{grid-column:1/-1}
.kinv{margin:12px 0 0;padding:16px;border-radius:16px;background:#F6F4F0}.kmsg{white-space:pre-wrap;font:inherit;font-size:13.5px;line-height:1.5;background:#fff;border:1px solid var(--line,#E6E2DA);border-radius:12px;padding:12px 14px;margin:0 0 12px;max-height:180px;overflow:auto}
.knews{margin:0 0 18px;padding-left:20px;line-height:1.55}.knews li+li{margin-top:8px}
@media (max-width:640px){.kinvf{grid-template-columns:1fr}.kcard .kper .kbtns{width:100%;padding-left:48px}}`;document.head.appendChild(st)}

/* ---- account card in Setup, status line in the menu ---- */
const kAccountCard=()=>!KCLOUD?'':`<div class="card kcard" style="margin-top:16px"><div class="ch"><div><span class="eyebrow">Your Kofvi account</span><h3 style="margin:4px 0 0">${KUSER&&KUSER.email?esc(KUSER.email):'Signed in'}</h3></div>${kAcctLine()}</div>
  <div class="krow"><div><b>${kStandalone()?'On your Home Screen':'Add to your Home Screen'}</b><small>${kStandalone()?'It opens like an app.':'Opens like an app, full screen, with one tap.'}</small></div>${kStandalone()?'':'<button class="ghost" data-kact="install">Show me how</button>'}</div>
  <div class="krow"><div><b>Version ${KAPPV}</b><small>Languages, shared plans, several weddings.</small></div><button class="ghost" data-kact="news">What's new</button></div>
  <div class="krow"><div><b>Sign out</b><small>Your plan stays safe in your account.</small></div><button class="ghost" data-kact="signout">Sign out</button></div></div>`;
if(KCLOUD){
  {const _s=P.setup;P.setup=function(){const h=_s();const i=h.lastIndexOf('</div>');return h.slice(0,i)+kShareCard()+kPlansCard()+kAccountCard()+h.slice(i)}}
  kGate('<p style="margin:14px 0 0;font-weight:600;color:var(--ink)">Opening your planner…</p>');addEventListener('load',()=>{kBoot()});
}
