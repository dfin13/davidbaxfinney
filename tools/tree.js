/* The "Family tree" style: a top-down tree on paper, like a plate from a botanical book.
   One couple at the top, every known descendant beneath them. The root couple is the
   parents of main-line person m, kept in the address as #tree=m.
   Needs FPStyle (styles.js), D, P, POV, esc, el. */
;(()=>{
  if(FPStyle.current!=='tree')return;
  FPStyle.takeOver();
  const {yrs,people}=FPStyle,SEP='\u0001',HALF=90; /* HALF: left edge of a child column to the middle of its card */
  const st=el('style',{});st.textContent=`#ftree{position:fixed;inset:0;z-index:80;overflow:auto;display:flex;flex-direction:column;background:#F7F5EF;color:#1F3A2D;font:14px/1.4 Geist,system-ui,sans-serif;color-scheme:light}
#ftree *{box-sizing:border-box}
#ftree header{flex:none;display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;padding:12px 16px;border-bottom:3px double #5E7F63}
#ftree h1{font:500 22px Fraunces,Georgia,serif;margin:0 auto 0 0}
#ftree button{font:500 14px Geist,system-ui,sans-serif;color:#1F3A2D;background:#FCFBF7;border:1px solid #5E7F63;border-radius:3px;padding:7px 12px;cursor:pointer;transition:background-color .15s}
#ftree button:hover,#ftree .on{background:#E3EADD}
#ftree :focus-visible{outline:2px solid #B0562B;outline-offset:2px}
#ftree .find{position:relative;flex:0 1 260px}
#ftree input{width:100%;font:16px Geist,system-ui,sans-serif;padding:8px 12px;border:1px solid #5E7F63;border-radius:3px;background:#FCFBF7;color:inherit}
#ftree .find ul{position:absolute;z-index:5;top:100%;left:0;right:0;margin:4px 0 0;padding:4px;list-style:none;background:#FCFBF7;border:1px solid #5E7F63;border-radius:3px;max-height:50vh;overflow:auto}
#ftree .find li button{display:block;width:100%;text-align:left;border:0}
#ftree .find .no{padding:8px 12px}
#ftree .body{flex:1;min-height:0;display:flex}
#ftree .scroll{flex:1;min-width:0;overflow:auto}
#ftree .t{width:max-content;min-width:100%;display:flex;flex-direction:column;align-items:center;padding:22px 16px 90px}
#ftree .cap{font:italic 17px Fraunces,Georgia,serif;margin:0 0 16px;text-align:center}
#ftree .p{display:block;width:168px;min-height:52px;text-align:left;padding:8px 10px;border:1px solid #1F3A2D;border-radius:3px;background:#FCFBF7;scroll-margin:16px}
#ftree .p.on{background:#E3EADD}
#ftree .p b{display:block;font:500 15px/1.2 Fraunces,Georgia,serif}
#ftree .p span,#ftree .p small,#ftree small{display:block;font-size:12px;font-weight:400;color:#3F5747}
#ftree .p.ml{border-color:#B0562B;border-left-width:4px}
#ftree .p.un{border-style:dashed;color:#3F5747;font-size:13px}
#ftree .nd{display:flex;align-items:stretch}
#ftree .sp{display:flex;align-items:center;max-width:124px;margin-left:-1px;padding:6px 8px;border:1px dashed #5E7F63;border-radius:0 3px 3px 0;background:none;font:italic 13px/1.25 Fraunces,Georgia,serif;color:#1F3A2D;text-align:left}
#ftree .couple{display:flex;gap:28px;align-items:flex-end;position:relative;padding-bottom:12px}
#ftree .couple::after{content:'';position:absolute;left:84px;right:84px;bottom:0;height:12px;border:1px solid #5E7F63;border-top:0}
#ftree .couple>div{width:168px;display:flex;flex-direction:column;gap:8px}
#ftree .row,#ftree .sub{list-style:none;margin:0;padding:0}
#ftree .row{display:flex;position:relative;padding-top:22px}
#ftree .row::before{content:'';position:absolute;left:50%;top:0;height:22px;border-left:1px solid #5E7F63}
#ftree .row::after{content:'';position:absolute;top:22px;left:var(--bl,50%);width:var(--bw,0);border-top:1px solid #5E7F63}
#ftree .row>li{position:relative;flex:none;padding:22px 6px 0}
#ftree .row>li::before{content:'';position:absolute;left:${HALF}px;top:0;height:22px;border-left:1px solid #5E7F63}
#ftree .row>li.main::before{border-left:2px solid #B0562B}
#ftree .sub{margin-left:20px}
#ftree .sub>li{position:relative;padding:8px 0 0 16px}
#ftree .sub>li::before{content:'';position:absolute;left:0;top:0;bottom:0;border-left:1px solid #5E7F63}
#ftree .sub>li:last-child::before{bottom:auto;height:26px}
#ftree .sub>li::after{content:'';position:absolute;left:0;top:26px;width:16px;border-top:1px solid #5E7F63}
#ftree .tg{font-size:13px;font-weight:400;border-color:#C9D2C4}
#ftree .dn{color:#B0562B;border-color:#B0562B}
#ftree .loose{max-width:560px;margin:28px 0 0;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#ft-card{flex:none;width:340px;overflow:auto;padding:20px;border-left:1px solid #5E7F63;background:#FCFBF7;font-size:15px;line-height:1.55}
#ft-card[hidden],#ftree .find ul[hidden]{display:none}
#ft-card .x{float:right;margin:0 0 8px 10px}
#ft-card .rel{display:block;font-size:13px;color:#3F5747}
#ft-card h3{font:500 26px/1.15 Fraunces,Georgia,serif;margin:4px 0;text-wrap:balance}
#ft-card .yrs{color:#3F5747;margin-bottom:12px}
#ft-card p{margin:0 0 12px}
#ft-card .go{display:flex;flex-wrap:wrap;gap:8px}
@media(max-width:760px){#ftree h1{font-size:20px}#ftree .find{order:3;flex-basis:100%}#ftree .t{padding-bottom:64vh}
#ft-card{position:fixed;z-index:3;left:0;right:0;bottom:0;width:auto;max-height:60vh;border-left:0;border-top:3px double #5E7F63}}
@media(pointer:coarse){#ftree button{min-height:44px}}
@media(prefers-reduced-motion:reduce){#ftree *{transition:none!important;scroll-behavior:auto!important}}`;
  document.head.appendChild(st);
  const root=el('div',{id:'ftree'});
  root.innerHTML=`<header><h1>Family<i class="fp-colon" style="--colon:#B0562B"></i> Explained</h1>
    <div class="find"><input id="ft-q" type="search" placeholder="Find anyone" aria-label="Find anyone by name" autocomplete="off"><ul id="ft-res" hidden></ul></div><span id="ft-m"></span></header>
    <div class="body"><div class="scroll"><div class="t" id="ft-t"></div></div><aside id="ft-card" aria-live="polite" aria-label="Details" hidden></aside></div>`;
  document.body.appendChild(root);
  const $t=s=>root.querySelector(s),tree=$t('#ft-t'),card=$t('#ft-card'),q=$t('#ft-q'),res=$t('#ft-res');
  $t('#ft-m').replaceWith(FPStyle.button('ft-menu'));
  const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,phone=()=>matchMedia('(max-width:760px)').matches;
  const real=a=>{const p=P.get(a);return p&&!p.ph?p:null};
  /* m can be a root when m is known and at least one of the parents is */
  const okRoot=m=>m>=1&&!!real(m)&&!!(real(2*m)||real(2*m+1));
  const yr=x=>+(String((x&&x.b)||'').match(/\d{4}/)||[9999])[0],byYr=(a,b)=>yr(a.k)-yr(b.k);
  let m=1,T={top:[],loose:[],nodes:[]},sel='',exp={};

  /* the relatives under this couple, linked parent to child through ln */
  function build(m){const nodes=[],by=new Map(),top=[],loose=[];
    D.kin.forEach((k,i)=>{if(!k.pos||k.pos[0]!==m)return;const n={k,i,g:k.pos[1],kids:[],up:null};nodes.push(n);
      if(n.g===1)top.push(n);
      if(k.ln&&k.ln.length)by.set(k.ln.join(SEP),n);else if(n.g===1)by.set(k.name,n)});
    nodes.forEach(n=>{if(n.g===1)return;const ln=n.k.ln||[];let p;
      for(let j=ln.length-1;j>0&&!p;j--)p=by.get(ln.slice(0,j).join(SEP));
      if(!p&&ln.length>1)p=top.find(t=>t.k.name===ln[0]||t.k.name.split(' ')[0]===ln[0]);
      if(p&&p!==n){n.up=p;p.kids.push(n)}else loose.push(n)});
    return{top,loose,nodes}}
  const count=n=>n.kids.reduce((s,c)=>s+1+count(c),0);
  const pcard=(attr,name,years,rel,cls)=>`<button class="p${cls?' '+cls:''}" ${attr}><b>${esc(name)}</b>${years?`<span>${esc(years)}</span>`:''}${rel?`<small>${esc(rel)}</small>`:''}</button>`;
  const anc=(a,cls)=>{const p=real(a);return p?pcard(`data-a="${a}"`,p.name,yrs(p),POV.rel(a),cls):'<span class="p un">Not yet known</span>'};
  /* a big branch opens as far as the grandchildren; the rest waits behind a count */
  function node(n,deep,big){const c=n.kids.length,open=n.i in exp?exp[n.i]:!(big&&deep>=2);
    return`<li><div class="nd">${pcard(`data-k="${n.i}"`,n.k.name,yrs(n.k),POV.kinLine(n.k))}${n.k.sp?`<span class="sp">and ${esc(n.k.sp)}</span>`:''}</div>${c?`<ul class="sub"><li><button class="tg" data-x="${n.i}" aria-expanded="${open}">${open?'Hide ':''}${c===1?'1 child':c+' children'}</button></li>${open?n.kids.sort(byYr).map(x=>node(x,deep+1,big)).join(''):''}</ul>`:''}</li>`}
  function mainLi(){const mate=m>1&&real(m^1);
    return`<li class="main"><div class="nd">${anc(m,'ml')}${mate?`<button class="sp" data-a="${m^1}">and ${esc(mate.name)}</button>`:''}</div>${m>1&&okRoot(m>>1)?`<ul class="sub"><li><button class="dn" data-m="${m>>1}">Follow this line down</button></li></ul>`:''}</li>`}
  function draw(){const pair=[real(2*m),real(2*m+1)].filter(Boolean).map(p=>esc(p.name)).join(' and ');
    const up=(a,label)=>okRoot(a)?`<button class="up" data-m="${a}">${label}</button>`:'';
    const kids=[{main:1,k:real(m)},...T.top].sort(byYr).map(n=>n.main?mainLi():node(n,1,count(n)>6)).join('');
    tree.innerHTML=`<p class="cap">The family of ${pair||'this couple'}</p>
      <div class="couple"><div>${up(2*m,'His parents')}${anc(2*m)}</div><div>${up(2*m+1,'Her parents')}${anc(2*m+1)}</div></div>
      <ul class="row">${kids}</ul>
      ${T.loose.length?`<p class="loose">Also in this family: ${T.loose.map(n=>`<button data-k="${n.i}">${esc(n.k.name)}</button>`).join('')}</p>`:''}`;
    bar();mark()}
  /* the bar across the children runs from the first child to the last and always meets the stem */
  function bar(){const u=tree.querySelector('.row');if(!u||!u.children.length)return;
    const a=u.firstElementChild.offsetLeft+HALF,b=u.lastElementChild.offsetLeft+HALF,c=u.offsetWidth/2,l=Math.min(a,c);
    u.style.setProperty('--bl',l+'px');u.style.setProperty('--bw',Math.max(b,c)-l+'px')}
  function mark(how){root.querySelectorAll('#ft-t .on').forEach(b=>b.classList.remove('on'));
    const b=sel&&tree.querySelector(`[data-${sel[0]}="${sel.slice(1)}"]`);if(!b)return;b.classList.add('on');
    if(how)b.scrollIntoView({behavior:calm()?'auto':'smooth',block:phone()?'start':'nearest',inline:how})}
  function setRoot(n){m=n;exp={};T=build(m);try{history.replaceState(null,'','#tree='+m)}catch(e){}}
  function show(html,key,moved){sel=key;card.innerHTML='<button class="x">Close</button>'+html;card.hidden=false;card.scrollTop=0;mark(moved?'center':'nearest')}
  /* an ancestor: seen as one of the top couple, so the root is that ancestor's child */
  function person(a){let moved=false;
    if(![2*m,2*m+1,m,m>1?m^1:0].includes(a)){const to=a>1?a>>1:1;if(okRoot(to)){setRoot(to);draw();moved=true}}
    show(FPStyle.personCard(a),'a'+a,moved)}
  function kin(i){const k=D.kin[i];if(!k)return;let moved=false;
    if(k.pos&&k.pos[0]!==m&&okRoot(k.pos[0])){setRoot(k.pos[0]);moved=true}
    let n=T.nodes.find(n=>n.i===i);while(n&&(n=n.up))if(!(n.i in exp)||!exp[n.i]){exp[n.i]=true;moved=true}
    if(moved)draw();show(FPStyle.kinCard(i),'k'+i,moved)}
  function reroot(n){if(!okRoot(n))return;setRoot(n);draw();$t('.scroll').scrollTop=0;
    const c=tree.querySelector('.couple'),f=tree.querySelector('.p.ml');c.scrollIntoView({block:'nearest',inline:'center'});if(f)f.focus({preventScroll:true})}
  function shut(){card.hidden=true;const b=tree.querySelector('.on');sel='';mark();if(b)b.focus()}

  /* search: every ancestor and relative by name */
  const idx=[...people.map(p=>({n:(p.name+' '+(p.full||'')).toLowerCase(),l:p.name,s:()=>POV.rel(p.ahn),at:`data-a="${p.ahn}"`})),
    ...D.kin.map((k,i)=>({n:String(k.name||'').toLowerCase(),l:k.name,s:()=>POV.kinLine(k),at:`data-k="${i}"`}))];
  const hide=()=>{res.hidden=true;res.innerHTML=''};
  q.oninput=()=>{const v=q.value.trim().toLowerCase();if(!v)return hide();
    res.innerHTML=idx.filter(x=>x.n.includes(v)).slice(0,8).map(x=>`<li><button ${x.at}><b>${esc(x.l)}</b><small>${esc(x.s())}</small></button></li>`).join('')||'<li class="no">No one by that name.</li>';res.hidden=false};
  q.onkeydown=e=>{if(e.key==='Escape')hide();else if(e.key==='Enter'){const b=res.querySelector('button');if(b)b.click()}};
  root.addEventListener('click',e=>{const t=e.target.closest('[data-m],[data-x],[data-a],[data-k],.x'),found=t&&t.closest('#ft-res');
    if(!e.target.closest('.find')||found){hide();if(found)q.value=''}
    if(!t)return;
    if(t.matches('.x'))shut();
    else if(t.dataset.m)reroot(+t.dataset.m);
    else if(t.dataset.x){const i=t.dataset.x;exp[i]=t.getAttribute('aria-expanded')!=='true';draw();const b=tree.querySelector(`[data-x="${i}"]`);if(b)b.focus({preventScroll:true})}
    else if(t.dataset.a)person(+t.dataset.a);
    else kin(+t.dataset.k)});
  root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!card.hidden&&e.target!==q)shut()});
  const fromHash=()=>+(location.hash.match(/tree=(\d+)/)||[])[1]||0;
  addEventListener('hashchange',()=>{const h=fromHash();if(h&&h!==m)reroot(h)});
  addEventListener('resize',bar);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(bar);
  const h=fromHash(),mine=POV.home(); /* open on the viewer's own family */
  setRoot(okRoot(h)?h:okRoot(mine)?mine:okRoot(3)?3:1);draw();
  const c0=tree.querySelector('.couple');if(c0)c0.scrollIntoView({block:'nearest',inline:'center'});
})();
