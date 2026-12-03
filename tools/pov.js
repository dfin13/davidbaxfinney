/* Point of view: every relationship label is worked out from where the signed-in
   family member stands. A viewer is one of
     {t:'line',n}            a person on the main line (ahnentafel number n)
     {t:'col',c,g,ln,name}   a relative g generations below the parents of line person c;
                             ln is their line of descent, from that couple's child down to themselves
     {t:'guest'}             someone visiting
   Sign-in stores who signed in ('fp.person'); the viewer starts as that person and can be changed.
   Needs gen, P, D, $, el and esc from the page. */
const FPStore={ /* remembers small choices; works even where the browser blocks storage */
  mem:{},
  get(k){try{const v=localStorage.getItem(k);if(v!==null)return v}catch(e){}try{const v=sessionStorage.getItem(k);if(v!==null)return v}catch(e){}return k in this.mem?this.mem[k]:null},
  set(k,v){this.mem[k]=v;try{localStorage.setItem(k,v);return}catch(e){}try{sessionStorage.setItem(k,v)}catch(e){}},
  del(k){delete this.mem[k];try{localStorage.removeItem(k)}catch(e){}try{sessionStorage.removeItem(k)}catch(e){}}
};
/* English or French, as chosen on the sign-in page */
const T=(en,fr)=>FPStore.get('fp.lang')==='fr'?fr:en;
const POV=(()=>{
  const link=(location.hash.match(/^#(p|k)=(.+)$/)||[]).slice(1); /* a link to one person, read before the page rewrites the address */
  const KEY='fp.viewer',person=FPStore.get('fp.person')||'';
  const byName=name=>{const n=[1,2,3].find(a=>P.has(a)&&P.get(a).name===name),k=D.kin.find(k=>k.name===name&&k.pos);
    return n?{t:'line',n}:k?{t:'col',c:k.pos[0],g:k.pos[1],ln:k.ln,name:k.name}:null};
  let V=null;try{V=JSON.parse(FPStore.get(KEY))}catch(e){}
  if(!V||V.by!==person)V=byName(person);        /* a new sign-in starts from that person's own place */
  const chosen=!!V;V=V||{t:'line',n:1};
  const isDavid=V.t==='line'&&V.n===1;
  const W={par:{m:'father',f:'mother',u:'parent'},ch:{m:'son',f:'daughter',u:'child'},sib:{m:'brother',f:'sister',u:'brother or sister'},unc:{m:'uncle',f:'aunt',u:'uncle or aunt'},nep:{m:'nephew',f:'niece',u:'nephew or niece'}};
  const ORD=['','first','second','third','fourth','fifth','sixth','seventh','eighth'],REM=['','once','twice','three times','four times'];
  /* the same words in French; chosen inside the small helpers below */
  const fr=()=>FPStore.get('fp.lang')==='fr';
  const WF={par:{m:'père',f:'mère',u:'parent'},ch:{m:'fils',f:'fille',u:'enfant'},sib:{m:'frère',f:'sœur',u:'frère ou sœur'},unc:{m:'oncle',f:'tante'},nep:{m:'neveu',f:'nièce'}};
  const arr=n=>'arrière-'.repeat(Math.max(0,n));
  const duo=(f,s)=>s==='u'?f('m')+' ou '+f('f'):f(s); /* unknown sex: both forms */
  const ancF=(up,s)=>up===1?WF.par[s]:up<=4?arr(up-2)+'grand-'+WF.par[s]:(s==='m'?'aïeul':s==='f'?'aïeule':'ancêtre')+' à la '+up+'e génération';
  const descF=(y,s)=>y===1?WF.ch[s]:y<=4?arr(y-2)+(s==='f'?'petite-':'petit-')+WF.ch[s]:(s==='m'?'descendant':s==='f'?'descendante':'descendant ou descendante')+' à la '+y+'e génération';
  /* past three arrières the word gets too long: 'grand-oncle à la 8e génération', counted as ancF counts the ancestor beside them */
  const uncF=(x,s)=>duo(g=>x>=6?(g==='f'?'grand-tante':'grand-oncle')+' à la '+(x-1)+'e génération':arr(x-3)+(x>2?'grand-':'')+WF.unc[g],s);
  const nepF=(y,s)=>duo(g=>y>=6?(g==='f'?'petite-nièce':'petit-neveu')+' à la '+(y-1)+'e génération':arr(y-3)+(y>2?(g==='f'?'petite-':'petit-'):'')+WF.nep[g],s);
  function cousinF(d,r,s){
    const f=s==='f',e=f?'e':'',c=f?'cousine':s==='m'?'cousin':'cousin ou cousine';
    const far=r===1?' éloigné'+e+" d'une génération":r?' éloigné'+e+' de '+r+' générations':'';
    if(d===1)return c+' germain'+e+far;
    if(d===2&&!r)return c+' issu'+e+' de germains';
    return c+' au '+d+'e degré'+far;
  }
  const halfF=w=>w.split(' ou ').map(p=>'demi-'+p).join(' ou ');
  const de=n=>/^[aeiouyhàâäéèêëîïôöùûüœæ]/i.test(n)?"d'"+n:'de '+n; /* elision before a vowel or mute h */
  const your=()=>fr()?'Votre ':'Your ',you=()=>fr()?'Vous':'You';
  /* the stored English description, put into French piece by piece: '<shape> of <someone>', then the few other shapes the archive uses */
  const RELF={son:'fils',daughter:'fille',child:'enfant','infant daughter':'fille morte en bas âge','infant son':'fils mort en bas âge',brother:'frère',sister:'sœur','elder brother':'frère aîné',
    husband:'mari',wife:'femme','first wife':'première femme','second wife':'seconde femme','first husband':'premier mari','second husband':'second mari','third husband':'troisième mari',
    'half-brother':'demi-frère','half-sister':'demi-sœur','son-in-law':'gendre','daughter-in-law':'belle-fille','brother-in-law':'beau-frère','sister-in-law':'belle-sœur',
    stepfather:'beau-père',stepmother:'belle-mère',stepdaughter:'belle-fille',stepson:'beau-fils',father:'père',mother:'mère',grandfather:'grand-père',grandmother:'grand-mère',
    grandson:'petit-fils',granddaughter:'petite-fille',nephew:'neveu',niece:'nièce','great-nephew':'petit-neveu','great-niece':'petite-nièce',
    'great-great-grandson':'arrière-petit-fils',uncle:'oncle',aunt:'tante',cousin:'cousin','first cousin':'cousin germain','half first cousin':'demi-cousin germain',
    'double first cousin':'double cousin germain','second cousin':'cousin issu de germains','second cousin once removed':"cousin issu de germains, éloigné d'une génération",
    'cousin and son-in-law':'cousin et gendre',kinswoman:'parente',kinsman:'parent',kin:'parent',forebear:'ancêtre',founder:'fondateur','uncle in the line':'oncle dans la lignée',
    'godfather to a daughter':"parrain d'une fille",descendant:'descendant','distant cousin':'cousin éloigné'};
  const SHAPES=Object.keys(RELF).sort((a,b)=>b.length-a.length).map(x=>x.replace(/-/g,'\\-')).join('|');
  const OF=new RegExp('^('+SHAPES+') of (.+)$','i');
  /* bits of description that are not names */
  const BITS=[[/\bhis sister\b/g,'sa sœur'],[/\bhis brother\b/g,'son frère'],[/\bher brother\b/g,'son frère'],[/\bher sister\b/g,'sa sœur'],[/\bthe entomologist\b/g,"l'entomologiste"],
    [/\bthe (\w+) founder\b/g,'fondateur des $1'],[/\bthe judge\b/g,'le juge'],[/ the wine merchant\b/g,', le négociant en vins'],[/ of the Rum Warehouse\b/g," de l'entrepôt de rhum"],[/\bMother Marie-Augustine\b/g,'Mère Marie-Augustine'],[/\bof Burgundy\b/g,'de Bourgogne'],
    [/\bthe uncle\b/g,"l'oncle"],[/\buncle Josef\b/g,'oncle Josef'],[/ of Anton's 1905 manifest/g,' du manifeste de 1905 d\u2019Anton'],[/\bthe Lalouette sisters' husbands\b/g,'des maris des sœurs Lalouette'],
    [/\(born ([^)]+)\)/g,'(née $1)'],[/\((\d{4}) to (\d{4})\)/g,'($1 à $2)'],[/\(the elder\)/g,"(l'aîné)"],[/\bthe younger\b/g,'le jeune'],[/ dit /g,' dit '],
    [/\(not (\w+)'s son\)/g,'(pas le fils de $1)'],[/^(.+?)'s (first|second) (wife|husband)$/,(m,n,o,w)=>({first:{wife:'la première femme',husband:'le premier mari'},second:{wife:'la seconde femme',husband:'le second mari'}}[o][w])+' '+de(n)],[/\b(his|her) father\b/g,'son père'],[/\b(his|her) mother\b/g,'sa mère'],[/ of Port Louis/g,' de Port-Louis'],[/ of (?=[A-Z])/g,' de ']];
  const bits=t=>BITS.reduce((s,[a,b])=>s.replace(a,b),t);
  const ofName=t=>{t=bits(t).replace(/ and /g,' et ');return /^l'|^le |^la |^les /.test(t)?(t.startsWith('le ')?'du '+t.slice(3):t.startsWith('les ')?'des '+t.slice(4):'de '+t):/^fondateur/.test(t)?'du '+t:/^des /.test(t)?t:de(t)};
  const SEGF=[
    [/^(.+?)'s (brother|sister) in law$/,(m,n,w)=>(w==='brother'?'beau-frère':'belle-sœur')+' '+de(n)],
    [/^([A-Z][\w' ]*?|de Chazal) (cousin|kinsman|forebear|relative)( by marriage)?( in the United States)?$/,(m,f,w,b,u)=>({cousin:'cousin',kinsman:'parent',forebear:'ancêtre',relative:'parent'}[w])+' '+f+(b?' par alliance':'')+(u?' aux États-Unis':'')],
    [/^([A-Z][\w' ]*?|de Chazal) (cousin|kinsman|forebear|relative)( by marriage)? of (.+)$/,(m,f,w,b,n)=>({cousin:'cousin',kinsman:'parent',forebear:'ancêtre',relative:'parent'}[w])+' '+f+(b?' par alliance':'')+' '+ofName(n)],
    [/^(\w+) by marriage$/,(m,f)=>f+' par alliance'],
    [/^cousin in the (.+) family$/,(m,f)=>'cousin de la famille '+f],
    [/^of the same (.+) family$/,(m,f)=>'de la même famille '+f],
    [/^of the (.+) family of (.+)$/,(m,f,p)=>'de la famille '+f+' '+de(p)],
    [/^of the (.+) family into which (.+) married$/,(m,f,n)=>'de la famille '+f+', où se sont mariées '+n.replace(/^two (.+) daughters$/,'deux filles $1')],
    [/^of the (.+) family$/,(m,f)=>'de la famille '+f],
    [/^of the family into which (.+) married$/,(m,n)=>'de la famille où '+n+" s'est marié"],
    [/^of (.+)'s family$/,(m,n)=>'de la famille '+de(n)],
    [/^earlier (.+) of (.+)$/,(m,f,p)=>'un '+f+' plus ancien, '+de(p==='Port Louis'?'Port-Louis':p)],
    [/^came on the (.+) with (.+)$/,(m,s,n)=>'arrivé sur le '+s+' avec '+n],
    [/^cousin of (.+?) through the (.+) sisters$/,(m,n,f)=>'cousin '+de(n)+' par les sœurs '+f],
    [/^founder of (.+)'s family$/,(m,n)=>'fondateur de la famille '+de(n)],
    [/^founder of the (.+) family (on|in) (.+)$/,(m,f,x,p)=>'fondateur de la famille '+f+(p==='Bourbon'?' à Bourbon':p==='Mauritius'?' à Maurice':' '+p)],
    [/^in the tree as (her|his) father$/,()=>"dans l'arbre comme son père"],
    [/^himself a (.+)$/,(m,f)=>'lui-même un '+f],
    [/^father of a (.+) cousin$/,(m,f)=>"père d'un cousin "+f],
    [/^of the (.+) branch$/,(m,f)=>'de la branche '+f],
    [/^(already|baptism found)/,()=>''],
    [/^into which two (.+) daughters married$/,(m,f)=>'où deux filles '+f+' se sont mariées'],
    [/^child of a daughter of (.+) and a (\w+)$/,(m,n,f)=>"enfant d'une fille "+de(n)+" et d'un "+f],
    [/^priest$/,()=>'prêtre'],[/^of Madrid$/,()=>'de Madrid'],[/^Solitude$/,()=>'Solitude'],[/^Curepipe$/,()=>'Curepipe'],[/^Cap Malheureux$/,()=>'Cap Malheureux'],
    [/^first cousin of (Marion)$/,(m,n)=>'cousin germain de '+n]];
  const segF=t=>{for(const[a,b]of SEGF){const m=a.exec(t);if(m)return b(...m)}
    const m=OF.exec(t);if(m)return RELF[m[1].toLowerCase()]+' '+ofName(m[2]);
    const r=RELF[t.toLowerCase()];return r!=null?r:bits(t)};
  const relF=t=>t.split(/(, |; )/).map((x,i)=>i%2?x:segF(x)).filter((x,i,a)=>x!==''&&!(i%2&&(a[i+1]===''||i===a.length-1))).join('');
  const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
  const sexOf=a=>a===1||a%2===0?'m':'f';
  const anc=(up,s)=>fr()?ancF(up,s):up===1?W.par[s]:up===2?'grand'+W.par[s]:up===3?'great-grand'+W.par[s]:(up-2)+'× great-grand'+W.par[s];
  const greats=(n,w)=>n<=0?w:n===1?'great-'+w:n===2?'great-great-'+w:n+'× great-'+w;
  const isAnc=(u,l)=>gen(u)>gen(l)&&Math.floor(u/2**(gen(u)-gen(l)))===l;
  /* x: the viewer's generations below the shared ancestors; y: the other person's */
  function word(x,y,s){
    if(x===0&&y===0)return'';
    if(fr())return x===0?descF(y,s):y===0?ancF(x,s):x===1&&y===1?WF.sib[s]:y===1?uncF(x,s):x===1?nepF(y,s):cousinF(Math.min(x,y)-1,Math.abs(x-y),s);
    if(x===0)return y===1?W.ch[s]:greats(y-2,'grand'+W.ch[s]);
    if(y===0)return anc(x,s);
    if(x===1&&y===1)return W.sib[s];
    if(y===1)return greats(x-2,W.unc[s]);
    if(x===1)return greats(y-2,W.nep[s]);
    const d=Math.min(x,y)-1,r=Math.abs(x-y);
    return(ORD[d]||d+'th')+' cousin'+(r?' '+(REM[r]||r+' times')+' removed':'');
  }
  const davids=a=>a===1?'David':fr()?cap(anc(gen(a),sexOf(a)))+' de David':"David's "+anc(gen(a),sexOf(a));
  /* a person on the main line */
  function rel(a){
    const s=sexOf(a);
    if(V.t==='guest')return davids(a);
    if(V.t==='line'){const n=V.n;
      if(a===n)return you();
      if(isAnc(a,n))return cap(anc(gen(a)-gen(n),s));
      if(isAnc(n,a))return your()+word(0,gen(n)-gen(a),s);
      if(n>3)return'';                      /* two ancestors on different branches */
      if(a<=3)return fr()?'Votre '+(s==='m'?'mari':'femme'):'Your '+(s==='m'?'husband':'wife');
      if(fr())return cap(anc(gen(a)-1,s))+' de votre '+(n===2?'femme':'mari');
      return'Your '+(n===2?"wife's ":"husband's ")+anc(gen(a)-1,s)}
    const c=V.c,g=V.g;
    if(isAnc(a,c))return cap(anc(g+gen(a)-gen(c)-1,s));
    if(a===c||isAnc(c,a))return your()+word(g,gen(c)-gen(a)+1,s);
    return davids(a);
  }
  /* a relative off the main line; '' when there is no blood tie to state */
  /* the two counts behind every label: x, the viewer's generations below the shared ancestors, and y, the other person's; null when there is no blood tie */
  function xyKin(k){
    if(V.t==='guest'||!k.pos)return null;
    if(V.t==='col'&&V.name&&V.name===k.name)return[0,0];
    const kc=k.pos[0],kg=k.pos[1],id=V.t==='line',mc=id?V.n:V.c,mg=id?1:V.g;
    let x,y;
    if(id&&isAnc(mc,kc))return[0,kg+gen(mc)-gen(kc)-1];
    if(mc===kc){x=mg;y=kg;if(!id&&V.ln&&k.ln){let n=0;while(n<V.ln.length&&n<k.ln.length&&V.ln[n]===k.ln[n])n++;x-=n;y-=n}}
    else if(isAnc(kc,mc)){x=mg+gen(kc)-gen(mc);y=kg}
    else if(isAnc(mc,kc)){x=mg;y=kg+gen(mc)-gen(kc)}
    else return null;
    return[x,y];
  }
  function xyLine(a){
    if(V.t==='guest')return null;
    if(V.t==='line'){const n=V.n;return a===n?[0,0]:isAnc(a,n)?[gen(a)-gen(n),0]:isAnc(n,a)?[0,gen(n)-gen(a)]:null}
    const c=V.c,g=V.g;
    return isAnc(a,c)?[g+gen(a)-gen(c)-1,0]:a===c||isAnc(c,a)?[g,gen(c)-gen(a)+1]:null;
  }
  const steps=r=>r.a?xyLine(r.a):D.kin[r.k]?xyKin(D.kin[r.k]):null;
  /* a relative whose name is not known yet is shown by how they are related, never by a stand-in name */
  const shown=k=>k&&k.hid?T('Name not yet known','Nom pas encore connu'):(k&&k.name)||'';
  function kin(k){
    const r=xyKin(k);if(!r)return'';
    const s=k.sx||'u',x=r[0],y=r[1];
    if(!x&&!y)return you();
    const w=word(x,y,s);
    const half=k.half&&x===1&&y===1;
    return w?(fr()?'Votre '+(half?halfF(w):w):'Your '+(half?'half-':'')+w):you();
  }
  /* ---------- any two people ---------- */
  const specOf=r=>r.a?{t:'line',n:r.a}:(k=>({t:'col',c:k.pos[0],g:k.pos[1],ln:k.ln,name:k.name}))(D.kin[r.k]);
  const nameOf=r=>r.a?P.get(r.a).name:D.kin[r.k].name;
  /* the people between someone and the couple above main-line person t */
  function climb(r,t){const out=[],up=(from,to)=>{for(let i=gen(to)-gen(from)-1;i>=0;i--)out.push(P.get(Math.floor(to/2**i)).name)};
    if(r.a){out.push(P.get(r.a).name);up(r.a,t)}
    else{const k=D.kin[r.k];(k.ln&&k.ln.length===k.pos[1]?k.ln.slice().reverse():[k.name]).forEach((n,i,all)=>out.push(i===0&&k.hid?T('name\u00a0not\u00a0yet\u00a0known','nom\u00a0pas\u00a0encore\u00a0connu'):i===all.length-1&&!D.kin.some(x=>x.name===n)&&k.pos[1]>1?(D.kin.find(x=>x.pos&&x.pos[0]===k.pos[0]&&x.pos[1]===1&&x.ln&&x.ln[0]===n)||{name:n}).name:n));up(k.pos[0],t)}
    const f=P.get(2*t),m=P.get(2*t+1);out.push([f,m].filter(x=>x&&!x.ph).map(x=>x.name).join(T(' and ',' et '))||T('their parents','leurs parents'));return out}
  function between(A,B){
    if((A.a&&A.a===B.a)||(A.k!=null&&A.k===B.k))return{same:true};
    if((A.k!=null&&!D.kin[A.k].pos)||(B.k!=null&&!D.kin[B.k].pos))return{none:true};
    const keep=V;let label='';V=specOf(A);try{label=B.a?rel(B.a):kin(D.kin[B.k])}finally{V=keep}
    if(!label||/^David|(^| de )David$/.test(label))return{none:true};
    const ca=A.a||D.kin[A.k].pos[0],cb=B.a||D.kin[B.k].pos[0],t=ca===cb||isAnc(ca,cb)?ca:isAnc(cb,ca)?cb:0;
    let left=[],right=[],top='';
    if(t){left=climb(A,t);right=climb(B,t);const i=left.findIndex(n=>right.includes(n));
      if(i>=0){top=left[i];right=right.slice(0,right.indexOf(top));left=left.slice(0,i)}}
    return{label:label.replace(/^(Your|Votre) /,'').replace(/^./,c=>c.toLowerCase()),top,left,right}}
  /* a relative described only by their tie to someone else ("nephew of Francis Swanson") is placed through that person:
     blood ties by the steps up from them (u) and down again (d); marriages and other ties name that person's place */
  const BLOOD={son:[0,1],daughter:[0,1],child:[0,1],'infant daughter':[0,1],'infant son':[0,1],grandson:[0,2],granddaughter:[0,2],
    nephew:[1,2],niece:[1,2],'great-nephew':[1,3],'great-niece':[1,3],brother:[1,1],sister:[1,1],'elder brother':[1,1],'first cousin':[2,2]};
  const SEXOF=w=>/^(son|grandson|nephew|great-nephew|brother|elder brother|husband|first husband|second husband|son-in-law|brother-in-law|stepfather|father|grandfather|uncle|kinsman|infant son|stepson)$/.test(w)?'m':
    /^(daughter|granddaughter|niece|great-niece|sister|wife|first wife|second wife|daughter-in-law|sister-in-law|stepmother|mother|grandmother|aunt|kinswoman|infant daughter|stepdaughter)$/.test(w)?'f':'u';
  const SPOUSE=/^(wife|husband|first wife|second wife|first husband|second husband) of /i;
  const toks=s=>new Set(String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\([^)]*\)/g,' ').match(/[a-z]+/g)||[]);
  const STOP=new Set(['the','of','de','du','la','le','d']);
  const tied=new Map();
  function target(k){ /* the person a description is tied to: {ref, shape, rest} or null */
    if(tied.has(k))return tied.get(k);let out=null;
    const m=OF.exec(k.rel||'');
    if(m){const shape=m[1].toLowerCase(),rest=m[2],who=rest.split(/,|;| \(| and /)[0].trim().replace(/^the \w+ /,'').replace(/ the [\w ]+$/,''),want=[...toks(who)].filter(t=>!STOP.has(t));
      const line=[...P.values()].filter(p=>!p.ph),kins=D.kin.map((x,i)=>[x,i]).filter(([x])=>x!==k);
      let ref=null;if(k.pos&&/^(half-)?(brother|sister|elder brother)$/.test(shape))ref={a:k.pos[0]}; /* a brother or sister already placed on the line */
      const exact=line.find(p=>p.name===who)||null,ek=exact?null:kins.find(([x])=>x.name===who);
      if(ref);else if(exact)ref={a:exact.ahn};else if(ek)ref={k:ek[1]};
      else if(want.length&&!ref){const fit=n=>{const t=toks(n);return want.every(w=>t.has(w))};
        const ps=line.filter(p=>fit(p.name)),ks=kins.filter(([x])=>x.pos&&fit(x.name));
        const near=ps.find(p=>p.ahn===k.near)||(ps.length===1?ps[0]:null);
        if(near)ref={a:near.ahn};else if(!ps.length&&ks.length===1)ref={k:ks[0][1]};else if(!ps.length&&ks.length>1){const n2=ks.find(([x])=>x.near===k.near);if(n2)ref={k:n2[1]}}}
      if(ref)out={ref,shape,rest}}
    tied.set(k,out);return out}
  /* the two counts for anyone, following a chain of described ties when there is no place on the tree */
  function xyOf(r,depth=0){
    if(r.a)return xyLine(r.a);const k=D.kin[r.k];if(!k)return null;if(k.pos)return xyKin(k);
    const t=target(k),b=t&&BLOOD[t.shape];if(!b||SPOUSE.test(k.rel)||depth>4||V.t==='guest')return null;
    const xy=xyOf(t.ref,depth+1);if(!xy)return null;const[x,y]=xy,[u,dn]=b;return u<=y?[x,y-u+dn]:[x+u-y,dn]}
  const lower=s=>s.replace(/^(Your|Votre|You|Vous)\b/,w=>w.toLowerCase());
  const sexK=k=>k.sx||SEXOF((OF.exec(k.rel||'')||[])[1]||'');
  /* how the viewer would name someone, as a phrase after 'of' / 'de' */
  function whoOf(r){
    if(r.a){const w=rel(r.a);if(!w)return'';if(/^(Your|Votre|You|Vous)\b/.test(w))return lower(w);
      if(fr()&&/ de David$/.test(w))return(/^[aeiouyhàâéèêî]/i.test(w)?"l'":sexOf(r.a)==='f'?'la ':'le ')+w.charAt(0).toLowerCase()+w.slice(1);
      return fr()?(/^David/.test(w)?w:/ de votre /.test(w)?(sexOf(r.a)==='f'?'la ':'le ')+w.charAt(0).toLowerCase()+w.slice(1):'votre '+w.charAt(0).toLowerCase()+w.slice(1)):(/^David/.test(w)?w:'your '+w.charAt(0).toLowerCase()+w.slice(1))}
    const xy=xyOf(r);if(!xy)return'';if(!xy[0]&&!xy[1])return fr()?'vous':'you';const w=word(xy[0],xy[1],sexK(D.kin[r.k]));return w?(fr()?'votre ':'your ')+w:''}
  function tieLine(k,d){
    const t=target(k);if(!t||V.t==='guest')return'';
    if(BLOOD[t.shape]&&!SPOUSE.test(k.rel)){const xy=xyOf({k:D.kin.indexOf(k)});if(xy){const w=word(xy[0],xy[1],k.sx||SEXOF(t.shape));return w?your()+w+', '+d:you()}}
    const who=whoOf(t.ref);if(!who)return'';
    const sh=fr()?RELF[t.shape]:t.shape,rest=fr()?relF(t.rest):t.rest;
    if(!fr())return cap(sh)+' of '+who+', '+rest;
    return cap(sh)+(/^le /.test(who)?' du '+who.slice(3):' de '+(/^(votre|vous|David|la |l')/.test(who)?who:"l'"+who))+', '+rest}
  /* someone married into the family, or a parent of such a person, who is the viewer's own ancestor: the viewer's line runs
     through a child whose record names them as a parent (Jean Poupinel de Valencé is Hugo's great-grandfather, not only
     "husband of your great-grandmother") */
  function inlawUp(k,seen){const me=self();if(me<0||!k||!k.rel)return 0;seen=seen||new Set();if(seen.has(k.name))return 0;seen.add(k.name);
    const v=D.kin[me],ln=(v.ln&&v.ln.length?v.ln:[v.name]).map(n=>(D.kin.find(x=>x.name===n||x.name.startsWith(n+' '))||{name:n}));
    const at=n=>{for(let i=ln.length-1;i>=0;i--){const c=ln[i].name;if(c===n||n.startsWith(c+' ')||c.startsWith(n+' '))return ln.length-1-i}return-1};
    let m=k.rel.match(/^(?:first |second |third )?(?:husband|wife|widow|widower) of (.+?)(?:,|$)/i);
    if(m){const d=at(m[1].trim());if(d>0){const ch=ln[ln.length-d];if(ch&&ch.rel&&ch.rel.includes(k.name))return d}return 0}
    m=k.rel.match(/^(father|mother) of (.+?)(?:,|$)/i);
    if(m){const y=m[2].trim();let d=at(y);if(d<=0){const yr=D.kin.find(x=>x.name===y);d=yr?inlawUp(yr,seen):0}return d>0?d+1:0}
    return 0}
  const kinLine=k=>{if(!k)return'';const d=k.rel&&fr()?relF(k.rel):k.rel,mr=meRef(),me=mr?(nameOf(mr)||'').split(' ')[0]:'';
    {const up=inlawUp(k);if(up){const sx=k.sx||(/^(husband|widower|father)/i.test(k.rel)?'m':/^(wife|widow|mother)/i.test(k.rel)?'f':'u');return your()+anc(up,sx)+(d?', '+d:'')}}
    {const m=String(k.rel||'').match(/^(son|daughter|child) of (.+?)(?:,|$)/i);const me=self();
      const onLine=me>=0&&(D.kin[me].ln||[D.kin[me].name]).some(n=>n===k.name||k.name.startsWith(n+' '));
      if(m&&me>=0&&!onLine){const ps=m[2].split(/\s+and\s+/).map(x=>x.trim());let best=0;
        for(const n of ps){const r=D.kin.find(x=>x.name===n);const up=r?inlawUp(r):0;if(up>best)best=up}
        if(best>=2){const sx=k.sx||(/^son/i.test(m[1])?'m':/^daughter/i.test(m[1])?'f':'u'),g=best-1,base=sx==='f'?(fr()?'tante':'aunt'):sx==='m'?(fr()?'oncle':'uncle'):(fr()?'oncle ou tante':'uncle or aunt');
          const w=g===1?base:g===2?(fr()?'grand-'+base:'great-'+base):(fr()?(g-1)+'× grand-'+base:(g-1)+'× great-'+base);return your()+w+(d?', '+d:'')}}}
    const r=k.rel&&SPOUSE.test(k.rel)?'':kin(k);
    if(r)return d&&!(me&&new RegExp('\\b(of|de) '+me+'\\b').test(d))?r+', '+d:r;
    return k.rel&&tieLine(k,d)||d||''};
  const meName=()=>V.t==='guest'?T('a guest','un invité'):V.t==='line'?(P.get(V.n)||{}).name:V.name||T('a family member','un membre de la famille');
  const one=()=>isDavid?you():'David';
  const home=()=>V.t==='col'?V.c:V.t==='line'?V.n:1;
  const meRef=()=>V.t==='line'?{a:V.n}:V.t==='col'&&self()>=0?{k:self()}:null;
  const self=()=>V.t==='col'&&V.name?D.kin.findIndex(k=>k.name===V.name):-1; /* the viewer's own entry, when they are a relative */

  function set(v){v.by=person;FPStore.set(KEY,JSON.stringify(v));location.hash='';location.reload()}
  /* one plain dialog look, shared with the menu in styles.js */
  const DLG=`.fp-dlg{position:fixed;inset:0;z-index:95;display:grid;place-items:center;padding:16px;background:var(--d-veil);font:16px/1.45 Geist,system-ui,sans-serif;overflow:auto}
.fp-dlg *{box-sizing:border-box}
.fp-dlg .box{position:relative;width:min(560px,100%);max-height:100%;overflow:auto;background:var(--d-bg);color:var(--d-fg);color-scheme:light;border-radius:10px;padding:22px}
.fp-dlg{--d-bg:#FFFFFF;--d-fg:#14233B;--d-mut:#55677A;--d-line:#7A8A94;--d-hair:#cfd6dc;--d-soft:#F1F4F6;--d-main-bg:#14233B;--d-main-fg:#FFFFFF;--d-ok:#2F6B4F;--d-bad:#A3352B;--d-gold:#B8862B;--d-veil:rgba(10,14,24,.5);--liv:#2F6B4F;--colon:#B8862B}
html[data-theme="night"] .fp-dlg{--d-bg:#0d1526;--d-fg:#eef1f8;--d-mut:#9ba7c0;--d-line:#3a4d73;--d-hair:#1f2c47;--d-soft:#152038;--d-main-bg:#eef1f8;--d-main-fg:#060913;--d-ok:#7CC2B0;--d-bad:#FF9A8F;--d-gold:#e9bd5b;--d-veil:rgba(2,4,10,.72);--liv:#7CC2B0;--colon:#e9bd5b}
html[data-theme="night"] .fp-dlg .box{color-scheme:dark}
.fp-dlg .fp-av{background-color:var(--d-soft)}
.fp-dlg h2{font:500 24px/1.2 Fraunces,Georgia,serif;margin:0 40px 8px 0;color:var(--d-fg)}
.fp-dlg h3{font:500 15px Geist,system-ui,sans-serif;margin:20px 0 8px;color:var(--d-fg)}
.fp-dlg p{margin:0 0 14px;color:var(--d-mut);font-size:15px}
.fp-dlg button,.fp-dlg select,.fp-dlg input{font:inherit;color:var(--d-fg);background:var(--d-bg);border:1px solid var(--d-line);border-radius:6px;padding:9px 13px;min-height:44px;cursor:pointer}
.fp-dlg input,.fp-dlg select{width:100%;cursor:auto}
.fp-dlg button:hover{border-color:var(--d-fg);background:var(--d-soft)}
.fp-dlg button.main{background:var(--d-main-bg);color:var(--d-main-fg);border-color:var(--d-main-bg)}
.fp-dlg :focus-visible{outline:2px solid var(--d-ok);outline-offset:2px}
.fp-dlg .x{position:absolute;right:12px;top:12px;width:44px;padding:0;border-color:transparent;font-size:22px;line-height:1}
.fp-dlg .opts{display:flex;flex-wrap:wrap;gap:8px;max-height:38vh;overflow:auto;margin-top:10px;padding:2px}
.fp-dlg label{display:grid;gap:5px;font-size:14px;color:var(--d-mut);margin-top:10px}
.fp-dlg .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.fp-dlg .row button{flex:0 1 auto;white-space:nowrap}@media(max-width:420px){.fp-dlg .row button{flex:1 1 100%;white-space:normal}}`;
  /* opens a dialog; closes on the close button, Escape or a click outside. It takes the focus (its first control,
     without scrolling the page under it) and keeps it: Tab cycles inside, and focus that wanders behind comes back. */
  const FOCUSABLE='button,input,select,textarea,a[href],[tabindex]:not([tabindex="-1"])';
  const top=()=>{const all=[...document.querySelectorAll('.fp-dlg')];return all[all.length-1]||null};
  document.addEventListener('keydown',e=>{const ov=top();if(!ov)return;
    if(e.key==='Escape'&&ov.close&&ov.canClose){e.preventDefault();ov.close();return}
    if(e.key!=='Tab')return;const f=[...ov.querySelectorAll(FOCUSABLE)].filter(x=>!x.hidden&&!x.disabled&&x.offsetParent!==null);if(!f.length)return;
    const i=f.indexOf(document.activeElement);
    if(i<0||(e.shiftKey&&i===0)||(!e.shiftKey&&i===f.length-1)){e.preventDefault();f[e.shiftKey?(i<0?f.length-1:f.length-1):0].focus({preventScroll:true})}},true);
  document.addEventListener('focusin',e=>{const ov=top();if(ov&&!ov.contains(e.target)){const f=ov.querySelector(FOCUSABLE);if(f)f.focus({preventScroll:true})}});
  function dialog(id,label,html,canClose=true){
    const old=document.getElementById(id);if(old)old.remove();
    const back=document.activeElement,ov=el('div',{id,class:'fp-dlg',role:'dialog','aria-modal':'true','aria-label':label});
    ov.innerHTML=`<div class="box">${canClose?'<button class="x" aria-label="'+T('Close','Fermer')+'">×</button>':''}${html}</div>`;
    const close=()=>{ov.remove();if(back&&back.focus&&back.isConnected)back.focus({preventScroll:true})};
    if(canClose){ov.querySelector('.x').onclick=close;ov.addEventListener('click',e=>{if(e.target===ov)close()})}
    document.body.appendChild(ov);ov.close=close;ov.canClose=canClose;
    const first=[...ov.querySelectorAll('.box '+FOCUSABLE.split(',').join(',.box '))].find(x=>!x.classList.contains('x')&&!x.hidden&&x.offsetParent!==null)||ov.querySelector('.x');
    if(first)first.focus({preventScroll:true});
    return ov;
  }
  function picker(){
    const line=[1,3,2].filter(n=>P.has(n)).map(n=>({label:P.get(n).name,v:{t:'line',n}}));
    const named=D.kin.filter(k=>k.liv&&k.pos&&!k.hid).map(k=>({label:k.name,v:{t:'col',c:k.pos[0],g:k.pos[1],ln:k.ln,name:k.name}})).sort((a,b)=>a.label.localeCompare(b.label));
    const couples=[6,7,14,15,12,13,4,5].filter(c=>P.has(2*c)&&P.has(2*c+1)&&!P.get(2*c).ph&&!P.get(2*c+1).ph);
    const all=[...line,...named];
    const ov=dialog('fp-who',T('Who are you?','Qui êtes-vous ?'),`<h2>${T('Who are you?','Qui êtes-vous ?')}</h2><p>${T('Choose your name and the whole family is shown from where you stand.',"Choisissez votre nom et toute la famille s'affiche de votre point de vue.")}</p>
      <input class="find" type="search" placeholder="${T('Type your name','Tapez votre nom')}" aria-label="${T('Find your name','Trouvez votre nom')}">
      <div class="opts">${all.map((o,i)=>`<button data-i="${i}">${esc(o.label)}</button>`).join('')}</div>
      <h3>${T('Not on the list?',"Vous n'êtes pas dans la liste ?")}</h3>
      <label>${T('I descend from','Je descends de')}<select class="c">${couples.map(c=>`<option value="${c}">${esc(P.get(2*c).name)}${T(' and ',' et ')}${esc(P.get(2*c+1).name)}</option>`).join('')}</select></label>
      <label>${T('as their','et je suis leur')}<select class="g"><option value="1">${T('child','enfant')}</option><option value="2" selected>${T('grandchild','petit-enfant')}</option><option value="3">${T('great-grandchild','arrière-petit-enfant')}</option><option value="4">${T('great-great-grandchild','arrière-arrière-petit-enfant')}</option></select></label>
      <div class="row"><button class="main go">${T('Show my view','Afficher ma vue')}</button><button class="guest">${T('I am visiting','Je suis en visite')}</button></div>`,chosen);
    ov.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>set(all[+b.dataset.i].v));
    ov.querySelector('.go').onclick=()=>set({t:'col',c:+ov.querySelector('.c').value,g:+ov.querySelector('.g').value});
    ov.querySelector('.guest').onclick=()=>set({t:'guest'});
    ov.querySelector('.find').oninput=e=>{const q=e.target.value.toLowerCase();ov.querySelectorAll('[data-i]').forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(q))};
    ov.querySelector('.find').focus({preventScroll:true});
  }
  function start(){
    const st=el('style',{});st.textContent=DLG+`
.fp-menu{font:inherit;font-size:13px;color:var(--mut,#93a0b8);background:none;border:1px solid rgba(200,214,240,.22);border-radius:8px;padding:7px 12px;cursor:pointer;white-space:nowrap;max-width:220px;overflow:hidden;text-overflow:ellipsis}
.fp-menu:hover,.fp-menu:focus-visible{color:#e8edf7;border-color:rgba(200,214,240,.5)}
@media(max-width:600px){header.bar .brand{order:-2}header.bar .fp-menu{order:-1;margin-left:auto;min-height:40px}#nethint{display:none}
/* on a phone the sections sit at the bottom, within reach of a thumb */
header.bar .tabs{position:fixed;left:0;right:0;bottom:0;z-index:30;background:var(--ink);border-top:1px solid var(--line);justify-content:space-around;padding:2px 6px calc(2px + env(safe-area-inset-bottom,0px))}
header.bar .tabs button{flex:1;min-height:48px;border-bottom:0;border-top:2px solid transparent}header.bar .tabs button[aria-selected=true]{border-top-color:var(--fg)}
body{padding-bottom:calc(54px + env(safe-area-inset-bottom,0px))}}
html[data-size="2"] :is(#classic,#ftree,#ftime,#ch-reg,#dossier,.fp-dlg .box){zoom:1.15}html[data-size="3"] :is(#classic,#ftree,#ftime,#ch-reg,#dossier,.fp-dlg .box){zoom:1.3}
.fp-trail{display:block;font-size:13px;opacity:.75;margin:0 0 6px}.fp-ask{font-size:14px;opacity:.85}.fp-ask button{font:inherit;padding:0;border:0;background:none;color:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer;min-height:0}
/* portraits are all alike: a circle, the initial on a flat tint until there is a photo */
.fp-av{display:grid;place-items:center;width:56px;height:56px;border-radius:50%;background:center/cover rgba(125,140,155,.28);margin:0 0 10px;font:500 22px Fraunces,Georgia,serif}.fp-av.on{color:transparent;filter:saturate(.8)}
/* the wordmark's colon is two of the dots the family is drawn with */
.fp-colon{display:inline-block;width:.15em;height:.5em;margin:0 .1em 0 .06em;vertical-align:.02em;background:radial-gradient(circle closest-side,var(--colon,#E9BD5B) 96%,transparent) top/100% .15em no-repeat,radial-gradient(circle closest-side,var(--colon,#E9BD5B) 96%,transparent) bottom/100% .15em no-repeat}
/* the living carry one small steady dot before their name; the dead are shown by their years */
.fp-liv::before{content:'';display:inline-block;width:.36em;height:.36em;border-radius:50%;background:var(--liv,#7CC2B0);margin-right:.45em;vertical-align:.14em}
.fp-fam{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:7px;vertical-align:1px}
.yrs{font-variant-numeric:tabular-nums}
/* what you can do with a person stays quiet: plain links, not a row of boxes */
.fp-tools{display:flex!important;flex-wrap:wrap;margin-top:14px!important;gap:4px 16px!important}.fp-tools button{font:inherit!important;font-size:13px!important;padding:6px 0!important;border:0!important;background:none!important;color:inherit!important;opacity:.8;text-decoration:underline;text-underline-offset:3px;min-height:0!important;width:auto!important}.fp-tools button:hover{opacity:1}
/* gold is kept for one thing: the line between two people */
.fp-gold{font-style:normal;color:var(--d-gold,#B8862B)}
header.bar .tabs button[aria-selected=true]{border-bottom-color:var(--fg)}#askgo{background:var(--fg)}`;
    document.head.appendChild(st);
    if(!chosen)picker();
    else if(!isDavid&&!location.hash.slice(1))try{focusPerson(home());if(self()>=0)showKin(D.kin[self()])}catch(e){}
    /* "Me" on the star map means whoever is viewing */
    document.querySelectorAll('.ctl button').forEach(b=>{if(b.textContent.trim()==='Me')b.addEventListener('click',e=>{if(isDavid)return;e.stopImmediatePropagation();try{focusPerson(home());if(self()>=0)showKin(D.kin[self()])}catch(_){}},true)});
  }
  return{relF,rel,kin,kinLine,one,start,isDavid,picker,meName,dialog,person,between,nameOf,home,self,link,meRef,steps,shown};
})();
const relName=a=>POV.rel(a);
