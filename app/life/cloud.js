/* Safe sync engine: app/shared/ksafe.js, prepended by build_life.py */
/* ===== Kofvi account layer for Life Atlas 2027 (kofvi.com/planner/life/ only).
   Sign in by email with a 6-digit code (one path only), Etsy access code unlock, sync to the planners table,
   your own photos in the private planner-files bucket.
   Inert in the demo (?demo) and in the claude.ai preview: no KOFVI_CONFIG -> local only, exactly as before. ===== */
const KPRODUCT='life-atlas',KBUCKET='planner-files';
const KCFG=window.KOFVI_CONFIG||{};
const KCLOUD=!!(KCFG.supabaseUrl&&KCFG.supabaseKey&&window.supabase)&&!/[?&]demo\b/.test(location.search);
let KSB=null,KUSER=null,KGRANT=false,KPULL=false,KPT=null,KSYNC='',KEMAIL='';
const KURL={},KURLP={};
{const st=document.createElement('style');st.textContent=`
#kGate{position:fixed;inset:0;z-index:300;display:grid;place-items:center;background:linear-gradient(160deg,#E6EEF7 0%,#F7F1EA 60%,#F3EAE2 100%);padding:18px;overflow:auto}
#kGate[hidden]{display:none}
.kbox{background:#fff;border-radius:28px;max-width:440px;width:100%;padding:30px 26px;box-shadow:0 30px 70px -30px rgba(59,39,29,.35)}
.kbox h2{font-family:"Instrument Serif",serif;font-weight:400;font-size:38px;letter-spacing:-.01em;margin:8px 0 8px;line-height:1.05;color:#231B16}
.kbox p{color:#6B625B;margin:0 0 14px;font-size:15px;line-height:1.5}
.kbrand{display:flex;align-items:center;gap:10px}.kbrand .kl{width:34px;height:34px;border-radius:10px;background:#DCE8F2;color:#3B271D;display:grid;place-items:center}.kbrand b{font-family:"Instrument Serif",serif;font-weight:400;font-size:24px;color:#231B16}.kbrand small{color:#8F8379;font-size:11px;letter-spacing:.1em;text-transform:uppercase;font-weight:700}
.kform{display:grid;gap:12px}.kform label{display:grid;gap:6px;font-size:13px;font-weight:700;color:#3B271D}.kform label small{font-weight:500;color:#8F8379}
.kform input{font:inherit;font-size:16px;font-weight:600;color:#231B16;border:1.5px solid #E6DED3;border-radius:14px;padding:11px 14px;min-height:48px;background:#fff}
.kform input:focus{outline:none;border-color:#3B271D}.kform input::placeholder{font-weight:400;font-style:italic;color:#B3A89E}
.kbtn{font:inherit;font-weight:700;font-size:15px;border:0;border-radius:99px;background:#3B271D;color:#fff;min-height:50px;width:100%;cursor:pointer}.kbtn:disabled{opacity:.6}
.kerr{color:#A4574E!important;font-weight:600}.kok{color:#3F7D53!important;font-weight:600}
.ksteps{display:flex;gap:8px;margin:14px 0 2px}.ksteps span{flex:1;font-size:12px;font-weight:700;padding:7px 10px;border-radius:999px;background:#F4EEE7;color:#8F8379;text-align:center}.ksteps .on{background:#3B271D;color:#fff}.ksteps .done{background:#E2EBDD;color:#3F6B3A}
.kseg{display:grid;grid-template-columns:1fr 1fr;gap:4px;background:#F4EEE7;border-radius:999px;padding:4px;margin:0 0 14px}.kseg button{all:unset;cursor:pointer;text-align:center;font-size:14px;font-weight:700;padding:10px 8px;border-radius:999px;color:#8F8379}.kseg button[aria-pressed=true]{background:#fff;color:#3B271D;box-shadow:0 1px 4px rgba(0,0,0,.1)}
.kform input.kbig{font-size:30px;letter-spacing:.4em;text-align:center;min-height:66px}
.khelp{margin:16px 0 0;padding:14px 16px 14px 32px;background:#F7F2EC;border-radius:16px;font-size:13.5px;line-height:1.55;color:#6B625B}.khelp li+li{margin-top:4px}
.kfoot{font-size:13px!important;margin:16px 0 0!important;text-align:center}.kfoot a,.kfoot button{color:#3B271D;font:inherit;font-weight:700;background:none;border:0;cursor:pointer;text-decoration:underline;padding:0}
.kacct{display:flex;align-items:center;gap:8px;font-size:12px;color:#8F8379;text-decoration:none}.kacct i{width:7px;height:7px;border-radius:50%;background:#6E9B6A;flex:none}.kacct.saving i{background:#D9A441}.kacct.error i,.kacct.offline i{background:#C9895E}`;document.head.appendChild(st)}

/* ---- sync ---- */
const kAcctLine=()=>{if(!KCLOUD||!KUSER)return '';const t={saving:'Saving…',synced:'Saved to your account',offline:'Offline. Saved on this device',error:"Couldn't save. Trying again soon"}[KSYNC]||'Saved to your account';return `<a id="kAcct" class="kacct ${KSYNC}" href="#settings"><i></i><span>${t}</span></a>`};
const kSet=st=>{KSYNC=st;const el=document.getElementById('kAcct');if(el)el.outerHTML=kAcctLine()};
window.__kAcct=()=>kAcctLine();
/* 1.13 safe sync (app/shared/ksafe.js): save only on top of the account copy this device last saw; if another
   device saved in between, fetch it and merge item by item, so an older copy never overwrites newer work. */
let KENG=null;
const kEng=()=>KENG||(KENG=KSAFE.sync({sb:()=>KSB,uid:()=>KUSER.id,product:KPRODUCT,key:K,get:()=>S,
  set:d=>kApply(d,d._t),ok:d=>!!(d&&d.cats),busy:()=>!!document.querySelector('#scrim.on'),after:()=>{try{render()}catch(e){}}}));
window.__kofviPush=()=>{if(!KCLOUD||!KSB||!KUSER||KPULL||!KGRANT)return;kSet('saving');clearTimeout(KPT);
  KPT=setTimeout(async()=>{KPT=null;try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}
    const r=await kEng().push();
    if(r==='ok')kSet('synced');else if(r==='busy')KPT=setTimeout(window.__kofviPush,2500);
    else{kSet(navigator.onLine?'error':'offline');if(navigator.onLine)KPT=setTimeout(window.__kofviPush,15000)}},1200)};
function kApply(d,rt){const base=d.sample?sample():blank(d.name);for(const k in base)if(d[k]===undefined)d[k]=base[k];if(!d.vault.items)d.vault.items=[];d._t=rt;d._uid=KUSER.id;S=d;HIST=[];dayRoll();try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}}
async function kPull(){if(!KSB||!KUSER||!KGRANT)return;KPULL=true;let push=false;
  try{const r=await kEng().pull();
    if(r==='error'){kSet(navigator.onLine?'error':'offline');return}
    if(r==='none'){kEng().dropBase();push=true;
      if(S._uid!==KUSER.id){/* a brand-new account: start from the welcome, not whatever this device had */
        const pal=S.pal;S=sample();S.pal=pal||'latte';S.seen=false;S._uid=KUSER.id;HIST=[];try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}}}
    else push=r==='dirty';
    kSet('synced')}finally{KPULL=false;if(push)window.__kofviPush()}}
/* pick up other devices' changes: when the planner comes back to the screen (phones fire visibilitychange, not focus) and every 30 seconds */
function kCheck(){if(KUSER&&KGRANT&&KSB&&!KPT&&!KPULL&&navigator.onLine)kEng().check().then(r=>{if(r==='dirty')window.__kofviPush()}).catch(()=>{})}

/* ---- your photos: private bucket, shown with signed links ---- */
window.__kPhoto=async(slot,dataUrl)=>{if(!KSB||!KUSER||!KGRANT)return null;try{const blob=await (await fetch(dataUrl)).blob();const path=`${KUSER.id}/life/${slot}-${Date.now()}.jpg`;
  const {error}=await KSB.storage.from(KBUCKET).upload(path,blob,{contentType:'image/jpeg',upsert:true});if(error)return null;const ref='kf:'+path;KURL[ref]=dataUrl;return ref}catch(e){return null}};
/* ---- project files (Life 1.9.2): small files only, max 2 MB each (checked in the app) ---- */
window.__kFile=async file=>{if(!KSB||!KUSER||!KGRANT||file.size>2*1048576)return null;try{const safe=file.name.replace(/[^\w.\-]+/g,'_').slice(-80);const path=`${KUSER.id}/life/files/${Date.now()}-${safe}`;
  const {error}=await KSB.storage.from(KBUCKET).upload(path,file,{contentType:file.type||'application/octet-stream',upsert:false});return error?null:'kf:'+path}catch(e){return null}};
window.__kOpen=async(ref,name)=>{if(!KSB)return;const w=window.open('','_blank');try{const {data}=await KSB.storage.from(KBUCKET).createSignedUrl(ref.slice(3),600,{download:name||true});if(data&&data.signedUrl){if(w)w.location=data.signedUrl;else location.href=data.signedUrl}else if(w)w.close()}catch(e){if(w)w.close()}};
window.__kSign=async(ref,dl)=>{if(!KSB||!/^kf:/.test(ref))return null;try{const {data}=await KSB.storage.from(KBUCKET).createSignedUrl(ref.slice(3),900,dl?{download:dl}:undefined);return data&&data.signedUrl||null}catch(e){return null}};
window.__kDel=ref=>{if(KSB&&KUSER&&/^kf:/.test(ref))KSB.storage.from(KBUCKET).remove([ref.slice(3)]).catch(()=>{})};
/* ---- monthly backups: one JSON per month in your private folder (Sara 2026-12-10) ---- */
window.__kBackupOk=()=>!!(KSB&&KUSER&&KGRANT&&navigator.onLine);
window.__kBackup=async(month,json)=>{if(!window.__kBackupOk())return false;try{const {error}=await KSB.storage.from(KBUCKET).upload(`${KUSER.id}/life/backups/${month}.json`,new Blob([json],{type:'application/json'}),{contentType:'application/json',upsert:true});return !error}catch(e){return false}};
window.__kBackups=async()=>{if(!window.__kBackupOk())return null;try{const {data,error}=await KSB.storage.from(KBUCKET).list(`${KUSER.id}/life/backups`,{limit:24,sortBy:{column:'name',order:'desc'}});return error?null:(data||[]).filter(f=>/\.json$/.test(f.name)).map(f=>f.name.replace('.json',''))}catch(e){return null}};
window.__kBackupGet=async month=>{if(!window.__kBackupOk())return null;try{const {data,error}=await KSB.storage.from(KBUCKET).download(`${KUSER.id}/life/backups/${month}.json`);return error?null:JSON.parse(await data.text())}catch(e){return null}};
window.__kUrl=ref=>{if(KURL[ref])return KURL[ref];if(!KSB||KURLP[ref])return null;KURLP[ref]=1;
  KSB.storage.from(KBUCKET).createSignedUrl(ref.slice(3),60*60*24*7).then(({data})=>{if(data&&data.signedUrl){KURL[ref]=data.signedUrl;render()}}).finally(()=>{delete KURLP[ref]});return null};

/* ---- sign-in and unlock gate (one path: a 6-digit code typed here) ---- */
const KLOGO='<span class="kl"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/></svg></span>';
function kGate(html){let g=document.getElementById('kGate');if(!g){g=document.createElement('div');g.id='kGate';document.body.appendChild(g)}g.hidden=false;
  g.innerHTML=`<div class="kbox" role="dialog" aria-modal="true" aria-label="Kofvi account"><div class="kbrand">${KLOGO}<b>Life Atlas</b><small>2027 · by Kofvi</small></div>${html}</div>`;setTimeout(()=>{const f=g.querySelector('input');f&&f.focus()},50)}
function kUngate(){const g=document.getElementById('kGate');if(g){g.hidden=true;g.innerHTML=''}}
function kPend(){try{const p=JSON.parse(localStorage.getItem('kofvi-life-pending')||'null');if(p&&Date.now()-p.t<3600e3)return p}catch(e){}return null}
function kSetPend(email,code){try{if(email)localStorage.setItem('kofvi-life-pending',JSON.stringify({email,code:code||'',t:Date.now()}));else localStorage.removeItem('kofvi-life-pending');if(email)localStorage.setItem('kofvi-life-email',email)}catch(e){}}
function kLastEmail(){try{return localStorage.getItem('kofvi-life-email')||''}catch(e){return ''}}
function kLogin(msg,mode){const pend=kPend();if(!msg&&pend&&mode!=='start')return kCodeScreen(pend.email);mode=(mode==='new'||mode==='back')?mode:(kLastEmail()?'back':'new');
  kGate(`<div class="ksteps"><span class="on">1 Your details</span><span>2 Your code</span></div><h2>Sign in to your planner</h2><p>No password needed. We email you a 6-digit code, you type it here, and you're in.</p>
  <div class="kseg" role="group"><button type="button" data-kact="mode" data-m="new" aria-pressed="${mode==='new'}">First time here</button><button type="button" data-kact="mode" data-m="back" aria-pressed="${mode==='back'}">I've signed in before</button></div>
  <form id="kLoginF" class="kform"><label>Your email<input id="kEmail" type="email" required autocomplete="email" placeholder="you@example.com" value="${esc(kLastEmail())}"></label>
  ${mode==='new'?'<label>Access code <small>from the PDF you downloaded on Etsy</small><input id="kCode" required autocomplete="off" placeholder="e.g. KOFVI-LIFE-XXXXX"></label>':''}
  <button class="kbtn" type="submit" id="kBtn">Email me my code</button><div id="kMsg">${msg?`<p class="kerr">${esc(msg)}</p>`:''}</div></form>
  <p class="kfoot">Just looking? <a href="?demo">Try the demo</a>, no sign-in needed · <a href="/planner/">All Kofvi planners</a></p>`)}
function kCodeScreen(email,note){KEMAIL=email;kGate(`<div class="ksteps"><span class="done">1 Your details</span><span class="on">2 Your code</span></div><h2>Check your email</h2>
  <p>We sent a sign-in code to <b>${esc(email)}</b>. Open that email, then come back here and type the code.</p>
  <div class="kform"><label>Code from the email<input id="kOtp" class="kbig" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="••••••"></label>
  <button class="kbtn" type="button" data-kact="otp" id="kOtpBtn">Open my planner</button><div id="kOtpMsg">${note?`<p class="kok">${esc(note)}</p>`:''}</div></div>
  <ul class="khelp"><li>This page remembers you are waiting for a code, so it's fine to switch apps to read your email.</li><li>No email after a minute? Check <b>Spam</b> or <b>Promotions</b>.</li><li>Each code works once, for one hour. Use the newest email.</li></ul>
  <p class="kfoot"><button type="button" data-kact="resend">Send a new code</button> · <button type="button" data-kact="restart">Use a different email</button></p>`)}
async function kSend(email,code){if(code){const {data:prod,error}=await KSB.rpc('code_product',{p_code:code});if(error)return "We couldn't check the code. Check your connection and try again.";if(!prod)return "That access code isn't right. Copy it exactly as it appears in your Etsy PDF.";if(prod!==KPRODUCT)return 'This code is for a different Kofvi planner. Open that planner from kofvi.com/planner.';try{localStorage.setItem('kofvi-pending-code',code)}catch(e){}}
  const {error}=await KSB.auth.signInWithOtp({email,options:{shouldCreateUser:!!code,data:code?{access_code:code}:undefined}});
  if(error){if(/signups not allowed|not found|otp_disabled/i.test(error.message))return "We don't have an account for this email yet. Tap “First time here” and add the access code from your Etsy PDF.";if(/rate limit/i.test(error.message))return 'Too many emails were sent just now. Please wait a few minutes, then try again.';if(/security purposes|seconds/i.test(error.message))return 'Please wait a minute before asking for another code.';return error.message}
  kSetPend(email,code);return ''}
function kUnlock(msg){kGate(`<h2>Unlock your planner</h2><p>You're signed in as <b>${esc(KUSER.email||'')}</b>, but Life Atlas isn't on your account yet. Enter the access code from your Etsy download.</p>
  <form id="kUnlockF" class="kform"><label>Access code<input id="kUCode" required autocomplete="off" placeholder="e.g. KOFVI-LIFE-XXXXX"></label><button class="kbtn" type="submit" id="kUBtn">Unlock</button>${msg?`<p class="kerr">${esc(msg)}</p>`:''}</form>
  <p class="kfoot"><a href="?demo">Try the demo</a> · <a href="/planner/">All Kofvi planners</a> · <button type="button" data-kact="signout">Sign out</button></p>`)}
async function kDoLogin(){const email=document.getElementById('kEmail').value.trim(),ce=document.getElementById('kCode'),code=ce?ce.value.trim():'',out=document.getElementById('kMsg'),btn=document.getElementById('kBtn');if(!email)return;
  btn.disabled=true;btn.textContent='Sending…';let err;try{err=await kSend(email,code)}catch(e){err="We couldn't reach the sign-in service. Check your connection and try again."}
  if(err){out.innerHTML=`<p class="kerr">${esc(err)}</p>`;btn.disabled=false;btn.textContent='Email me my code';return}kCodeScreen(email)}
async function kResend(){const p=kPend()||{email:KEMAIL,code:''};if(!p.email)return kLogin('','start');const m=document.getElementById('kOtpMsg');m.innerHTML='<p class="kok">Sending a new code…</p>';let err;try{err=await kSend(p.email,p.code)}catch(e){err="We couldn't reach the sign-in service. Check your connection and try again."}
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
  kSetPend('');try{KUSER&&KUSER.email&&localStorage.setItem('kofvi-life-email',KUSER.email)}catch(e){}if(!ok){KGRANT=false;kUnlock();return}KGRANT=true;await kPull();
  kUngate();kSet('synced');render();if(!S.seen)setTimeout(welcome,300)}
async function kBoot(){KSB=window.supabase.createClient(KCFG.supabaseUrl,KCFG.supabaseKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
  let ses=null;try{ses=(await KSB.auth.getSession()).data.session}catch(e){}
  if(!ses){if(!navigator.onLine&&S._uid){KUSER={id:S._uid,email:''};KGRANT=true;kUngate();kSet('offline');return}kLogin('')}
  else{KUSER=ses.user;await kOpen()}
  KSB.auth.onAuthStateChange((ev,s)=>{if(ev==='SIGNED_IN'&&s&&(!KUSER||KUSER.id!==s.user.id)){KUSER=s.user;kOpen()}if(ev==='SIGNED_OUT'){KUSER=null;KGRANT=false;kLogin()}});
  addEventListener('focus',kCheck);document.addEventListener('visibilitychange',()=>{if(!document.hidden)kCheck()});setInterval(kCheck,30000);
  addEventListener('online',()=>{if(KUSER)window.__kofviPush()})}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&e.target.id==='kOtp'){e.preventDefault();kDoOtp()}},true);
document.addEventListener('submit',e=>{if(e.target.id==='kLoginF'){e.preventDefault();e.stopImmediatePropagation();kDoLogin()}else if(e.target.id==='kUnlockF'){e.preventDefault();e.stopImmediatePropagation();kDoUnlock()}},true);
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-kact]');if(!t)return;e.stopPropagation();const a=t.dataset.kact;
  if(a==='signout'&&KSB){if(confirm('Sign out on this device? Your planner stays safe in your account.')){KSB.auth.signOut();try{localStorage.removeItem(K)}catch(e){}}}
  else if(a==='otp')kDoOtp();else if(a==='resend')kResend();else if(a==='restart'){kSetPend('');kLogin('','start')}else if(a==='mode'){const f=document.getElementById('kEmail');const v=f?f.value:'';kLogin('',t.dataset.m);const g=document.getElementById('kEmail');if(g&&v)g.value=v}},true);

/* ---- Home Screen + offline ---- */
let KBIP=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();KBIP=e});
const kStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
window.__kInstall=()=>{if(!KBIP)return false;KBIP.prompt();KBIP.userChoice.finally(()=>{KBIP=null;render()});return true};
if('serviceWorker' in navigator&&location.protocol==='https:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));

/* ---- account card in Settings ---- */
window.__kSettings=()=>!KCLOUD||!KUSER?'':`<div class="card" style="margin-top:16px"><div class="lbl">Your Kofvi account ${kAcctLine()}</div>
  <div class="sup"><div><b>${esc(KUSER.email||'Signed in')}</b><small>Sign in with this email on any phone, tablet or computer to see the same planner.</small></div></div>
  <div class="sup"><div><b>${kStandalone()?'On your Home Screen':'Add to your Home Screen'}</b><small>${kStandalone()?'It opens like an app.':'Opens like an app, full screen, with one tap.'}</small></div>${kStandalone()?'':'<button class="tog" data-act="a2hs">Show me how</button>'}</div>
  <div class="sup"><div><b>Sign out</b><small>Your planner stays safe in your account.</small></div><button class="tog" data-kact="signout">Sign out</button></div></div>`;
if(KCLOUD){kGate('<p style="margin:14px 0 0;font-weight:700;color:#3B271D">Opening your planner…</p>');addEventListener('load',()=>{kBoot()})}
