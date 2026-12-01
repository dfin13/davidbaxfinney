/* "Whole family": everyone in the archive in one calm list, seen from where the viewer stands.
   By branch: the four grandparents' families; inside each, one group for every ancestor whose brothers and sisters
   a line descends from, with all their descendants beneath, then the direct ancestors of that family.
   By closeness: the same people grouped by how they are related to the viewer (all second cousins together).
   A tap opens the shared card. #k= and #p= links, and the header search, land on the person here when this view is open.
   Needs FPViews (tabs.js), FPStyle (styles.js), POV, D, P, QUART, gen, esc, el. */
FPViews.all=()=>{
  const {yrs,alive}=FPStyle,SEP='\u0001',DAY=document.documentElement.dataset.theme==='day';
  const fr=()=>FPStore.get('fp.lang')==='fr',de=n=>/^[aeiouyhàâäéèêëîïôöùûüœæ]/i.test(n)?'d’'+n:'de '+n;
  const cap=s=>s?s.charAt(0).toUpperCase()+s.slice(1):s,num=n=>n.toLocaleString(fr()?'fr-FR':'en-GB');
  const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
  const side=a=>{while(a>7)a=Math.floor(a/2);while(a<4)a*=2;return a};   /* 1 and 2 count with the Finney side, 3 with Bax: the surname each carries */
  const yr=x=>+(String((x&&x.b)||'').match(/\d{4}/)||[9999])[0];
  const people=n=>n===1?T('1 person','1 personne'):num(n)+T(' people',' personnes');

  /* ---------- everyone, once ---------- */
  const E=new Map();   /* id ('a12' or 'k40') -> entry */
  const entry=(id,o)=>{E.set(id,o);o.id=id;return o};
  P.forEach(p=>{if(p&&!p.ph)entry('a'+p.ahn,{a:p.ahn,x:p,name:p.name,q:side(p.ahn),live:alive(p),yr:yr(p)})});
  D.kin.forEach((k,i)=>entry('k'+i,{i,x:k,name:k.name,q:side(k.pos&&P.has(k.pos[0])?k.pos[0]:k.near||1),live:alive(k),yr:yr(k),hid:!!k.hid}));
  const line=e=>e.ln!==undefined?e.ln:(e.ln=e.a?POV.rel(e.a):POV.kinLine(e.x));
  const xy=e=>e.xy!==undefined?e.xy:(e.xy=POV.steps(e.a?{a:e.a}:{k:e.i}));
  /* a name not yet known reads as the relationship itself */
  const title=e=>e.hid?(e.a?'':POV.kin(e.x))||POV.shown(e.x):e.name;
  const sub=(e,brief)=>{const l=line(e);if(brief){const r=e.a?POV.rel(e.a):POV.kin(e.x),d=r&&l.indexOf(r)===0?l.slice(r.length).replace(/^,\s*/,''):l;return d||(QUART[e.q]?QUART[e.q][0]:'')}if(!e.hid)return l;const r=POV.kin(e.x);return r&&l.indexOf(r)===0?l.slice(r.length).replace(/^,\s*/,''):r?'':l};

  /* ---------- by branch: groups under the main-line ancestor whose brothers and sisters each line comes from ---------- */
  const G=new Map(),grp=c=>{let g=G.get(c);if(!g)G.set(c,g={id:'g'+c,c,q:side(c),top:[],loose:[],n:0});return g};
  const node=new Map(),mk=i=>{const n={i,e:E.get('k'+i),kids:[],mates:[]};node.set(i,n);return n};
  const byC=new Map();
  D.kin.forEach((k,i)=>{if(!k.pos||!P.has(k.pos[0]))return;const n=mk(i);n.g=k.pos[1];if(!byC.has(k.pos[0]))byC.set(k.pos[0],[]);byC.get(k.pos[0]).push(n)});
  byC.forEach((ns,c)=>{const g=grp(c),by=new Map();
    ns.forEach(n=>{const k=n.e.x;if(n.g===1)g.top.push(n);if(k.ln&&k.ln.length)by.set(k.ln.join(SEP),n);else if(n.g===1)by.set(k.name,n)});
    ns.forEach(n=>{if(n.g===1)return;const ln=n.e.x.ln||[];let p;
      for(let j=ln.length-1;j>0&&!p;j--)p=by.get(ln.slice(0,j).join(SEP));
      if(!p&&ln.length>1)p=g.top.find(t=>t.e.x.name===ln[0]||t.e.x.name.split(' ')[0]===ln[0]);
      if(p&&p!==n)p.kids.push(n);else g.loose.push(n)})});
  /* relatives without a place of their own sit with the person their description names ("wife of Lucien Bax"),
     or in the group of the ancestor it names, or of their nearest ancestor */
  const nameIx=new Map(),ancIx=new Map();
  D.kin.forEach((k,i)=>{if(!nameIx.has(k.name))nameIx.set(k.name,[]);nameIx.get(k.name).push(i)});
  P.forEach(p=>{if(p&&!p.ph&&!ancIx.has(p.name))ancIx.set(p.name,p.ahn)});
  const anchored=new Set(node.keys()),wait=[];
  D.kin.forEach((k,i)=>{if(node.has(i))return;const m=/^(.*?)\s+of\s+(.+)$/i.exec(k.rel||''),n=mk(i);n.role=m?m[1].toLowerCase():'';n.who=m?m[2].trim():'';wait.push(n)});
  const hostOf=n=>{const c=(nameIx.get(n.who)||[]).filter(j=>j!==n.i&&anchored.has(j)).map(j=>node.get(j));return c.find(h=>h.e.x.near===n.e.x.near)||c[0]};
  const attach=()=>{let moved=true;while(moved){moved=false;for(let j=wait.length-1;j>=0;j--){const n=wait[j],h=hostOf(n);if(!h)continue;
    (/wife|husband|spouse|widow|fianc/.test(n.role)?h.mates:h.kids).push(n);anchored.add(n.i);wait.splice(j,1);moved=true}}};
  attach();
  for(let j=wait.length-1;j>=0;j--){const n=wait[j],a=ancIx.get(n.who);if(a||!(nameIx.get(n.who)||[]).length){grp(a||(P.has(n.e.x.near)?n.e.x.near:1)).loose.push(n);anchored.add(n.i);wait.splice(j,1)}}
  attach();wait.forEach(n=>grp(P.has(n.e.x.near)?n.e.x.near:1).loose.push(n));
  const sortN=a=>a.sort((x,y)=>x.e.yr-y.e.yr);
  const tally=n=>{sortN(n.kids);let s=1;n.kids.forEach(c=>s+=tally(c));n.mates.forEach(m=>s+=tally(m));return n.size=s};
  G.forEach(g=>{sortN(g.top);sortN(g.loose);g.n=(E.has('a'+g.c)?1:0)+g.top.concat(g.loose).reduce((s,n)=>s+tally(n),0)});
  /* where each person lands in this layout: their own group, or for an ancestor the group of their brothers and sisters */
  const home=new Map();
  G.forEach(g=>{const walk=n=>{home.set(n.e.id,g.id);n.kids.forEach(walk);n.mates.forEach(walk)};g.top.forEach(walk);g.loose.forEach(walk);if(E.has('a'+g.c))home.set('a'+g.c,g.id)});
  E.forEach(e=>{if(e.a&&!home.has(e.id))home.set(e.id,'anc'+e.q)});
  E.forEach(e=>{const h=home.get(e.id);if(h)e.q=h[0]==='g'?side(+h.slice(1)):+h.slice(3)});   /* everyone wears the colour of the family they are listed in */

  /* the viewer comes first: their own family, then the families they share blood with, then the rest */
  const me=POV.meRef(),meId=me?me.a?'a'+me.a:'k'+me.k:'',myC=POV.home(),myQ=side(myC);
  const blood=q=>!!POV.steps({a:q});
  const QS=[4,5,6,7].filter(q=>P.has(q)).sort((a,b)=>(b===myQ)-(a===myQ)||blood(b)-blood(a)||a-b);
  const myG=home.get(meId)||'g'+myC;
  const groupsOf=q=>[...G.values()].filter(g=>g.q===q).sort((a,b)=>(b.id===myG)-(a.id===myG)||gen(a.c)-gen(b.c)||a.c-b.c);
  const ancOf=q=>[...E.values()].filter(e=>e.a&&e.q===q).sort((a,b)=>a.a-b.a);
  const QN={};QS.forEach(q=>{let n=0,l=0;E.forEach(e=>{if(e.q===q){n++;if(e.live)l++}});QN[q]=[n,l]});

  /* ---------- by closeness: one group for each relationship, in the viewer's own words ---------- */
  const ORD=['','first','second','third','fourth','fifth','sixth','seventh','eighth'],REM=['','once','twice','three times','four times'];
  const greats=(n,w)=>n<=0?w:n===1?'great-'+w:n===2?'great-great-'+w:n+'× great-'+w;
  const arr=n=>'arrière-'.repeat(Math.max(0,n));
  function ckey(v){if(!v)return'z';const[x,y]=v;if(x<=1||y<=1)return x+','+y;return'c'+(Math.min(x,y)-1)+','+Math.abs(x-y)}
  function crank(k){if(k==='z')return[1e3,0,0];if(k[0]==='c'){const[d,r]=k.slice(1).split(',').map(Number);return[2*(d+1)+r,r,0]}const[x,y]=k.split(',').map(Number);return[x+y,Math.abs(x-y),-x]}
  function chead(k){
    if(k==='z')return T('By marriage and other ties','Par alliance et autres liens');
    if(k[0]==='c'){const[d,r]=k.slice(1).split(',').map(Number);
      if(fr()){const far=r===1?' éloignés d’une génération':r?' éloignés de '+r+' générations':'';return(d===1?'Cousins germains':d===2&&!r?'Cousins issus de germains':'Cousins au '+d+'e degré')+far}
      return cap((ORD[d]||d+'th')+' cousins'+(r?' '+(REM[r]||r+' times')+' removed':''))}
    const[x,y]=k.split(',').map(Number);
    if(!x&&!y)return T('You','Vous');
    if(fr()){if(!y)return x===1?'Parents':x<=4?cap(arr(x-2)+'grands-parents'):'Ancêtres à la '+x+'e génération';
      if(!x)return y===1?'Enfants':y<=4?cap(arr(y-2)+'petits-enfants'):'Descendants à la '+y+'e génération';
      if(x===1&&y===1)return'Frères et sœurs';
      if(y===1)return x===2?'Oncles et tantes':x<=5?cap(arr(x-3)+'grands-oncles et '+arr(x-3)+'grands-tantes'):'Frères et sœurs des ancêtres à la '+(x-1)+'e génération';
      return y===2?'Neveux et nièces':y<=5?cap(arr(y-3)+'petits-neveux et '+arr(y-3)+'petites-nièces'):'Petits-neveux et petites-nièces à la '+(y-1)+'e génération'}
    if(!y)return x===1?'Parents':x===2?'Grandparents':x===3?'Great-grandparents':(x-2)+'× great-grandparents';
    if(!x)return y===1?'Children':cap(greats(y-2,'grandchildren'));
    if(x===1&&y===1)return'Brothers and sisters';
    return cap(y===1?greats(x-2,'uncles and aunts'):greats(y-2,'nephews and nieces'))}
  let CL=null;   /* built the first time it is asked for */
  function closeness(){if(CL)return CL;const m=new Map();
    E.forEach(e=>{const k=ckey(xy(e));if(!m.has(k))m.set(k,[]);m.get(k).push(e)});
    const qo=q=>QS.indexOf(q);
    CL=[...m.entries()].map(([k,list])=>({id:'c'+k,k,list:list.sort((a,b)=>qo(a.q)-qo(b.q)||a.yr-b.yr)})).sort((a,b)=>{const A=crank(a.k),B=crank(b.k);return A[0]-B[0]||A[1]-B[1]||A[2]-B[2]});
    CL.forEach(g=>{if(g.list.some(e=>e.id===meId))g.mine=true});return CL}

  /* ---------- the page ---------- */
  const st=el('style',{});st.textContent=`#fall{position:fixed;inset:0;z-index:80;display:flex;flex-direction:column;background:var(--bg);color:var(--fg);font:15px/1.45 Geist,system-ui,sans-serif;color-scheme:dark;
--bg:#060913;--sf:#0d1526;--ln:#1a2640;--ln2:#2b3c60;--fg:#eef1f8;--mt:#9ba7c0;--dm:#66738f;--ac:#e9bd5b;--liv:#7CC2B0;--f4:#ff7391;--f5:#f0ab45;--f6:#5b93ff;--f7:#35d0c0;--hv:color-mix(in srgb,var(--fg) 6%,transparent)}
html[data-theme="day"] #fall{color-scheme:light;--bg:#F6F7F4;--sf:#FFFFFF;--ln:#D5DBD8;--ln2:#9AA7A6;--fg:#14233B;--mt:#55677A;--dm:#7A8A94;--ac:#B8862B;--liv:#2F6B4F;--f4:#D9486A;--f5:#C98A1E;--f6:#2F6FE0;--f7:#1E9E92;--hv:color-mix(in srgb,var(--fg) 5%,transparent)}
#fall[hidden],#fall [hidden]{display:none!important}
#fall *{box-sizing:border-box}
#fall button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-align:left}
#fall :focus-visible{outline:2px solid var(--ac);outline-offset:2px;border-radius:4px}
#fall .e-top{position:sticky;top:0;z-index:2;background:var(--bg);display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;padding:12px 20px;border-bottom:1px solid var(--ln)}
#fall .e-find{flex:1 1 260px;max-width:420px;font:16px Geist,system-ui,sans-serif;color:inherit;background:var(--sf);border:1px solid var(--ln2);border-radius:8px;padding:8px 12px}
#fall .e-find::placeholder{color:var(--dm)}
#fall .e-sw{display:inline-flex;border:1px solid var(--ln2);border-radius:8px;overflow:hidden;flex:none}
#fall .e-sw button{font-size:13px;color:var(--mt);padding:7px 12px}
#fall .e-sw button[aria-pressed=true]{background:var(--fg);color:var(--bg)}
#fall .e-tot{flex:1 0 100%;margin:0;font-size:13px;color:var(--mt);font-variant-numeric:tabular-nums}
#fall .e-fams{flex:1 0 100%;display:flex;flex-wrap:wrap;gap:4px 18px;margin:-2px 0 0}
#fall .e-fams button{font-size:13px;color:var(--mt);padding:2px 0;font-variant-numeric:tabular-nums}
#fall .e-fams button:hover{color:var(--fg)}
#fall .e-fams i,#fall .e-qh i{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--fam);margin-right:7px;vertical-align:1px}
#fall .e-body{flex:1;min-height:0;display:flex}
#fall .e-scroll{flex:1;min-width:0;overflow:auto;overscroll-behavior:contain}
#fall .e-list{max-width:860px;margin:0;padding:6px 20px 120px;list-style:none}
#fall ul{list-style:none;margin:0;padding:0}
#fall .e-qh{display:grid;grid-template-columns:1fr auto;align-items:baseline;gap:2px 16px;width:100%;padding:26px 4px 10px;border-bottom:1px solid var(--ln)}
#fall .e-qh b{font:500 22px/1.2 Fraunces,Georgia,serif}
#fall .e-qh small{grid-column:1;font-size:13px;color:var(--mt)}
#fall .e-ct{font-size:13px;color:var(--mt);font-variant-numeric:tabular-nums;white-space:nowrap}
#fall .e-qh .e-ct{grid-row:1;grid-column:2}
#fall .e-gh{display:grid;grid-template-columns:18px 1fr auto;align-items:center;gap:0 10px;width:100%;padding:11px 6px 11px 4px;border-bottom:1px solid var(--ln)}
#fall .e-gh:hover,#fall .e-rb:hover{background:var(--hv)}
#fall .e-gh svg{color:var(--dm);transition:transform .15s}
#fall .e-gh[aria-expanded=true] svg{transform:rotate(90deg)}
#fall .e-gh b{display:block;font-weight:500}
#fall .e-gh small{display:block;font-size:13px;color:var(--mt)}
#fall .e-rows{padding:4px 0 10px;border-bottom:1px solid var(--ln)}
#fall .e-r{position:relative;background-image:repeating-linear-gradient(to right,color-mix(in srgb,var(--fam) 40%,transparent) 0 1px,transparent 1px 18px);background-size:calc(var(--d,0)*18px) 100%;background-position:22px 0;background-repeat:no-repeat}
#fall .e-rb{display:grid;grid-template-columns:30px 1fr auto;align-items:center;gap:0 12px;width:100%;min-height:48px;padding:6px 8px 6px calc(8px + var(--d,0)*18px);border-radius:6px}
#fall .e-r.e-on>.e-rb{background-color:color-mix(in srgb,var(--fam) 14%,transparent)}
#fall .e-av{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:center/cover color-mix(in srgb,var(--fam) 22%,transparent);font:500 14px Fraunces,Georgia,serif;color:var(--fg)}
#fall .e-av.e-ph{color:transparent}
#fall .e-hid .e-av{background:none;border:1.5px solid var(--dm);opacity:.7}
#fall .e-tx{min-width:0}
#fall .e-tx b{display:block;font:500 16px/1.25 Fraunces,Georgia,serif;overflow-wrap:anywhere}
#fall .e-ml .e-tx b{font-weight:600}
#fall .e-hid .e-tx b{font-style:italic;font-weight:400;color:var(--mt)}
#fall .e-tx small{display:block;font-size:13px;color:var(--mt);line-height:1.35}
#fall .e-yr{font-size:13px;color:var(--mt);font-variant-numeric:tabular-nums;white-space:nowrap}
#fall .e-ask{display:block;margin:-6px 0 6px calc(50px + var(--d,0)*18px);font-size:13px;color:var(--mt);text-decoration:underline;text-underline-offset:3px;padding:4px 0}
#fall .e-ask:hover{color:var(--fg)}
#fall .e-also{padding:12px 8px 4px;font-size:13px;color:var(--dm)}
#fall .e-none{padding:28px 8px;color:var(--mt)}
#fall .e-card{flex:none;width:360px;overflow:auto;padding:20px;border-left:1px solid var(--ln);background:var(--sf);font-size:15px;line-height:1.55}
#fall .e-card .e-x{float:right;margin:0 0 8px 10px;font-size:14px;border:1px solid var(--ln2);border-radius:6px;padding:6px 12px}
#fall .e-card .rel{display:block;font-size:13px;color:var(--mt)}
#fall .e-card h3{font:500 26px/1.15 Fraunces,Georgia,serif;margin:4px 0;text-wrap:balance}
#fall .e-card .yrs{color:var(--mt);margin-bottom:12px}
#fall .e-card p{margin:0 0 12px}
#fall .e-card .go{display:flex;flex-wrap:wrap;gap:8px}
#fall .e-card .go:not(.fp-tools) button{font-size:14px;border:1px solid var(--ln2);border-radius:6px;padding:6px 12px}
#fall .e-card .fp-av{width:56px;height:56px}
html[data-size="2"] #fall{zoom:1.15}html[data-size="3"] #fall{zoom:1.3}
@media(max-width:760px){#fall .e-top{position:static;padding:10px 16px}#fall .e-q:first-child>.e-qh{padding-top:14px}#fall .e-find{max-width:none;flex-basis:100%}#fall .e-list{padding:4px 12px 120px}
#fall .e-rb{gap:0 10px;padding-right:4px}#fall .e-yr{font-size:12px}
#fall .e-card{position:fixed;z-index:3;left:0;right:0;bottom:0;width:auto;max-height:62vh;border-left:0;border-top:1px solid var(--ln2);border-radius:12px 12px 0 0;box-shadow:0 -12px 32px rgba(0,0,0,.28)}}
@media(max-width:600px){#fall .e-card{bottom:calc(54px + env(safe-area-inset-bottom,0px))}#fall .e-list{padding-bottom:150px}}
@media(pointer:coarse){#fall .e-gh{min-height:52px}#fall .e-sw button{min-height:40px}}
@media(prefers-reduced-motion:reduce){#fall *{transition:none!important;scroll-behavior:auto!important}}`;
  document.head.appendChild(st);
  const root=el('div',{id:'fall'});
  root.innerHTML=`<div class="e-body"><div class="e-scroll"><div class="e-top"><input class="e-find" type="search" placeholder="${T('Find anyone in the family','Trouver quelqu’un dans la famille')}" aria-label="${T('Find anyone in the family','Trouver quelqu’un dans la famille')}" autocomplete="off">
    <span class="e-sw" role="group" aria-label="${T('Group by','Regrouper')}"><button data-mode="branch">${T('By branch','Par branche')}</button><button data-mode="close">${T('By closeness','Par degré')}</button></span>
    <p class="e-tot"></p><div class="e-fams"></div></div><ul class="e-list" aria-live="off"></ul></div><aside class="e-card" aria-live="polite" aria-label="${T('Details','Détails')}" hidden></aside></div>`;
  document.body.appendChild(root);
  const $f=s=>root.querySelector(s),list=$f('.e-list'),card=$f('.e-card'),q=$f('.e-find'),scroll=$f('.e-scroll');
  let mode=FPStore.get('fp.allby')==='close'?'close':'branch',query='',sel='';
  const openQ=new Set(QS),openG=new Set([myG]);
  const CHEV='<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5"/></svg>';

  /* photos of the living, fetched once, laid onto their initials */
  let PH=null;
  if(typeof FPShare!=='undefined'&&FPStore.get('fp.token'))FPShare.photos().then(p=>{PH=p||{};root.querySelectorAll('.e-av[data-n]').forEach(paint)}).catch(()=>{});
  function paint(n){const u=PH&&PH[n.dataset.n];if(u){n.style.backgroundImage=`url("${u}")`;n.classList.add('e-ph')}}

  function row(e,d,cls,brief){const t=title(e),s=sub(e,brief),y=yrs(e.x),u=e.live&&PH&&PH[e.name];
    cls=(cls||'')+(e.hid?' e-hid':'')+(e.id===sel?' e-on':'');
    return`<li class="e-r${cls}" data-id="${e.id}" style="--d:${d};--fam:var(--f${e.q})"><button class="e-rb" data-open="${e.id}"><span class="e-av${u?' e-ph':''}"${e.live&&!e.hid?` data-n="${esc(e.name)}"`:''}${u?` style="background-image:url(&quot;${esc(u)}&quot;)"`:''}>${e.hid?'':esc(t.charAt(0))}</span><span class="e-tx"><b${e.live?' class="fp-liv"':''}>${esc(t)}</b>${s?`<small>${esc(s)}</small>`:''}</span><span class="e-yr">${esc(y)}</span></button>${e.hid?`<button class="e-ask" data-fix="${esc(T('Name of: ','Nom de : ')+(sub(e)||line(e)))}">${T('Do you know their name?','Connaissez-vous son nom ?')}</button>`:''}</li>`}
  function tree(n,d,out){out.push(row(n.e,d));n.mates.forEach(m=>tree(m,d,out));n.kids.forEach(c=>tree(c,d+1,out));return out}
  function groupBody(g){const out=[],main=E.get('a'+g.c),top=g.top.slice();
    if(main){top.push({e:main,kids:[],mates:[],ml:1});sortN(top)}
    top.forEach(n=>n.ml?out.push(row(n.e,0,' e-ml')):tree(n,0,out));
    if(g.loose.length){if(top.length)out.push(`<li class="e-also">${T('Also in this family','Aussi dans cette famille')}</li>`);g.loose.forEach(n=>tree(n,0,out))}
    return out.join('')}
  function gTitle(g){const a=g.c,p=P.get(a),nm=p?p.name:'';
    if(!g.top.length)return T('Also connected to ','Aussi liés à ')+nm;
    if(me&&me.a===a)return T('Your brothers and sisters','Vos frères et sœurs');
    return T('Brothers and sisters of '+nm,'Frères et sœurs '+de(nm))}
  function groupLi(id,head,meta,n,body,mine){const open=openG.has(id);
    return`<li class="e-g${mine?' e-mine':''}" data-g="${id}"><button class="e-gh" data-tg="${id}" aria-expanded="${open}">${CHEV}<span><b>${esc(head)}</b>${meta?`<small>${esc(meta)}</small>`:''}</span><span class="e-ct">${num(n)}</span></button>${open?`<ul class="e-rows">${body()}</ul>`:''}</li>`}
  const gLi=g=>groupLi(g.id,gTitle(g),me&&me.a===g.c?'':POV.rel(g.c),g.n,()=>groupBody(g),g.id===myG);
  const aLi=q=>{const a=ancOf(q);return a.length?groupLi('anc'+q,T('Direct ancestors in this family','Ancêtres directs de cette famille'),'',a.length,()=>a.map(e=>row(e,0,' e-ml')).join(''),false):''};
  const cLi=g=>groupLi(g.id,g.k==='0,0'?T('You','Vous'):chead(g.k),'',g.list.length,()=>g.list.map(e=>row(e,0,'',g.k!=='z')).join(''),g.mine);
  function qLi(q){const p=P.get(q),open=openQ.has(q);
    return`<li class="e-q" data-q="${q}" style="--fam:var(--f${q})"><button class="e-qh" data-tq="${q}" aria-expanded="${open}"><b><i></i>${esc(QUART[q]?QUART[q][0]:p.name)}</b><span class="e-ct">${people(QN[q][0])}</span><small>${esc(p.name)}, ${esc(POV.rel(q).replace(/^./,c=>c.toLowerCase()))}</small></button>${open?`<ul>${groupsOf(q).map(gLi).join('')}${aLi(q)}</ul>`:''}</li>`}

  function draw(){
    root.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
    $f('.e-fams').hidden=mode!=='branch'||!!query;
    if(query){const w=norm(query).split(/\s+/).filter(Boolean),hits=[];
      E.forEach(e=>{if(e.s===undefined)e.s=norm([e.hid?'':e.name,e.x.full,e.x.sp,e.x.rel,line(e),e.hid?title(e):'',e.x.b,e.x.d].filter(Boolean).join(' '));if(w.every(t=>e.s.includes(t)))hits.push(e)});
      hits.sort((a,b)=>(a.hid-b.hid)||a.name.localeCompare(b.name));
      list.innerHTML=hits.length?`<li class="e-also">${people(hits.length)}</li>`+hits.slice(0,300).map(e=>row(e,0)).join(''):`<li class="e-none">${T('No one by that name yet. ','Personne de ce nom pour l’instant. ')}<button class="e-ask" style="display:inline;margin:0" data-fix="${esc(query)}">${T('Tell us about them','Parlez-nous de cette personne')}</button></li>`;return}
    list.innerHTML=mode==='branch'?QS.map(qLi).join(''):closeness().map(cLi).join('')}
  function redraw(sel_){const li=sel_&&list.querySelector(sel_);if(!li){draw();return}
    const t=li.dataset.g,qq=li.dataset.q;
    if(qq)li.outerHTML=qLi(+qq);
    else if(t){const g=mode==='close'?closeness().find(x=>x.id===t):t.startsWith('anc')?null:G.get(+t.slice(1));li.outerHTML=t.startsWith('anc')?aLi(+t.slice(3)):mode==='close'?cLi(g):gLi(g)}}
  /* how many, and how big each family is */
  const total=E.size,lv=[...E.values()].filter(e=>e.live).length;
  $f('.e-tot').textContent=T(`${num(total)} people in the family, ${num(lv)} of them living.`,`${num(total)} personnes dans la famille, dont ${num(lv)} en vie.`);
  $f('.e-fams').innerHTML=QS.map(x=>`<button data-jq="${x}" style="--fam:var(--f${x})"><i></i>${esc(QUART[x]?QUART[x][0]:P.get(x).name)} ${num(QN[x][0])}</button>`).join('');

  function mark(){list.querySelectorAll('.e-r.e-on').forEach(r=>r.classList.remove('e-on'));if(sel)list.querySelectorAll(`.e-r[data-id="${sel}"]`).forEach(r=>r.classList.add('e-on'))}
  function open(id){const e=E.get(id);if(!e)return;sel=id;mark();
    card.innerHTML=`<button class="e-x">${T('Close','Fermer')}</button>`+(e.a?FPStyle.personCard(e.a):FPStyle.kinCard(e.i));card.hidden=false;card.scrollTop=0}
  function shut(){card.hidden=true;const r=list.querySelector(`.e-r[data-id="${sel}"] .e-rb`);sel='';mark();if(r)r.focus({preventScroll:true})}
  /* bring one person into view: open their family and group, scroll to them, open their card */
  function land(id){const e=E.get(id);if(!e)return;
    if(query){query='';q.value=''}
    if(mode==='branch'){openQ.add(e.q);openG.add(home.get(id))}else{const g=closeness().find(g=>g.list.includes(e));if(g)openG.add(g.id)}
    sel=id;draw();open(id);
    const r=list.querySelector(`.e-r[data-id="${id}"]`);if(r){const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
      requestAnimationFrame(()=>r.scrollIntoView({block:'center',behavior:calm?'auto':'smooth'}))}}

  root.addEventListener('click',ev=>{const t=ev.target.closest('[data-tq],[data-tg],[data-open],[data-mode],[data-jq],[data-a],.e-x');if(!t||t.closest('[data-fix]'))return;
    if(t.dataset.tq){const x=+t.dataset.tq;openQ.has(x)?openQ.delete(x):openQ.add(x);redraw(`.e-q[data-q="${x}"]`);const b=list.querySelector(`[data-tq="${x}"]`);if(b)b.focus({preventScroll:true})}
    else if(t.dataset.tg){const g=t.dataset.tg;openG.has(g)?openG.delete(g):openG.add(g);redraw(`.e-g[data-g="${g}"]`);const b=list.querySelector(`[data-tg="${g}"]`);if(b)b.focus({preventScroll:true})}
    else if(t.dataset.open)open(t.dataset.open);
    else if(t.dataset.mode){if(mode!==t.dataset.mode){mode=t.dataset.mode;FPStore.set('fp.allby',mode);openG.clear();openG.add(mode==='branch'?myG:'');
        if(mode==='close')closeness().forEach(g=>{if(g.mine||(g.k!=='z'&&g.list.length<=12))openG.add(g.id)});draw();scroll.scrollTop=0}}
    else if(t.dataset.jq){const x=+t.dataset.jq;openQ.add(x);redraw(`.e-q[data-q="${x}"]`);const s=list.querySelector(`.e-q[data-q="${x}"]`);if(s)s.scrollIntoView({block:'start'})}
    else if(t.dataset.a)land('a'+t.dataset.a);
    else if(t.matches('.e-x'))shut()});
  let qt=0;q.oninput=()=>{clearTimeout(qt);qt=setTimeout(()=>{query=q.value.trim();draw();scroll.scrollTop=0},query&&q.value.trim()?120:0)};
  root.addEventListener('keydown',ev=>{if(ev.key==='Escape'){if(ev.target===q&&q.value){q.value='';query='';draw()}else if(!card.hidden)shut()}});
  if(mode==='close'){openG.clear();closeness().forEach(g=>{if(g.mine||(g.k!=='z'&&g.list.length<=12))openG.add(g.id)})}
  draw();

  /* a link to one person, and the header search, land here while this view is open */
  const shown=()=>root.isConnected&&!root.hidden;
  const L=POV.link;let first=null;
  if(L[0]==='p'&&E.has('a'+L[1]))first='a'+L[1];
  else if(L[0]==='k'){let n='';try{n=decodeURIComponent(L[1])}catch(e){}const i=D.kin.findIndex(k=>k.name===n);if(i>=0)first='k'+i}
  if(first)setTimeout(()=>land(first),0);
  /* on a wide screen the right-hand side holds a person, as on the other pages: the viewer, until someone else is chosen */
  else if(matchMedia('(min-width:761px)').matches){const me=POV.meRef(),id=me?(me.a?'a'+me.a:'k'+me.k):'a1';if(E.has(id))open(id)}
  if(typeof showKin==='function'){const was=showKin;showKin=function(k){const r=was.apply(this,arguments);try{if(shown()){const i=D.kin.indexOf(k);if(i>=0)land('k'+i)}}catch(e){}return r}}
  if(typeof focusPerson==='function'){const was=focusPerson;focusPerson=function(a){const r=was.apply(this,arguments);try{if(shown()&&E.has('a'+a))land('a'+a)}catch(e){}return r}}
};
/* a link to one person opens them on the star map too, when the map is the Family view in use (the list handles its own) */
setTimeout(()=>{try{const L=POV.link;if(!L.length||(FPStore.get('fp.family')||'net')!=='net'||$('v-net').hidden)return;
  if(L[0]==='p'&&P.has(+L[1]))focusPerson(+L[1]);
  else if(L[0]==='k'){const n=decodeURIComponent(L[1]),i=D.kin.findIndex(k=>k.name===n);if(i>=0){const k=D.kin[i];select(k.near,false);showKin(k);if(Net.focusKin)Net.focusKin(i)}}}catch(e){}},60);
