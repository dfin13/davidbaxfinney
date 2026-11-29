/* Point of view: every relationship label is worked out from where the signed-in
   family member stands. A viewer is one of
     {t:'line',n}            a person on the main line (ahnentafel number n)
     {t:'col',c,g,ln,name}   a relative g generations below the parents of line person c;
                            ln is their line of descent, from that couple's child down to themselves
     {t:'guest'}             someone visiting
     {t:'name',name}         as stored at sign-in, resolved below
   Needs gen, P, D, $, el and esc from the page. */
const POV=(()=>{
  const KEY='fp.viewer';
  let V=null;try{V=JSON.parse(localStorage.getItem(KEY))}catch(e){}
  if(V&&V.t==='name'){ /* set at sign-in: find where that person stands */
    const n=[1,2,3].find(a=>P.has(a)&&P.get(a).name===V.name),k=D.kin.find(k=>k.name===V.name&&k.pos);
    V=n?{t:'line',n}:k?{t:'col',c:k.pos[0],g:k.pos[1],ln:k.ln,name:k.name}:null}
  const chosen=!!V;V=V||{t:'line',n:1};
  const isDavid=V.t==='line'&&V.n===1;
  const W={par:{m:'father',f:'mother',u:'parent'},ch:{m:'son',f:'daughter',u:'child'},sib:{m:'brother',f:'sister',u:'brother or sister'},unc:{m:'uncle',f:'aunt',u:'uncle or aunt'},nep:{m:'nephew',f:'niece',u:'nephew or niece'}};
  const ORD=['','first','second','third','fourth','fifth','sixth','seventh','eighth'],REM=['','once','twice','three times','four times'];
  const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
  const sexOf=a=>a===1||a%2===0?'m':'f';
  const anc=(up,s)=>up===1?W.par[s]:up===2?'grand'+W.par[s]:up===3?'great-grand'+W.par[s]:(up-2)+'× great-grand'+W.par[s];
  const greats=(n,w)=>n<=0?w:n===1?'great-'+w:n===2?'great-great-'+w:n+'× great-'+w;
  const isAnc=(u,l)=>gen(u)>gen(l)&&Math.floor(u/2**(gen(u)-gen(l)))===l;
  /* x: the viewer's generations below the shared ancestors; y: the other person's */
  function word(x,y,s){
    if(x===0&&y===0)return'';
    if(x===0)return y===1?W.ch[s]:greats(y-2,'grand'+W.ch[s]);
    if(y===0)return anc(x,s);
    if(x===1&&y===1)return W.sib[s];
    if(y===1)return greats(x-2,W.unc[s]);
    if(x===1)return greats(y-2,W.nep[s]);
    const d=Math.min(x,y)-1,r=Math.abs(x-y);
    return(ORD[d]||d+'th')+' cousin'+(r?' '+(REM[r]||r+' times')+' removed':'');
  }
  const davids=a=>a===1?'David':"David's "+anc(gen(a),sexOf(a));
  /* a person on the main line */
  function rel(a){
    const s=sexOf(a);
    if(V.t==='guest')return davids(a);
    if(V.t==='line'){const n=V.n;
      if(a===n)return'You';
      if(isAnc(a,n))return cap(anc(gen(a)-gen(n),s));
      if(isAnc(n,a))return'Your '+word(0,gen(n)-gen(a),s);
      if(a<=3)return'Your '+(s==='m'?'husband':'wife');
      return'Your '+(n===2?"wife's ":"husband's ")+anc(gen(a)-1,s)}
    const c=V.c,g=V.g;
    if(isAnc(a,c))return cap(anc(g+gen(a)-gen(c)-1,s));
    if(a===c||isAnc(c,a))return'Your '+word(g,gen(c)-gen(a)+1,s);
    return davids(a);
  }
  /* a relative off the main line; '' when there is no blood tie to state */
  function kin(k){
    if(V.t==='guest'||!k.pos)return'';
    const s=k.sx||'u',kc=k.pos[0],kg=k.pos[1],id=V.t==='line',mc=id?V.n:V.c,mg=id?1:V.g;
    let x,y;
    if(id&&isAnc(mc,kc))return'Your '+word(0,kg+gen(mc)-gen(kc)-1,s);
    if(mc===kc){x=mg;y=kg;if(!id&&V.ln&&k.ln){let n=0;while(n<V.ln.length&&n<k.ln.length&&V.ln[n]===k.ln[n])n++;x-=n;y-=n}}
    else if(isAnc(kc,mc)){x=mg+gen(kc)-gen(mc);y=kg}
    else if(isAnc(mc,kc)){x=mg;y=kg+gen(mc)-gen(kc)}
    else return'';
    const w=word(x,y,s);return w?'Your '+w:'You';
  }
  const kinLine=k=>{const r=kin(k);return r?(k.rel?r+', '+k.rel:r):(k.rel||'')};
  const meName=()=>V.t==='guest'?'a guest':V.t==='line'?(P.get(V.n)||{}).name:V.name||'a family member';
  const one=()=>isDavid?'You':'David';
  const home=()=>V.t==='col'?V.c:V.t==='line'?V.n:1;

  function set(v){try{localStorage.setItem(KEY,JSON.stringify(v))}catch(e){}location.hash='';location.reload()}
  function picker(){
    const line=[1,3,2].filter(n=>P.has(n)).map(n=>({label:P.get(n).name,v:{t:'line',n}}));
    const named=D.kin.filter(k=>k.liv&&k.pos).map(k=>({label:k.name,v:{t:'col',c:k.pos[0],g:k.pos[1],ln:k.ln,name:k.name}})).sort((a,b)=>a.label.localeCompare(b.label));
    const couples=[6,7,14,15,12,13,4,5].filter(c=>P.has(2*c)&&P.has(2*c+1)&&!P.get(2*c).ph&&!P.get(2*c+1).ph);
    const last=n=>n.replace(/^.*? (?=(Bax|Juppin|de |d')|[^ ]+$)/,'');
    const ov=el('div',{class:'pov-ov',role:'dialog','aria-modal':'true','aria-labelledby':'pov-h'});
    ov.innerHTML=`<div class="pov-card"><div class="eyebrow">Welcome</div><h2 id="pov-h">Who are you?</h2>
      <p class="pov-sub">Choose your name and the whole family is shown from where you stand.</p>
      <input class="pov-find" type="search" placeholder="Type your name" aria-label="Find your name"><div class="pov-list">${[...line,...named].map((o,i)=>`<button class="chip" data-i="${i}">${esc(o.label)}</button>`).join('')}</div>
      <div class="pov-other"><h3>Not on the list?</h3>
        <label>I descend from<select id="pov-c">${couples.map(c=>`<option value="${c}">${esc(P.get(2*c).name)} and ${esc(P.get(2*c+1).name)}</option>`).join('')}</select></label>
        <label>as their<select id="pov-g"><option value="1">child</option><option value="2" selected>grandchild</option><option value="3">great-grandchild</option><option value="4">great-great-grandchild</option></select></label>
        <div class="pov-row"><button class="chip" id="pov-go">Show my view</button><button class="chip ghost" id="pov-guest">I am visiting</button></div>
      </div></div>`;
    document.body.appendChild(ov);
    const all=[...line,...named];
    ov.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>set(all[+b.dataset.i].v));
    ov.querySelector('#pov-go').onclick=()=>set({t:'col',c:+ov.querySelector('#pov-c').value,g:+ov.querySelector('#pov-g').value});
    ov.querySelector('#pov-guest').onclick=()=>set({t:'guest'});
    ov.querySelector('.pov-find').oninput=e=>{const q=e.target.value.toLowerCase();ov.querySelectorAll('[data-i]').forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(q))};
    if(chosen)ov.addEventListener('click',e=>{if(e.target===ov)ov.remove()});
    ov.querySelector('.pov-find').focus();
  }
  function start(){
    const st=el('style',{});st.textContent=`.pov-ov{position:fixed;inset:0;z-index:90;display:grid;place-items:center;padding:16px;background:rgba(4,7,15,.82);backdrop-filter:blur(10px);overflow:auto}
.pov-card{width:min(680px,100%);background:var(--panel,#0d1526);border:1px solid rgba(200,214,240,.14);border-radius:18px;padding:28px;box-shadow:0 30px 80px rgba(0,0,0,.5)}
.pov-card h2{font-family:Fraunces,Georgia,serif;font-weight:500;font-size:30px;margin:6px 0 6px}
.pov-sub{color:var(--mut,#93a0b8);margin:0 0 18px;font-size:15px}
.pov-find{width:100%;font:inherit;font-size:15px;color:#e8edf7;background:rgba(200,214,240,.06);border:1px solid rgba(200,214,240,.18);border-radius:10px;padding:10px 12px;margin-bottom:12px}
.pov-list{display:flex;flex-wrap:wrap;gap:8px;max-height:38vh;overflow:auto}
.pov-other{margin-top:22px;padding-top:18px;border-top:1px solid rgba(200,214,240,.12);display:grid;gap:10px}
.pov-other h3{margin:0;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:var(--mut,#93a0b8);font-weight:500}
.pov-other label{display:grid;gap:5px;min-width:0;font-size:13px;color:var(--mut,#93a0b8)}
.pov-other select{font:inherit;font-size:15px;background:rgba(200,214,240,.06);border:1px solid rgba(200,214,240,.18);border-radius:10px;padding:9px 10px;color:#e8edf7;width:100%;min-width:0}
.pov-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}.chip.ghost{opacity:.75}
.pov-me{font:inherit;font-size:12.5px;color:var(--mut,#93a0b8);background:none;border:1px solid rgba(200,214,240,.16);border-radius:999px;padding:6px 12px;cursor:pointer;white-space:nowrap;max-width:230px;overflow:hidden;text-overflow:ellipsis}
.pov-me:hover,.pov-me:focus-visible{color:#e8edf7;border-color:rgba(200,214,240,.4)}`;
    document.head.appendChild(st);
    const b=el('button',{class:'pov-me',title:'Change who is viewing'},'Viewing as '+esc(meName()));
    b.onclick=picker;const bar=document.querySelector('header.bar');if(bar)bar.insertBefore(b,$('askbar'));
    if(!isDavid){const t=$('t-dna');if(t)t.hidden=true;if(location.hash==='#dna')location.hash='net'}
    if(!chosen)picker();
    else if(!isDavid&&!location.hash.slice(1))try{focusPerson(home())}catch(e){}
  }
  return{rel,kin,kinLine,one,start,isDavid,picker,meName};
})();
const relName=a=>POV.rel(a);
