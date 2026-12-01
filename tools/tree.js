/* The "Family tree" style: a top-down tree on paper, like a plate from a botanical book.
   One couple at the top, every known descendant beneath them. The root couple is the
   parents of main-line person m, kept in the address as #tree=m.
   Needs FPStyle (styles.js), D, P, POV, esc, el. */
FPViews.tree=()=>{
  
  /* the Family page's own switch (fp.fstyle): 'chart' draws the tree as the old map, on parchment by day and dark vellum by night */
  const DAY=document.documentElement.dataset.theme==='day',OLD=typeof FPStore!=='undefined'&&FPStore.get('fp.fstyle')==='chart';
  if(OLD&&!document.querySelector('link[href*="IM+Fell+English"]'))document.head.appendChild(el('link',{rel:'stylesheet',href:'https://fonts.googleapis.com/css2?family=IM+Fell+English:ital@0;1&family=IM+Fell+English+SC&display=swap'}));
  const {yrs,people,alive}=FPStyle,FAM=OLD?(DAY?{4:'#9C3B3B',5:'#A8741F',6:'#3F5E8C',7:'#2F6F68'}:{4:'#D98C82',5:'#D9A957',6:'#8FA9D0',7:'#7FB8AE'}):DAY?{4:'#D9486A',5:'#C98A1E',6:'#2F6FE0',7:'#1E9E92'}:{4:'#ff7391',5:'#f0ab45',6:'#5b93ff',7:'#35d0c0'},SEP='\u0001',HALF=90;
  /* every card wears its birth family's colour, as on the star map: an ancestor by the grandparent line they descend from (the father by
     the Finney line, the mother by the Bax line), a relative by the ancestor they hang from; the viewer's own brothers and sisters stay plain */
  const famOf=a=>{let f=a===2?4:a===3?6:a;while(f>7)f=Math.floor(f/2);return` style="--fam:${f>=4?FAM[f]:'var(--dm)'}"`}; /* HALF: left edge of a child column to the middle of its card */
  const st=el('style',{});st.textContent=`#ftree{position:fixed;inset:0;z-index:80;overflow:auto;display:flex;flex-direction:column;background:var(--g);color:var(--tx);font:14px/1.4 Geist,system-ui,sans-serif;color-scheme:dark;--g:#060913;--s:#0d1526;--b:#0a1020;--l:#1a2640;--l2:#2b3c60;--tx:#eef1f8;--mt:#9ba7c0;--dm:#66738f;--a:#e9bd5b;--at:var(--a);--on:color-mix(in srgb,var(--a) 14%,var(--s));--t2:color-mix(in srgb,var(--tx) 70%,var(--mt));--liv:#7CC2B0;--wed:1px solid var(--l2);--kid:1.5px solid var(--l2)}
html[data-theme="day"] #ftree{color-scheme:light;--g:#F6F7F4;--s:#FFFFFF;--b:#EEF1EE;--l:#D5DBD8;--l2:#9AA7A6;--tx:#14233B;--mt:#55677A;--dm:#7A8A94;--a:#B8862B;--at:color-mix(in srgb,var(--a) 55%,var(--tx));--liv:#2F6B4F}
#ftree *{box-sizing:border-box}
#ftree header{flex:none;display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;padding:12px 16px;border-bottom:3px double var(--l)}
#ftree h1{font:500 22px Fraunces,Georgia,serif;margin:0 auto 0 0}
#ftree button{font:500 14px Geist,system-ui,sans-serif;color:var(--tx);background:var(--s);border:1px solid var(--l2);border-radius:3px;padding:7px 12px;cursor:pointer;transition:background-color .15s}
#ftree button:hover{background:var(--b)}
#ftree .on{background:var(--on)}
#ftree :focus-visible{outline:2px solid var(--a);outline-offset:2px}
#ftree .find{position:relative;flex:0 1 260px}
#ftree input{width:100%;font:16px Geist,system-ui,sans-serif;padding:8px 12px;border:1px solid var(--l2);border-radius:3px;background:var(--s);color:inherit}
#ftree .find ul{position:absolute;z-index:5;top:100%;left:0;right:0;margin:4px 0 0;padding:4px;list-style:none;background:var(--s);border:1px solid var(--l2);border-radius:3px;max-height:50vh;overflow:auto}
#ftree .find li button{display:block;width:100%;text-align:left;border:0}
#ftree .find .no{padding:8px 12px}
#ftree .body{flex:1;min-height:0;display:flex}
#ftree .scroll{flex:1;min-width:0;overflow:auto}
#ftree .t{width:max-content;min-width:100%;display:flex;flex-direction:column;align-items:center;padding:22px 16px 90px}
#ftree .cap{font:italic 17px Fraunces,Georgia,serif;margin:0 0 6px;text-align:center}
#ftree .hint{margin:0 0 16px;font-size:13px;color:var(--mt);text-align:center;max-width:52ch}
#ftree .couple .up,#ftree .couple .up0{display:block;width:100%;min-height:38px}#ftree .couple .up0{visibility:hidden}
#ftree .scroll.l{-webkit-mask-image:linear-gradient(to right,transparent,#000 44px);mask-image:linear-gradient(to right,transparent,#000 44px)}#ftree .scroll.r{-webkit-mask-image:linear-gradient(to left,transparent,#000 44px);mask-image:linear-gradient(to left,transparent,#000 44px)}#ftree .scroll.l.r{-webkit-mask-image:linear-gradient(to right,transparent,#000 44px,#000 calc(100% - 44px),transparent);mask-image:linear-gradient(to right,transparent,#000 44px,#000 calc(100% - 44px),transparent)}
#ftree .p{display:block;width:168px;min-height:52px;text-align:left;padding:8px 10px;border:1px solid var(--l2);border-left:3px solid var(--fam,var(--dm));border-radius:3px;background:var(--s);scroll-margin:16px}
#ftree .p.on{background:var(--on)}
#ftree .p b{display:block;font:500 15px/1.2 Fraunces,Georgia,serif}
#ftree .p span,#ftree .p small,#ftree small{display:block;font-size:12px;font-weight:400;color:var(--mt)}
#ftree .p.ml{border-color:var(--a) var(--a) var(--a) var(--fam,var(--dm))}
#ftree .un{display:flex;align-items:center;gap:8px;min-height:52px;font:12px/1.3 Geist,system-ui,sans-serif;color:var(--mt)}
#ftree .ring{flex:none;width:14px;height:14px;border:1.5px solid currentColor;border-radius:50%;opacity:.5}
#ftree .p.hid b{font-style:italic;font-weight:400;color:var(--mt)}#ftree .p.hid b::before{content:'';display:inline-block;width:.6em;height:.6em;margin-right:.4em;border:1.5px solid currentColor;border-radius:50%;background:none;opacity:.6;vertical-align:-.02em}
#ftree .nd{display:flex;align-items:stretch}
#ftree .sp{display:flex;align-items:center;gap:.3em;position:relative;max-width:124px;margin-left:14px;padding:6px 8px;border:var(--wed);border-radius:3px;background:none;font:italic 13px/1.25 Fraunces,Georgia,serif;color:var(--tx);text-align:left}
#ftree .sp::before{content:'';position:absolute;right:100%;top:50%;width:15px;border-top:var(--wed)}
#ftree .sp.un{gap:8px;border:0;font:12px/1.3 Geist,system-ui,sans-serif;color:var(--mt)}
#ftree .couple{display:flex;gap:28px;align-items:flex-end;position:relative;padding-bottom:12px}
#ftree .couple::after{content:'';position:absolute;left:50%;bottom:0;height:38px;border-left:var(--kid)}
#ftree .couple>div{position:relative;width:168px;display:flex;flex-direction:column;gap:8px}
#ftree .couple>div+div::before{content:'';position:absolute;right:100%;bottom:26px;width:28px;border-top:var(--wed)}
#ftree .row,#ftree .sub{list-style:none;margin:0;padding:0}
#ftree .row{display:flex;position:relative;padding-top:22px}
#ftree .row::before{content:'';position:absolute;left:50%;top:0;height:22px;border-left:var(--kid)}
#ftree .row::after{content:'';position:absolute;top:22px;left:var(--bl,50%);width:var(--bw,0);border-top:var(--kid)}
#ftree .row>li{position:relative;flex:none;padding:22px 6px 0}
#ftree .row>li::before{content:'';position:absolute;left:${HALF}px;top:0;height:22px;border-left:var(--kid)}
#ftree .row>li.main::before{border-left:2px solid var(--a)}
#ftree .sub{margin-left:20px}
#ftree .sub>li{position:relative;padding:8px 0 0 16px}
#ftree .sub>li::before{content:'';position:absolute;left:0;top:0;bottom:0;border-left:var(--kid)}
#ftree .sub>li:last-child::before{bottom:auto;height:26px}
#ftree .sub>li::after{content:'';position:absolute;left:0;top:26px;width:16px;border-top:var(--kid)}
#ftree .tg{font-size:13px;font-weight:400;border-color:var(--l)}
#ftree .dn{color:var(--at);border-color:var(--a)}
#ftree .loose{max-width:560px;margin:28px 0 0;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#ft-card{flex:none;width:340px;overflow:auto;padding:20px;border-left:1px solid var(--l);background:var(--s);font-size:15px;line-height:1.55}
#ft-card[hidden],#ftree .find ul[hidden]{display:none}
#ft-card .x{float:right;margin:0 0 8px 10px}
#ft-card .rel{display:block;font-size:13px;color:var(--mt)}
#ft-card h3{font:500 26px/1.15 Fraunces,Georgia,serif;margin:4px 0;text-wrap:balance}
#ft-card .yrs{color:var(--mt);margin-bottom:12px}
#ft-card p{margin:0 0 12px}
#ft-card .go{display:flex;flex-wrap:wrap;gap:8px}
/* the old map look: only the drawing area (.scroll) wears it; the search row and the person panel stay in the site theme */
#ftree[data-look=chart] .scroll{color-scheme:light;background:var(--g);color:var(--tx);font-family:'IM Fell English',Georgia,serif;--g:#EFE3C8;--s:#F4EBD3;--b:#E7DABB;--l:#C9B88F;--l2:#8A7556;--tx:#3B2A1A;--mt:#6B553A;--dm:#8A7556;--a:#9C3B24;--at:var(--a);--on:color-mix(in srgb,var(--a) 12%,var(--s));--liv:#3E7A52;--wed:1px solid var(--l2);--kid:1px solid var(--l2)}
html[data-theme="night"] #ftree[data-look=chart] .scroll{color-scheme:dark;--g:#1E1810;--s:#2A2218;--b:#18130C;--l:#4A3D2A;--l2:#7A6A4E;--tx:#E9DCC0;--mt:#B8A888;--dm:#8A7A5E;--a:#D08A4A;--liv:#8DBF98}
#ftree[data-look=chart] .scroll :is(button,.cap,.un,.sp,.p b){font-family:'IM Fell English',Georgia,serif;font-weight:400}
#ftree[data-look=chart] .scroll .cap{font-size:19px}
#ftree[data-look=chart] .scroll .p b{font-size:16px}
#ftree[data-look=chart] .scroll :is(.p span,.p small,small,.un){font-size:13px}
#ftree[data-look=chart] .scroll .row>li.main::before{border-left-width:1.5px}
@media(max-width:760px){#ftree,#ftree .scroll{overflow-x:hidden}#ftree .scroll{-webkit-mask-image:none!important;mask-image:none!important}#ftree .p span,#ftree .p small{font-size:13.5px}#ftree input{min-height:44px;font-size:17px}#ftree .find{flex-basis:100%}#ftree h1{font-size:20px;min-width:0}#ftree .find{order:3;flex-basis:100%}#ftree .t{width:auto;min-width:0;padding:22px 0 64vh}
#ftree .cap,#ftree .loose{margin-left:16px;margin-right:16px;text-wrap:balance}#ftree .couple::after{bottom:-22px;height:60px}
#ftree .kids{align-self:stretch;overflow-x:auto;padding:0 10px 8px;scroll-snap-type:x proximity;scroll-padding-left:10px;-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 44px),transparent);mask-image:linear-gradient(to right,#000 calc(100% - 44px),transparent)}
#ftree .kids.end{-webkit-mask-image:none;mask-image:none}#ftree .row{width:max-content;margin:0 auto}#ftree .row::before{display:none}#ftree .row>li{scroll-snap-align:start}
#ft-card{position:fixed;z-index:3;left:0;right:0;bottom:0;width:auto;max-height:60vh;border-left:0;border-top:3px double var(--l)}}
@media(max-width:430px){#ftree .couple{flex-direction:column;align-items:center;gap:16px}#ftree .couple::after{height:34px}
#ftree .couple>div+div::before{right:auto;left:50%;bottom:100%;width:0;height:16px;border-top:0;border-left:var(--wed)}}
@media(pointer:coarse){#ftree button{min-height:44px}}
@media(prefers-reduced-motion:reduce){#ftree *{transition:none!important;scroll-behavior:auto!important}}`;
  document.head.appendChild(st);
  const root=el('div',{id:'ftree'});if(OLD)root.dataset.look='chart';
  root.innerHTML=`<header><h1>Family<i class="fp-colon"></i> Explained</h1>
    <div class="find"><input id="ft-q" type="search" placeholder="${T('Find anyone','Trouver quelqu\u2019un')}" aria-label="${T('Find anyone by name','Trouver quelqu\u2019un par son nom')}" autocomplete="off"><ul id="ft-res" hidden></ul></div><span id="ft-m"></span></header>
    <div class="body"><div class="scroll"><div class="t" id="ft-t"></div></div><aside id="ft-card" aria-live="polite" aria-label="${T('Details','Détails')}" hidden></aside></div>`;
  document.body.appendChild(root);
  const $t=s=>root.querySelector(s),tree=$t('#ft-t'),card=$t('#ft-card'),q=$t('#ft-q'),res=$t('#ft-res');
  $t('#ft-m').replaceWith(FPStyle.button('ft-menu'));
  const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,phone=()=>matchMedia('(max-width:760px)').matches;
  const real=a=>{const p=P.get(a);return p&&!p.ph?p:null};
  /* m can be a root when m is known and at least one of the parents is */
  const okRoot=m=>m>=1&&!!real(m)&&!!(real(2*m)||real(2*m+1));
  const yr=x=>+(String((x&&x.b)||'').match(/\d{4}/)||[9999])[0],byYr=(a,b)=>yr(a.k)-yr(b.k);
  let m=1,TR={top:[],loose:[],nodes:[]},sel='',exp={},fresh=true;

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
  const pcard=(attr,name,years,rel,cls,liv)=>`<button class="p${cls?' '+cls:''}" ${attr}><b${liv?' class="fp-liv"':''}>${esc(name)}</b>${years?`<span>${esc(years)}</span>`:''}${rel?`<small>${esc(rel)}</small>`:''}</button>`;
  /* someone we cannot name yet: an open ring, never a blank */
  const unk=cls=>`<span class="${cls||''}un"><i class="ring"></i>${T('Not yet known','Pas encore connu')}</span>`;
  const anc=(a,cls)=>{const p=real(a);return p?pcard(`data-a="${a}"${famOf(a)}`,p.name,yrs(p),POV.rel(a),cls,alive(p)):unk()};
  /* a big branch opens as far as the grandchildren; the rest waits behind a count */
  function node(n,deep,big){const c=n.kids.length,open=n.i in exp?exp[n.i]:!(big&&deep>=2);
    return`<li><div class="nd">${pcard(`data-k="${n.i}"${famOf(n.k.pos[0])}`,POV.shown(n.k),yrs(n.k),POV.kinLine(n.k),n.k.hid?'hid':'',alive(n.k))}${n.k.sp?`<span class="sp">${T('and','et')} ${esc(n.k.sp)}</span>`:c?unk('sp '):''}</div>${c?`<ul class="sub"><li><button class="tg" data-x="${n.i}" aria-expanded="${open}">${open?T('Hide ','Masquer '):''}${c===1?T('1 child','1 enfant'):c+T(' children',' enfants')}</button></li>${open?n.kids.sort(byYr).map(x=>node(x,deep+1,big)).join(''):''}</ul>`:''}</li>`}
  function mainLi(){const mate=m>1&&real(m^1);
    return`<li class="main"><div class="nd">${anc(m,'ml')}${mate?`<button class="sp" data-a="${m^1}">${T('and','et')} <span${alive(mate)?' class="fp-liv"':''}>${esc(mate.name)}</span></button>`:m>1?unk('sp '):''}</div>${m>1&&okRoot(Math.floor(m/2))?`<ul class="sub"><li><button class="dn" data-m="${Math.floor(m/2)}">${T('Follow this line down','Descendre cette lignée')}</button></li></ul>`:''}</li>`}
  function draw(){const pair=[real(2*m),real(2*m+1)].filter(Boolean).map(p=>esc(p.name)).join(T(' and ',' et '));
    const k0=tree.querySelector('.kids'),sx=k0&&!fresh?k0.scrollLeft:0;fresh=false; /* a new couple starts at the left; opening a branch keeps your place */
    const up=(a,label)=>okRoot(a)?`<button class="up" data-m="${a}">${label}</button>`:okRoot(2*m)||okRoot(2*m+1)?'<span class="up0" aria-hidden="true"></span>':''; /* both sides keep the same height */
    const kids=[{main:1,k:real(m)},...TR.top].sort(byYr).map(n=>n.main?mainLi():node(n,1,count(n)>6)).join('');
    tree.innerHTML=`<p class="cap">${pair?T('The family of ',/^[aeiouyéèêÉ]/i.test(pair)?'La famille d\u2019':'La famille de ')+pair:T('The family of this couple','La famille de ce couple')}</p>
      <p class="hint">${T('Tap anyone to read about them. His parents and Her parents go up a generation; a count of children opens a branch.','Touchez une personne pour la découvrir. « Ses parents » remonte d\u2019une génération ; un nombre d\u2019enfants ouvre une branche.')}${''}</p>
      <div class="couple"><div>${up(2*m,T('His parents','Ses parents à lui'))}${anc(2*m)}</div><div>${up(2*m+1,T('Her parents','Ses parents à elle'))}${anc(2*m+1)}</div></div>
      <div class="kids"><ul class="row">${kids}</ul></div>
      ${TR.loose.length?`<p class="loose">${T('Also in this family:','Aussi dans cette famille :')} ${TR.loose.map(n=>`<button data-k="${n.i}">${esc(POV.shown(n.k))}</button>`).join('')}</p>`:''}`;
    const k=tree.querySelector('.kids');k.scrollLeft=sx;k.onscroll=()=>fade(k);bar();mark();edges()}
  /* on a wide screen the whole tree scrolls sideways: the edge that hides more cards fades, so a cut card reads as 'more this way' */
  const sc=$t('.scroll');const edges=()=>{const w=sc.scrollWidth>sc.clientWidth+4;sc.classList.toggle('l',w&&sc.scrollLeft>4);sc.classList.toggle('r',w&&sc.scrollLeft+sc.clientWidth<sc.scrollWidth-4)};sc.addEventListener('scroll',edges,{passive:true});addEventListener('resize',edges);
  /* the fade on the right says there is more to the side; it goes once the end is reached */
  const fade=k=>k.classList.toggle('end',k.scrollLeft+k.clientWidth>=k.scrollWidth-4);
  /* the bar across the children runs from the first child to the last and always meets the stem;
     on a phone the stem stays in the middle of the screen while the row slides under it */
  function bar(){const u=tree.querySelector('.row');if(!u||!u.children.length)return;
    const k=u.parentNode,kr=k.getBoundingClientRect();fade(k);
    const a=u.firstElementChild.offsetLeft+HALF,b=u.lastElementChild.offsetLeft+HALF,c=phone()?kr.left+kr.width/2-u.getBoundingClientRect().left:u.offsetWidth/2,l=Math.min(a,c);
    u.style.setProperty('--bl',l+'px');u.style.setProperty('--bw',Math.max(b,c)-l+'px')}
  function mark(how){root.querySelectorAll('#ft-t .on').forEach(b=>b.classList.remove('on'));
    const b=sel&&tree.querySelector(`[data-${sel[0]}="${sel.slice(1)}"]`);if(!b)return;b.classList.add('on');
    if(how)b.scrollIntoView({behavior:calm()?'auto':'smooth',block:phone()?'start':'nearest',inline:how})}
  function setRoot(n){m=n;exp={};fresh=true;TR=build(m);try{history.replaceState(null,'','#tree='+m)}catch(e){}}
  function show(html,key,moved){sel=key;card.innerHTML=`<button class="x">${T('Close','Fermer')}</button>`+html;card.hidden=false;card.scrollTop=0;mark(moved?'center':'nearest')}
  /* an ancestor: seen as one of the top couple, so the root is that ancestor's child */
  function person(a){let moved=false;
    if(![2*m,2*m+1,m,m>1?m^1:0].includes(a)){const to=a>1?Math.floor(a/2):1;if(okRoot(to)){setRoot(to);draw();moved=true}}
    show(FPStyle.personCard(a),'a'+a,moved)}
  function kin(i){const k=D.kin[i];if(!k)return;let moved=false;
    if(k.pos&&k.pos[0]!==m&&okRoot(k.pos[0])){setRoot(k.pos[0]);moved=true}
    let n=TR.nodes.find(n=>n.i===i);while(n&&(n=n.up))if(!(n.i in exp)||!exp[n.i]){exp[n.i]=true;moved=true}
    if(moved)draw();show(FPStyle.kinCard(i),'k'+i,moved)}
  function reroot(n){if(!okRoot(n))return;setRoot(n);draw();$t('.scroll').scrollTop=0;
    centre();const f=tree.querySelector('.p.ml');if(f)f.focus({preventScroll:true})}
  /* the root couple in the middle of the screen, sideways only; scrollIntoView would also move the page under the header */
  function centre(){const c=tree.querySelector('.couple');if(!c||!c.offsetParent)return false;const r=c.getBoundingClientRect(),sr=sc.getBoundingClientRect();
    sc.scrollLeft+=r.left+r.width/2-(sr.left+sr.width/2);edges();return true}
  function shut(){card.hidden=true;const b=tree.querySelector('.on');sel='';mark();if(b)b.focus()}

  /* search: every ancestor and relative by name */
  const idx=[...people.map(p=>({n:(p.name+' '+(p.full||'')).toLowerCase(),l:p.name,s:()=>POV.rel(p.ahn),at:`data-a="${p.ahn}"`})),
    ...D.kin.map((k,i)=>({n:(k.hid?String(k.rel||''):String(k.name||'')).toLowerCase(),l:POV.shown(k),s:()=>POV.kinLine(k),at:`data-k="${i}"`}))];
  const hide=()=>{res.hidden=true;res.innerHTML=''};
  q.oninput=()=>{const v=q.value.trim().toLowerCase();if(!v)return hide();
    res.innerHTML=idx.filter(x=>x.n.includes(v)).slice(0,8).map(x=>`<li><button ${x.at}><b>${esc(x.l)}</b><small>${esc(x.s())}</small></button></li>`).join('')||`<li class="no">${T('No one by that name.','Personne de ce nom.')}</li>`;res.hidden=false};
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
  let tries=0;const mid=()=>{if(!centre()&&tries++<120)requestAnimationFrame(mid)};requestAnimationFrame(mid); /* the view joins the page after it is built, so centre once it is laid out */
};
