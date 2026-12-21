/* The Wedding Edit: languages (1.2).
   English is the source language: the app keeps writing English, and this layer shows it in the chosen language.
   - Words: app/wedding/i18n/strings.tsv (English | Ukrainian | French | Spanish), built into window.KI18N_DATA by build_wedding.py.
   - Text nodes and the placeholder/title/aria-label/alt/data-tip attributes are translated as they appear (MutationObserver).
   - Dates ("Dec 15, 2026"), times ("3:00 PM") and grouped numbers ("$48,000") are shown the local way.
   - window.KT(s) translates a starter text (sample checklist, packing list...) when the app builds its data, so a new plan starts in your language.
   Anything marked data-noi18n, inputs and textareas are never touched. */
(function(){
const LS='kofvi-wed-lang';
const LANGS=[['en','English'],['uk','Українська'],['fr','Français'],['es','Español']];
const LOCS={en:'en-US',uk:'uk-UA',fr:'fr-FR',es:'es-ES'};
const DATA=window.KI18N_DATA||{};
let L='en';
try{const q=(location.search.match(/[?&]lang=(en|uk|fr|es)\b/)||[])[1];if(q){localStorage.setItem(LS,q)}L=localStorage.getItem(LS)||'en'}catch(e){}
if(!LOCS[L])L='en';
Object.values(DATA).forEach(d=>{if(d&&d.r&&!d._c){d.r=d.r.map(x=>[new RegExp(x[0]),x[1]]);d.hn=Object.keys(d.h||{}).length>0;d._c=1}});
let D=DATA[L]||null,PR=null;
const PRC={};const setLang=l=>{L=LOCS[l]?l:'en';D=DATA[L]||null;PR=D?(PRC[L]||(PRC[L]=new Intl.PluralRules(LOCS[L]))):null;document.documentElement.lang=L};
const ANY=Object.keys(DATA).length>0,HN=Object.values(DATA).some(d=>d&&d.hn);
setLang(L);
function inLang(l,fn){const keep=L;if(l===L)return fn();setLang(l);try{return fn()}finally{setLang(keep)}}

/* ---- tokens: dates, times, numbers ---- */
const MON='January|February|March|April|May|June|July|August|September|October|November|December';
const MS='Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec';
const WD='Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|Mon|Tue|Wed|Thu|Fri|Sat|Sun';
const LONGM=new Set(MON.split('|'));
const WDI={mon:0,tue:1,wed:2,thu:3,fri:4,sat:5,sun:6};const MI={jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};
const TOK=new RegExp(
 `((?:(${WD}),? )?\\b(${MON}|${MS})\\.? (\\d{1,2})(?:, (\\d{4}))?\\b)`+ // 1 date: [weekday,] month day[, year]
 `|(\\b(${MON}|${MS}) (\\d{4})\\b)`+ // 6 month year
 `|(\\b(1[0-2]|0?[1-9]):([0-5]\\d) ?([AP]M)\\b)`+ // 9 time
 `|((?:[A-Z]{1,2})?[$€£₴]-?\\d[\\d,]*(?:\\.\\d+)?k?|\\d[\\d,]*(?:\\.\\d+)?)`, // 13 money / number
 'g');
const fmtCache={};
const F=(o)=>{const k=L+JSON.stringify(o);return fmtCache[k]||(fmtCache[k]=new Intl.DateTimeFormat(LOCS[L],o))};
const cap=s=>s; // keep the locale's own casing
function locDate(m){
  if(m[1]){const mon=MI[m[3].slice(0,3).toLowerCase()],day=+m[4],yr=m[5]?+m[5]:2001;const d=new Date(yr,mon,day);
    const o={month:LONGM.has(m[3])?'long':'short',day:'numeric'};
    if(m[5])o.year='numeric';
    if(m[2]&&!m[5]){/* no year: keep the app's own weekday (the date alone can't tell it) */const wi=WDI[m[2].slice(0,3).toLowerCase()],lg=m[2].length>3;
      const wn=F({weekday:lg?'long':'short'}).format(new Date(2001,0,1+wi));return wn+(L==='fr'?' ':', ')+F(o).format(d)}
    if(m[2])o.weekday=m[2].length>3?'long':'short';
    return cap(F(o).format(d))}
  if(m[6]){const mon=MI[m[7].slice(0,3).toLowerCase()];return F({month:LONGM.has(m[7])?'long':'short',year:'numeric'}).format(new Date(+m[8],mon,1))}
  if(m[9]){let h=+m[10]%12;if(m[12]==='PM')h+=12;return String(h).padStart(2,'0')+':'+m[11]}
  return null}
const NF={};
function locNum(t){ // only numbers the app grouped with commas get the local grouping
  if(!/\d,\d{3}/.test(t))return t;const m=t.match(/^([^\d-]*)(-?)([\d,]+)(\.\d+)?(k?)$/);if(!m)return t;
  const n=+(m[3].replace(/,/g,'')+(m[4]||''));const f=NF[L]||(NF[L]=new Intl.NumberFormat(LOCS[L],{maximumFractionDigits:2}));
  return m[1]+m[2]+f.format(n)+m[5]}
function tokenize(s){const v=[],raw=[];let i=0;
  const key=s.replace(TOK,(...m)=>{const loc=m[13]?locNum(m[13]):locDate(m);v.push(loc==null?m[0]:loc);raw.push(m[0]);return '{'+(i++)+'}'});
  return {key,v,raw}}
const numOf=x=>{const n=parseFloat(String(x).replace(/[^\d.-]/g,''));return isNaN(n)?null:n};
function pick(val,v,raw){ // plural forms are written "one ‖ few ‖ many" (uk) or "one ‖ other" (fr, es)
  if(val.indexOf('‖')<0)return val;const parts=val.split('‖').map(x=>x.trim());
  let n=null;const m=val.match(/\{(\d)\}/);n=numOf(raw[m?+m[1]:0]);if(n==null)n=0;
  const c=PR.select(n);const order=L==='uk'?['one','few','many']:['one','other'];let k=order.indexOf(c);if(k<0)k=parts.length-1;return parts[Math.min(k,parts.length-1)]}
const fill=(t,v)=>t.replace(/\{(\d)\}/g,(_,k)=>v[+k]!=null?v[+k]:'');

/* ---- one string ---- */
function tr(s,deep){
  if(!D||!s)return s;const ex=D.x[s];if(ex!=null)return ex;
  for(const r of D.r){const m=s.match(r[0]);if(m){return r[1].replace(/\{T(\d)\}/g,(_,k)=>tr(m[+k]||'',1)).replace(/\$(\d)/g,(_,k)=>m[+k]||'')}}
  if(/\d/.test(s)){const t=tokenize(s);
    if(t.key==='{0}'&&t.v[0]!==t.raw[0])return t.v[0];
    const tp=D.t[t.key];if(tp!=null)return fill(pick(tp,t.v,t.raw),t.v);
    if(/^[\s{}\d,·–—\-:/()]+$/.test(t.key)&&t.v.some((x,k)=>x!==t.raw[k]))return fill(t.key,t.v); // only dates/times/numbers
  }
  if(deep!==2){for(const sep of [' · ',' — ',': ']){if(s.indexOf(sep)>0){const p=s.split(sep);const q=p.map(x=>tr(x,2));if(q.some((x,k)=>x!==p[k]))return q.join(sep==': '&&L==='fr'?' : ':sep)}}}
  return s}
function trText(s){const a=s.match(/^\s*/)[0],b=s.match(/\s*$/)[0],core=s.trim();if(!core||!/[A-Za-z0-9]/.test(core))return s;const t=tr(core);return t===core?s:a+t+b}
function trHTML(h){ // tooltips etc.: translate the text between tags
  if(!D||!h)return h;if(D.x[h]!=null)return D.x[h];return h.replace(/>([^<>]+)</g,(m,x)=>'>'+trText(x)+'<').replace(/^([^<]+)/,(m,x)=>trText(x)).replace(/>([^<>]+)$/,(m,x)=>'>'+trText(x))}

/* ---- the page ---- */
const ORIG=new WeakMap(),SET=new WeakMap(),OATT=new Set();
const SKIP=el=>!el||el.closest&&el.closest('[data-noi18n],script,style,textarea,[contenteditable="true"]');
const ATTRS=['placeholder','title','aria-label','alt','data-tip'];
/* a part of the page shown in another language (the RSVP preview shows the guests' language) */
function inZone(el,fn){const z=el.closest&&el.closest('[data-klang]');const l=z&&z.getAttribute('data-klang');return l&&l!==L&&LOCS[l]?inLang(l,fn):fn()}
function doText(n){const p=n.parentNode;if(!p||p.nodeType!==1||SKIP(p))return;const cur=n.nodeValue;
  if(SET.get(n)===cur)return;let o=cur;ORIG.set(n,o);const t=inZone(p,()=>{const r=trText(o);if(r!==o||!p.closest('[data-klang]'))return r;const c=o.trim(),q=seed(c);return q===c?r:o.replace(c,q)});if(t!==cur){if(p.tagName==='OPTION'&&!p.hasAttribute('value'))p.setAttribute('value',o.trim());n.nodeValue=t}SET.set(n,n.nodeValue)}
const SKIPA=el=>!el||el.closest&&el.closest('[data-noi18n],script,style,[contenteditable="true"]');
function doAttrs(el){if(SKIPA(el))return;let s=SET.get(el);if(!s){s={};SET.set(el,s)}
  for(const a of ATTRS){const v=el.getAttribute(a);if(v==null||v===''||s[a]===v)continue;if(!s.o)s.o={};s.o[a]=v;OATT.add(el);const t=inZone(el,()=>a==='data-tip'?trHTML(v):trText(v));if(t!==v)el.setAttribute(a,t);s[a]=el.getAttribute(a)}
  if(el.tagName==='INPUT'&&/^(button|submit)$/.test(el.type)&&el.value&&s.value!==el.value){el.value=trText(el.value);s.value=el.value}}
function doRich(el){if(SKIP(el))return false;const h=el.innerHTML;const t=inZone(el,()=>D?D.h[h.trim()]:null);if(t==null)return false;el.innerHTML=t;return true}
const RICHSEL='h1,h2,h3,h4,p,label,b,small,span,div,li,button,em';
function walk(root){if(!ANY)return;
  if(root.nodeType===3){doText(root);return}
  if(root.nodeType!==1)return;
  if(root.matches&&root.matches(RICHSEL)&&HN&&root.childElementCount&&doRich(root))return;
  if(root.attributes&&root.attributes.length)doAttrs(root);
  if(HN&&root.querySelectorAll){root.querySelectorAll('em,b,br').forEach(c=>{const p=c.parentElement;if(p&&p!==root&&p.matches(RICHSEL))doRich(p)})}
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);let n;
  while(n=w.nextNode()){if(n.nodeType===3)doText(n);else if(n.attributes.length)doAttrs(n)}}
let obs=null;
function start(){if(!ANY||obs)return;walk(document.body);if(document.title)document.title=tr(document.title);
  obs=new MutationObserver(list=>{for(const m of list){if(m.type==='childList'){m.addedNodes.forEach(walk)}else if(m.type==='characterData'){doText(m.target)}else if(m.type==='attributes'){doAttrs(m.target)}}});
  obs.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS})}
const _c=window.confirm.bind(window),_p=window.prompt.bind(window),_a=window.alert.bind(window);
window.confirm=m=>_c(tr(String(m)));window.prompt=(m,d)=>_p(tr(String(m)),d);window.alert=m=>_a(tr(String(m)));
if(document.body)start();else document.addEventListener('DOMContentLoaded',start);

/* starter texts: translated when the app builds its data */
const KT=s=>{if(!D||typeof s!=='string')return s;const v=D.s[s];return v!=null?v:s};
/* switch a plan's untouched starter texts from one language to another (only exact starter texts change) */
const SEEDMAP=(from,to)=>{const m={};const src=DATA[from],dst=DATA[to];
  const keys=new Set([...Object.keys((DATA.uk||{}).s||{}),...Object.keys((DATA.fr||{}).s||{}),...Object.keys((DATA.es||{}).s||{})]);
  keys.forEach(en=>{const a=from==='en'?en:(src&&src.s[en]);const b=to==='en'?en:(dst&&dst.s[en]);if(a&&b&&a!==b)m[a]=b});return m};
/* fields that hold a fixed choice the app compares (status, group, side...): never converted */
const ENUMK=new Set(['st','area','who','grp','cat','course','type','moment','bag','by','must','rs','side','look','mode','t','day','rlang','cur']);
function convert(obj,from,to){const m=SEEDMAP(from,to);let n=0;
  const go=o=>{if(Array.isArray(o)){for(let i=0;i<o.length;i++){if(typeof o[i]==='string'){if(m[o[i]]!=null){o[i]=m[o[i]];n++}}else if(o[i]&&typeof o[i]==='object')go(o[i])}}
    else if(o&&typeof o==='object'){for(const k in o){const v=o[k];if(typeof v==='string'){if(ENUMK.has(k))continue;if(m[v]!=null){o[k]=m[v];n++}}else if(v&&typeof v==='object')go(v)}}};
  go(obj);return n}
const named=(t,o)=>t.replace(/\{([a-z]\w*)\}/g,(m,x)=>o&&o[x]!=null?o[x]:m);
const F2=(key,o)=>named(D?(D.x[key]!=null?D.x[key]:D.h[key]!=null?D.h[key]:D.t[key]!=null?D.t[key]:key):key,o);
const REV={};const en=s=>{if(!D||typeof s!=='string')return s;let m=REV[L];if(!m){m=REV[L]={};for(const k in D.s)m[D.s[k]]=k;for(const k in D.x)if(m[D.x[k]]==null)m[D.x[k]]=k}return m[s]!=null?m[s]:s};
/* a starter text written in any language, shown in the current one (guest RSVP page: the couple's untouched questions follow the guest's language) */
let SREV=null;const seed=x=>{if(typeof x!=='string')return x;if(!SREV){SREV={};for(const l in DATA){const ss=(DATA[l]||{}).s||{};for(const k in ss)SREV[ss[k]]=k}for(const l in DATA){const ss=(DATA[l]||{}).s||{};for(const k in ss)SREV[k]=k}}
  const e=SREV[x];if(e==null)return x;return D?(D.s[e]!=null?D.s[e]:x):e};
const count=(obj,from,to)=>{const c=JSON.parse(JSON.stringify(obj));return convert(c,from,to)};
window.KI18N={get lang(){return L},get loc(){return LOCS[L]},LANGS,tr,trHTML,T:KT,convert,count,en,seed,F:F2,
  FIn:(l,k,o)=>inLang(l,()=>F2(k,o)),trIn:(l,x)=>inLang(l,()=>tr(x)),
  set(l,persist){if(persist!==false){try{localStorage.setItem(LS,l)}catch(e){}}setLang(l);if(obs){obs.disconnect();obs=null}
    start()},
  /* re-translate from the English originals (RSVP page, when the couple's language arrives) */
  retranslate(){const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const o=ORIG.get(n);if(o!=null&&n.nodeValue===SET.get(n)){n.nodeValue=o;SET.delete(n)}}
    OATT.forEach(el=>{const s=SET.get(el);if(el.isConnected&&s&&s.o){for(const a in s.o){if(el.getAttribute(a)===s[a])el.setAttribute(a,s.o[a])}SET.delete(el)}});OATT.clear();walk(document.body)},
  date:(d,o)=>d.toLocaleDateString(LOCS[L],o)};
window.KT=KT;window.KLOC=LOCS[L];
})();
