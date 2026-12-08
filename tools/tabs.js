/* One site, four tabs. The star map page already has seven views; they are grouped
   under four tabs with a slim second row. Three more views live in the same tabs:
   the family tree (under Family), the timeline (under Stories) and the sea chart,
   which is how Journeys is drawn when the map's look is "Old chart".
   Needs show, $, el from the page; FPViews.* are filled in by tree.js, timeline.js, oldmap.js. */
const FPViews={};
;(()=>{
  const GROUPS={net:[['net','Map'],['tree','Family tree'],['all','Whole family'],['roots','Where we come from']],globe:[['globe','Voyages'],['places','Places']],
    stories:[['stories','Stories'],['people','Characters'],['origins','Origins'],['timeline','Timeline'],['read','One at a time']]};
  const EXTRA={tree:{head:'net',el:'ftree'},all:{head:'net',el:'fall'},timeline:{head:'stories',el:'ftime'},chart:{head:'globe',el:'chart'},dna:{head:'dna',el:'fdna'},roots:{head:'net',el:'froots'}}; /* views this file adds; the DNA tab is dna.js */
  const FR={'Map':'Carte','Family tree':'Arbre','Whole family':'Toute la famille','Where we come from':'Nos origines','Voyages':'Voyages','Places':'Lieux','Stories':'Histoires','Characters':'Personnages','Origins':'Origines','Timeline':'Chronologie','One at a time':'Une à une'};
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
/* on a phone the views and the map-style switch share one line: tighter buttons, and the row scrolls sideways if a long label still needs it */
@media(max-width:600px){.subtabs{gap:1px;padding:6px 8px}.subtabs button{padding:5px 7px;font-size:12.5px}.subtabs .sw{margin-left:auto}.subtabs .sw button{padding:5px 7px}}
@media(max-width:360px){.subtabs button,.subtabs .sw button{padding:5px 6px;font-size:12px}}
/* the explorer's cards, the heritage journeys and the origins chart were drawn for night: by day they take the page's own panel */
html[data-theme="day"] :is(.view .card,.trip){background:var(--panel)}
html[data-theme="day"] .sc p{color:var(--fg)}html[data-theme="day"] .sc:hover{background:var(--deep)}
html[data-theme="day"] .rtrack{background:rgba(85,103,122,.16)}html[data-theme="day"] .rrow:hover,html[data-theme="day"] .rrow.on{background:rgba(85,103,122,.12)}
html[data-theme] .raxis{color:var(--mut)}
@media(min-width:601px){.rrow,.raxis{grid-template-columns:230px 1fr!important}}
/* the origins axis: alternate labels drop a line so neighbours never meet */
#raxis{height:30px!important}#raxis i:nth-child(even){top:14px}
@media(max-width:600px){.raxis{grid-template-columns:1fr!important;padding:0}.raxis>div:first-child{display:none}
#raxis i:nth-child(2),#raxis i:nth-child(3),#raxis i:nth-child(5),#raxis i:nth-child(7){display:none}#raxis i:nth-child(even){top:0}#raxis{height:16px!important}
#raxis i:first-child{transform:none}#raxis i:last-child{transform:translateX(-100%)}
.rrow{grid-template-columns:1fr!important;gap:4px;padding:6px 0}.rrow .nm{white-space:normal;overflow:visible;text-overflow:clip}}
/* a character's card ends on a whole sentence and says there is more */
.sc .more{color:var(--gold);font-size:13px;font-weight:500;white-space:nowrap}
/* the person panel's tabs stay inside the panel on a phone */
@media(max-width:600px){.dossier .dtabs{margin-left:0;margin-right:0;padding-left:0;padding-right:0}}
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
.subtabs .sw button{border:0;border-radius:0;padding:5px 12px}.subtabs .sw .sh{display:none}@media(max-width:600px){.subtabs .sw .lg{display:none}.subtabs .sw .sh{display:inline}}.subtabs .sw button[aria-pressed=true]{background:var(--fg);color:var(--ink);border:0}
/* the added views sit inside the page, under the same header, not over it */
.main{position:relative}
.main>#ftree,.main>#fall,.main>#ftime,.main>#chart,.main>#fdna,.main>#froots{position:absolute!important;inset:0!important;z-index:15!important}
#ftree header h1,#ftree .ft-menu,#ftime header h1,#ftime .tl-menu,#chart .ch-menu,#ch-title,#ftree .fp-acct,#ftime .fp-acct,#chart .fp-acct{display:none!important}`;
  document.head.appendChild(st);
  const bar=document.querySelector('header.bar'),main=document.querySelector('.main');bar.parentNode.insertBefore(sub,bar.nextSibling);
  const plain=show;let chosen=(typeof FPStore!=='undefined'&&FPStore.get('fp.family'))||'net';
  /* The view goes in the address (#net, #globe, #tree...). Two views share their name with an element (the canvases #net and #globe), and a
     browser that finds the address naming an element while the page is still loading scrolls to it and focuses it: on a phone that hid the
     header and the section row. So the address is written only once the page has loaded, and a reload that lands on one of those views
     is put back at the top. */
  let hashV=null;const writeHash=()=>{if(hashV!=null&&!location.hash.startsWith('#'+hashV+'=')){try{history.replaceState(null,'','#'+hashV)}catch(e){}}};
  const setHash=v=>{hashV=v;if(document.readyState==='complete')writeHash()};
  addEventListener('load',()=>setTimeout(()=>{writeHash();const t=document.activeElement;
    if(t&&t.id&&location.hash==='#'+t.id&&/^CANVAS$/.test(t.tagName)){t.blur();scrollTo(0,0)}},0),{once:true});
  function open(v){
    if(v==='read'){if(typeof FPStory!=='undefined')FPStory.open();return}   /* story mode opens over the page and leaves the tab as it was */                                     /* v may be one of the page's own views or an added one */
    const added=EXTRA[v]||(v==='globe'?EXTRA.chart:null)   /* Journeys is one page; the switch only changes how it is drawn */,name=EXTRA[v]?v:added?'chart':'';
    plain(added?added.head:v,false);
    Object.values(EXTRA).forEach(x=>{const n=document.getElementById(x.el);if(n)n.hidden=true});
    if(added){let n=document.getElementById(added.el);
      if(!n&&FPViews[name]){try{FPViews[name]()}catch(e){console.error(e)}n=document.getElementById(added.el);if(n)main.appendChild(n)}
      if(n)n.hidden=false}
    setHash(v);
    const h=headOf[v]||v,g=GROUPS[h];sub.hidden=!g;
    if(g){sub.innerHTML=g.map(([id,label])=>`<button data-v="${id}" aria-pressed="${id===v}">${typeof T==='function'?T(label,FR[label]||label):label}</button>`).join('');
      const t=$('t-'+h);if(t)t.setAttribute('aria-selected','true');
      const L=(en,fr)=>typeof T==='function'?T(en,fr):en;
      /* the same choice (fp.fstyle) on both Family pages, named for what it does on each: the map is drawn as stars or as an old map, the tree on a clean page or on old-map parchment */
      /* each label has a short form for a phone, so the views and the switch share one line */
      const sw=v==='net'||v==='tree'?['fp.fstyle',[['stars',v==='tree'?L('Clean','Épuré'):L('Star map','Carte du ciel'),v==='tree'?L('Clean','Épuré'):L('Stars','Ciel')],['chart',L('Old map','Carte ancienne'),L('Old map','Ancienne')]],fstyle]:v==='globe'?['fp.jstyle',[['globe',L('Map','Carte'),L('Map','Carte')],['chart',L('Old map','Carte ancienne'),L('Old map','Ancienne')]],jstyle]:null;
      if(h==='net')sub.insertAdjacentHTML('beforeend',`<button data-rel="1" title="${L('Choose two people and see how they are related','Choisir deux personnes et voir leur lien')}">${L('Are they related?','Quel lien ?')}</button>`);
      if(sw)sub.insertAdjacentHTML('beforeend',`<span class="sw" role="group" aria-label="${L('How the map is drawn','Style de la carte')}">${sw[1].map(o=>`<button data-sw="${sw[0]}" data-val="${o[0]}" aria-pressed="${o[0]===sw[2]}" aria-label="${o[1]}"><span class="lg">${o[1]}</span><span class="sh" aria-hidden="true">${o[2]}</span></button>`).join('')}</span>`)}}
  sub.onclick=e=>{if(e.target.closest('[data-rel]')){if(window.FPRelated)FPRelated('');return}const w=e.target.closest('[data-sw]');if(w){if(w.getAttribute('aria-pressed')!=='true')choose(w.dataset.sw,w.dataset.val);return}
    const b=e.target.closest('[data-v]');if(!b)return;const v=b.dataset.v;
    if(headOf[v]==='net'){chosen=v;if(typeof FPStore!=='undefined')FPStore.set('fp.family',v)}open(v)};
  /* the page's own calls land here: the Family tab reopens whichever family view was last chosen */
  show=function(v){if(!headOf[v]&&!GROUPS[v]&&v!=='dna')v='net';open(v==='net'?chosen:v)};
  FPViews.open=open;FPViews.choose=choose;FPViews.theme=theme;FPViews.jlook=jstyle==='chart'?'chart':theme;
  /* after the views below have registered. A reload keeps the view in the address (#tree, #all, #timeline...), which the page itself does not know */
  setTimeout(()=>{const hv=decodeURIComponent(location.hash.slice(1)).split('=')[0],ok=hv&&hv!=='read'&&(headOf[hv]||GROUPS[hv]||EXTRA[hv]||hv==='dna');
    if(ok){if(headOf[hv]==='net'&&hv!=='net'){chosen=hv}open(hv);return}
    const now=[...document.querySelectorAll('.view')].find(x=>!x.hidden);open(now&&now.id!=='v-net'?now.id.slice(2):chosen)},0);
})();
