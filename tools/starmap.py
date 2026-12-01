"""Quiet refinements to the Constellation star map and its side panel:
the living breathe, family names run along their lines, relatives get stars of their own, the map has its own looks (night, day, old chart by day or night),
one label system names the stars that matter most to whoever is viewing, with light falling off from the person in focus,
the camera has weight (eased zoom, momentum, travelling light, quiet instruments while it moves),
and generations are distance: one perspective projection, a slight tilt toward the pointer, soft far stars, an idle drift.
The layout gives each wedge of the circle the room its people need, ancestors and relatives alike: each grandparent's family holds a
sector in its own colour, brothers and sisters sit on their sibling's generation ring, and each family's relatives fan out in a slice
that no other line crosses.

    import starmap; h = starmap.apply(h)

Exact-string replacements only. Each asserts how many times its target occurs,
so a change to the explorer page fails here loudly instead of silently.
The targets do not overlap the ones build_portal.py rewrites, so the order of the two does not matter.
"""

LIVING = "!{0}.d&&({0}.liv||({0}.b&&{0}.b>1935))"  # the same test as FPStyle.alive, written inline


# Added inside the network module, just before build(). Plain script, no template literals.
NET_JS = r"""  // ---- surname runs and relatives' branches (starmap.py) ----
  let SN=null,SNbase=1,SNfit=1,SNkey='',ST=null,LB=[],LBOX=[],LIVE=new Set(),LT=0,FR=0,NOW=0,ZO=1,FARK=1,DZ=1,LK=1,FOC=null,FT=0,selKin=null,selN=0,LEGQ=null,SPK=null,WR=1e4,
      DT=16,PREVT=0,SLOW=0,LOWQ=false,ZT=null,FLY=null,VX=0,VY=0,DLX=0,DLY=0,DLT=0,PW=null,TAPT=0,TAPX=0,TAPY=0,DBLT=0,CT=0,
      MOVT=-1e9,ZMT=-1e9,PCX=0,PCY=0,PCS=0,RA=0,ZA=0,HOVO=null,HS=null,HID=1,HA=0,PATH=null,PT0=0,PGROW=1,BEADS=null,FLD=null,RDT='';
  const GC=new Int32Array(40),GMN=new Int32Array(40),GMX=new Int32Array(40);
  const snPart=/^(de|du|des|d'|la|le|van|von)$/i;
  function snWords(s){return String(s||'').replace(/\([^)]*\)/g,' ').replace(/,.*$/,' ').replace(/(^|\s)['"‘“][^'"’”]*['"’”](?=\s|$)/g,' ').replace(/\sdit\s.*$/i,' ').split(/\s+/).filter(w=>w&&!/^(the|younger|elder|sr\.?|jr\.?|i|ii|iii|iv)$/i.test(w))}
  // one name alone: the last word, the particles before it, and a capitalised word before "de" (never the given name)
  function snTail(w){if(!w.length)return'';let i=w.length-1;
    for(;;){while(i>0&&snPart.test(w[i-1]))i--;if(i>1&&/^de$/i.test(w[i])&&/^(\p{Lu}|d'|l')/u.test(w[i-1])){i--;continue}break}
    return w.slice(i).join(' ')}
  // a chain of names: the longest ending that most of the line shares (so a repeated middle name does not count)
  function snName(names){const L=names.map(snWords),key=w=>w.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase(),M=new Map();let S=0;
    L.forEach(w=>{for(let k=1;k<w.length;k++){const t=w.slice(w.length-k),q=t.map(key).join(' '),o=M.get(q)||{c:0,k};o.c++;o.t=t.join(' ');M.set(q,o);if(k===1&&o.c>S)S=o.c}});
    let best=null;const need=Math.max(2,Math.ceil(.6*S));M.forEach(o=>{if(o.c>=need&&(!best||o.k>best.k||(o.k===best.k&&o.c>best.c)))best=o});
    return best?best.t:snTail(L[0]||[])}
  // every father-to-child chain, from the earliest named father down to the child who last carried the name
  function snBuild(){SN=[];nodes.forEach(n=>{const p=n.p;if(!p||p.ph)return;const f=P.get(n.a*2);if(f&&!f.ph)return;const ch=[n];let c=n.a;
      while(c>1&&c%2===0){const m=N.get(c/2);if(!m||!m.p||m.p.ph)break;ch.push(m);c/=2}
      if(ch.length<2)return;const t=snName(ch.map(m=>m.p.name));if(!t||/^named$/i.test(t))return;SN.push({ch,t,gl:[...t],w:{}})});
    SN.sort((a,b)=>b.ch.length-a.ch.length)}
  // SNfit is the zoom that shows everyone; SNbase is the zoom the map settles at when it opens
  function fitS(){const k=W+'x'+H+'x'+nodes.length;if(k!==SNkey){SNkey=k;SNfit=fit().s||1;SNbase=Math.min(1,Math.max(SNfit*2.2,.62));WR=Math.min(W,H)/2/SNfit}return SNfit}
  function snDraw(){
    if(!SN)snBuild();const z=ZO;if(z<=1.6||!SN.length)return;
    const placed=LBOX.slice();let count=0;const LS=FPSK.runLS,OFF=6;
    cx.textAlign='left';cx.textBaseline='alphabetic';
    for(const r of SN){if(count>=40)break;const L=r.ch.length,thr=L>=5?1.6:L>=3?2.3:3.4;if(z<=thr)break;
      const al=Math.min(1,(z-thr)/(thr*.14)),S=[];let near=false;
      for(let i=0;i<L;i++){const n=r.ch[i],q=toScr(n.x,n.y,n._z);q[2]=q[0]>-160&&q[0]<W+160&&q[1]>-160&&q[1]<H+160;if(q[2])near=true;S.push(q)}
      if(!near)continue;
      // the line from the top ancestor down, sampled along the same curves the edges draw
      const px=[S[0][0]],py=[S[0][1]],cum=[0],nc=[0];
      const add=(x,y)=>{const j=px.length-1;cum.push(cum[j]+Math.hypot(x-px[j],y-py[j]));px.push(x);py.push(y)};
      for(let i=0;i<L-1;i++){if(S[i][2]||S[i+1][2]){const e=edgePath(r.ch[i+1],r.ch[i]);for(let t=7;t>=0;t--){const b=bez(e,t/8);add(b[0],b[1])}}else add(S[i+1][0],S[i+1][1]);nc.push(cum[cum.length-1])}
      // the stretch of it that is on screen
      let s0=-1,s1=-1;for(let j=0;j<px.length;j++)if(px[j]>=8&&px[j]<=W-8&&py[j]>=8&&py[j]<=H-8){if(s0<0)s0=cum[j];s1=cum[j]}
      if(s0<0)continue;
      const fs=L>=5?13:L>=3?12:11,font='500 '+fs+'px '+FPSK.run;cx.font=font;
      let g=r.w[fs];if(!g){const a=r.gl.map(c=>cx.measureText(c).width+LS);g={a,tw:a.reduce((x,y)=>x+y,0)-LS};let ok=true;try{ok=!document.fonts||document.fonts.check(font)}catch(e){}if(ok)r.w[fs]=g}
      if(s1-s0<g.tw+8)continue;
      // centred on the visible stretch; between two people when the name fits there, so it stays off the dots
      const mid=(s0+s1)/2,cands=[];let ei=0;while(ei<nc.length-2&&nc[ei+1]<mid)ei++;
      const seg=i=>{const lo=Math.max(s0,nc[i]+12),hi=Math.min(s1,nc[i+1]-12);if(hi-lo>=g.tw)cands.push((lo+hi)/2)};
      seg(ei);if(!cands.length)cands.push(mid);for(let i=0;i<nc.length-1&&cands.length<5;i++)if(i!==ei)seg(i);
      for(let q=s0+g.tw/2+4;q<=s1-g.tw/2-4&&cands.length<16;q+=Math.max(30,g.tw*.5))cands.push(q);
      let hint=0;const end=cum[cum.length-1],at=s=>{s=Math.max(0,Math.min(end,s));while(hint>0&&cum[hint]>s)hint--;while(hint<cum.length-2&&cum[hint+1]<s)hint++;const d=cum[hint+1]-cum[hint]||1,f=(s-cum[hint])/d;return[px[hint]+(px[hint+1]-px[hint])*f,py[hint]+(py[hint+1]-py[hint])*f]};
      // lay the letters out one by one; a place is taken when any letter would touch a label already there
      let G=null;const hf=fs*.62;
      for(const sc of cands){const A=at(sc-g.tw/2),B=at(sc+g.tw/2),rev=B[0]<A[0],T=[];let u=0,ok=true;
        for(let i=0;i<r.gl.length&&ok;i++){const w=g.a[i]-LS,a=at(rev?sc+g.tw/2-u:sc-g.tw/2+u),b=at(rev?sc+g.tw/2-u-w:sc-g.tw/2+u+w),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
          if(placed.some(o=>mx-hf<o[2]&&mx+hf>o[0]&&my-hf<o[3]&&my+hf>o[1]))ok=false;T.push([r.gl[i],mx,my,Math.atan2(b[1]-a[1],b[0]-a[0]),w]);u+=g.a[i]}
        if(ok){G=T;break}}
      if(!G)continue;G.forEach(q=>placed.push([q[1]-hf,q[2]-hf,q[1]+hf,q[2]+hf]));count++;
      cx.fillStyle=FPSK.line||nodeCol(r.ch[1].p);cx.globalAlpha=FPSK.runA*al;
      G.forEach(q=>{const c=Math.cos(q[3]),s=Math.sin(q[3]);cx.setTransform(dpr*c,dpr*s,-dpr*s,dpr*c,dpr*q[1],dpr*q[2]);cx.fillText(q[0],-q[4]/2,-OFF)});
      cx.setTransform(dpr,0,0,dpr,0,0)}
    cx.globalAlpha=1}
  // ---- relatives: every family makes room for its own ----
  // Before anyone is placed, each main-line person's brothers and sisters, and the lines descending from them, are gathered into a tree.
  // Brothers and sisters sit on their sibling's own generation ring, joined along it; their children and grandchildren fan out just beyond,
  // in the band before the next ring, which nothing else uses. So each wedge of the circle needs room for whichever is wider: the person's
  // ancestors further out, or the person with their relatives in that band. The relatives take the outer edge of the wedge (a father's
  // family on his outer side, a mother's on hers, so a couple sits together with their brothers and sisters either side), and the person's
  // lines up to their parents rise almost straight before they turn, clear of the band. No relative's line crosses another family's.
  const kinOk=k=>Array.isArray(k.pos)&&N.has(k.pos[0])&&k.pos[1]>=1;
  const kinSelf=()=>{try{return typeof POV!=='undefined'&&POV.self?POV.self():-1}catch(e){return -1}};
  const kinHomeA=()=>{try{const a=typeof POV!=='undefined'&&POV.home?POV.home():1;return N.has(a)?a:1}catch(e){return 1}};
  // KD is the least distance between any two stars, in map units: about eleven pixels when the map opens, twenty-five by the zoom
  // at which relatives are drawn full size. Relatives sit on a grid of rows KD apart, counted outward from their ancestor's ring.
  const KD=14,NSP=15;let KT=new Map(),NM=new Map(),SEAM=Math.PI/2,SC=1,RK=1;
  function kinTrees(){KT=new Map();NM=new Map();const SEP='\u0001',get=c=>{let t=KT.get(c);if(!t)KT.set(c,t={items:[],ex:[],roots:[],tot:0,need:0,step:26,deep:1,J:0});return t};
    D.kin.forEach(k=>{if(Array.isArray(k.pos)&&P.has(k.pos[0])&&k.pos[1]>=1)get(k.pos[0]).items.push({k,g:k.pos[1],ln:Array.isArray(k.ln)?k.ln:[],ch:[],w:1});
      else if(k.near>1&&P.has(k.near))get(k.near).ex.push({k,ch:[],w:1,ex:1})});  // known only by their link to this person (a wife, a son-in-law): beside them, on their ring
    const yr=a=>a.k.b||9999,wt=it=>{it.ch.sort((a,b)=>yr(a)-yr(b));let s=0;it.ch.forEach(q=>{s+=wt(q)});return it.w=Math.max(1,s)};
    KT.forEach((t,c)=>{const idx=new Map();
      t.items.forEach(it=>{const q=it.ln.length===it.g?it.ln.join(SEP):it.g===1?it.k.name:null;if(q!==null&&!idx.has(q))idx.set(q,it)});
      t.items.forEach(it=>{let par=null;if(it.g>1&&it.ln.length===it.g)for(let j=it.g-1;j>=1&&!par;j--){const q=idx.get(it.ln.slice(0,j).join(SEP));if(q&&q!==it&&q.g<it.g)par=q}
        if(par)par.ch.push(it);else t.roots.push(it)});
      t.roots.sort((a,b)=>(a.g-b.g)||(yr(a)-yr(b)));t.tot=t.ex.length;t.roots.forEach(q=>{t.tot+=wt(q)});
      // how many steps out the family runs: a child is always at least one row beyond its parent
      const dp=(it,L)=>{if(L>t.deep)t.deep=L;it.ch.forEach(q=>dp(q,L+1))};t.roots.forEach(q=>dp(q,1))});
    ringPlan();
    KT.forEach((t,c)=>{if(c===1){const gap=RAD(1);t.step=Math.max(26,gap*.42);t.need=0;return}
      const r=RAD(gen(c)),gap=RAD(gen(c)+1)-r;t.step=KD;t.J=Math.max(t.deep-1,Math.floor((gap-KD)/KD+1e-6));
      // the narrowest slice in which the whole family keeps every star KD from the next with only a little staggering:
      // one row more than its generations, up to three more for the largest families
      const jn=Math.min(t.J,t.deep+kinXtra(t));let hi=t.tot*KD/r,lo=0;for(let i=0;i<11;i++){const m=(lo+hi)/2;if(kinLay(t,r,m,KD)<=jn)hi=m;else lo=m}
      t.need=hi+KD/r})}
  // the rings: each generation's band is as deep as its deepest family of relatives needs (a row for every generation of them, and one clear
  // row before the next ring), never less than the page's own spacing; RK widens every ring alike when the circle is still too full
  let RT=null;const kinXtra=t=>Math.min(2,Math.floor(t.tot/20));
  function ringPlan(){const dm=[];KT.forEach((t,c)=>{if(c<2)return;const g=gen(c);dm[g]=Math.max(dm[g]||0,t.deep+kinXtra(t))});
    RT=[0,RAD0(1)*RK];for(let g=1;g<40;g++)RT.push(RT[g]+Math.max((RAD0(g+1)-RAD0(g))*RK,dm[g]?(dm[g]+.25)*KD:0))}
  // one family laid out in a slice A wide at radius r0: each person in the middle of the share of the slice their descendants need, on the
  // first row beyond their parent's where no star already placed is nearer than KD. Crowded brothers and sisters so fall into staggered rows.
  // Sets _u (angle from the start of the slice) and _j (row) on everyone, and returns the furthest row used.
  function kinLay(t,r0,A,rp,obs){const done=obs?obs.slice():[],sp=A/(t.tot||1),D2=KD*KD*.98;let mx=0,lev=[],B=0;
    t.roots.forEach(q=>{const d=sp*q.w;lev.push([q,B,B+d,-1]);B+=d});t.ex.forEach(q=>{lev.push([q,B,B+sp,-1]);B+=sp});
    while(lev.length){const nx=[];for(const e of lev){const it=e[0],a=(e[1]+e[2])/2;let j=e[3]+1,r=0;
        for(;j<400;j++){r=r0+j*rp;let ok=true;for(let i=done.length-1;i>=0;i--){const q=done[i],dr=r-q[1],da=(a-q[0])*(r+q[1])/2;if(dr*dr+da*da<D2){ok=false;break}}if(ok)break}
        it._u=a;it._j=j;done.push([a,r]);if(j>mx)mx=j;let C=e[1];it.ch.forEach(q=>{const d=(e[2]-e[1])*q.w/it.w;nx.push([q,C,C+d,j]);C+=d})}lev=nx}
    return mx}
  // the share of the circle each ancestor's wedge needs: the wider of their parents' wedges and themselves with their relatives
  function NEED(a){if(NM.has(a))return NM.get(a);const r=RAD(gen(a))||1,t=KT.get(a);let par=0;if(P.has(a*2))par+=NEED(a*2);if(P.has(a*2+1))par+=NEED(a*2+1);
    const v=Math.max(NSP/r+(t?t.need:0),par);NM.set(a,v);return v}
  // each grandparent's family keeps a clear sector of its own, however few of its people are known yet
  function needFloor(){const q=[4,5,6,7].filter(a=>P.has(a));let s=0;q.forEach(a=>{s+=NEED(a)});q.forEach(a=>{NM.set(a,Math.max(NM.get(a),.12*s))});NM.delete(2);NM.delete(3)}
  // where in its wedge a person sits (the middle, unless their relatives need more than half) and the relatives' slice at its outer edge
  function wedge(a,A0,A1){const t=KT.get(a),k=t&&a>1?t.need:0,mid=(A0+A1)/2;if(!(k>0))return[mid,0,0];
    const ks=(A1-A0)*k/NEED(a),own=NSP/(RAD(gen(a))||1)*(A1-A0)/NEED(a);
    return a%2===0?[Math.min(A1,Math.max(mid,A0+ks+own*.5)),A0,A0+ks]:[Math.max(A0,Math.min(mid,A1-ks-own*.5)),A1-ks,A1]}
  // the range each parent's star may take: above the person's own part of the wedge (all of it when they have no relatives' slice)
  function parentRoom(a,n,a0,a1,mid){if(!(n.k1>n.k0))return[undefined,undefined,undefined,undefined];const gap=NSP*SC/(RAD(n.g+1)||1),lo=a%2===0?n.k1:a0+gap/2,hi=a%2===0?a1-gap/2:n.k0;
    if(mid===null)return[lo,0,0,Math.max(lo,hi)];const m=Math.min(hi,Math.max(lo,mid));
    if(hi-lo<2*gap){const c=(lo+hi)/2;return[c-gap,c-gap,c+gap,c+gap]}return[lo,Math.max(lo,m-gap/2),Math.min(hi,m+gap/2),hi]}
  // within that range, never so near the edge of their own wedge that they touch the neighbour on the far side of it
  function clampIn(w,lo,hi,a0,a1,r){const e=Math.min((a1-a0)/2,NSP*SC/(r||1)/2);lo=Math.max(lo,a0+e);hi=Math.min(hi,a1-e);return lo>hi?(lo+hi)/2:Math.min(hi,Math.max(lo,w))}
  function ringSpread(){const by=[];nodes.forEach(n=>{if(n.g>1)(by[n.g]=by[n.g]||[]).push(n)});
    by.forEach(L=>{if(!L||L.length<2)return;L.sort((a,b)=>a.ang-b.ang);const m=(KD+1.5)/L[0].r,c=L.length;if(c*m>6.2)return;
      for(let it=0;it<60;it++){let mv=false;for(let i=0;i<c;i++){const a=L[i],b=L[(i+1)%c],d=b.ang-a.ang+(i===c-1?6.2832:0);if(d<m){const h=(m-d)/2+1e-5;a.ang-=h;b.ang+=h;mv=true}}if(!mv)break}
      L.forEach(n=>{n.x=n.r*Math.cos(n.ang);n.y=n.r*Math.sin(n.ang)})})}
  function kinPlace(){ST=null;ringSpread();const exS=new Map();sats.forEach(s=>{if(!s.pl)exS.set(s.k,s)});
    KT.forEach((t,c)=>{const n=N.get(c);if(!n||!t.tot)return;const r0=c===1?64:n.r;let k0,k1;
      if(c===1){const span=Math.min(t.tot*17/r0,2.2);k0=SEAM-span/2;k1=SEAM+span/2}else{k0=n.k0;k1=n.k1}
      if(!(k1>k0))return;
      // half of KD is kept clear at each end of the slice, so the next family's stars are a full KD away
      // the chain starts at the end that touches the person and runs outward
      const ins=c>1?Math.min((k1-k0)*.2,KD/2/r0):0,A=k1-k0-2*ins,fromHi=c>1&&Math.abs(n.ang-k1)<Math.abs(n.ang-k0),pn=N.get(c*2)||N.get(c*2+1)||n,at=it=>fromHi?k1-ins-it._u:k0+ins+it._u;let prev=n;
      // the ancestors already standing on this ring and the next are kept clear of, whichever family they belong to
      const obs=[];nodes.forEach(m=>{if(m.a<2||(m.g!==n.g&&m.g!==n.g+1))return;let u=fromHi?k1-ins-m.ang:m.ang-k0-ins;u-=Math.round(u/6.2832)*6.2832;if(u>-.6&&u<A+.6)obs.push([u,m.r])});
      const mj=kinLay(t,r0,A,t.step,obs),room=c>1?RAD(n.g+1)-r0-KD:1e9,rp=mj*t.step>room?room/mj:t.step;
      const put=(it,par)=>{const a=at(it),rr=r0+it._j*rp,x=rr*Math.cos(a),y=rr*Math.sin(a);
        const ring=!par&&it.g===1,s={k:it.k,n:N.get(it.k.near)||n,x,y,ang:a,r:rr,pl:1,c:n,par,pn:par?null:pn,G:n.g-(it.g-1),ch:[],c0:n,lk:par||(ring&&c>1?prev:n),lt:ring&&c>1?1:0};
        if(ring)prev=s;if(par)par.ch.push(s);sats.push(s);it.ch.forEach(q=>put(q,s))};
      t.roots.forEach(q=>put(q,null));
      t.ex.forEach(it=>{const s=exS.get(it.k);if(!s)return;const a=at(it),rr=r0+it._j*rp;Object.assign(s,{x:rr*Math.cos(a),y:rr*Math.sin(a),ang:a,r:rr,c0:n,lk:prev,lt:1});prev=s})})}
  // ---- depth: generations are distance. ONE projection serves drawing, labels, surname runs, beads, hover, clicks and flights ----
  // z runs from 0 (the viewer's own generation) to 1 (the furthest); far stars sit a little nearer the centre of view, move less when
  // you pan, and shift with the tilt. toScr() calls this, and everything on the map calls toScr().
  let AGE=9e9,A0=0,PK=.14,TX=0,TY=0,TXT=0,TYT=0,RO=0,RC=1,RS=0,RCX=0,RCY=0,DA=0,SEPI=0,INPT=0,TOUCHT=0,HZ=null;
  const SPR=new Map();
  function prj(x,y,z){if(RO){const dx=x-RCX,dy=y-RCY;x=RCX+dx*RC-dy*RS;y=RCY+dx*RS+dy*RC}const k=cam.s*(1-PK*z*DZ);return[W/2+(x-cam.x)*k+TX*z,H/2+(y-cam.y)*k+TY*z]}
  const GZ=g=>ST?Math.min(1,Math.abs(g-ST.gv)/ST.zm):0;
  // each frame: the tilt eases toward the pointer, the idle sky drifts and breathes, a wheel step parts the layers for a moment
  function depthStep(){const quiet=still||LOWQ,k=1-Math.exp(-DT/500);if(TOUCHT&&NOW-TOUCHT>700)TXT=TYT=0;
    TX=quiet?0:TX+(TXT-TX)*k;TY=quiet?0:TY+(TYT-TY)*k;
    const idle=!quiet&&NOW-INPT>3000&&NOW-FT>6000&&!FLY&&!ZT&&!drag;DA=quiet?0:idle?Math.min(1,DA+DT/2500):Math.max(0,DA-DT/180);
    RO=DA>0?.01047*Math.sin(NOW/50000*6.2832)*DA:0;if(RO){RC=Math.cos(RO);RS=Math.sin(RO);RCX=ST.me.x;RCY=ST.me.y}
    SEPI*=Math.exp(-DT/350);if(Math.abs(SEPI)<1e-4)SEPI=0;PK=.14+(quiet?0:.01*Math.sin(NOW/23000*6.2832)*DA+SEPI)}
  // far stars are drawn softer (night): a few sprites per colour, a crisp core with a wider, fainter falloff for deeper stars
  function spr(col,v,x,y,r){if(!FPSK.glow)return false;const lv=LOWQ||v._df<=1||v._z<.06?0:Math.min(3,1+Math.floor(v._z*3)),key=col+lv;let c=SPR.get(key);
    if(c===undefined){c=null;try{c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),core=10-lv*1.2,halo=19+lv*4.3;g.fillStyle=col;
        for(let i=14;i>=1;i--){g.globalAlpha=.045;g.beginPath();g.arc(32,32,core+(halo-core)*i/14,0,7);g.fill()}
        g.globalAlpha=lv?.8-.1*lv:1;g.beginPath();g.arc(32,32,core,0,7);g.fill();if(lv){g.globalAlpha=.5;g.beginPath();g.arc(32,32,core*.6,0,7);g.fill()}}catch(e){c=null}SPR.set(key,c)}
    if(!c)return false;const R=r*3.2;cx.drawImage(c,x-R,y-R,2*R,2*R);return true}
  // the near half of a link, then the far half: lines thin and fade as they recede
  function edgeHalf(e,far){const ax=(e[0]+e[2])/2,ay=(e[1]+e[3])/2,bx=(e[2]+e[4])/2,by=(e[3]+e[5])/2,dx=(e[4]+e[6])/2,dy=(e[5]+e[7])/2,abx=(ax+bx)/2,aby=(ay+by)/2,bdx=(bx+dx)/2,bdy=(by+dy)/2,mx=(abx+bdx)/2,my=(aby+bdy)/2;
    cx.beginPath();if(far){cx.moveTo(mx,my);cx.bezierCurveTo(bdx,bdy,dx,dy,e[6],e[7])}else{cx.moveTo(e[0],e[1]);cx.bezierCurveTo(ax,ay,abx,aby,mx,my)}}
  // night only: a faint haze toward the edges, deeper when you stand back, lifting as you come close
  function haze(){if(!FPSK.haze)return;if(HZ===null){HZ=0;try{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,24,64,64,90);
        gr.addColorStop(0,'rgba('+FPSK.haze+',0)');gr.addColorStop(1,'rgba('+FPSK.haze+',1)');g.fillStyle=gr;g.fillRect(0,0,128,128);HZ=c}catch(e){}}
    if(!HZ)return;cx.globalAlpha=Math.max(.05,Math.min(.3,.36-.12*ZO));cx.drawImage(HZ,0,0,W,H);cx.globalAlpha=1}
  // ---- one system for every star: what each means to the viewer, and how far it is from where you are looking ----
  const sB=v=>v._b1===undefined?1:v._b0+(v._b1-v._b0)*LK;
  const farA=v=>v._dv>6&&v._dv<99?.55+.45*FARK:1;
  function starBfs(all,from,f){all.forEach(v=>{v[f]=99});from[f]=0;let q=[from];while(q.length){const nx=[];q.forEach(v=>v._nb.forEach(u=>{if(u[f]===99){u[f]=v[f]+1;nx.push(u)}}));q=nx}}
  // built once per viewer: links between stars, the viewer's own line, close family, notable people, everyone else
  function starsBuild(){const i=kinSelf(),h=kinHomeA(),key=i+':'+h+':'+nodes.length+':'+sats.length;if(ST&&ST.key===key)return ST;
    const all=nodes.concat(sats),mk=i>=0?D.kin[i]:null,me=(mk&&sats.find(s=>s.k===mk))||N.get(h)||N.get(1);
    const par=a=>[N.get(a*2),N.get(a*2+1)].filter(Boolean),up=v=>v.k?(v.pl?(v.par?[v.par]:par(v.c.a)):[]):par(v.a);
    let rs=11;const rnd=()=>(rs=rs*16807%2147483647)/2147483647;
    all.forEach(v=>{v._nb=[];v._dn=[];v._sc=-1;v._t=3;v._g=99;v._b0=v._b1=1;v._fk='';v._yk=0;v._dw=null;v._hv=0;v._ph=rnd()*6.2832;v._tws=6.2832/(3000+rnd()*4000);v._up=up(v)});
    all.forEach(v=>{if(v.k&&!v.pl){v._nb.push(v.n);v.n._nb.push(v);return}
      const u=v._up;u.forEach(w=>{v._nb.push(w);w._nb.push(v);w._dn.push(v)});if(v.k&&!u.length){v._nb.push(v.c);v.c._nb.push(v)}});
    // your line: 500, less 25 for each generation above you
    const dir=new Set([me]);me._sc=1000;me._t=0;me._g=0;let q=[me],g=0;
    while(q.length){g++;const nx=[];q.forEach(v=>v._up.forEach(u=>{if(!dir.has(u)){dir.add(u);u._sc=500-25*g;u._t=0;u._g=g;u._dw=v;nx.push(u)}}));q=nx}
    // close family: brothers, sisters and children just after the grandparents; uncles, aunts and first cousins at 300
    const U1=up(me),close=(v,sc)=>{if(!dir.has(v)&&v._sc<sc){v._sc=sc;v._t=1}};
    U1.forEach(u=>u._dn.forEach(v=>close(v,448)));me._dn.forEach(v=>close(v,448));
    U1.forEach(u=>up(u).forEach(w=>w._dn.forEach(v=>{if(!dir.has(v)){close(v,300);v._dn.forEach(c=>close(c,300))}})));
    // notable: a profile, a story, a place among the figures, or a good deal written about them
    const pa=new Set(),pk=new Set(),st=new Set(),fa=new Set(),fn=new Set();
    (D.profiles||[]).forEach(o=>{if(o.ahn)pa.add(o.ahn);else pk.add((o.near||0)+'|'+o.name)});
    (D.stories||[]).forEach(o=>(o.ahn||[]).forEach(a=>st.add(a)));(D.figures||[]).forEach(o=>{if(o.ahn)fa.add(o.ahn);if(o.name)fn.add(o.name)});
    all.forEach(v=>{const p=v.k||v.p;if(!p||p.ph)return;let b=0;
      if(v.k){if(pk.has((p.near||0)+'|'+p.name))b+=30;if(fn.has(p.name))b+=20;if((p.note||'').length>60)b+=10}
      else{if(pa.has(v.a))b+=30;if(st.has(v.a))b+=20;if(fa.has(v.a)||fn.has(p.name))b+=20;if((p.note||'').length>80||(p.occ||'').length>80)b+=10}
      if(!b)return;if(dir.has(v))v._sc+=Math.min(20,b/2);else if(v._sc<200+b){v._sc=200+b;if(v._t>2)v._t=2}});
    starBfs(all,me,'_dv');all.forEach(v=>{if(v._sc<0)v._sc=50-Math.min(30,2*Math.min(15,v._dv))});
    const gof=v=>v.k?(v.pl?v.G:v.n.g):v.g,gv=gof(me);let zm=8;all.forEach(v=>{v._z=Math.abs(gof(v)-gv);if(v._z>zm)zm=v._z});all.forEach(v=>{v._z/=zm});
    FOC=null;LIVE.clear();BEADS=null;PATH=null;HS=null;HOVO=null;return ST={key,me,all,gv,zm}}
  // the focus is the person selected, or the viewer until someone is
  function focusStar(){return(selKin&&sats.find(q=>q.k===selKin))||(selN>1&&N.get(sel))||ST.me}
  const lightK=()=>{if(still)return 1;const t=Math.min(1,(NOW-FT)/400);return t*t*(3-2*t)};
  // light falls off with distance from the focus: full within two steps, about 45 percent by seven; it glides when the focus moves
  function starLight(){const f=focusStar();if(f!==FOC){const k=FOC?lightK():1,all=ST.all;all.forEach(v=>{v._b0+=(v._b1-v._b0)*k});starBfs(all,f,'_df');
      all.forEach(v=>{const d=v._df;v._b1=d<=2?1:d>=7?.58:1-.084*(d-2);if(!FOC)v._b0=v._b1});FOC=f;FT=NOW;
      PATH=null;if(f!==ST.me&&f._dv<90){PATH=[f];let c=f;while(c!==ST.me){let nx=null;for(const u of c._nb)if(u._dv===c._dv-1){nx=u;break}if(!nx)break;PATH.push(nx);c=nx}PATH.reverse();PT0=NOW}}
    return lightK()}
  // behind the stars. Night: three still layers of specks at different depths, and a faint field of colour behind each grandparent's family.
  // Old chart: fine tick marks every 15 degrees on the generation rings. Daylight: nothing.
  function backdrop(){
    if(FPSK.speck){
      if(!FLD){FLD=[];try{[4,5,6,7].forEach(qa=>{let sx=0,sy=0,c=0;nodes.forEach(m=>{if(quarter(m.a)===qa){sx+=m.x;sy+=m.y;c++}});if(c<2)return;sx/=c;sy/=c;let R=0;nodes.forEach(m=>{if(quarter(m.a)===qa)R=Math.max(R,Math.hypot(m.x-sx,m.y-sy))});
          const h=/^#([0-9a-f]{6})$/i.exec(FPSK.col[QUART[qa][2].slice(2)]||'');if(!h)return;const n=parseInt(h[1],16),rgb=(n>>16)+','+(n>>8&255)+','+(n&255),sp=document.createElement('canvas');sp.width=sp.height=128;
          const g=sp.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba('+rgb+',1)');gr.addColorStop(.5,'rgba('+rgb+',.42)');gr.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=gr;g.fillRect(0,0,128,128);FLD.push([sx,sy,R+60,sp])})}catch(e){FLD=[]}}
      cx.globalAlpha=.06;for(const f of FLD){const q=toScr(f[0],f[1],.5),R=f[2]*cam.s*(1-PK*.5);if(q[0]+R<0||q[0]-R>W||q[1]+R<0||q[1]-R>H)continue;cx.drawImage(f[3],q[0]-R,q[1]-R,2*R,2*R)}
      if(!SPK){SPK=[];let sd=7;const r=()=>(sd=sd*16807%2147483647)/2147483647,mk=(n,par,r0,r1,a0,a1)=>{const p=new Float32Array(n*4);for(let i=0;i<n;i++){p[i*4]=r()*2400-1200;p[i*4+1]=r()*1600-800;p[i*4+2]=r0+r()*(r1-r0);p[i*4+3]=a0+r()*(a1-a0)}SPK.push([p,par])};
        mk(160,.15,.4,.8,.15,.35);mk(70,.3,.5,1,.15,.35);mk(25,.55,1.2,2.2,.07,.2)}
      cx.fillStyle=FPSK.speck;for(let l=0;l<3;l++){if(LOWQ&&l!==1)continue;const p=SPK[l][0],par=SPK[l][1],zl=2.2-l*.45,ss=(1+(cam.s-1)*par)*(1-(PK-.14)*zl),ox=W/2-cam.x*par*ss+TX*zl,oy=H/2-cam.y*par*ss+TY*zl;
        for(let i=0;i<p.length;i+=4){const x=((ox+p[i]*ss)%W+W)%W,y=((oy+p[i+1]*ss)%H+H)%H,r=p[i+2];cx.globalAlpha=p[i+3];if(l<2)cx.fillRect(x-r,y-r,2*r,2*r);else{cx.beginPath();cx.arc(x,y,r,0,7);cx.fill()}}}
      cx.globalAlpha=1}
    else if(FPSK.grat){const o=toScr(0,0),far=Math.hypot(o[0]-W/2,o[1]-H/2)+Math.hypot(W,H)/2+40;cx.beginPath();
      for(let g=1;g<=17;g++){const gz=GZ(g),pz=1-PK*gz*DZ,rr=RAD(g)*cam.s*pz,ox=W/2+(o[0]-W/2)*pz+TX*gz,oy=H/2+(o[1]-H/2)*pz+TY*gz;if(rr<40)continue;if(rr>far)break;for(let i=0;i<24;i++){const a=i*.261799,c=Math.cos(a),sn=Math.sin(a),l=i%6===0?5:3;cx.moveTo(ox+c*(rr-l),oy+sn*(rr-l));cx.lineTo(ox+c*(rr+l),oy+sn*(rr+l))}}
      cx.strokeStyle=FPSK.grat;cx.lineWidth=.5;cx.stroke()}}
  // the ring captions sit on one line out from the centre: straight down, or the nearest angle to it where the rings are empty
  let CAPC=0,CAPS=1,CAPK='';
  function capAngle(){const k=nodes.length+':'+sats.length;if(k===CAPK)return;CAPK=k;let best=1e9;
    for(let i=0;i<48;i++){const a=i*.1309,c=Math.cos(a),s=Math.sin(a);let sc=4*Math.abs(Math.atan2(Math.sin(a-1.5708),Math.cos(a-1.5708)));
      for(let g=1;g<=17;g++){const R=RAD(g),x=R*c,y=R*s;for(const m of nodes)if(m.g===g||m.g===g+1){const d=(m.x-x)**2+(m.y-y)**2;if(d<1600)sc+=1600/(d+100)}
        for(const m of sats)if(m.pl){const d=(m.x-x)**2+(m.y-y)**2;if(d<1600)sc+=1600/(d+100)}}
      if(sc<best){best=sc;CAPC=c;CAPS=s}}}
  // start of every frame: zoom relative to the opening view, scores, light, and the quiet legend
  function frame0(){fitS();capAngle();NOW=performance.now();DT=Math.min(2000,NOW-(PREVT||NOW));PREVT=NOW;if(!A0)A0=NOW;AGE=still?9e9:NOW-A0;ZO=cam.s/SNbase;FARK=Math.max(0,Math.min(1,(ZO-1)/1.2));DZ=1-.65*FARK;starsBuild();
    // if frames stay slow, the outer speck layers and the scintillation are let go
    if(DT>24&&DT<100){if(++SLOW>=30)LOWQ=true}else SLOW=0;
    // hover: the star under the pointer and its immediate family
    if(hover!==HOVO){HOVO=hover;const h=hover?(hover.k?sats.find(q=>q.k===hover.k):hover.n):null;if(h!==HS){HS=h||null;if(h){HID++;h._hv=HID;h._nb.forEach(v=>{v._hv=HID});h._up.forEach(u=>u._dn.forEach(v=>{v._hv=HID}))}}}
    HA=still?(HS?1:0):HS?Math.min(1,HA+DT/150):Math.max(0,HA-DT/250);
    LK=starLight();PGROW=!PATH||still?1:Math.min(1,(NOW-PT0)/600);depthStep();
    if(cam.x!==PCX||cam.y!==PCY||cam.s!==PCS){if(PCS){MOVT=NOW;if(cam.s!==PCS)ZMT=NOW}PCX=cam.x;PCY=cam.y;PCS=cam.s}
    LB=[];FR++;backdrop();
    const q=ZO>1.5;if(q!==LEGQ){LEGQ=q;const l=$('netleg');if(l)l.classList.toggle('fp-quiet',q)}}
  // the drawn link from q to a relative s: along their generation ring (brothers, sisters and those known by their link to someone),
  // otherwise a curve that leaves each end straight out from the centre, like the ancestors' lines; a straight line to the centre star
  function kinE(s,q){const zs=s._z||0,zq=q._z||0,zm=(zs+zq)/2,mr=(s.r+q.r)/2,a=toScr(q.x,q.y,zq),b=toScr(mr*Math.cos(q.ang),mr*Math.sin(q.ang),zm),c=toScr(mr*Math.cos(s.ang),mr*Math.sin(s.ang),zm),d=toScr(s.x,s.y,zs);
    return[a[0],a[1],b[0],b[1],c[0],c[1],d[0],d[1]]}
  function kinLine(s,q,x,y,px,py){cx.moveTo(px,py);if(!(q.r>1)){cx.lineTo(x,y);return}
    if(s.lt===1){const R=s.c0?s.c0.r:q.r,z=s._z||0;let d=s.ang-q.ang;d-=Math.round(d/6.2832)*6.2832;const m=Math.max(1,Math.min(16,Math.ceil(Math.abs(d)*R*cam.s/14)));
      for(let i=0;i<=m;i++){const a=q.ang+d*i/m,p=toScr(R*Math.cos(a),R*Math.sin(a),z);if(i)cx.lineTo(p[0],p[1]);else cx.moveTo(p[0],p[1])}cx.lineTo(x,y);return}
    const e=kinE(s,q);cx.bezierCurveTo(e[2],e[3],e[4],e[5],x,y)}
  // a point on that link, u from q (0) to s (1)
  function kinAt(s,q,u){if(!(q.r>1))return toScr(q.x+(s.x-q.x)*u,q.y+(s.y-q.y)*u,(q._z||0)+((s._z||0)-(q._z||0))*u);
    if(s.lt===1){const R=s.c0?s.c0.r:q.r;let d=s.ang-q.ang;d-=Math.round(d/6.2832)*6.2832;const l1=Math.abs(q.r-R),l2=R*Math.abs(d),l3=Math.abs(s.r-R),t=u*(l1+l2+l3);let a=s.ang,r=s.r;
      if(t<l1){a=q.ang;r=q.r+(R-q.r)*t/l1}else if(t<l1+l2){a=q.ang+d*(t-l1)/l2;r=R}else if(l3)r=R+(s.r-R)*(t-l1-l2)/l3;
      return toScr(r*Math.cos(a),r*Math.sin(a),s._z||0)}
    return bez(kinE(s,q),u)}
  // relatives' stars carry their family's colour, softened toward the plain relative colour
  const KC={},rgbOf=c=>{let m=/^#([0-9a-f]{6})$/i.exec(c||'');if(m){const n=parseInt(m[1],16);return[n>>16,n>>8&255,n&255,1]}m=String(c||'').match(/[\d.]+/g);return m&&m.length>=3?[+m[0],+m[1],+m[2],m.length>3?+m[3]:1]:null};
  function kinCol(s){const a=s.c?s.c.a:1,f=a>3?FAMK(a):a===2?FAMK(4):a===3?FAMK(6):'';if(!f)return FPSK.kinDot;let v=KC[f];
    if(!v){v=FPSK.kinDot;const b=rgbOf(FPSK.kinDot),c=rgbOf(FPSK.col[f]),t=FPSK.glow?.42:.5;if(b&&c)v='rgba('+[0,1,2].map(i=>Math.round(b[i]+(c[i]-b[i])*t)).join(',')+','+b[3]+')';KC[f]=v}return v}
  // relatives: close family in full; the rest are faint points at the opening zoom and grow, with their lines, between 1.4x and 2.2x
  function kinDraw(age0){if(!sats.length)return;const cl=Math.max(.55,Math.min(cam.s,1.5)),me=ST.me,grow=Math.max(0,Math.min(1,(ZO-1.4)/.8));
    sats.forEach(s=>{const ra=rev(s,100);if(ra<=0)return;
      const k=s.k,self=s===me,hv=hover&&hover.k===k,t=self||hv||s._sc>=300||k===selKin?1:grow;if(!s.pl&&t<1&&cam.s<=.55)return;
      const [x,y]=toScr(s.x,s.y,s._z),off=x<-10||x>W+10||y<-10||y>H+10,B=hvK(s,sB(s)*twK(s))*ra*(1-.22*s._z*DZ);
      if(t>0){const q=s.lk||(s.pl?(s.par||s.pn):s.n),[px,py]=toScr(q.x,q.y,q._z);if(off&&(px<0||px>W||py<0||py>H))return;
        // a thin line along the ring to the brother or sister beside them, or out from their parent: fainter than the ancestors' lines, in the family colour
        cx.beginPath();kinLine(s,q,x,y,px,py);
        if(s.pl){cx.strokeStyle=FPSK.line||nodeCol(s.c.p);cx.globalAlpha=FPSK.kinLineA*1.2*t*B;cx.lineWidth=.5+.5*B}else{cx.strokeStyle=FPSK.kinLine0;cx.globalAlpha=t*B;cx.lineWidth=.6}
        cx.stroke();cx.globalAlpha=1}
      if(off)return;
      const lv=@LIVK@,full=self?13*cl:s.pl?Math.max(2.4,.56*Math.max(3.2,8.5*(1-.5*s._z*DZ))*cl):Math.max(1.6,2.2*Math.min(cam.s,1.6)),sr=1.2+(full-1.2)*t;
      const br=lv&&!still&&t>.5?Math.sin(NOW/637+s.x):0;cx.beginPath();cx.arc(x,y,sr*(FPSK.livRing?1:1+.08*br),0,7);
      cx.fillStyle=hv?FPSK.hi:self?nodeCol(s.c.p):s.pl?kinCol(s):FPSK.kinDot0;cx.globalAlpha=self||hv?ra:(.35+.65*t)*B;
      if((s.pl||self)&&t>.5){if(hv||self||!spr(cx.fillStyle,s,x,y,sr)){cx.shadowColor=cx.fillStyle;cx.shadowBlur=(self?14:5)*FPSK.glow;cx.fill();cx.shadowBlur=0}}else cx.fill();
      if(FPSK.dotLine&&(s.pl||self)&&t>.5){cx.strokeStyle=FPSK.dotLine;cx.lineWidth=.7;cx.stroke()}
      if(lv&&t>.5){if(still){cx.beginPath();cx.arc(x,y,sr+2,0,7);cx.strokeStyle=FPSK.kinRing;cx.lineWidth=.7;cx.stroke()}
        else if(FPSK.livRing){cx.beginPath();cx.arc(x,y,sr+2+.6*br,0,7);cx.globalAlpha=(.6+.25*br)*B;cx.strokeStyle=FPSK.livRing;cx.lineWidth=.8;cx.stroke()}}
      cx.globalAlpha=1;
      if(self||k===selKin){cx.beginPath();if(k===selKin&&!still){const a=NOW/40000*6.2832;cx.arc(x,y,sr+4,a+.45,a+6.2832)}else cx.arc(x,y,sr+4,0,7);cx.strokeStyle=FPSK.hi;cx.lineWidth=k===selKin?1.4:2.2;cx.stroke()}
      LB.push([s,x,y,sr])})}
  // names and family names keep clear of the map's own buttons, hint and legend (measured every twenty frames)
  let CTLB=[],CTLF=-99;
  function ctlBoxes(){if(FR-CTLF>=20){CTLF=FR;CTLB=[];try{const cb=cv.getBoundingClientRect();$('v-net').querySelectorAll('.ctl,#nethint:not(.fp-gone),#netleg:not(.fp-quiet)').forEach(e=>{const r=e.getBoundingClientRect();
        if(r.width&&r.height)CTLB.push([r.left-cb.left-4,r.top-cb.top-4,r.right-cb.left+4,r.bottom-cb.top+4])})}catch(e){}}return CTLB.slice()}
  // how a star's name is set: your line strongest, close family, notable people, then the rest a size smaller
  function labStyle(v){const p=v.k||v.p,t=v._t,fs=v===ST.me?14:t===0?(v._g<=2?13:12):t===1?12:t===2?11.5:10.5,key=(t===0?600:500)+' '+fs+'px '+FPSK.lab;
    if(v._fk!==key){cx.font=key;v._tx=short(p.name,t<=1?40:24);v._tw=cx.measureText(v._tx).width;v._fs=fs;let ok=true;try{ok=!document.fonts||document.fonts.check(key)}catch(e){}v._fk=ok?key:''}
    return key}
  // names: the stars in view, best first, each taking a free place until the budget for this zoom is spent
  function labDraw(){haze();const z=ZO,dt=LT?NOW-LT:16;LT=NOW;LBOX=ctlBoxes();
    const bud=z<=1?9*Math.max(.5,z):z<=1.5?9+14*(z-1):z<=2.5?16+12*(z-1.5):z<=4?28+(z-2.5)*34/3:z<=6?45+12.5*(z-4):70;
    const need=q=>q<1.6?300:q<2.6?200:0,hs=hover?(hover.k?sats.find(q=>q.k===hover.k):hover.n):null,ss=(selKin&&sats.find(q=>q.k===selKin))||N.get(sel),me=ST.me,cand=[];
    LB.forEach(c=>{const v=c[0],p=v.k||v.p;if(!p||p.ph||!p.name)return;const f=v===me||v===ss||v===hs;
      // a name already showing holds on a little longer than a new one would be let in, so the edge does not flicker
      if(!f&&v._sc<need(v._on?z+.12:z))return;c[4]=f?1e6+v._sc:v._sc+(v._on?12:0);c[5]=f;cand.push(c)});
    cand.sort((a,b)=>b[4]-a[4]);
    const yz=z>2.4,ya=Math.min(1,(z-2.4)/.4);
    if(yz)cand.forEach(c=>{const v=c[0];if(v._yt===undefined){const p=v.k||v.p;v._yt=!p.d&&(p.liv||(p.b&&p.b>1935))?(p.b?'Born '+p.b:''):p.b||p.d?(p.b||'?')+' to '+(p.d||'?'):''}});
    const PD=[];cand.forEach(c=>{const v=c[0];if(v._t===0&&v._g>=1&&v._g<=2)PD.push([c[1]-c[3]-2,c[2]-c[3]-2,c[1]+c[3]+2,c[2]+c[3]+2,v])});
    const R=LBOX,hit=b=>{for(let i=0;i<R.length;i++){const o=R[i];if(b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1])return true}return false};let n=0;
    for(const c of cand){const v=c[0],x=c[1],y=c[2],r=c[3],f=c[5];if(!f&&n>=bud+(v._on?2:0))continue;
      labStyle(v);const w=v._tw,fs=v._fs,d=[x-r-1,y-r-1,x+r+1,y+r+1];if(!f&&hit(d))continue;
      let b=null,sd=0;const yh=yz&&v._yt?fs*.95:0;
      // beside the star on the outward side, else the other side; the viewer, their line and close family may also go below or above it.
      // A name stays on the map, and the forced ones (you, the selected and hovered star) also keep off your parents' and grandparents' stars.
      const left=v.k?v.x<-.2*Math.hypot(v.x,v.y):Math.cos(v.ang)<-.2,o=left?1:0,L=!v.k&&v.a===1?[2,3,o,1-o]:v._t<=1||f?[o,1-o,2,3]:[o,1-o];
      if(v._on&&L.indexOf(v._sd)>0){L.splice(L.indexOf(v._sd),1);L.unshift(v._sd)}
      const box=k=>{if(k<2){const lx=k?x-r-6-w:x+r+6;return[lx-2,y-fs*.7,lx+w+2,y+fs*.7+yh]}const cy=k===2?y+r+5+fs*.7:y-r-5-fs*.7-yh;return[x-w/2-2,cy-fs*.7,x+w/2+2,cy+fs*.7+yh]};
      for(let j=0;j<L.length&&!b;j++){const q=box(L[j]);if(q[0]>=2&&q[2]<=W-2&&!hit(q)&&!(f&&PD.some(o=>o[0]<q[2]&&o[2]>q[0]&&o[1]<q[3]&&o[3]>q[1]&&o[4]!==v))){b=q;sd=L[j]}}
      if(!b&&f){sd=L[0];b=box(sd)}
      if(!b)continue;R.push(b,d);v._sd=sd;v._lx=b[0]+2-x;v._ly=b[1]+fs*.7-y;v._tg=FR;LIVE.add(v);n++}
    // every name eases in and out over about a quarter of a second; one that loses its place fades where it stood
    cx.textAlign='left';cx.textBaseline='middle';
    LIVE.forEach(v=>{const on=v._tg===FR,a0=v._la||0,a=still?(on?1:0):on?Math.min(1,a0+dt/250):Math.max(0,a0-dt/250);v._la=a;v._on=on;if(a<=0){LIVE.delete(v);return}
      const q=toScr(v.x,v.y,v._z),lx=q[0]+v._lx,ly=q[1]+v._ly,t=v._t,hot=v===ss||(!v.k&&lit.has(v.a)&&!selKin);cx.font=labStyle(v);
      cx.globalAlpha=a;cx.lineWidth=3.5;cx.strokeStyle=FPSK.out;cx.strokeText(v._tx,lx,ly);
      cx.fillStyle=hot?FPSK.hiLab:t<=1?FPSK.lab1:t===2&&v.k?FPSK.kinLab:FPSK.lab2;cx.globalAlpha=a*(t===3&&!hot?.75:1);cx.fillText(v._tx,lx,ly);
      // nearer still, the years appear under the name in smaller, lighter type
      if(yz&&v._yt){const fs=v._fs,yf='400 '+(fs-2)+'px '+FPSK.lab;cx.font=yf;if(v._yk!==fs){v._yk=fs;v._yw=cx.measureText(v._yt).width}
        const yx=(!v.k&&v.a===1)||v._sd>=2?lx+(v._tw-v._yw)/2:v._sd?lx+v._tw-v._yw:lx,yy=ly+fs*.95;cx.globalAlpha=a*ya;cx.lineWidth=3;cx.strokeText(v._yt,yx,yy);cx.fillStyle=FPSK.lab2;cx.globalAlpha=a*ya*.78;cx.fillText(v._yt,yx,yy)}});
    cx.globalAlpha=1}
  // ---- motion: a camera with weight, light that travels, quiet instruments while zooming ----
  const RV=v=>Math.min(17,v._dv<90?v._dv:v.g||0);                       // the order in which the sky assembles: outward from the viewer
  // how far a star (or, with a small lead, its line) has faded in. Strictly wall-clock from the first frame: the last generation starts at 1.0s
  // and is whole at 1.4s however few frames were drawn, and from 2.5s everything is shown whatever else is going on.
  const rev=(v,lead)=>AGE>=2500?1:Math.max(0,Math.min(1,(AGE-RV(v)/17*1000-lead)/400));
  const twK=v=>still||LOWQ||v._sc>=300||v._df<=4?1:.96+.04*Math.sin(NOW*v._tws+v._ph); // distant stars only, 8 percent at most
  const hvK=(v,b)=>HA<=0?b:v._hv===HID?b+(1-b)*HA*.9:b*(1-.1*HA);       // the hovered star's family lifts, the rest eases back a tenth
  const edA=(c,p,a)=>HA<=0?a:c._hv===HID&&p._hv===HID?Math.min(1,a*(1+1.2*HA)):a*(1-.1*HA);
  const camS=v=>Math.max(SNfit*.8,Math.min(SNfit*14,v));
  function camFly(x,y,sc,dur,arc){fitS();FLY={x0:cam.x,y0:cam.y,s0:cam.s,x1:x,y1:y,s1:camS(sc),t0:performance.now(),d:dur||700,arc:arc?.1:0};ZT=null;VX=VY=0}
  // zoom toward a point on screen: the target moves at once, the camera glides to it
  function camWheel(px,py,k){fitS();const w=toWorld(px,py);ZT={s:camS((ZT?ZT.s:cam.s)*k),px,py,wx:w[0],wy:w[1]};FLY=null;tgt=null;VX=VY=0;if(!still)SEPI=k>1?.03:-.03}
  function camGrab(e){FLY=null;ZT=null;VX=VY=0;DLX=e.offsetX;DLY=e.offsetY;DLT=performance.now()}
  function camDragV(x,y){const now=performance.now(),dt=Math.max(1,now-DLT),k=Math.min(1,dt/60);VX+=((x-DLX)/dt-VX)*k;VY+=((y-DLY)/dt-VY)*k;DLX=x;DLY=y;DLT=now}
  function camThrow(moved){const v=Math.hypot(VX,VY);if(still||moved<6||performance.now()-DLT>90||v<.1)VX=VY=0;else if(v>3){VX*=3/v;VY*=3/v}}
  function camStep(){const now=performance.now(),dt=Math.min(2000,now-(CT||now));CT=now;if(!W||!nodes.length)return;fitS();
    if(tgt){const far=Math.abs(tgt.x-cam.x)+Math.abs(tgt.y-cam.y)>2;camFly(tgt.x,tgt.y,tgt.s,far?800:320,far&&(Math.abs(tgt.x-cam.x)+Math.abs(tgt.y-cam.y))*cam.s>160);tgt=null}
    if(FLY){const f=FLY,u=still?1:Math.min(1,(now-f.t0)/f.d),e=u<.5?4*u*u*u:1-Math.pow(2-2*u,3)/2;
      cam.x=f.x0+(f.x1-f.x0)*e;cam.y=f.y0+(f.y1-f.y0)*e;cam.s=(f.s0>0?f.s0*Math.pow(f.s1/f.s0,e):f.s1)*(1-f.arc*Math.sin(Math.PI*e));if(u>=1)FLY=null}
    else if(ZT){const k=still?1:1-Math.exp(-dt/100);cam.s=Math.exp(Math.log(cam.s)+(Math.log(ZT.s)-Math.log(cam.s))*k);if(Math.abs(cam.s/ZT.s-1)<.002)cam.s=ZT.s;
      cam.x=ZT.wx-(ZT.px-W/2)/cam.s;cam.y=ZT.wy-(ZT.py-H/2)/cam.s;if(cam.s===ZT.s)ZT=null}
    else if((VX||VY)&&!drag){const k=Math.exp(-dt/200),d=200*(1-k)/cam.s;cam.x-=VX*d;cam.y-=VY*d;VX*=k;VY*=k;if(VX*VX+VY*VY<1e-4)VX=VY=0}
    // the map can be moved, never lost
    if(!(cam.s>0))cam.s=SNfit;cam.s=camS(cam.s);const d=Math.hypot(cam.x,cam.y);if(d>WR){cam.x*=WR/d;cam.y*=WR/d;VX=VY=0}}
  // a second tap or click: on a star, go to it; on empty sky, one step closer to that point
  function camDbl(x,y){const now=performance.now();if(now-DBLT<400)return;DBLT=now;const h=hit(x,y);if(!h){camWheel(x,y,1.8);return}
    const st=h.k?sats.find(q=>q.k===h.k):h.n;if(h.k){select(h.n.a,false);showKin(h.k);selKin=h.k}else select(h.n.a,false);
    if(st)camFly(st.x,st.y,Math.max(cam.s,SNbase*2.2),800,true)}
  function camTap(e){if(e.pointerType==='mouse')return false;const now=performance.now(),x=e.offsetX,y=e.offsetY,two=now-TAPT<320&&Math.hypot(x-TAPX,y-TAPY)<28;TAPT=two?0:now;TAPX=x;TAPY=y;if(two)camDbl(x,y);return two}
  function camKey(k){fitS();const im=still?0:.9,st=80/cam.s;FLY=null;
    if(k==='ArrowLeft'){if(im)VX=im;else cam.x-=st}else if(k==='ArrowRight'){if(im)VX=-im;else cam.x+=st}
    else if(k==='ArrowUp'){if(im)VY=im;else cam.y-=st}else if(k==='ArrowDown'){if(im)VY=-im;else cam.y+=st}
    else if(k==='+'||k==='=')camWheel(W/2,H/2,1.35);else if(k==='-'||k==='_')camWheel(W/2,H/2,1/1.35);
    else if(k==='0'){const f=fit();camFly(f.x,f.y,f.s,700)}
    else if(k==='Home'){starsBuild();camFly(ST.me.x,ST.me.y,Math.max(cam.s,SNbase),700)}
    else return false;if(k.indexOf('Arrow')===0)ZT=null;return true}
  // a point on the link between two neighbouring stars, f from 0 (at a) to 1 (at b); out is reused
  const PTO=[0,0];
  function linkAt(a,b,f){if(!a.k&&!b.k){if(a.a>>1===b.a&&a.a>1){const p=bez(edgePath(a,b),f);PTO[0]=p[0];PTO[1]=p[1];return PTO}if(b.a>>1===a.a&&b.a>1){const p=bez(edgePath(b,a),1-f);PTO[0]=p[0];PTO[1]=p[1];return PTO}}
    let p=null;
    // relatives: along the link that is drawn between them
    if(a.k&&a.lk===b)p=kinAt(a,b,1-f);else if(b.k&&b.lk===a)p=kinAt(b,a,f);
    // a brother or sister and the person they sit beside, or that person's parent: along the ring, then up that person's line
    else{const rk=a.k&&a.lt===1?a:b.k&&b.lt===1?b:null;if(rk&&rk.c0){const o=rk===a?b:a,c=rk.c0,u=rk===a?f:1-f,ring=w=>kinAt(rk,c,1-w);
        if(o===c)p=ring(u);else if(o.a&&o.a>>1===c.a)p=u<.5?ring(u*2):bez(edgePath(c,o),u*2-1)}}
    if(!p)p=toScr(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f,a._z+(b._z-a._z)*f);PTO[0]=p[0];PTO[1]=p[1];return PTO}
  // the path from the viewer to the selected person draws itself once, then stays
  function pathDraw(){if(!PATH||PATH.length<2)return;const n=PATH.length-1,e=1-Math.pow(1-PGROW,2),g=e*n;cx.strokeStyle=FPSK.hi;cx.lineWidth=2.2;cx.lineCap='round';cx.globalAlpha=.9;cx.beginPath();
    for(let i=0;i<n;i++){const fr=Math.min(1,g-i);if(fr<=0)break;const a=PATH[i],b=PATH[i+1];if(PGROW>=1&&!a.k&&!b.k&&lit.has(a.a)&&lit.has(b.a))continue;
      let p=linkAt(a,b,0);cx.moveTo(p[0],p[1]);for(let j=1;j<=8;j++){p=linkAt(a,b,fr*j/8);cx.lineTo(p[0],p[1])}}
    cx.stroke();cx.globalAlpha=1;cx.lineCap='butt'}
  // inheritance flowing downward: one bead at a time on each line, from the oldest ancestor in view to the viewer
  function beads(){if(still||!ST)return;const me=ST.me;
    if(!BEADS){BEADS=[];let gs=ST.all.filter(v=>v._g===2);if(!gs.length)gs=ST.all.filter(v=>v._g===1);
      gs.slice(0,4).forEach((G,i)=>{const pool=[G];for(let j=0;j<pool.length;j++)pool[j]._up.forEach(u=>{if(u._dw===pool[j])pool.push(u)});BEADS.push({pool,path:null,t0:NOW+600+i*1700,ts:0})});
      BEADS.push({pool:null,path:null,t0:NOW+2500,ts:0})}
    for(const b of BEADS){
      if(!b.path){if(NOW<b.t0)continue;
        if(!b.pool){if(PATH&&PATH.length>1&&PGROW>=1){b.path=PATH.slice().reverse();b.ts=NOW}else b.t0=NOW+1500;continue}
        let mg=-1;for(const v of b.pool){const q=toScr(v.x,v.y,v._z);v._vis=q[0]>0&&q[0]<W&&q[1]>0&&q[1]<H;if(v._vis&&v._g>mg)mg=v._g}
        if(mg<0){b.t0=NOW+1500;continue}
        let top=null,c=0;for(const v of b.pool)if(v._vis&&v._g>=mg-1&&Math.random()*++c<1)top=v;
        const path=[top];while(path[path.length-1]!==me&&path[path.length-1]._dw)path.push(path[path.length-1]._dw);if(path.length<2){b.t0=NOW+1500;continue}b.path=path;b.ts=NOW;continue}
      const u=(NOW-b.ts)/5000,n=b.path.length-1;if(u>=1){b.path=null;b.t0=NOW+2200+Math.random()*2200;continue}
      cx.fillStyle=FPSK.bead;const env=Math.min(1,u*14,(1-u)*14);
      for(let j=4;j>=0;j--){const w=u-j*.011*Math.min(1,6/n);if(w<0)continue;const sg=Math.min(n-1,Math.floor(w*n)),p=linkAt(b.path[sg],b.path[sg+1],w*n-sg);
        if(p[0]<-20||p[0]>W+20||p[1]<-20||p[1]>H+20)continue;cx.globalAlpha=env*(j?.5/(j+.6):1);cx.beginPath();cx.arc(p[0],p[1],j?1.6-j*.25:1.6,0,7);
        if(!j){cx.shadowColor=FPSK.bead;cx.shadowBlur=8*FPSK.glow}cx.fill();cx.shadowBlur=0}}
    cx.globalAlpha=1}
  // past 4x a direct ancestor carries a hair-thin arc: a full turn is a hundred years of life, starting at twelve o'clock
  function lifeArc(n,p,x,y,r,col,bq){if(ZO<=4||n._g>90||p.ph||!p.b||!p.d||p.d<=p.b)return;
    cx.beginPath();cx.arc(x,y,r+9.5,-1.5708,-1.5708+Math.min(1,(p.d-p.b)/100)*6.2832);cx.strokeStyle=FPSK.line||col;cx.globalAlpha=Math.min(1,(ZO-4)/.6)*.75*bq;cx.lineWidth=.6;cx.stroke();cx.globalAlpha=1}
  // while the camera moves, and a moment after: which generation fills the view and its years, and a hairline rail for the zoom
  function instruments(){const mv=NOW-MOVT<1200,zm=NOW-ZMT<1200,st=DT/300;RA=still?(mv?1:0):mv?Math.min(1,RA+st):Math.max(0,RA-st);ZA=still?(zm?1:0):zm?Math.min(1,ZA+st):Math.max(0,ZA-st);
    if(RA>0){if(mv){GC.fill(0);for(const c of LB){const v=c[0];if(v.k||v._g<1||v._g>39||!v.p.b)continue;const g=v._g,y=v.p.b;if(!GC[g]){GMN[g]=y;GMX[g]=y}else{if(y<GMN[g])GMN[g]=y;if(y>GMX[g])GMX[g]=y}GC[g]++}
        let bg=0;for(let g=1;g<40;g++)if(GC[g]>=3&&GC[g]>(bg?GC[bg]:0))bg=g;
        if(bg){const o=bg%100>10&&bg%100<14?'th':['th','st','nd','rd'][bg%10]||'th';RDT=(bg===1?'Parents':bg===2?T('Grandparents','Grands-parents'):bg===3?T('Great-grandparents','Arrière-grands-parents'):T(bg+o+' generation',bg+'e génération'))+', '+GMN[bg]+T(' to ',' à ')+GMX[bg]}else RDT=''}
      if(RDT){cx.font='400 13.5px '+FPSK.serif;const w=cx.measureText(RDT).width,b=[W/2-w/2-8,H-72,W/2+w/2+8,H-50];let free=true;for(const o of LBOX)if(b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]){free=false;break}
        if(free){cx.textAlign='center';cx.textBaseline='middle';cx.globalAlpha=RA;cx.lineWidth=3.5;cx.strokeStyle=FPSK.out;cx.strokeText(RDT,W/2,H-61);cx.globalAlpha=RA*.85;cx.fillStyle=FPSK.lab2;cx.fillText(RDT,W/2,H-61);cx.textAlign='left';LBOX.push(b)}}}
    if(ZA>0&&H>260){const x=15,y0=H/2-60,t=Math.max(0,Math.min(1,Math.log(cam.s/(SNfit*.8))/Math.log(17.5))),y=y0+120*(1-t);cx.strokeStyle=FPSK.lab2;cx.lineWidth=.6;cx.globalAlpha=ZA*.4;
      cx.beginPath();cx.moveTo(x,y0);cx.lineTo(x,y0+120);cx.moveTo(x-3,y0);cx.lineTo(x+3,y0);cx.moveTo(x-3,y0+120);cx.lineTo(x+3,y0+120);cx.stroke();
      cx.globalAlpha=ZA*.9;cx.lineWidth=1.4;cx.beginPath();cx.moveTo(x-4,y);cx.lineTo(x+5,y);cx.stroke()}
    cx.globalAlpha=1}
  function focusKin(i){const s=sats.find(q=>q.k===D.kin[i]);if(!s)return false;tgt={x:s.x,y:s.y,s:Math.max(cam.s,1.1)};return true}
  function setSkin(id){try{localStorage.setItem('fp.skin',id)}catch(e){}location.reload()}
  function skinFonts(){try{if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(SN)SN.forEach(r=>{r.w={}});if(ST)ST.all.forEach(v=>{v._fk=''});draw()})}catch(e){}}
  function kinHome(){const go=()=>{const i=kinSelf();if(i>=0&&focusKin(i))selKin=D.kin[i]};go();setTimeout(go,0);
    // the hint has said its piece once the map has been touched
    const h=$('nethint'),gone=()=>{if(h)h.classList.add('fp-gone')};['pointerdown','wheel','keydown'].forEach(e=>cv.addEventListener(e,gone,{once:true,passive:true}));
    cv.addEventListener('dblclick',e=>{camDbl(e.offsetX,e.offsetY)});
    // the sky leans a little toward the pointer (a finger: toward the way it last moved, then level again); any input ends the idle drift
    const inp=e=>{INPT=performance.now();if(e.type!=='pointermove'||!W)return;if(e.pointerType==='touch'){const v=Math.hypot(VX,VY);if(v>.02){TXT=-VX/v*16;TYT=-VY/v*16}TOUCHT=INPT}else{TXT=-(e.offsetX/W-.5)*52;TYT=-(e.offsetY/H-.5)*52;TOUCHT=0}};
    ['pointermove','pointerdown','wheel','keydown'].forEach(t=>cv.addEventListener(t,inp,{passive:true}));cv.addEventListener('pointerleave',()=>{TXT=TYT=0});
    document.addEventListener('click',e=>{if(e.target&&e.target.closest&&e.target.closest('#zme'))setTimeout(go,0)},true)}
"""


# The looks of the family map. The site has two separate settings: a site-wide theme on <html data-theme="night|day">,
# and the map's own style, which arrives as fp.skin ('night', 'day' or 'chart'). Nothing outside the map follows the skin:
# root CSS variables (and so the page's COL table) follow the theme only; the map draws from FPSK, origin colours included.
# The old chart has two grounds, chosen by the theme: parchment by day, dark vellum by night.
SKIN_JS = r"""let FPSKIN='night',FPTHEME='';
try{const rd=k=>{let v=null;try{v=localStorage.getItem(k)}catch(e){}if(v===null)try{v=sessionStorage.getItem(k)}catch(e){}return v},v=rd('fp.skin'),t=rd('fp.theme');
  if(v==='chart'||v==='day')FPSKIN=v;FPTHEME=t==='day'||t==='night'?t:v==='day'?'day':'night';if(FPSKIN!=='chart')FPTHEME=FPSKIN}catch(e){}
if(!FPTHEME)FPTHEME=FPSKIN==='day'?'day':'night';
document.documentElement.dataset.skin=FPSKIN;document.documentElement.dataset.theme=FPTHEME;
const FPSK={
night:{id:'night',bg:'#060913',lab:'Geist, sans-serif',run:"'Fraunces', Georgia, serif",runLS:1.2,runA:.55,ring:'rgba(70,100,160,.07)',ringTx:'rgba(155,167,192,.42)',
  line:null,lineA:.34,lineDim:.16,hi:'#f5c451',hiRGB:'245,196,81',hiLab:'#f5c451',glow:1,ph:'#3a4b70',phFill:'#0a1222',out:'rgba(5,9,20,.9)',lab1:'#e9effc',lab2:'#b9c7e4',
  hover:'rgba(94,230,255,.8)',kinLineA:.3,kinLine0:'rgba(154,171,203,.18)',kinDot:'rgba(214,224,244,.92)',kinDot0:'rgba(200,214,240,.75)',kinRing:'rgba(200,214,240,.4)',kinLab:'#a9b7d6',dotLine:null,livRing:null,speck:'#c8d6f0',haze:'6,9,19',bead:'#fff1c9',serif:"'Fraunces', Georgia, serif",grat:null,
  col:{fr:'#5b93ff',en:'#ff7391',sc:'#ff9ab8',ir:'#3ddc97',sk:'#f0ab45',de:'#b79cff',fl:'#8fd0ff',mg:'#e062cb',in:'#ff8447',pt:'#ffb38a',ca:'#6fe3c1',nl:'#9ad8ff',sea:'#35d0c0',af:'#c078ff',other:'#8794b3'}},
chart:{id:'chart',bg:'#EFE3C8',lab:"'IM Fell English', Georgia, serif",run:"'IM Fell English SC', 'IM Fell English', Georgia, serif",runLS:2.4,runA:.8,ring:'rgba(59,42,26,.12)',ringTx:'rgba(59,42,26,.78)',
  line:'#3B2A1A',lineA:.45,lineDim:.22,hi:'#9C3B24',hiRGB:'156,59,36',hiLab:'#9C3B24',glow:0,ph:'#A8966E',phFill:'#EFE3C8',out:'rgba(239,227,200,.92)',lab1:'#3B2A1A',lab2:'#3B2A1A',
  hover:'rgba(59,42,26,.7)',kinLineA:.3,kinLine0:'rgba(59,42,26,.2)',kinDot:'#7A6548',kinDot0:'rgba(107,85,58,.75)',kinRing:'rgba(59,42,26,.5)',kinLab:'#574430',dotLine:'rgba(59,42,26,.75)',livRing:'#3B2A1A',speck:null,bead:'#3B2A1A',serif:"'IM Fell English', Georgia, serif",grat:'rgba(59,42,26,.3)',
  col:{fr:'#3F5E8C',en:'#9C3B3B',sc:'#A05A6A',ir:'#3E7A52',sk:'#A8741F',de:'#5E4E8C',fl:'#4F7896',mg:'#8A4A7E',in:'#A8552B',pt:'#A87B5C',ca:'#3F7F70',nl:'#5C8098',sea:'#2F6F68',af:'#6E4E98',other:'#6B5F50'}},
vellum:{id:'chart',bg:'#1E1810',lab:"'IM Fell English', Georgia, serif",run:"'IM Fell English SC', 'IM Fell English', Georgia, serif",runLS:2.4,runA:.75,ring:'rgba(233,220,192,.1)',ringTx:'rgba(233,220,192,.72)',
  line:'#E9DCC0',lineA:.4,lineDim:.2,hi:'#D08A4A',hiRGB:'208,138,74',hiLab:'#D08A4A',glow:0,ph:'#6B5B43',phFill:'#1E1810',out:'rgba(30,24,16,.92)',lab1:'#E9DCC0',lab2:'#E9DCC0',
  hover:'rgba(233,220,192,.7)',kinLineA:.3,kinLine0:'rgba(233,220,192,.18)',kinDot:'#B8A888',kinDot0:'rgba(184,168,136,.7)',kinRing:'rgba(233,220,192,.45)',kinLab:'#C9BA9A',dotLine:'rgba(233,220,192,.6)',livRing:'#E9DCC0',speck:null,bead:'#E9DCC0',serif:"'IM Fell English', Georgia, serif",grat:'rgba(233,220,192,.22)',
  col:{fr:'#8FA9D0',en:'#D98C82',sc:'#D49AA6',ir:'#8DBF98',sk:'#D9A957',de:'#A99BD0',fl:'#9DBAD0',mg:'#C794BC',in:'#DE9A6E',pt:'#D9B596',ca:'#8CC2B2',nl:'#A3BFD0',sea:'#7FB8AE',af:'#B49AD6',other:'#A89C88'}},
day:{id:'day',bg:'#F6F7F4',lab:'Geist, sans-serif',run:"'Fraunces', Georgia, serif",runLS:1.2,runA:.78,ring:'rgba(20,35,59,.09)',ringTx:'rgba(20,35,59,.72)',
  line:'#14233B',lineA:.35,lineDim:.17,hi:'#B8862B',hiRGB:'184,134,43',hiLab:'#7A5610',glow:0,ph:'#9AA7A6',phFill:'#F6F7F4',out:'rgba(246,247,244,.92)',lab1:'#14233B',lab2:'#14233B',
  hover:'rgba(20,35,59,.6)',kinLineA:.3,kinLine0:'rgba(20,35,59,.18)',kinDot:'#5C6E84',kinDot0:'rgba(85,103,122,.7)',kinRing:'rgba(20,35,59,.45)',kinLab:'#44566B',dotLine:null,livRing:null,speck:null,bead:'#14233B',serif:"'Fraunces', Georgia, serif",grat:null,
  col:{fr:'#2F6FE0',en:'#D9486A',sc:'#D9668C',ir:'#1FA36B',sk:'#C98A1E',de:'#7E5FD6',fl:'#3F96D1',mg:'#B83FA3',in:'#DB5F22',pt:'#C9805A',ca:'#2FA98A',nl:'#4F9BC9',sea:'#1E9E92',af:'#9148D6',other:'#6B7890'}}
}[FPSKIN==='chart'&&FPTHEME==='night'?'vellum':FPSKIN];
if(FPSKIN==='chart'){const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=IM+Fell+English:ital@0;1&family=IM+Fell+English+SC&display=swap';document.head.appendChild(l)}
"""

# Root variables follow the theme (night is the page's own default). The map's style is scoped to the map's view, #v-net,
# so its HUD, legend, zoom buttons and hint match the map and nothing else on the site does.
# Then the hint and the legend, which step back once the map is in use (every look).
DAY_VARS = ("--ink:#F6F7F4;--deep:#EEF1EE;--panel:#FFFFFF;--glass:#FFFFFF;--line:#D5DBD8;--line2:#9AA7A6;--fg:#14233B;--mut:#55677A;--dim:#7A8A94;--gold:#B8862B;--cy:#1E7F9E;"
            "--fr:#2F6FE0;--en:#D9486A;--sk:#C98A1E;--sea:#1E9E92;--sc:#D9668C;--ir:#1FA36B;--de:#7E5FD6;--fl:#3F96D1;--mg:#B83FA3;--in:#DB5F22;--pt:#C9805A;--ca:#2FA98A;--nl:#4F9BC9;--af:#9148D6;--other:#6B7890")
SKIN_CSS = """
html[data-theme="day"]{color-scheme:light;""" + DAY_VARS + """}
html[data-skin="day"] #v-net{background:var(--ink)}
html[data-skin="chart"] #v-net{color-scheme:light;background:#EFE3C8;color:#3B2A1A;--ink:#EFE3C8;--deep:#E7DABB;--panel:#F4EBD3;--glass:#F4EBD3;--line:#C9B88F;--line2:#8A7556;--fg:#3B2A1A;--mut:#6B553A;--dim:#8A7556;--gold:#9C3B24;--cy:#2F6F68;
--fr:#3F5E8C;--en:#9C3B3B;--sk:#A8741F;--sea:#2F6F68;--sc:#A05A6A;--ir:#3E7A52;--de:#5E4E8C;--fl:#4F7896;--mg:#8A4A7E;--in:#A8552B;--pt:#A87B5C;--ca:#3F7F70;--nl:#5C8098;--af:#6E4E98;--other:#6B5F50}
html[data-skin="chart"][data-theme="night"] #v-net{color-scheme:dark;background:#1E1810;color:#E9DCC0;--ink:#1E1810;--deep:#18130C;--panel:#2A2218;--glass:rgba(42,34,24,.9);--line:#4A3D2A;--line2:#7A6A4E;--fg:#E9DCC0;--mut:#B8A888;--dim:#8A7A5E;--gold:#D08A4A;--cy:#7FB8AE;
--fr:#8FA9D0;--en:#D98C82;--sk:#D9A957;--sea:#7FB8AE;--sc:#D49AA6;--ir:#8DBF98;--de:#A99BD0;--fl:#9DBAD0;--mg:#C794BC;--in:#DE9A6E;--pt:#D9B596;--ca:#8CC2B2;--nl:#A3BFD0;--af:#B49AD6;--other:#A89C88}
#nethint{transition:opacity .6s ease}#nethint.fp-gone{opacity:0}
#netleg{transition:opacity .4s ease}#netleg.fp-quiet{opacity:0}
@media(max-width:700px){#netleg{display:none}}
@media(prefers-reduced-motion:reduce){#nethint,#netleg{transition:none}}
"""


def apply(h):
    def sub(old, new, n=1):
        nonlocal h
        assert h.count(old) == n, old[:60]
        h = h.replace(old, new)

    # ---- relatives: real stars on their own branches; the living breathe (or, with reduced motion, carry a thin steady ring) ----
    # the whole satellite block becomes kinDraw (defined in NET_JS below)
    sub("if(cam.s>.55){sats.forEach(s=>{const [x,y]=toScr(s.x,s.y);if(x<-10||x>W+10||y<-10||y>H+10)return;"
        "const [nx,ny]=toScr(s.n.x,s.n.y);cx.beginPath();cx.moveTo(nx,ny);cx.lineTo(x,y);cx.strokeStyle='rgba(154,171,203,.18)';cx.lineWidth=.6;cx.stroke();"
        "cx.beginPath();cx.arc(x,y,Math.max(1.6,2.2*Math.min(cam.s,1.6)),0,7);"
        "cx.fillStyle=hover&&hover.k===s.k?'#f5c451':'rgba(200,214,240,.75)';cx.fill()})}",
        "kinDraw(age0);")
    # ---- placement: every wedge is sized by what it holds (ancestors and relatives), and relatives get a slice of their own ----
    # (kinTrees, NEED, needFloor and wedge are in NET_JS). The ancestors' layout keeps its shape: each person centred in their own part.
    sub("function place(a,a0,a1){const g=gen(a),ang=(a0+a1)/2,r=RAD(g);const n={a,p:P.get(a),g,ang,r,x:r*Math.cos(ang),y:r*Math.sin(ang)};",
        "function place(a,a0,a1,lo,hi){const g=gen(a),r=RAD(g),[w,k0,k1]=wedge(a,a0,a1),ang=lo===undefined?w:clampIn(w,lo,hi,a0,a1,r);"
        "const n={a,p:P.get(a),g,ang,r,x:r*Math.cos(ang),y:r*Math.sin(ang),k0,k1};")
    # a parent's star stays above their child's own part of the wedge, never above the child's relatives, so the line between them stays clear;
    # with both parents known, the father keeps to his side of that part and the mother to hers, a little apart
    sub("place(a*2,a0,mid);place(a*2+1,mid,a1)}else if(f)place(a*2,a0,a1);else if(m)place(a*2+1,a0,a1)}",
        "const R=parentRoom(a,n,a0,a1,mid);place(a*2,a0,mid,R[0],R[1]);place(a*2+1,mid,a1,R[2],R[3])}"
        "else{const R=parentRoom(a,n,a0,a1,null);if(f)place(a*2,a0,a1,R[0],R[3]);else if(m)place(a*2+1,a0,a1,R[0],R[3])}}")
    sub("const wf=Math.pow(lf(a*2),.72),wm=Math.pow(lf(a*2+1),.72),mid=", "const wf=NEED(a*2),wm=NEED(a*2+1),mid=")
    sub("const wf=Math.pow(lf(2),.6),wm=Math.pow(lf(3),.6),split=2*Math.PI*wf/(wf+wm);",
        "let wf=1,wm=1;for(RK=1;;RK*=1.04){kinTrees();needFloor();wf=P.has(2)?NEED(2):1;wm=P.has(3)?NEED(3):1;if(wf+wm<=6.2832||RK>4)break}"
        "const split=2*Math.PI*wf/(wf+wm);SEAM=up-split;SC=2*Math.PI/(wf+wm);")
    # relatives with a place of their own leave the old spiral around their nearest ancestor
    sub("const byNear={};D.kin.forEach(k=>{if(N.has(k.near))",
        "const byNear={};D.kin.forEach(k=>{if(kinOk(k))return;if(N.has(k.near))")
    sub("sats.push({k,n,x:n.x+rr*Math.cos(t),y:n.y+rr*Math.sin(t)})})}\n  }\n",
        "sats.push({k,n,x:n.x+rr*Math.cos(t),y:n.y+rr*Math.sin(t)})})}\n    kinPlace();\n  }\n")
    # clicking and hovering use the new places; placed relatives answer at every zoom
    sub("if(cam.s>.55)sats.forEach(s=>{const [x,y]=toScr(s.x,s.y),d=(x-sx)**2+(y-sy)**2;if(d<Math.min(bd,90)){bd=d;best={n:s.n,k:s.k}}});",
        "sats.forEach(s=>{if(!s.pl&&cam.s<=.55)return;const [x,y]=toScr(s.x,s.y,s._z),d=(x-sx)**2+(y-sy)**2;if(d<Math.min(bd,s.pl?170:90)){bd=d;best={n:s.n,k:s.k}}});")
    # a viewer who is a relative starts centred on their own star, and "Me" returns there
    sub("pulses.push(spawn());setLit();requestAnimationFrame(tick)}",
        "pulses.push(spawn());setLit();kinHome();skinFonts();requestAnimationFrame(tick)}")
    sub("return{init,resize,flyTo,setLit,N}\n})();", "return{init,resize,flyTo,setLit,N,focusKin,setSkin}\n})();")

    # ---- family names run along their own lines; the four floating quarter labels go ----
    sub("if(cam.s<.5){cx.save();cx.font='600 13px Geist, sans-serif';cx.textAlign='center';cx.textBaseline='middle';"
        "[4,5,6,7].forEach(qa=>{const n=N.get(qa);if(!n)return;let rr=0,sx=0,sy=0,c=0;"
        "nodes.forEach(m=>{if(quarter(m.a)===qa){rr=Math.max(rr,m.r);sx+=Math.cos(m.ang);sy+=Math.sin(m.ang);c++}});"
        "const ang=Math.atan2(sy,sx);const [x,y]=toScr((rr+70)*Math.cos(ang),(rr+70)*Math.sin(ang));"
        "cx.fillStyle=css(QUART[qa][2]);cx.globalAlpha=.85;"
        "cx.fillText(QUART[qa][0].toUpperCase(),Math.max(70,Math.min(W-70,x)),Math.max(54,Math.min(H-34,y)))});cx.restore()}",
        "")
    sub("const RAD=g=>g===0?0:95+ (g-1)*78*Math.pow(.985,g);",
        "const RAD0=g=>g===0?0:95+ (g-1)*78*Math.pow(.985,g),RAD=g=>RT&&g<RT.length?RT[g]:RAD0(g)*RK;")
    sub("  function build(){N.clear();", NET_JS.replace("@LIVK@", LIVING.format("k")) + "  function build(){SN=null;N.clear();")

    # ---- one label system for every star (labDraw in NET_JS): the old ancestor label rules and drawing go ----
    sub("if(!p.ph&&(n.g<=2||on||cam.s*Math.max(.4,1-n.g*.045)>.62))lab.push([n,x,y,r,on])});", "if(!p.ph)LB.push([n,x,y,r])});")
    sub(
        '\n'
        '    lab.sort((a,b)=>(b[4]-a[4])||(a[0].g-b[0].g));\n'
        '    lab.forEach(([n,x,y,r,on])=>{const fs=n.a===1?14:n.g<=2?13:on?12:11;cx.font=`${on||n.g<=2?600:500} ${fs}px Geist, sans-serif`;const t=short(n.p.name,n.g<=2||cam.s>1.1?40:22),w=cx.measureText(t).width;let lx=x+r+6,ly=y;if(Math.cos(n.ang)<-.2&&n.a>1)lx=x-r-6-w;if(n.a===1){lx=x-w/2;ly=y+r+14}\n'
        '      const b=[lx-2,ly-fs*.7,lx+w+2,ly+fs*.7];if(!on&&boxes.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]))return;boxes.push(b);\n'
        "      cx.textBaseline='middle';cx.lineWidth=3.5;cx.strokeStyle='rgba(5,9,20,.9)';cx.strokeText(t,lx,ly);cx.fillStyle=on?'#f5c451':n.g<=2?'#e9effc':'#b9c7e4';cx.fillText(t,lx,ly)});\n"
        '  }\n'
        '  function tick(){',
        "\n    labDraw();instruments();snDraw();\n  }\n  function tick(){")
    # each frame starts with the far specks (night only), the scores and the light
    sub("cx.clearRect(0,0,W,H);\n    const [ox,oy]=toScr(0,0);", "cx.clearRect(0,0,W,H);frame0();\n    const [ox,oy]=toScr(0,0);")
    # the ring captions belong to the opening view and are gone by 1.4x
    sub("if(cam.s>.42&&cam.s<1.6&&(g<=4||g%3===0)){const lb=", "const ca=Math.max(0,Math.min(1,(1.4-ZO)/.3));if(ca>0&&cam.s>.42&&(g<=4||g%3===0)){const lb=")
    sub("cx.fillText(lb,ox,oy+rr+10);cx.textAlign='left'}", "{const X=rx+rr*CAPC,Y=ry+rr*CAPS+10*CAPS,w=cx.measureText(lb).width/2+4;"
        # a caption gives way to any name or button already there (as of the last frame), and is left out rather than cut off at the edge
        "if(X-w>2&&X+w<W-2&&Y>9&&Y<H-9&&!LBOX.some(o=>X-w<o[2]&&X+w>o[0]&&Y-9<o[3]&&Y+9>o[1])){cx.globalAlpha=ca;cx.fillText(lb,X,Y);cx.globalAlpha=1}}cx.textAlign='left'}")
    # the focus follows what is selected: a person on the main line, or a relative clicked on the map
    sub("function setLit(){lit=new Set();", "function setLit(){selKin=null;selN++;lit=new Set();")
    sub("if(h.k){select(h.n.a,false);showKin(h.k)}else select(h.n.a,true)", "if(h.k){select(h.n.a,false);showKin(h.k);selKin=h.k}else select(h.n.a,true)")

    # ---- ancestors: depth by generation, breathing for the living ----
    # size and brightness fall with depth (n._z, the generation distance from the viewer); never under 2.6 before zoom.
    # rd is the drawn radius; r stays steady so rings, labels and hit testing do not move.
    sub("let r=(n.a===1?13:Math.max(3.2,8.5-n.g*.45))*Math.max(.55,Math.min(cam.s,1.5))",
        "const zz=n._z||0,lv=" + LIVING.format("p") + ",br=lv&&!still?Math.sin(performance.now()/637+n.a):0;"
        "const bq=on||n.a===sel?1:hvK(n,sB(n)*farA(n)*twK(n))*(1-.22*zz*DZ);"
        "let r=(n===ST.me?13:Math.max(3,8.5*(1-.5*zz*DZ)))*Math.max(.55,Math.min(cam.s,1.5))")
    # placeholders become an open ring: stroke only, half strength
    sub("cx.beginPath();cx.arc(x,y,r,0,7);if(p.ph||p.likely){cx.fillStyle='#0a1222';cx.fill();cx.strokeStyle=col;cx.lineWidth=1.3;cx.stroke()}"
        "else{cx.shadowColor=col;cx.shadowBlur=on?20:9;cx.fillStyle=col;cx.fill();cx.shadowBlur=0}",
        "cx.beginPath();cx.arc(x,y,r*(FPSK.livRing?1:1+.06*br),0,7);"
        "if(p.ph){cx.globalAlpha=.5*bq;cx.strokeStyle=col;cx.lineWidth=1.3;cx.stroke();cx.globalAlpha=1}"
        "else if(p.likely){cx.fillStyle=FPSK.phFill;cx.fill();cx.globalAlpha=bq;cx.strokeStyle=col;cx.lineWidth=1.3;cx.stroke();cx.globalAlpha=1}"
        "else{cx.globalAlpha=bq;if(on||n.a===sel||!spr(col,n,x,y,r*(1+.06*br))){cx.shadowColor=col;cx.shadowBlur=(on?20:9)*(1+.15*br)*FPSK.glow*bq;cx.fillStyle=col;cx.fill();cx.shadowBlur=0}"
        "if(FPSK.dotLine){cx.strokeStyle=FPSK.dotLine;cx.lineWidth=.8;cx.stroke()}cx.globalAlpha=1}"
        "if(lv&&still){cx.beginPath();cx.arc(x,y,r+2.5,0,7);cx.globalAlpha=.45*bq;cx.strokeStyle=FPSK.livRing||col;cx.lineWidth=.8;cx.stroke();cx.globalAlpha=1}"
        # on the Old chart the living pulse as a slightly darker ring, since nothing glows there
        "else if(lv&&FPSK.livRing){cx.beginPath();cx.arc(x,y,r+2.5+.8*br,0,7);cx.globalAlpha=(.6+.25*br)*bq;cx.strokeStyle=FPSK.livRing;cx.lineWidth=.9;cx.stroke();cx.globalAlpha=1}")
    # ---- looks (skins): every colour and font the canvas uses comes from FPSK ----
    sub("const COL={};Object.keys(ORI).forEach(", SKIN_JS + "const COL={};Object.keys(ORI).forEach(")
    sub("</style>", "</style>\n<style>" + SKIN_CSS + "</style>")
    # each grandparent's family keeps one colour on the map, the same as on every card and list (Finney, Palicay, Bax de Savignac,
    # Juppin de Fondaumiere); the father wears his own family's, the mother hers. Where people came from stays on their cards.
    sub("const nodeCol=p=>p.ph?'#3a4b70':COL[domOri(p.ahn)]||COL.other;",
        "const FAMK=a=>{const q=quarter(a);return q?QUART[q][2].slice(2):a===2?FAMK(4):a===3?FAMK(6):domOri(a)};"
        "const nodeCol=p=>p.ph?FPSK.ph:FPSK.col[FAMK(p.ahn)]||FPSK.col.other;")
    # the legend sits inside the map: the four families in the map's own colours, then relatives
    sub("const used=new Set();P.forEach((p,a)=>{if(!p.ph)used.add(domOri(a))});Object.entries(ORI).forEach(([k,[n]])=>{if(used.has(k))lg.appendChild(el('span',{},`<i style=\"background:${COL[k]}\"></i>${n}`))});",
        "[4,5,6,7].forEach(q=>{if(P.has(q)&&!P.get(q).ph)lg.appendChild(el('span',{},`<i style=\"background:${FPSK.col[FAMK(q)]}\"></i>${esc(QUART[q][0])}`))});")
    sub("cx.strokeStyle='rgba(70,100,160,.07)';cx.stroke();", "cx.strokeStyle=FPSK.ring;cx.stroke();")
    sub("cx.font='500 11px Geist, sans-serif';cx.fillStyle='rgba(155,167,192,.42)';", "cx.font='500 11px '+FPSK.lab;cx.fillStyle=FPSK.ringTx;")
    sub("cx.strokeStyle=on?'#f5c451':col;cx.globalAlpha=on?1:(c.p.likely||c.p.ph?.16:.34);cx.lineWidth=on?2.6:Math.max(.7,1.5-c.g*.06);",
        "const eb=(sB(c)+sB(p))/2;cx.strokeStyle=on?FPSK.hi:FPSK.line||col;"
        "cx.globalAlpha=on?1:edA(c,p,Math.min(1,(c.p.likely||c.p.ph?FPSK.lineDim:FPSK.lineA)*1.3*eb*farA(p))*Math.min(1,ea)*(1-.3*c._z*DZ));cx.lineWidth=on?2.6:(.7+.9*(eb-.45)/.55)*(1-.25*c._z*DZ);")
    sub("if(on){cx.shadowColor='#f5c451';cx.shadowBlur=12}cx.stroke();", "if(on){cx.shadowColor=FPSK.hi;cx.shadowBlur=12*FPSK.glow}cx.stroke();if(!on){edgeHalf(e,1);cx.globalAlpha*=.72;cx.lineWidth*=.8;cx.stroke()}")
    sub("cx.strokeStyle='#f5c451';cx.lineWidth=n.a===sel?2.2:1;cx.stroke()}", "cx.strokeStyle=FPSK.hi;cx.lineWidth=n.a===sel?1.4:1;cx.stroke()}")
    sub("cx.strokeStyle=`rgba(245,196,81,${(1-k)*.7})`", "cx.strokeStyle=`rgba(${FPSK.hiRGB},${(1-k)*.7})`")
    sub("cx.strokeStyle='rgba(94,230,255,.8)';cx.lineWidth=1;cx.stroke()}", "cx.strokeStyle=FPSK.hover;cx.lineWidth=1;cx.stroke()}")
    sub("""'<i style="background:rgba(200,214,240,.75);width:6px;height:6px"></i>relatives (zoom in)'""",
        """'<i style="background:'+FPSK.kinDot0+';width:6px;height:6px"></i>relatives (zoom in)'""")

    # ---- motion: the camera, travelling light, the first moment (functions in NET_JS) ----
    # the many random pulses give way to a few beads flowing down the viewer's own lines, and the selected path drawing itself
    sub("if(!still){pulses.forEach(q=>{q.t+=q.v;if(q.t>=1){Object.assign(q,spawn(),{t:0})}const e=edgePath(q.e[0],q.e[1]);const [x,y]=bez(e,q.t);if(x<0||x>W||y<0||y>H)return;cx.beginPath();cx.arc(x,y,1.6,0,7);cx.fillStyle=nodeCol(q.e[0].p);"
        "cx.globalAlpha=.9;cx.shadowColor=cx.fillStyle;cx.shadowBlur=8;cx.fill()});cx.shadowBlur=0;cx.globalAlpha=1}",
        "pathDraw();beads();")
    sub("const on=lit.has(c.a)&&lit.has(p.a);cx.beginPath();cx.moveTo(e[0],e[1]);cx.bezierCurveTo(e[2],e[3],e[4],e[5],e[6],e[7]);",
        "const on=PGROW>=1&&lit.has(c.a)&&lit.has(p.a);if(on){cx.beginPath();cx.moveTo(e[0],e[1]);cx.bezierCurveTo(e[2],e[3],e[4],e[5],e[6],e[7])}else edgeHalf(e,0);")
    # the sky assembles outward from the viewer, lines just behind the stars
    sub("edges.forEach(([c,p])=>{if(age0<c.g*85)return;", "edges.forEach(([c,p])=>{const ea=rev(c,60);if(ea<=0)return;")
    sub("const bl=Math.max(0,Math.min(1,(age-n.g*85)/420));", "const bl=rev(n,0);")
    # the selected star's ring turns very slowly, with one small gap; the lifespan arc sits outside it
    sub("if(n.a===sel||on){cx.beginPath();cx.arc(x,y,r+4,0,7);",
        "if(n.a===sel||on){cx.beginPath();if(n.a===sel&&!still){const ra=NOW/40000*6.2832;cx.arc(x,y,r+4,ra+.45,ra+6.2832)}else cx.arc(x,y,r+4,0,7);")
    sub("if(hover&&hover.n===n&&!hover.k){", "lifeArc(n,p,x,y,r,col,bq);if(hover&&hover.n===n&&!hover.k){")
    # one clock moves the camera: flights, eased zoom toward the pointer, momentum after a drag
    sub("function tick(){if(tgt){const k=still?1:.14;cam.x+=(tgt.x-cam.x)*k;cam.y+=(tgt.y-cam.y)*k;cam.s+=(tgt.s-cam.s)*k;"
        "if(Math.abs(tgt.x-cam.x)<.3&&Math.abs(tgt.y-cam.y)<.3&&Math.abs(tgt.s-cam.s)<.002){cam={...tgt};tgt=null}}if(!$('v-net').hidden)draw();requestAnimationFrame(tick)}",
        "function tick(){camStep();if(!$('v-net').hidden&&!document.hidden)draw();requestAnimationFrame(tick)}")
    sub("cv.addEventListener('wheel',e=>{e.preventDefault();tgt=null;const [wx,wy]=toWorld(e.offsetX,e.offsetY);const k=Math.exp(-e.deltaY*.0016);"
        "cam.s=Math.max(.12,Math.min(4,cam.s*k));cam.x=wx-(e.offsetX-W/2)/cam.s;cam.y=wy-(e.offsetY-H/2)/cam.s},{passive:false});",
        "cv.addEventListener('wheel',e=>{e.preventDefault();camWheel(e.offsetX,e.offsetY,Math.exp(-e.deltaY*(e.deltaMode===1?.05:.0016)))},{passive:false});")
    sub("cv.addEventListener('keydown',e=>{const st=40/cam.s;if(e.key==='ArrowLeft')cam.x-=st;else if(e.key==='ArrowRight')cam.x+=st;else if(e.key==='ArrowUp')cam.y-=st;"
        "else if(e.key==='ArrowDown')cam.y+=st;else if(e.key==='+'||e.key==='=')cam.s=Math.min(4,cam.s*1.2);else if(e.key==='-')cam.s=Math.max(.12,cam.s/1.2);else return;e.preventDefault()});",
        "cv.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(camKey(e.key))e.preventDefault()});")
    sub("tgt=null;moved=0;if(pts.size===1)drag=[e.offsetX,e.offsetY,cam.x,cam.y];if(pts.size===2){const v=[...pts.values()];pinch=Math.hypot(v[0][0]-v[1][0],v[0][1]-v[1][1])/cam.s;drag=null}",
        "tgt=null;camGrab(e);moved=0;if(pts.size===1)drag=[e.offsetX,e.offsetY,cam.x,cam.y];"
        "if(pts.size===2){const v=[...pts.values()];pinch=Math.hypot(v[0][0]-v[1][0],v[0][1]-v[1][1])/cam.s;PW=toWorld((v[0][0]+v[1][0])/2,(v[0][1]+v[1][1])/2);drag=null}")
    # two fingers zoom about the point between them, and carry the map with them
    sub("cam.s=Math.max(.12,Math.min(4,Math.hypot(v[0][0]-v[1][0],v[0][1]-v[1][1])/pinch));moved=9;return}",
        "cam.s=camS(Math.hypot(v[0][0]-v[1][0],v[0][1]-v[1][1])/pinch);if(PW){cam.x=PW[0]-((v[0][0]+v[1][0])/2-W/2)/cam.s;cam.y=PW[1]-((v[0][1]+v[1][1])/2-H/2)/cam.s}moved=9;return}")
    sub("moved=Math.max(moved,Math.abs(dx)+Math.abs(dy));cam.x=drag[2]-dx/cam.s;cam.y=drag[3]-dy/cam.s;return}",
        "moved=Math.max(moved,Math.abs(dx)+Math.abs(dy));cam.x=drag[2]-dx/cam.s;cam.y=drag[3]-dy/cam.s;camDragV(e.offsetX,e.offsetY);return}")
    sub("if(pts.size<2)pinch=0;cv.style.cursor='grab';if(was===1&&moved<6){const h=hit(e.offsetX,e.offsetY);",
        "if(pts.size<2)pinch=0;cv.style.cursor='grab';camThrow(was===1&&drag?moved:0);if(was===1&&moved<6&&camTap(e)){drag=null;return}if(was===1&&moved<6){const h=hit(e.offsetX,e.offsetY);")
    sub("cv.addEventListener('pointercancel',e=>{pts.delete(e.pointerId);drag=null;pinch=0});", "cv.addEventListener('pointercancel',e=>{pts.delete(e.pointerId);drag=null;pinch=0;VX=VY=0});")
    sub("$('zin').addEventListener('click',()=>{tgt={x:cam.x,y:cam.y,s:Math.min(4,cam.s*1.4)}});", "$('zin').addEventListener('click',()=>{tgt={x:cam.x,y:cam.y,s:cam.s*1.4}});")
    sub("$('zout').addEventListener('click',()=>{tgt={x:cam.x,y:cam.y,s:Math.max(.12,cam.s/1.4)}});", "$('zout').addEventListener('click',()=>{tgt={x:cam.x,y:cam.y,s:cam.s/1.4}});")

    # ---- depth: the page's own projection becomes the one projection (prj in NET_JS), and every star passes its depth ----
    sub("const toScr=(x,y)=>[W/2+(x-cam.x)*cam.s,H/2+(y-cam.y)*cam.s];", "const toScr=(x,y,z)=>prj(x,y,z||0);")
    sub("nodes.forEach(n=>{const [x,y]=toScr(n.x,n.y);if(x<-40", "nodes.forEach(n=>{const [x,y]=toScr(n.x,n.y,n._z);if(x<-40")
    sub("nodes.forEach(n=>{const [x,y]=toScr(n.x,n.y),d=(x-sx)**2+(y-sy)**2;", "nodes.forEach(n=>{const [x,y]=toScr(n.x,n.y,n._z),d=(x-sx)**2+(y-sy)**2;")
    sub("function edgePath(c,p){const [x1,y1]=toScr(c.x,c.y),[x2,y2]=toScr(p.x,p.y);const mr=(c.r+p.r)/2,[cx1,cy1]=toScr(mr*Math.cos(c.ang),mr*Math.sin(c.ang)),[cx2,cy2]=toScr(mr*Math.cos(p.ang),mr*Math.sin(p.ang));",
        "function edgePath(c,p){const zc=c._z||0,zp=p._z||0,zm=(zc+zp)/2,[x1,y1]=toScr(c.x,c.y,zc),[x2,y2]=toScr(p.x,p.y,zp);const kk=c.k1>c.k0,mr=kk?p.r:(c.r+p.r)/2,m1=kk?c.r+(p.r-c.r)*1.2:mr,[cx1,cy1]=toScr(m1*Math.cos(c.ang),m1*Math.sin(c.ang),zm),[cx2,cy2]=toScr(mr*Math.cos(p.ang),mr*Math.sin(p.ang),zm);")
    # each generation ring lies at its generation's depth
    sub("const rr=RAD(g)*cam.s;if(rr<12)continue;cx.beginPath();cx.arc(ox,oy,rr,0,7);",
        "const gz=GZ(g),pz=1-PK*gz*DZ,rr=RAD(g)*cam.s*pz,rx=W/2+(ox-W/2)*pz+TX*gz,ry=H/2+(oy-H/2)*pz+TY*gz;if(rr<12)continue;cx.beginPath();cx.arc(rx,ry,rr,0,7);")

    # ---- side panel: the living get the small dot and "Born 1962" ----
    sub("</div><h2>${esc(p.name)}</h2>`;\n  if(yrs(p)||p.bp)h+=`<div class=\"years\">${esc(yrs(p))}${p.bp?`<span style=\"color:var(--mut)\">${yrs(p)?', ':''}${esc(p.bp)}</span>`:''}</div>`;",
        "</div><h2${" + LIVING.format("p") + "?' class=\"fp-liv\"':''}>${esc(p.name)}</h2>`;\n"
        "  const YR=" + LIVING.format("p") + "?(p.b?'Born '+p.b:''):yrs(p);\n"
        "  if(YR||p.bp)h+=`<div class=\"years\">${esc(YR)}${p.bp?`<span style=\"color:var(--mut)\">${YR?', ':''}${esc(p.bp)}</span>`:''}</div>`;")
    # the hover label says how they are related to whoever is looking
    sub("tip.innerHTML=esc(who.name)+`<small>${esc(h.k?(h.k.rel||''):yrs(who))}</small>`;","tip.innerHTML=esc(who.name)+`<small>${esc(h.k?(POV.kinLine(h.k)||''):yrs(who))}</small>`;")
    # the way from you sits under the relationship, where the eye already is
    sub("<div class=\"chips\">${n?`<button class=\"chip go\" data-go=\"${k.near}\">Go to ${esc(short(n.name,26))}</button>`:''}</div>`;box.scrollTop=0;bind(box)}",
        "${FPHOOK('kinMore',k)}`;box.scrollTop=0;bind(box)}")
    sub("function showKin(k){const box=$('dossier'),n=P.get(k.near);",
        "function showKin(k){const box=$('dossier'),n=P.get(k.near),LV=" + LIVING.format("k") + ";")
    sub("<h2>${esc(k.name)}</h2>${k.b||k.d?`<div class=\"years\">${k.b||'?'}${k.d?' to '+k.d:''}</div>`:''}",
        "<h2${LV?' class=\"fp-liv\"':''}>${esc(k.name)}</h2>${k.b||k.d?`<div class=\"years\">${LV?'Born '+k.b:(k.b||'?')+(k.d?' to '+k.d:'')}</div>`:''}")
    sub("<div class=\"rank\">${esc(k.rel||'')}</div>","<div class=\"rank\">${esc(k.rel||'')}</div>${FPHOOK('kinTrail',k)}")
    # a long hover label stays inside the map
    sub("tip.style.left=Math.min(W-220,e.offsetX+14)+'px'","tip.style.left=Math.max(4,Math.min(W-tip.offsetWidth-8,e.offsetX+14))+'px'")
    # direct ancestors carry the same links as everyone else: profile, how we are related, add or correct, share card, copy link
    sub("if(Voice.canSpeak())L+=`<button class=\"chip\" data-read=\"1\">Read aloud</button>`;\n  L+='</div>';",
        "if(Voice.canSpeak())L+=`<button class=\"chip\" data-read=\"1\">Read aloud</button>`;\n  L+='</div>';L+=FPHOOK('ancMore',a);")
    # card hooks reach the shared card module only once it exists; the map draws its first card before that
    sub("function dossier(){", "function FPHOOK(f,x){try{return FPStyle[f]?FPStyle[f](x):''}catch(e){return''}}\nfunction dossier(){")

    # ---- relatives whose name is not known yet (hid): an open ring and "Name not yet known", never a stand-in name ----
    sub("v._tx=short(p.name,t<=1?40:24)", "v._tx=short(p.hid?POV.shown(p):p.name,t<=1?40:24)")
    sub("if((s.pl||self)&&t>.5){if(hv||self||!spr(", "if(k.hid&&!self){cx.strokeStyle=cx.fillStyle;cx.lineWidth=1.2;cx.stroke()}else if((s.pl||self)&&t>.5){if(hv||self||!spr(")
    sub("<h2${LV?' class=\"fp-liv\"':''}>${esc(k.name)}</h2>", "<h2${LV?' class=\"fp-liv\"':''}>${esc(POV.shown(k))}</h2>")
    sub("tip.innerHTML=esc(who.name)+", "tip.innerHTML=esc(who.hid?POV.shown(who):who.name)+")
    return h
