/* One site, four tabs. The star map page already has seven views; they are grouped
   under four tabs with a slim second row. Three more views live in the same tabs:
   the family tree (under Family), the timeline (under Stories) and the sea chart,
   which is how Journeys is drawn when the map's look is "Old chart".
   Needs show, $, el from the page; FPViews.* are filled in by tree.js, timeline.js, oldmap.js. */
const FPViews={};
;(()=>{
  const GROUPS={net:[['net','Map'],['tree','Family tree'],['all','Whole family']],globe:[['globe','Voyages'],['places','Places']],
    stories:[['stories','Stories'],['people','Characters'],['origins','Origins'],['timeline','Timeline'],['read','One at a time']]};
  const EXTRA={tree:{head:'net',el:'ftree'},all:{head:'net',el:'fall'},timeline:{head:'stories',el:'ftime'},chart:{head:'globe',el:'chart'},dna:{head:'dna',el:'fdna'}}; /* views this file adds; the DNA tab is dna.js */
  const FR={'Map':'Carte','Family tree':'Arbre','Whole family':'Toute la famille','Voyages':'Voyages','Places':'Lieux','Stories':'Histoires','Characters':'Personnages','Origins':'Origines','Timeline':'Chronologie','One at a time':'Une à une'};
  const headOf={};Object.keys(GROUPS).forEach(h=>GROUPS[h].forEach(([v])=>headOf[v]=h));
  Object.keys(headOf).forEach(v=>{if(!GROUPS[v]){const t=$('t-'+v);if(t)t.hidden=true}});
  /* Two separate choices. Theme (night or day) is for the whole site. Map style (the star map or globe, or the
     old map) is chosen on the Family and Journeys pages. The star map reads one value, fp.skin, when the page starts. */
  const S=typeof FPStore!=='undefined'?FPStore:{get:()=>null,set(){}},old=S.get('fp.skin');
  if(!S.get('fp.theme')){S.set('fp.theme',old==='day'?'day':'night');if(old==='chart'){S.set('fp.fstyle','chart');S.set('fp.jstyle','chart')}}   /* carry over the earlier single setting */
  const theme=S.get('fp.theme')==='day'?'day':'night',fstyle=S.get('fp.fstyle')==='chart'?'chart':'stars',jstyle=S.get('fp.jstyle')==='chart'?'chart':'globe';
  const want=fstyle==='chart'?'chart':theme;
  document.documentElement.dataset.theme=theme;
  if((old||'night')!==want){S.set('fp.skin',want);try{localStorage.setItem('fp.skin',want)}catch(e){}location.reload();return}
  const choose=(key,value)=>{S.set(key,value);const t=S.get('fp.theme')==='day'?'day':'night',w=S.get('fp.fstyle')==='chart'?'chart':t;S.set('fp.skin',w);try{localStorage.setItem('fp.skin',w)}catch(e){}location.reload()};
  const sub=el('nav',{class:'subtabs','aria-label':'Within this section'});sub.hidden=true;
  const st=el('style',{});st.textContent=`.subtabs{display:flex;gap:6px;padding:8px 18px;border-bottom:1px solid var(--line);background:var(--deep);overflow-x:auto}
.subtabs button{font:inherit;font-size:13px;color:var(--mut);background:none;border:1px solid transparent;border-radius:8px;padding:5px 12px;cursor:pointer;white-space:nowrap}
.subtabs button:hover{color:var(--fg)}
.subtabs button[aria-pressed=true]{color:var(--fg);border-color:var(--line2);background:var(--panel)}
.subtabs button:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
@media(pointer:coarse){.subtabs button{min-height:40px}}
/* on a phone the views and the map-style switch do not fit one line: the switch takes its own line instead of hiding off the edge */
@media(max-width:600px){.subtabs{flex-wrap:wrap;overflow-x:visible}.subtabs .sw{margin-left:0}}
/* the theme belongs to the whole site: header, tabs, the person panel and every page */
html[data-theme] :is(header.bar,.subtabs,.dossier,.view:not(#v-net)){color-scheme:dark;
--ink:#060913;--deep:#0a1020;--panel:#0d1526;--glass:rgba(11,17,32,.82);--line:#1a2640;--line2:#2b3c60;--fg:#eef1f8;--mut:#9ba7c0;--dim:#66738f;--gold:#e9bd5b;--cy:#7fd8f0;
--fr:#5b93ff;--en:#ff7391;--sc:#ff9ab8;--ir:#3ddc97;--sk:#f0ab45;--de:#b79cff;--fl:#8fd0ff;--mg:#e062cb;--in:#ff8447;--pt:#ffb38a;--ca:#6fe3c1;--nl:#9ad8ff;--sea:#35d0c0;--af:#c078ff;--other:#8794b3;color:var(--fg)}
html[data-theme="day"] :is(header.bar,.subtabs,.dossier,.view:not(#v-net):not(#v-globe)){color-scheme:light;
--ink:#F6F7F4;--deep:#EEF1EE;--panel:#FFFFFF;--glass:rgba(255,255,255,.9);--line:#D5DBD8;--line2:#9AA7A6;--fg:#14233B;--mut:#55677A;--dim:#7A8A94;--gold:#B8862B;--cy:#1E7F95;
--fr:#2F6FE0;--en:#D9486A;--sc:#C76A8A;--ir:#1F9E68;--sk:#C98A1E;--de:#7A63C9;--fl:#3F8FC2;--mg:#B34AA3;--in:#D0632A;--pt:#C28A66;--ca:#2FA58A;--nl:#4F97BF;--sea:#1E9E92;--af:#8A56C9;--other:#66748A;color:var(--fg)}
/* every page except the family map paints its own ground, so the map's style never shows through behind it */
html[data-theme] .view:not(#v-net){background:var(--ink)}
html[data-theme] body{background:#060913}html[data-theme="day"] body{background:#F6F7F4}
html[data-theme="day"] .fp-acct button{border-color:#C4CCD0;color:#55677A}html[data-theme="day"] .fp-acct button:hover{border-color:#55677A;color:#14233B}
html[data-theme="day"] .fp-acct .fp-av{color:#14233B}
/* the map-style switch sits at the right of the second row, on the two pages that have a map */
.subtabs .sw{margin-left:auto;display:inline-flex;border:1px solid var(--line2);border-radius:8px;overflow:hidden;flex:none}
.subtabs .sw button{border:0;border-radius:0;padding:5px 12px}.subtabs .sw button[aria-pressed=true]{background:var(--fg);color:var(--ink);border:0}
/* the added views sit inside the page, under the same header, not over it */
.main{position:relative}
.main>#ftree,.main>#fall,.main>#ftime,.main>#chart,.main>#fdna{position:absolute!important;inset:0!important;z-index:15!important}
#ftree header h1,#ftree .ft-menu,#ftime header h1,#ftime .tl-menu,#chart .ch-menu,#ch-title,#ftree .fp-acct,#ftime .fp-acct,#chart .fp-acct{display:none!important}`;
  document.head.appendChild(st);
  const bar=document.querySelector('header.bar'),main=document.querySelector('.main');bar.parentNode.insertBefore(sub,bar.nextSibling);
  const plain=show;let chosen=(typeof FPStore!=='undefined'&&FPStore.get('fp.family'))||'net';
  function open(v){
    if(v==='read'){if(typeof FPStory!=='undefined')FPStory.open();return}   /* story mode opens over the page and leaves the tab as it was */                                     /* v may be one of the page's own views or an added one */
    const added=EXTRA[v]||(v==='globe'?EXTRA.chart:null)   /* Journeys is one page; the switch only changes how it is drawn */,name=EXTRA[v]?v:added?'chart':'';
    plain(added?added.head:v,false);
    Object.values(EXTRA).forEach(x=>{const n=document.getElementById(x.el);if(n)n.hidden=true});
    if(added){let n=document.getElementById(added.el);
      if(!n&&FPViews[name]){try{FPViews[name]()}catch(e){console.error(e)}n=document.getElementById(added.el);if(n)main.appendChild(n)}
      if(n)n.hidden=false}
    try{history.replaceState(null,'','#'+v)}catch(e){}
    const h=headOf[v]||v,g=GROUPS[h];sub.hidden=!g;
    if(g){sub.innerHTML=g.map(([id,label])=>`<button data-v="${id}" aria-pressed="${id===v}">${typeof T==='function'?T(label,FR[label]||label):label}</button>`).join('');
      const t=$('t-'+h);if(t)t.setAttribute('aria-selected','true');
      const L=(en,fr)=>typeof T==='function'?T(en,fr):en;
      const sw=v==='net'||v==='tree'?['fp.fstyle',[['stars',L('Star map','Carte du ciel')],['chart',L('Old map','Carte ancienne')]],fstyle]:v==='globe'?['fp.jstyle',[['globe',L('Map','Carte')],['chart',L('Old map','Carte ancienne')]],jstyle]:null;
      if(sw)sub.insertAdjacentHTML('beforeend',`<span class="sw" role="group" aria-label="${L('How the map is drawn','Style de la carte')}">${sw[1].map(o=>`<button data-sw="${sw[0]}" data-val="${o[0]}" aria-pressed="${o[0]===sw[2]}">${o[1]}</button>`).join('')}</span>`)}}
  sub.onclick=e=>{const w=e.target.closest('[data-sw]');if(w){if(w.getAttribute('aria-pressed')!=='true')choose(w.dataset.sw,w.dataset.val);return}
    const b=e.target.closest('[data-v]');if(!b)return;const v=b.dataset.v;
    if(headOf[v]==='net'){chosen=v;if(typeof FPStore!=='undefined')FPStore.set('fp.family',v)}open(v)};
  /* the page's own calls land here: the Family tab reopens whichever family view was last chosen */
  show=function(v){if(!headOf[v]&&!GROUPS[v]&&v!=='dna')v='net';open(v==='net'?chosen:v)};
  FPViews.open=open;FPViews.choose=choose;FPViews.theme=theme;FPViews.jlook=jstyle==='chart'?'chart':theme;
  setTimeout(()=>{const now=[...document.querySelectorAll('.view')].find(x=>!x.hidden);open(now&&now.id!=='v-net'?now.id.slice(2):chosen)},0); /* after the views below have registered */
})();
