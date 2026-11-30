/* Styles: the same archive, shown different ways. The choice is kept per browser ('fp.style').
   To add one: list it here, then write a file that starts with
     if(FPStyle.current!=='its-id')return;  FPStyle.takeOver();
   and add it to build_portal.py. This file also holds what every style shares:
   the one menu (who is viewing, style, sign out) and the person and relative cards. */
const FPStyle=(()=>{
  const KEY='fp.style';
  const list=[
    {id:'stars',name:'Constellation',blurb:'A star map of the family. Every light is a person.',sw:['#060913','#e9bd5b','#5b93ff']},
    {id:'oldmap',name:'Old chart',blurb:'An antique sea chart of where the family lived and sailed.',sw:['#EFE3C8','#3B2A1A','#9C3B24']},
    {id:'classic',name:'Classic',blurb:'Plain lists to read: ancestors, relatives, stories.',sw:['#E9EEF0','#14233B','#2F6B4F']},
  ];
  let current=FPStore.get(KEY)||'stars';
  if(!list.some(s=>s.id===current))current='stars';
  const set=id=>{FPStore.set(KEY,id);location.hash='';location.reload()};
  function signOut(){try{sessionStorage.removeItem('fp.key')}catch(e){}FPStore.del('fp.person');FPStore.del('fp.viewer');location.hash='';location.reload()}
  function menu(){
    const ov=POV.dialog('fp-menu-dlg','Menu',`<h2>Viewing as ${esc(POV.meName())}</h2>
      <p>Every relationship is described from this person's place in the family.</p>
      <button class="who">View as someone else</button>
      <h3>Style</h3>
      <style>#fp-menu-dlg .sty{display:grid;grid-template-columns:54px 1fr;gap:14px;align-items:center;width:100%;text-align:left;margin-top:8px}
#fp-menu-dlg .sty[aria-pressed=true]{border:2px solid #14233B}
#fp-menu-dlg i{display:flex;height:36px;border-radius:5px;overflow:hidden;border:1px solid #cfd6dc}#fp-menu-dlg i b{flex:1}
#fp-menu-dlg strong{display:block;font-weight:500}#fp-menu-dlg small{color:#55677A;font-size:14px}</style>
      ${list.map(s=>`<button class="sty" data-id="${s.id}" aria-pressed="${s.id===current}"><i>${s.sw.map(c=>`<b style="background:${c}"></b>`).join('')}</i><span><strong>${s.name}</strong><small>${s.blurb}</small></span></button>`).join('')}
      <div class="row"><button class="out">Sign out</button></div>`);
    ov.querySelector('.who').onclick=()=>{ov.remove();POV.picker()};
    ov.querySelector('.out').onclick=signOut;
    ov.querySelectorAll('.sty').forEach(b=>b.onclick=()=>b.dataset.id===current?ov.close():set(b.dataset.id));
    ov.querySelector('.who').focus();
  }
  /* the one header button every style carries */
  function button(cls){const first=POV.meName().split(' ')[0];const b=el('button',{class:cls||'fp-menu',title:'Who is viewing, style, sign out'},'Viewing as '+esc(first));b.onclick=menu;return b}
  /* a full-screen style takes the page: the star map underneath stops drawing and leaves the tab order */
  function takeOver(){document.querySelectorAll('header.bar,.subtabs,.view').forEach(e=>e.hidden=true);try{window.Globe&&Globe.stop()}catch(e){}}
  const bar=document.querySelector('header.bar');if(bar)bar.appendChild(button());

  /* ---------- shared cards ---------- */
  const yrs=x=>x.b||x.d?`${x.b||'?'} to ${x.d||(x.b&&x.b>1925?'':'?')}`.replace(/ to $/,''):'';
  const people=[...P.values()].filter(p=>!p.ph).sort((a,b)=>a.ahn-b.ahn);
  const go=(a,label)=>P.has(a)&&!P.get(a).ph?`<button data-a="${a}">${label?label+': ':''}${esc(P.get(a).name)}</button>`:'';
  function personCard(a){const p=P.get(a);if(!p)return'';const pr=((D.profiles||[]).find(x=>x.ahn===a)||{}).text;
    return`<span class="rel">${esc(POV.rel(a))}</span><h3>${esc(p.full||p.name)}</h3><div class="yrs">${yrs(p)}${p.bp?', born at '+esc(p.bp):''}</div>
      ${p.occ?`<p><i>${esc(p.occ)}</i></p>`:''}<p>${esc(pr||p.note||'')}</p>
      <div class="go">${go(a*2,'Father')}${go(a*2+1,'Mother')}${a>1?go(Math.floor(a/2),'Child'):''}</div>`}
  function kinCard(i){const k=D.kin[i];if(!k)return'';
    return`<span class="rel">${esc(POV.kinLine(k))}</span><h3>${esc(k.name)}</h3><div class="yrs">${k.b||''}${k.d?' to '+k.d:''}</div>
      ${k.sp?`<p>Married ${esc(k.sp)}.</p>`:''}<p>${esc(k.note||'')}</p><div class="go">${go(k.near,'Nearest ancestor')}</div>`}
  return{current,set,menu,button,takeOver,list,yrs,people,go,personCard,kinCard};
})();
