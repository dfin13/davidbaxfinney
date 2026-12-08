/* "Where we come from": a person's ancestry drawn on a map, region by region.
   The breakdown is the archive's own (ORIGF: DNA labels re-read through the parents' tests and the tree's records);
   the outlines are window.FP_OGEO (TopoJSON, built by tools/origins_geo.py). A heavier shade means a bigger share; a hatched
   country means the records place ancestors there without naming the region. Optional window.FP_DNAFINE adds what the
   reference-panel painting found for a grandparent's side. Needs ORIG, ORIGF, P, esc, el, T. */
FPViews.roots=()=>{
  const L=(en,fr)=>typeof T==='function'?T(en,fr):en;
  const TOPO=window.FP_OGEO;if(!TOPO||typeof ORIGF==='undefined')return;
  const TAX={};ORIG.taxonomy.forEach(t=>TAX[t.code]=t);
  const GRP={};ORIG.groups.forEach(g=>GRP[g.code]=g);
  const GEOALIAS={nl_untraced:'nl_dutch',mg_untraced:'af_recent',mg_anosy:'af_recent',mg_antemoro:'af_recent',fr_colonial:'',ua_lab:''};
  const geoOf=k=>k in GEOALIAS?GEOALIAS[k]:k;
  const untraced=k=>/untraced|not traced|_lab$/.test(k+' '+((TAX[k]||{}).name||''));
  const nameOf=k=>{const t=TAX[k]||{name:k};return L(t.name,t.name_fr||t.name)};
  const pct=v=>v>=10?Math.round(v)+'%':v>=1?v.toFixed(1).replace(/\.0$/,'')+'%':v>=.1?v.toFixed(1)+'%':'<0.1%';
  const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- projection: Equal Earth, in degrees ---------- */
  const A1=1.340264,A2=-.081106,A3=.000893,A4=.003796,M=Math.sqrt(3)/2,R=180/Math.PI;
  const proj=(lon,lat)=>{const l=lon/R,p=lat/R,th=Math.asin(M*Math.sin(p)),t2=th*th,t6=t2*t2*t2;
    return[R*2*Math.sqrt(3)*l*Math.cos(th)/(3*(A1+3*A2*t2+t6*(7*A3+9*A4*t2))),-R*th*(A1+A2*t2+t6*(A3+A4*t2))]};
  /* ---------- TopoJSON to SVG paths, with each shape's box ---------- */
  const [sx,sy]=TOPO.transform.scale,[tx,ty]=TOPO.transform.translate;
  const ARCS=TOPO.arcs.map(a=>{let x=0,y=0;return a.map(p=>{x+=p[0];y+=p[1];return[x*sx+tx,y*sy+ty]})});
  function shape(g){
    const polys=g.type==='Polygon'?[g.arcs]:g.type==='MultiPolygon'?g.arcs:[];
    let d='',b=[1e9,1e9,-1e9,-1e9],best=null,bestA=0;
    polys.forEach(poly=>poly.forEach((ring,ri)=>{let first=true;const pts=[];
      ring.forEach(i=>{const a=i<0?ARCS[~i].slice().reverse():ARCS[i];a.forEach((p,j)=>{if(j===0&&!first)return;const [x,y]=proj(p[0],p[1]);pts.push([x,y]);
        d+=(first?'M':'L')+x.toFixed(2)+' '+y.toFixed(2);first=false;if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y})});d+='Z';
      if(ri===0&&pts.length>2){let A=0,cx=0,cy=0;for(let k=0;k<pts.length;k++){const [x1,y1]=pts[k],[x2,y2]=pts[(k+1)%pts.length],f=x1*y2-x2*y1;A+=f;cx+=(x1+x2)*f;cy+=(y1+y2)*f}
        if(Math.abs(A)>bestA){bestA=Math.abs(A);best=[cx/(3*A),cy/(3*A)]}}}));
    return{d,b,c:best||[(b[0]+b[2])/2,(b[1]+b[3])/2]}}
  const REG={};TOPO.objects.regions.geometries.forEach(g=>{REG[g.properties.r]=shape(g)});
  const BASE=TOPO.objects.base.geometries.map(g=>shape(g).d).join('');

  /* ---------- who: anyone in the tree with a breakdown ---------- */
  const NAMED=[1,2,3,4,5,6,7].filter(a=>P.has(a)&&ORIGF.get(a));
  const given=a=>{const p=P.get(a);return p?String(p.name||'').split(' ')[0]:''};
  const ROLE={1:L('you','vous'),2:L('father','père'),3:L('mother','mère'),4:L("father's father",'grand-père paternel'),5:L("father's mother",'grand-mère paternelle'),
    6:L("mother's father",'grand-père maternel'),7:L("mother's mother",'grand-mère maternelle')};
  const ALL=[...P.keys()].filter(a=>a>7&&!P.get(a).ph&&!P.get(a).chain&&a<4096).sort((x,y)=>x-y);
  let who=1,hot=null,zoomed=null;

  /* ---------- page ---------- */
  const root=el('div',{id:'froots'});
  const st=el('style',{});st.textContent=`
#froots{position:fixed;inset:0;z-index:80;display:grid;grid-template-rows:auto 1fr;background:var(--ink);color:var(--fg);font:15px/1.5 Geist,system-ui,sans-serif;
  --land:#111b30;--landline:#2a3a5c;--sea:#060913;--hatch:.55}
html[data-theme="day"] #froots{--land:#E3E8E5;--landline:#B9C3C0;--sea:#F6F7F4;--hatch:.7}
#froots *{box-sizing:border-box}
#froots .rh{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 18px;padding:18px 22px 12px}
#froots h1{font:400 clamp(24px,3vw,34px)/1.1 Fraunces,Georgia,serif;margin:0;letter-spacing:-.01em}
#froots .who{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-left:auto}
#froots .who button,#froots .who select{font:inherit;font-size:13.5px;color:var(--mut);background:none;border:1px solid var(--line);border-radius:999px;padding:5px 12px;cursor:pointer}
#froots .who button[aria-pressed=true]{color:var(--fg);border-color:var(--line2);background:var(--panel)}
#froots .who select{max-width:180px}
#froots .body{display:grid;grid-template-columns:minmax(320px,410px) 1fr;min-height:0;border-top:1px solid var(--line)}
#froots .led{overflow:auto;padding:16px 22px 40px;border-right:1px solid var(--line)}
#froots .lead{font:400 15.5px/1.55 Fraunces,Georgia,serif;color:var(--mut);margin:0 0 18px;max-width:52ch}
#froots .lead b{color:var(--fg);font-weight:500}
#froots .grp{margin:0 0 6px;border-radius:10px}
#froots .gh{all:unset;display:grid;grid-template-columns:1fr auto;gap:2px 12px;width:100%;padding:10px 10px 8px;border-radius:10px;cursor:pointer;box-sizing:border-box}
#froots .gh:hover,#froots .gh.on{background:var(--panel)}
#froots .gn{font-weight:500;font-size:15.5px}
#froots .gv{font:500 17px/1.2 Fraunces,Georgia,serif;font-variant-numeric:tabular-nums}
#froots .gbar{grid-column:1/-1;height:6px;border-radius:3px;background:color-mix(in srgb,var(--c) 16%,transparent);overflow:hidden}
#froots .gbar i{display:block;height:100%;width:var(--w);background:var(--c);border-radius:3px}
#froots .gm{grid-column:1/-1;font-size:12.5px;color:var(--dim)}
#froots ul{list-style:none;margin:2px 0 8px;padding:0 0 0 12px}
#froots li button{all:unset;display:grid;grid-template-columns:10px 1fr auto;gap:10px;align-items:center;width:100%;padding:5px 10px;border-radius:7px;cursor:pointer;
  font-size:14px;color:var(--mut);box-sizing:border-box}
#froots li button:hover,#froots li button.on{background:var(--panel);color:var(--fg)}
#froots li .sw{width:10px;height:10px;border-radius:2px;background:var(--c);opacity:var(--o)}
#froots li .sw.h{background:repeating-linear-gradient(135deg,var(--c) 0 2px,transparent 2px 4px);opacity:1}
#froots li .v{font-variant-numeric:tabular-nums;color:var(--fg)}
#froots button:focus-visible,#froots select:focus-visible,#froots .gh:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
#froots .gp{margin:26px 0 0}
#froots .gp h2,#froots .how h2{font:400 18px Fraunces,Georgia,serif;margin:0 0 10px}
#froots .gpr{display:grid;grid-template-columns:118px 1fr;gap:8px;align-items:center;margin:0 0 7px;font-size:13px;color:var(--mut)}
#froots .gpr .sb{display:flex;height:12px;border-radius:3px;overflow:hidden;background:var(--line)}
#froots .gpr .sb i{height:100%}
#froots .gpr button{all:unset;cursor:pointer;color:var(--fg)}#froots .gpr button:hover{text-decoration:underline}
#froots .dna{margin:22px 0 0;padding:12px 14px;border:1px solid var(--line);border-radius:10px;font-size:13.5px;color:var(--mut)}
#froots .dna b{color:var(--fg);font-weight:500}
#froots .how{margin:26px 0 0;font-size:13px;color:var(--dim);max-width:56ch}
#froots .how p{margin:0 0 8px}
#froots .map{position:relative;min-height:0;background:var(--sea);overflow:hidden}
#froots svg{width:100%;height:100%;display:block}
#froots .land{fill:var(--land);stroke:var(--landline);stroke-width:.7;vector-effect:non-scaling-stroke}
#froots .rg{stroke:var(--sea);stroke-width:.6;vector-effect:non-scaling-stroke;transition:opacity .2s}
#froots svg.focus .rg:not(.hot){opacity:.18}
#froots .rg.hot{stroke:var(--fg);stroke-width:1.6}
#froots .lbl text{fill:var(--fg);text-anchor:middle;paint-order:stroke;stroke:var(--sea);stroke-width:.25em;stroke-linejoin:round;font-weight:500;pointer-events:none}
#froots .lbl .p{font-weight:400;fill:var(--mut)}
#froots .views{position:absolute;left:14px;bottom:14px;display:flex;flex-wrap:wrap;gap:6px;max-width:calc(100% - 28px)}
#froots .views button{font:inherit;font-size:13px;color:var(--fg);background:var(--glass);border:1px solid var(--line2);border-radius:999px;padding:5px 12px;cursor:pointer;backdrop-filter:blur(6px)}
#froots .views button[aria-pressed=true]{border-color:var(--gold)}
#froots .tip{position:absolute;pointer-events:none;padding:8px 11px;border-radius:8px;background:var(--glass);border:1px solid var(--line2);font-size:13px;backdrop-filter:blur(6px);max-width:240px}
#froots .tip b{display:block;font-weight:500}
@media(max-width:820px){#froots{position:fixed;overflow:auto;display:block}#froots .body{display:flex;flex-direction:column}
  #froots .map{order:-1;height:54vh;flex:none}#froots .led{border-right:0;overflow:visible}#froots .who{margin-left:0}}
@media(prefers-reduced-motion:reduce){#froots .rg{transition:none}}`;
  root.appendChild(st);
  const head=el('div',{class:'rh'}),body=el('div',{class:'body'}),led=el('div',{class:'led'}),map=el('div',{class:'map'});
  head.innerHTML=`<h1>${L('Where we come from','Nos origines')}</h1><div class="who" role="group" aria-label="${L('Whose ancestry','Les origines de qui')}"></div>`;
  body.append(led,map);root.append(head,body);
  const tip=el('div',{class:'tip',hidden:''});
  map.innerHTML=`<svg role="img" aria-label="${L('Map of ancestral regions','Carte des régions d’origine')}"><defs></defs><path class="land" d="${BASE}"/><g class="rgs"></g><g class="lbl" aria-hidden="true"></g></svg><div class="views"></div>`;
  map.appendChild(tip);
  const svg=map.querySelector('svg'),defs=svg.querySelector('defs'),gR=svg.querySelector('.rgs'),gL=svg.querySelector('.lbl');

  /* ---------- views: the whole picture and the places that matter for this person ---------- */
  const W0=proj(-180,0)[0],FULL=[W0*1.0,-90,-W0*2,180];
  const box=keys=>{let b=[1e9,1e9,-1e9,-1e9];keys.forEach(k=>{const s=REG[geoOf(k)];if(!s)return;b=[Math.min(b[0],s.b[0]),Math.min(b[1],s.b[1]),Math.max(b[2],s.b[2]),Math.max(b[3],s.b[3])]});return b[0]>1e8?null:b};
  let target=null;
  const fit=(b,pad=.18)=>{target=[b,pad];const w=b[2]-b[0],h=b[3]-b[1],r=Math.max(.3,map.clientWidth/Math.max(1,map.clientHeight));let W=Math.max(w*(1+pad*2),4),H=Math.max(h*(1+pad*2),3);
    if(W/H<r)W=H*r;else H=W/r;return[(b[0]+b[2])/2-W/2,(b[1]+b[3])/2-H/2,W,H]};
  let vb=null,anim=0;
  function labels(){if(!vb)return;const px=vb[2]/Math.max(1,map.clientWidth);gL.style.fontSize=(12.5*px)+'px';
    gL.querySelectorAll('text').forEach(t=>{const w=+t.dataset.w,h=+t.dataset.h;t.style.display=w/px>70&&h/px>26?'':'none';t.querySelector('tspan+tspan')?.setAttribute('dy',(14*px)+'')});
    const kept=[];gL.querySelectorAll('text').forEach(t=>{if(t.style.display==='none')return;const b=t.getBBox();
      if(kept.some(k=>b.x<k.x+k.width&&k.x<b.x+b.width&&b.y<k.y+k.height&&k.y<b.y+b.height))t.style.display='none';else kept.push(b)})}
  function go(t){if(!t)return;if(!vb||RM){vb=t;svg.setAttribute('viewBox',t.join(' '));labels();return}
    const s=vb.slice(),t0=performance.now(),D=650;cancelAnimationFrame(anim);
    const step=n=>{const k=Math.min(1,(n-t0)/D),e=1-Math.pow(1-k,3);vb=s.map((v,i)=>v+(t[i]-v)*e);svg.setAttribute('viewBox',vb.join(' '));if(k<1)anim=requestAnimationFrame(step);else labels()};anim=requestAnimationFrame(step)}

  /* ---------- draw one person ---------- */
  function draw(){
    const r=ORIGF.get(who);if(!r)return;
    const fin=(ORIG.people[who]||{}).final||{};
    const spec=Object.entries(r.specific).filter(([,v])=>v>=.05).sort((a,b)=>b[1]-a[1]);
    const byG={};spec.forEach(([k,v])=>{const g=(TAX[k]||{group:'nt'}).group;(byG[g]=byG[g]||[]).push([k,v])});
    const groups=Object.entries(r.broad).filter(([g,v])=>v>=.05&&byG[g]).sort((a,b)=>b[1]-a[1]);
    const max=Math.max(...spec.filter(([k])=>!untraced(k)).map(e=>e[1]),1);
    /* map: country-wide (untraced) shares first, hatched; named regions over them, shaded by share */
    defs.innerHTML='';gR.innerHTML='';
    const order=spec.slice().sort((a,b)=>(untraced(b[0])-untraced(a[0]))||(REG[geoOf(b[0])]?.b[2]-REG[geoOf(b[0])]?.b[0])-(REG[geoOf(a[0])]?.b[2]-REG[geoOf(a[0])]?.b[0]));
    order.forEach(([k,v])=>{const s=REG[geoOf(k)];if(!s)return;const g=(TAX[k]||{}).group,c=ORIGF.col(g);
      let fill=c,op=.05+.95*Math.pow(Math.min(1,v/max),.7);
      if(untraced(k)){const id='h_'+k;defs.insertAdjacentHTML('beforeend',`<pattern id="${id}" width=".42" height=".42" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width=".42" height=".42" fill="${c}" opacity=".14"/><rect width=".13" height=".42" fill="${c}" opacity=".75"/></pattern>`);
        fill=`url(#${id})`;op=.15+.85*Math.pow(Math.min(1,v/Math.max(...spec.map(e=>e[1]))),.5)}
      gR.insertAdjacentHTML('beforeend',`<path class="rg" data-k="${k}" d="${s.d}" fill="${fill}" fill-opacity="${op.toFixed(2)}"><title>${esc(nameOf(k))}: ${pct(v)}</title></path>`)});
    gL.innerHTML=spec.filter(([k,v])=>v>=.5&&!untraced(k)&&REG[geoOf(k)]).map(([k,v])=>{const s2=REG[geoOf(k)],short=nameOf(k).replace(/^Spiš: /,'').replace(/ \(.*\)$/,'');
      return`<text x="${s2.c[0].toFixed(2)}" y="${s2.c[1].toFixed(2)}" data-w="${(s2.b[2]-s2.b[0]).toFixed(2)}" data-h="${(s2.b[3]-s2.b[1]).toFixed(2)}"><tspan x="${s2.c[0].toFixed(2)}">${esc(short)}</tspan><tspan x="${s2.c[0].toFixed(2)}" dy="0" class="p">${pct(v)}</tspan></text>`}).join('');
    labels();
    /* ledger */
    const nm=P.get(who)?P.get(who).name:'';
    const top=groups[0];
    let h=`<p class="lead">${who===1?L('Your ancestry','Vos origines'):esc(nm)+L('’s ancestry',' : origines')}, ${L('as far as DNA and the records can place it.','aussi loin que l’ADN et les registres permettent de la situer.')} ${top?`<b>${pct(top[1])} ${esc(gname(top[0],r))}</b>${groups[1]?`, ${L('then','puis')} <b>${pct(groups[1][1])} ${esc(gname(groups[1][0],r))}</b>`:''}.`:''}</p>`;
    groups.forEach(([g,v])=>{const c=ORIGF.col(g),rg=(fin.range||{})[g],cf=(fin.confidence||{})[g];
      const conf=cf==='high'?L('firm','solide'):cf==='medium'?L('fairly firm','assez solide'):cf==='low'?L('rough','approximatif'):'';
      const rng=rg&&Math.abs(rg[1]-rg[0])>=.2?`${L('between','entre')} ${pct(rg[0])} ${L('and','et')} ${pct(rg[1])}`:'';
      h+=`<div class="grp" style="--c:${c}"><button class="gh" data-g="${g}"><span class="gn">${esc(gname(g,r))}</span><span class="gv">${pct(v)}</span>
        <span class="gbar" aria-hidden="true"><i style="--w:${Math.min(100,v).toFixed(1)}%"></i></span>${rng||conf?`<span class="gm">${[rng,conf].filter(Boolean).join(L(', ',', '))}</span>`:''}</button>
        <ul>${byG[g].map(([k,x])=>{const u=untraced(k),o=(.15+.85*Math.pow(Math.min(1,x/max),.6)).toFixed(2);
          return`<li><button data-k="${k}"><span class="sw${u?' h':''}" style="--o:${o}"></span><span>${esc(nameOf(k))}</span><span class="v">${pct(x)}</span></button></li>`}).join('')}</ul></div>`});
    /* the four lines behind this person */
    const kids=[2*who,2*who+1,4*who,4*who+1,4*who+2,4*who+3].filter(a=>P.has(a)&&ORIGF.get(a));
    const gp=[4*who,4*who+1,4*who+2,4*who+3].filter(a=>P.has(a)&&ORIGF.get(a));
    const rows=(gp.length===4?gp:[2*who,2*who+1].filter(a=>P.has(a)&&ORIGF.get(a)));
    if(rows.length){h+=`<div class="gp"><h2>${rows.length===4?L('From each grandparent','Par grand-parent'):L('From each parent','Par parent')}</h2>`+rows.map(a=>{const q=ORIGF.get(a);
      const one=Object.values(q.broad).some(v=>v>=90);
      const bars=one?Object.entries(q.specific).filter(([,v])=>v>=.3).sort((x,y)=>y[1]-x[1]).map(([k,v],j)=>`<i style="width:${v}%;background:${ORIGF.col((TAX[k]||{}).group)};opacity:${(1-j*.16).toFixed(2)}" title="${esc(nameOf(k))} ${pct(v)}"></i>`).join('')
        :Object.entries(q.broad).filter(([,v])=>v>=.3).sort((x,y)=>y[1]-x[1]).map(([g,v])=>`<i style="width:${v}%;background:${ORIGF.col(g)}" title="${esc(gname(g,q))} ${pct(v)}"></i>`).join('');
      return`<div class="gpr"><button data-who="${a}">${esc(given(a)||P.get(a).name)}</button><span class="sb">${bars}</span></div>`}).join('')+'</div>'}
    const fine=(window.FP_DNAFINE||{})[who];
    if(fine)h+=`<div class="dna">${fine}</div>`;
    h+=`<div class="how"><h2>${L('How this was worked out','Comment c’est établi')}</h2><p>${L('The shares start from 23andMe’s labels, corrected only where a parent’s, child’s or sibling’s own test rules a label out. Parish books, passenger lists and village censuses then name the regions inside each share.','Les parts partent des étiquettes de 23andMe, corrigées seulement là où le test d’un parent, d’un enfant ou d’un frère l’exclut. Registres paroissiaux, listes de passagers et recensements nomment ensuite les régions.')}</p><p>${L('A darker region holds a bigger share. A hatched country means the records place ancestors there without saying where.','Plus une région est foncée, plus sa part est grande. Un pays hachuré : les registres y placent des ancêtres sans préciser où.')}</p></div>`;
    led.innerHTML=h;
    /* views */
    const keys=spec.map(e=>e[0]).filter(k=>REG[geoOf(k)]);
    const V=[[L('Everywhere','Partout'),keys]];
    const area=(label,re)=>{const ks=keys.filter(k=>re.test(k));if(ks.length)V.push([label,ks])};
    area(L('France','France'),/^fr_(?!canada|untraced)/);area(L('Britain and Ireland','Îles britanniques'),/^(en|sc|ir)_/);
    area(L('The Carpathians','Les Carpates'),/^ca_/);area(L('Indian Ocean','Océan Indien'),/^(af_recent|in_|mg_)/);
    const vw=map.querySelector('.views');vw.innerHTML=V.length>1?V.map((x,i)=>`<button data-i="${i}" aria-pressed="${i===0}">${x[0]}</button>`).join(''):'';
    vw.onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;vw.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));setHot(null);go(fit(box(V[+b.dataset.i][1])))};
    requestAnimationFrame(()=>go(fit(box(keys.filter(k=>!/^(in_|af_|sea_|wa_|fr_canada)/.test(k)))||box(keys)||[-30,-70,90,60],.08)));
    /* who */
    const wq=head.querySelector('.who');
    wq.innerHTML=NAMED.map(a=>`<button data-who="${a}" aria-pressed="${a===who}" title="${esc(P.get(a).name)}${ROLE[a]?' ('+ROLE[a]+')':''}">${esc(given(a))}</button>`).join('')+
      (ALL.length?`<select aria-label="${L('Someone further back','Un ancêtre plus lointain')}"><option value="">${L('Further back…','Plus loin…')}</option>${ALL.map(a=>`<option value="${a}"${a===who?' selected':''}>${esc(P.get(a).name)}</option>`).join('')}</select>`:'');
  }
  const gname=(g,r)=>{const N=r.names&&r.names[g];const G=GRP[g]||{name:g};return N?L(N.en,N.fr):L(G.name,G.name_fr||G.name)};

  /* ---------- interaction ---------- */
  function setHot(keys,zoom){
    gR.querySelectorAll('.rg').forEach(p=>p.classList.toggle('hot',!!keys&&keys.includes(p.dataset.k)));
    svg.classList.toggle('focus',!!keys);
    led.querySelectorAll('[data-k]').forEach(b=>b.classList.toggle('on',!!keys&&keys.includes(b.dataset.k)));
    if(zoom&&keys){const b=box(keys);if(b)go(fit(b,.6))}}
  led.addEventListener('mouseover',e=>{const b=e.target.closest('[data-k],[data-g]');if(!b||zoomed)return;setHot(b.dataset.k?[b.dataset.k]:[...b.parentNode.querySelectorAll('li [data-k]')].map(x=>x.dataset.k))});
  led.addEventListener('mouseleave',()=>{if(!zoomed)setHot(null)});
  led.addEventListener('click',e=>{const w=e.target.closest('[data-who]');if(w){who=+w.dataset.who;zoomed=null;draw();return}
    const b=e.target.closest('[data-k],[data-g]');if(!b)return;const ks=b.dataset.k?[b.dataset.k]:[...b.parentNode.querySelectorAll('li [data-k]')].map(x=>x.dataset.k);
    const same=zoomed&&zoomed.join()===ks.join();zoomed=same?null:ks;setHot(zoomed,true);if(same){setHot(null);go(fit(box(ks),2))}});
  head.addEventListener('click',e=>{const b=e.target.closest('[data-who]');if(!b)return;who=+b.dataset.who;zoomed=null;draw()});
  head.addEventListener('change',e=>{if(e.target.tagName==='SELECT'&&e.target.value){who=+e.target.value;zoomed=null;draw()}});
  svg.addEventListener('mousemove',e=>{const p=e.target.closest('.rg');if(!p){tip.hidden=true;return}const k=p.dataset.k,r=ORIGF.get(who),v=r.specific[k]||0;
    tip.innerHTML=`<b>${esc(nameOf(k))}</b>${pct(v)} ${L('of','de')} ${esc(who===1?L('your ancestry','vos origines'):given(who)+L('’s ancestry',''))}`;tip.hidden=false;
    const m=map.getBoundingClientRect();tip.style.left=Math.min(e.clientX-m.left+14,m.width-250)+'px';tip.style.top=(e.clientY-m.top+14)+'px'});
  svg.addEventListener('mouseleave',()=>tip.hidden=true);
  svg.addEventListener('click',e=>{const p=e.target.closest('.rg');if(!p)return;zoomed=[p.dataset.k];setHot(zoomed,true);
    const b=led.querySelector(`[data-k="${p.dataset.k}"]`);if(b)b.scrollIntoView({block:'nearest',behavior:RM?'auto':'smooth'})});
  new ResizeObserver(()=>{if(target&&map.clientWidth>0){const t=fit(target[0],target[1]);vb=null;go(t)}}).observe(map);
  document.body.appendChild(root);
  requestAnimationFrame(draw);
};
