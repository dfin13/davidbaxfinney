/* The "Classic" style: a plain reading view on airmail paper and ink.
   Needs FPStyle (styles.js), D, P, POV, gen, esc, el. */
;(()=>{
  if(FPStyle.current!=='classic')return;
  FPStyle.takeOver();
  const {yrs,people}=FPStyle;
  const st=el('style',{});st.textContent=`#classic{--liv:#2F6B4F;--colon:#B8862B;position:fixed;inset:0;z-index:80;overflow:auto;background:#E9EEF0;color:#14233B;font:16px/1.55 Geist,system-ui,sans-serif;color-scheme:light}
#classic *{box-sizing:border-box}
#classic header{position:sticky;top:0;z-index:2;display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;padding:12px max(16px,calc(50% - 520px));background:#E9EEF0;border-bottom:1px solid #B9C6CC}
#classic h1{font:500 22px Fraunces,Georgia,serif;margin:0 auto 0 0}
#classic nav{display:flex;gap:4px;flex-wrap:wrap}
#classic button{font:500 14px Geist,system-ui,sans-serif;color:#14233B;background:none;border:1px solid #7A8A94;border-radius:6px;padding:7px 14px;cursor:pointer}
#classic button[aria-selected=true],#classic button:hover{background:#14233B;color:#E9EEF0;border-color:#14233B}
#classic :focus-visible{outline:2px solid #2F6B4F;outline-offset:2px}
#classic input{font:16px Geist,system-ui,sans-serif;padding:8px 14px;border:1px solid #7A8A94;border-radius:6px;background:#FBFCFC;color:inherit;width:min(240px,100%)}
#classic main{max-width:1040px;margin:0 auto;padding:22px 16px 80px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:28px;align-items:start}
#classic h2{font:500 15px Geist,system-ui,sans-serif;color:#4A5B6C;margin:26px 0 8px;padding-bottom:6px;border-bottom:1px solid #B9C6CC}
#classic h2:first-child{margin-top:0}
#classic ul{list-style:none;margin:0;padding:0}
#classic li button{display:block;width:100%;text-align:left;font:inherit;border:0;border-radius:6px;padding:8px 10px}
#classic li button:hover,#classic li button.on{background:#D9E2E6;color:#14233B}
#classic li small,#classic .rel{font:13px Geist,system-ui,sans-serif;color:#4A5B6C;display:block}
#c-card{position:sticky;top:calc(var(--hh,64px) + 14px);background:#FBFCFC;border-radius:8px;padding:28px;max-height:calc(100vh - var(--hh,64px) - 28px);overflow:auto;scroll-margin-top:12px}
#c-card h3{font:500 30px/1.15 Fraunces,Georgia,serif;margin:4px 0 4px;text-wrap:balance}
#c-card .yrs{color:#2F6B4F;margin-bottom:12px}
#c-card p{margin:0 0 14px}
#c-card .go{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}
#classic .story{padding:14px 0;border-bottom:1px solid #CBD6DB}
#classic .story b{font:500 20px Fraunces,Georgia,serif;display:block}
@media(max-width:760px){#classic header{position:static}#classic main{grid-template-columns:1fr}#c-card{position:static;max-height:none;order:-1;padding:20px}#c-card h3{font-size:25px}#classic input{width:100%}}
@media(pointer:coarse){#classic button{min-height:44px}}`;
  document.head.appendChild(st);
  const root=el('div',{id:'classic'});
  root.innerHTML=`<header><h1>Family<i class="fp-colon"></i> Explained</h1><span id="c-menu"></span>
    <input id="c-q" type="search" placeholder="Find anyone" aria-label="Find anyone">
    <nav role="tablist" aria-label="Sections"><button role="tab" data-t="line" aria-selected="true">Ancestors</button><button role="tab" data-t="kin" aria-selected="false">Relatives</button><button role="tab" data-t="stories" aria-selected="false">Stories</button></nav></header>
    <main><section id="c-list"></section><aside id="c-card" aria-live="polite"></aside></main>`;
  document.body.appendChild(root);
  const $c=id=>root.querySelector(id);let tab='line',q='';
  $c('#c-menu').replaceWith(FPStyle.button('c-menu'));
  const head=root.querySelector('header'),fit=()=>root.style.setProperty('--hh',head.offsetHeight+'px');fit();addEventListener('resize',fit);
  const hit=s=>!q||s.toLowerCase().includes(q);
  const GEN=['','Parents','Grandparents','Great-grandparents'];
  const row=(attr,name,sub,liv)=>`<li><button ${attr}><span${liv?' class="fp-liv"':''}>${esc(name)}</span><small>${esc(sub)}</small></button></li>`;
  function ancestors(){const by={};people.forEach(p=>{if(hit(p.name+' '+(p.full||'')))(by[gen(p.ahn)]=by[gen(p.ahn)]||[]).push(p)});
    return Object.keys(by).map(g=>{const t=+g===0?'David':GEN[g]||(g-2)+' times great-grandparents';
      return`<h2>${POV.isDavid||+g===0?t:"David's "+t.toLowerCase()}</h2><ul>`+by[g].map(p=>row(`data-a="${p.ahn}"`,p.name,POV.rel(p.ahn)+(yrs(p)?', '+yrs(p):''),FPStyle.alive(p))).join('')+'</ul>'}).join('')}
  function relatives(){const by=new Map();D.kin.forEach((k,i)=>{if(hit(k.name))(by.get(k.near)||by.set(k.near,[]).get(k.near)).push([k,i])});
    return[...by.keys()].sort((a,b)=>a-b).map(a=>`<h2>Around ${esc((P.get(a)||{}).name||'')}</h2><ul>`+by.get(a).map(([k,i])=>row(`data-k="${i}"`,k.name,POV.kinLine(k),FPStyle.alive(k))).join('')+'</ul>').join('')}
  const stories=()=>D.stories.filter(s=>hit(s.title+' '+s.text+' '+(s.place||''))).sort((a,b)=>(a.year||0)-(b.year||0)).map(s=>`<div class="story"><b>${esc(s.title)}</b><span class="rel">${s.year||''}${s.place?', '+esc(s.place):''}</span>${esc(s.text)}</div>`).join('');
  /* a search looks everywhere at once; without one, the chosen section shows */
  function list(){const h=q?ancestors()+relatives()+stories():tab==='line'?ancestors():tab==='kin'?relatives():stories();
    $c('#c-list').innerHTML=h||`<p><i class="fp-ring"></i>${T('No one by that name.','Personne à ce nom.')}</p>`}
  function open(html,from){$c('#c-card').innerHTML=html;$c('#c-card').scrollTop=0;
    root.querySelectorAll('#c-list .on').forEach(b=>b.classList.remove('on'));if(from&&from.closest('#c-list'))from.classList.add('on');
    if(from&&matchMedia('(max-width:760px)').matches)$c('#c-card').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'})}
  function person(a,from){const kin=D.kin.filter(k=>k.near===a);
    open(FPStyle.personCard(a)+(kin.length?`<h2>Brothers, sisters and cousins</h2><ul>${kin.map(k=>row(`data-k="${D.kin.indexOf(k)}"`,k.name,POV.kinLine(k))).join('')}</ul>`:''),from)}
  root.addEventListener('click',e=>{const t=e.target.closest('[data-a],[data-k],[data-t]');if(!t)return;
    if(t.dataset.t){tab=t.dataset.t;q='';$c('#c-q').value='';root.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-selected',b===t));list()}
    else if(t.dataset.a)person(+t.dataset.a,t);else open(FPStyle.kinCard(+t.dataset.k),t)});
  $c('#c-q').oninput=e=>{q=e.target.value.trim().toLowerCase();list()};
  list();
  const L=POV.link;                                  /* a linked person first, otherwise whoever is viewing */
  if(L[0]==='p'&&P.has(+L[1]))person(+L[1]);
  else if(L[0]==='k'&&D.kin.some(k=>k.name===decodeURIComponent(L[1])))open(FPStyle.kinCard(D.kin.findIndex(k=>k.name===decodeURIComponent(L[1]))));
  else if(POV.self()>=0)open(FPStyle.kinCard(POV.self()));
  else person(P.has(POV.home())?POV.home():1);
})();
