/* Constellation: seven tabs become four. Places sits under Journeys; Characters and
   Origins sit under Stories. A slim second row switches between them.
   Needs show, $, el from the page. */
;(()=>{
  const GROUPS={globe:[['globe','Voyages'],['places','Places']],stories:[['stories','Stories'],['people','Characters'],['origins','Origins']]};
  const headOf={};Object.keys(GROUPS).forEach(h=>GROUPS[h].forEach(([v])=>headOf[v]=h));
  GROUPS.globe.concat(GROUPS.stories).forEach(([v])=>{if(!GROUPS[v]){const t=$('t-'+v);if(t)t.hidden=true}});
  const sub=el('nav',{class:'subtabs','aria-label':'Within this section'});sub.hidden=true;
  const st=el('style',{});st.textContent=`.subtabs{display:flex;gap:6px;padding:8px 18px;border-bottom:1px solid var(--line);background:var(--deep);overflow-x:auto}
.subtabs button{font:inherit;font-size:13px;color:var(--mut);background:none;border:1px solid transparent;border-radius:8px;padding:5px 12px;cursor:pointer;white-space:nowrap}
.subtabs button:hover{color:var(--fg)}
.subtabs button[aria-pressed=true]{color:var(--fg);border-color:var(--line2);background:var(--panel)}
.subtabs button:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
@media(pointer:coarse){.subtabs button{min-height:40px}}`;
  document.head.appendChild(st);
  const bar=document.querySelector('header.bar');bar.parentNode.insertBefore(sub,bar.nextSibling);
  sub.onclick=e=>{const b=e.target.closest('[data-v]');if(b)show(b.dataset.v)};
  function sync(v){const h=headOf[v];sub.hidden=!h;if(!h)return;
    sub.innerHTML=GROUPS[h].map(([id,label])=>`<button data-v="${id}" aria-pressed="${id===v}">${label}</button>`).join('');
    const t=$('t-'+h);if(t)t.setAttribute('aria-selected','true')} /* the section's tab stays lit */
  const plain=show;show=function(v,push){plain(v,push);const now=[...document.querySelectorAll('.view')].find(x=>!x.hidden);sync(now?now.id.slice(2):v)};
  const now=[...document.querySelectorAll('.view')].find(x=>!x.hidden);sync(now?now.id.slice(2):'net');
})();
