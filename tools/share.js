/* Sharing: family profiles, "add or correct something", and the family today.
   Everything is private to signed-in family members and goes through the family server.
   Needs D, P, esc, FPStore, T and POV from the page. */
const FPShare=(()=>{
  const OUT='signed out',MB=1048576,MAXN=10,MAXMB=50,PHOTOMB=8;
  let cfg=null,fam=null,pics=null,styled=false;
  const CSS=`.fp-dlg .sh-hd{display:flex;gap:16px;align-items:center;margin:0 40px 18px 0}
.fp-dlg .sh-hd h2{margin:0;overflow-wrap:anywhere}
.fp-dlg .sh-hd p{margin:3px 0 0}
.fp-dlg .sh-av{flex:none;width:72px;height:72px;border-radius:50%;object-fit:cover;background:var(--d-soft);color:var(--d-fg);display:grid;place-items:center;font-size:28px;font-weight:500;border:1px solid var(--d-line)}
.fp-dlg .sh-dl{margin:0 0 16px}
.fp-dlg .sh-dl dt{font-size:14px;color:var(--d-mut);margin-top:12px}
.fp-dlg .sh-dl dd{margin:2px 0 0;overflow-wrap:anywhere}
.fp-dlg .sh-bio{color:var(--d-fg);font-size:16px;white-space:pre-wrap;overflow-wrap:anywhere}
.fp-dlg .sh-ul{list-style:none;margin:0 0 14px;padding:0}
.fp-dlg .sh-ul li{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;min-height:44px;padding:6px 0;border-top:1px solid var(--d-hair);overflow-wrap:anywhere}
.fp-dlg .sh-ul li:first-child{border-top:0}
.fp-dlg .sh-ul a{color:var(--d-ok);text-decoration:underline;padding:8px 0}
.fp-dlg .sh-ul li>span{color:var(--d-mut);font-size:15px}
.fp-dlg .sh-ul li>button{margin-left:auto}
.fp-dlg .sh-f{margin-top:16px}
.fp-dlg .sh-f label{margin:0 0 5px}
.fp-dlg .sh-ta{display:block;font:inherit;color:var(--d-fg);background:var(--d-bg);width:100%;min-height:128px;border:1px solid var(--d-line);border-radius:6px;padding:9px 13px;resize:vertical}
.fp-dlg .sh-sm{display:block;color:var(--d-mut);font-size:14px;margin-top:5px}
.fp-dlg .sh-st{min-height:22px;margin:16px 0 0;color:var(--d-fg);font-size:15px}
.fp-dlg .sh-st.sh-err,.fp-dlg .sh-err{color:var(--d-bad)}
.fp-dlg .sh-st.sh-ok{color:var(--d-ok)}
.fp-dlg .sh-lk{border:0;background:none;padding:0 2px;text-decoration:underline;text-align:left}
.fp-dlg .sh-drop{outline:2px dashed var(--d-ok);outline-offset:6px;border-radius:6px}`;
  const q=s=>esc(s==null?'':String(s)).replace(/"/g,'&quot;').replace(/'/g,'&#39;'); /* safe inside an attribute */
  const mb=n=>n<MB?Math.max(1,Math.round(n/1024))+' KB':(n/MB).toFixed(1)+' MB';
  const me=()=>POV.person||'';

  /* ---- server ---- */
  const conf=async()=>cfg||(cfg=await(await fetch('site.json')).json());
  const token=()=>{const t=FPStore.get('fp.token');if(!t)throw new Error(OUT);return t};
  async function post(url,body,headers){
    const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
    if(r.status===401)throw new Error(OUT);
    let j=null;try{j=await r.json()}catch(e){}
    if(j&&j.ok===false)throw new Error(j.why||OUT);
    if(!r.ok||!j)throw new Error('network');
    return j;
  }
  const rpc=async(name,body)=>{const c=await conf();return post(`${c.api}/rest/v1/rpc/${name}`,{p_token:token(),...body},{apikey:c.key})};
  const fn=async body=>{const c=await conf();return post(`${c.api}/functions/v1/family`,{...body,token:token()})};
  const put=async(url,file)=>{const r=await fetch(url,{method:'PUT',headers:{'Content-Type':file.type||'application/octet-stream'},body:file});if(!r.ok)throw new Error('storage')};
  const meta=f=>({name:f.name,type:f.type||'',size:f.size});
  const family=async()=>fam||(fam=await rpc('family',{}));
  const photos=async()=>{if(!pics)try{pics=(await fn({action:'photos'})).photos||{}}catch(e){if(e.message===OUT)throw e;return{}}return pics};
  const profOf=(f,name)=>((f.profiles||[]).find(p=>p.person===name)||null);

  /* ---- shared pieces ---- */
  function say(e){
    const w=e&&e.message;
    return w===OUT?T('Your session has ended. Please sign out and sign in again.','Votre session a expiré. Veuillez vous déconnecter puis vous reconnecter.')
      :w==='file'?T('One of the files is of a kind or size that cannot be accepted.','L\'un des fichiers est d\'un type ou d\'une taille qui ne peut pas être accepté.')
      :w==='empty'?T('Write a message or add a file first.','Écrivez d\'abord un message ou ajoutez un fichier.')
      :w==='limit'?T('The limit has been reached for now. Please try again later.','La limite est atteinte pour le moment. Veuillez réessayer plus tard.')
      :w==='storage'?T('The files could not be stored just now. Please try again in a moment.','Les fichiers n\'ont pas pu être enregistrés. Veuillez réessayer dans un instant.')
      :T('That did not work. Check your connection and try again.','Cela n\'a pas fonctionné. Vérifiez votre connexion et réessayez.');
  }
  const outBtn=e=>e&&e.message===OUT&&typeof FPStyle!=='undefined'&&FPStyle.signOut?`<div class="row"><button class="main" data-sh-out>${T('Sign out','Se déconnecter')}</button></div>`:'';
  function status(ov,text,kind){const s=ov.querySelector('.sh-st');if(!s)return;s.className='sh-st'+(kind?' sh-'+kind:'');s.textContent=text||''}
  function dlg(label,html){
    if(!styled){styled=true;const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s)}
    const ov=POV.dialog('fp-share',label,`<div class="sh-b">${html}</div>`);ov.b=ov.querySelector('.sh-b');
    const x=ov.querySelector('.x');if(x){x.setAttribute('aria-label',T('Close','Fermer'));x.focus({preventScroll:true})}
    return ov;
  }
  const loading=title=>`<h2>${esc(title)}</h2><p class="sh-st" aria-live="polite">${T('Loading…','Chargement…')}</p>`;
  const oops=(ov,e)=>{if(ov.isConnected)ov.b.innerHTML=`<h2>${T('Something went wrong','Un problème est survenu')}</h2><p class="sh-err" role="alert">${esc(say(e))}</p>${outBtn(e)}`};
  const avatar=(name,url)=>url?`<img class="sh-av" src="${q(url)}" alt="">`:`<span class="sh-av" aria-hidden="true">${esc((name.trim()[0]||'?').toUpperCase())}</span>`;
  function relOf(name){
    try{for(const[a,p]of P)if(p.name===name&&!p.ph)return POV.rel(a);const k=D.kin.find(k=>k.name===name);return k?POV.kinLine(k):''}catch(e){return''}
  }
  const allNames=()=>{const s=new Set();try{P.forEach(p=>p&&p.name&&!p.ph&&s.add(p.name));D.kin.forEach(k=>k.name&&s.add(k.name))}catch(e){}return[...s].sort((a,b)=>a.localeCompare(b))};

  /* ---- contact links, built only from values that are safe to link ---- */
  const SOC={facebook:['Facebook',/^(www\.|m\.)?(facebook|fb)\.com$/,'https://www.facebook.com/'],instagram:['Instagram',/^(www\.)?instagram\.com$/,'https://www.instagram.com/'],
    x:['X',/^(www\.|mobile\.)?(x|twitter)\.com$/,'https://x.com/'],linkedin:['LinkedIn',/^([a-z]{2,3}\.)?linkedin\.com$/,'https://www.linkedin.com/in/']};
  function social(k,v){
    const[label,dom,base]=SOC[k];let href='';const h=v.match(/^@?([A-Za-z0-9._-]{1,80})$/);
    if(h&&(v[0]==='@'||!v.includes('.com')))href=base+encodeURIComponent(h[1]);
    else try{const u=new URL(/^https?:\/\//i.test(v)?v:'https://'+v);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&dom.test(u.hostname.toLowerCase()))href=u.href}catch(e){}
    return href?`<li><a href="${q(href)}" rel="noopener noreferrer" target="_blank">${label}</a><span>${esc(v)}</span></li>`:`<li>${label}<span>${esc(v)}</span></li>`;
  }
  function contacts(d){
    const out=[],ph=(d.phone||'').trim(),em=(d.email||'').trim(),tel=ph.replace(/[^\d+]/g,'');
    if(ph)out.push(tel.length>=5?`<li><a href="tel:${q(tel)}">${T('Phone','Téléphone')}</a><span>${esc(ph)}</span></li>`:`<li>${T('Phone','Téléphone')}<span>${esc(ph)}</span></li>`);
    if(em)out.push(/^[^\s@<>"'?&]+@[^\s@<>"'?&]+\.[^\s@<>"'?&]+$/.test(em)?`<li><a href="mailto:${q(em)}">${T('Email','Courriel')}</a><span>${esc(em)}</span></li>`:`<li>${T('Email','Courriel')}<span>${esc(em)}</span></li>`);
    Object.keys(SOC).forEach(k=>{const v=(d[k]||'').trim();if(v)out.push(social(k,v))});
    return out.length?`<h3>${T('Get in touch','Prendre contact')}</h3><ul class="sh-ul">${out.join('')}</ul>`:'';
  }

  /* ---- 1. a person's profile ---- */
  async function profile(name,note){
    name=String(name||'').trim();if(!name)return;
    const ov=dlg(name,loading(name));let f,ph;
    try{[f,ph]=await Promise.all([family(),photos()])}catch(e){return oops(ov,e)}
    if(!ov.isConnected)return;
    const p=profOf(f,name),d=(p&&p.data)||{},rel=relOf(name),mine=!!me()&&name===me();
    const place=[d.city,d.country].map(s=>(s||'').trim()).filter(Boolean).join(', ');
    const rows=[[T('Lives in','Vit à'),place],[T('Birthday','Anniversaire'),d.birthday],[T('Languages','Langues'),d.languages],[T('Ask me about','Demandez-moi'),d.ask]]
      .filter(r=>r[1]&&String(r[1]).trim()).map(r=>`<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('');
    const body=rows||(d.bio||'').trim()||contacts(d)?`${rows?`<dl class="sh-dl">${rows}</dl>`:''}${(d.bio||'').trim()?`<h3>${T('About','À propos')}</h3><p class="sh-bio">${esc(d.bio)}</p>`:''}${contacts(d)}`
      :`<p>${mine?T('You have not filled in your profile yet.','Vous n\'avez pas encore rempli votre profil.'):T('This person has not filled in a profile yet.','Cette personne n\'a pas encore rempli son profil.')}</p>`;
    ov.b.innerHTML=`<div class="sh-hd">${avatar(name,p&&p.photo&&ph[name])}<div><h2>${esc(name)}</h2>${rel?`<p>${esc(rel)}</p>`:''}</div></div>
      ${note?`<p class="sh-st sh-ok" role="status">${esc(note)}</p>`:''}${body}
      <div class="row">${mine?`<button class="main" data-sh-edit>${T('Edit my profile','Modifier mon profil')}</button>`:''}<button data-fix="${q(name)}">${T('Add or correct something about this person','Ajouter ou corriger quelque chose sur cette personne')}</button></div>`;
  }

  /* ---- 2. my own profile ---- */
  const FIELDS=[['city',T('City','Ville'),'text','address-level2'],['country',T('Country','Pays'),'text','country-name'],['phone',T('Phone','Téléphone'),'tel','tel'],['email',T('Email','Courriel'),'email','email'],
    ['birthday',T('Birthday, for example 14 March','Anniversaire, par exemple 14 mars'),'text','off'],['languages',T('Languages','Langues'),'text','off'],['ask',T('Ask me about','Demandez-moi'),'text','off'],
    ['facebook',T('Facebook (name or link)','Facebook (nom ou lien)'),'text','off'],['instagram',T('Instagram (name or link)','Instagram (nom ou lien)'),'text','off'],['x',T('X (name or link)','X (nom ou lien)'),'text','off'],['linkedin',T('LinkedIn (name or link)','LinkedIn (nom ou lien)'),'text','off']];
  async function edit(){
    const title=T('My profile','Mon profil'),ov=dlg(title,loading(title));let f,ph;
    try{if(!me())throw new Error(OUT);[f,ph]=await Promise.all([family(),photos()])}catch(e){return oops(ov,e)}
    if(!ov.isConnected)return;
    const p=profOf(f,me()),d=(p&&p.data)||{};let pic=null;
    ov.b.innerHTML=`<h2>${title}</h2><p>${T('Everything here is visible only to family members who sign in. Every field is optional.','Tout ce qui figure ici n\'est visible que par les membres de la famille qui se connectent. Chaque champ est facultatif.')}</p>
      <form><div class="sh-hd"><span class="sh-pv">${avatar(me(),p&&p.photo&&ph[me()])}</span><div class="sh-f" style="margin:0;flex:1;min-width:0"><label for="sh-photo">${T('Photo','Photo')}</label><input id="sh-photo" type="file" accept="image/*"><span class="sh-sm">${T('An image up to 8 MB.','Une image de 8 Mo au maximum.')}</span></div></div>
      <div class="sh-f"><label for="sh-bio">${T('A few words about you','Quelques mots sur vous')}</label><textarea id="sh-bio" class="sh-ta" maxlength="1500">${esc(d.bio||'')}</textarea><span class="sh-sm sh-n"></span></div>
      ${FIELDS.map(([k,l,t,ac])=>`<div class="sh-f"><label for="sh-${k}">${l}</label><input id="sh-${k}" type="${t}" autocomplete="${ac}" maxlength="${k==='ask'?300:160}" value="${q(d[k]||'')}"${k==='email'||SOC[k]?' autocapitalize="off" spellcheck="false"':''}></div>`).join('')}
      <p class="sh-st" aria-live="polite"></p>
      <div class="row"><button class="main" type="submit">${T('Save','Enregistrer')}</button><button type="button" data-prof="${q(me())}">${T('Cancel','Annuler')}</button></div></form>`;
    const $q=s=>ov.querySelector(s),bio=$q('#sh-bio'),count=()=>{$q('.sh-n').textContent=T(`${bio.value.length} of 1500 characters`,`${bio.value.length} caractères sur 1500`)};
    bio.oninput=count;count();
    $q('#sh-photo').onchange=e=>{
      const fl=e.target.files[0];pic=null;status(ov,'');if(!fl)return;
      if(!/^image\//.test(fl.type)){e.target.value='';return status(ov,T('Please choose an image file.','Veuillez choisir un fichier image.'),'err')}
      if(fl.size>PHOTOMB*MB){e.target.value='';return status(ov,T('That image is over 8 MB. Please choose a smaller one.','Cette image dépasse 8 Mo. Veuillez en choisir une plus petite.'),'err')}
      pic=fl;const im=document.createElement('img');im.className='sh-av';im.alt='';im.src=URL.createObjectURL(fl);$q('.sh-pv').replaceChildren(im);
    };
    $q('form').onsubmit=async e=>{
      e.preventDefault();const btn=$q('button.main'),data={bio:bio.value.trim()};FIELDS.forEach(([k])=>data[k]=$q('#sh-'+k).value.trim());
      btn.disabled=true;status(ov,T('Saving…','Enregistrement…'));
      try{
        if(pic){const r=await fn({action:'photo',file:meta(pic)});await put(r.upload,pic);pic=null}
        await rpc('save_profile',{p_data:data});fam=null;pics=null;
        profile(me(),T('Your profile is saved.','Votre profil est enregistré.'));
      }catch(err){
        if(!ov.isConnected)return;btn.disabled=false;status(ov,T('Not saved. ','Non enregistré. ')+say(err),'err');
        if(outBtn(err)&&!$q('[data-sh-out]'))$q('form').insertAdjacentHTML('beforeend',outBtn(err));
      }
    };
  }

  /* ---- 3. add or correct something ---- */
  const KINDS=[['correction',T('A correction','Une correction')],['story',T('A story or memory','Une histoire ou un souvenir')],['photo',T('A photo or document','Une photo ou un document')],
    ['recording',T('A recording','Un enregistrement')],['relative',T('Family who are not here yet, on any side','De la famille encore absente, de n\'importe quel côté')],['other',T('Something else','Autre chose')]];
  const okType=f=>/^(image|audio|video|text)\/|^application\/(pdf|msword|zip|x-zip-compressed|vnd\.openxmlformats-officedocument\.wordprocessingml\.document)$/.test(f.type||'')||(!f.type&&/\.(jpe?g|png|gif|heic|webp|mp3|m4a|wav|mp4|mov|pdf|txt|docx?|zip)$/i.test(f.name));
  function contribute(about){
    const title=T('Add or correct something','Ajouter ou corriger quelque chose');let files=[],busy=false;
    const ov=dlg(title,`<h2>${title}</h2><p>${T('A correction, a story, a photo, a recording. You can add your own side of the family too, even people who are not related to the rest of us: every name helps the next cousin find theirs.','Une correction, une histoire, une photo, un enregistrement. Ajoutez aussi votre côté de la famille, même des personnes sans lien avec le reste de la famille : chaque nom aide le prochain cousin à trouver les siens.')} <button type="button" class="sh-lk" data-sh-mine>${T('What I have sent','Ce que j\'ai envoyé')}</button></p>
      <form><div class="sh-f"><label for="sh-about">${T('About whom or what','À propos de qui ou de quoi')}</label><input id="sh-about" type="text" list="sh-names" autocomplete="off" maxlength="160" value="${q(typeof about==='string'?about:'')}"><datalist id="sh-names">${allNames().map(n=>`<option value="${q(n)}">`).join('')}</datalist></div>
      <div class="sh-f"><label for="sh-kind">${T('What it is','De quoi il s\'agit')}</label><select id="sh-kind">${KINDS.map(k=>`<option value="${k[0]}">${k[1]}</option>`).join('')}</select></div>
      <div class="sh-f"><label for="sh-msg">${T('Your message','Votre message')}</label><textarea id="sh-msg" class="sh-ta"></textarea></div>
      <div class="sh-f"><label for="sh-files">${T('Files (you can also drop them here)','Fichiers (vous pouvez aussi les déposer ici)')}</label><input id="sh-files" type="file" multiple accept="image/*,audio/*,video/*,text/*,.pdf,.doc,.docx,.zip"><span class="sh-sm">${T('Up to 10 files, 50 MB each: images, sound, video, PDF, text, Word or zip.','Jusqu\'à 10 fichiers de 50 Mo chacun : images, son, vidéo, PDF, texte, Word ou zip.')}</span></div>
      <ul class="sh-ul sh-list"></ul><p class="sh-st" aria-live="polite"></p>
      <div class="row"><button class="main" type="submit">${T('Send','Envoyer')}</button></div></form>`);
    const $q=s=>ov.querySelector(s),list=$q('.sh-list');
    const draw=()=>{list.innerHTML=files.map((f,i)=>`<li>${esc(f.name)}<span>${mb(f.size)}</span><button type="button" data-rm="${i}" aria-label="${q(T('Remove','Retirer')+' '+f.name)}">${T('Remove','Retirer')}</button></li>`).join('')};
    function add(fl){
      const bad=[];status(ov,'');
      [...fl].forEach(f=>{
        if(f.size>MAXMB*MB)bad.push(T(`${f.name} is over 50 MB.`,`${f.name} dépasse 50 Mo.`));
        else if(!okType(f))bad.push(T(`${f.name} is not a kind of file that can be sent.`,`${f.name} n'est pas un type de fichier accepté.`));
        else if(files.length>=MAXN)bad.push(T(`${f.name} was left out: 10 files at most.`,`${f.name} n'a pas été ajouté : 10 fichiers au maximum.`));
        else if(!files.some(g=>g.name===f.name&&g.size===f.size))files.push(f);
      });
      draw();if(bad.length)status(ov,bad.join(' '),'err');
    }
    $q('#sh-files').onchange=e=>{add(e.target.files);e.target.value=''};
    list.onclick=e=>{const b=e.target.closest('[data-rm]');if(b&&!busy){files.splice(+b.dataset.rm,1);draw();$q('#sh-files').focus({preventScroll:true})}};
    ov.addEventListener('dragover',e=>{e.preventDefault();ov.b.classList.add('sh-drop')});
    ov.addEventListener('dragleave',e=>{if(!ov.contains(e.relatedTarget))ov.b.classList.remove('sh-drop')});
    ov.addEventListener('drop',e=>{e.preventDefault();ov.b.classList.remove('sh-drop');if(!busy&&e.dataTransfer&&e.dataTransfer.files.length)add(e.dataTransfer.files)});
    $q('form').onsubmit=async e=>{
      e.preventDefault();if(busy)return;const btn=$q('button.main'),msg=$q('#sh-msg').value.trim();let done=0;
      if(!msg&&!files.length)return status(ov,say(new Error('empty')),'err');
      busy=true;btn.disabled=true;status(ov,T('Sending…','Envoi en cours…'));
      try{
        const r=await fn({action:'submit',about:$q('#sh-about').value.trim(),kind:$q('#sh-kind').value,message:msg,files:files.map(meta)}),ups=r.uploads||[];
        for(const f of files){
          status(ov,T(`${done} of ${files.length} uploaded`,`${done} sur ${files.length} envoyés`));
          try{await put(ups[done],f)}catch(x){throw new Error('upload:'+f.name)}
          done++;
        }
        if(!ov.isConnected)return;
        ov.b.innerHTML=`<h2>${T('Thank you','Merci')}</h2><p class="sh-bio" role="status">${T('It has arrived. David will look at it and add it to the archive.','C\'est bien arrivé. David le regardera et l\'ajoutera aux archives.')}</p>
          <div class="row"><button class="main sh-done">${T('Close','Fermer')}</button><button data-fix="">${T('Add something else','Ajouter autre chose')}</button></div>`;
        ov.querySelector('.sh-done').onclick=()=>ov.close();ov.querySelector('.sh-done').focus({preventScroll:true});
      }catch(err){
        busy=false;if(!ov.isConnected)return;btn.disabled=false;const up=/^upload:/.test(err.message)?err.message.slice(7):'';
        if(up)files=files.slice(done),draw();    /* the message and the earlier files did arrive */
        status(ov,up?T(`Your message arrived with ${done} of ${done+files.length} files, but ${up} did not upload. You can send the remaining files again.`,`Votre message est arrivé avec ${done} fichiers sur ${done+files.length}, mais ${up} n'a pas pu être envoyé. Vous pouvez renvoyer les fichiers restants.`):say(err),'err');
        if(outBtn(err)&&!$q('[data-sh-out]'))$q('form').insertAdjacentHTML('beforeend',outBtn(err));
      }
    };
  }

  /* ---- 4. the family today ---- */
  async function today(){
    const title=T('The family today','La famille aujourd\'hui'),ov=dlg(title,loading(title));let f;
    try{f=await family()}catch(e){return oops(ov,e)}
    if(!ov.isConnected)return;
    const who=n=>`<button class="sh-lk" data-prof="${q(n)}">${esc(n)}</button>`,loc=T('en-GB','fr-FR'),none=T('Country not given','Pays non indiqué');
    const month=s=>{const dt=new Date(s);return isNaN(dt)?'':dt.toLocaleDateString(loc,{month:'long',year:'numeric'})};
    const vis=(f.visitors||[]).filter(v=>v&&v.person).sort((a,b)=>String(b.last||'').localeCompare(String(a.last||'')));
    const by=new Map();
    (f.profiles||[]).forEach(p=>{const d=p.data||{},c=(d.country||'').trim(),t=(d.city||'').trim();if(!c&&!t)return;
      if(!by.has(c))by.set(c,new Map());const m=by.get(c);if(!m.has(t))m.set(t,[]);m.get(t).push(p.person)});
    const sorted=m=>[...m.entries()].sort((a,b)=>!a[0]-!b[0]||a[0].localeCompare(b[0]));
    const places=sorted(by).map(([c,m])=>`<h3>${esc(c||none)}</h3><ul class="sh-ul">${sorted(m).map(([t,ns])=>`<li>${t?`<span>${esc(t)}</span>`:''}${ns.sort((a,b)=>a.localeCompare(b)).map(who).join('')}</li>`).join('')}</ul>`).join('');
    const invite=`<p>${T('Nothing here yet. Fill in your profile and you will be the first.','Rien ici pour le moment. Remplissez votre profil et vous serez la première personne.')}</p>${me()?`<div class="row"><button class="main" data-sh-edit>${T('Fill in my profile','Remplir mon profil')}</button></div>`:''}`;
    ov.b.innerHTML=`<h2>${title}</h2><p>${T('Visible only to family members who sign in.','Visible uniquement par les membres de la famille qui se connectent.')}</p>
      <h3>${T('Where the family lives now','Où vit la famille aujourd\'hui')}</h3>${places&&typeof FPLiveMap!=='undefined'?`<div class="row" style="margin:0 0 10px"><button data-sh-map>${T('See it on a map','Voir sur une carte')}</button></div>`:''}${places||invite}
      <h3>${T('Who has visited','Qui est venu')}</h3>${vis.length?`<ul class="sh-ul">${vis.map(v=>`<li>${who(v.person)}<span>${esc(month(v.last))}</span></li>`).join('')}</ul>`:`<p>${T('No one yet.','Personne pour le moment.')}</p>`}`;
  }

  /* ---- 5. one listener for every profile and correction button on the page ---- */
  document.addEventListener('click',e=>{
    const t=e.target&&e.target.closest?e.target.closest('[data-prof],[data-fix],[data-sh-edit],[data-sh-out]'):null;if(!t)return;
    if(t.hasAttribute('data-sh-out')){if(typeof FPStyle!=='undefined'&&FPStyle.signOut)FPStyle.signOut();return}
    e.preventDefault();
    if(t.hasAttribute('data-sh-edit'))edit();
    else if(t.hasAttribute('data-prof'))profile(t.getAttribute('data-prof'));
    else contribute(t.getAttribute('data-fix'));
  });
  /* what you yourself have sent in, and whether it is in the archive yet */
  async function mine(){
    const title=T('What I have sent','Ce que j\'ai envoyé'),ov=dlg(title,loading(title));let r;
    try{r=await rpc('my_submissions',{})}catch(e){return oops(ov,e)}
    if(!ov.isConnected)return;
    const loc=T('en-GB','fr-FR'),when=s=>{const d=new Date(s);return isNaN(d)?'':d.toLocaleDateString(loc,{day:'numeric',month:'long',year:'numeric'})};
    const state=s=>s==='added'?T('In the archive','Dans les archives'):s==='set aside'?T('Set aside','Mis de côté'):T('Waiting to be added','En attente');
    const items=(r&&r.items)||[];
    ov.b.innerHTML=`<h2>${title}</h2>${items.length?`<ul class="sh-ul">${items.map(i=>`<li><span>${esc(when(i.created))} · ${esc(state(i.status))}</span><b style="font-weight:500">${esc(i.about||T('The family','La famille'))}</b>${i.message?`<span>${esc(i.message)}</span>`:''}${i.files?`<span>${i.files} ${T(i.files===1?'file':'files',i.files===1?'fichier':'fichiers')}</span>`:''}</li>`).join('')}</ul>`
      :`<p>${T('Nothing yet. Anything you add shows up here while it waits to join the archive.','Rien pour le moment. Tout ce que vous ajoutez apparaît ici en attendant de rejoindre les archives.')}</p>`}
      <div class="row"><button class="main" data-fix="">${T('Add or correct something','Ajouter ou corriger quelque chose')}</button></div>`;
  }
  document.addEventListener('click',e=>{if(e.target.closest('[data-sh-map]')&&fam)FPLiveMap.open(fam.profiles||[]);if(e.target.closest('[data-sh-mine]'))mine()});
  /* ---- 6. a raw DNA file, sent from the DNA tab: the same family server and private bucket, kept under dna/ ----
     The server records it as a submission of kind 'dna' and returns one upload link; progress(0..1) follows the upload. */
  async function dna(file,progress){
    const r=await fn({action:'dna',about:String(file.name||'').slice(0,160),file:meta(file)});
    if(!r.upload)throw new Error('storage');
    await new Promise((ok,no)=>{const x=new XMLHttpRequest();x.open('PUT',r.upload);x.setRequestHeader('Content-Type',file.type||'application/octet-stream');
      if(progress&&x.upload)x.upload.onprogress=e=>{if(e.lengthComputable)progress(e.loaded/e.total)};
      x.onload=()=>x.status>=200&&x.status<300?ok():no(new Error('storage'));x.onerror=()=>no(new Error('network'));x.send(file)});
    return r;
  }
  /* the DNA files you have sent, newest first, with where each one stands */
  const dnaSent=async()=>{const r=await rpc('my_submissions',{});return((r&&r.items)||[]).filter(i=>i&&i.kind==='dna')};
  return{profile,edit,contribute,today,photos,mine,dna,dnaSent,say};
})();
