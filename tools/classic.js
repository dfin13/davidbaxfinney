/* A second style for the same archive: "Classic", a calm light reading view.
   Styles are chosen per browser (localStorage 'fp.style'); add a new one by
   giving it a name in STYLES and a draw function. Needs D, P, POV, gen, esc, el. */
;(()=>{
  const KEY='fp.style',STYLES={stars:'Constellation',classic:'Classic'};
  let style='stars';try{style=localStorage.getItem(KEY)||'stars'}catch(e){}
  if(!STYLES[style])style='stars';
  const setStyle=s=>{try{localStorage.setItem(KEY,s)}catch(e){}location.reload()};
  const next=()=>{const k=Object.keys(STYLES);return k[(k.indexOf(style)+1)%k.length]};
  const bar=document.querySelector('header.bar'),ask=document.getElementById('askbar');
  if(bar){const b=el('button',{class:'pov-me',title:'Change how the archive looks'},'Style: '+STYLES[style]);b.onclick=()=>setStyle(next());bar.insertBefore(b,ask)}
  if(style!=='classic')return;

  const yrs=x=>x.b||x.d?`${x.b||'?'} to ${x.d||(x.b&&x.b>1925?'':'?')}`.replace(/ to $/,''):'';
  const people=[...P.values()].filter(p=>!p.ph).sort((a,b)=>a.ahn-b.ahn);
  const prof=a=>((D.profiles||[]).find(x=>x.ahn===a)||{}).text;
  const st=el('style',{});st.textContent=`#classic{position:fixed;inset:0;z-index:80;overflow:auto;background:#f6f1e7;color:#2a241c;font:17px/1.6 Georgia,'Iowan Old Style',serif;color-scheme:light}
#classic *{box-sizing:border-box}
#classic header{position:sticky;top:0;z-index:2;display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;padding:14px max(16px,calc(50% - 520px));background:#f6f1e7ee;backdrop-filter:blur(6px);border-bottom:1px solid #d9cfbc}
#classic h1{font:500 22px Fraunces,Georgia,serif;margin:0 auto 0 0}
#classic nav{display:flex;gap:4px;flex-wrap:wrap}
#classic button{font:500 14px Geist,system-ui,sans-serif;color:#5b4a2f;background:none;border:1px solid #cdbf9f;border-radius:999px;padding:7px 14px;cursor:pointer}
#classic button[aria-selected=true],#classic button:hover{background:#2a241c;color:#f6f1e7;border-color:#2a241c}
#classic button:focus-visible,#classic input:focus-visible,#classic a:focus-visible{outline:2px solid #8a5a1c;outline-offset:2px}
#classic input{font:15px Geist,system-ui,sans-serif;padding:8px 14px;border:1px solid #cdbf9f;border-radius:999px;background:#fffdf8;color:inherit;width:min(240px,100%)}
#classic main{max-width:1040px;margin:0 auto;padding:22px 16px 80px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:28px;align-items:start}
#classic h2{font:500 13px Geist,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#8a7650;margin:26px 0 8px;padding-bottom:6px;border-bottom:1px solid #d9cfbc}
#classic h2:first-child{margin-top:0}
#classic ul{list-style:none;margin:0;padding:0}
#classic li a{display:block;padding:8px 10px;border-radius:8px;color:inherit;text-decoration:none;cursor:pointer}
#classic li a:hover,#classic li a.on{background:#ebe2cf}
#classic li small,#classic .rel{font:13px Geist,system-ui,sans-serif;color:#8a7650;display:block}
#c-card{position:sticky;top:86px;background:#fffdf8;border:1px solid #d9cfbc;border-radius:14px;padding:26px;max-height:calc(100vh - 110px);overflow:auto}
#c-card h3{font:500 30px/1.15 Fraunces,Georgia,serif;margin:4px 0 4px;text-wrap:balance}
#c-card .yrs{color:#8a5a1c;margin-bottom:12px}
#c-card p{margin:0 0 14px}
#c-card .go{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}
#classic .story{padding:14px 0;border-bottom:1px solid #e4dac6}
#classic .story b{font:500 20px Fraunces,Georgia,serif;display:block}
@media(max-width:760px){#classic main{grid-template-columns:1fr}#c-card{position:static;max-height:none;order:-1}}`;
  document.head.appendChild(st);
  const root=el('div',{id:'classic'});
  root.innerHTML=`<header><h1>Bax de Savignac &amp; Finney</h1><input id="c-q" type="search" placeholder="Find anyone" aria-label="Find anyone">
    <nav><button data-t="line" aria-selected="true">Ancestors</button><button data-t="kin">Relatives</button><button data-t="stories">Stories</button></nav>
    <button id="c-me"></button><button id="c-style">Style: Classic</button></header>
    <main><section id="c-list"></section><aside id="c-card" aria-live="polite"></aside></main>`;
  document.body.appendChild(root);
  const $c=id=>root.querySelector(id);let tab='line',q='';
  $c('#c-me').textContent='Viewing as '+POV.meName();$c('#c-me').onclick=POV.picker;$c('#c-style').onclick=()=>setStyle(next());
  const hit=s=>!q||s.toLowerCase().includes(q);
  const GEN=['','Parents','Grandparents','Great-grandparents'];
  function list(){
    const box=$c('#c-list');let h='';
    if(tab==='line'){const by={};people.forEach(p=>{if(hit(p.name+' '+(p.full||'')))(by[gen(p.ahn)]=by[gen(p.ahn)]||[]).push(p)});
      Object.keys(by).forEach(g=>{const t=+g===0?'David':GEN[g]||(g-2)+' times great-grandparents';h+=`<h2>${POV.isDavid||+g===0?t:"David's "+t.toLowerCase()}</h2><ul>`+by[g].map(p=>`<li><a data-a="${p.ahn}" tabindex="0"><span>${esc(p.name)}</span><small>${esc(POV.rel(p.ahn))}${yrs(p)?' · '+yrs(p):''}</small></a></li>`).join('')+'</ul>'})}
    else if(tab==='kin'){const by=new Map();D.kin.forEach((k,i)=>{if(hit(k.name))(by.get(k.near)||by.set(k.near,[]).get(k.near)).push([k,i])});
      [...by.keys()].sort((a,b)=>a-b).forEach(a=>{h+=`<h2>Around ${esc((P.get(a)||{}).name||'')}</h2><ul>`+by.get(a).map(([k,i])=>`<li><a data-k="${i}" tabindex="0"><span>${esc(k.name)}</span><small>${esc(POV.kinLine(k))}</small></a></li>`).join('')+'</ul>'})}
    else h=D.stories.filter(s=>hit(s.title+' '+s.text+' '+(s.place||''))).sort((a,b)=>(a.year||0)-(b.year||0)).map(s=>`<div class="story"><b>${esc(s.title)}</b><span class="rel">${s.year||''}${s.place?' · '+esc(s.place):''}</span>${esc(s.text)}</div>`).join('');
    box.innerHTML=h||'<p>No one by that name.</p>';
  }
  const link=(a,label)=>P.has(a)&&!P.get(a).ph?`<button data-a="${a}">${label}: ${esc(P.get(a).name)}</button>`:'';
  function person(a){const p=P.get(a);if(!p)return;const kin=D.kin.filter(k=>k.near===a);
    $c('#c-card').innerHTML=`<span class="rel">${esc(POV.rel(a))}</span><h3>${esc(p.full||p.name)}</h3><div class="yrs">${yrs(p)}${p.bp?' · born at '+esc(p.bp):''}</div>
      ${p.occ?`<p><i>${esc(p.occ)}</i></p>`:''}<p>${esc(prof(a)||p.note||'')}</p>
      <div class="go">${link(a*2,'Father')}${link(a*2+1,'Mother')}${a>1?link(Math.floor(a/2),'Child'):''}</div>
      ${kin.length?`<h2>Brothers, sisters and cousins</h2><ul>${kin.map(k=>`<li><a data-k="${D.kin.indexOf(k)}" tabindex="0">${esc(k.name)}<small>${esc(POV.kinLine(k))}</small></a></li>`).join('')}</ul>`:''}`;
    $c('#c-card').scrollTop=0}
  function relative(i){const k=D.kin[i];if(!k)return;
    $c('#c-card').innerHTML=`<span class="rel">${esc(POV.kinLine(k))}</span><h3>${esc(k.name)}</h3><div class="yrs">${k.b||''}${k.d?' to '+k.d:''}</div>
      ${k.sp?`<p>Married ${esc(k.sp)}.</p>`:''}<p>${esc(k.note||'')}</p><div class="go">${link(k.near,'Nearest in the main line')}</div>`;
    $c('#c-card').scrollTop=0}
  root.addEventListener('click',e=>{const t=e.target.closest('[data-a],[data-k],[data-t]');if(!t)return;
    if(t.dataset.t){tab=t.dataset.t;root.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-selected',b===t));list()}
    else if(t.dataset.a)person(+t.dataset.a);else relative(+t.dataset.k)});
  root.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('a[tabindex]'))e.target.click()});
  $c('#c-q').oninput=e=>{q=e.target.value.trim().toLowerCase();list()};
  list();person(P.has(1)?1:people[0].ahn);
})();
