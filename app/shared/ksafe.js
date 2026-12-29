/* ===== Kofvi safe sync (ADHD 1.5, Life Atlas, Book Tracker 1.1; same idea as the wedding app's shared plans and social 1.2).
   Before: each save replaced the whole planner row, so a device holding an older copy (an open laptop tab, a phone
   Home Screen app reopened from the background) could overwrite newer work saved from another device.
   Now: a device only saves on top of the copy it last saw (updated_at). If the account copy changed in the meantime,
   it fetches it and merges three ways (base = the account copy it last saw, mine, theirs): whatever only one side
   changed is kept, lists merge item by item, a deletion on one side never wipes an edit made on the other.
   KSAFE.merge(base, mine, theirs) -> merged copy. Pure, no app state. ===== */
const KSAFE=(()=>{
  const J=x=>JSON.stringify(x);
  const eq=(a,b)=>a===b||J(a)===J(b);
  const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
  /* how an item is recognised when its text changes: its id, else its name-like field */
  const NAMEK=['n','t','title','name','who','cl','k','q','z','cap','c','d','s'];
  const ident=x=>{if(obj(x)){if(x.id!=null)return 'i:'+x.id;for(const k of NAMEK)if(typeof x[k]==='string'&&x[k])return k+':'+x[k];}return null};
  const hasId=x=>obj(x)&&x.id!=null;
  /* pair each item of a side list with an item of the base list (or none = added on that side) */
  function pair(b,a){const usedB=new Set(),m=new Array(a.length).fill(-1);
    const byId=a.some(hasId)||b.some(hasId);
    if(byId){const bi=new Map();b.forEach((x,j)=>{if(hasId(x)&&!bi.has(x.id))bi.set(x.id,j)});
      a.forEach((x,i)=>{if(hasId(x)&&bi.has(x.id)&&!usedB.has(bi.get(x.id))){m[i]=bi.get(x.id);usedB.add(m[i])}});}
    const bj=b.map(J);
    /* 1. unchanged items */
    a.forEach((x,i)=>{if(m[i]>=0||hasId(x))return;const s=J(x);let j=bj.indexOf(s);while(j>=0&&(usedB.has(j)||hasId(b[j])))j=bj.indexOf(s,j+1);if(j>=0){m[i]=j;usedB.add(j)}});
    /* 2. edited items: same place and same name, then same name anywhere */
    a.forEach((x,i)=>{if(m[i]>=0||hasId(x))return;const id=ident(x);if(id&&i<b.length&&!usedB.has(i)&&!hasId(b[i])&&ident(b[i])===id){m[i]=i;usedB.add(i)}});
    a.forEach((x,i)=>{if(m[i]>=0||hasId(x))return;const id=ident(x);if(!id)return;const j=b.findIndex((y,k)=>!usedB.has(k)&&!hasId(y)&&ident(y)===id);if(j>=0){m[i]=j;usedB.add(j)}});
    /* 3. an edited item whose name changed too: same place, same kind of object, nothing else claimed it */
    a.forEach((x,i)=>{if(m[i]>=0||hasId(x)||!obj(x))return;if(i<b.length&&!usedB.has(i)&&obj(b[i])&&!hasId(b[i])&&J(Object.keys(b[i]).sort())===J(Object.keys(x).sort())&&!a.some((y,k)=>k!==i&&J(y)===bj[i])){m[i]=i;usedB.add(i)}});
    return m}
  const positional=(b,l,r)=>l.length===r.length&&r.length===b.length&&[b,l,r].every(a=>a.every(x=>x==null||typeof x==='number'||typeof x==='boolean'||Array.isArray(x)));
  function mergeList(b,l,r){
    if(positional(b,l,r))return l.map((x,i)=>merge(b[i],x,r[i]));
    const ml=pair(b,l),mr=pair(b,r);
    const lOf=new Array(b.length).fill(-1),rOf=new Array(b.length).fill(-1);ml.forEach((j,i)=>{if(j>=0)lOf[j]=i});mr.forEach((j,i)=>{if(j>=0)rOf[j]=i});
    /* what becomes of each base item */
    const res=b.map((x,j)=>{const li=lOf[j],ri=rOf[j];
      if(li<0&&ri<0)return undefined;                                   /* deleted on both */
      if(li<0)return eq(r[ri],x)?undefined:r[ri];                       /* deleted here: gone unless they edited it */
      if(ri<0)return eq(l[li],x)?undefined:l[li];                       /* deleted there: gone unless I edited it */
      return merge(x,l[li],r[ri])});
    const out=[],mine=[],pos=new Map();
    l.forEach((x,i)=>{const j=ml[i];if(j<0){out.push(x);mine.push(1);return}if(res[j]!==undefined){pos.set(j,out.length);out.push(res[j]);mine.push(0)}});
    /* base items only the other side still has (I didn't have them in my list order) */
    b.forEach((x,j)=>{if(lOf[j]<0&&res[j]!==undefined){pos.set(j,out.length);out.push(res[j]);mine.push(0)}});
    /* their new items, placed after the item that comes before them on their side (after my own new items there) */
    let at=0;
    r.forEach((x,i)=>{const j=mr[i];if(j>=0){if(pos.has(j))at=pos.get(j)+1;return}
      if(out.some(y=>eq(y,x)))return;
      while(at<out.length&&mine[at]===1)at++;
      out.splice(at,0,x);mine.splice(at,0,2);pos.forEach((p,k)=>{if(p>=at)pos.set(k,p+1)});at++});
    return out}
  function merge(b,l,r){
    if(eq(l,r))return l;if(eq(b,l))return r;if(eq(b,r))return l;
    if(obj(l)&&obj(r)){const B=obj(b)?b:{},o={};
      new Set([...Object.keys(l),...Object.keys(r)]).forEach(k=>{const iL=k in l,iR=k in r,iB=k in B;
        if(iL&&iR)o[k]=merge(B[k],l[k],r[k]);
        else if(iL){if(!(iB&&eq(B[k],l[k])))o[k]=l[k]}
        else if(!(iB&&eq(B[k],r[k])))o[k]=r[k]});
      return o}
    if(Array.isArray(l)&&Array.isArray(r))return mergeList(Array.isArray(b)?b:[],l,r);
    return l}/* both changed the same value: the device saving now wins */
  /* a copy without this device's own bookkeeping fields */
  const strip=(o,local)=>{const c=Object.assign({},o);(local||[]).forEach(k=>delete c[k]);return c};
  /* ---- the save / load engine, shared by the planners ----
     o = {sb:()=>client, uid:()=>user id, product, key:'localStorage key for the base copy',
          get:()=>S, set:d=>replace the app's state with d, ok:d=>is a real planner copy,
          local:[fields that stay on this device], busy:()=>the buyer is in the middle of something,
          after:()=>redraw after other devices' changes came in} */
  let down=false;
  if(typeof addEventListener==='function'){addEventListener('pointerdown',()=>{down=true},true);addEventListener('pointerup',()=>{down=false},true);addEventListener('pointercancel',()=>{down=false},true)}
  function typing(){const a=typeof document!=='undefined'&&document.activeElement;return !!a&&a!==document.body&&(/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||a.isContentEditable)&&!(a.closest&&a.closest('#kGate,#gate'))}
  function sync(o){
    const LK=o.key+'-base',loc=['_t','_uid'].concat(o.local||[]),st=d=>strip(d,loc);
    let base=null,inflight=null,again=false;
    const busy=()=>down||typing()||(o.busy?!!o.busy():false);
    function setBase(t,d,u){base={t,u,j:J(st(d))};try{if(base.j.length<1.5e6)localStorage.setItem(LK,J(base));else localStorage.removeItem(LK)}catch(e){try{localStorage.removeItem(LK)}catch(x){}}}
    function getBase(u){if(base&&base.u===u)return base;base=null;try{const b=JSON.parse(localStorage.getItem(LK)||'null');if(b&&b.u===u&&b.t&&b.j)base=b}catch(e){}return base}
    function dropBase(){base=null;try{localStorage.removeItem(LK)}catch(e){}}
    const row=()=>o.sb().from('planners').select('data,updated_at').eq('user_id',o.uid()).eq('product',o.product).maybeSingle();
    /* bring the account copy into this device's copy; true = this device still has changes to save */
    function absorb(r){const S=o.get(),u=o.uid(),theirs=st(r.data),rt=Date.parse(r.updated_at),ours=S&&S._uid===u;
      let m=theirs;
      if(ours){const b=getBase(u);
        /* no saved base (first open after this update): if this copy is older than the account copy it has nothing new, take theirs; else keep both sides */
        const bj=b?JSON.parse(b.j):(!(S._t>rt)?st(S):null);m=merge(bj,st(S),theirs)}
      setBase(r.updated_at,r.data,u);
      const changed=!ours||!eq(m,st(S));
      if(changed){const d=JSON.parse(J(m));loc.forEach(k=>{if(S&&k in S)d[k]=S[k]});d._t=rt;d._uid=u;o.set(d)}
      else S._t=rt;
      return {need:!eq(m,theirs),changed}}
    async function pull(){const {data:r,error}=await row();if(error)return 'error';if(!r||!r.data||!o.ok(r.data))return 'none';
      const S=o.get(),b=getBase(o.uid());
      if(b&&b.t===r.updated_at&&S&&S._uid===o.uid())return J(st(S))!==b.j?'dirty':'same';
      const a=absorb(r);return a.need?'dirty':(a.changed?'merged':'same')}
    function push(){if(inflight){again=true;return inflight}
      inflight=(async()=>{let res='error';
        try{for(let n=0;n<6;n++){again=false;const S=o.get(),u=o.uid(),t=new Date().toISOString(),send=JSON.parse(J(S));send._t=Date.parse(t);send._uid=u;
          const b=getBase(u);let q;
          if(b)q=await o.sb().from('planners').update({data:send,updated_at:t}).eq('user_id',u).eq('product',o.product).eq('updated_at',b.t).select('updated_at');
          else q=await o.sb().from('planners').insert({user_id:u,product:o.product,data:send,updated_at:t}).select('updated_at');
          if(q.error&&(b||!/duplicate|23505|conflict/i.test((q.error.code||'')+' '+(q.error.message||''))))throw q.error;
          if(!q.error&&q.data&&q.data.length){setBase(q.data[0].updated_at,send,u);const cur=o.get();if(cur){cur._t=send._t;cur._uid=u}res='ok';if(again)continue;break}
          /* another device saved since this copy was loaded: fetch it, merge, save again */
          if(busy()){res='busy';break}
          const {data:r,error}=await row();if(error)throw error;
          if(!r){dropBase();continue}
          if(!r.data||!o.ok(r.data)){base={t:r.updated_at,u,j:'{}'};continue}/* an empty or broken account copy: save over it */
          const a=absorb(r);if(a.changed&&o.after)o.after();
          if(!a.need&&!again){res='ok';break}}}
        catch(e){res='error'}
        finally{inflight=null}
        return res})();
      return inflight}
    /* a quick look at the account copy's save time; pull only when it changed */
    async function check(){if((typeof document!=='undefined'&&document.hidden)||inflight||busy())return 'skip';
      const b=getBase(o.uid());
      if(b){const {data:r,error}=await o.sb().from('planners').select('updated_at').eq('user_id',o.uid()).eq('product',o.product).maybeSingle();if(error||!r)return 'skip';if(r.updated_at===b.t)return 'same'}
      if(busy())return 'skip';
      const res=await pull();if(res==='merged'||res==='dirty'){if(o.after)o.after()}return res}
    return {pull,push,check,busy,dropBase,base:()=>getBase(o.uid())}}
  return {merge,strip,eq,sync};
})();
