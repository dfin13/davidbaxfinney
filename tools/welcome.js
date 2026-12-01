/* Welcome: one calm panel, at most once per calendar day per device, for whoever signed in.
   Needs D, P, esc, el, T, FPStore, POV and FPShare from the page. */
const FPWelcome=(()=>{
  const KEY='fp.welcomed';
  const EN=['January','February','March','April','May','June','July','August','September','October','November','December'];
  const FR=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
  const CSS=`.fp-dlg .wl-hi{font:500 26px/1.2 Fraunces,Georgia,serif;margin:0 44px 8px 0;overflow-wrap:anywhere}
.fp-dlg .wl-s{border-top:1px solid var(--d-hair);margin-top:18px;padding-top:16px}
.fp-dlg .wl-s h3{margin:0 0 8px}
.fp-dlg .wl-s p{margin:0}
.fp-dlg .wl-ul{list-style:none;margin:0;padding:0;overflow-wrap:anywhere}
.fp-dlg .wl-ul li{padding:4px 0;color:var(--d-fg)}
.fp-dlg .wl-ul small{display:block;color:var(--d-mut);font-size:13px}
.fp-dlg .wl-tips li{color:var(--d-mut);font-size:15px}
.fp-dlg .wl-lk{border:0;background:none;padding:0 2px;margin-top:4px;color:var(--d-ok);text-decoration:underline;text-align:left}
.fp-dlg .wl-lk:hover{background:none;color:var(--d-fg)}
.fp-dlg .wl-s .row{margin-top:0}
@media(max-width:400px){.fp-dlg .wl-s .row button{flex:1 1 100%}}`;
  const today=now=>now.getFullYear()+'-'+(now.getMonth()+1)+'-'+now.getDate();

  /* birthdays this month of living relatives, then round anniversaries this year; four lines at most */
  function month(now){
    const y=now.getFullYear(),m=now.getMonth(),out=[];
    const today=new Date(y,m,now.getDate());
    D.kin.forEach(k=>{                       /* birthdays in the next 30 days */
      const hit=k.liv&&/Born (\d{1,2}) ([A-Z][a-z]+) (\d{4})\./.exec(k.note||''),mi=hit?EN.indexOf(hit[2]):-1;
      if(mi<0)return;
      let when=new Date(y,mi,+hit[1]);if(when<today)when=new Date(y+1,mi,+hit[1]);
      const days=Math.round((when-today)/864e5);
      if(days<=30)out.push({days,day:+hit[1],mi,name:k.name,age:when.getFullYear()-hit[3],line:POV.kinLine(k)});
    });
    out.sort((a,b)=>a.days-b.days);
    const rows=out.slice(0,2).map(o=>`<li>${T(`${esc(o.name)} turns ${o.age} on ${o.day} ${EN[o.mi]}`,
      `${esc(o.name)} fête ses ${o.age} ans le ${o.day===1?'1er':o.day} ${FR[o.mi]}`)}${o.line?`<small>${esc(o.line)}</small>`:''}</li>`);
    const round=[...(D.journeys||[]).map(j=>({what:j.label,year:j.year})),...(D.stories||[]).map(s=>({what:s.title,year:s.year}))]
      .map(e=>({what:e.what,n:y-e.year})).filter(e=>e.what&&e.n>=25&&e.n<=400&&e.n%25===0).sort((a,b)=>a.n-b.n);
    round.slice(0,1).forEach(e=>rows.push(`<li>${T(`${e.n} years since ${esc(e.what)}`,`${e.n} ans depuis ${esc(e.what)}`)}</li>`));
    return rows;
  }

  function open(force){
    if(!force){
      if(!POV.person||document.querySelector('.fp-dlg'))return;
      if(FPStore.get(KEY)===today(new Date()))return;
    }
    if(!document.getElementById('fp-wl-css')){const st=el('style',{id:'fp-wl-css'});st.textContent=CSS;document.head.appendChild(st)}
    const now=new Date(),first=(POV.person||'').trim().split(/\s+/)[0];
    const N=[...P.values()].filter(p=>p&&!p.ph&&p.name).length+D.kin.length;
    const rows=month(now);
    const home=POV.home(),branch=D.kin.filter(k=>k.pos&&k.pos[0]===home),y=branch.length,x=branch.filter(k=>k.b).length;
    const html=`<h2 class="wl-hi">${first?T(`Welcome, ${esc(first)}.`,`Bienvenue, ${esc(first)}.`):T('Welcome.','Bienvenue.')}</h2>
      <p>${T(`You are one of ${N} people here, and this is your family seen from where you stand.`,
        `Vous êtes l'une des ${N} personnes présentes ici, et voici votre famille vue de là où vous vous tenez.`)}</p>
      ${rows.length?`<div class="wl-s"><h3>${T('Coming up in the family','Bientôt dans la famille')}</h3><ul class="wl-ul">${rows.join('')}</ul></div>`:''}
      ${y>=3?`<div class="wl-s"><h3>${T('Your branch','Votre branche')}</h3>
        <p>${T(`We know the birth year of ${x} of ${y} people in your branch.`,`Nous connaissons l'année de naissance de ${x} des ${y} personnes de votre branche.`)}</p>
        ${x<y?`<button class="wl-lk wl-help">${T('Help fill in the rest','Aidez-nous à compléter le reste')}</button>`:''}</div>`:''}
      <div class="wl-s"><ul class="wl-ul wl-tips">
        <li>${T('Add your own side of the family too: anyone you add helps the next cousin find theirs.',
          'Ajoutez aussi votre côté de la famille : chaque personne ajoutée aide le prochain cousin à trouver les siens.')}</li>
      </ul></div>
      <div class="wl-s"><div class="row"><button class="main wl-go">${T('Show me my family','Voir ma famille')}</button>
        <button class="wl-me">${T('Fill in my profile','Compléter mon profil')}</button></div></div>`;
    const ov=POV.dialog('fp-welcome',T('Welcome','Bienvenue'),html);
    FPStore.set(KEY,today(now));
    const go=ov.querySelector('.wl-go'),help=ov.querySelector('.wl-help');
    go.onclick=()=>ov.close();
    ov.querySelector('.wl-me').onclick=()=>{ov.close();FPShare.edit()};
    if(help)help.onclick=()=>{ov.close();FPShare.contribute('')};
    go.focus({preventScroll:true}); /* so Escape works straight away, without moving the page under the panel */
    return ov;
  }
  return{open};
})();
/* after the rest of the page script has run, so a sign-in or "who are you" dialog takes precedence */
setTimeout(()=>{try{FPWelcome.open()}catch(e){}},0);
