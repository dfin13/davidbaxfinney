/* Styles: the same archive, shown different ways. The choice is kept per browser ('fp.style').
   To add one: list it here, then write a file that starts with
     if(FPStyle.current!=='its-id')return;  FPStyle.takeOver();
   and add it to build_portal.py. This file also holds what every style shares:
   the one menu (who is viewing, style, sign out) and the person and relative cards. */
const FPStyle=(()=>{
  const KEY='fp.style';
  const list=[];   /* the site has one look; the star map's own looks are chosen in the menu */

  let current=FPStore.get(KEY)||'stars';
  document.documentElement.dataset.size=FPStore.get('fp.size')||'1';   /* text size, chosen in the menu */
  if(!list.some(s=>s.id===current))current='stars';
  const set=id=>{FPStore.set(KEY,id);location.hash='';location.reload()};
  function signOut(){['fp.key','fp.token','fp.person','fp.viewer','fp.until','fp.pkey','fp.pfile','fp.pkeys'].forEach(k=>{FPStore.del(k);try{sessionStorage.removeItem(k)}catch(e){}});location.hash='';location.reload()}
  /* ---------- the two header panels: your profile, and settings ---------- */
  const initial=n=>esc((n||'?').trim().charAt(0).toUpperCase());
  function profilePanel(){
    const me=POV.person||POV.meName(),as=POV.meName(),other=POV.person&&as!==POV.person;
    const ov=POV.dialog('fp-me','Profile',`<div class="fp-who"><span class="fp-av" data-avatar="${esc(me)}">${initial(me)}</span><div><h2>${esc(me)}</h2>
      <p>${other?T('Viewing the family as ','Vous voyez la famille comme ')+esc(as):T('The family is shown from where you stand.','La famille est montrée depuis votre place.')}</p></div></div>
      <div class="row" style="margin-top:0"><button class="main mine">${T('My profile','Mon profil')}</button><button class="sent">${T('What I have sent','Ce que j\u2019ai envoyé')}</button><button class="who">${T('View as someone else','Voir comme quelqu\u2019un d\u2019autre')}</button></div>
      ${typeof FPDNA!=='undefined'&&(FPStore.get('fp.pkey')||others().length)?`${FPStore.get('fp.pkey')?`<button class="main mydna" style="width:100%;margin:0 0 4px">${T('My DNA','Mon ADN')}</button>`:''}${others().map((o,i)=>`<button class="odna" data-i="${i}" style="width:100%;margin:0 0 4px">${T('DNA','ADN')}: ${esc(o.person)}</button>`).join('')}<p style="margin:6px 0 0;font-size:13px">${T('Private. Each page opens only for its owner and those they allow.','Privé. Chaque page ne s\u2019ouvre que pour son titulaire et ceux qu\u2019il autorise.')}</p>`:''}
      <h3>${T('The family','La famille')}</h3>
      <div class="row" style="margin-top:0"><button class="how">${T('How are we related?','Quel est notre lien ?')}</button><button class="now">${T('The family today','La famille aujourd\u2019hui')}</button><button class="add">${T('Add or correct something','Ajouter ou corriger')}</button></div>
      <div class="row"><button class="out">${T('Sign out','Se déconnecter')}</button></div>`);
    const go=(sel,fn)=>ov.querySelector(sel).onclick=()=>{ov.remove();fn()};
    const md=ov.querySelector('.mydna');if(md)md.onclick=()=>{ov.remove();openMine()};ov.querySelectorAll('.odna').forEach(b=>b.onclick=()=>{const o=others()[+b.dataset.i];ov.remove();openMine(o.key,o.file)});
    go('.mine',()=>FPShare.profile(me));go('.sent',()=>FPShare.mine());go('.who',()=>POV.picker());
    go('.how',()=>related());go('.now',()=>FPShare.today());go('.add',()=>FPShare.contribute(''));
    ov.querySelector('.out').onclick=signOut;ov.querySelector('.mine').focus();
  }
  function settingsPanel(){
    const size=FPStore.get('fp.size')||'1',lang=FPStore.get('fp.lang')==='fr'?'fr':'en';
    const pick=(cls,items,cur)=>`<div class="row" style="margin-top:0">${items.map(k=>`<button class="${cls}" data-v="${k[0]}" aria-pressed="${k[0]===cur}">${k[1]}</button>`).join('')}</div>`;
    const ov=POV.dialog('fp-set','Settings',`<h2>${T('Settings','Réglages')}</h2>
      <h3>${T('Text size','Taille du texte')}</h3>${pick('size',[['1',T('Normal','Normale')],['2',T('Large','Grande')],['3',T('Larger','Très grande')]],size)}
      <h3>${T('Language','Langue')}</h3>${pick('lang',[['en','English'],['fr','Français']],lang)}`);
    ov.querySelectorAll('.size').forEach(b=>b.onclick=()=>{FPStore.set('fp.size',b.dataset.v);document.documentElement.dataset.size=b.dataset.v;ov.querySelectorAll('.size').forEach(x=>x.setAttribute('aria-pressed',x===b))});
    ov.querySelectorAll('.lang').forEach(b=>b.onclick=()=>{FPStore.set('fp.lang',b.dataset.v);location.reload()});
  }
  const menu=profilePanel;
  /* a person's own private file: fetched and opened with a key only their sign-in receives */
  /* other people's private pages this sign-in may open, as the server listed them */
  function others(){try{return JSON.parse(FPStore.get('fp.pkeys')||'[]')}catch(e){return[]}}
  async function openMine(k0,f0){
    const key=k0||FPStore.get('fp.pkey'),file=f0||FPStore.get('fp.pfile');if(!key||!file)return;
    try{const b=new Uint8Array(await (await fetch(file,{cache:'no-cache'})).arrayBuffer());
      const k=await crypto.subtle.importKey('raw',Uint8Array.from(atob(key),c=>c.charCodeAt(0)),'AES-GCM',false,['decrypt']);
      const z=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(3,15)},k,b.slice(15));
      const txt=await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
      FPDNA.open(JSON.parse(txt))}
    catch(e){POV.dialog('fp-mine',T('My DNA','Mon ADN'),`<h2>${T('My DNA','Mon ADN')}</h2><p>${T('Your results are not ready yet. They will appear here as soon as the analysis is finished.','Vos résultats ne sont pas encore prêts. Ils apparaîtront ici dès que l\u2019analyse sera terminée.')}</p>`)}}
  /* ---------- how are two people related? ---------- */
  const everyone=()=>people.map(p=>({label:p.name,ref:{a:p.ahn}})).concat(D.kin.map((k,i)=>({label:k.name,ref:{k:i}})));
  function related(first){const all=everyone(),find=n=>all.find(o=>o.label.toLowerCase()===n.trim().toLowerCase());
    const ov=POV.dialog('fp-rel',T('How are we related?','Quel est notre lien ?'),`<h2>${T('How are two people related?','Quel lien entre deux personnes ?')}</h2>
      <style>#fp-rel .ans{margin-top:16px;padding-top:14px;border-top:1px solid var(--d-hair)}#fp-rel .ans b{font-weight:500;font-size:19px;display:block;margin-bottom:10px}
#fp-rel .top{text-align:center;font-weight:500;padding:8px;border:1px solid var(--d-line);border-radius:6px}#fp-rel .legs{display:grid;grid-template-columns:1fr 1fr;gap:12px}
#fp-rel .legs ol{list-style:none;margin:0;padding:0}#fp-rel .legs li{padding:6px 8px;text-align:center}#fp-rel .legs li::before{content:'';display:block;width:1px;height:12px;background:var(--d-line);margin:0 auto 6px}
#fp-rel .legs li:last-child{font-weight:500;background:var(--d-soft);border-radius:6px}</style>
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
  /* the header carries two things: your picture (your profile) and settings */
  function button(){const me=POV.person||POV.meName(),w=el('span',{class:'fp-acct'});
    const a=el('button',{class:'fp-face','aria-label':T('Your profile','Votre profil'),title:me},`<span class="fp-av" data-avatar="${esc(me)}">${initial(me)}</span>`);a.onclick=profilePanel;
    const g=el('button',{class:'fp-gear','aria-label':T('Settings','Réglages'),title:T('Settings','Réglages')},'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 12h3M11 12h9M4 17h12M20 17h0"/><circle cx="16" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="18" cy="17" r="2"/></svg>');g.onclick=settingsPanel;
    const day=typeof FPViews!=='undefined'&&FPViews.theme==='day';   /* one tap between night and day, for the whole site */
    const t=el('button',{class:'fp-theme','aria-label':day?T('Switch to night','Passer en mode nuit'):T('Switch to day','Passer en mode jour'),title:day?T('Night','Nuit'):T('Day','Jour')},
      day?'<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/></svg>'
         :'<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>');
    t.onclick=()=>FPViews.choose('fp.theme',day?'night':'day');
    w.appendChild(t);w.appendChild(g);w.appendChild(a);return w}
  /* a full-screen style takes the page: the star map underneath stops drawing and leaves the tab order */
  function takeOver(){document.querySelectorAll('header.bar,.subtabs,.view').forEach(e=>e.hidden=true);try{window.Globe&&Globe.stop()}catch(e){}}
  const bar=document.querySelector('header.bar');

  /* ---------- shared cards ---------- */
  const alive=x=>!x.d&&!!(x.liv||(x.b&&x.b>1935));
  const yrs=x=>alive(x)?(x.b?T('Born ','Naissance ')+x.b:''):x.b||x.d?`${x.b||'?'}\u2013${x.d||'?'}`:'';   /* the living have no end year */
  const FAM={4:'#ff7391',5:'#f0ab45',6:'#5b93ff',7:'#35d0c0'},quarter=a=>{while(a>7)a=Math.floor(a/2);return a>=4?a:0};
  const fam=a=>FAM[quarter(a)]?`<i class="fp-fam" style="background:${FAM[quarter(a)]}"></i>`:'';
  const edge=a=>FAM[quarter(a)]?`<i class="fp-edge" style="background:${FAM[quarter(a)]}"></i>`:'';   /* which side of the family you are on */
  {const st=el('style',{});st.textContent=`.fp-acct{display:inline-flex;align-items:center;gap:8px;margin-left:auto}.fp-acct button{display:grid;place-items:center;width:40px;height:40px;padding:0;border-radius:50%;border:1px solid rgba(200,214,240,.22);background:none;color:var(--mut,#9ba7c0);cursor:pointer}.fp-acct button:hover,.fp-acct button:focus-visible{color:var(--fg,#eef1f8);border-color:rgba(200,214,240,.55)}.fp-acct .fp-av{width:100%;height:100%;margin:0;font-size:16px;color:var(--fg,#eef1f8);background-color:rgba(125,140,155,.22)}.fp-face{overflow:hidden}
.fp-who{display:flex;gap:16px;align-items:center;margin:0 44px 16px 0}.fp-who .fp-av{flex:none;width:64px;height:64px;margin:0;color:var(--d-fg,#14233B);font-size:26px}.fp-who h2{margin:0 0 2px!important}.fp-who p{margin:0!important}
@media(max-width:600px){header.bar .fp-acct{order:-1}}
.fp-ring{display:inline-block;width:12px;height:12px;border:1.5px solid currentColor;border-radius:50%;opacity:.5;margin-right:8px;vertical-align:-1px}.fp-edge{display:block;width:28px;height:3px;border-radius:2px;margin:0 0 12px;opacity:.85}`;document.head.appendChild(st)}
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
  const hidAsk=k=>ask(T('Name of: ','Nom de : ')+(k.rel||POV.kinLine(k)),T('We do not know their name yet.','Nous ne connaissons pas encore son nom.'));   /* a relative whose name is not known yet (hid) */
  /* a living relative's own photo, when they have added one */
  let pics=null;const fill=n=>{const set=()=>{const u=pics&&pics[n.dataset.avatar];if(u){n.style.backgroundImage=`url("${u}")`;n.classList.add('on')}};
    if(pics)return set();if(typeof FPShare==='undefined'||!FPStore.get('fp.token'))return;FPShare.photos().then(p=>{pics=p||{};set()}).catch(()=>{pics={}})};
  new MutationObserver(m=>m.forEach(x=>x.addedNodes.forEach(n=>{if(n.nodeType===1)(n.matches('[data-avatar]')?[n]:[...n.querySelectorAll('[data-avatar]')]).forEach(fill)}))).observe(document.body,{childList:true,subtree:true});
  document.querySelectorAll('[data-avatar]').forEach(fill);
  const src=who=>typeof FPSrc!=='undefined'?FPSrc.html(who):'';   /* the Sources line (tools/sources.js) */
  function personCard(a){const p=P.get(a);if(!p)return'';const pr=((D.profiles||[]).find(x=>x.ahn===a)||{}).text;
    return`${edge(a)}${trail({a})}<span class="rel">${fam(a)}${esc(POV.rel(a))}</span><h3${alive(p)?' class="fp-liv" title="'+T('Living','En vie')+'"':''}>${esc(p.full||p.name)}</h3><div class="yrs">${yrs(p)}${p.bp?', born at '+esc(p.bp):''}</div>
      ${p.occ?`<p><i>${esc(p.occ)}</i></p>`:''}<p>${esc(pr||p.note||'')}</p>
      ${!p.b?ask(p.name,T('We do not know when '+esc(p.name.split(' ')[0])+' was born.','Nous ignorons la date de naissance de '+esc(p.name.split(' ')[0])+'.')):''}
      <div class="go">${go(a*2,'Father')}${go(a*2+1,'Mother')}${a>1?go(Math.floor(a/2),'Child'):''}</div>${tools(p.name,'p='+a)}${src({a})}`}
  /* the extra lines a relative's card carries on the star map: the way from you, a gap to fill, what you can do */
  function kinMore(k){const i=D.kin.indexOf(k);if(i<0)return'';const n=P.get(k.near);
    return`${k.hid?hidAsk(k):!k.b?ask(k.name,T('We do not know when '+esc(k.name.split(' ')[0])+' was born.','Nous ignorons la date de naissance de '+esc(k.name.split(' ')[0])+'.')):''}${tools(k.name,'k='+encodeURIComponent(k.name),alive(k))}${src({k:k.name})}`}
  /* the same links on a direct ancestor's card; none on your own, where they would point at yourself */
  function ancMore(a){const p=P.get(a),me=POV.meRef();if(!p||p.ph||(me&&me.a===a))return'';return tools(p.name,'p='+a,alive(p))}
  function kinTrail(k){const i=D.kin.indexOf(k);return i>=0&&k.pos?trail({k:i}):''}
  function kinCard(i){const k=D.kin[i];if(!k)return'';
    return`${alive(k)&&!k.hid?`<span class="fp-av" data-avatar="${esc(k.name)}">${esc(k.name.charAt(0))}</span>`:''}${edge(k.near)}${k.pos?trail({k:i}):''}<span class="rel">${fam(k.near)}${esc(POV.kinLine(k))}</span><h3${alive(k)?' class="fp-liv" title="'+T('Living','En vie')+'"':''}>${esc(POV.shown(k))}</h3><div class="yrs">${yrs(k)}</div>
      ${k.sp?`<p>Married ${esc(k.sp)}.</p>`:''}<p>${esc(k.note||'')}</p>${k.hid?hidAsk(k):!k.b?ask(k.name,T('We do not know when '+esc(k.name.split(' ')[0])+' was born.','Nous ignorons la date de naissance de '+esc(k.name.split(' ')[0])+'.')):''}<div class="go">${go(k.near,'Nearest ancestor')}</div>${tools(k.name,'k='+encodeURIComponent(k.name),k.liv)}${src({k:k.name})}`}
  if(bar)bar.appendChild(button());
  return{current,set,menu,profilePanel,settingsPanel,button,takeOver,list,yrs,alive,people,go,personCard,kinCard,kinMore,kinTrail,ancMore,signOut,related};
})();
