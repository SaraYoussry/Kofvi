/* ===== Kofvi account layer for The Wedding Edit (kofvi.com/planner/wedding/ only).
   Sign in by email (link or 6-digit code), Etsy access code unlock, sync to the planners table,
   RSVP page publishing (rsvp_pages) and RSVP replies (rsvp_replies) merged into the guest list.
   Inert in the demo (?demo) and in the claude.ai preview: no KOFVI_CONFIG -> local only, exactly as before. ===== */
const KPRODUCT='wedding-planner';
const KCFG=window.KOFVI_CONFIG||{};
const KCLOUD=!!(KCFG.supabaseUrl&&KCFG.supabaseKey&&window.supabase)&&!/[?&]demo\b/.test(location.search);
let KSB=null,KUSER=null,KGRANT=false,KPULL=false,KPT=null,KSYNC='',KEMAIL='',KRSVPJ='';
const KBASE='https://kofvi.com/planner/wedding/';
{const st=document.createElement('style');st.textContent=`
#kGate{position:fixed;inset:0;z-index:200;display:grid;place-items:center;background:rgba(246,244,240,.96);backdrop-filter:blur(8px);padding:18px;overflow:auto}
#kGate[hidden]{display:none}
.kbox{background:#fff;border:1px solid var(--ink,#161614);border-radius:26px;max-width:440px;width:100%;padding:28px 26px;box-shadow:0 30px 60px -30px rgba(0,0,0,.35)}
.kbox h2{font-family:"Instrument Serif",serif;font-weight:400;font-size:36px;letter-spacing:-.02em;margin:6px 0 8px;line-height:1.05}
.kbox p{color:var(--mute,#6B6862);margin:0 0 14px;font-size:15px;line-height:1.5}
.kbrand{display:flex;align-items:baseline;gap:10px}.kbrand b{font-family:"Instrument Serif",serif;font-weight:400;font-size:24px}.kbrand b em{color:var(--mute,#6B6862)}.kbrand small{color:var(--mute,#6B6862);font-size:12px;letter-spacing:.08em;text-transform:uppercase}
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
const kAcctLine=()=>{if(!KCLOUD||!KUSER)return '';const t={saving:'Saving…',synced:'Saved to your account',offline:'Offline. Saved on this device',error:"Couldn't save. Trying again soon"}[KSYNC]||'Saved to your account';return `<a id="kAcct" class="kacct ${KSYNC}" href="#setup"><i></i><span>${t}</span></a>`};
window.__kofviPush=()=>{if(!KCLOUD||!KSB||!KUSER||KPULL||!KGRANT)return;kSet('saving');clearTimeout(KPT);
  KPT=setTimeout(async()=>{try{const t=new Date().toISOString();S._t=Date.parse(t);S._uid=KUSER.id;try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}
    const {error}=await KSB.from('planners').upsert({user_id:KUSER.id,product:KPRODUCT,data:S,updated_at:t},{onConflict:'user_id,product'});
    kSet(error?(navigator.onLine?'error':'offline'):'synced');if(error&&navigator.onLine)setTimeout(window.__kofviPush,15000);else kRsvpPublish()}catch(e){kSet(navigator.onLine?'error':'offline')}KPT=null},1500)};
async function kPull(){if(!KSB||!KUSER||!KGRANT)return;KPULL=true;
  try{const {data,error}=await KSB.from('planners').select('data,updated_at').eq('user_id',KUSER.id).eq('product',KPRODUCT).maybeSingle();
    if(error){kSet(navigator.onLine?'error':'offline');return}
    if(data&&data.data&&data.data.std){const rt=Date.parse(data.updated_at);if(S._uid!==KUSER.id||!(S._t>=rt)){const d=data.data;d._t=rt;d._uid=KUSER.id;restore(JSON.stringify(d));UND.length=0;try{$('#undo').classList.remove('on')}catch(e){}}}
    else if(S._uid!==KUSER.id){/* a brand-new account: start from a clean plan, not whatever this device had */let f='';try{f=localStorage.getItem('kofvi-wed-fresh')}catch(e){}
      if(f!==KUSER.id&&(S.seen||S._uid)){try{localStorage.removeItem(K);localStorage.setItem('kofvi-wed-fresh',KUSER.id)}catch(e){}location.reload();return}
      S._uid=KUSER.id;KPULL=false;window.__kofviPush()}
    kSet('synced')}finally{KPULL=false}}

/* ---- RSVP: publish the guest-facing page, collect replies ---- */
const kNorm=n=>String(n||'').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g,'').replace(/[^a-z\s'-]/g,'').replace(/['-]/g,'').replace(/\s+/g,' ').trim();
const kHash=async n=>{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('kofvi-rsvp:'+kNorm(n)));return [...new Uint8Array(b)].slice(0,6).map(x=>x.toString(16).padStart(2,'0')).join('')};
const kAbs=u=>!u?KBASE+'img/c2.webp':/^img\//.test(u)?KBASE+u:u;
async function kRsvpData(){const Q=rq(),ev=evList();const inv={};
  for(const g of G){inv[await kHash(g.n)]=ev.filter(e=>invited(g,e)).map(e=>e.id)}
  const bi={};['meal','diet','events','plus','song','note'].forEach(k=>{bi[k]=bq(k)});
  return {a:S.std.a,b:S.std.b,d:S.std.d,p:(S.std.p||'').split(' · ')[0],img:kAbs(S.rimg.rsvp||S.std.img),q:{meal:!!Q.meal,diet:!!Q.diet,events:!!Q.events,plus:!!Q.plus,song:!!Q.song,note:!!Q.note},bi,custom:(Q.custom||[]).map(c=>({id:c.id,q:c.q,t:c.t,o:c.o||[]})),ev:ev.map(e=>({id:e.id,n:e.n,day:e.day||'',tm:e.tm||''})),inv,only:!!S.ronly,look:S.look||'Outline'}}
async function kRsvpPublish(){if(!KSB||!KUSER||!KGRANT||S.mode!=='own')return;try{const d=await kRsvpData();const j=JSON.stringify(d);if(j===KRSVPJ)return;
  let code=rcode();let {error}=await KSB.from('rsvp_pages').upsert({code,owner:KUSER.id,data:d,updated_at:new Date().toISOString()},{onConflict:'code'});
  if(error&&/row-level|duplicate|policy/i.test(error.message||'')){S.rcode=null;code=rcode();({error}=await KSB.from('rsvp_pages').upsert({code,owner:KUSER.id,data:d,updated_at:new Date().toISOString()},{onConflict:'code'}))}
  if(!error)KRSVPJ=j}catch(e){}}
async function kRsvpPull(){if(!KSB||!KUSER||!KGRANT)return;try{const done=new Set(S.rin||[]);
  const {data,error}=await KSB.from('rsvp_replies').select('id,reply,created_at').eq('owner',KUSER.id).order('id',{ascending:true}).limit(1000);if(error||!data)return;
  const fresh=data.filter(r=>!done.has(r.id));if(!fresh.length)return;
  const hs={};for(const g of G)hs[await kHash(g.n)]=g;
  const names=[];fresh.forEach(r=>{try{kApplyReply(r.reply||{},hs,r.id,Date.parse(r.created_at));names.push((r.reply&&r.reply.name)||'A guest')}catch(e){}(S.rin=S.rin||[]).push(r.id)});
  save();render();toast(names.length===1?names[0].split(' ')[0]+' just RSVPed':names.length+' new RSVPs in your guest list')}catch(e){}}
function kApplyReply(r,hs,rid,at){const a=r.a==='Declined'?'Declined':'Attending';let g=hs[r.h]||G.find(x=>kNorm(x.n)===kNorm(r.name));if(!g&&S.ronly)return;
  if(!g){const id='r'+rid;g={id,n:String(r.name||'Guest').slice(0,80),email:'',side:'Both',rs:a,meal:'',diet:'',ph:''};S.added=S.added||[];S.added.push(g);G.push(g);hs[r.h]=g}
  const v={rs:a};if(a==='Attending'){if(r.meal)v.meal=String(r.meal).slice(0,60);if(r.diet!=null)v.diet=String(r.diet).slice(0,60)}
  Object.assign(g,v);S.ge=S.ge||{};S.ge[g.id]=Object.assign(S.ge[g.id]||{},v);S.rs[g.id]=a;if(a!=='Attending')delete S.seat[g.id];
  const an={at:at||Date.now()};['plus','song','note'].forEach(k=>{if(r[k])an[k]=String(r[k]).slice(0,500)});Object.entries(r.c||{}).forEach(([k,x])=>{if(x)an[k]=String(x).slice(0,300)});S.rans=S.rans||{};S.rans[g.id]=an;
  S.gevr=S.gevr||{};const e={};evList().forEach(ev=>{e[ev.id]=a==='Declined'?'no':(r.ev&&r.ev[ev.id]==='yes'?'yes':(r.ev&&r.ev[ev.id]==='no'?'no':undefined))});Object.keys(e).forEach(k=>e[k]===undefined&&delete e[k]);S.gevr[g.id]=e}

/* ---- sign-in and unlock gate ---- */
function kGate(html){let g=document.getElementById('kGate');if(!g){g=document.createElement('div');g.id='kGate';document.body.appendChild(g)}g.hidden=false;
  g.innerHTML=`<div class="kbox" role="dialog" aria-modal="true" aria-label="Kofvi account"><div class="kbrand"><b>The Wedding <em>Edit</em></b><small>by Kofvi</small></div>${html}</div>`;setTimeout(()=>{const f=g.querySelector('input');f&&f.focus()},50)}
function kUngate(){const g=document.getElementById('kGate');if(g){g.hidden=true;g.innerHTML=''}}
function kLogin(msg,mode){const pend=kPend();if(!msg&&pend&&mode!=='start')return kCodeScreen(pend.email);mode=mode==='back'||mode==='start'?(kWasHere()?'back':'new'):(mode||(kWasHere()?'back':'new'));
  kGate(`<div class="ksteps"><span class="on">1 Your details</span><span>2 Your code</span></div><h2>Sign in to your planner</h2><p>No password needed. We email you a short code, you type it here, and you're in.</p>
  <div class="kseg" role="group"><button type="button" data-kact="mode" data-m="new" aria-pressed="${mode==='new'}">First time here</button><button type="button" data-kact="mode" data-m="back" aria-pressed="${mode==='back'}">I've signed in before</button></div>
  <form id="kLoginF" class="kform" data-mode="${mode}"><label>Your email<input id="kEmail" type="email" required autocomplete="email" placeholder="you@example.com" value="${esc(kLastEmail())}"></label>
  ${mode==='new'?'<label>Access code <small>from the PDF you downloaded on Etsy</small><input id="kCode" required autocomplete="off" placeholder="e.g. KOFVI-WED-XXXX"></label>':''}
  <button class="btn" type="submit" id="kBtn">Email me my code</button><div id="kMsg">${msg?`<p class="kerr">${esc(msg)}</p>`:''}</div></form>
  <p class="kfoot">Just looking? <a href="?demo">Try the demo</a>, no sign-in needed · <a href="/planner/">All Kofvi planners</a></p>`)}
function kCodeScreen(email,note){KEMAIL=email;kGate(`<div class="ksteps"><span class="done">1 Your details</span><span class="on">2 Your code</span></div><h2>Check your email</h2>
  <p>We sent a sign-in code to <b>${esc(email)}</b>. Open that email, then type the code here.</p>
  <div class="kform"><label>Code from the email<input id="kOtp" class="kbig" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="••••••"></label>
  <button class="btn" type="button" data-kact="otp" id="kOtpBtn">Open my planner</button><div id="kOtpMsg">${note?`<p class="kok">${esc(note)}</p>`:''}</div></div>
  <ul class="khelp"><li>No email after a minute? Check <b>Spam</b> or <b>Promotions</b>.</li><li>Using a computer? You can also click the button in the email.</li><li>Each code works once, for one hour. Use the newest email.</li></ul>
  <p class="kfoot"><button type="button" data-kact="resend">Send a new code</button> · <button type="button" data-kact="restart">Use a different email</button></p>`)}
function kPend(){try{const p=JSON.parse(localStorage.getItem('kofvi-wed-pending')||'null');if(p&&Date.now()-p.t<3600e3)return p}catch(e){}return null}
function kSetPend(email,code){try{if(email)localStorage.setItem('kofvi-wed-pending',JSON.stringify({email,code:code||'',t:Date.now()}));else localStorage.removeItem('kofvi-wed-pending');if(email)localStorage.setItem('kofvi-wed-email',email)}catch(e){}}
function kLastEmail(){try{return localStorage.getItem('kofvi-wed-email')||''}catch(e){return ''}}
function kWasHere(){return !!kLastEmail()}
async function kSend(email,code){if(code){const {data:prod,error}=await KSB.rpc('code_product',{p_code:code});if(error)return "We couldn't check the code. Check your connection and try again.";if(!prod)return "That access code isn't right. Copy it exactly as it appears in your Etsy PDF.";if(prod!==KPRODUCT)return 'This code is for a different Kofvi planner. Open that planner from kofvi.com/planner.';try{localStorage.setItem('kofvi-pending-code',code)}catch(e){}}
  const {error}=await KSB.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+location.pathname,shouldCreateUser:!!code,data:code?{access_code:code}:undefined}});
  if(error){if(/signups not allowed|not found|otp_disabled/i.test(error.message))return "We don't have an account for this email yet. Tap “First time here” and add the access code from your Etsy PDF.";if(/rate limit/i.test(error.message))return 'Too many emails were sent just now. Please wait a few minutes, then try again.';if(/security purposes|seconds/i.test(error.message))return 'Please wait a minute before asking for another code.';return error.message}
  kSetPend(email,code);return ''}
function kUnlock(msg){kGate(`<h2>Unlock your planner</h2><p>You're signed in as <b>${esc(KUSER.email||'')}</b>, but The Wedding Edit isn't on your account yet. Enter the access code from your Etsy download.</p>
  <form id="kUnlockF" class="kform"><label>Access code<input id="kUCode" required autocomplete="off" placeholder="e.g. KOFVI-WED-XXXX"></label><button class="btn" type="submit" id="kUBtn">Unlock</button>${msg?`<p class="kerr">${esc(msg)}</p>`:''}</form>
  <p class="kfoot"><a href="?demo">Try the demo</a> · <a href="/planner/">All Kofvi planners</a> · <button type="button" data-kact="signout">Sign out</button></p>`)}
async function kDoLogin(){const email=document.getElementById('kEmail').value.trim(),ce=document.getElementById('kCode'),code=ce?ce.value.trim():'',out=document.getElementById('kMsg'),btn=document.getElementById('kBtn');if(!email)return;
  btn.disabled=true;btn.textContent='Sending…';let err;try{err=await kSend(email,code)}catch(e){err="We couldn't reach the sign-in service. Check your connection and try again."}
  if(err){out.innerHTML=`<p class="kerr">${esc(err)}</p>`;btn.disabled=false;btn.textContent='Email me my code';return}kCodeScreen(email)}
async function kResend(){const p=kPend()||{email:KEMAIL,code:''};if(!p.email)return kLogin('', 'start');const m=document.getElementById('kOtpMsg');m.innerHTML='<p class="kok">Sending a new code…</p>';let err;try{err=await kSend(p.email,p.code)}catch(e){err="We couldn't reach the sign-in service. Check your connection and try again."}
  m.innerHTML=err?`<p class="kerr">${esc(err)}</p>`:'<p class="kok">New code sent. Use the code from the newest email.</p>'}
async function kDoOtp(){const i=document.getElementById('kOtp'),b=document.getElementById('kOtpBtn'),m=document.getElementById('kOtpMsg');const token=(i&&i.value||'').replace(/\D/g,'');if(!KEMAIL)return;if(!token){m.innerHTML='<p class="kerr">Type the code from the email first.</p>';return}b.disabled=true;b.textContent='Checking…';
  const {error}=await KSB.auth.verifyOtp({email:KEMAIL,token,type:'email'});
  if(error){b.disabled=false;b.textContent='Open my planner';m.innerHTML=`<p class="kerr">${/expired|invalid/i.test(error.message)?"That code didn't work. Use the code from the newest email (each code works once, for one hour), or tap “Send a new code”.":esc(error.message)}</p>`;return}kSetPend('');b.textContent='Opening…'}
async function kHas(){try{const pc=localStorage.getItem('kofvi-pending-code');if(pc){await KSB.rpc('redeem_access_code',{p_code:pc});localStorage.removeItem('kofvi-pending-code')}}catch(e){}
  const {data,error}=await KSB.from('user_products').select('product').eq('user_id',KUSER.id).eq('product',KPRODUCT).maybeSingle();if(error)return null;return !!data}
async function kDoUnlock(){const code=document.getElementById('kUCode').value.trim(),btn=document.getElementById('kUBtn');if(!code)return;btn.disabled=true;btn.textContent='Checking…';
  const {data:prod}=await KSB.rpc('code_product',{p_code:code});if(prod&&prod!==KPRODUCT)return kUnlock('This code is for a different Kofvi planner. Open that planner from kofvi.com/planner.');
  const {data,error}=await KSB.rpc('redeem_access_code',{p_code:code});if(error||data!==KPRODUCT)return kUnlock(error?"We couldn't check the code. Check your connection and try again.":"That access code isn't right. Copy it exactly as it appears in your Etsy download.");await kOpen()}
async function kOpen(){const ok=await kHas();if(ok===null){if(S._uid===KUSER.id){KGRANT=true;kUngate();kSet('offline');render();return}kLogin("We couldn't reach your account. Check your connection and refresh.");return}
  kSetPend('');try{KUSER&&KUSER.email&&localStorage.setItem('kofvi-wed-email',KUSER.email)}catch(e){}if(!ok){KGRANT=false;kUnlock();return}KGRANT=true;await kPull();if(/[?&]code=/.test(location.search))history.replaceState(null,'',location.pathname+location.hash);
  kUngate();kSet('synced');render();if(!S.seen)setTimeout(welcome,300);kRsvpPublish();kRsvpPull()}
async function kBoot(){KSB=window.supabase.createClient(KCFG.supabaseUrl,KCFG.supabaseKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce'}});
  let ses=null;try{ses=(await KSB.auth.getSession()).data.session}catch(e){}
  if(!ses){if(!navigator.onLine&&S._uid){KUSER={id:S._uid,email:''};KGRANT=true;kUngate();kSet('offline');return}
    kLogin(/error_description=([^&]+)/.test(location.href)?decodeURIComponent(RegExp.$1.replace(/\+/g,' ')):/[?&]code=/.test(location.search)&&!kPend()?"That button opened in a different app than the one you signed in from. Ask for a new code below, then type the code from the email.":'')}
  else{KUSER=ses.user;await kOpen()}
  KSB.auth.onAuthStateChange((ev,s)=>{if(ev==='SIGNED_IN'&&s&&(!KUSER||KUSER.id!==s.user.id)){KUSER=s.user;kOpen()}if(ev==='SIGNED_OUT'){KUSER=null;KGRANT=false;kLogin()}});
  addEventListener('focus',()=>{if(KUSER&&KGRANT&&!KPT&&!document.querySelector('#layer .drawer,#layer .wel'))kPull().then(()=>{render();kRsvpPull()})});
  setInterval(()=>{if(KUSER&&KGRANT&&!document.hidden)kRsvpPull()},60000);
  addEventListener('online',()=>{if(KUSER)window.__kofviPush()})}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&e.target.id==='kOtp'){e.preventDefault();kDoOtp()}},true);
document.addEventListener('submit',e=>{if(e.target.id==='kLoginF'){e.preventDefault();kDoLogin()}else if(e.target.id==='kUnlockF'){e.preventDefault();kDoUnlock()}},true);
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-kact]');if(!t)return;e.stopPropagation();const a=t.dataset.kact;
  if(a==='signout'&&KSB){if(confirm('Sign out on this device? Your plan stays safe in your account.')){KSB.auth.signOut();try{localStorage.removeItem(K)}catch(e){}}}
  else if(a==='otp')kDoOtp();else if(a==='resend')kResend();else if(a==='restart'){kSetPend('');kLogin('','start')}else if(a==='mode'){const f=document.getElementById('kEmail');const v=f?f.value:'';kLogin('',t.dataset.m);const g=document.getElementById('kEmail');if(g&&v)g.value=v}else if(a==='install')kInstall()},true);

/* ---- Home Screen + offline ---- */
let KBIP=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();KBIP=e});
const kStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const kIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function kInstall(){if(KBIP){KBIP.prompt();KBIP.userChoice.finally(()=>{KBIP=null;render()});return}
  $('#layer').innerHTML=`<div class="drawer" data-dclose><aside><div class="ch"><h3>Add it to your Home Screen</h3><button class="ib" data-dclose aria-label="Close">✕</button></div><p class="meta" style="margin:0 0 12px">Then it opens like an app, full screen, with one tap.</p>${kIOS()?`<ol class="ksteps"><li>Open <b>kofvi.com/planner/wedding</b> in <b>Safari</b>.</li><li>Tap the <b>Share</b> button (the square with an arrow).</li><li>Tap <b>Add to Home Screen</b>, then <b>Add</b>.</li></ol>`:`<ol class="ksteps"><li>Open <b>kofvi.com/planner/wedding</b> in <b>Chrome</b> or <b>Edge</b>.</li><li>Open the browser menu (⋮).</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li></ol>`}<button class="btn" data-dclose>Got it</button></aside></div>`}
if(KCLOUD&&'serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));

/* ---- account card in Setup, status line in the menu ---- */
const kAccountCard=()=>!KCLOUD?'':`<div class="card kcard" style="margin-top:16px"><div class="ch"><div><span class="eyebrow">Your Kofvi account</span><h3 style="margin:4px 0 0">${KUSER&&KUSER.email?esc(KUSER.email):'Signed in'}</h3></div>${kAcctLine()}</div>
  <div class="krow"><div><b>${kStandalone()?'On your Home Screen':'Add to your Home Screen'}</b><small>${kStandalone()?'It opens like an app.':'Opens like an app, full screen, with one tap.'}</small></div>${kStandalone()?'':'<button class="ghost" data-kact="install">Show me how</button>'}</div>
  <div class="krow"><div><b>Sign out</b><small>Your plan stays safe in your account.</small></div><button class="ghost" data-kact="signout">Sign out</button></div></div>`;
if(KCLOUD){
  {const _s=P.setup;P.setup=function(){const h=_s();const i=h.lastIndexOf('</div>');return h.slice(0,i)+kAccountCard()+h.slice(i)}}
  kGate('<p style="margin:14px 0 0;font-weight:600;color:var(--ink)">Opening your planner…</p>');addEventListener('load',()=>{kBoot()});
}
