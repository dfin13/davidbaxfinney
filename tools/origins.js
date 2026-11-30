/* Ancestral origins, refined. Every founder at the top of a known line carries an assignment
   (one origin, or shares of several) with an evidence grade; anyone's breakdown is the exact
   average over their pedigree. The seven people with DNA or close to it (David, his parents and
   grandparents) show the DNA-anchored estimate instead. Data: ORIG, injected by the build. */
const ORIGF=(()=>{
  const TAX={};ORIG.taxonomy.forEach(t=>TAX[t.code]=t);
  const GRP={};ORIG.groups.forEach(g=>GRP[g.code]=g);
  const TERM={};ORIG.terminal.forEach(t=>{(TERM[t.ahn]=TERM[t.ahn]||[]).push(t)});
  const ALIAS=ORIG.aliases||{};
  const C=new Map();
  const add=(m,x,w)=>{for(const k in x)m[k]=(m[k]||0)+x[k]*w};
  const real=a=>P.has(a)&&!P.get(a).ph;
  const term=(a,cover)=>{const t=(TERM[a]||[]).find(t=>t.covers===cover);return t?{m:Object.fromEntries(Object.entries(t.assign).map(([k,v])=>[k,v*100])),g:{[t.grade]:100}}:null};
  /* {m: specific percentages, g: evidence grade percentages} for person a */
  function of(a){
    if(ALIAS[a])a=ALIAS[a];
    if(C.has(a))return C.get(a);
    C.set(a,{m:{nt:100},g:{D:100}});                     /* guards against a loop in the data */
    let r=term(a,'whole person');
    if(!r){
      const side=(n,cover)=>real(n)||P.has(n)&&(P.has(2*n)||P.has(2*n+1))?of(n):term(a,cover)||{m:{nt:100},g:{D:100}};
      const f=side(2*a,'unknown father only'),mo=side(2*a+1,'unknown mother only');
      r={m:{},g:{}};add(r.m,f.m,.5);add(r.m,mo.m,.5);add(r.g,f.g,.5);add(r.g,mo.g,.5);
    }
    C.set(a,r);return r}
  const broadOf=m=>{const b={};for(const k in m){const g=(TAX[k]||{group:'nt'}).group;b[g]=(b[g]||0)+m[k]}return b};
  function get(a){
    const p=ORIG.people[a];
    if(p&&p.final){const e=p.paper&&p.paper.evidence||{};return{broad:p.final.broad,specific:p.final.specific,doc:(e.A||0)+(e.B||0),est:(e.C||0)+(e.D||0),dna:p.dna,why:p.final.why}}
    if(!P.has(a))return null;
    const r=of(a);return{broad:broadOf(r.m),specific:r.m,doc:(r.g.A||0)+(r.g.B||0),est:(r.g.C||0)+(r.g.D||0)}}
  /* DNA labels as 23andMe reports them, coloured by the group they belong to */
  const KW=[[/french|german|swiss/i,'fr'],[/english|british/i,'en'],[/scottish/i,'sc'],[/irish/i,'ir'],[/slovak|czech|hungar|polish|belarus|ukrain|russian|finnish|baltic/i,'ca'],[/iberian|spanish|andalus|portug|italian/i,'fr'],[/african/i,'af'],[/malagas/i,'mg'],[/indian|south asian|bengal/i,'in'],[/filipino|austronesian|asian/i,'sea']];
  const kwg=l=>(KW.find(k=>k[0].test(l))||[0,'nt'])[1];
  const f=v=>v>=10?Math.round(v):v>=1?v.toFixed(1):v.toFixed(2);
  const col=g=>(GRP[g]||GRP.nt).color;
  function bar(entries){return`<div class="mixbar">${entries.map(([g,v])=>`<span style="width:${Math.max(v,1.2)}%;background:${col(g)}"></span>`).join('')}</div>`}
  function html(a,label){
    const r=get(a);if(!r)return'';
    const L=(en,fr)=>typeof T==='function'?T(en,fr):en;
    const B=Object.entries(r.broad).filter(e=>e[1]>=.05).sort((x,y)=>y[1]-x[1]);if(!B.length)return'';
    const spec=g=>Object.entries(r.specific).filter(([k,v])=>v>=.05&&(TAX[k]||{group:'nt'}).group===g).sort((x,y)=>y[1]-x[1])
      .map(([k,v])=>{const t=TAX[k]||{name:k,kind:'unknown'};return`<li><i style="background:${col(g)};opacity:${t.kind==='origin'?1:.45}"></i>${esc(t.name)} <b>${f(v)}%</b></li>`}).join('');
    const id='og'+a+'-'+Math.random().toString(36).slice(2,6);
    const dna=r.dna&&r.dna.measured?Object.entries(r.dna.measured).sort((x,y)=>y[1]-x[1]):null;
    return`<div class="sec og"><h3>${label||L('Ancestry','Origines')}</h3>
      <div class="og-v" data-v="best">${bar(B)}
      <div class="mixkey">${B.map(([g,v])=>`<details class="og-g"><summary><span><i style="background:${col(g)}"></i>${esc((GRP[g]||GRP.nt).name)} <b>${f(v)}%</b></span></summary><ul>${spec(g)}</ul></details>`).join('')}</div></div>
      ${dna?`<div class="og-v" data-v="dna" hidden>${bar(dna.map(([l,v])=>[kwg(l),v]))}<div class="mixkey">${dna.map(([l,v])=>`<span><i style="background:${col(kwg(l))}"></i>${esc(l)} <b>${f(v)}%</b></span>`).join('')}</div></div>`:''}
      <p class="og-foot">${dna?`<button class="og-sw" data-for="${id}">${L('DNA as reported','ADN tel que rapporté')}</button>`:''}</p></div>`}
  /* the working notes (reasons, evidence grades) stay in the vault; the page shows the findings */
  const st=el('style',{});st.textContent=`.og .mixkey{display:flex;flex-wrap:wrap;gap:4px 14px}.og-g{display:inline-block}.og-g summary{list-style:none;cursor:pointer}.og-g summary::-webkit-details-marker{display:none}
.og-g[open]{display:block;flex-basis:100%}.og-g ul{list-style:none;margin:6px 0 8px 14px;padding:0;font-size:13px;color:var(--mut)}.og-g li{padding:2px 0}.og-g li i{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:7px}
.og-why{font-size:13px;color:var(--mut);margin:6px 0 4px}.og-foot{font-size:12.5px;color:var(--mut);margin:8px 0 0}.og-sw{font:inherit;font-size:12.5px;color:inherit;background:none;border:0;padding:0;text-decoration:underline;text-underline-offset:3px;cursor:pointer}`;
  document.head.appendChild(st);
  document.addEventListener('click',e=>{const b=e.target.closest('.og-sw');if(!b)return;const s=b.closest('.og');const v=s.querySelectorAll('.og-v');const showDna=!v[1].hidden?false:true;v[0].hidden=showDna;v[1].hidden=!showDna;
    b.textContent=showDna?(typeof T==='function'?T('Best estimate','Meilleure estimation'):'Best estimate'):(typeof T==='function'?T('DNA as reported','ADN tel que rapporté'):'DNA as reported')});
  return{get,html,col}})();
