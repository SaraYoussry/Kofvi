/* ===== CHAMBRAY edition (2026-12-08): Chambray 79A3C3, Espresso 3A2119, Glacier D2E2EC, Bisque EBCDB7, Clay 957662.
   A colour theme like the others in Settings > Color and look; it also recolours the hub tiles, menu spaces and calendar chips.
   Opening the planner with ?theme=chambray picks it once (link for the Chambray Etsy listing). ===== */
(function(){try{
 const HC={plan:["#EBCDB7","#957662"],money:["#D2E2EC","#4F7BA0"],well:["#E8DCD2","#7A5A48"],mind:["#D6E4EF","#3E6A8F"],goals:["#F2E2D3","#957662"],people:["#EBCDB7","#3A2119"],house:["#D2E2EC","#3A2119"],learn:["#D6E4EF","#4F7BA0"],explore:["#E8DCD2","#957662"],career:["#DCE7EF","#3A2119"]};
 const SC={home:["#EBCDB7","#3A2119"],me:["#D6E4EF","#3E6A8F"],life:["#E8DCD2","#957662"]};
 const CC={work:"#D6E4EF",home:"#EBCDB7",health:"#E8DCD2",money:"#F2E2D3",me:"#DCE7EF"},CD={work:"#3E6A8F",home:"#957662",health:"#7A5A48",money:"#957662",me:"#3A2119"};
 const oH={},oS={},oC=Object.assign({},CATC),oD=Object.assign({},CATD);
 HUBS.forEach(h=>{oH[h.id]=[h.c,h.dc]});SPACES.forEach(s=>{oS[s[0]]=[s[4],s[5]]});
 let cur=null;
 function swap(on){if(cur===on)return;cur=on;
  HUBS.forEach(h=>{const v=on?HC[h.id]:oH[h.id];if(v){h.c=v[0];h.dc=v[1]}});
  SPACES.forEach(s=>{const v=on?SC[s[0]]:oS[s[0]];if(v&&v[0]){s[4]=v[0];s[5]=v[1]}});
  Object.assign(CATC,on?CC:oC);Object.assign(CATD,on?CD:oD)}
 const m=/[?&]theme=([a-z]+)/.exec(location.search);
 if(m&&THEMES.some(t=>t[0]===m[1])){(S.x.prefs=S.x.prefs||{}).theme=m[1];save();
  try{history.replaceState(null,"",location.pathname+location.search.replace(/([?&])theme=[a-z]+&?/,"$1").replace(/[?&]$/,"")+location.hash)}catch(e){}}
 /* inline style="" colours from the page templates: same mapping as recolor.py (build time, for CSS rules) */
 function hls(r,g,b){r/=255;g/=255;b/=255;const M=Math.max(r,g,b),N=Math.min(r,g,b),l=(M+N)/2;let h=0,s=0;if(M!==N){const d=M-N;s=l>.5?d/(2-M-N):d/(M+N);h=M===r?(g-b)/d+(g<b?6:0):M===g?(b-r)/d+2:(r-g)/d+4;h*=60}return[h,l,s]}
 function rgb(h,l,s){const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,9-k(n),1));return[f(0),f(8),f(4)].map(v=>Math.round(v*255))}
 function mapc(r,g,b){if(Math.max(r,g,b)-Math.min(r,g,b)<16)return null;let[H,l,s]=hls(r,g,b);const cool=H>=75&&H<=300;let nh,ns;if(!cool&&(H<15||H>335)&&s>.5&&l>.35&&l<.8)l-=.18;
  if(l<.30){nh=14;ns=.40}else if(cool){nh=205;ns=l>.85?.38:l>.55?.36:.30}else{nh=l>.6?24:20;ns=l>.78?.60:l>.55?.32:.22}return rgb(nh,l,ns)}
 const hx2=n=>"#"+n.map(v=>v.toString(16).padStart(2,"0")).join("").toUpperCase();
 function recol(v){return v.replace(/#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/g,(m,t)=>{if(t.length<5)t=t.split("").map(c=>c+c).join("");const n=mapc(parseInt(t.slice(0,2),16),parseInt(t.slice(2,4),16),parseInt(t.slice(4,6),16));return n?hx2(n)+(t.length===8?t.slice(6):""):m})
  .replace(/rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)\s*(?:[,/]\s*([\d.]+%?)\s*)?\)/g,(m,a,b,c,al)=>{const n=mapc(+a,+b,+c);return n?(al?`rgba(${n},${al})`:`rgb(${n})`):m})}
 const ORIG=new WeakMap();let mo=null;
 function fixAttr(el,a){const st=el.getAttribute(a);if(!st||!/#|rgb/.test(st))return;const k="_o"+a;if(el[k]&&el[k][1]===st)return;const nv=recol(st);if(nv!==st){el[k]=[st,nv];el.setAttribute(a,nv)}}
 function fixEl(el){if(el.closest&&el.closest(".cj,.cjsvg,.jarcard,.jar"))return;if(el instanceof SVGElement){fixAttr(el,"fill");fixAttr(el,"stroke");fixAttr(el,"stop-color")}const st=el.getAttribute("style");if(!st||!/#|rgb/.test(st))return;if(ORIG.has(el)&&ORIG.get(el)[1]===st)return;const nv=recol(st);if(nv!==st){ORIG.set(el,[st,nv]);el.setAttribute("style",nv)}}
 function fixAll(root){if(root.nodeType!==1)return;fixEl(root);root.querySelectorAll("[style],[fill],[stroke],[stop-color]").forEach(fixEl)}
 function inline(on){if(on&&!mo){fixAll(document.body);mo=new MutationObserver(ms=>{for(const m of ms){if(m.type==="attributes")fixEl(m.target);else m.addedNodes.forEach(fixAll)}});mo.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["style","fill","stroke","stop-color"]})}
  else if(!on&&mo){mo.disconnect();mo=null;document.querySelectorAll("[style],[fill],[stroke],[stop-color]").forEach(el=>{const o=ORIG.get(el);if(o&&el.getAttribute("style")===o[1])el.setAttribute("style",o[0]);for(const a of["fill","stroke","stop-color"]){const q=el["_o"+a];if(q&&el.getAttribute(a)===q[1])el.setAttribute(a,q[0])}})}}
 const _ap=applyPrefs;
 applyPrefs=function(){_ap();const on=(S.x.prefs||{}).theme==="chambray";swap(on);inline(on)};
 applyPrefs();
}catch(e){}})();
