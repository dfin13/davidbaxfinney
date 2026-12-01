/* Share card: one image that says how two people are related, with the proof drawn under it.
   Opened from the "How are two people related?" dialog. Needs esc, el, T and POV from the page. */
const FPCard=(()=>{
  const FORMATS={portrait:[1080,1350,()=>T('Portrait','Portrait')],square:[1080,1080,()=>T('Square','Carré')],wide:[1200,630,()=>T('Wide','Large')]};
  const LOOKS={
    ink:{name:()=>T('Ink','Encre'),bg:'#14233B',fg:'#F7F5EF',accent:'#E9BD5B',line:'#6F829C',soft:'#B4C0CF'},
    paper:{name:()=>T('Paper','Papier'),bg:'#F7F5EF',fg:'#14233B',accent:'#A9781F',line:'#8E9AA8',soft:'#55677A'},
    chart:{name:()=>T('Chart','Carte'),bg:'#EFE3C8',fg:'#3B2A1A',accent:'#9C3B24',line:'#8C7658',soft:'#6B553C'}
  };
  const CSS=`.fp-dlg .sc-cv{display:block;width:auto;height:auto;max-width:100%;max-height:52vh;margin:12px auto 0;border:1px solid var(--d-hair)}
.fp-dlg .sc-opts{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.fp-dlg .sc-opts button{flex:1 1 auto;padding:9px 10px}
.fp-dlg .sc-opts button[aria-pressed="true"]{background:var(--d-main-bg);color:var(--d-main-fg);border-color:var(--d-main-bg)}
.fp-dlg .sc-status{margin:12px 0 0;min-height:1.45em}`;
  const slug=s=>String(s).split(' ')[0].normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'someone';
  const gens=n=>n===1?T('1 generation','1 génération'):n+' '+T('generations','générations');
  /* the Chart look has its own face, when the page has loaded it */
  const fell=()=>{try{return [...document.fonts].some(f=>/IM Fell English/.test(f.family))&&document.fonts.check('40px "IM Fell English"')}catch(e){return false}};

  /* ---------- the drawing ---------- */
  function draw(cv,r,nameA,nameB,format,lookId){
    const [W,H]=FORMATS[format],L=LOOKS[lookId],wide=W>H*1.4,ctx=cv.getContext('2d');
    cv.width=W;cv.height=H;
    const old=lookId==='chart'&&fell();
    const serif=(px,w)=>`${w||500} ${px}px ${old?'"IM Fell English", ':''}Fraunces, Georgia, serif`;
    const sans=(px,w)=>`${w||400} ${px}px Geist, system-ui, sans-serif`;
    const setF=(font,ls)=>{ctx.font=font;if('letterSpacing' in ctx)ctx.letterSpacing=(ls||0)+'px'};
    const wid=t=>ctx.measureText(t).width;
    const clip=(t,maxW)=>{if(wid(t)<=maxW)return t;let s=t;while(s.length>1&&wid(s+'…')>maxW)s=s.slice(0,-1);return s.trim()+'…'};
    /* shrink first, then cut short; leaves the font set at the size that was used */
    const fit=(t,maxW,font,px)=>{for(let z=px;z>=px*.72;z--){setF(font(z));if(wid(t)<=maxW)return t}return clip(t,maxW)};
    const wrap=(t,maxW)=>{const out=[];let cur='';t.split(/\s+/).forEach(w=>{const next=cur?cur+' '+w:w;if(cur&&wid(next)>maxW){out.push(cur);cur=w}else cur=next});if(cur)out.push(cur);return out};
    const vline=(x,y1,y2)=>ctx.fillRect(Math.round(x)-1,Math.round(y1),2,Math.round(y2)-Math.round(y1));
    const hline=(x1,x2,y)=>ctx.fillRect(Math.round(x1),Math.round(y)-1,Math.round(x2)-Math.round(x1),2);

    /* the grid: one margin, a wordmark line, a statement block, a proof block, a foot */
    const mx=Math.round(W*.09),my=wide?Math.round(H*.11):mx,small=Math.round(Math.min(W,1080)*.021),wm=Math.round(small*1.3);
    const footY=H-my-Math.round(small*2.3),sTop=my+wm+Math.round(H*.05);
    const dTop=wide?my:Math.round(H*(H>W?.5:.49)),dBot=footY-Math.round(small*1.5);
    const sW=wide?Math.round(W*.5)-mx-24:W-2*mx,sH=(wide?dBot:dTop-Math.round(H*.03))-sTop;
    const dX=wide?Math.round(W*.52):mx,dW=W-mx-dX;

    ctx.fillStyle=L.bg;ctx.fillRect(0,0,W,H);
    ctx.textBaseline='alphabetic';ctx.textAlign='left';
    if(lookId==='chart'){ctx.strokeStyle=L.line;ctx.lineWidth=2;ctx.strokeRect(28,28,W-56,H-56);ctx.strokeRect(36,36,W-72,H-72)}

    /* 1. wordmark */
    ctx.fillStyle=L.fg;setF(serif(wm,500));{const y=my+Math.round(wm*.8),w1=ctx.measureText('Family').width,r=wm*.075,x=mx+w1+r*2.4; /* the colon is two gold dots */
      ctx.fillText('Family',mx,y);const keep=ctx.fillStyle;ctx.fillStyle='#D9A441';[y-wm*.1,y-wm*.46].forEach(cy=>{ctx.beginPath();ctx.arc(x,cy,r,0,7);ctx.fill()});ctx.fillStyle=keep;ctx.fillText('Explained',x+r*3.2,y)}

    /* 2. the statement: B, then "is A's", then the relationship in the accent */
    const mid=T('is '+nameA+'’s','est, pour '+nameA+',');
    const parts=[[nameB,L.fg],[mid,L.fg],[r.label,L.accent]],LH=1.07,tight=old?0:-.022;
    const lay=s=>{setF(serif(s,500),s*tight);const lines=[];let ok=true;
      parts.forEach(([t,c])=>wrap(t,sW).forEach(l=>{lines.push([l,c]);if(wid(l)>sW)ok=false}));
      return{lines,ok:ok&&lines.length<=4&&lines.length*s*LH<=sH}};
    const sMax=Math.round(wide?W*.057:W*.088),sMin=Math.round(sMax*.42);
    let s=sMax,st=lay(s);
    while(!st.ok&&s>sMin){s-=2;st=lay(s)}
    if(st.lines.length>4){st.lines=st.lines.slice(0,4);st.lines[3][0]+='…'}
    st.lines.forEach(([t,c],i)=>{ctx.fillStyle=c;ctx.fillText(clip(t,sW),mx,sTop+Math.round(s*.8+i*s*LH))});

    /* 3. the proof: the shared ancestor in a ruled box, a column of names down to each person */
    if(r.top){
      const cut=l=>l.length>5?[l[0],l[1],null,l[l.length-2],l[l.length-1]]:l;
      const left=cut(r.left.slice().reverse()),right=cut(r.right.slice().reverse());
      const cols=left.length&&right.length?[left,right]:[left.length?left:right];
      const n=Math.max(...cols.map(c=>c.length)),h=dBot-dTop;
      const rowH=Math.min(Math.round(W*.034)/.44,h/(n+1.15)),fs=Math.round(rowH*.44),bh=Math.round(rowH*1.15);
      const y0=Math.round(wide?dTop+(h-bh-n*rowH)/2:dBot-bh-n*rowH),cx=dX+dW/2;
      const two=cols.length===2,cxs=two?[dX+dW*.25,dX+dW*.75]:[cx],cw=two?dW/2-24:dW*.86;
      ctx.textAlign='center';
      const top=fit(r.top,dW-fs*1.6,z=>serif(z,500),Math.round(fs*1.1)),bw=Math.round(Math.min(dW,wid(top)+fs*2.2)/2)*2;
      ctx.strokeStyle=L.line;ctx.lineWidth=2;ctx.strokeRect(Math.round(cx-bw/2),y0,bw,bh);
      ctx.fillStyle=L.fg;ctx.fillText(top,cx,y0+Math.round(bh/2+fs*.36));
      const bar=y0+bh+Math.round(rowH*.2);
      ctx.fillStyle=L.line;
      if(two&&n){vline(cx,y0+bh,bar);hline(cxs[0]-1,cxs[1]+1,bar)}
      cols.forEach((col,ci)=>col.forEach((name,i)=>{
        const y=y0+bh+i*rowH,x=cxs[ci],last=i===col.length-1;
        ctx.fillStyle=L.line;vline(x,i?y+rowH*.08:(two?bar:y),y+rowH*.42);
        if(name===null){ctx.fillStyle=L.soft;setF(sans(fs,400));ctx.fillText('…',x,y+rowH*.82);return}
        const t=fit(name,cw,z=>sans(z,last?600:400),fs);
        ctx.fillStyle=last?L.fg:L.soft;ctx.fillText(t,x,Math.round(y+rowH*.88));
      }));
      ctx.textAlign='left';
    }

    /* 4. the foot: a hairline and how far back the shared ancestor is */
    ctx.fillStyle=L.line;hline(mx,W-mx,footY);
    const a=r.left.length,b=r.right.length;
    if(r.top&&(a||b)){
      const text=!a||!b?T(gens(a||b)+' apart',gens(a||b)+' d’écart')
        :a===b?T(gens(a)+' back on each side',gens(a)+' de chaque côté')
        :T(gens(a)+' and '+gens(b)+' back',gens(a)+' et '+gens(b)+' jusqu’à l’ancêtre commun');
      ctx.fillStyle=L.soft;setF(sans(small,400));ctx.fillText(clip(text,W-2*mx),mx,H-my);
    }
    setF(sans(small,400));
  }

  /* ---------- the dialog ---------- */
  async function open(refA,refB){
    const r=POV.between(refA,refB);
    if(!r||r.same||r.none||!r.label){
      const no=POV.dialog('fp-card',T('Share card','Carte à partager'),`<h2>${T('Nothing to draw','Rien à dessiner')}</h2>
        <p>${r&&r.same?T('That is the same person, so there is no relationship to put on a card.','C’est la même personne : il n’y a pas de lien à mettre sur une carte.'):T('No blood tie is recorded between these two people, so there is no card to make yet.','Aucun lien de sang n’est connu entre ces deux personnes : pas encore de carte.')}</p>
        <div class="row"><button class="main sc-ok">${T('Close','Fermer')}</button></div>`);
      no.querySelector('.sc-ok').onclick=()=>no.close();no.querySelector('.sc-ok').focus({preventScroll:true});return no}
    const nameA=POV.nameOf(refA),nameB=POV.nameOf(refB);
    let format='portrait',look='ink',blob=null;
    const opts=(kind,map,cur,label)=>`<div class="sc-opts" role="group" aria-label="${label}">${Object.keys(map).map(k=>`<button data-${kind}="${k}" aria-pressed="${k===cur}">${esc(kind==='format'?map[k][2]()+' '+map[k][0]+'×'+map[k][1]:map[k].name())}</button>`).join('')}</div>`;
    const ov=POV.dialog('fp-card',T('Share card','Carte à partager'),`<h2>${T('Share card','Carte à partager')}</h2><style>${CSS}</style>
      <canvas class="sc-cv" role="img" aria-label="${esc(nameB+' '+T('is '+nameA+'’s','est, pour '+nameA+',')+' '+r.label)}"></canvas>
      ${opts('format',FORMATS,format,T('Format','Format'))}${opts('look',LOOKS,look,T('Look','Style'))}
      <div class="row"><button class="main sc-share" hidden>${T('Share','Partager')}</button><button class="sc-save">${T('Save image','Enregistrer l’image')}</button><button class="sc-copy" hidden>${T('Copy image','Copier l’image')}</button></div>
      <p class="sc-status" aria-live="polite"></p>`);
    const cv=ov.querySelector('.sc-cv'),status=ov.querySelector('.sc-status'),q=c=>ov.querySelector(c);
    const say=t=>{status.textContent=t};
    const fileName='family-explained-'+slug(nameA)+'-and-'+slug(nameB)+'.png';
    const toBlob=()=>new Promise(res=>cv.toBlob(res,'image/png'));
    /* the PNG is made after every draw, so a tap can share or copy it without waiting */
    const paint=()=>{if(!cv.isConnected)return;draw(cv,r,nameA,nameB,format,look);blob=null;toBlob().then(b=>{blob=b})};
    const png=async()=>blob||(blob=await toBlob());
    const fail=()=>say(T('That did not work on this device. Try Save image.','Cela n’a pas fonctionné sur cet appareil. Essayez d’enregistrer l’image.'));

    ov.querySelectorAll('.sc-opts button').forEach(b=>b.onclick=()=>{
      if(b.dataset.format)format=b.dataset.format;else look=b.dataset.look;
      b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
      say('');paint()});

    let canFiles=false,canCopy=false;
    try{canFiles=!!(navigator.share&&navigator.canShare&&navigator.canShare({files:[new File([new Blob(['x'],{type:'image/png'})],fileName,{type:'image/png'})]}))}catch(e){}
    try{canCopy=!!(navigator.clipboard&&navigator.clipboard.write&&window.ClipboardItem)}catch(e){}
    q('.sc-share').hidden=!canFiles;q('.sc-copy').hidden=!canCopy;
    if(!canFiles)q('.sc-save').classList.add('main');

    q('.sc-share').onclick=async()=>{
      try{const b=await png();await navigator.share({files:[new File([b],fileName,{type:'image/png'})],title:'Family: Explained'});say(T('Shared.','Partagé.'))}
      catch(e){if(e&&e.name==='AbortError')say(T('Sharing was cancelled.','Partage annulé.'));else fail()}};
    q('.sc-save').onclick=async()=>{
      try{const b=await png(),url=URL.createObjectURL(b),a=el('a',{href:url,download:fileName});
        document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);
        say(T('Image saved as ','Image enregistrée : ')+fileName)}
      catch(e){fail()}};
    q('.sc-copy').onclick=async()=>{
      try{await navigator.clipboard.write([new ClipboardItem({'image/png':blob||png()})]);say(T('Image copied. Paste it anywhere.','Image copiée. Collez-la où vous voulez.'))}
      catch(e){fail()}};

    try{await Promise.all([document.fonts.load('500 40px Fraunces'),document.fonts.load('400 20px Geist'),document.fonts.load('600 20px Geist'),document.fonts.load('40px "IM Fell English"')])}catch(e){}
    paint();
    try{document.fonts.ready.then(paint)}catch(e){}
    return ov;
  }
  return{open};
})();
