/* One site, four tabs. The star map page already has seven views; they are grouped
   under four tabs with a slim second row. Three more views live in the same tabs:
   the family tree (under Family), the timeline (under Stories) and the sea chart,
   which is how Journeys is drawn when the map's look is "Old chart".
   Needs show, $, el from the page; FPViews.* are filled in by tree.js, timeline.js, oldmap.js. */
const FPViews={};
;(()=>{
  const GROUPS={net:[['net','Star map'],['tree','Family tree']],globe:[['globe','Voyages'],['places','Places']],
    stories:[['stories','Stories'],['people','Characters'],['origins','Origins'],['timeline','Timeline'],['read','One at a time']]};
  const EXTRA={tree:{head:'net',el:'ftree'},timeline:{head:'stories',el:'ftime'},chart:{head:'globe',el:'chart'}}; /* views this file adds */
  const FR={'Star map':'Carte du ciel','Family tree':'Arbre','Voyages':'Voyages','Places':'Lieux','Stories':'Histoires','Characters':'Personnages','Origins':'Origines','Timeline':'Chronologie','One at a time':'Une à une'};
  const headOf={};Object.keys(GROUPS).forEach(h=>GROUPS[h].forEach(([v])=>headOf[v]=h));
  Object.keys(headOf).forEach(v=>{if(!GROUPS[v]){const t=$('t-'+v);if(t)t.hidden=true}});
  const skin=document.documentElement.dataset.skin||'night';
  const sub=el('nav',{class:'subtabs','aria-label':'Within this section'});sub.hidden=true;
  const st=el('style',{});st.textContent=`.subtabs{display:flex;gap:6px;padding:8px 18px;border-bottom:1px solid var(--line);background:var(--deep);overflow-x:auto}
.subtabs button{font:inherit;font-size:13px;color:var(--mut);background:none;border:1px solid transparent;border-radius:8px;padding:5px 12px;cursor:pointer;white-space:nowrap}
.subtabs button:hover{color:var(--fg)}
.subtabs button[aria-pressed=true]{color:var(--fg);border-color:var(--line2);background:var(--panel)}
.subtabs button:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
@media(pointer:coarse){.subtabs button{min-height:40px}}
/* the site keeps one look. A map look changes only the map itself: everything around it stays night ink */
html[data-skin] header.bar,html[data-skin] .subtabs,html[data-skin] .dossier,html[data-skin] .view:not(#v-net),html[data-skin] .fp-menu{color-scheme:dark;
--ink:#060913;--deep:#0a1020;--panel:#0d1526;--glass:rgba(11,17,32,.82);--line:#1a2640;--line2:#2b3c60;--fg:#eef1f8;--mut:#9ba7c0;--dim:#66738f;--gold:#e9bd5b;--cy:#7fd8f0;
--fr:#5b93ff;--en:#ff7391;--sc:#ff9ab8;--ir:#3ddc97;--sk:#f0ab45;--de:#b79cff;--fl:#8fd0ff;--mg:#e062cb;--in:#ff8447;--pt:#ffb38a;--ca:#6fe3c1;--nl:#9ad8ff;--sea:#35d0c0;--af:#c078ff;--other:#8794b3;color:var(--fg)}
html[data-skin] body{background:#060913}
/* the added views sit inside the page, under the same header, not over it */
.main{position:relative}
.main>#ftree,.main>#ftime,.main>#chart{position:absolute!important;inset:0!important;z-index:15!important}
#ftree header h1,#ftree .ft-menu,#ftime header h1,#ftime .tl-menu,#chart .ch-menu,#ch-title,#ftree .fp-acct,#ftime .fp-acct,#chart .fp-acct{display:none!important}`;
  document.head.appendChild(st);
  const bar=document.querySelector('header.bar'),main=document.querySelector('.main');bar.parentNode.insertBefore(sub,bar.nextSibling);
  const plain=show;let chosen=(typeof FPStore!=='undefined'&&FPStore.get('fp.family'))||'net';
  function open(v){
    if(v==='read'){if(typeof FPStory!=='undefined')FPStory.open();return}   /* story mode opens over the page and leaves the tab as it was */                                     /* v may be one of the page's own views or an added one */
    const added=EXTRA[v]||(v==='globe'&&skin==='chart'?EXTRA.chart:null),name=EXTRA[v]?v:added?'chart':'';
    plain(added?added.head:v,false);
    Object.values(EXTRA).forEach(x=>{const n=document.getElementById(x.el);if(n)n.hidden=true});
    if(added){let n=document.getElementById(added.el);
      if(!n&&FPViews[name]){try{FPViews[name]()}catch(e){console.error(e)}n=document.getElementById(added.el);if(n)main.appendChild(n)}
      if(n)n.hidden=false}
    try{history.replaceState(null,'','#'+v)}catch(e){}
    const h=headOf[v]||v,g=GROUPS[h];sub.hidden=!g;
    if(g){sub.innerHTML=g.map(([id,label])=>`<button data-v="${id}" aria-pressed="${id===v}">${typeof T==='function'?T(label,FR[label]||label):label}</button>`).join('');
      const t=$('t-'+h);if(t)t.setAttribute('aria-selected','true')}}
  sub.onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;const v=b.dataset.v;
    if(headOf[v]==='net'){chosen=v;if(typeof FPStore!=='undefined')FPStore.set('fp.family',v)}open(v)};
  /* the page's own calls land here: the Family tab reopens whichever family view was last chosen */
  show=function(v){if(!headOf[v]&&!GROUPS[v]&&v!=='dna')v='net';open(v==='net'?chosen:v)};
  FPViews.open=open;
  setTimeout(()=>{const now=[...document.querySelectorAll('.view')].find(x=>!x.hidden);open(now&&now.id!=='v-net'?now.id.slice(2):chosen)},0); /* after the views below have registered */
})();
