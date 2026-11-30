/* Ancestral origins. DNA decides how much of each person came from each ancestral line (inheritance, from
   the person's own phased labels, the parents' and siblings' tests, and chromosome segments); groups are
   those lines, named after the people holding most of each. Where 23andMe labels a line's DNA as something
   else, that part sits inside the line as "read by 23andMe as ...". The "DNA as reported" switch shows
   23andMe's own labels and numbers unchanged.
   Everyone further back keeps the pedigree's origins, re-weighted to agree with the DNA below them
   (terminal.scaled). Data: ORIG, injected by the build; origins_build.py in the vault makes it. */
const ORIGF=(()=>{
  const TAX={};ORIG.taxonomy.forEach(t=>TAX[t.code]=t);
  const GRP={};ORIG.groups.forEach(g=>GRP[g.code]=g);
  const TERM={};ORIG.terminal.forEach(t=>{(TERM[t.ahn]=TERM[t.ahn]||[]).push(t)});
  const ALIAS=ORIG.aliases||{};
  const SMALL=2;                                          /* shares under this many percent fold into one row */
  const C=new Map();
  const add=(m,x,w)=>{for(const k in x)m[k]=(m[k]||0)+x[k]*w};
  const real=a=>P.has(a)&&!P.get(a).ph;
  const term=(a,cover)=>{const t=(TERM[a]||[]).find(t=>t.covers===cover);return t?{m:Object.fromEntries(Object.entries(t.scaled||t.assign).map(([k,v])=>[k,v*100])),g:{[t.grade]:100}}:null};
  /* {m: specific percentages, g: evidence grade percentages} for person a */
  function of(a){
    if(ALIAS[a])a=ALIAS[a];
    if(C.has(a))return C.get(a);
    C.set(a,{m:{nt_unknown:100},g:{D:100}});              /* guards against a loop in the data */
    let r=term(a,'whole person');
    if(!r){
      const side=(n,cover)=>real(n)||P.has(n)&&(P.has(2*n)||P.has(2*n+1))?of(n):term(a,cover)||{m:{nt_unknown:100},g:{D:100}};
      const f=side(2*a,'unknown father only'),mo=side(2*a+1,'unknown mother only');
      r={m:{},g:{}};add(r.m,f.m,.5);add(r.m,mo.m,.5);add(r.g,f.g,.5);add(r.g,mo.g,.5);
    }
    C.set(a,r);return r}
  const grp=k=>(TAX[k]||{group:'nt'}).group;
  const broadOf=m=>{const b={};for(const k in m){const g=grp(k);b[g]=(b[g]||0)+m[k]}return b};
  function get(a){
    const p=ORIG.people[a];
    if(p&&p.final)return{broad:p.final.broad,specific:p.final.specific,names:p.final.names||{},notes:p.final.notes||{},dna:p.dna&&p.dna.measured?p.dna:null};
    if(!P.has(a))return null;
    const r=of(a),s=Object.values(r.m).reduce((x,y)=>x+y,0)||1,m={};
    for(const k in r.m)m[k]=r.m[k]*100/s;                 /* re-weighted founders: back to a whole person */
    return{broad:broadOf(m),specific:m}}
  /* DNA labels as 23andMe reports them, coloured by the group they belong to */
  const KW=[[/unassigned|unreported|broadly/i,'ua'],[/dutch|german/i,'de'],[/french/i,'fr'],[/english|welsh|british/i,'en'],[/scottish/i,'sc'],[/irish/i,'ir'],
    [/finnish/i,'fi'],[/slovak|czech|hungar|polish|belarus|ukrain|russian|baltic|eastern european/i,'ca'],[/iberian|spanish|andalus|castil|portug|italian|sardin|greek|balkan/i,'se'],
    [/egypt|anatol|north african|west asian/i,'wa'],[/african|angolan|congol/i,'af'],[/malagas/i,'mg'],[/indian|south asian|bengal|pakistan|sri lank/i,'in'],[/filipino|austronesian|asian/i,'sea']];
  const kwg=l=>(KW.find(k=>k[0].test(l))||[0,'nt'])[1];
  const f=v=>v>=10?Math.round(v):v>=1?v.toFixed(1):v.toFixed(2);
  const col=g=>(GRP[g]||GRP.nt).color;
  const L=(en,fr)=>typeof T==='function'?T(en,fr):en;  /* every name the page shows has an English and a French form */
  let uid=0;
  /* split rows into the ones shown on their own and the small ones folded together (only if two or more) */
  const fold=rows=>{const s=rows.filter(r=>r.v<SMALL);return s.length>1?[rows.filter(r=>r.v>=SMALL),s]:[rows,[]]};
  const stripes=rs=>{const t=rs.reduce((x,r)=>x+r.v,0);let a=0;
    return'linear-gradient(90deg,'+rs.map(r=>{const b=a+r.v/t*100,s=`${r.c} ${a.toFixed(2)}% ${b.toFixed(2)}%`;a=b;return s}).join(',')+')'};
  const chev='<svg class="og-chev" viewBox="0 0 10 10" aria-hidden="true"><path d="M3 2l3.5 3L3 8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const sumOf=rs=>rs.reduce((x,r)=>x+r.v,0);
  const label=(rs)=>`${L('Smaller shares','Parts plus petites')} <b>${f(sumOf(rs))}%</b><em>${rs.length} ${L('parts','parties')}</em>`;
  /* bar: big rows as segments; the folded rows as one striped segment that opens the folded list */
  function bar(big,small,id){
    const seg=r=>`<span style="width:${Math.max(r.v,1.2)}%;background:${r.c}"${r.g?` data-g="${r.g}"`:''}></span>`;
    return`<div class="mixbar og-bar">${big.map(seg).join('')}${small.length?
      `<button type="button" class="og-seg" style="width:${Math.max(sumOf(small),1.2)}%;background:${stripes(small)}" aria-controls="${id}" aria-expanded="false" aria-label="${L('Smaller shares','Parts plus petites')}, ${f(sumOf(small))}%"></button><span class="og-parts" data-of="${id}" hidden>${small.map(seg).join('')}</span>`:''}</div>`}
  /* the folded row: a button with a count, opening the small rows in place */
  const foldRow=(small,id,inner,tag)=>`<${tag} class="og-sm"><button type="button" class="og-smb" aria-expanded="false" aria-controls="${id}">${chev}<span><i style="background:${stripes(small)}"></i>${label(small)}</span></button>${inner}</${tag}>`;
  function leaves(g){return o=>Object.entries(o).filter(([k,v])=>v>=.05&&grp(k)===g).sort((x,y)=>y[1]-x[1])
    .map(([k,v])=>{const t=TAX[k]||{name:k,kind:'unknown'};return{k,v,c:col(g),name:L(t.name,t.name_fr||t.name),dim:t.kind!=='origin'}})}
  const li=r=>`<li><i style="background:${r.c};opacity:${r.dim?.45:1}"></i>${esc(r.name)} <b>${f(r.v)}%</b></li>`;
  function leafList(rows){const[big,small]=fold(rows),id='ogl'+(++uid);
    return`<ul>${big.map(li).join('')}${small.length?foldRow(small,id,`<ul id="${id}" hidden>${small.map(li).join('')}</ul>`,'li'):''}</ul>`}
  const info='<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M8 7.2v4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><circle cx="8" cy="4.9" r=".9" fill="currentColor"/></svg>';
  /* a group: tap the name for its origins; the small "i" opens one line on how the share was established */
  const groupRow=(r,spec,notes)=>{const n=notes&&notes[r.g],id=n?'ogn'+(++uid):'';
    return`<div class="og-row"><details class="og-g" data-g="${r.g}"><summary>${chev}<span><i style="background:${r.c}"></i>${esc(r.name)} <b>${f(r.v)}%</b></span></summary>${leafList(leaves(r.g)(spec))}</details>${n?
      `<button type="button" class="og-i" aria-expanded="false" aria-controls="${id}" aria-label="${L('How this share was established','Comment cette part est établie')}">${info}</button><p class="og-note" id="${id}" hidden>${esc(L(n.en,n.fr))}</p>`:''}</div>`};
  function view(rows,row){const id='ogs'+(++uid),[big,small]=fold(rows);
    return bar(big,small,id)+`<div class="mixkey og-key">${big.map(row).join('')}${small.length?foldRow(small,id,`<div class="og-smp" id="${id}" hidden>${small.map(row).join('')}</div>`,'div'):''}</div>`}
  function html(a,label){
    const r=get(a);if(!r)return'';
    const B=Object.entries(r.broad).filter(e=>e[1]>=.05).sort((x,y)=>y[1]-x[1]).map(([g,v])=>{const G=GRP[g]||GRP.nt,N=r.names&&r.names[g];return{g,v,c:col(g),name:N?L(N.en,N.fr):L(G.name,G.name_fr||G.name)}});if(!B.length)return'';
    const dna=r.dna?Object.entries(r.dna.measured).filter(e=>e[1]>0).sort((x,y)=>y[1]-x[1]).map(([l,v])=>({v,c:col(kwg(l)),name:l})):null;
    const plain=x=>`<span class="og-d"><i style="background:${x.c}"></i>${esc(x.name)} <b>${f(x.v)}%</b></span>`;
    return`<div class="sec og"><div class="og-h"><h3>${label||L('Ancestry','Origines')}</h3>${dna?`<div class="og-tg" role="group" aria-label="${L('Which figures','Quels chiffres')}"><button type="button" data-v="best" aria-pressed="true">${L('Best estimate','Meilleure estimation')}</button><button type="button" data-v="dna" aria-pressed="false">${L('23andMe report','Rapport 23andMe')}</button></div>`:''}</div>
      <div class="og-v" data-v="best">${view(B,x=>groupRow(x,r.specific,null))}</div>
      ${dna?`<div class="og-v" data-v="dna" hidden>${view(dna,plain)}</div>`:''}
</div>`}
  /* the working notes (reasons, evidence grades, ranges) stay in the vault; the page shows the findings */
  const st=el('style',{});st.textContent=`.og [hidden]{display:none!important}
.og .og-key{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:flex-start}
.og .og-key i,.og ul i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:7px;vertical-align:1px}
.og-row{display:inline-flex;align-items:center;flex-wrap:wrap;gap:0 4px}.og-row:has(.og-g[open]),.og-row:has(.og-i[aria-expanded=true]){display:flex;flex-basis:100%;align-items:flex-start}
.og-row>.og-g[open]{flex:1 1 100%}.og-row:has(.og-g[open])>.og-i{margin-left:12px}
.og-i{font:inherit;background:none;border:0;padding:3px;margin:0;color:var(--mut);opacity:.55;cursor:pointer;line-height:0;border-radius:50%}
.og-i svg{width:13px;height:13px}.og-i:hover,.og-i[aria-expanded=true]{opacity:1}.og-i:focus-visible{outline:2px solid currentColor;outline-offset:1px}
.og-note{flex-basis:100%;margin:3px 0 6px 14px;max-width:62ch;font-size:12.5px;line-height:1.45;color:var(--mut)}
.og-g{display:inline-block}.og-g summary{list-style:none;cursor:pointer;display:inline-flex;align-items:center;gap:5px;border-radius:4px}
.og-g summary::-webkit-details-marker{display:none}.og-g[open]{display:block;flex-basis:100%}
.og-chev{width:9px;height:9px;flex:none;color:var(--mut);opacity:.7;transition:transform .16s ease}
.og-g[open]>summary .og-chev,.og-smb[aria-expanded=true] .og-chev{transform:rotate(90deg)}
.og ul{list-style:none;margin:6px 0 8px 14px;padding:0;font-size:13px;color:var(--mut)}.og li{padding:2px 0}.og li i{width:7px;height:7px}
.og-sm{display:inline-block}.og-sm:has(>[aria-expanded=true]){display:block;flex-basis:100%}
.og-smb,.og-sw{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;text-align:left}
.og-smb{display:inline-flex;align-items:center;gap:5px;border-radius:4px}
.og-smb i{width:14px!important;border-radius:4px!important}
.og-smb em{font-style:normal;margin-left:7px;padding:0 6px;border:1px solid var(--line);border-radius:9px;font-size:11.5px;line-height:16px;color:var(--mut);font-variant-numeric:tabular-nums;display:inline-block}
.og-smp{display:flex;flex-wrap:wrap;gap:6px 16px;margin:7px 0 2px 14px;padding-left:10px;border-left:1px solid var(--line)}
.og li.og-sm{display:block}.og li.og-sm ul{margin:4px 0 2px 3px;padding-left:10px;border-left:1px solid var(--line)}
.og-bar{position:relative}.og-bar>span:not(.og-parts),.og-parts>span{display:block;height:100%}
.og-bar .og-parts{display:contents}
.og-seg{display:block;height:100%;border:0;padding:0;margin:0;cursor:pointer;position:relative;flex:none}
.og-seg::before{content:"";position:absolute;inset:-12px -2px}
.og-bar>span[data-g]{cursor:pointer}
.og-smb:focus-visible,.og-g summary:focus-visible,.og-sw:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.og-seg:focus-visible{outline:2px solid var(--fg);outline-offset:2px}
.og-h{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.og-h h3{margin-right:auto}
.og-tg{display:inline-flex;border:1px solid var(--line);border-radius:999px;padding:2px;gap:2px;flex:none}
.og-tg button{font:inherit;font-size:12px;line-height:1;padding:6px 11px;border:0;border-radius:999px;background:none;color:var(--mut);cursor:pointer;transition:background .2s,color .2s}
.og-tg button[aria-pressed=true]{background:var(--fg);color:var(--bg,var(--ink))}
.og-tg button:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.og-v{transition:opacity .2s}
@media (prefers-reduced-motion:reduce){.og-chev{transition:none}}`;
  document.head.appendChild(st);
  const toggle=(sec,id)=>{const p=sec.querySelector('#'+id);if(!p)return;const open=p.hidden;p.hidden=!open;
    sec.querySelectorAll(`[aria-controls="${id}"]`).forEach(b=>b.setAttribute('aria-expanded',open));
    const parts=sec.querySelector(`.og-parts[data-of="${id}"]`),seg=sec.querySelector(`.og-seg[aria-controls="${id}"]`);
    if(parts){parts.hidden=!open;seg.hidden=open}};
  document.addEventListener('click',e=>{
    const sec=e.target.closest('.og');if(!sec)return;
    const ib=e.target.closest('.og-i');
    if(ib){e.preventDefault();const p=sec.querySelector('#'+ib.getAttribute('aria-controls'));if(p){p.hidden=!p.hidden;ib.setAttribute('aria-expanded',!p.hidden)}return}
    const b=e.target.closest('.og-smb,.og-seg');
    if(b){e.preventDefault();toggle(sec,b.getAttribute('aria-controls'));return}
    const ps=e.target.closest('.og-parts>span');            /* an opened small segment folds the group again */
    if(ps){toggle(sec,ps.parentNode.dataset.of);return}
    const s=e.target.closest('.og-bar>span[data-g]');        /* a big segment opens its group */
    if(s){const d=s.closest('.og-v').querySelector(`.og-g[data-g="${s.dataset.g}"]`);if(d)d.open=!d.open;return}
    const w=e.target.closest('.og-tg button');if(!w||w.getAttribute('aria-pressed')==='true')return;
    sec.querySelectorAll('.og-tg button').forEach(x=>x.setAttribute('aria-pressed',x===w));
    sec.querySelectorAll('.og-v').forEach(v=>v.hidden=v.dataset.v!==w.dataset.v)});
  return{get,html,col}})();
