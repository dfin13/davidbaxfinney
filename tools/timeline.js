/* The "Timeline" style: the family's history as one line of years, like museum wall text.
   Needs FPStyle (styles.js), D, P, POV, esc, el. Centuries are filled in only when they come near the screen. */
FPViews.timeline=()=>{
  const C=document.documentElement.dataset.theme==='day'?{0:'#55677A',4:'#D9486A',5:'#C98A1E',6:'#2F6FE0',7:'#1E9E92'}:{0:'#9ba7c0',4:'#ff7391',5:'#f0ab45',6:'#5b93ff',7:'#35d0c0'}; /* the site's family colours */
  const FAM=[[4,'Finney'],[5,'Palicay'],[6,'Bax de Savignac'],[7,'Juppin de Fondaumière']];
  const KIND=[['life',T('Births and deaths','Naissances et décès')],['voy',T('Voyages','Voyages')],['story',T('Stories','Récits')],['kin',T('Relatives','Parenté')],['world',T('World events','Événements du monde')]];
  const WORD={b:T('Born','Naissance'),d:T('Died','Décès'),v:T('Voyage','Voyage'),s:T('Story','Récit'),k:T('Born','Naissance'),w:T('World','Monde')};
  /* years in the reader's language: 1840s or années 1840, 1800s or XIXe siècle */
  const rom=n=>[[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']].reduce((s,[v,r])=>{while(n>=v){s+=r;n-=v}return s},'');
  const dl=d=>T(d+'s','années '+d),cl=c=>T(c+'s',rom(c/100+1)+'e siècle');
  const ON0={life:1,voy:1,story:1,kin:0,world:0,4:1,5:1,6:1,7:1};
  const st=el('style',{});st.textContent=`#ftime{position:fixed;inset:0;z-index:80;overflow:hidden auto;overflow-anchor:none;background:var(--g);color:var(--tx);font:16px/1.55 Geist,system-ui,sans-serif;color-scheme:dark;--g:#060913;--s:#0d1526;--b:#0a1020;--l:#1a2640;--l2:#2b3c60;--tx:#eef1f8;--mt:#9ba7c0;--dm:#66738f;--a:#e9bd5b;--at:var(--a);--on:color-mix(in srgb,var(--a) 14%,var(--s));--t2:color-mix(in srgb,var(--tx) 70%,var(--mt));--liv:#7CC2B0;--cm:100%;--mut:var(--mt);--rule:var(--l);--yw:84px}
html[data-theme="day"] #ftime{color-scheme:light;--g:#F6F7F4;--s:#FFFFFF;--b:#EEF1EE;--l:#D5DBD8;--l2:#9AA7A6;--tx:#14233B;--mt:#55677A;--dm:#7A8A94;--a:#B8862B;--at:color-mix(in srgb,var(--a) 55%,var(--tx));--liv:#2F6B4F;--cm:60%}
#ftime *{box-sizing:border-box}
#ftime header{position:sticky;top:0;z-index:3;background:var(--g);border-bottom:1px solid var(--rule);padding:12px max(16px,calc(50% - 560px))}
#ftime .top{display:flex;flex-wrap:wrap;gap:10px 12px;align-items:center}
#ftime h1{font:500 22px/1.2 Fraunces,Georgia,serif;margin:0 auto 0 0}
#ftime button{font:500 14px/1.3 Geist,system-ui,sans-serif;color:var(--tx);background:none;border:1px solid var(--l2);border-radius:6px;padding:6px 12px;cursor:pointer}
#ftime header button:hover,#ft-card button:hover{border-color:var(--tx)}
#ftime button[aria-pressed=true]{background:var(--s);border-color:var(--l2)}
#ftime button[aria-pressed=false]{color:var(--mut);border-color:var(--rule);opacity:.72}
#ftime button[aria-pressed=false] .sw{background:none;box-shadow:inset 0 0 0 1.5px var(--c)} /* off: a dimmed chip with a hollow dot, the label still readable */
#ftime :focus-visible{outline:2px solid var(--a);outline-offset:2px}
#ftime input{font:16px Geist,system-ui,sans-serif;padding:7px 12px;border:1px solid var(--l2);border-radius:6px;background:var(--s);color:inherit;width:min(240px,100%)}
#ftime input::placeholder{color:var(--mut)}
#ftime .more{display:flex;flex-wrap:wrap;gap:8px 22px;align-items:center;margin-top:10px}
#ftime .row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
#ftime .row>span{font-size:14px;color:var(--mut);margin-right:4px}
#ftime .sw{display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--c);margin-right:7px}
#ftime .mb{display:none}
#ftime main{max-width:760px;margin:0 auto;padding:8px 64px 30vh 16px}
#ftime .none{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:48px 0;color:var(--mut)}
#ftime .ring{flex:none;width:14px;height:14px;border:1.5px solid currentColor;border-radius:50%;opacity:.5}
#ftime .cent>h2{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 16px;margin:56px 0 8px;padding-bottom:10px;border-bottom:1px solid var(--l2);font:400 clamp(44px,9vw,68px)/1 Fraunces,Georgia,serif;font-variant-numeric:tabular-nums}
#ftime .cent>h2 small{font:15px Geist,system-ui,sans-serif;color:var(--mut)}
#ftime .cb{position:relative}
#ftime .cb::before{content:"";position:absolute;top:0;bottom:0;left:calc(var(--yw) + 11px);width:1px;background:var(--tx);opacity:.3}
#ftime .dec>h3{position:sticky;top:var(--hh,0px);z-index:1;width:var(--yw);margin:0;padding:22px 0 6px;text-align:right;background:var(--g);font:500 26px/1 Fraunces,Georgia,serif;font-variant-numeric:tabular-nums}
#ftime .dec>h3 small{display:block;font:12px/1.5 Geist,system-ui,sans-serif;color:var(--mut)}
#ftime ol{list-style:none;margin:0;padding:0}
#ftime .e{display:grid;grid-template-columns:var(--yw) 23px minmax(0,1fr);align-items:start;width:100%;text-align:left;border:0;border-radius:6px;padding:9px 0;font:inherit;color:inherit;background:none}
#ftime button.e:hover{background:var(--s)}
#ftime .e.on,#ftime button.e.on:hover{background:var(--on)}
#ftime .y{font:400 22px/1.2 Fraunces,Georgia,serif;font-variant-numeric:tabular-nums;text-align:right}
#ftime .y.rep{visibility:hidden}
#ftime .e>i{position:relative;justify-self:center;margin-top:8px;width:9px;height:9px;border-radius:50%;background:var(--c)}
#ftime .b{display:block;min-width:0;overflow-wrap:anywhere;padding:1px 8px 0 6px}
#ftime .b small{font-size:14px;color:color-mix(in srgb,var(--c) var(--cm),var(--tx));margin-right:8px}
#ftime .b b{font-weight:500}
#ftime .b em{display:block;font-style:normal;font-size:14px;color:var(--mut)}
#ftime .k-k .e{padding:5px 0}#ftime .k-k .b b{font-weight:400;color:var(--t2)}#ftime .k-k .y{color:var(--mut);font-size:18px;line-height:26px}#ftime .k-k .e>i{background:var(--g);border:1px solid var(--c)}
#ftime [data-s] b::after{content:" +";color:var(--mut)}#ftime [data-s][aria-expanded=true] b::after{content:" \\2212"}
#ftime .tx{margin:2px 0 14px calc(var(--yw) + 29px);max-width:60ch;color:var(--t2);overflow-wrap:anywhere}
#ft-rail{position:fixed;right:14px;top:var(--hh,0px);bottom:0;width:30px;display:flex;flex-direction:column;padding:12px 0}
#ft-rail>*{flex:1 1 0;min-height:0}
#ft-rail button{display:flex;justify-content:flex-end;border:0;border-radius:0;padding:1px 0}
#ft-rail i{background:var(--dm)}#ft-rail button:hover i{background:var(--tx)}
#ft-card{position:fixed;z-index:4;right:62px;top:calc(var(--hh,0px) + 16px);width:340px;max-height:calc(100vh - var(--hh,0px) - 32px);overflow:auto;background:var(--s);border:1px solid var(--rule);border-radius:8px;padding:22px}
#ft-card .x{float:right;margin:-6px -6px 6px 10px}
#ft-card .rel{display:block;font-size:14px;color:var(--mut)}
#ft-card h3{font:500 27px/1.15 Fraunces,Georgia,serif;margin:6px 0;text-wrap:balance}
#ft-card .yrs{color:var(--t2);font-variant-numeric:tabular-nums;margin-bottom:12px}
#ft-card p{margin:0 0 12px;overflow-wrap:anywhere}
#ft-card .go{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}
@media(min-width:761px){#ftime.has-card main{margin:0 max(416px,calc(50% - 380px)) 0 auto}}
@media(max-width:760px){#ftime{--yw:60px}#ft-rail{display:none}#ftime main{padding-right:16px}#ftime h1{font-size:20px}#ftime .mb{display:inline-block}#ftime .more{display:none}#ftime header.open .more{display:flex}#ftime input{width:100%}#ftime .dec>h3{font-size:20px}#ftime .y{font-size:19px;line-height:26px}
#ft-card{left:0;right:0;top:auto;bottom:0;width:auto;max-height:60vh;border-radius:12px 12px 0 0;border-width:1px 0 0;padding:18px 16px max(18px,env(safe-area-inset-bottom))}#ftime.has-card main{padding-bottom:64vh}}
@media(pointer:coarse){#ftime header button,#ft-card button,#ftime button.e,#ftime .none button{min-height:44px}}`;
  document.head.appendChild(st);

  /* ---------- the entries ---------- */
  const yr=v=>{if(typeof v==='number')return isFinite(v)?Math.floor(v):null;const m=String(v==null?'':v).match(/\d{3,4}/);return m?+m[0]:null};
  const qt=a=>{a=Math.floor(+a||0);if(a<4)return 0;while(a>7)a=Math.floor(a/2);return a};
  const all=[];
  const add=(y,k,g,title,o)=>{y=yr(y);if(y==null||!title)return;all.push(Object.assign({y,k,g,title:String(title),q:0},o))};
  P.forEach(p=>{if(!p||p.ph)return;const liv=FPStyle.alive(p),o={a:p.ahn,q:qt(p.ahn),liv};add(p.b,'b','life',p.name||p.full,o);if(!liv)add(p.d,'d','life',p.name||p.full,o)}); /* the living have no death on the line */
  (D.journeys||[]).forEach(j=>{const ft=[j.from,j.to].filter(Boolean).join(T(' to ',' à '));add(j.year,'v','voy',j.label||ft,{q:qt(j.ahn),sub:j.label?ft:''})});
  (D.stories||[]).forEach(s=>add(s.year,'s','story',s.title,{q:qt([].concat(s.ahn||[])[0]),sub:s.place||'',text:s.text||''}));
  (D.kin||[]).forEach((k,i)=>add(k.b,'k','kin',k.name,{ki:i,q:qt(k.near),liv:FPStyle.alive(k)}));
  (D.events||[]).forEach(e=>e&&+e.year>=1500&&add(e.year,'w','world',e.title||e.name,{sub:e.place||'',text:e.text||''})); /* the line starts with the first recorded ancestors */
  const ORD='bdvswk';all.sort((x,y)=>x.y-y.y||ORD.indexOf(x.k)-ORD.indexOf(y.k));
  all.forEach((e,i)=>{e.i=i;e.s=(e.y+' '+e.title+' '+(e.sub||'')+' '+(e.text||'')).toLowerCase()});

  /* ---------- the page ---------- */
  const tog=(id,label,c)=>`<button data-f="${id}" aria-pressed="${!!ON0[id]}">${c?`<i class="sw" style="--c:${c}"></i>`:''}${esc(label)}</button>`;
  const root=el('div',{id:'ftime'});
  root.innerHTML=`<header><div class="top"><h1>Family<i class="fp-colon"></i> Explained</h1><span id="tl-m"></span><button class="mb" data-x="more" aria-expanded="false">${T('Filters','Filtres')}</button></div>
    <div class="more"><input id="ft-q" type="search" placeholder="${T('Search the line','Chercher dans la frise')}" aria-label="${T('Search the timeline','Chercher dans la frise')}">
      <div class="row" role="group" aria-label="${T('Kinds of entry','Types d\u2019entrée')}">${KIND.map(k=>tog(k[0],k[1])).join('')}</div>
      <div class="row" role="group" aria-label="${T('Families','Familles')}">${FAM.map(f=>tog(f[0],f[1],C[f[0]])).join('')}</div>
      <nav class="row" id="ft-jump" aria-label="${T('Jump to a century','Aller à un siècle')}"></nav></div></header>
    <main id="ft-line"></main><div id="ft-rail" aria-hidden="true"></div>
    <aside id="ft-card" role="region" aria-label="${T('Details','Détails')}" tabindex="-1" hidden><button class="x" data-x="close">${T('Close','Fermer')}</button><div></div></aside>`;
  document.body.appendChild(root);
  const $t=s=>root.querySelector(s),head=$t('header'),line=$t('#ft-line'),rail=$t('#ft-rail'),cardEl=$t('#ft-card');
  $t('#tl-m').replaceWith(FPStyle.button('tl-menu'));
  const fit=()=>root.style.setProperty('--hh',head.offsetHeight+'px');fit();addEventListener('resize',fit);
  if(window.ResizeObserver)new ResizeObserver(fit).observe(head);
  const calm=matchMedia('(prefers-reduced-motion:reduce)');
  const on=Object.assign({},ON0);
  let q='',shown=[],cents=new Map(),last=null;
  const vis=e=>on[e.g]&&(!e.q||on[e.q])&&(!q||e.s.includes(q));

  function item(e,prev){
    const sub=e.a?POV.rel(e.a):e.k==='k'?POV.kinLine(D.kin[e.ki]):e.sub||'';
    const act=e.a?`data-a="${e.a}"`:e.k==='k'?`data-k="${e.ki}"`:e.text?`data-s="${e.i}" aria-expanded="false"`:'',tag=act?'button':'div';
    return`<li class="k-${e.k}" style="--c:${C[e.q]}"><${tag} class="e" data-i="${e.i}" ${act}><span class="y${prev&&prev.y===e.y?' rep':''}">${e.y}</span><i></i><span class="b"><small>${WORD[e.k]}</small><b${e.liv&&(e.k==='b'||e.k==='k')?' class="fp-liv"':''}>${esc(e.title)}</b>${sub?`<em>${esc(sub)}</em>`:''}</span></${tag}>${e.text?`<p class="tx" hidden>${esc(e.text)}</p>`:''}</li>`}
  /* fill one century; if it sits above the screen, keep what the reader sees in place */
  function fill(sec){if(sec.dataset.done)return;sec.dataset.done=1;
    const body=sec.lastElementChild,h0=sec.offsetHeight,list=cents.get(+sec.dataset.cent)||[];let h='',dec=null;
    list.forEach((e,n)=>{const d=Math.floor(e.y/10)*10;if(d!==dec){h+=(dec===null?'':'</ol></section>')+`<section class="dec" data-dec="${d}"><h3>${T(d+'s','<small>années</small> '+d)}</h3><ol>`;dec=d}h+=item(e,list[n-1])});
    body.style.minHeight='';body.innerHTML=h+'</ol></section>';
    if(sec.getBoundingClientRect().top<root.getBoundingClientRect().top)root.scrollTop+=sec.offsetHeight-h0}
  const io=window.IntersectionObserver?new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){io.unobserve(x.target);fill(x.target)}}),{root,rootMargin:'700px 0px'}):null;

  function render(){
    shown=all.filter(vis);cents=new Map();const decs=new Map();
    shown.forEach(e=>{const c=Math.floor(e.y/100)*100,d=Math.floor(e.y/10)*10;(cents.get(c)||cents.set(c,[]).get(c)).push(e);decs.set(d,(decs.get(d)||0)+1)});
    if(io)io.disconnect();
    line.innerHTML=shown.length?[...cents].map(([c,l])=>`<section class="cent" data-cent="${c}"><h2><span>${cl(c)}</span><small>${l.length} ${l.length===1?T('entry','entrée'):T('entries','entrées')}</small></h2><div class="cb" style="min-height:${l.length*60}px"></div></section>`).join(''):`<p class="none"><i class="ring"></i><span>${T('Nothing here with these filters.','Rien ici avec ces filtres.')}</span><button data-x="clear">${T('Clear filters','Effacer les filtres')}</button></p>`;
    line.querySelectorAll('.cent').forEach(s=>io?io.observe(s):fill(s));
    $t('#ft-jump').innerHTML=cents.size?`<span>${T('Jump to','Aller à')}</span>`+[...cents.keys()].map(c=>`<button data-c="${c}">${cl(c)}</button>`).join(''):'';
    const mx=Math.max(1,...decs.values());let r='';
    if(shown.length)for(let d=Math.floor(shown[0].y/10)*10;d<=shown[shown.length-1].y;d+=10){const n=decs.get(d);
      r+=n?`<button tabindex="-1" data-d="${d}" title="${dl(d)}${T(': ',' : ')}${n}"><i style="width:${Math.max(12,Math.round(n/mx*100))}%"></i></button>`:'<span></span>'}
    rail.innerHTML=r;root.scrollTop=0}

  function to(node,smooth){root.scrollTo({top:node.getBoundingClientRect().top-root.getBoundingClientRect().top+root.scrollTop-head.offsetHeight-6,behavior:smooth&&!calm.matches?'smooth':'auto'})}
  /* jump to a century, or to something inside it; glide only when nothing above is still waiting to be filled */
  function go(c,sel){const s=line.querySelector(`[data-cent="${c}"]`);if(!s)return;
    const secs=[...line.children],pend=secs.slice(0,secs.indexOf(s)+1).some(x=>!x.dataset.done);fill(s);
    to(sel&&s.querySelector(sel)||s,!pend)}
  function mark(i){line.querySelectorAll('.e.on').forEach(x=>x.classList.remove('on'));const n=line.querySelector(`[data-i="${i}"]`);if(n)n.classList.add('on')}
  function birth(a){const e=shown.find(x=>x.a===a&&x.k==='b')||shown.find(x=>x.a===a);if(!e)return;go(Math.floor(e.y/100)*100,`[data-i="${e.i}"]`);mark(e.i)}
  function card(html,from){if(!html)return;if(from&&!from.closest('#ft-card'))last=from;
    cardEl.lastElementChild.innerHTML=html;cardEl.hidden=false;cardEl.scrollTop=0;root.classList.add('has-card');cardEl.focus({preventScroll:true})}
  function shut(){if(cardEl.hidden)return;cardEl.hidden=true;root.classList.remove('has-card');if(last&&last.isConnected)last.focus({preventScroll:true})}
  function more(open){head.classList.toggle('open',open);$t('.mb').setAttribute('aria-expanded',open);fit()}

  root.addEventListener('click',ev=>{const t=ev.target.closest('[data-a],[data-k],[data-s],[data-c],[data-d],[data-f],[data-x]');if(!t)return;
    const d=t.dataset,inCard=!!t.closest('#ft-card');
    if(d.x==='close')shut();
    else if(d.x==='more')more(!head.classList.contains('open'));
    else if(d.x==='clear'){Object.assign(on,ON0);q='';$t('#ft-q').value='';root.querySelectorAll('[data-f]').forEach(b=>b.setAttribute('aria-pressed',!!on[b.dataset.f]));render();$t('#ft-q').focus({preventScroll:true})}
    else if(d.f){on[d.f]=on[d.f]?0:1;t.setAttribute('aria-pressed',!!on[d.f]);render()}
    else if(d.c){more(false);go(+d.c)}
    else if(d.d)go(Math.floor(d.d/100)*100,`[data-dec="${d.d}"]`);
    else if(d.s){const p=t.nextElementSibling,open=t.getAttribute('aria-expanded')!=='true';t.setAttribute('aria-expanded',open);if(p)p.hidden=!open}
    else if(d.a){card(FPStyle.personCard(+d.a),t);if(inCard)birth(+d.a);else mark(+d.i)}
    else if(d.k){card(FPStyle.kinCard(+d.k),t);mark(+d.i)}});
  root.addEventListener('keydown',e=>{if(e.key==='Escape')shut()});
  $t('#ft-q').oninput=e=>{q=e.target.value.trim().toLowerCase();render()};
  render();
};
