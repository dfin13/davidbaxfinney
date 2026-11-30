/* Styles: the same archive, shown different ways. The choice is kept per browser ('fp.style').
   To add one: list it here, then write a file that starts with
     if(FPStyle.current!=='its-id')return;  FPStyle.takeOver();
   and add it to build_portal.py. This file also holds what every style shares:
   the one menu (who is viewing, style, sign out) and the person and relative cards. */
const FPStyle=(()=>{
  const KEY='fp.style';
  const list=[
    {id:'stars',name:'Star map',blurb:'Every light is a person. This is the main view.',bg:'#0A1020',fg:'#EEF2F6',art:'<path d="M8 26L20 14 34 20 46 8" stroke-opacity=".5"/><circle cx="8" cy="26" r="2.2" fill="#E9BD5B" stroke="none"/><circle cx="20" cy="14" r="2" fill="currentColor"/><circle cx="34" cy="20" r="2" fill="currentColor"/><circle cx="46" cy="8" r="2" fill="currentColor"/><circle cx="30" cy="30" r="1.2" fill="currentColor"/><circle cx="42" cy="26" r="1.2" fill="currentColor"/>'},
    {id:'oldmap',name:'Old chart',blurb:'An antique sea chart of where the family lived and sailed.',bg:'#EFE3C8',fg:'#3B2A1A',art:'<path d="M6 10c6-4 12 0 14 5s-3 9-9 8-9-9-5-13zM34 18c5-2 11 1 12 6s-6 7-10 4-4-8-2-10z" fill="#F7EFD9"/><path d="M16 18Q28 4 40 22" stroke="#9C3B24" stroke-dasharray="3 2"/>'},
    {id:'tree',name:'Family tree',blurb:'One couple and everyone descended from them.',bg:'#F7F5EF',fg:'#1F3A2D',art:'<rect x="14" y="5" width="11" height="7"/><rect x="29" y="5" width="11" height="7"/><path d="M25 8.5h4M27 8.5v8M10 16.5h34M10 16.5v5M27 16.5v5M44 16.5v5"/><rect x="5" y="21.5" width="10" height="7"/><rect x="22" y="21.5" width="10" height="7"/><rect x="39" y="21.5" width="10" height="7"/>'},
    {id:'timeline',name:'Timeline',blurb:'Every birth, voyage and story on one line of years.',bg:'#1E1B18',fg:'#EDE8DF',art:'<path d="M14 4v28"/><circle cx="14" cy="9" r="2" fill="currentColor"/><circle cx="14" cy="18" r="2" fill="currentColor"/><circle cx="14" cy="27" r="2" fill="currentColor"/><path d="M21 9h22M21 18h16M21 27h20" stroke-opacity=".6"/>'},
    {id:'classic',name:'Classic',blurb:'Plain lists to read: ancestors, relatives, stories.',bg:'#E9EEF0',fg:'#14233B',art:'<path d="M7 9h16M7 15h13M7 21h16M7 27h11" stroke-opacity=".7"/><rect x="29" y="7" width="19" height="22" fill="#FBFCFC" stroke="none"/><path d="M32 12h10M32 17h13M32 21h12"/>'},
  ];
  let current=FPStore.get(KEY)||'stars';
  document.documentElement.dataset.size=FPStore.get('fp.size')||'1';   /* text size, chosen in the menu */
  if(!list.some(s=>s.id===current))current='stars';
  const set=id=>{FPStore.set(KEY,id);location.hash='';location.reload()};
  function signOut(){['fp.key','fp.token','fp.person','fp.viewer','fp.until'].forEach(k=>{FPStore.del(k);try{sessionStorage.removeItem(k)}catch(e){}});location.hash='';location.reload()}
  function menu(){
    const ov=POV.dialog('fp-menu-dlg','Menu',`<h2>Viewing as ${esc(POV.meName())}</h2>
      <p>Every relationship is described from this person's place in the family.</p>
      <div class="row" style="margin-top:0"><button class="who">${T('View as someone else','Voir comme quelqu\u2019un d\u2019autre')}</button><button class="mine">${T('My profile','Mon profil')}</button></div>
      <div class="row"><button class="how">${T('How are we related?','Quel est notre lien ?')}</button><button class="add">${T('Add or correct something','Ajouter ou corriger')}</button><button class="now">${T('The family today','La famille aujourd\u2019hui')}</button>${typeof FPStory!=='undefined'?`<button class="tale">${T('Stories, one at a time','Les histoires, une à une')}</button>`:''}</div>
      <h3>${T('Look of the star map','Apparence de la carte du ciel')}</h3>
      <div class="row" style="margin-top:0">${[['night',T('Night','Nuit')],['chart',T('Old chart','Carte ancienne')],['day',T('Daylight','Jour')]].map(k=>`<button class="skin" data-skin="${k[0]}" aria-pressed="${current==='stars'&&(FPStore.get('fp.skin')||'night')===k[0]}">${k[1]}</button>`).join('')}</div>
      <h3>${T('Other ways to look','Autres vues')}</h3>
      <style>#fp-menu-dlg .sty{display:grid;grid-template-columns:54px 1fr;gap:14px;align-items:center;width:100%;text-align:left;margin-top:8px}
#fp-menu-dlg .sty[aria-pressed=true]{border:2px solid #14233B}
#fp-menu-dlg i{display:block;height:36px;border-radius:5px;overflow:hidden;border:1px solid #cfd6dc}#fp-menu-dlg i svg{display:block;width:54px;height:36px}
#fp-menu-dlg strong{display:block;font-weight:500}#fp-menu-dlg small{color:#55677A;font-size:14px}</style>
      ${list.map(s=>`<button class="sty" data-id="${s.id}" aria-pressed="${s.id===current}"><i style="background:${s.bg};color:${s.fg}"><svg viewBox="0 0 54 36" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">${s.art}</svg></i><span><strong>${s.name}</strong><small>${s.blurb}</small></span></button>`).join('')}
      <h3>${T('Text size','Taille du texte')}</h3>
      <div class="row" style="margin-top:0">${[['1',T('Normal','Normale')],['2',T('Large','Grande')],['3',T('Larger','Très grande')]].map(z=>`<button class="size" data-z="${z[0]}" aria-pressed="${(FPStore.get('fp.size')||'1')===z[0]}">${z[1]}</button>`).join('')}</div>
      <div class="row"><button class="out">${T('Sign out','Se déconnecter')}</button></div>`);
    ov.querySelectorAll('.size').forEach(b=>b.onclick=()=>{FPStore.set('fp.size',b.dataset.z);document.documentElement.dataset.size=b.dataset.z;ov.querySelectorAll('.size').forEach(x=>x.setAttribute('aria-pressed',x===b))});
    ov.querySelector('.who').onclick=()=>{ov.remove();POV.picker()};
    const share=(sel,fn)=>ov.querySelector(sel).onclick=()=>{ov.remove();if(window.FPShare||typeof FPShare!=='undefined')fn()};
    share('.mine',()=>FPShare.profile(POV.person||POV.meName()));share('.add',()=>FPShare.contribute(''));share('.now',()=>FPShare.today());
    ov.querySelector('.how').onclick=()=>{ov.remove();related()};
    const tale=ov.querySelector('.tale');if(tale)tale.onclick=()=>{ov.remove();FPStory.open()};
    ov.querySelector('.out').onclick=signOut;
    ov.querySelectorAll('.skin').forEach(b=>b.onclick=()=>{try{localStorage.setItem('fp.skin',b.dataset.skin)}catch(e){}FPStore.set('fp.skin',b.dataset.skin);set('stars')}); /* a look belongs to the star map, so choosing one goes there */
    ov.querySelectorAll('.sty').forEach(b=>b.onclick=()=>b.dataset.id===current?ov.close():set(b.dataset.id));
    ov.querySelector('.who').focus();
  }
  /* ---------- how are two people related? ---------- */
  const everyone=()=>people.map(p=>({label:p.name,ref:{a:p.ahn}})).concat(D.kin.map((k,i)=>({label:k.name,ref:{k:i}})));
  function related(first){const all=everyone(),find=n=>all.find(o=>o.label.toLowerCase()===n.trim().toLowerCase());
    const ov=POV.dialog('fp-rel',T('How are we related?','Quel est notre lien ?'),`<h2>${T('How are two people related?','Quel lien entre deux personnes ?')}</h2>
      <style>#fp-rel .ans{margin-top:16px;padding-top:14px;border-top:1px solid #cfd6dc}#fp-rel .ans b{font-weight:500;font-size:19px;display:block;margin-bottom:10px}
#fp-rel .top{text-align:center;font-weight:500;padding:8px;border:1px solid #7A8A94;border-radius:6px}#fp-rel .legs{display:grid;grid-template-columns:1fr 1fr;gap:12px}
#fp-rel .legs ol{list-style:none;margin:0;padding:0}#fp-rel .legs li{padding:6px 8px;text-align:center}#fp-rel .legs li::before{content:'';display:block;width:1px;height:12px;background:#7A8A94;margin:0 auto 6px}
#fp-rel .legs li:last-child{font-weight:500;background:#F1F4F6;border-radius:6px}</style>
      <datalist id="fp-names">${all.map(o=>`<option value="${esc(o.label)}">`).join('')}</datalist>
      <label>${T('One person','Une personne')}<input class="a" list="fp-names" autocomplete="off" value="${esc(first||POV.meName())}"></label>
      <label>${T('Another person','Une autre personne')}<input class="b" list="fp-names" autocomplete="off" placeholder="${T('Type a name','Tapez un nom')}"></label>
      <div class="ans" aria-live="polite" hidden></div>`);
    const out=ov.querySelector('.ans'),a=ov.querySelector('.a'),b=ov.querySelector('.b');
    const go=()=>{const A=find(a.value),B=find(b.value);if(!A||!B){out.hidden=true;return}const r=POV.between(A.ref,B.ref);out.hidden=false;
      if(r.same)out.innerHTML=`<b>${T('That is the same person.','C\u2019est la m\u00eame personne.')}</b>`;
      else if(r.none)out.innerHTML=`<b>${T('No blood tie is recorded between them.','Aucun lien de sang connu entre eux.')}</b><p>${T('They may be linked by marriage, or through a line the archive does not hold yet.','Ils sont peut-\u00eatre li\u00e9s par mariage, ou par une branche encore absente.')}</p>`;
      else{if(navigator.vibrate)try{navigator.vibrate(8)}catch(e){}out.innerHTML=`<b>${esc(B.label)} ${T('is','est')} ${esc(A.label)}${T("'s ",' : ')}<em class="fp-gold">${esc(r.label)}</em></b>${typeof FPCard!=='undefined'?`<div class="row" style="margin:0 0 12px"><button class="mk">${T('Make a share card','Créer une carte à partager')}</button></div>`:''}${r.top?`<div class="top">${esc(r.top)}</div><div class="legs"><ol>${r.left.slice().reverse().map(n=>`<li>${esc(n)}</li>`).join('')}</ol><ol>${r.right.slice().reverse().map(n=>`<li>${esc(n)}</li>`).join('')}</ol></div>`:''}`}};
    a.oninput=b.oninput=go;b.focus();go();
    out.addEventListener('click',e=>{if(e.target.closest('.mk')){const A=find(a.value),B=find(b.value);if(A&&B)FPCard.open(A.ref,B.ref)}})}
  /* the one header button every style carries */
  function button(cls){const first=POV.meName().split(' ')[0];const b=el('button',{class:cls||'fp-menu',title:'Who is viewing, style, sign out'},'Viewing as '+esc(first));b.onclick=menu;return b}
  /* a full-screen style takes the page: the star map underneath stops drawing and leaves the tab order */
  function takeOver(){document.querySelectorAll('header.bar,.subtabs,.view').forEach(e=>e.hidden=true);try{window.Globe&&Globe.stop()}catch(e){}}
  const bar=document.querySelector('header.bar');if(bar)bar.appendChild(button());

  /* ---------- shared cards ---------- */
  const alive=x=>!x.d&&!!(x.liv||(x.b&&x.b>1935));
  const yrs=x=>alive(x)?(x.b?T('Born ','Naissance ')+x.b:''):x.b||x.d?`${x.b||'?'}\u2013${x.d||'?'}`:'';   /* the living have no end year */
  const FAM={4:'#ff7391',5:'#f0ab45',6:'#5b93ff',7:'#35d0c0'},quarter=a=>{while(a>7)a=Math.floor(a/2);return a>=4?a:0};
  const fam=a=>FAM[quarter(a)]?`<i class="fp-fam" style="background:${FAM[quarter(a)]}"></i>`:'';
  const edge=a=>FAM[quarter(a)]?`<i class="fp-edge" style="background:${FAM[quarter(a)]}"></i>`:'';   /* which side of the family you are on */
  {const st=el('style',{});st.textContent=`.fp-ring{display:inline-block;width:12px;height:12px;border:1.5px solid currentColor;border-radius:50%;opacity:.5;margin-right:8px;vertical-align:-1px}.fp-edge{display:block;width:28px;height:3px;border-radius:2px;margin:0 0 12px;opacity:.85}`;document.head.appendChild(st)}
  const people=[...P.values()].filter(p=>!p.ph).sort((a,b)=>a.ahn-b.ahn);
  const go=(a,label)=>P.has(a)&&!P.get(a).ph?`<button data-a="${a}">${label?label+': ':''}${esc(P.get(a).name)}</button>`:'';
  /* what you can do with anyone: see how you are related, add to them, copy a link; the living also have a profile */
  const tools=(name,hash,living)=>`<div class="go fp-tools">${living?`<button data-prof="${esc(name)}">${T('Profile','Profil')}</button>`:''}<button data-how="${esc(name)}">${T('How are we related?','Notre lien ?')}</button><button data-fix="${esc(name)}">${T('Add or correct','Ajouter ou corriger')}</button><button data-card="${hash}">${T('Share card','Carte à partager')}</button><button data-link="${hash}">${T('Copy link','Copier le lien')}</button></div>`;
  document.addEventListener('click',e=>{const h=e.target.closest('[data-how]'),l=e.target.closest('[data-link]');
    if(h)related(h.dataset.how);
    const c=e.target.closest('[data-card]');   /* a share card of how the viewer and this person are related */
    if(c&&typeof FPCard!=='undefined'){const me=POV.meRef(),m=c.dataset.card.match(/^(p|k)=(.+)$/),ref=m[1]==='p'?{a:+m[2]}:{k:D.kin.findIndex(k=>k.name===decodeURIComponent(m[2]))};
      if(me)FPCard.open(me,ref);else related(POV.nameOf(ref))}
    if(l){const url=location.origin+location.pathname+'#'+l.dataset.link;(navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).then(()=>{l.textContent=T('Link copied','Lien copi\u00e9')},()=>{prompt(T('Copy this link','Copiez ce lien'),url)})}});
  /* the way from the viewer to this person, by first names: You, Cécile, Joseph and Andrée, Gaetan */
  const short=n=>n.split(' and ').map(x=>x.split(' ')[0]).join(T(' and ',' et '));
  function trail(ref){const me=POV.meRef();if(!me)return'';let r;try{r=POV.between(me,ref)}catch(e){return''}
    if(!r||r.same||r.none||!r.top)return'';const way=r.left.concat([r.top],r.right.slice().reverse());if(way.length<3||way.length>8)return'';
    return`<span class="fp-trail">${way.map((n,i)=>esc(i?short(n):T('You','Vous'))).join(' › ')}</span>`}
  /* a gap is an invitation, said once and quietly */
  const ask=(name,gap)=>`<p class="fp-ask"><i class="fp-ring"></i>${gap} <button data-fix="${esc(name)}">${T('Do you know?','Le savez-vous ?')}</button></p>`;
  /* a living relative's own photo, when they have added one */
  let pics=null;const fill=n=>{const set=()=>{const u=pics&&pics[n.dataset.avatar];if(u){n.style.backgroundImage=`url("${u}")`;n.classList.add('on')}};
    if(pics)return set();if(typeof FPShare==='undefined'||!FPStore.get('fp.token'))return;FPShare.photos().then(p=>{pics=p||{};set()}).catch(()=>{pics={}})};
  new MutationObserver(m=>m.forEach(x=>x.addedNodes.forEach(n=>{if(n.nodeType===1)(n.matches('[data-avatar]')?[n]:[...n.querySelectorAll('[data-avatar]')]).forEach(fill)}))).observe(document.body,{childList:true,subtree:true});
  function personCard(a){const p=P.get(a);if(!p)return'';const pr=((D.profiles||[]).find(x=>x.ahn===a)||{}).text;
    return`${edge(a)}${trail({a})}<span class="rel">${fam(a)}${esc(POV.rel(a))}</span><h3${alive(p)?' class="fp-liv" title="'+T('Living','En vie')+'"':''}>${esc(p.full||p.name)}</h3><div class="yrs">${yrs(p)}${p.bp?', born at '+esc(p.bp):''}</div>
      ${p.occ?`<p><i>${esc(p.occ)}</i></p>`:''}<p>${esc(pr||p.note||'')}</p>
      ${!p.b?ask(p.name,T('We do not know when '+esc(p.name.split(' ')[0])+' was born.','Nous ignorons la date de naissance de '+esc(p.name.split(' ')[0])+'.')):''}
      <div class="go">${go(a*2,'Father')}${go(a*2+1,'Mother')}${a>1?go(Math.floor(a/2),'Child'):''}</div>${tools(p.name,'p='+a)}`}
  function kinCard(i){const k=D.kin[i];if(!k)return'';
    return`${alive(k)?`<span class="fp-av" data-avatar="${esc(k.name)}">${esc(k.name.charAt(0))}</span>`:''}${edge(k.near)}${k.pos?trail({k:i}):''}<span class="rel">${fam(k.near)}${esc(POV.kinLine(k))}</span><h3${alive(k)?' class="fp-liv" title="'+T('Living','En vie')+'"':''}>${esc(k.name)}</h3><div class="yrs">${yrs(k)}</div>
      ${k.sp?`<p>Married ${esc(k.sp)}.</p>`:''}<p>${esc(k.note||'')}</p>${!k.b?ask(k.name,T('We do not know when '+esc(k.name.split(' ')[0])+' was born.','Nous ignorons la date de naissance de '+esc(k.name.split(' ')[0])+'.')):''}<div class="go">${go(k.near,'Nearest ancestor')}</div>${tools(k.name,'k='+encodeURIComponent(k.name),k.liv)}`}
  return{current,set,menu,button,takeOver,list,yrs,alive,people,go,personCard,kinCard,signOut,related};
})();
