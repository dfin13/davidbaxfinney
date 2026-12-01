/* The "Old chart" style: the family's places and voyages drawn as an antique sea chart,
   with a register beside it. Old print type throughout; blackletter only on the title.
   Needs FPStyle (styles.js), window.FP_LAND (coastlines), D, P, POV, gen, esc, el. */
FPViews.chart=()=>{
  const look=(typeof FPViews!=='undefined'&&FPViews.jlook)||'chart';   /* 'chart' (the old map), 'night' or 'day': the same page, drawn three ways */
  if(look==='chart')document.head.appendChild(el('link',{rel:'stylesheet',href:'https://fonts.googleapis.com/css2?family=IM+Fell+English:ital@0;1&family=IM+Fell+English+SC&display=swap'}));

  /* ---------- chart geometry: plain latitude and longitude, 5 units to a degree ---------- */
  const W0=-128,N0=66,K=5,FULL=[0,0,(84-W0)*K,(N0+40)*K];
  const X=lon=>(lon-W0)*K,Y=lat=>(N0-lat)*K;
  const VIEWS={'The whole chart':FULL,'Isle de France and Bourbon':[X(54.6),Y(-19.3),X(58.4)-X(54.6),Y(-21.7)-Y(-19.3)],
    'France':[X(-6),Y(51.5),X(10)-X(-6),Y(42)-Y(51.5)],'Virginia':[X(-98),Y(42),X(-72)-X(-98),Y(33)-Y(42)],'The Carpathians':[X(14),Y(51),X(26)-X(14),Y(46.5)-Y(51)]};
  function landPath(){
    const T=window.FP_LAND;if(!T)return'';
    const [sx,sy]=T.transform.scale,[tx,ty]=T.transform.translate;
    const arcs=T.arcs.map(a=>{let x=0,y=0;return a.map(p=>{x+=p[0];y+=p[1];return[x*sx+tx,y*sy+ty]})});
    const ring=r=>{let pts=[];r.forEach(i=>{const a=i<0?arcs[~i].slice().reverse():arcs[i];pts=pts.concat(pts.length?a.slice(1):a)});
      let d='',prev=null;pts.forEach(p=>{const jump=prev&&Math.abs(p[0]-prev[0])>180;d+=(prev&&!jump?'L':'M')+X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1);prev=p});return d};
    let d='';T.objects.land.geometries.forEach(g=>(g.type==='Polygon'?[g.arcs]:g.arcs).forEach(poly=>poly.forEach(r=>d+=ring(r)+'Z')));
    return d;
  }
  /* the small islands the coastline file is too coarse to hold */
  const isle=(pts)=>'M'+pts.map(p=>X(p[0]).toFixed(2)+' '+Y(p[1]).toFixed(2)).join('L')+'Z';
  const ISLES=isle([[57.37,-20.0],[57.55,-19.98],[57.68,-20.02],[57.75,-20.12],[57.8,-20.25],[57.78,-20.38],[57.7,-20.47],[57.58,-20.52],[57.45,-20.5],[57.36,-20.45],[57.31,-20.35],[57.36,-20.22],[57.38,-20.1]])+
    isle([[55.28,-20.93],[55.45,-20.87],[55.65,-20.9],[55.8,-21.05],[55.84,-21.2],[55.72,-21.36],[55.5,-21.39],[55.32,-21.3],[55.22,-21.12]]);
  const route=j=>{const x1=X(j.flon),y1=Y(j.flat),x2=X(j.tlon),y2=Y(j.tlat),dx=x2-x1,dy=y2-y1;
    return`M${x1.toFixed(1)} ${y1.toFixed(1)}Q${(x1+dx/2-dy*.16).toFixed(1)} ${(y1+dy/2+dx*.16).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`};
  /* each kind of place has its own small chart symbol */
  const ICON={town:'<circle cx="12" cy="12" r="4.5"/><path d="M12 10.9v2.2M10.9 12h2.2"/>',
    church:'<path d="M12 3v5M9.8 5.2h4.4M7 20v-7l5-4.2 5 4.2v7M10.4 20v-3.6h3.2V20"/>',
    estate:'<path d="M4.5 20v-8.2L12 5.5l7.5 6.3V20M9.6 20v-4.8h4.8V20M4 20h16"/>',
    archive:'<path d="M7 4.5h8.5L18 7v12.5H7zM9.8 10h5.4M9.8 13h5.4M9.8 16h3.2"/>',
    tomb:'<path d="M12 4v10M8.4 7.6h7.2M6 20c0-3.6 2.6-6 6-6s6 2.4 6 6z"/>',
    port:'<circle cx="12" cy="5.6" r="1.9"/><path d="M12 7.5V20M5.5 13.5c0 4 3 6.5 6.5 6.5s6.5-2.5 6.5-6.5M9 10.5h6"/>'};
  const kindOf=p=>{const k=((p.kind||'')+' '+p.name).toLowerCase();return/church|chapel|cath|abbey|parish|église/.test(k)?'church':/cemet|tomb|grave|cimeti/.test(k)?'tomb':/archiv|librar|museum|record/.test(k)?'archive':/port|harbo|shore|beach|quay|landing|bay\b/.test(k)?'port':/estate|house|home|mill|farm|plantation|ch[aâ]teau|castle|manor/.test(k)?'estate':'town'};
  const journeys=D.journeys.filter(j=>[j.flat,j.flon,j.tlat,j.tlon].every(v=>typeof v==='number')).sort((a,b)=>(a.year||9999)-(b.year||9999));
  const places=D.places.filter(p=>typeof p.lat==='number'&&typeof p.lon==='number');
  const {yrs,people}=FPStyle;

  const st=el('style',{});st.textContent=`#chart{--ink:#3B2A1A;--paper:#F1E7CD;--landfill:#F1E7CD;--edge:#8A7556;--ground:#E7DABB;--hot:#9C3B24;--mut:#5E4A31;--hair:#D2C3A0;--field:#FBF5E4;--soft:#E4D6B4;--sea:#DDD3B3;--coast:#5A4630;--serif:'IM Fell English',Georgia,serif;--caps:'IM Fell English SC',Georgia,serif}
#chart[data-look=night]{--ink:#eef1f8;--paper:#0d1526;--landfill:#18243F;--edge:#2b3c60;--ground:#060913;--hot:#e9bd5b;--mut:#9ba7c0;--hair:#1a2640;--field:#0a1020;--soft:#16223A;--sea:#0a1020;--coast:#3a4d73;--serif:Fraunces,Georgia,serif;--caps:Geist,system-ui,sans-serif;color-scheme:dark}
#chart[data-look=day]{--ink:#14233B;--paper:#FFFFFF;--landfill:#FFFFFF;--edge:#9AA7A6;--ground:#F6F7F4;--hot:#B8862B;--mut:#55677A;--hair:#D5DBD8;--field:#FFFFFF;--soft:#EEF1EE;--sea:#E3EAEC;--coast:#9AA7A6;--serif:Fraunces,Georgia,serif;--caps:Geist,system-ui,sans-serif}
#chart:not([data-look=chart]) button{border-radius:6px;font-size:13px}#chart:not([data-look=chart]) #ch-map svg{outline:0}
/* the map takes the height of the page; zooming fills the frame. The register shows voyages (a search falls through to people);
   Voyages and Places are already the page's own sub-tabs, so the register does not repeat them */
#ch-map svg{flex:1 1 auto!important;min-height:0}
#ch-reg header>nav[role=tablist]{display:none}
#chart{position:fixed;inset:0;z-index:80;display:grid;grid-template-columns:minmax(0,1fr) 380px;background:var(--ground);color:var(--ink);font:17px/1.5 var(--serif);color-scheme:light}
#chart *{box-sizing:border-box}
#ch-map{position:relative;min-height:0;padding:14px;display:flex;flex-direction:column;gap:10px}
#ch-map svg{flex:1;min-height:0;width:100%;background:var(--ground);border:1px solid var(--ink);outline:1px solid var(--ink);outline-offset:4px;cursor:grab;touch-action:none}
#ch-map .land{fill:var(--landfill);stroke:var(--coast);stroke-width:.6;vector-effect:non-scaling-stroke;stroke-linejoin:round}
#ch-map .grat{stroke:var(--ink);stroke-opacity:.13;stroke-width:.5;vector-effect:non-scaling-stroke;fill:none}
#ch-map .rt{fill:none;stroke:var(--hot);stroke-opacity:.5;stroke-width:1;stroke-dasharray:4 3;vector-effect:non-scaling-stroke;cursor:pointer}
#ch-map .rt.on{stroke-opacity:1;stroke-width:2.2;stroke-dasharray:none}
#ch-map .pl{color:var(--ink);cursor:pointer}
#ch-map .pl.on{color:var(--hot)}
#ch-card .here{margin-top:12px;padding-top:10px;border-top:1px solid var(--hair)}#ch-card .here b{display:block;font:15px var(--caps);color:var(--mut);margin-bottom:4px}
#ch-map .lab{font:italic 13px var(--serif);fill:var(--ink);fill-opacity:.62;letter-spacing:.18em;pointer-events:none}
#ch-map .tag{font:11px var(--caps);fill:var(--ink);paint-order:stroke;stroke:var(--paper);stroke-width:3px;pointer-events:none}
#ch-title{position:absolute;left:30px;top:28px;background:var(--paper);border:1px solid var(--ink);outline:1px solid var(--ink);outline-offset:3px;padding:10px 18px 12px;max-width:min(360px,60%);pointer-events:none}
#ch-title b{display:block;font:400 30px/1.1 'UnifrakturMaguntia','IM Fell English',serif}
#ch-title span{font-style:italic;font-size:15px}
#ch-views{display:flex;flex-wrap:wrap;gap:6px}
#ch-zoom{position:absolute;right:26px;top:26px;display:grid;gap:6px}#ch-zoom button{width:40px;height:40px;padding:0;font-size:20px}
#chart button{font:15px var(--caps);color:var(--ink);background:var(--paper);border:1px solid var(--edge);border-radius:2px;padding:5px 12px;cursor:pointer}
#chart button:hover,#chart button[aria-selected=true]{background:var(--ink);color:var(--paper);border-color:var(--ink)}
#chart button:focus-visible,#chart input:focus-visible,#chart a:focus-visible{outline:2px solid var(--hot);outline-offset:2px}
#ch-reg{display:flex;flex-direction:column;min-height:0;background:var(--paper);border-left:1px solid var(--ink)}
#ch-reg header{padding:16px 18px 12px;border-bottom:1px solid var(--edge);display:grid;gap:10px}
#ch-reg nav,#ch-reg .row{display:flex;gap:6px;flex-wrap:wrap}
#ch-reg input{font:17px var(--serif);color:inherit;background:var(--field);border:1px solid var(--edge);border-radius:2px;padding:7px 10px;width:100%}
#ch-card{padding:16px 18px;border-bottom:1px solid var(--edge);max-height:46%;overflow:auto;flex:none}
#ch-card h3{font:400 25px/1.15 var(--serif);margin:2px 0 4px}
#ch-card .rel,#ch-card .yrs,#ch-list small{display:block;font:14px var(--caps);color:var(--mut)}
#ch-card p{margin:8px 0 0}#ch-card .go{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
#ch-list{flex:1;overflow:auto;margin:0;padding:6px 8px 30px;list-style:none}
#ch-list h4{font:15px var(--caps);color:var(--mut);margin:14px 10px 4px;padding-bottom:3px;border-bottom:1px solid var(--hair)}
#ch-list button{display:block;width:100%;text-align:left;font:17px var(--serif);padding:6px 10px;border:0;background:none}
#ch-list button:hover,#ch-list button.on{background:var(--soft);color:var(--ink)}
@media(max-width:860px){#chart{display:block;overflow:auto}#ch-map{height:auto;padding:10px}#ch-map svg{flex:none;aspect-ratio:2/1}#ch-title{display:none}#ch-zoom{right:20px;top:20px}#ch-views{flex-wrap:nowrap;overflow-x:auto;padding-bottom:2px}#ch-views button{white-space:nowrap;flex:none}
#ch-reg{border-left:0;border-top:1px solid var(--ink);display:block}#ch-card{max-height:none}#ch-list{overflow:visible}}
@media(pointer:coarse){#chart button{min-height:44px}#ch-zoom button{width:44px;height:44px}}`;
  document.head.appendChild(st);

  const grat=[];for(let lo=-120;lo<=80;lo+=20)grat.push(`M${X(lo)} 0V${FULL[3]}`);for(let la=60;la>=-40;la-=20)grat.push(`M0 ${Y(la)}H${FULL[2]}`);
  const MODERN=[['Mauritius',57.6,-19.55],['Réunion',55.5,-21.75],['France',2.5,47],['Virginia',-79,37.6],['Slovakia',19.6,49.3],['Natal',31,-29.5]];
  const LABELS=look!=='chart'?MODERN:[['Isle de France',57.6,-19.55],['Bourbon',55.5,-21.75],['France',2.5,47],['Virginia',-79,37.6],['Upper Hungary',20.5,49.4],['The Ethiopian Ocean',-15,-12],['The Indian Sea',72,-8],['Natal',31,-29.5]];
  const root=el('div',{id:'chart','data-look':look});
  root.innerHTML=`<section id="ch-map">
    <svg viewBox="${FULL.join(' ')}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="A chart of the family's places and voyages">
      <clipPath id="ch-clip"><rect class="fit" width="${FULL[2]}" height="${FULL[3]}"/></clipPath><rect x="-2000" y="-2000" width="6000" height="5000" style="fill:var(--ground)"/><rect class="fit" width="${FULL[2]}" height="${FULL[3]}" style="fill:var(--sea)"/>
      <g clip-path="url(#ch-clip)"><path class="grat" d="${grat.join('')}"/><path class="land" d="${landPath()}${ISLES}"/></g><rect class="grat fit" style="stroke-opacity:.8" width="${FULL[2]}" height="${FULL[3]}"/>
      <g id="ch-labs">${LABELS.map(l=>`<text class="lab" x="${X(l[1])}" y="${Y(l[2])}" text-anchor="middle">${l[0]}</text>`).join('')}</g>
      <g id="ch-rts">${journeys.map((j,i)=>`<path class="rt" data-j="${i}" d="${route(j)}"><title>${esc(j.label)}${j.year?', '+j.year:''}</title></path>`).join('')}</g>
      <defs>${Object.keys(ICON).map(k=>`<symbol id="ic-${k}" viewBox="0 0 24 24"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><g style="stroke:var(--landfill)" stroke-width="5">${ICON[k]}</g><g stroke="currentColor" stroke-width="1.7">${ICON[k]}</g></g></symbol>`).join('')}</defs>
      <g id="ch-pls">${places.map((p,i)=>`<use class="pl" data-p="${i}" data-x="${X(p.lon).toFixed(2)}" data-y="${Y(p.lat).toFixed(2)}" href="#ic-${kindOf(p)}"><title>${esc(p.name)}</title></use>`).join('')}</g>
      <text id="ch-tag" class="tag"></text>
    </svg>
    <div id="ch-title"><b>A Chart of the Family</b><span>its homes and its voyages, from the year 1570</span></div>
    <div id="ch-zoom"><button id="ch-play" aria-label="Play the voyages in order" title="Play the voyages in order">▶</button><button data-z="0.6" aria-label="Draw nearer">+</button><button data-z="1.6" aria-label="Draw back">−</button></div>
    <div id="ch-views">${Object.keys(VIEWS).map((v,i)=>`<button data-v="${v}" aria-selected="${!i}">${look==='chart'?v:({'The whole chart':T('Whole map','Carte entière'),'Isle de France and Bourbon':T('Mauritius and Réunion','Maurice et La Réunion'),'The Carpathians':T('Slovakia','Slovaquie')})[v]||v}</button>`).join('')}</div>
  </section>
  <aside id="ch-reg"><header><nav role="tablist" aria-label="Register"><button role="tab" data-t="voy" aria-selected="true">Voyages</button><button role="tab" data-t="pla" aria-selected="false">Places</button><button role="tab" data-t="peo" aria-selected="false">People</button></nav>
    <input id="ch-q" type="search" placeholder="Find a name or a place" aria-label="Find a name or a place">
    </header>
    <div id="ch-card" aria-live="polite"></div><ul id="ch-list"></ul></aside>`;
  document.body.appendChild(root);
  const $c=s=>root.querySelector(s),svg=$c('svg');let tab='voy',q='',view=FULL.slice();
  

  /* ---------- the chart: move, zoom, mark ---------- */
  let run=0;
  /* the chart never leaves its frame: no drawing back past the whole chart, no sliding it out of view */
  const keepIn=v=>{const w=Math.min(v[2],FULL[2]),h=Math.min(v[3],FULL[3]);return[Math.max(0,Math.min(v[0],FULL[2]-w)),Math.max(FULL[1],Math.min(v[1],FULL[1]+FULL[3]-h)),w,h]};
  function setView(v,smooth){v=keepIn(v);const me=++run,from=view.slice(),t0=performance.now(),dur=smooth&&!matchMedia('(prefers-reduced-motion:reduce)').matches?650:0;
    const step=now=>{if(me!==run)return;const k=dur?Math.min(1,(now-t0)/dur):1,e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;view=from.map((a,i)=>a+(v[i]-a)*e);
      svg.setAttribute('viewBox',view.map(n=>n.toFixed(2)).join(' '));const u=Math.max(view[2]/(svg.clientWidth||900),view[3]/(svg.clientHeight||500)); /* chart units per screen pixel */
      const heads=[];order.forEach(i=>{const c=uses[i],x=+c.dataset.x,y=+c.dataset.y,on=c.classList.contains('on'),h=on?null:heads.find(h=>Math.hypot(h.x-x,h.y-y)<26*u);
        if(h){h.n++;c.style.display='none'}else{heads.push({x,y,n:1,i});c.style.display='';const z=(on?30:22)*u;c.setAttribute('width',z);c.setAttribute('height',z);c.setAttribute('x',x-z/2);c.setAttribute('y',y-z/2)}});
      heads.forEach(h=>{uses[h.i].dataset.n=h.n});
      svg.querySelectorAll('.lab').forEach(t=>t.style.fontSize=Math.min(13*u*1.6,13)+'px');$c('#ch-tag').style.fontSize=12*u+'px';
      if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)}
  const around=(x,y,w)=>{const r=svg.clientHeight/svg.clientWidth||.5;return[x-w/2,y-w*r/2,w,w*r]};
  $c('#ch-views').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;root.querySelectorAll('[data-v]').forEach(x=>x.setAttribute('aria-selected',x===b));setView(VIEWS[b.dataset.v],true)};
  function zoom(f,fx=.5,fy=.5,smooth){const w=Math.min(FULL[2],Math.max(4,view[2]*f)),h=w*view[3]/view[2],px=view[0]+fx*view[2],py=view[1]+fy*view[3];
    setView([px-(px-view[0])*w/view[2],py-(py-view[1])*h/view[3],w,h],smooth)}
  svg.addEventListener('wheel',e=>{e.preventDefault();const r=svg.getBoundingClientRect();zoom(e.deltaY>0?1.18:.85,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)},{passive:false});
  $c('#ch-zoom').onclick=e=>{const b=e.target.closest('[data-z]');if(b)zoom(+b.dataset.z,.5,.5,true)};
  /* replay: each dated voyage in turn, oldest first */
  let playing=null;const dated=journeys.map((j,i)=>i).filter(i=>journeys[i].year);
  function stop(){clearTimeout(playing);playing=null;$c('#ch-play').textContent='▶';$c('#ch-play').setAttribute('aria-label','Play the voyages in order')}
  function play(n){if(n>=dated.length)return stop();voyage(dated[n]);playing=setTimeout(()=>play(n+1),matchMedia('(prefers-reduced-motion:reduce)').matches?2600:1900)}
  $c('#ch-play').onclick=()=>{if(playing)return stop();$c('#ch-play').textContent='❚❚';$c('#ch-play').setAttribute('aria-label','Pause');play(0)};
  svg.addEventListener('pointerdown',()=>{if(playing)stop()});
  svg.addEventListener('pointercancel',()=>{drag=null});
  /* two fingers pinch to draw nearer or back; one finger moves the chart */
  const touch=new Map();let pinch=0;
  const spread=()=>{const [a,b]=[...touch.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
  let drag=null;svg.addEventListener('pointerdown',e=>{touch.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(touch.size===2){drag=null;pinch=spread();return}
    drag={x:e.clientX,y:e.clientY,v:view.slice(),moved:false};svg.setPointerCapture(e.pointerId)});
  const lift=e=>{touch.delete(e.pointerId);if(touch.size<2)pinch=0};svg.addEventListener('pointerup',lift);svg.addEventListener('pointercancel',lift);
  svg.addEventListener('pointermove',e=>{if(!touch.has(e.pointerId))return;touch.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(touch.size===2&&pinch){const d=spread(),r=svg.getBoundingClientRect(),[a,b]=[...touch.values()];
      if(Math.abs(d-pinch)>2){zoom(pinch/d,((a.x+b.x)/2-r.left)/r.width,((a.y+b.y)/2-r.top)/r.height);pinch=d}}});
  svg.addEventListener('pointermove',e=>{if(!drag)return;const r=svg.getBoundingClientRect(),dx=(e.clientX-drag.x)/r.width*view[2],dy=(e.clientY-drag.y)/r.height*view[3];
    if(Math.abs(e.clientX-drag.x)+Math.abs(e.clientY-drag.y)>4)drag.moved=true;if(drag.moved)setView([drag.v[0]-dx,drag.v[1]-dy,view[2],view[3]])});
  svg.addEventListener('pointerup',e=>{const d=drag;drag=null;if(d&&d.moved)return;const t=document.elementFromPoint(e.clientX,e.clientY);if(!t)return;
    const many=n=>{const c=uses[n];if(+c.dataset.n>1&&!c.classList.contains('on')){setView(around(+c.dataset.x,+c.dataset.y,view[2]/3),true);return true}}; /* a gathered mark opens up before it opens a place */
    if(t.dataset&&t.dataset.p)return many(+t.dataset.p)||place(+t.dataset.p);
    /* a finger is wider than a mark: take the nearest place within reach */
    let best=-1,bd=22;svg.querySelectorAll('.pl').forEach(c=>{const b=c.getBoundingClientRect(),d=Math.hypot(b.left+b.width/2-e.clientX,b.top+b.height/2-e.clientY);if(d<bd){bd=d;best=+c.dataset.p}});
    if(best>=0){many(best)||place(best)}else if(t.dataset&&t.dataset.j)voyage(+t.dataset.j)});
  function mark(sel){svg.querySelectorAll('.on').forEach(x=>x.classList.remove('on'));const n=sel&&svg.querySelector(sel);if(n){n.classList.add('on');n.parentNode.appendChild(n)}setView(view);
    root.querySelectorAll('#ch-list .on').forEach(a=>a.classList.remove('on'))}
  const tagAt=(x,y,text)=>{const t=$c('#ch-tag');t.textContent=text;t.setAttribute('x',x);t.setAttribute('y',y);t.setAttribute('dx','.7em');t.setAttribute('dy','.3em')};

  /* ---------- the register ---------- */
  const card=h=>{$c('#ch-card').innerHTML=h;$c('#ch-card').scrollTop=0};
  const who=a=>FPStyle.go(a);
  function voyage(i){const j=journeys[i];mark(`[data-j="${i}"]`);tagAt(X(j.tlon),Y(j.tlat),j.to||'');
    card(`<span class="rel">${j.year?'A voyage of '+j.year:'A voyage'}</span><h3>${esc(j.label)}</h3><p>From ${esc(j.from||'')} to ${esc(j.to||'')}.</p><div class="go">${who(j.ahn)}</div>`);
    const x1=X(j.flon),x2=X(j.tlon),y1=Y(j.flat),y2=Y(j.tlat),w=Math.max(Math.abs(x2-x1),Math.abs(y2-y1)*1.9,40)*1.5;setView(around((x1+x2)/2,(y1+y2)/2,Math.min(w,FULL[2])),true)}
  function place(i){const p=places[i];mark(`[data-p="${i}"]`);tagAt(X(p.lon),Y(p.lat),p.name);
    card(`<span class="rel">${esc(p.country||'')}${p.kind?', '+esc(p.kind):''}</span><h3>${esc(p.name)}</h3><p>${esc(p.then||'')}</p>${p.now?`<p><i>${T('Today.','Aujourd\u2019hui.')}</i> ${esc(p.now)}</p>`:''}${(w=>w.length?`<div class="here"><b>${T('Your people here','Les vôtres ici')}</b><div class="go">${w.map(a=>`<button data-a="${a}">${esc(P.get(a).name)}, ${esc(POV.rel(a).replace(/^./,c=>c.toLowerCase()))}</button>`).join('')}</div></div>`:'')(peopleAt(i))}`);
    setView(around(X(p.lon),Y(p.lat),Math.min(view[2],26)),true)}
  /* who belongs to a place: named in its history, born or died there, in a story set there, or landed there */
  const near=(la,lo,p)=>typeof la==='number'&&Math.abs(la-p.lat)<.2&&Math.abs(lo-p.lon)<.2;
  const town=p=>p.name.toLowerCase().replace(/\b(sugar|estate|church|cemetery|quarter|the|of|de|du|la|le|saint|st)\b/g,' ').trim().split(/[\s,]+/).filter(w=>w.length>2).slice(0,2).join(' '); /* 'rose belle', not just 'rose' */
  const links=people.map(x=>({a:x.ahn,x,last:x.name.split(' ').slice(-1)[0],first:x.name.split(' ')[0]}));
  const scoreAt=(l,p)=>{let s=0;const then=(p.then||'');if(then.includes(l.x.name)||(then.includes(l.first)&&then.includes(l.last)))s+=3;
    const t=town(p);if(t&&(l.x.bp||'').toLowerCase().includes(t))s+=2;if(t&&(l.x.dp||'').toLowerCase().includes(t))s+=1;
    D.stories.forEach(st=>{if((st.ahn||[]).includes(l.a)&&near(st.lat,st.lon,p))s+=2});
    journeys.forEach(j=>{if(j.ahn===l.a&&(near(j.tlat,j.tlon,p)||near(j.flat,j.flon,p)))s+=2});return s};
  const table=places.map(p=>links.map(l=>[scoreAt(l,p),l.a]).filter(r=>r[0]>0).sort((a,b)=>b[0]-a[0]||gen(a[1])-gen(b[1])));
  const peopleAt=i=>table[i].slice(0,8).map(r=>r[1]);
  const placeOf=a=>{let best=-1,top=0;table.forEach((rows,i)=>{const r=rows.find(r=>r[1]===a);if(r&&r[0]>top){top=r[0];best=i}});return best};
  /* opening a person takes the chart to the place that mattered most in their life */
  const person=a=>{card(FPStyle.personCard(a));const i=placeOf(a);if(i>=0){const p=places[i];mark(`[data-p="${i}"]`);tagAt(X(p.lon),Y(p.lat),p.name);setView(around(X(p.lon),Y(p.lat),Math.min(view[2],26)),true)}},relative=i=>card(FPStyle.kinCard(i));
  const hit=s=>!q||s.toLowerCase().includes(q);
  function list(){let h='';
    if(tab==='voy'){let c=0;journeys.forEach((j,i)=>{if(!hit(j.label+' '+(j.from||'')+' '+(j.to||'')))return;const cen=j.year?Math.floor(j.year/100):99;
      if(cen!==c){c=cen;h+=`<h4>${c===99?'Other journeys':'The '+c+'00s'}</h4>`}h+=`<li><button data-j="${i}">${esc(j.label)}<small>${j.year||''}</small></button></li>`})}
    else if(tab==='pla'){const by={};places.forEach((p,i)=>{if(hit(p.name+' '+(p.country||'')))(by[p.country||'Elsewhere']=by[p.country||'Elsewhere']||[]).push([p,i])});
      Object.keys(by).sort().forEach(c=>{h+=`<h4>${esc(c)}</h4>`+by[c].map(([p,i])=>`<li><button data-p="${i}">${esc(p.name)}<small>${esc(p.kind||'')}</small></button></li>`).join('')})}
    else{h+='<h4>Ancestors</h4>'+people.filter(p=>hit(p.name+' '+(p.full||''))).slice(0,q?120:40).map(p=>`<li><button data-a="${p.ahn}">${esc(p.name)}<small>${esc(POV.rel(p.ahn))}${yrs(p)?', '+yrs(p):''}</small></button></li>`).join('');
      if(q)h+='<h4>Relatives</h4>'+D.kin.map((k,i)=>[k,i]).filter(([k])=>hit(k.name)).slice(0,120).map(([k,i])=>`<li><button data-k="${i}">${esc(k.name)}<small>${esc(POV.kinLine(k))}</small></button></li>`).join('');
      else h+='<h4>Type a name above to find anyone, relatives included</h4>'}
    $c('#ch-list').innerHTML=h||'<h4>Nothing by that name</h4>'}
  $c('#ch-reg').addEventListener('click',e=>{
    const t=e.target.closest('[data-t],[data-j],[data-p],[data-a],[data-k]');if(!t)return;const d=t.dataset;
    if(d.t){tab=d.t;root.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-selected',b===t));list();return}
    if(d.j)voyage(+d.j);else if(d.p)place(+d.p);else if(d.a)person(+d.a);else relative(+d.k);
    if(t.closest('#ch-list')){root.querySelectorAll('#ch-list .on').forEach(b=>b.classList.remove('on'));t.classList.add('on')}
    if(matchMedia('(max-width:860px)').matches)$c('#ch-reg').scrollIntoView({block:'start'})});
  $c('#ch-q').oninput=e=>{q=e.target.value.trim().toLowerCase();if(!q&&tab==='peo'){tab='voy';root.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-selected',b.dataset.t==='voy'))}if(q&&tab==='voy'&&!journeys.some(j=>hit(j.label+' '+(j.from||'')+' '+(j.to||'')))){tab='peo';root.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-selected',b.dataset.t==='peo'))}list()};
  const uses=[...svg.querySelectorAll('.pl')],order=places.map((p,i)=>i).sort((a,b)=>table[b].length-table[a].length);
  list();card(`<span class="rel">${journeys.length} voyages and ${places.length} places</span><h3>Where the family lived and sailed</h3><p>Choose a voyage or a place, or touch a mark on the chart. Scroll to draw nearer; drag to move.</p>`);
  /* the whole chart fills its frame: when the frame is taller than the chart's 2:1, more latitude is shown above and below
     (more to the north, where the family's countries are) instead of an empty band */
  const BASE=FULL.slice();
  function fit(){const r=svg.clientHeight/svg.clientWidth;if(!r)return false;const was=view.every((n,i)=>Math.abs(n-FULL[i])<.5);
    const h=Math.max(BASE[3],Math.min(BASE[2]*r,BASE[3]*1.9)),e=h-BASE[3];FULL[1]=-e*.6;FULL[3]=h;
    svg.querySelectorAll('.fit').forEach(x=>{x.setAttribute('y',FULL[1]);x.setAttribute('height',FULL[3])});
    if(was)setView(FULL);return true}
  setView(FULL);
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>fit()).observe(svg);
  const L=POV.link;if(L[0]==='p'&&P.has(+L[1])){tab='peo';list();person(+L[1])}
  else if(L[0]==='k'){const i=D.kin.findIndex(k=>k.name===decodeURIComponent(L[1]));if(i>=0)relative(i)}
};
