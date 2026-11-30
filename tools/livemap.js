/* Where the family lives now: a small world map with one mark per place a relative has given
   in their profile, and the list beneath. Needs window.FP_LAND, esc, T, POV, FPShare. */
const FPLiveMap=(()=>{
  const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  /* country: English, French, latitude and longitude of the main population centre, other spellings */
  const COUNTRIES=[['Mauritius','Maurice',-20.16,57.5,'ile maurice|l ile maurice|mu'],['Réunion','La Réunion',-20.88,55.45,'reunion island|ile de la reunion'],
    ['South Africa','Afrique du Sud',-26.2,28.05,'rsa|sa|republic of south africa'],['France','France',48.86,2.35,'fr'],
    ['United Kingdom','Royaume-Uni',51.51,-0.13,'uk|u k|great britain|britain|gb|england|scotland|wales|northern ireland|angleterre|ecosse|pays de galles|grande bretagne'],
    ['Ireland','Irlande',53.35,-6.26,'eire|republic of ireland'],['United States','États-Unis',40.71,-74.01,'usa|us|u s|u s a|america|united states of america|etats unis d amerique|amerique'],
    ['Canada','Canada',43.65,-79.38,''],['Australia','Australie',-33.87,151.21,''],['New Zealand','Nouvelle-Zélande',-36.85,174.76,'nz|aotearoa'],
    ['Switzerland','Suisse',47.37,8.54,'schweiz|svizzera'],['Belgium','Belgique',50.85,4.35,'belgie'],['Netherlands','Pays-Bas',52.37,4.9,'the netherlands|holland|hollande|nederland'],
    ['Germany','Allemagne',52.52,13.4,'deutschland'],['Spain','Espagne',40.42,-3.7,'espana'],['Portugal','Portugal',38.72,-9.14,''],['Italy','Italie',41.9,12.5,'italia'],
    ['Austria','Autriche',48.21,16.37,'osterreich'],['Luxembourg','Luxembourg',49.61,6.13,''],['Monaco','Monaco',43.74,7.42,''],['Sweden','Suède',59.33,18.07,'sverige'],
    ['Norway','Norvège',59.91,10.75,'norge'],['Denmark','Danemark',55.68,12.57,'danmark'],['Slovakia','Slovaquie',48.15,17.11,'slovensko|slovak republic'],
    ['Czechia','Tchéquie',50.08,14.44,'czech republic|republique tcheque|cesko'],['Poland','Pologne',52.23,21.01,'polska'],['Hungary','Hongrie',47.5,19.04,'magyarorszag'],
    ['Seychelles','Seychelles',-4.62,55.45,'les seychelles'],['Madagascar','Madagascar',-18.88,47.51,''],['Kenya','Kenya',-1.29,36.82,''],['Zimbabwe','Zimbabwe',-17.83,31.05,''],
    ['Namibia','Namibie',-22.56,17.08,''],['Botswana','Botswana',-24.65,25.91,''],['Mozambique','Mozambique',-25.97,32.57,'mocambique'],['India','Inde',19.08,72.88,''],
    ['Singapore','Singapour',1.35,103.82,''],['Hong Kong','Hong Kong',22.32,114.17,'hongkong|hk'],['China','Chine',31.23,121.47,'prc'],['Japan','Japon',35.68,139.69,''],
    ['United Arab Emirates','Émirats arabes unis',25.2,55.27,'uae|u a e|dubai|abu dhabi|emirats|emirates'],['Israel','Israël',32.08,34.78,''],
    ['Brazil','Brésil',-23.55,-46.63,'brasil'],['Argentina','Argentine',-34.6,-58.38,''],['Mexico','Mexique',19.43,-99.13,''],['Venezuela','Venezuela',10.48,-66.9,'']];
  /* city: name, latitude, longitude, index of its country above, other spellings */
  const CITIES=[['Port Louis',-20.16,57.5,0,'port louis mauritius'],['Curepipe',-20.32,57.52,0,''],['Grand Baie',-20.01,57.58,0,'grand bay|grand baie mauritius'],['Saint-Denis',-20.88,55.45,1,'st denis'],
    ['Durban',-29.86,31.02,2,''],['Cape Town',-33.92,18.42,2,'le cap|capetown'],['Johannesburg',-26.2,28.05,2,'joburg|jhb'],['Paris',48.86,2.35,3,''],['Bordeaux',44.84,-0.58,3,''],
    ['Lyon',45.76,4.84,3,'lyons'],['London',51.51,-0.13,4,'londres'],['Dartford',51.45,0.22,4,''],['Poole',50.72,-1.98,4,''],['Vancouver',49.28,-123.12,7,''],['Toronto',43.65,-79.38,7,''],
    ['Montreal',45.5,-73.57,7,''],['San Francisco',37.77,-122.42,6,'sf'],['New York',40.71,-74.01,6,'new york city|nyc'],['Los Angeles',34.05,-118.24,6,'la'],['Sydney',-33.87,151.21,8,''],
    ['Melbourne',-37.81,144.96,8,''],['Perth',-31.95,115.86,8,''],['Geneva',46.2,6.14,10,'geneve|genf'],['Madrid',40.42,-3.7,14,''],['Brussels',50.85,4.35,11,'bruxelles|brussel']];
  const index=rows=>{const m=new Map();rows.forEach((r,i)=>[r[0],typeof r[1]==='string'?r[1]:'',...r[4].split('|')].forEach(k=>{k=norm(k);if(k&&!m.has(k))m.set(k,i)}));return m};
  const CI=index(COUNTRIES),TI=index(CITIES);
  /* plain longitude and latitude, 2 units to a degree, cropped to latitudes 70 to -50 */
  const K=2,W=360*K,H=120*K,X=lon=>(lon+180)*K,Y=lat=>(70-lat)*K;
  let land=null;
  function landPath(){
    if(land!==null)return land;const L=window.FP_LAND;if(!L)return land='';
    const [sx,sy]=L.transform.scale,[tx,ty]=L.transform.translate;
    const arcs=L.arcs.map(a=>{let x=0,y=0;return a.map(p=>{x+=p[0];y+=p[1];return[x*sx+tx,y*sy+ty]})});
    const ring=r=>{let pts=[];r.forEach(i=>{const a=i<0?arcs[~i].slice().reverse():arcs[i];pts=pts.concat(pts.length?a.slice(1):a)});
      let d='',prev=null;pts.forEach(p=>{const jump=prev&&Math.abs(p[0]-prev[0])>180;d+=(prev&&!jump?'L':'M')+X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1);prev=p});return d};
    let d='';L.objects.land.geometries.forEach(g=>(g.type==='Polygon'?[g.arcs]:g.arcs).forEach(poly=>poly.forEach(r=>d+=ring(r)+'Z')));
    return land=d;
  }
  const CSS=`.fp-dlg{--lm-land:#D9E2E6;--lm-mark:#14233B}
html[data-theme="night"] .fp-dlg{--lm-land:#1D2D4D;--lm-mark:#eef1f8}
.fp-dlg .lm-map svg rect{fill:var(--d-bg)}
.fp-dlg .lm-map svg path{fill:var(--lm-land)}
.fp-dlg .lm-map{position:relative;margin:14px 0 6px;background:var(--d-bg);border:1px solid var(--d-hair);border-radius:4px;overflow:hidden}
.fp-dlg .lm-map svg{display:block;width:100%;height:auto}
.fp-dlg .lm-dot{position:absolute;box-sizing:content-box;min-width:0;min-height:0;padding:0;margin:0;border:2px solid var(--d-bg);border-radius:50%;background:var(--lm-mark);transform:translate(-50%,-50%);cursor:pointer}
.fp-dlg .lm-dot::before{content:"";position:absolute;inset:-9px;border-radius:50%}
.fp-dlg .lm-dot:hover,.fp-dlg .lm-dot[aria-pressed=true]{background:var(--d-mut)}
.fp-dlg .lm-dot:focus-visible,.fp-dlg .lm-who:focus-visible{outline:2px solid var(--d-ok);outline-offset:2px}
.fp-dlg .lm-count{color:var(--d-fg);margin:10px 0 4px}
.fp-dlg .lm-list h3{margin:16px 0 2px;color:var(--d-fg)}
.fp-dlg .lm-place{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 14px;padding:2px 8px;margin:0 -8px;border-radius:4px;scroll-margin:12px}
.fp-dlg .lm-place.lm-on{background:var(--d-soft)}
.fp-dlg .lm-city{color:var(--d-mut);font-size:.9em;flex:0 0 100%}
.fp-dlg .lm-who{min-height:44px;min-width:0;padding:0;border:0;border-radius:0;background:none;color:var(--d-fg);font:inherit;text-align:left;text-decoration:underline;text-decoration-color:var(--d-hair);text-underline-offset:3px;cursor:pointer}
.fp-dlg .lm-who:hover{text-decoration-color:var(--d-fg)}
.fp-dlg .lm-none{display:flex;align-items:center;gap:12px;margin:14px 0}
.fp-dlg .lm-none p{margin:0}
.fp-dlg .lm-ring{flex:none;box-sizing:border-box;width:14px;height:14px;border:1.5px solid var(--d-line);border-radius:50%}`;
  const att=s=>esc(s).replace(/"/g,'&quot;');
  const nRel=n=>n===1?T('1 relative','1 membre de la famille'):T(n+' relatives',n+' membres de la famille');

  function open(profiles){
    const title=T('Where the family lives now','Où vit la famille aujourd\'hui'),groups=new Map(),marks=new Map(),else_=new Map();let total=0;
    (profiles||[]).forEach(p=>{
      const d=(p&&p.data)||{},c=String(d.country||'').trim(),t=String(d.city||'').trim();if(!p||!p.person||(!c&&!t))return;
      const ti=TI.get(norm(t));let ci=CI.get(norm(c));if(ci===undefined&&!c&&ti!==undefined)ci=CITIES[ti][3];
      total++;
      if(ci===undefined){const k=norm(c)||norm(t);if(!else_.has(k))else_.set(k,{label:[t,c].filter(Boolean).join(', '),names:[]});else_.get(k).names.push(p.person);return}
      const own=ti!==undefined&&CITIES[ti][3]===ci,C=COUNTRIES[ci],lat=own?CITIES[ti][1]:C[2],lon=own?CITIES[ti][2]:C[3],mk=lat+','+lon;
      const city=own?CITIES[ti][0]:t,gk=ci+'|'+norm(city);
      if(!marks.has(mk))marks.set(mk,{id:marks.size,lat,lon,n:0,label:(own?city+', ':'')+T(C[0],C[1])});marks.get(mk).n++;
      if(!groups.has(gk))groups.set(gk,{ci,city,mark:marks.get(mk).id,names:[]});groups.get(gk).names.push(p.person);
    });
    const who=n=>`<button type="button" class="lm-who" data-lm-p="${att(n)}">${esc(n)}</button>`;
    const place=(g,m)=>`<div class="lm-place"${m===undefined?'':` data-lm-g="${m}"`}>${g.city||g.label?`<span class="lm-city">${esc(g.city||g.label)}</span>`:''}${g.names.sort((a,b)=>a.localeCompare(b)).map(who).join('')}</div>`;
    const cname=i=>T(COUNTRIES[i][0],COUNTRIES[i][1]),byC=new Map();
    [...groups.values()].forEach(g=>{if(!byC.has(g.ci))byC.set(g.ci,[]);byC.get(g.ci).push(g)});
    const cs=[...byC.keys()].sort((a,b)=>cname(a).localeCompare(cname(b))),m=cs.length+else_.size;
    const list=cs.map(i=>`<h3>${esc(cname(i))}</h3>`+byC.get(i).sort((a,b)=>!a.city-!b.city||a.city.localeCompare(b.city)).map(g=>place(g,g.mark)).join('')).join('')+
      (else_.size?`<h3>${T('Elsewhere','Ailleurs')}</h3>`+[...else_.values()].sort((a,b)=>a.label.localeCompare(b.label)).map(g=>place(g)).join(''):'');
    const dots=[...marks.values()].sort((a,b)=>b.lat-a.lat||a.lon-b.lon).map(k=>{const s=Math.min(9,5+k.n-1);
      return`<button type="button" class="lm-dot" data-lm-m="${k.id}" aria-pressed="false" aria-label="${att(k.label+': '+nRel(k.n))}" title="${att(k.label)}" style="left:${(X(k.lon)/W*100).toFixed(2)}%;top:${(Y(k.lat)/H*100).toFixed(2)}%;width:${s}px;height:${s}px"></button>`}).join('');
    const map=`<div class="lm-map"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${att(T('World map of where the family lives','Carte du monde des lieux où vit la famille'))}"><rect width="${W}" height="${H}" fill="#fff"/><path d="${landPath()}" fill="#D9E2E6"/></svg>${dots}</div>`;
    const count=nRel(total)+' '+(m===1?T('in 1 country','dans 1 pays'):T('in '+m+' countries','dans '+m+' pays'));
    const body=total?`${map}<p class="lm-count">${count}</p><div class="lm-list">${list}</div>`
      :`<div class="lm-none"><span class="lm-ring" aria-hidden="true"></span><p>${T('No one has said where they live yet. Add your own place in your profile and you will be the first mark on the map.','Personne n\'a encore indiqué où il vit. Ajoutez votre lieu dans votre profil et vous serez le premier point sur la carte.')}</p></div>
        <div class="row"><button type="button" data-lm-edit>${T('Add my place','Ajouter mon lieu')}</button></div>`;
    const ov=POV.dialog('fp-livemap',title,`<style>${CSS}</style><h2>${esc(title)}</h2>${body}`);
    ov.addEventListener('click',e=>{
      const t=e.target&&e.target.closest?e.target.closest('[data-lm-m],[data-lm-p],[data-lm-edit]'):null;if(!t)return;
      if(t.hasAttribute('data-lm-edit')){ov.close();FPShare.edit();return}
      if(t.hasAttribute('data-lm-p')){ov.close();FPShare.profile(t.getAttribute('data-lm-p'));return}
      const id=t.getAttribute('data-lm-m'),calm=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;let first=null;
      ov.querySelectorAll('.lm-dot').forEach(b=>b.setAttribute('aria-pressed',String(b===t)));
      ov.querySelectorAll('.lm-place').forEach(g=>{const on=g.getAttribute('data-lm-g')===id;g.classList.toggle('lm-on',on);if(on&&!first)first=g});
      if(first)first.scrollIntoView({block:'nearest',behavior:calm?'auto':'smooth'});
    });
    return ov;
  }
  return{open};
})();
