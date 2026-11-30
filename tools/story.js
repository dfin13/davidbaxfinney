/* Story mode: the family's stories read one at a time, oldest first, with a quiet world map
   moving behind them. FPStory.open(i) starts at D.stories[i]; open() resumes the last one read.
   Needs D, P, POV, T, esc, el, FPStyle.personCard, window.FP_LAND and (optionally) FPStore. */
const FPStory=(()=>{
  /* map geometry: plain latitude and longitude, 5 units to a degree, the whole world */
  const W0=-180,N0=90,K=5,FULLW=360*K,FULLH=180*K;
  const X=lon=>(lon-W0)*K,Y=lat=>(N0-lat)*K;
  let landD=null;
  function landPath(){
    const L=window.FP_LAND;if(!L)return'';
    const [sx,sy]=L.transform.scale,[tx,ty]=L.transform.translate;
    const arcs=L.arcs.map(a=>{let x=0,y=0;return a.map(p=>{x+=p[0];y+=p[1];return[x*sx+tx,y*sy+ty]})});
    const ring=r=>{let pts=[];r.forEach(i=>{const a=i<0?arcs[~i].slice().reverse():arcs[i];pts=pts.concat(pts.length?a.slice(1):a)});
      let d='',prev=null;pts.forEach(p=>{const jump=prev&&Math.abs(p[0]-prev[0])>180;d+=(prev&&!jump?'L':'M')+X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1);prev=p});return d};
    let d='';L.objects.land.geometries.forEach(g=>(g.type==='Polygon'?[g.arcs]:g.arcs).forEach(poly=>poly.forEach(r=>d+=ring(r)+'Z')));
    return d;
  }
  const CSS=`#fp-story{position:fixed;inset:0;z-index:90;overflow:hidden;background:#0A1020;color:#EEF2F6;font-size:16px;line-height:1.5;color-scheme:dark;touch-action:pan-y;overscroll-behavior:contain}
#fp-story *{box-sizing:border-box}
#fp-story svg{position:absolute;inset:0;width:100%;height:100%}
#fp-story .fs-land{fill:#1D2D4D}
#fp-story .fs-dot{fill:none;stroke:#E9BD5B;stroke-width:9px;stroke-linecap:round;vector-effect:non-scaling-stroke}
#fp-story .fs-page{position:absolute;left:0;top:0;bottom:0;width:min(46rem,100%);display:flex;flex-direction:column;justify-content:flex-end;padding:76px 2.5rem 2rem;background:linear-gradient(90deg,rgba(10,16,32,.92) 60%,rgba(10,16,32,0))}
#fp-story .fs-story{min-height:0;overflow-y:auto;max-width:34rem;padding:2px}
#fp-story .fs-story p,#fp-story .fs-story h2,#fp-story .fs-who{margin:0;padding:0}
#fp-story .fs-year{font:600 clamp(3rem,7vw,5rem)/1 'Fraunces',Georgia,serif}
#fp-story .fs-place{font-size:15px;color:#9DB0C2;margin-top:.5rem}
#fp-story h2{font:500 1.6rem/1.2 'Fraunces',Georgia,serif;margin-top:1.1rem;color:#EEF2F6}
#fp-story .fs-text{font-size:18px;line-height:1.6;margin-top:.7rem}
#fp-story .fs-who{list-style:none;display:flex;flex-wrap:wrap;gap:2px 20px;margin-top:1rem}
#fp-story button,#fp-story select{font:inherit;color:#EEF2F6;background:#0A1020;border:1px solid rgba(238,242,246,.18);border-radius:4px;padding:6px 14px;cursor:pointer}
#fp-story button:hover,#fp-story select:hover{border-color:#EEF2F6}
#fp-story button:disabled{color:#9DB0C2;border-style:dashed;border-color:rgba(238,242,246,.18);cursor:default}
#fp-story .fs-who button{border:0;border-radius:0;background:none;padding:3px 0;color:#9DB0C2;text-align:left;text-decoration:underline;text-decoration-color:rgba(238,242,246,.18);text-underline-offset:4px}
#fp-story .fs-who button:hover{color:#EEF2F6;text-decoration-color:#EEF2F6}
#fp-story :focus-visible{outline:2px solid #EEF2F6;outline-offset:2px}
#fp-story .fs-nav{display:flex;align-items:center;gap:12px;max-width:34rem;margin-top:1.1rem;padding-top:.8rem;border-top:1px solid rgba(238,242,246,.18)}
#fp-story .fs-count{margin:0 auto;color:#9DB0C2;font-size:15px;font-variant-numeric:tabular-nums}
#fp-story .fs-top{position:absolute;top:3px;left:0;right:0;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 16px}
#fp-story .fs-top label{display:flex;align-items:center;gap:8px;color:#9DB0C2;font-size:15px}
#fp-story .fs-prog{position:absolute;top:0;left:0;right:0;height:3px;background:rgba(238,242,246,.18)}
#fp-story .fs-prog i{display:block;height:100%;background:#EEF2F6;transition:width .3s ease}
#fp-story .fs-card{position:absolute;right:16px;bottom:16px;width:min(24rem,calc(100% - 32px));max-height:min(70vh,34rem);overflow:auto;background:#0A1020;color:#EEF2F6;border:1px solid rgba(238,242,246,.18);border-radius:6px;padding:14px 16px}
#fp-story .fs-card[hidden]{display:none}
#fp-story .fs-card img{max-width:100%;height:auto}
#fp-story .fs-card a{color:inherit}
#fp-story .fs-x{float:right;margin:0 0 8px 12px}
@media(max-width:900px){#fp-story .fs-page{top:auto;width:100%;max-height:62vh;padding:2.2rem 16px 12px;background:linear-gradient(0deg,rgba(10,16,32,.95) 86%,rgba(10,16,32,0))}
#fp-story .fs-year{font-size:2.75rem}#fp-story h2{font-size:1.35rem;margin-top:.8rem}#fp-story .fs-nav{max-width:none;margin-top:.8rem}
#fp-story .fs-card{bottom:12px;max-height:58vh}}
@media(pointer:coarse){#fp-story button,#fp-story select{min-height:44px;min-width:44px}}
@media(prefers-reduced-motion:reduce){#fp-story .fs-prog i{transition:none}}`;

  const num=v=>typeof v==='number'&&isFinite(v);
  const yr=s=>{const y=parseInt(s.year,10);return isFinite(y)?y:null};
  const cen=s=>{const y=yr(s);return y===null?'x':String(Math.floor(y/100))};
  const ROM='I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII XVIII XIX XX XXI XXII'.split(' ');
  const cenName=c=>c==='x'?T('Undated','Sans date'):T('The '+c+'00s',(ROM[+c]||(+c+1))+'e siècle');
  const store=()=>typeof FPStore!=='undefined'?FPStore:null;
  const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
  let root=null,svg,order=[],pos=0,view=null,run=0,opener=null,cardFrom=null,swipe=null,prevOverflow='';
  const $=s=>root.querySelector(s);

  /* ---------- the map: where to look, and easing there ---------- */
  function target(){
    const s=D.stories[order[pos]],a=(innerHeight||1)/(innerWidth||1),small=matchMedia('(max-width:900px)').matches;
    if(num(s.lat)&&num(s.lon)){const w=40*K,h=w*a; /* the place sits clear of the text: right of it on desktop, above it on phones */
      return[X(s.lon)-(small?.5:.7)*w,Y(s.lat)-(small?.19:.45)*h,w,h]}
    const w=Math.max(FULLW,FULLH/a),h=w*a;return[FULLW/2-w/2,FULLH/2-(small?.19:.5)*h,w,h];
  }
  function setView(v,smooth){
    const me=++run,from=(view||v).slice(),t0=performance.now(),dur=smooth&&view&&!calm()?900:0;
    const step=now=>{if(me!==run||!root)return;const k=dur?Math.min(1,Math.max(0,(now-t0)/dur)):1,e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
      view=from.map((n,i)=>n+(v[i]-n)*e);svg.setAttribute('viewBox',view.map(n=>n.toFixed(2)).join(' '));if(k<1)requestAnimationFrame(step)};
    if(dur)requestAnimationFrame(step);else step(t0);
  }

  /* ---------- one story on the page ---------- */
  function show(smooth){
    const s=D.stories[order[pos]],n=order.length,who=(s.ahn||[]).filter((a,i,all)=>P.has(a)&&!P.get(a).ph&&all.findIndex(b=>P.has(b)&&P.get(b).name===P.get(a).name)===i); /* an ancestor reached by two lines is named once */
    $('.fs-story').innerHTML=`<p class="fs-year">${esc(String(s.year==null?'':s.year))}</p>`+(s.place?`<p class="fs-place">${esc(s.place)}</p>`:'')+
      `<h2>${esc(s.title||'')}</h2><p class="fs-text">${esc(s.text||'')}</p>`+
      (who.length?`<ul class="fs-who" aria-label="${esc(T('People in this story','Les personnes de cette histoire'))}">`+who.map(a=>{const r=POV.rel(a);
        return`<li><button type="button" data-a="${a}">${esc(P.get(a).name)}${r?', '+esc(r):''}</button></li>`}).join('')+'</ul>':'');
    $('.fs-story').scrollTop=0;
    $('.fs-count').textContent=T(`${pos+1} of ${n}`,`${pos+1} sur ${n}`);
    const bar=$('.fs-prog');bar.setAttribute('aria-valuenow',pos+1);bar.firstElementChild.style.width=((pos+1)/n*100).toFixed(2)+'%';
    const prev=$('[data-go="-1"]'),next=$('[data-go="1"]'),act=document.activeElement;
    prev.disabled=pos===0;next.disabled=pos===n-1;
    if(act===prev&&prev.disabled)next.focus();else if(act===next&&next.disabled)prev.focus();
    $('select').value=cen(s);
    $('.fs-dot').setAttribute('d',num(s.lat)&&num(s.lon)?`M${X(s.lon).toFixed(2)} ${Y(s.lat).toFixed(2)}h.01`:'');
    closeCard(false);setView(target(),smooth);
    const st=store();if(st)try{st.set('fp.story',order[pos])}catch(e){}
  }
  function go(d){const p=Math.max(0,Math.min(order.length-1,pos+d));if(p!==pos){pos=p;show(true)}}

  /* ---------- the small panel for one person ---------- */
  function card(a,from){
    const c=$('.fs-card');if(!from.closest('.fs-card'))cardFrom=from;
    c.innerHTML=`<button type="button" class="fs-x">${esc(T('Close card','Fermer la fiche'))}</button><div>${FPStyle.personCard(a)}</div>`;
    c.hidden=false;c.scrollTop=0;c.querySelector('.fs-x').focus();
  }
  function closeCard(back){
    const c=$('.fs-card');if(c.hidden)return false;c.hidden=true;c.innerHTML='';
    if(back)(cardFrom&&cardFrom.isConnected?cardFrom:$('.fs-story')).focus();
    cardFrom=null;return true;
  }

  /* ---------- keys, focus, touch ---------- */
  function onKey(e){
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(!closeCard(true))close();return}
    if(e.key==='Tab'){ /* focus stays inside the layer */
      const f=[...root.querySelectorAll('button:not([disabled]),select,a[href],[tabindex="0"]')].filter(x=>x.offsetParent!==null),i=f.indexOf(document.activeElement);
      if(f.length&&(i<0||(e.shiftKey?i===0:i===f.length-1))){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}return}
    if(/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName||'')||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();e.stopPropagation();go(e.key==='ArrowRight'?1:-1)}
  }
  const onSize=()=>{if(root)setView(target(),false)};

  function build(){
    order=D.stories.map((s,i)=>i).sort((a,b)=>{const ya=yr(D.stories[a]),yb=yr(D.stories[b]);return(ya===null?1e9:ya)-(yb===null?1e9:yb)||a-b});
    if(!document.getElementById('fp-story-css')){const st=el('style',{id:'fp-story-css'});st.textContent=CSS;document.head.appendChild(st)}
    if(landD===null)landD=landPath();
    const cents=[...new Set(order.map(i=>cen(D.stories[i])))];
    root=el('div',{id:'fp-story'});root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label',T('The family stories','Les histoires de la famille'));
    root.innerHTML=`<svg preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><path class="fs-land" d="${landD}"/><path class="fs-dot" d=""/></svg>
<div class="fs-page"><article class="fs-story" aria-live="polite" tabindex="0"></article>
<nav class="fs-nav" aria-label="${esc(T('Stories','Histoires'))}"><button type="button" data-go="-1">${esc(T('Previous','Précédente'))}</button><span class="fs-count"></span><button type="button" data-go="1">${esc(T('Next','Suivante'))}</button></nav></div>
<div class="fs-top"><label>${esc(T('Jump to','Aller à'))} <select>${cents.map(c=>`<option value="${c}">${esc(cenName(c))}</option>`).join('')}</select></label><button type="button" class="fs-close">${esc(T('Close','Fermer'))}</button></div>
<div class="fs-prog" role="progressbar" aria-valuemin="1" aria-valuemax="${order.length}" aria-label="${esc(T('Your place in the stories','Votre place dans les histoires'))}"><i></i></div>
<aside class="fs-card" hidden aria-label="${esc(T('About this person','À propos de cette personne'))}"></aside>`;
    document.body.appendChild(root);svg=$('svg');view=null;
    root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
      if(d.go)go(+d.go);else if(d.a&&P.has(+d.a))card(+d.a,b);else if(b.classList.contains('fs-x'))closeCard(true);else if(b.classList.contains('fs-close'))close()});
    $('select').addEventListener('change',e=>{const i=order.findIndex(o=>cen(D.stories[o])===e.target.value);if(i>=0&&i!==pos){pos=i;show(true)}});
    root.addEventListener('touchstart',e=>{const t=e.touches[0];swipe=e.touches.length===1&&!e.target.closest('.fs-card,select')?[t.clientX,t.clientY]:null},{passive:true});
    root.addEventListener('touchend',e=>{if(!swipe)return;const t=e.changedTouches[0],dx=t.clientX-swipe[0],dy=t.clientY-swipe[1];swipe=null;
      if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)go(dx<0?1:-1)},{passive:true});
    document.addEventListener('keydown',onKey,true);addEventListener('resize',onSize);
    prevOverflow=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden';
  }
  function close(){
    if(!root)return;run++;document.removeEventListener('keydown',onKey,true);removeEventListener('resize',onSize);
    root.remove();root=null;view=null;cardFrom=null;document.documentElement.style.overflow=prevOverflow;
    const o=opener;opener=null;if(o&&o.isConnected&&o.focus)o.focus();
  }
  /* startIndex is an index into D.stories; with no argument, resume the last story read */
  function open(startIndex){
    if(typeof D==='undefined'||!D.stories||!D.stories.length)return;
    const fresh=!root;if(fresh){opener=document.activeElement;build()}
    let i=startIndex;if(!num(i)){const st=store();try{i=st?Number(st.get('fp.story')):0}catch(e){i=0}}
    pos=Math.max(0,order.indexOf(i));show(false);
    if(fresh)($('[data-go="1"]:not([disabled])')||$('.fs-close')).focus();
  }
  return{open,close};
})();
