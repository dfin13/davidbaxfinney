/* Sources: what each person's facts rest on, in every person card the site shows.
   Needs SRCS ({p:{ahn:[...]}, k:{name:[...]}}), injected by build_portal.py from the vault's sources.json.
   Each source: t title, k kind, y year, pl place, r repository, u address, si 1 when the address needs a sign-in.
   The list arrives strongest first; it opens on tap and stays shut otherwise. */
const FPSrc=(()=>{
  const S=typeof SRCS!=='undefined'?SRCS:{p:{},k:{}};
  const tr=(en,fr)=>{try{return typeof T==='function'?T(en,fr):en}catch(x){return en}};
  const e=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const KIND={'birth':['Birth','Naissance'],'baptism':['Baptism','Baptême'],'marriage':['Marriage','Mariage'],'death':['Death','Décès'],
    'burial':['Burial','Sépulture'],'census':['Census and registers','Recensements et registres'],'immigration':['Travel and immigration','Voyages et immigration'],
    'military':['Military','Service militaire'],'newspaper notice':['Notices in the press','Avis dans la presse'],'family tree':['Family trees','Arbres familiaux'],
    'published genealogy':['Published genealogies','Généalogies publiées'],'book':['Books','Livres'],'family papers':['Family papers','Papiers de famille'],
    'DNA':['DNA','ADN'],'photo':['Photographs','Photographies'],'other':['Other records','Autres sources']};
  {const st=document.createElement('style');st.textContent=`
.fp-src{margin:18px 0 4px;border-top:1px solid color-mix(in srgb,currentColor 16%,transparent);padding-top:10px;font-size:13.5px;line-height:1.45}
.fp-src>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:8px;min-height:32px;font-size:13px;font-weight:600;letter-spacing:.02em;color:color-mix(in srgb,currentColor 70%,transparent);-webkit-user-select:none;user-select:none}
.fp-src>summary::-webkit-details-marker{display:none}
.fp-src>summary::after{content:'';width:6px;height:6px;margin-left:2px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:rotate(-45deg);transition:transform .15s}
.fp-src[open]>summary::after{transform:rotate(45deg) translate(-2px,-1px)}
.fp-src>summary:hover,.fp-src>summary:focus-visible{color:inherit}
.fp-src>summary:focus-visible{outline:2px solid color-mix(in srgb,currentColor 45%,transparent);outline-offset:3px;border-radius:3px}
.fp-src h4{margin:12px 0 4px;font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:color-mix(in srgb,currentColor 55%,transparent)}
.fp-src ul{margin:0;padding:0;list-style:none}
.fp-src li{padding:4px 0;overflow-wrap:anywhere}
.fp-src li a{color:inherit;text-decoration:underline;text-decoration-color:color-mix(in srgb,currentColor 35%,transparent);text-underline-offset:2px}
.fp-src li a:hover{text-decoration-color:currentColor}
.fp-src .m{color:color-mix(in srgb,currentColor 58%,transparent);font-size:12.5px;white-space:nowrap}
.fp-src .si{font-size:10.5px;letter-spacing:.04em;padding:0 5px;margin-left:4px;border:1px solid color-mix(in srgb,currentColor 25%,transparent);border-radius:8px;color:color-mix(in srgb,currentColor 55%,transparent);vertical-align:1px}
@media (prefers-reduced-motion:reduce){.fp-src>summary::after{transition:none}}`;document.head.appendChild(st)}
  const list=who=>(who.a!=null?S.p[who.a]:S.k[who.k])||[];
  function item(s){
    const pub=s.u&&!s.si;
    const t=pub?`<a href="${e(s.u)}" target="_blank" rel="noopener noreferrer">${e(s.t)}</a>`:e(s.t);
    const meta=[s.y&&!String(s.t).includes(String(s.y))?s.y:'',s.r&&s.r!=='family papers'&&!String(s.t).startsWith(s.r)?s.r:''].filter(Boolean).join(', ');
    return`<li>${t}${meta?` <span class="m">${e(meta)}</span>`:''}${s.si?`<span class="si" title="${e(tr('Opens after signing in','S’ouvre après connexion'))}">${e(tr('sign-in','connexion'))}</span>`:''}</li>`}
  function html(who){
    const L=list(who);if(!L.length)return'';
    const groups=[];const at={};
    L.forEach(s=>{if(!(s.k in at)){at[s.k]=groups.length;groups.push([s.k,[]])}groups[at[s.k]][1].push(s)});
    return`<details class="fp-src"><summary>${e(tr('Sources','Sources'))}, ${L.length}</summary>${groups.map(([k,xs])=>`<h4>${e(tr(...(KIND[k]||KIND.other)))}</h4><ul>${xs.map(item).join('')}</ul>`).join('')}</details>`}
  return{html,count:who=>list(who).length};
})();
