"""Quiet refinements to the Constellation star map and its side panel:
the living breathe, family names run along their lines, relatives get stars of their own.

    import starmap; h = starmap.apply(h)

Exact-string replacements only. Each asserts how many times its target occurs,
so a change to the explorer page fails here loudly instead of silently.
The targets do not overlap the ones build_portal.py rewrites, so the order of the two does not matter.
"""

LIVING = "!{0}.d&&({0}.liv||({0}.b&&{0}.b>1935))"  # the same test as FPStyle.alive, written inline


# Added inside the network module, just before build(). Plain script, no template literals.
NET_JS = r"""  // ---- surname runs and relatives' branches (starmap.py) ----
  let SN=null,SNsel=null,SNbase=1,SNfit=1,SNkey='',KL=[],KB=[],KC=null;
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
  function fitS(){const k=W+'x'+H+'x'+nodes.length;if(k!==SNkey){SNkey=k;SNfit=fit().s||1;SNbase=Math.min(1,Math.max(SNfit*2.2,.62))}return SNfit}
  function snDraw(){
    if(!SN)snBuild();fitS();const z=cam.s/SNbase;if(z<=1.35||!SN.length)return;
    const placed=KB.slice();if(SNsel)placed.push(SNsel);let count=0;const LS=1.2,OFF=6;
    cx.textAlign='left';cx.textBaseline='alphabetic';
    for(const r of SN){if(count>=40)break;const L=r.ch.length,thr=L>=5?1.35:L>=3?1.9:2.8;if(z<=thr)break;
      const al=Math.min(1,(z-thr)/(thr*.14)),S=[];let near=false;
      for(let i=0;i<L;i++){const n=r.ch[i],q=toScr(n.x,n.y);q[2]=q[0]>-160&&q[0]<W+160&&q[1]>-160&&q[1]<H+160;if(q[2])near=true;S.push(q)}
      if(!near)continue;
      // the line from the top ancestor down, sampled along the same curves the edges draw
      const px=[S[0][0]],py=[S[0][1]],cum=[0],nc=[0];
      const add=(x,y)=>{const j=px.length-1;cum.push(cum[j]+Math.hypot(x-px[j],y-py[j]));px.push(x);py.push(y)};
      for(let i=0;i<L-1;i++){if(S[i][2]||S[i+1][2]){const e=edgePath(r.ch[i+1],r.ch[i]);for(let t=7;t>=0;t--){const b=bez(e,t/8);add(b[0],b[1])}}else add(S[i+1][0],S[i+1][1]);nc.push(cum[cum.length-1])}
      // the stretch of it that is on screen
      let s0=-1,s1=-1;for(let j=0;j<px.length;j++)if(px[j]>=8&&px[j]<=W-8&&py[j]>=8&&py[j]<=H-8){if(s0<0)s0=cum[j];s1=cum[j]}
      if(s0<0)continue;
      const fs=L>=5?13:L>=3?12:11,font='500 '+fs+"px 'Fraunces', Georgia, serif";cx.font=font;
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
      cx.fillStyle=nodeCol(r.ch[1].p);cx.globalAlpha=.55*al;
      G.forEach(q=>{const c=Math.cos(q[3]),s=Math.sin(q[3]);cx.setTransform(dpr*c,dpr*s,-dpr*s,dpr*c,dpr*q[1],dpr*q[2]);cx.fillText(q[0],-q[4]/2,-OFF)});
      cx.setTransform(dpr,0,0,dpr,0,0)}
    cx.globalAlpha=1}
  // ---- relatives: brothers and sisters beside their main-line sibling, their descendants one level further out ----
  const kinOk=k=>Array.isArray(k.pos)&&N.has(k.pos[0])&&k.pos[1]>=1;
  const kinSelf=()=>{try{return typeof POV!=='undefined'&&POV.self?POV.self():-1}catch(e){return -1}};
  const kinHomeA=()=>{try{const a=typeof POV!=='undefined'&&POV.home?POV.home():1;return N.has(a)?a:1}catch(e){return 1}};
  function kinPlace(){KC=null;const by=new Map(),SEP='\u0001';
    D.kin.forEach(k=>{if(!kinOk(k))return;const c=k.pos[0];if(!by.has(c))by.set(c,[]);by.get(c).push({k,g:k.pos[1],ln:Array.isArray(k.ln)?k.ln:[],ch:[],w:1})});
    by.forEach((items,c)=>{const n=N.get(c),idx=new Map(),roots=[];
      items.forEach(it=>{const q=it.ln.length===it.g?it.ln.join(SEP):it.g===1?it.k.name:null;if(q!==null&&!idx.has(q))idx.set(q,it)});
      items.forEach(it=>{let par=null;if(it.g>1&&it.ln.length===it.g)for(let j=it.g-1;j>=1&&!par;j--){const q=idx.get(it.ln.slice(0,j).join(SEP));if(q&&q!==it&&q.g<it.g)par=q}
        if(par)par.ch.push(it);else roots.push(it)});
      // each branch takes room in proportion to the people at its tips
      const yr=a=>a.k.b||9999,wt=it=>{it.ch.sort((a,b)=>yr(a)-yr(b));let s=0;it.ch.forEach(q=>{s+=wt(q)});return it.w=Math.max(1,s)};
      roots.sort((a,b)=>(a.g-b.g)||(yr(a)-yr(b)));let tot=0;roots.forEach(q=>{tot+=wt(q)});
      const gap=RAD(n.g+1)-RAD(n.g),step=Math.max(26,gap*.42),side=c===1||c%2?1:-1;
      let r0=c===1?46:n.r,span,start;
      if(c===1){const seam=N.has(2)?2*N.get(2).ang+Math.PI/2:N.has(3)?N.get(3).ang+Math.PI:Math.PI/2;span=Math.min(tot*17/r0,2.2);start=seam-span/2}
      else{span=Math.min(tot*15/r0,1.1);start=n.ang+side*20/r0;
        // when the ring beside this person is already taken, the fan sits just inside it
        let hit=false,A=start;roots.forEach(q=>{const d=side*span*q.w/tot,a=A+d/2,x=r0*Math.cos(a),y=r0*Math.sin(a);A+=d;if(nodes.some(m=>(m.x-x)**2+(m.y-y)**2<196))hit=true});
        if(hit)r0=n.r-(n.r-RAD(n.g-1))*.34}
      const pn=N.get(c*2)||N.get(c*2+1)||n;
      const put=(it,a0,a1,par)=>{const a=(a0+a1)/2;let rr=r0+(it.g-1)*step,x,y,t=0;do{x=rr*Math.cos(a);y=rr*Math.sin(a);rr+=14}while(t++<6&&(nodes.some(m=>(m.x-x)**2+(m.y-y)**2<144)||sats.some(m=>m.pl&&(m.x-x)**2+(m.y-y)**2<100)));
        const s={k:it.k,n:N.get(it.k.near)||n,x,y,pl:1,c:n,par,pn:par?null:pn,G:n.g-(it.g-1),ch:[]};if(par)par.ch.push(s);sats.push(s);
        let A=a0;it.ch.forEach(q=>{const d=(a1-a0)*q.w/it.w;put(q,A,A+d,s);A+=d})};
      let A=start;roots.forEach(q=>{const d=side*span*q.w/tot;put(q,A,A+d,null);A+=d})})}
  // how many steps each relative is from the viewer (up to four), and the viewer's own generation
  function kinNear(){const i=kinSelf(),h=kinHomeA(),key=i+':'+h;if(KC&&KC.key===key)return KC;
    const mk=i>=0?D.kin[i]:null,me=mk?sats.find(s=>s.k===mk):null,KA=new Map();
    const up=s=>s.par?[s.par]:s.pn===s.c?[s.c.a]:[s.c.a*2,s.c.a*2+1].filter(a=>N.has(a));
    sats.forEach(s=>{if(s.pl&&!s.par)up(s).forEach(a=>{if(!KA.has(a))KA.set(a,[]);KA.get(a).push(s)})});
    const d=new Map(),from=me&&me.pl?me:h;d.set(from,0);let q=[from];
    for(let t=1;t<=4&&q.length;t++){const nx=[];q.forEach(v=>{const nb=typeof v==='number'?[v*2,v*2+1,v>1?Math.floor(v/2):0].filter(a=>N.has(a)).concat(KA.get(v)||[]):up(v).concat(v.ch);
      nb.forEach(w=>{if(!d.has(w)){d.set(w,t);nx.push(w)}})});q=nx}
    return KC={key,d,me:mk,G:me&&me.pl?me.G:gen(h)}}
  function kinDraw(age0){KL=[];KB=[];if(!sats.length)return;const K=kinNear(),zf=cam.s/fitS(),cl=Math.max(.55,Math.min(cam.s,1.5)),now=performance.now();
    sats.forEach(s=>{if(s.pl?age0<s.c.g*85+160:cam.s<=.55)return;
      const k=s.k,self=k===K.me,[x,y]=toScr(s.x,s.y),q=s.pl?(s.par||s.pn):s.n,[px,py]=toScr(q.x,q.y),off=x<-10||x>W+10||y<-10||y>H+10;
      if(off&&(!s.pl||px<0||px>W||py<0||py>H))return;
      // a thin line to the parent: fainter than the ancestors' lines, in the family colour
      cx.beginPath();cx.moveTo(px,py);cx.lineTo(x,y);
      if(s.pl){cx.strokeStyle=nodeCol(s.c.p);cx.globalAlpha=.3;cx.lineWidth=.8}else{cx.strokeStyle='rgba(154,171,203,.18)';cx.lineWidth=.6}
      cx.stroke();cx.globalAlpha=1;if(off)return;
      const lv=@LIVK@,hv=hover&&hover.k===k,sr=self?13*cl:s.pl?Math.max(2.4,.7*Math.max(3.2,8.5-s.c.g*.45)*cl):Math.max(1.6,2.2*Math.min(cam.s,1.6));
      cx.beginPath();cx.arc(x,y,sr*(lv&&!still?1+.08*Math.sin(now/637+s.x):1),0,7);
      cx.fillStyle=hv?'#f5c451':self?nodeCol(s.c.p):s.pl?'rgba(214,224,244,.92)':'rgba(200,214,240,.75)';
      if(s.pl||self){cx.shadowColor=cx.fillStyle;cx.shadowBlur=self?14:5;cx.fill();cx.shadowBlur=0}else cx.fill();
      if(lv&&still){cx.beginPath();cx.arc(x,y,sr+2,0,7);cx.strokeStyle='rgba(200,214,240,.4)';cx.lineWidth=.7;cx.stroke()}
      if(self){cx.beginPath();cx.arc(x,y,sr+4,0,7);cx.strokeStyle='#f5c451';cx.lineWidth=2.2;cx.stroke()}
      const dd=K.d.get(s),close=dd!==undefined&&dd<=2;
      if(self||(s.pl&&zf>(close?1.0:3.2)))KL.push([s,x,y,sr,self?2:close?1:0])})}
  // relatives' names: the viewer always, close family first, never over a name already placed
  function kinLabels(boxes){if(!KL.length)return;KL.sort((a,b)=>b[4]-a[4]);cx.textAlign='left';cx.textBaseline='middle';
    KL.forEach(([s,x,y,r,rank])=>{const self=rank===2,fs=self?13:10.5;cx.font=(self?600:500)+' '+fs+'px Geist, sans-serif';const t=short(s.k.name,self?40:22),w=cx.measureText(t).width;
      const lx=s.x<-20?x-r-5-w:x+r+5,b=[lx-2,y-fs*.7,lx+w+2,y+fs*.7];if(!self&&boxes.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]))return;boxes.push(b);KB.push(b);
      cx.lineWidth=3;cx.strokeStyle='rgba(5,9,20,.9)';cx.strokeText(t,lx,y);cx.fillStyle=self?'#e9effc':'#a9b7d6';cx.fillText(t,lx,y)})}
  function focusKin(i){const s=sats.find(q=>q.k===D.kin[i]);if(!s)return false;tgt={x:s.x,y:s.y,s:Math.max(cam.s,1.1)};return true}
  function kinHome(){const go=()=>{const i=kinSelf();if(i>=0)focusKin(i)};go();setTimeout(go,0);
    document.addEventListener('click',e=>{if(e.target&&e.target.closest&&e.target.closest('#zme'))setTimeout(go,0)},true)}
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
    # relatives with a place of their own leave the old spiral around their nearest ancestor
    sub("const byNear={};D.kin.forEach(k=>{if(N.has(k.near))",
        "const byNear={};D.kin.forEach(k=>{if(kinOk(k))return;if(N.has(k.near))")
    sub("sats.push({k,n,x:n.x+rr*Math.cos(t),y:n.y+rr*Math.sin(t)})})}\n  }\n",
        "sats.push({k,n,x:n.x+rr*Math.cos(t),y:n.y+rr*Math.sin(t)})})}\n    kinPlace();\n  }\n")
    # clicking and hovering use the new places; placed relatives answer at every zoom
    sub("if(cam.s>.55)sats.forEach(s=>{const [x,y]=toScr(s.x,s.y),d=(x-sx)**2+(y-sy)**2;if(d<Math.min(bd,90)){bd=d;best={n:s.n,k:s.k}}});",
        "sats.forEach(s=>{if(!s.pl&&cam.s<=.55)return;const [x,y]=toScr(s.x,s.y),d=(x-sx)**2+(y-sy)**2;if(d<Math.min(bd,s.pl?170:90)){bd=d;best={n:s.n,k:s.k}}});")
    # a viewer who is a relative starts centred on their own star, and "Me" returns there
    sub("pulses.push(spawn());setLit();requestAnimationFrame(tick)}",
        "pulses.push(spawn());setLit();kinHome();requestAnimationFrame(tick)}")
    sub("return{init,resize,flyTo,setLit,N}\n})();", "return{init,resize,flyTo,setLit,N,focusKin}\n})();")

    # ---- family names run along their own lines; the four floating quarter labels go ----
    sub("if(cam.s<.5){cx.save();cx.font='600 13px Geist, sans-serif';cx.textAlign='center';cx.textBaseline='middle';"
        "[4,5,6,7].forEach(qa=>{const n=N.get(qa);if(!n)return;let rr=0,sx=0,sy=0,c=0;"
        "nodes.forEach(m=>{if(quarter(m.a)===qa){rr=Math.max(rr,m.r);sx+=Math.cos(m.ang);sy+=Math.sin(m.ang);c++}});"
        "const ang=Math.atan2(sy,sx);const [x,y]=toScr((rr+70)*Math.cos(ang),(rr+70)*Math.sin(ang));"
        "cx.fillStyle=css(QUART[qa][2]);cx.globalAlpha=.85;"
        "cx.fillText(QUART[qa][0].toUpperCase(),Math.max(70,Math.min(W-70,x)),Math.max(54,Math.min(H-34,y)))});cx.restore()}",
        "SNsel=null;")
    sub("  function build(){N.clear();", NET_JS.replace("@LIVK@", LIVING.format("k")) + "  function build(){SN=null;N.clear();")
    # the selected person's label keeps its space; relatives' labels and surnames are drawn last
    sub("return;boxes.push(b);\n", "return;boxes.push(b);if(n.a===sel)SNsel=b;\n")
    sub("\n  }\n  function tick(){", "\n    kinLabels(boxes);snDraw();\n  }\n  function tick(){")

    # ---- ancestors: depth by generation, breathing for the living ----
    # dz: 1.0 for the first three generations, easing to .72 by the tenth; never under 2.6 before zoom.
    # rd is the drawn radius; r stays steady so rings, labels and hit testing do not move.
    sub("let r=(n.a===1?13:Math.max(3.2,8.5-n.g*.45))*Math.max(.55,Math.min(cam.s,1.5))",
        "const dz=n.g<=3||p.ph?1:Math.max(.72,1-(n.g-3)*.04),lv=" + LIVING.format("p") + ",br=lv&&!still?Math.sin(performance.now()/637+n.a):0;"
        "let r=(n.a===1?13:Math.max(2.6,Math.max(3.2,8.5-n.g*.45)*dz))*Math.max(.55,Math.min(cam.s,1.5))")
    # placeholders become an open ring: stroke only, half strength
    sub("cx.beginPath();cx.arc(x,y,r,0,7);if(p.ph||p.likely){cx.fillStyle='#0a1222';cx.fill();cx.strokeStyle=col;cx.lineWidth=1.3;cx.stroke()}"
        "else{cx.shadowColor=col;cx.shadowBlur=on?20:9;cx.fillStyle=col;cx.fill();cx.shadowBlur=0}",
        "cx.beginPath();cx.arc(x,y,r*(1+.06*br),0,7);"
        "if(p.ph){cx.globalAlpha=.5;cx.strokeStyle=col;cx.lineWidth=1.3;cx.stroke();cx.globalAlpha=1}"
        "else if(p.likely){cx.fillStyle='#0a1222';cx.fill();cx.strokeStyle=col;cx.lineWidth=1.3;cx.stroke()}"
        "else{cx.shadowColor=col;cx.shadowBlur=(on?20:9)*(1+.15*br);cx.fillStyle=col;cx.fill();cx.shadowBlur=0}"
        "if(lv&&still){cx.beginPath();cx.arc(x,y,r+2.5,0,7);cx.globalAlpha=.45;cx.strokeStyle=col;cx.lineWidth=.8;cx.stroke();cx.globalAlpha=1}")
    # names of older generations sit a little further back (the dark outline keeps full strength)
    sub("cx.strokeText(t,lx,ly);cx.fillStyle=on?'#f5c451':n.g<=2?'#e9effc':'#b9c7e4';cx.fillText(t,lx,ly)});",
        "cx.strokeText(t,lx,ly);cx.fillStyle=on?'#f5c451':n.g<=2?'#e9effc':'#b9c7e4';"
        "cx.globalAlpha=on||n.g<=3?1:Math.max(.6,1-(n.g-3)*.057);cx.fillText(t,lx,ly);cx.globalAlpha=1});")

    # ---- side panel: the living get the small dot and "Born 1962" ----
    sub("</div><h2>${esc(p.name)}</h2>`;\n  if(yrs(p)||p.bp)h+=`<div class=\"years\">${esc(yrs(p))}${p.bp?`<span style=\"color:var(--mut)\">${yrs(p)?', ':''}${esc(p.bp)}</span>`:''}</div>`;",
        "</div><h2${" + LIVING.format("p") + "?' class=\"fp-liv\"':''}>${esc(p.name)}</h2>`;\n"
        "  const YR=" + LIVING.format("p") + "?(p.b?'Born '+p.b:''):yrs(p);\n"
        "  if(YR||p.bp)h+=`<div class=\"years\">${esc(YR)}${p.bp?`<span style=\"color:var(--mut)\">${YR?', ':''}${esc(p.bp)}</span>`:''}</div>`;")
    sub("function showKin(k){const box=$('dossier'),n=P.get(k.near);",
        "function showKin(k){const box=$('dossier'),n=P.get(k.near),LV=" + LIVING.format("k") + ";")
    sub("<h2>${esc(k.name)}</h2>${k.b||k.d?`<div class=\"years\">${k.b||'?'}${k.d?' to '+k.d:''}</div>`:''}",
        "<h2${LV?' class=\"fp-liv\"':''}>${esc(k.name)}</h2>${k.b||k.d?`<div class=\"years\">${LV?'Born '+k.b:(k.b||'?')+(k.d?' to '+k.d:'')}</div>`:''}")
    return h
