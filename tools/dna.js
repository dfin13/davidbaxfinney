/* The DNA tab: a private atlas of one genome, drawn inside the page under the DNA tab.
   The tab shows the signed-in person's own page first, then any others they may open (fp.pkeys),
   with a quiet switcher between them. A page is public/p/<hex>.bin, decrypted with the key the
   sign-in returned (fp.pkey / fp.pfile, or one {person,key,file} of fp.pkeys); it holds the
   me_dna.json of FamilyDNA/pipeline (dnapipe/report.py). Every section the file holds is drawn;
   anything missing is skipped and any key this file does not know lands in "More results".
   data.reconstructed, when present, is the reconstructed.json of FamilyDNA/reconstruct.
   Whoever has no analysed file yet gets an invitation to send their raw file (FPShare.dna).
   "As reported by 23andMe" shows the testing company's own figures where the archive holds them
   (ORIGF, DNAREP from build_portal.py). FPDNA.open(data) still opens a page full screen.
   Needs el, esc and (optionally) FPStore, P, D, POV, FPShare, FPViews, ORIGF from the page. Charts are
   inline SVG or plain HTML drawn here, each with a text alternative for screen readers. */
const FPDNA=(()=>{
  /* words: English or French; on someone else's page "your" becomes their name ("Isabelle’s genome") */
  const PT=(en,fr)=>typeof FPStore!=='undefined'&&FPStore.get('fp.lang')==='fr'?fr:en;
  let other='';                                    /* first name of the person whose page this is, when it is not the viewer's */
  const V3={carry:'carries',resemble:'resembles',are:'are',have:'has',look:'looks',come:'comes',match:'matches',share:'shares',fit:'fits',sit:'sits',inherited:'inherited'};
  function theirs(s){const N=other,P_=N+'’s';
    return s.replace(/how you look, taste, sleep and move/g,`how ${N} looks, tastes, sleeps and moves`)
      .replace(/\b[Yy]ou (carry|resemble|are|have|look|come|match|share|fit|sit)\b/g,(m,v)=>N+' '+(v==='are'?'is':V3[v]))
      .replace(/\b[Yy]ours\b/g,P_).replace(/\b[Yy]our\b/g,P_).replace(/\b[Yy]ou\b/g,N)}
  const T=(en,fr)=>{const s=PT(en,fr);return other&&s===en&&typeof en==='string'?theirs(s):s};
  const de=n=>/^[aeiouyhàâäéèêëîïôöùûüœæ]/i.test(n)?'d’'+n:'de '+n;
  const first=n=>String(n||'').trim().split(/\s+/)[0]||'';
  /* ---------- colour: the family palette, a calm set for anything else, a day version of each ---------- */
  const FAM=[
    [/malagas|madagas/i,'#e062cb'],
    [/south ?east asia|austrones|indonesi|malay|borneo|philippin/i,'#35d0c0'],
    [/east asia|han\b|chinese|japan/i,'#59b8e6'],
    [/india|south asia|gujarat|tamil|dravid/i,'#ff8447'],
    [/near east|north africa|levant|anatol|caucas|west asia|middle east/i,'#d9a65b'],
    [/east afric|horn of africa|somali|nilo/i,'#8f7be0'],
    [/africa|bantu|yoruba|mbuti|sub-?saharan/i,'#c078ff'],
    [/oceania|papuan|melanes/i,'#6fbfb6'],
    [/^americas?$|amerind|native americ/i,'#c9876f'],
    [/scot|orcad/i,'#ff9ab8'],
    [/irish|ireland/i,'#3ddc97'],
    [/english|british|anglo|cornish|welsh/i,'#ff7391'],
    [/flemish|flanders|belgi|dutch|netherl/i,'#8fd0ff'],
    [/german|austria|swiss/i,'#b79cff'],
    [/slovak|carpath|czech|hungar|polish|ukrain|rusyn/i,'#f0ab45'],
    [/french|france|breton|occitan|gascon/i,'#5b93ff'],
    [/^europe(an)?$/i,'#5d7fb8'],
    [/^other\b|unassigned|unknown/i,'#8794b3']];
  const EXTRA=['#7aa6c2','#c9a46a','#8fbf8a','#c48aa8','#9b93d6','#d4c07a','#6fbfb6','#c9876f','#a3a9bd','#b5c98a'];
  const KIN=['#5b93ff','#ff7391','#35d0c0','#f0ab45','#b79cff','#3ddc97','#ff8447','#8fd0ff'];
  const ANCIENT={WHG:'#5fb3a1',EEF:'#d9a65b',Steppe:'#a08fd8'};
  const GREY='#8794b3';
  const hashIdx=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h%EXTRA.length};
  const famHex=label=>{const f=FAM.find(f=>f[0].test(label));return f?f[1]:EXTRA[hashIdx(label)]};
  let pal=[];                                       /* hex values in use; each becomes --pk{i} */
  const cv=hex=>{let i=pal.indexOf(hex);if(i<0){i=pal.length;pal.push(hex)}return`var(--pk${i})`};
  const ctv=hex=>{cv(hex);return`var(--pt${pal.indexOf(hex)})`}; /* text set inside that colour */
  const famVar=label=>cv(famHex(label));
  /* a set of labels drawn together: family colours first, then distinct calm ones */
  function distinct(labels){const used=new Set(),out={};let j=0;
    labels.forEach(l=>{const f=FAM.find(f=>f[0].test(l));let hx=f?f[1]:null;
      if(!hx||used.has(hx)){while(used.has(EXTRA[j%EXTRA.length])&&j<EXTRA.length*2)j++;hx=EXTRA[j++%EXTRA.length]}used.add(hx);out[l]=hx});
    return out}
  function hsl(hex){const n=parseInt(hex.slice(1),16),r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;
    let h=0,s=0;if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h/=6}return[h,s,l]}
  function hex([h,s,l]){const f=n=>{const k=(n+h*12)%12,a=s*Math.min(l,1-l);return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')};return'#'+f(0)+f(8)+f(4)}
  const dayHex=h=>{const c=hsl(h);return hex([c[0],c[1]*.74,Math.min(.62,c[2]*.84)])};
  const lum=h=>{const n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255].map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)};
  const inkOn=h=>lum(h)>.3?'#060913':'#FFFFFF';
  function palCSS(){
    const night=pal.map((h,i)=>`--pk${i}:${h};--pt${i}:${inkOn(h)}`).join(';');
    const day=pal.map((h,i)=>{const d=dayHex(h);return`--pk${i}:${d};--pt${i}:${inkOn(d)}`}).join(';');
    return`#fp-dna{${night}}html[data-theme="day"] #fp-dna{${day}}@media print{#fp-dna,html[data-theme="day"] #fp-dna{${day}}}`;
  }

  /* chromosome lengths when the data leaves them out: GRCh37 Mb and sex-averaged cM */
  const MB={1:249.25,2:243.2,3:198.02,4:191.15,5:180.92,6:171.12,7:159.14,8:146.36,9:141.21,10:135.53,11:135.01,12:133.85,13:115.17,14:107.35,15:102.53,16:90.35,17:81.2,18:78.08,19:59.13,20:63.03,21:48.13,22:51.3,X:155.27};
  const CM={1:286,2:269,3:223,4:214,5:209,6:194,7:186,8:171,9:168,10:181,11:159,12:176,13:128,14:119,15:141,16:134,17:129,18:117,19:107,20:108,21:62,22:73,X:180};
  const CHRS=[...Array(22)].map((_,i)=>String(i+1)).concat('X');
  const chrKey=c=>String(c==null?'':c).replace(/^chr/i,'').toUpperCase().replace(/^23$/,'X');

  /* ---------- small helpers ---------- */
  const num=v=>typeof v==='number'&&isFinite(v);
  const arr=v=>Array.isArray(v)?v:[];
  const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:null;
  const str=v=>typeof v==='string'&&v?v:'';
  const has=v=>Array.isArray(v)?v.length>0:obj(v)?Object.keys(v).length>0:v!=null&&v!=='';
  const isScal=v=>v==null||typeof v!=='object';
  const loc=()=>T('en-GB','fr-FR');
  const fmt=(v,d)=>Number(v).toLocaleString(loc(),{maximumFractionDigits:d==null?0:d,minimumFractionDigits:0});
  const pct=(v,d)=>(d!=null?fmt(v,d):v>=10?fmt(v,0):v>=.1?fmt(v,1):fmt(v,2))+(T('%',' %'));
  const rate=v=>pct(v>1?v:v*100,1);
  const ord=n=>{n=Math.round(n);if(T('en','fr')==='fr')return n===1?'1er':n+'e';const s=n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th';return n+s};
  function ago(y){if(!num(y))return'';const r=y>=10000?Math.round(y/1000)*1000:y>=1000?Math.round(y/100)*100:Math.max(50,Math.round(y/50)*50);
    return T(`about ${fmt(r)} years ago`,`il y a environ ${fmt(r)} ans`)}
  const nice=s=>String(s==null?'':s).replace(/_/g,' ');
  const cap1=s=>{s=String(s);return s.charAt(0).toUpperCase()+s.slice(1)};
  const lab=k=>cap1(String(k).replace(/_/g,' ').trim());
  const scal=v=>v==null?'':typeof v==='boolean'?(v?T('yes','oui'):T('no','non')):num(v)?fmt(v,Math.abs(v)<10?3:1):String(v);
  const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
  let uid=0;const nid=p=>'dna-'+p+(++uid);

  /* confidence: one mark everywhere, four dots, filled from speculative (1) to high (4) */
  const CONF=['speculative','low','medium','high'];
  const confWord=k=>({high:T('high','élevée'),medium:T('medium','moyenne'),low:T('low','faible'),speculative:T('speculative','spéculative')})[k];
  function confKey(c){if(c==null||c==='')return'';if(num(c)){const v=c>1?c/100:c;return v>=.75?'high':v>=.45?'medium':'low'}
    const s=String(c).toLowerCase();return/spec/.test(s)?'speculative':/high|strong|élev/.test(s)?'high':/med|moder|moy/.test(s)?'medium':/low|weak|faible/.test(s)?'low':''}
  function dots(c,bare){const k=confKey(c);if(!k)return'';const n=CONF.indexOf(k)+1,w=T('Confidence: ','Confiance : ')+confWord(k);
    return`<span class="dna-conf"${bare?' aria-hidden="true"':` role="img" aria-label="${esc(w)}" title="${esc(w)}"`}>${[1,2,3,4].map(i=>`<i${i<=n?' class="on"':''}></i>`).join('')}</span>`}
  /* a finding: something the reader can search for and filter by confidence */
  const fa=c=>{const k=confKey(c);return' data-f'+(k?` data-c="${k}"`:'')};

  /* tooltips: one floating panel, filled from this list by data-t */
  let tips=[];
  const tip=html=>{tips.push(html);return tips.length-1};
  const sw=hexOrVar=>`<i class="dna-sw" style="background:${hexOrVar}"></i>`;
  /* long lists: the first rows are drawn, the rest wait here until asked for */
  let lazy={};
  function cap(items,n){const id=nid('l');if(items.length<=n)return[id,items.join(''),''];lazy[id]=items.slice(n).join('');
    return[id,items.slice(0,n).join(''),`<button type="button" class="dna-more" data-more="${id}">${esc(T(`Show all ${fmt(items.length)}`,`Tout afficher (${fmt(items.length)})`))}</button>`]}
  const capped=(open,close,items,n)=>{const[id,h,b]=cap(items,n);return`${open} id="${id}">${h}${close}${b}`};

  /* ---------- styles ---------- */
  const CSS=`#fp-dna{--g:#060913;--s:#0d1526;--s2:#111b30;--ln:#1a2640;--ln2:#26365a;--tx:#eef1f8;--mu:#9ba7c0;--ac:#e9bd5b;--acs:rgba(233,189,91,.16);--top:60px;
position:fixed;inset:0;z-index:92;overflow-y:auto;overflow-x:hidden;background:var(--g);color:var(--tx);font:16px/1.6 Geist,system-ui,sans-serif;color-scheme:dark;overscroll-behavior:contain;-webkit-text-size-adjust:100%;scroll-padding-top:calc(var(--top) + 16px)}
html[data-theme="day"] #fp-dna{--g:#F6F7F4;--s:#FFFFFF;--s2:#ECEFEB;--ln:#D5DBD8;--ln2:#BCC5C2;--tx:#14233B;--mu:#55677A;--ac:#B8862B;--acs:rgba(184,134,43,.13);color-scheme:light}
#fp-dna *{box-sizing:border-box}
#fp-dna [hidden]{display:none!important}
#fp-dna :focus-visible{outline:2px solid var(--ac);outline-offset:3px;border-radius:3px}
#fp-dna p{margin:0 0 12px}
#fp-dna .dna-sr{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0}
#fp-dna button{font:inherit;color:inherit;cursor:pointer}
#fp-dna .dna-btn{font-size:14px;line-height:1;color:var(--tx);background:transparent;border:1px solid var(--ln2);border-radius:999px;padding:9px 16px;min-height:38px;white-space:nowrap}
#fp-dna .dna-btn:hover{border-color:var(--mu);background:var(--s)}
#fp-dna .dna-link,#fp-dna .dna-more{background:none;border:0;padding:4px 0;color:var(--mu);font-size:14px;text-decoration:underline;text-decoration-color:var(--ln2);text-underline-offset:4px}
#fp-dna .dna-link:hover,#fp-dna .dna-more:hover{color:var(--tx);text-decoration-color:var(--tx)}
#fp-dna .dna-more{display:block;margin-top:12px}

/* top bar: name, search, confidence, close */
#fp-dna .dna-top{position:sticky;top:0;z-index:4;display:flex;align-items:center;gap:10px;padding:11px 24px;background:var(--g);border-bottom:1px solid var(--ln)}
#fp-dna .dna-brand{font:500 17px/1.2 Fraunces,Georgia,serif;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:0 1 auto;min-width:0}
#fp-dna .dna-brand small{font:400 13px Geist,system-ui,sans-serif;color:var(--mu);margin-left:10px}
#fp-dna .dna-brand small::before{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--ac);margin-right:7px;vertical-align:1px}
#fp-dna .dna-tools{display:flex;align-items:center;gap:10px;flex:1 1 0;min-width:0;justify-content:flex-end}
#fp-dna .dna-q{position:relative;flex:0 1 250px;min-width:0}
#fp-dna .dna-q input{width:100%;font:inherit;font-size:14px;line-height:1.2;color:var(--tx);background:var(--s);border:1px solid var(--ln2);border-radius:999px;padding:8px 14px 8px 36px;min-height:38px;-webkit-appearance:none;appearance:none}
#fp-dna .dna-q input::placeholder{color:var(--mu);opacity:1}
#fp-dna .dna-q input:focus-visible{outline-offset:1px;border-radius:999px}
#fp-dna .dna-q svg{position:absolute;left:13px;top:50%;width:15px;height:15px;margin-top:-7.5px;stroke:var(--mu);fill:none;stroke-width:1.6;pointer-events:none}
#fp-dna .dna-cf{display:flex;border:1px solid var(--ln2);border-radius:999px;padding:2px;flex:none}
#fp-dna .dna-cf button{display:inline-flex;align-items:center;gap:7px;background:none;border:0;border-radius:999px;padding:0 11px;min-height:32px;font-size:13px;line-height:1;color:var(--tx);white-space:nowrap}
#fp-dna .dna-cf button:hover{background:var(--s)}
#fp-dna .dna-cf button[aria-pressed="false"]{color:var(--mu)}
#fp-dna .dna-cf button[aria-pressed="false"] span:last-child{text-decoration:line-through}
#fp-dna .dna-cf button[aria-pressed="false"] .dna-conf{opacity:.35}

/* frame: index and page */
#fp-dna .dna-wrap{display:grid;grid-template-columns:184px minmax(0,1fr);gap:64px;max-width:1140px;margin:0 auto;padding:0 32px 120px}
#fp-dna .dna-idx{position:sticky;top:var(--top);align-self:start;padding-top:72px;max-height:calc(100vh - var(--top));overflow-y:auto;scrollbar-width:none}
#fp-dna .dna-idx::-webkit-scrollbar{display:none}
#fp-dna .dna-idx ol{list-style:none;margin:0;padding:0;border-left:1px solid var(--ln)}
#fp-dna .dna-idx button{display:block;width:100%;text-align:left;background:none;border:0;border-left:2px solid transparent;margin-left:-1px;color:var(--mu);font-size:14px;line-height:1.35;padding:6px 0 6px 16px}
#fp-dna .dna-idx button:hover{color:var(--tx)}
#fp-dna .dna-idx button[aria-current="true"]{color:var(--tx);border-left-color:var(--ac)}
#fp-dna .dna-main{min-width:0;max-width:760px}
#fp-dna .dna-count{position:sticky;top:var(--top);z-index:2;display:flex;align-items:baseline;gap:14px;margin:0;padding:10px 0;background:var(--g);border-bottom:1px solid var(--ln);font-size:14px;color:var(--mu)}
#fp-dna .dna-count b{color:var(--tx);font-weight:500}
#fp-dna .dna-none{padding:72px 0 0;font:400 26px/1.25 Fraunces,Georgia,serif}

/* sections */
#fp-dna .dna-sec{padding:88px 0 8px}
#fp-dna .dna-sec+.dna-sec{border-top:1px solid var(--ln);margin-top:72px}
#fp-dna h2{font:400 clamp(34px,5.4vw,48px)/1.08 Fraunces,Georgia,serif;letter-spacing:-.015em;margin:0 0 14px;font-variation-settings:'opsz' 96}
#fp-dna h2:focus,#fp-dna h1:focus{outline:none}
#fp-dna h3{font:500 22px/1.25 Fraunces,Georgia,serif;margin:64px 0 8px;letter-spacing:-.005em}
#fp-dna h4{font:600 15px/1.35 Geist,system-ui,sans-serif;margin:0}
#fp-dna h4.dna-h4{margin:30px 0 4px}
#fp-dna .dna-lede{color:var(--mu);font-size:18px;line-height:1.55;max-width:56ch;margin:0}
#fp-dna .dna-note{color:var(--mu);font-size:14.5px;max-width:62ch}
#fp-dna .dna-say{max-width:60ch;margin:20px 0 0}
#fp-dna .dna-fig{margin:22px 0 0;position:relative}
#fp-dna .dna-cap{color:var(--mu);font-size:13.5px;margin:12px 0 0;max-width:62ch}
#fp-dna .dna-med{margin:24px 0 0;padding:1px 0 1px 13px;border-left:2px solid var(--ac);font-size:14.5px;color:var(--mu);max-width:62ch}
#fp-dna .dna-gp{font-size:14.5px;max-width:64ch;overflow-wrap:anywhere}

/* opening */
#fp-dna .dna-hero{padding-top:72px}
#fp-dna .dna-sec,#fp-dna .dna-sec h2,#fp-dna .dna-part{scroll-margin-top:calc(var(--top,0px) + 16px)}
#fp-dna .dna-who{color:var(--mu);font-size:15px;margin:0 0 4px;letter-spacing:.01em}
#fp-dna h1{font:400 clamp(56px,11vw,112px)/.92 Fraunces,Georgia,serif;letter-spacing:-.035em;margin:0;font-variation-settings:'opsz' 144}
#fp-dna .dna-karyo{display:block;height:116px;width:100%;margin:44px 0 0}
#fp-dna .dna-stat{display:grid;grid-template-columns:auto 1fr;gap:6px 22px;align-items:baseline;margin:28px 0 0;padding-top:22px;border-top:1px solid var(--ln)}
#fp-dna .dna-stat b{font:600 clamp(40px,6.4vw,60px)/1 Geist,system-ui,sans-serif;letter-spacing:-.03em}
#fp-dna .dna-stat span{color:var(--mu);max-width:34ch;font-size:16px;line-height:1.45}
#fp-dna .dna-meta{color:var(--mu);font-size:13.5px;margin:18px 0 0}
#fp-dna .dna-hl{list-style:none;margin:18px 0 0;padding:0}
#fp-dna .dna-hl li{display:grid;grid-template-columns:minmax(0,200px) minmax(0,1fr);gap:4px 32px;padding:17px 0 15px;border-top:1px solid var(--ln)}
#fp-dna .dna-hl h4{font:500 18px/1.3 Fraunces,Georgia,serif;margin:0}
#fp-dna .dna-hl .dna-conf{display:flex;margin-top:9px}
#fp-dna .dna-hl p{margin:0 0 2px;max-width:58ch;font-size:15.5px;overflow-wrap:anywhere}

/* segmented bars and legends */
#fp-dna .dna-seg{display:flex;gap:2px;height:28px;width:100%}
#fp-dna .dna-seg>span{flex:1 1 0;min-width:2px;border-radius:4px;display:flex;align-items:center;padding:0;font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;font-variant-numeric:tabular-nums}
#fp-dna .dna-seg em{font-style:normal;padding:0 8px}
#fp-dna .dna-seg>span.nolab em{visibility:hidden}
#fp-dna .dna-seg.thin{height:10px}
#fp-dna .dna-seg.thin>span{border-radius:3px;padding:0}
#fp-dna .dna-seglab{font-size:13.5px;color:var(--mu);margin:22px 0 8px}
#fp-dna .dna-leg{display:flex;flex-wrap:wrap;gap:6px 20px;list-style:none;padding:0;margin:12px 0 0;font-size:13.5px;color:var(--mu)}
#fp-dna .dna-leg b{color:var(--tx);font-weight:500;font-variant-numeric:tabular-nums;margin-left:5px}
#fp-dna .dna-leg small{font-size:12px;margin-left:6px;font-variant-numeric:tabular-nums;white-space:nowrap}
#fp-dna .dna-sw{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:7px;vertical-align:-1px;flex:none}
#fp-dna .dna-calc{display:grid;grid-template-columns:168px minmax(0,1fr);margin:22px 0 0}
#fp-dna .dna-calc>div{display:grid;grid-template-columns:subgrid;grid-column:1/-1;gap:0 20px;align-items:center}
#fp-dna .dna-calc dt{font-size:14px;line-height:1.3}
#fp-dna .dna-calc dt small{display:block;color:var(--mu);font-size:12.5px}
#fp-dna .dna-calc dd{margin:0;padding:10px 0}
#fp-dna .dna-calc dd p{font-size:12.5px;color:var(--mu);margin:7px 0 0;line-height:1.4}
#fp-dna .dna-calc dd p span{display:inline-block;margin-right:14px}

/* chromosomes */
#fp-dna .dna-paint{display:grid;grid-template-columns:22px minmax(0,1fr);column-gap:10px;row-gap:9px;align-items:center}
#fp-dna .dna-paint .n{font-size:11.5px;color:var(--mu);text-align:right;font-variant-numeric:tabular-nums;line-height:1}
#fp-dna .dna-body{position:relative;height:13px;border-radius:7px;background:var(--s2)}
#fp-dna .dna-body.two{height:17px;border-radius:5px;background:none}
#fp-dna .dna-body>svg{display:block;width:100%;height:100%;border-radius:inherit;overflow:hidden}
#fp-dna .dna-body rect[data-t]{cursor:crosshair}
#fp-dna .dna-body rect.hi{stroke:var(--tx);stroke-width:2px;vector-effect:non-scaling-stroke}
#fp-dna .dna-pin{position:absolute;top:-6px;width:0;height:25px;border-left:1.5px solid var(--tx);pointer-events:none}
#fp-dna .dna-pin b{position:absolute;left:3px;top:-9px;font-size:10.5px;font-weight:600;line-height:1;color:var(--tx);font-variant-numeric:tabular-nums}
#fp-dna .dna-paint.sm{grid-template-columns:16px minmax(0,1fr);column-gap:7px;row-gap:4px}
#fp-dna .dna-paint.sm .n{font-size:10px}
#fp-dna .dna-paint.sm .dna-body{height:5px;border-radius:3px}
#fp-dna .dna-paint.sm .dna-body.two{height:9px;border-radius:2px}
#fp-dna .dna-rare{list-style:none;padding:0;margin:14px 0 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:2px 24px}
#fp-dna .dna-rare button{display:grid;grid-template-columns:22px minmax(0,1fr);gap:8px;width:100%;text-align:left;background:none;border:0;border-top:1px solid var(--ln);padding:10px 0;font-size:14px;line-height:1.4}
#fp-dna .dna-rare button:hover .t{text-decoration:underline;text-underline-offset:3px}
#fp-dna .dna-rare .k{font-weight:600;font-size:12.5px;color:var(--mu);font-variant-numeric:tabular-nums;padding-top:1px}
#fp-dna .dna-rare small{display:block;color:var(--mu);font-size:12.5px}

/* pca, ancient, neanderthal */
#fp-dna .dna-pca{width:100%;position:relative}
#fp-dna .dna-pca svg{display:block;width:100%;height:auto;overflow:visible}
#fp-dna .dna-pca text{font:12px Geist,system-ui,sans-serif;fill:var(--mu);paint-order:stroke;stroke:var(--g);stroke-width:3px;stroke-linejoin:round}
#fp-dna .dna-pca .me{font-weight:600;fill:var(--tx);font-size:13px}
#fp-dna .dna-pca circle[data-t]{cursor:crosshair}
#fp-dna .dna-anc{list-style:none;padding:0;margin:16px 0 0;display:grid;gap:10px}
#fp-dna .dna-anc li{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0 2px;font-size:15px;max-width:62ch}
#fp-dna .dna-anc b{font-weight:600;margin-right:6px}
#fp-dna .dna-anc span{color:var(--mu)}
#fp-dna .dna-nean{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 28px;align-items:center;margin-top:18px}
#fp-dna .dna-nean>b{font:600 clamp(56px,9vw,84px)/1 Geist,system-ui,sans-serif;letter-spacing:-.04em}
#fp-dna .dna-nean p{color:var(--mu);margin:0 0 10px;max-width:40ch}
#fp-dna .dna-nean svg{display:block;width:100%;max-width:360px;height:44px;overflow:visible}
#fp-dna .dna-nean text{font:11.5px Geist,system-ui,sans-serif;fill:var(--mu)}

/* ranked lists: closest populations, matches */
#fp-dna .dna-rank{list-style:none;margin:14px 0 0;padding:0}
#fp-dna .dna-rank li{display:grid;grid-template-columns:minmax(0,1fr) minmax(70px,26%);gap:2px 20px;align-items:center;border-top:1px solid var(--ln);padding:10px 0;font-size:15px;line-height:1.4}
#fp-dna .dna-rank small{display:block;color:var(--mu);font-size:13px}
#fp-dna .dna-rank .br{height:4px;border-radius:2px;background:var(--s2);overflow:hidden}
#fp-dna .dna-rank .br i{display:block;height:100%;background:var(--mu);border-radius:2px}
#fp-dna .dna-eras{display:grid;grid-template-columns:minmax(0,200px) minmax(0,1fr);margin:14px 0 0;font-size:15px}
#fp-dna .dna-eras>div{display:grid;grid-template-columns:subgrid;grid-column:1/-1;gap:2px 32px;border-top:1px solid var(--ln);padding:11px 0}
#fp-dna .dna-eras dt{font-weight:500}
#fp-dna .dna-eras dd{margin:0;color:var(--mu)}

/* lineages */
#fp-dna .dna-lin{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:8px}
#fp-dna .dna-lin h3{margin-top:48px}
#fp-dna .dna-hg{font:400 34px/1.1 Fraunces,Georgia,serif;letter-spacing:-.01em;margin:2px 0 4px;overflow-wrap:anywhere}
#fp-dna .dna-hgl{color:var(--mu);font-size:13.5px;margin:0 0 18px;overflow-wrap:anywhere}
#fp-dna .dna-tl{list-style:none;margin:14px 0 0;padding:0;position:relative}
#fp-dna .dna-tl li{position:relative;padding:0 0 15px 26px}
#fp-dna .dna-tl li::before{content:'';position:absolute;left:5px;top:8px;bottom:-8px;width:1px;background:var(--mu);opacity:.45}
#fp-dna .dna-tl li:last-child::before{display:none}
#fp-dna .dna-tl li::after{content:'';position:absolute;left:1px;top:6px;width:9px;height:9px;border-radius:50%;background:var(--g);border:1.5px solid var(--mu)}
#fp-dna .dna-tl li.me::after{left:-2px;top:3px;width:15px;height:15px;background:var(--ac);border:3px solid var(--g);box-shadow:0 0 0 1.5px var(--ac)}
#fp-dna .dna-tl .nm{font-weight:600;font-size:15px;overflow-wrap:anywhere}
#fp-dna .dna-tl .snp{color:var(--mu);font-size:12.5px;margin-left:8px;overflow-wrap:anywhere}
#fp-dna .dna-tl .age{display:block;color:var(--mu);font-size:13px;line-height:1.35}
#fp-dna .dna-tl li.me .nm{font:500 18px/1.3 Fraunces,Georgia,serif}
#fp-dna .dna-tl li.me .age{color:var(--tx)}
#fp-dna .dna-story{list-style:none;margin:16px 0 0;padding:0;font-size:14.5px;color:var(--mu)}
#fp-dna .dna-story li{margin:0 0 10px;max-width:52ch}
#fp-dna .dna-story b{color:var(--tx);font-weight:500}

/* figures in a row */
#fp-dna .dna-figs{display:flex;flex-wrap:wrap;gap:16px 44px;margin:24px 0 22px;padding:0}
#fp-dna .dna-figs div{display:flex;flex-direction:column-reverse}
#fp-dna .dna-figs dt{color:var(--mu);font-size:13.5px}
#fp-dna .dna-figs dd{margin:0;font:600 30px/1.1 Geist,system-ui,sans-serif;letter-spacing:-.02em}
#fp-dna .dna-figs dd small{font-size:15px;font-weight:500;color:var(--mu);margin-left:3px;letter-spacing:0}

/* traits */
#fp-dna .dna-traits{list-style:none;margin:6px 0 0;padding:0;display:grid;grid-template-columns:1fr 1fr;column-gap:32px}
#fp-dna .dna-traits li{border-top:1px solid var(--ln);padding:12px 0 12px}
#fp-dna .dna-tr{display:flex;align-items:baseline;gap:10px}
#fp-dna .dna-tr .nm{color:var(--mu);font-size:13.5px;flex:1;min-width:0}
#fp-dna .dna-traits .res{display:block;font-size:15.5px;line-height:1.4;margin-top:2px}
#fp-dna .dna-conf{display:inline-flex;gap:3px;flex:none;vertical-align:1px}
#fp-dna .dna-conf i{width:5px;height:5px;border-radius:50%;box-shadow:inset 0 0 0 1px var(--mu);opacity:.55}
#fp-dna .dna-conf i.on{background:var(--mu);opacity:1}
#fp-dna .dna-gt{font-size:13.5px;color:var(--mu);margin:8px 0 0;padding:10px 12px;background:var(--s);border-radius:6px;overflow-wrap:anywhere}
#fp-dna .dna-gt code{font:inherit;color:var(--tx);font-variant-numeric:tabular-nums;margin-right:14px;white-space:nowrap}
#fp-dna .dna-gt p{margin:6px 0 0}
#fp-dna .dna-tgl{background:none;border:0;padding:2px 0;font-size:12.5px;color:var(--mu);text-decoration:underline;text-decoration-color:var(--ln2);text-underline-offset:3px;flex:none}
#fp-dna .dna-tgl:hover{color:var(--tx)}

/* tables, disclosures, scores */
#fp-dna .dna-tbl{width:100%;border-collapse:collapse;margin-top:14px;font-size:14.5px}
#fp-dna .dna-tbl th{text-align:left;font-weight:500;font-size:12.5px;color:var(--mu);padding:0 14px 8px 0;border-bottom:1px solid var(--ln2)}
#fp-dna .dna-tbl td{vertical-align:top;padding:11px 14px 11px 0;border-bottom:1px solid var(--ln);line-height:1.45;overflow-wrap:anywhere}
#fp-dna .dna-tbl td:first-child{font-weight:600}
#fp-dna .dna-tbl td small{display:block;color:var(--mu);font-size:12.5px;font-weight:400;font-variant-numeric:tabular-nums}
#fp-dna .dna-tbl td.mu{color:var(--mu)}
#fp-dna .dna-tbl td.cf,#fp-dna .dna-tbl th.cf{width:1%;white-space:nowrap;padding-right:0}
#fp-dna .dna-disc{border-top:1px solid var(--ln);padding:10px 0}
#fp-dna .dna-dh{display:flex;align-items:center;gap:12px;min-height:36px}
#fp-dna .dna-dh h4{flex:1;min-width:0}
#fp-dna .dna-dh h4 small{display:block;font-weight:400;color:var(--mu);font-size:12.5px}
#fp-dna .dna-show{font-size:13px;color:var(--tx);background:transparent;border:1px solid var(--ln2);border-radius:999px;padding:6px 14px;min-height:32px;flex:none}
#fp-dna .dna-show:hover{border-color:var(--mu)}
#fp-dna .dna-dbody{padding:8px 0 4px;font-size:15px;max-width:62ch;overflow-wrap:anywhere}
#fp-dna .dna-dbody .r{font:500 20px/1.3 Fraunces,Georgia,serif;margin:0 0 6px}
#fp-dna .dna-dbody .mu{color:var(--mu);font-size:14px}
#fp-dna .dna-dbody code{font:inherit;font-variant-numeric:tabular-nums;margin-right:14px;white-space:nowrap}
#fp-dna .dna-all{margin:10px 0 6px}
#fp-dna .dna-prs{list-style:none;margin:8px 0 0;padding:0}
#fp-dna .dna-prs>li{border-top:1px solid var(--ln);padding:14px 0 10px}
#fp-dna .dna-pp{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:4px 28px;align-items:center}
#fp-dna .dna-pp h4 .dna-conf{margin-left:8px}
#fp-dna .dna-pp h4 small{display:block;font-weight:400;color:var(--mu);font-size:12.5px;margin-top:2px}
#fp-dna .dna-track{position:relative;height:34px;margin-top:10px}
#fp-dna .dna-track .ln{position:absolute;left:0;right:0;top:11px;height:1px;background:var(--ln2)}
#fp-dna .dna-track .mid{position:absolute;top:5px;height:13px;background:var(--s2);border-radius:2px}
#fp-dna .dna-track .tk{position:absolute;top:22px;font-size:11px;color:var(--mu);transform:translateX(-50%);font-variant-numeric:tabular-nums;line-height:1}
#fp-dna .dna-track .dot{position:absolute;top:5px;width:13px;height:13px;margin-left:-6.5px;border-radius:50%;background:var(--ac);box-shadow:0 0 0 2px var(--g)}
#fp-dna .dna-track .val{position:absolute;top:-14px;transform:translateX(-50%);font-size:12px;font-weight:600;white-space:nowrap;line-height:1}
#fp-dna .dna-tags{list-style:none;margin:12px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px 18px;font-size:14px;color:var(--mu)}
#fp-dna .dna-tags b{color:var(--tx);font-weight:500;margin-left:5px;font-variant-numeric:tabular-nums}

/* reconstructed ancestors */
#fp-dna .dna-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:20px;margin:28px 0 0;align-items:start}
#fp-dna .dna-card{border:1px solid var(--ln2);border-radius:10px;background:var(--s);padding:22px 22px 20px;min-width:0}
#fp-dna .dna-card h4{font:500 22px/1.2 Fraunces,Georgia,serif;margin:0}
#fp-dna .dna-card .rel{color:var(--mu);font-size:13.5px;margin:3px 0 0}
#fp-dna .dna-rec{display:flex;align-items:baseline;gap:12px;margin:18px 0 8px}
#fp-dna .dna-rec b{font:600 44px/1 Geist,system-ui,sans-serif;letter-spacing:-.03em}
#fp-dna .dna-rec span{color:var(--mu);font-size:14px;line-height:1.35}
#fp-dna .dna-meter{height:4px;border-radius:2px;background:var(--s2);overflow:hidden}
#fp-dna .dna-meter i{display:block;height:100%;background:var(--ac);border-radius:2px}
#fp-dna .dna-card .sub{color:var(--mu);font-size:13px;margin:8px 0 0}
#fp-dna .dna-card h5{font:500 12.5px/1.3 Geist,system-ui,sans-serif;color:var(--mu);margin:20px 0 8px}
#fp-dna .dna-card .dna-leg{font-size:13px;gap:4px 16px;margin-top:9px}
#fp-dna .dna-kv{margin:0;display:grid;grid-template-columns:max-content minmax(0,1fr);gap:5px 16px;font-size:14px}
#fp-dna .dna-kv dt{color:var(--mu)}
#fp-dna .dna-kv dd{margin:0;overflow-wrap:anywhere}
#fp-dna .dna-kv dd small{color:var(--mu);font-size:12.5px;margin-left:6px}
#fp-dna .dna-ct{list-style:none;margin:0;padding:0;font-size:14px}
#fp-dna .dna-ct li{display:flex;align-items:baseline;gap:10px;padding:6px 0;border-top:1px solid var(--ln)}
#fp-dna .dna-ct li:first-child{border-top:0;padding-top:0}
#fp-dna .dna-ct li>span:first-child{flex:1;min-width:0}
#fp-dna .dna-ct small{display:block;color:var(--mu);font-size:12.5px}
#fp-dna .dna-cols{display:flex;align-items:flex-end;gap:3px;height:44px}
#fp-dna .dna-cols i{flex:1;min-width:2px;background:var(--ac);border-radius:2px 2px 0 0}

/* methods */
#fp-dna .dna-list{margin:10px 0 0;padding:0 0 0 20px;max-width:64ch;color:var(--tx)}
#fp-dna .dna-list li{margin:0 0 8px;padding-left:4px;overflow-wrap:anywhere}
#fp-dna .dna-list li::marker{color:var(--mu)}
#fp-dna .dna-dl{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:6px 24px;margin:16px 0 0;font-size:14px}
#fp-dna .dna-dl dt{color:var(--mu)}
#fp-dna .dna-dl dd{margin:0;overflow-wrap:anywhere}
#fp-dna .dna-end{margin:80px 0 0;color:var(--mu);font-size:13px}

/* plain words first; the technical name sits beneath, quieter, with one glossary style everywhere */
#fp-dna .dna-tech{margin:-2px 0 10px;font-size:13px;line-height:1.45;color:var(--mu);letter-spacing:.005em}
#fp-dna h2+.dna-tech{margin:-6px 0 16px;font-size:14px}
#fp-dna .dna-pp .dna-tech{margin:4px 0 0;font-size:12.5px}
#fp-dna .dna-gl{display:inline-grid;place-items:center;vertical-align:-3px;width:22px;height:22px;margin-left:4px;padding:0;border:0;border-radius:50%;background:none;color:var(--mu);opacity:.75}
#fp-dna .dna-gl svg{width:14px;height:14px}
#fp-dna .dna-gl:hover,#fp-dna .dna-gl[aria-expanded=true]{opacity:1;color:var(--tx)}
#fp-dna .dna-gdef{display:block;margin:6px 0 2px;padding:8px 12px;max-width:60ch;border-left:2px solid var(--ac);background:var(--s);border-radius:0 6px 6px 0;font-size:13.5px;line-height:1.5;color:var(--tx)}
#fp-dna .dna-fold{margin:6px 0 0}
#fp-dna .dna-fb{margin-top:6px}
/* the parts: a quiet marker in the flow, and the top of a two-level index */
#fp-dna .dna-part{padding:96px 0 0;margin-bottom:-56px}
#fp-dna .dna-part p{display:flex;align-items:center;gap:12px;margin:0;font:500 15px/1.3 Geist,system-ui,sans-serif;color:var(--ac)}
#fp-dna .dna-part p::after{content:'';flex:1;height:1px;background:var(--ln2)}
#fp-dna .dna-part+.dna-sec{border-top:0;margin-top:0}
#fp-dna .dna-idx ol ol{border:0;margin:2px 0 10px}
#fp-dna .dna-idx .pt{color:var(--tx);font-weight:500;font-size:14px;padding-top:10px}
#fp-dna .dna-idx ol ol button{padding:5px 0 5px 28px;font-size:13.5px}
#fp-dna .dna-idx .pt[aria-current="true"]{border-left-color:transparent}
#fp-dna .dna-idx li:first-child>.pt[aria-current="true"]{border-left-color:var(--ac)}
#fp-dna .dna-sub{display:none}
#fp-dna .dna-idx .ptl{display:block;color:var(--tx);font-weight:500;font-size:14px;line-height:1.35;padding:12px 0 4px 16px}
#fp-dna .dna-idx li[data-pt]>.pt,#fp-dna .dna-idx .pt .sh{display:none}
/* percentile bars read on their own: the meaning of each end, the typical middle, the result in words */
#fp-dna .dna-psay{margin:6px 0 0;font-size:15px;line-height:1.45}
#fp-dna .dna-psay span{display:block;color:var(--mu);font-size:13.5px;margin-top:2px}
#fp-dna .dna-track .typ{position:absolute;left:50%;top:24px;transform:translateX(-50%);font-size:11.5px;color:var(--mu);line-height:1}
#fp-dna .dna-track .end{position:absolute;top:24px;font-size:12px;color:var(--mu);line-height:1.2;max-width:48%}
#fp-dna .dna-track .end.l{left:0}#fp-dna .dna-track .end.r{right:0;text-align:right}
#fp-dna .dna-prs .dna-track{height:58px;margin-top:16px}
#fp-dna .dna-prs .dna-track .tk{top:21px;font-size:11px}#fp-dna .dna-prs .dna-track .tk.l{transform:none}#fp-dna .dna-prs .dna-track .tk.r{transform:translateX(-100%)}
#fp-dna .dna-prs .dna-track .end{top:38px}
#fp-dna .dna-glf{margin:-4px 0 12px;font-size:12.5px}
#fp-dna h2+.dna-tech+.dna-glf{margin:-10px 0 16px}
/* two comparisons on one score: the filled dot is people of similar ancestry, the ring is Europeans */
#fp-dna .dna-track .dot.e{top:2px;width:19px;height:19px;margin-left:-9.5px;background:transparent;box-shadow:none;border:1.5px solid var(--tx);box-sizing:border-box;opacity:.55}
#fp-dna .dna-pair{display:flex;flex-wrap:wrap;gap:2px 18px;margin:6px 0 0;font-size:13.5px;color:var(--mu)}
#fp-dna .dna-pair b{color:var(--tx);font-weight:600;font-variant-numeric:tabular-nums;margin-left:4px}
#fp-dna .dna-pair i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;vertical-align:0}
#fp-dna .dna-pair i.a{background:var(--ac)}#fp-dna .dna-pair i.e{border:1.5px solid var(--tx);opacity:.6;box-sizing:border-box}
/* where a measure sits among Europeans and among everyone (1000 Genomes) */
#fp-dna .dna-cmp{margin:18px 0 0;max-width:620px}
#fp-dna .dna-cmp .say{margin:0 0 10px;font-size:15px;line-height:1.45}
#fp-dna .dna-cmpr{display:grid;grid-template-columns:84px minmax(0,1fr);gap:10px;align-items:center;min-height:24px}
#fp-dna .dna-cmpr .lb{font-size:12.5px;color:var(--mu)}
#fp-dna .dna-cmpr>b{font-size:12.5px;font-weight:600;text-align:right;font-variant-numeric:tabular-nums}
#fp-dna .dna-cmpr .bar{position:relative;height:18px}
#fp-dna .dna-cmpr .bar:before{content:'';position:absolute;left:0;right:0;top:8.5px;height:1px;background:var(--ln2)}
#fp-dna .dna-cmpr .band{position:absolute;top:4px;height:10px;background:var(--s2);box-shadow:inset 0 0 0 1px var(--ln2);border-radius:2px}
#fp-dna .dna-cmpr .med{position:absolute;top:2px;width:1.5px;height:14px;margin-left:-.75px;background:var(--mu)}
#fp-dna .dna-cmpr .ct{position:absolute;top:0;width:9px;height:18px;margin-left:-4.5px;cursor:default}
#fp-dna .dna-cmpr .ct:after{content:'';position:absolute;left:4px;top:3px;width:1px;height:12px;background:var(--mu);opacity:.45}
#fp-dna .dna-cmpr .me{position:absolute;top:2.5px;width:13px;height:13px;margin-left:-6.5px;border-radius:50%;background:var(--ac);box-shadow:0 0 0 2px var(--g)}
#fp-dna .dna-cmp .ends{display:grid;grid-template-columns:84px minmax(0,1fr);gap:10px;font-size:12px;color:var(--mu);margin-top:4px;line-height:1.3}
#fp-dna .dna-cmp .ends span:nth-child(2){display:flex;justify-content:space-between;gap:12px}
#fp-dna .dna-cmp .ends em{font-style:normal;max-width:48%}#fp-dna .dna-cmp .ends em+em{text-align:right}
#fp-dna .dna-cmp .dna-tech{margin-top:8px}#fp-dna .dna-cmp+.dna-tech{margin-top:12px}
#fp-dna .dna-freq{display:block;color:var(--mu);font-size:13.5px;margin-top:3px}
/* the one population that fits best: a name, large; the finer mix sits beneath it, quieter */
#fp-dna .dna-best{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 18px;margin:14px 0 0}
#fp-dna .dna-best b{font:400 clamp(44px,7.4vw,68px)/1 Fraunces,Georgia,serif;letter-spacing:-.025em;font-variation-settings:'opsz' 144}
#fp-dna .dna-best .dna-conf{align-self:center}
#fp-dna .dna-best+.dna-say{margin-top:12px}
#fp-dna .dna-quiet .dna-seglab{display:flex;align-items:center;gap:10px;margin-top:30px}
#fp-dna .dna-quiet .dna-leg{font-size:13px}
/* period by period: oldest at the top, a rail down to the present */
#fp-dna .dna-per{list-style:none;margin:20px 0 0;padding:0}
#fp-dna .dna-per>li{display:grid;grid-template-columns:minmax(0,170px) minmax(0,1fr);column-gap:28px}
#fp-dna .dna-per .w{padding:13px 0 20px;text-align:right}
#fp-dna .dna-per .w b{display:block;font:500 16px/1.3 Fraunces,Georgia,serif}
#fp-dna .dna-per .w span{display:block;color:var(--mu);font-size:13px;line-height:1.4;font-variant-numeric:tabular-nums}
#fp-dna .dna-per .g{position:relative;padding:13px 0 20px 26px;border-left:1px solid var(--ln2)}
#fp-dna .dna-per>li:first-child .g{border-image:linear-gradient(transparent 20px,var(--ln2) 20px) 1}
#fp-dna .dna-per>li:last-child .g{border-image:linear-gradient(var(--ln2) 20px,transparent 20px) 1}
#fp-dna .dna-per .g::before{content:'';position:absolute;left:-6px;top:17px;width:11px;height:11px;border-radius:50%;background:var(--g);border:2px solid var(--ac)}
#fp-dna .dna-per li[data-c="high"] .g::before,#fp-dna .dna-per li[data-c="medium"] .g::before{background:var(--ac)}
#fp-dna .dna-per .nm{font-size:16.5px;font-weight:500;line-height:1.35;margin:0}
#fp-dna .dna-per .nm .dna-conf{margin-left:10px}
#fp-dna .dna-per .when{color:var(--mu);font-size:14px;margin:2px 0 0}
#fp-dna .dna-per .also{color:var(--mu);font-size:13.5px;margin:6px 0 0}
#fp-dna .dna-per .dna-tech{margin:4px 0 0;font-size:12.5px;overflow-wrap:anywhere}
#fp-dna .dna-calm{position:relative;margin:22px 0 0;padding-left:18px;color:var(--mu);font-size:14.5px;max-width:62ch}
#fp-dna .dna-calm::before{content:'';position:absolute;left:0;top:.62em;width:8px;height:8px;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--mu)}
/* selection: one row per locus, the two copies as two marks */
#fp-dna .dna-sx{list-style:none;margin:16px 0 0;padding:0}
#fp-dna .dna-sx li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 20px;align-items:center;border-top:1px solid var(--ln);padding:11px 0}
#fp-dna .dna-sx b{font-weight:600;font-size:15px;font-style:italic}
#fp-dna .dna-sx small{display:block;color:var(--mu);font-size:13.5px;line-height:1.4}
#fp-dna .dna-sx .cp{font-size:13.5px;color:var(--mu);white-space:nowrap;display:flex;align-items:center;gap:8px}
#fp-dna .dna-cp{display:inline-flex;gap:4px}
#fp-dna .dna-cp i{width:9px;height:9px;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--ac)}
#fp-dna .dna-cp i.on{background:var(--ac)}
#fp-dna .dna-cp i.half{background:linear-gradient(90deg,var(--ac) 50%,transparent 50%)}
/* eye and hair colour */
#fp-dna .dna-pig{display:grid;grid-template-columns:1fr 1fr;gap:30px 44px;margin:20px 0 0}
#fp-dna .dna-pigc{min-width:0}
#fp-dna .dna-pigc .k{color:var(--mu);font-size:13.5px;margin:0}
#fp-dna .dna-pigc .a{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;font:400 30px/1.15 Fraunces,Georgia,serif;letter-spacing:-.01em;margin:2px 0 14px}
#fp-dna .dna-pigc .dna-cap{margin-top:8px}
/* the direct-effect share of a score, beside its confidence */
#fp-dna .dna-dir{display:inline-block;margin-left:8px;font:500 11.5px/1 Geist,system-ui,sans-serif;color:var(--mu);border:1px solid var(--ln2);border-radius:999px;padding:3px 8px;vertical-align:1px;white-space:nowrap}
/* a closer look: zoom controls under each map, one chromosome enlarged on request */
#fp-dna .dna-pca .plot{touch-action:pan-y;cursor:grab;user-select:none;-webkit-user-select:none}
#fp-dna .dna-pca.drag .plot{cursor:grabbing}
#fp-dna .dna-zc{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:10px 0 0}
#fp-dna .dna-zc button{font-size:13px;line-height:1;color:var(--tx);background:none;border:1px solid var(--ln2);border-radius:999px;min-width:34px;min-height:34px;padding:0 12px}
#fp-dna .dna-zc button:hover{border-color:var(--mu)}
#fp-dna .dna-zc button[disabled]{opacity:.4;cursor:default}
#fp-dna .dna-zc span{font-size:12.5px;color:var(--mu);margin-left:6px}
#fp-dna .dna-paint .n{font:inherit;font-size:11.5px;color:var(--mu);text-align:right;font-variant-numeric:tabular-nums;line-height:1;background:none;border:0;padding:3px 0;border-radius:3px}
#fp-dna .dna-paint .n:hover,#fp-dna .dna-paint .n[aria-expanded=true]{color:var(--ac)}
#fp-dna .dna-zoomc{margin:16px 0 4px;padding:14px 16px 30px;border:1px solid var(--ln2);border-radius:10px;background:var(--s)}
#fp-dna .dna-zh{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;margin:0 0 12px;font-size:14px}
#fp-dna .dna-zh span{color:var(--mu);font-size:13px;flex:1}
#fp-dna .dna-zoomc .dna-paint.big{grid-template-columns:0 minmax(0,1fr);column-gap:0}
#fp-dna .dna-zoomc .dna-paint.big .n{visibility:hidden}
#fp-dna .dna-zoomc .dna-body{height:28px;border-radius:8px}
#fp-dna .dna-zoomc .dna-body.two{height:44px;border-radius:6px}
#fp-dna .dna-ticks{position:relative;height:14px;margin-top:6px}
#fp-dna .dna-ticks span{position:absolute;top:0;transform:translateX(-50%);font-size:11px;color:var(--mu);white-space:nowrap;font-variant-numeric:tabular-nums}
#fp-dna .dna-ticks span:first-child{transform:none}#fp-dna .dna-ticks span:last-child{transform:translateX(-100%)}

/* inside the page, under the DNA tab: the atlas fills the area below the header and scrolls on its own */
#fp-dna.dna-in{position:absolute;inset:0;z-index:auto}
body .main>#fdna{overflow:hidden;background:var(--ink,#060913)}
@media(max-width:940px){html.fdna-on{overflow:hidden}body .main>#fdna{position:fixed!important;inset:auto!important;left:0!important;right:0!important;top:var(--fdna-top,56px)!important;bottom:var(--fdna-bot,0px)!important;z-index:25!important}}
#fp-dna .dna-wait{padding:96px 32px;color:var(--mu);font-size:15px;text-align:center}
/* whose page: the viewer's own first, then the others they may open */
#fp-dna .dna-pick{display:flex;align-items:stretch;gap:2px;min-width:0;flex:0 1 auto;overflow-x:auto;scrollbar-width:none;margin:-11px 0}
#fp-dna .dna-pick::-webkit-scrollbar{display:none}
#fp-dna .dna-pick button{background:none;border:0;border-bottom:2px solid transparent;padding:14px 10px 12px;font-size:14.5px;line-height:1.2;color:var(--mu);white-space:nowrap}
#fp-dna .dna-pick button:hover{color:var(--tx)}
#fp-dna .dna-pick button[aria-current="true"]{color:var(--tx);border-bottom-color:var(--ac)}
#fp-dna .dna-pick button:first-child{padding-left:0}
#fp-dna .dna-pick small{font-size:12.5px;color:var(--mu);margin-left:6px}
/* a page with no results yet: the chromosomes are drawn unread, waiting for a file */
#fp-dna.dna-solo .dna-wrap{display:block;max-width:880px}
#fp-dna.dna-solo .dna-main{max-width:680px}
#fp-dna .dna-karyo.blank rect{fill:none;stroke:var(--ln2);stroke-width:1}
#fp-dna .dna-up{padding-top:56px}
#fp-dna .dna-hup{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-areas:"a b" "c b";column-gap:48px;align-items:start}
#fp-dna .dna-hup .dna-ha{grid-area:a}#fp-dna .dna-hup .dna-hc{grid-area:c}#fp-dna .dna-hup .dna-up{grid-area:b;padding-top:8px}
@media(max-width:860px){#fp-dna .dna-hup{grid-template-columns:minmax(0,1fr);grid-template-areas:"a" "b" "c"}#fp-dna .dna-hup .dna-up{padding-top:20px}}
#fp-dna .dna-up h2{font-size:clamp(28px,4.2vw,38px)}
#fp-dna .dna-drop{position:relative;display:grid;gap:4px;justify-items:start;margin:26px 0 0;padding:22px 22px 20px;border:1px dashed var(--ln2);border-radius:10px;transition:border-color .15s,background .15s}
#fp-dna .dna-drop.on{border-color:var(--ac);background:var(--acs)}
#fp-dna .dna-drop input{position:absolute;width:1px;height:1px;opacity:0}
#fp-dna .dna-drop label{font-size:15px;color:var(--tx);border:1px solid var(--ln2);border-radius:999px;padding:10px 18px;min-height:42px;cursor:pointer;background:var(--s)}
#fp-dna .dna-drop label:hover{border-color:var(--mu)}
#fp-dna .dna-drop input:focus-visible+label{outline:2px solid var(--ac);outline-offset:3px}
#fp-dna .dna-drop span{color:var(--mu);font-size:13.5px}
#fp-dna .dna-chosen{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 14px;margin:16px 0 0;font-size:15px;overflow-wrap:anywhere}
#fp-dna .dna-chosen small{color:var(--mu);font-size:13px}
#fp-dna .dna-send{margin-top:18px;background:var(--tx);color:var(--g);border-color:var(--tx)}
#fp-dna .dna-send:hover{background:var(--tx);opacity:.9}
#fp-dna .dna-send[disabled]{opacity:.5;cursor:default}
#fp-dna .dna-bar{height:3px;border-radius:2px;background:var(--s2);overflow:hidden;margin:18px 0 0;max-width:420px}
#fp-dna .dna-bar i{display:block;height:100%;width:0;background:var(--ac);transition:width .2s}
#fp-dna .dna-st{margin:14px 0 0;font-size:14.5px;color:var(--mu);min-height:22px}
#fp-dna .dna-st.bad{color:#ff9a8f}html[data-theme="day"] #fp-dna .dna-st.bad{color:#A3352B}
#fp-dna .dna-got{display:flex;gap:12px;align-items:baseline;margin:26px 0 0;font:400 22px/1.3 Fraunces,Georgia,serif}
#fp-dna .dna-got::before{content:'';flex:none;width:9px;height:9px;border-radius:50%;background:var(--ac);transform:translateY(-3px)}
#fp-dna .dna-got+p{margin:8px 0 0 21px;color:var(--mu);font-size:14px}
#fp-dna .dna-again{margin:6px 0 0 21px}
#fp-dna .dna-rep-v{color:var(--mu);font-size:13.5px;margin:6px 0 0}

/* tooltip */
#fp-dna .dna-tip{position:fixed;z-index:6;max-width:260px;padding:10px 12px;background:var(--s);color:var(--tx);border:1px solid var(--ln2);border-radius:8px;font-size:13px;line-height:1.45;pointer-events:none;box-shadow:0 6px 24px rgba(0,0,0,.28)}
#fp-dna .dna-tip b{font-weight:600}
#fp-dna .dna-tip span{color:var(--mu);display:block}

/* the one reveal */
#fp-dna.dna-anim .dna-sec{transition:opacity .9s ease,transform .9s cubic-bezier(.2,.7,.2,1)}
#fp-dna.dna-anim .dna-sec:not(.in){opacity:0;transform:translateY(16px)}

@media(max-width:1180px){
#fp-dna .dna-cf button{padding:0 9px}
#fp-dna .dna-cf button span:last-child{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
#fp-dna .dna-brand small{display:none}}
@media(max-width:860px){
#fp-dna .dna-wrap{display:block;padding:0 16px 96px}
#fp-dna .dna-top{padding:10px 16px;flex-wrap:wrap;row-gap:8px}
#fp-dna .dna-brand,#fp-dna .dna-pick{flex:1 1 0}
#fp-dna.dna-solo .dna-wrap{padding:0 16px 96px}
#fp-dna .dna-tools{order:3;flex:1 0 100%;justify-content:space-between}
#fp-dna .dna-q{flex:1 1 0}
#fp-dna .dna-idx{position:sticky;top:var(--top);z-index:3;padding:0;margin:0 -16px;background:var(--g);border-bottom:1px solid var(--ln);max-height:none;overflow:visible}
#fp-dna .dna-idx ol{display:flex;gap:4px;overflow-x:auto;border:0;padding:0 12px;scrollbar-width:none}
#fp-dna .dna-idx ol::-webkit-scrollbar{display:none}
#fp-dna .dna-idx button{white-space:nowrap;border-left:0;border-bottom:2px solid transparent;margin:0;padding:12px 8px 10px}
#fp-dna .dna-idx button[aria-current="true"]{border-bottom-color:var(--ac)}
#fp-dna .dna-idx ol ol{display:none}
#fp-dna .dna-idx .pt{padding-top:12px;font-size:14px}
#fp-dna .dna-idx li:first-child>.pt[aria-current="true"],#fp-dna .dna-idx .pt[aria-current="true"]{border-bottom-color:var(--ac)}
#fp-dna .dna-sub:not([hidden]){display:flex;gap:2px;overflow-x:auto;scrollbar-width:none;padding:0 12px;border-top:1px solid var(--ln)}
#fp-dna .dna-sub::-webkit-scrollbar{display:none}
#fp-dna .dna-sub button{font-size:13px;color:var(--mu);padding:9px 8px 8px;width:auto;flex:none}
#fp-dna .dna-sub button[aria-current="true"]{color:var(--tx)}
#fp-dna .dna-part{padding-top:56px;margin-bottom:-40px}
#fp-dna .dna-idx .ptl,#fp-dna .dna-idx .pt .lg{display:none}
#fp-dna .dna-idx .pt .sh{display:inline}
#fp-dna .dna-idx ol.dna-parts{display:flex;gap:0;margin:7px 12px 6px;padding:2px;border:1px solid var(--ln2);border-radius:999px;overflow:hidden}
#fp-dna .dna-idx ol.dna-parts>li{flex:1 1 auto;min-width:0;display:flex}
#fp-dna .dna-idx ol.dna-parts>li>.pt{display:block;flex:1;text-align:center;border:0;border-radius:999px;padding:7px 8px;font-size:13px;font-weight:500;color:var(--mu);white-space:nowrap}
#fp-dna .dna-idx ol.dna-parts>li>.pt[aria-current="true"]{background:var(--s2);color:var(--tx);border:0}
#fp-dna .dna-sub:not([hidden]){-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 14px,#000 calc(100% - 28px),transparent);mask-image:linear-gradient(90deg,transparent 0,#000 14px,#000 calc(100% - 28px),transparent)}
#fp-dna .dna-sub button{padding:7px 8px 7px;font-size:12.5px}
#fp-dna .dna-tools{flex-wrap:wrap;row-gap:8px}
#fp-dna .dna-q{flex:1 1 100%}
#fp-dna .dna-cf{flex:1 1 100%}
#fp-dna .dna-cf button{flex:1 1 0;justify-content:center;padding:0 4px;gap:5px;font-size:12px}
#fp-dna .dna-cf button span:last-child{position:static;width:auto;height:auto;overflow:visible;clip-path:none}
/* on a phone the top bar scrolls away with the page; the two-row index stays */
#fp-dna .dna-top{position:relative}
#fp-dna .dna-idx{top:0}
#fp-dna{scroll-padding-top:calc(var(--idxh,46px) + 14px)}
#fp-dna .dna-sec,#fp-dna .dna-sec h2,#fp-dna .dna-part{scroll-margin-top:calc(var(--idxh,46px) + 14px)}
#fp-dna .dna-count{top:var(--idxh,46px)}
#fp-dna .dna-sec{padding-top:56px}#fp-dna .dna-sec+.dna-sec{margin-top:56px}
#fp-dna .dna-hero{padding-top:44px}
#fp-dna h3{margin-top:48px}
#fp-dna .dna-lin,#fp-dna .dna-traits{grid-template-columns:1fr}
#fp-dna .dna-lin{gap:0}
#fp-dna .dna-pp{grid-template-columns:1fr}
#fp-dna .dna-pp .dna-track{margin-top:20px}}
@media(max-width:560px){
#fp-dna .dna-print{display:none}
#fp-dna .dna-calc,#fp-dna .dna-eras,#fp-dna .dna-hl li{grid-template-columns:minmax(0,1fr)}
#fp-dna .dna-calc dd{padding:6px 0 14px}
#fp-dna .dna-hl .dna-conf{margin:2px 0 4px}
#fp-dna .dna-stat{grid-template-columns:1fr}
#fp-dna .dna-nean{grid-template-columns:1fr}
#fp-dna .dna-cmpr,#fp-dna .dna-cmp .ends{grid-template-columns:68px minmax(0,1fr);gap:8px}
#fp-dna .dna-karyo{height:88px;margin-top:32px}
#fp-dna .dna-paint{row-gap:8px;column-gap:8px;grid-template-columns:18px minmax(0,1fr)}
#fp-dna .dna-figs{gap:14px 32px}
#fp-dna .dna-tbl thead{display:none}
#fp-dna .dna-tbl tr{display:block;border-bottom:1px solid var(--ln);padding:11px 0}
#fp-dna .dna-tbl td{display:block;border:0;padding:1px 0;width:auto}
#fp-dna .dna-tbl td:not(:first-child):not(.cf)[data-l]::before{content:attr(data-l) ' ';color:var(--mu);font-size:12.5px;margin-right:4px}
#fp-dna .dna-tbl td.cf{padding-top:6px}
#fp-dna .dna-card{padding:18px 16px 16px}
#fp-dna .dna-pig{grid-template-columns:minmax(0,1fr)}
#fp-dna .dna-per>li{grid-template-columns:minmax(0,1fr)}
#fp-dna .dna-per .w{text-align:left;padding:13px 0 0 26px;border-left:1px solid var(--ln2);position:relative}
#fp-dna .dna-per .w::before{content:'';position:absolute;left:-6px;top:17px;width:11px;height:11px;border-radius:50%;background:var(--g);border:2px solid var(--ac)}
#fp-dna .dna-per li[data-c="high"] .w::before,#fp-dna .dna-per li[data-c="medium"] .w::before{background:var(--ac)}
#fp-dna .dna-per .w span{margin-top:1px}
#fp-dna .dna-per .g{padding-top:6px}
#fp-dna .dna-per .g::before{display:none}
#fp-dna .dna-per>li:first-child .g,#fp-dna .dna-per>li:last-child .g{border-image:none}
#fp-dna .dna-per>li:first-child .w{border-image:linear-gradient(transparent 20px,var(--ln2) 20px) 1}
#fp-dna .dna-per>li:last-child .g{border-left-color:transparent}
#fp-dna .dna-sx li{grid-template-columns:minmax(0,1fr)}}
@media(pointer:coarse){#fp-dna .dna-btn,#fp-dna .dna-q input{min-height:44px}#fp-dna .dna-cf button{min-height:40px}#fp-dna .dna-show{min-height:40px}#fp-dna .dna-tgl,#fp-dna .dna-more,#fp-dna .dna-link{padding:10px 0}}
@media(prefers-reduced-motion:reduce){#fp-dna.dna-anim .dna-sec{transition:none;opacity:1;transform:none}}
@media print{
html,body{overflow:visible!important;height:auto!important;background:#fff!important}
body>*:not(#fp-dna){display:none!important}
#fp-dna{position:static;inset:auto;overflow:visible;background:#fff;color:#14233B;--g:#FFFFFF;--s:#F4F6F3;--s2:#ECEFEB;--ln:#D5DBD8;--ln2:#BCC5C2;--tx:#14233B;--mu:#55677A;--ac:#B8862B;color-scheme:light;font-size:11pt}
#fp-dna .dna-top,#fp-dna .dna-idx,#fp-dna .dna-tip,#fp-dna .dna-show,#fp-dna .dna-tgl,#fp-dna .dna-more,#fp-dna .dna-all,#fp-dna .dna-count,#fp-dna .dna-hl .dna-link{display:none!important}
#fp-dna .dna-wrap{display:block;padding:0;max-width:none}
#fp-dna .dna-main{max-width:none}
#fp-dna .dna-sec{opacity:1!important;transform:none!important;padding-top:28px}
#fp-dna .dna-sec+.dna-sec{break-before:page;margin-top:0;border:0}
#fp-dna .dna-fig,#fp-dna .dna-disc,#fp-dna .dna-card,#fp-dna .dna-traits li,#fp-dna .dna-prs li,#fp-dna .dna-tl li,#fp-dna tr{break-inside:avoid}
#fp-dna h2,#fp-dna h3{break-after:avoid}
#fp-dna *{-webkit-print-color-adjust:exact;print-color-adjust:exact}}`;

  /* ---------- building blocks ---------- */
  /* one whole split into parts: [{label,v,hex,list?,ci?}] */
  function segBar(parts,opts){
    opts=opts||{};const tot=parts.reduce((a,p)=>a+p.v,0)||1;
    const name=opts.name||'';
    const aria=name+': '+parts.map(p=>p.label+' '+pct(p.v)).join(', ');
    const spans=parts.map(p=>{
      const share=p.v/tot*100,inside=!opts.thin&&share>=(opts.minLabel||8);
      const more=p.list?p.list.map(x=>`<span>${esc(x.label)} ${esc(pct(x.v))}</span>`).join(''):p.ci&&p.ci.length===2?`<span>${esc(rangeText(p.ci))}</span>`:'';
      const t=tip(`<b>${sw(cv(p.hex))}${esc(p.label)}</b><span>${esc(pct(p.v))}${opts.what?' '+esc(opts.what):''}</span>${more}`);
      return`<span data-t="${t}" style="flex-grow:${share.toFixed(3)};background:${cv(p.hex)};color:${ctv(p.hex)}">${inside?`<em>${esc(pct(p.v))}</em>`:''}</span>`}).join('');
    return`<div class="dna-seg${opts.thin?' thin':''}" role="img" aria-label="${esc(aria)}">${spans}</div>`;
  }
  const rangeText=ci=>T(`${fmt(ci[0],1)} to ${fmt(ci[1],1)}`,`de ${fmt(ci[0],1)} à ${fmt(ci[1],1)}`);
  function legend(parts,plain){
    return`<ul class="dna-leg"${plain?'':' aria-hidden="true"'}>${parts.map(p=>`<li>${sw(cv(p.hex))}${esc(p.label)}<b>${esc(pct(p.v))}</b>${p.ci&&p.ci.length===2&&num(p.ci[0])?`<small>${esc(rangeText(p.ci))}</small>`:''}</li>`).join('')}</ul>`;
  }
  /* a share is printed inside its block only where it fits; otherwise the legend carries it */
  function fitLabels(){
    if(!root)return;
    root.querySelectorAll('.dna-seg:not(.thin)').forEach(bar=>{const leg=bar.nextElementSibling&&bar.nextElementSibling.classList.contains('dna-leg')?bar.nextElementSibling:null;
      if(!bar.clientWidth)return;
      [...bar.children].forEach((sp,i)=>{const em=sp.querySelector('em');
        if(em){sp.classList.remove('nolab');sp.classList.toggle('nolab',em.offsetWidth+14>sp.clientWidth)}})});
  }
  const partsOf=(o,hexFn)=>Object.entries(obj(o)||{}).filter(([k,v])=>num(+v)&&+v>0).map(([k,v])=>({label:k,v:+v,hex:hexFn(k)})).sort((a,b)=>b.v-a.v);
  /* shares with their intervals; the many tiny ones fold into one "Other" block that lists them */
  function admixParts(simple,detail,min){
    const d=obj(detail)||{};let ps=partsOf(simple,()=>'');
    if(!ps.length)ps=Object.entries(d).filter(([k,v])=>obj(v)&&num(v.pct)&&v.pct>0).map(([k,v])=>({label:k,v:v.pct})).sort((a,b)=>b.v-a.v);
    ps.forEach(p=>{const ci=obj(d[p.label])&&arr(d[p.label].ci95);if(ci&&ci.length===2&&num(ci[0])&&num(ci[1]))p.ci=ci});
    let big=ps.filter(p=>p.v>=min);const small=ps.filter(p=>p.v<min);
    if(!big.length){big=ps;small.length=0}
    const col=distinct(big.map(p=>p.label));big.forEach(p=>p.hex=col[p.label]);
    if(small.length===1)big.push({...small[0],hex:GREY});
    else if(small.length)big.push({label:T(`Other, ${small.length} groups`,`Autres, ${small.length} groupes`),v:small.reduce((a,p)=>a+p.v,0),hex:GREY,list:small});
    return big;
  }
  const srTable=(cap,head,rows)=>`<div class="dna-sr"><table><caption>${esc(cap)}</caption><thead><tr>${head.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>i?`<td>${esc(c)}</td>`:`<th scope="row">${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  function disclosure(title,sub,body,conf){
    const id=nid('d');
    return`<div class="dna-disc"${fa(conf)}><div class="dna-dh"><h4>${esc(title)}${sub?`<small>${esc(sub)}</small>`:''}</h4>${dots(conf)}<button type="button" class="dna-show" aria-expanded="false" aria-controls="${id}" data-show="${id}">${esc(T('Show','Afficher'))}</button></div><div class="dna-dbody" id="${id}" hidden>${body}</div></div>`;
  }
  const showAll=()=>`<button type="button" class="dna-link dna-all" data-all aria-pressed="false">${esc(T('Open all','Tout ouvrir'))}</button>`;
  /* rows: [{c:confidence, cells:[html]}]; cells are already escaped */
  function table(head,rows,n){
    if(!rows.length)return'';
    const cf=rows.some(r=>confKey(r.c));
    const trs=rows.map(r=>`<tr${fa(r.c)}>${r.cells.map((c,i)=>`<td${i?` data-l="${esc(head[i]||'')}"`:''}>${c}</td>`).join('')}${cf?`<td class="cf">${dots(r.c)}</td>`:''}</tr>`);
    const[id,h,b]=cap(trs,n||12);
    return`<table class="dna-tbl"><thead><tr>${head.map(x=>`<th scope="col">${esc(x)}</th>`).join('')}${cf?`<th scope="col" class="cf">${esc(T('Confidence','Confiance'))}</th>`:''}</tr></thead><tbody id="${id}">${h}</tbody></table>${b}`;
  }
  const figs=list=>{list=list.filter(f=>num(f[0])||str(f[0]));
    return list.length?`<dl class="dna-figs">${list.map(f=>`<div><dt>${esc(f[1])}</dt><dd>${esc(num(f[0])?fmt(f[0],f[3]==null?(f[2]?1:0):f[3]):f[0])}${f[2]?`<small>${esc(f[2])}</small>`:''}</dd></div>`).join('')}</dl>`:''};
  /* one glossary: a technical term, and a sentence behind a small "i" that opens in place */
  const GL={
    admix:['Comparing your DNA with groups of people living today, to estimate what share resembles each group. The shares are estimates, with a range.','Comparer votre ADN à des groupes de personnes actuelles, pour estimer la part qui ressemble à chacun. Ce sont des estimations, avec une marge.'],
    calc:['Free public tools that each split the world into their own set of groups; useful side by side, not one by one.','Des outils publics gratuits qui découpent chacun le monde en groupes à leur façon ; utiles côte à côte, pas un par un.'],
    paint:['Each chromosome is read stretch by stretch and each stretch is coloured by the population it most resembles.','Chaque chromosome est lu portion par portion, et chaque portion est colorée selon la population qu’elle rappelle le plus.'],
    pca:['A map drawn from DNA alone: people with similar DNA land close together. The two axes are the two biggest patterns of difference among the reference people.','Une carte dessinée à partir de l’ADN seul : les personnes à l’ADN proche se retrouvent côte à côte. Les deux axes sont les deux plus grandes différences entre les personnes de référence.'],
    three:['Almost all Europeans descend from three ancient groups: western hunter-gatherers (WHG), early farmers from Anatolia (EEF) and herders from the steppe north of the Black Sea (Steppe).','Presque tous les Européens descendent de trois groupes anciens : chasseurs-cueilleurs de l’Ouest (WHG), premiers agriculteurs venus d’Anatolie (EEF) et pasteurs des steppes au nord de la mer Noire (Steppe).'],
    nean:['Neanderthals were an ancient human group. People outside Africa carry about 2% of their DNA from encounters some 50,000 years ago.','Les Néandertaliens étaient un groupe humain ancien. Les personnes hors d’Afrique portent environ 2 % de leur ADN, hérité de rencontres il y a quelque 50 000 ans.'],
    ancient:['Your DNA set beside the DNA read from ancient skeletons, to see which past populations you are closest to.','Votre ADN placé à côté de l’ADN lu sur des squelettes anciens, pour voir de quelles populations passées vous êtes le plus proche.'],
    sel:['Variants that became common because they helped people survive, for example digesting milk as an adult.','Des variants devenus fréquents parce qu’ils aidaient à survivre, par exemple digérer le lait à l’âge adulte.'],
    haplo:['A haplogroup is a branch on the family tree of all humans. The Y chromosome passes from father to son and mitochondrial DNA (mtDNA) from mother to child, almost unchanged, so each names one line far back in time.','Un haplogroupe est une branche de l’arbre de toute l’humanité. Le chromosome Y passe de père en fils et l’ADN mitochondrial (ADNmt) de mère en enfant, presque sans changement : chacun nomme une lignée très ancienne.'],
    roh:['Long stretches where the copy from your mother and the copy from your father are the same. A few short ones are normal; many long ones mean the parents were related.','De longues portions où la copie de votre mère et celle de votre père sont identiques. Quelques courtes sont normales ; beaucoup de longues signifient des parents apparentés.'],
    het:['How often your two copies differ at the places read. It reflects how mixed and how distant your ancestors were.','La fréquence à laquelle vos deux copies diffèrent aux positions lues. Elle reflète la diversité et l’éloignement de vos ancêtres.'],
    rare:['Spellings at one place in the DNA that fewer than 1 in 200 people carry. On a testing chip, many are reading errors.','Des lettres, à une position de l’ADN, que moins d’une personne sur 200 porte. Sur une puce, beaucoup sont des erreurs de lecture.'],
    marker:['One place in the DNA where people differ by a single letter (a SNP). Your two letters there are your genotype.','Une position de l’ADN où les gens diffèrent d’une seule lettre (un SNP). Vos deux lettres à cet endroit forment votre génotype.'],
    prs:['A score adding up many small genetic effects, then compared with 100 people of similar ancestry and with 100 Europeans. It shows a tendency, not a certainty.','Un score qui additionne de nombreux petits effets génétiques, puis comparé à 100 personnes d’ascendance proche et à 100 Européens. Il montre une tendance, pas une certitude.'],
    clinvar:['ClinVar is a public database where laboratories record which variants cause disease. A chip reading of a rare variant needs a clinical test to confirm.','ClinVar est une base publique où les laboratoires indiquent quels variants causent des maladies. Un variant rare lu sur une puce doit être confirmé par un test clinique.'],
    gwas:['Genome-wide association studies compare thousands of people to find DNA letters that are more common with a trait. Each link is usually small.','Les études d’association pangénomique comparent des milliers de personnes pour trouver les lettres d’ADN plus fréquentes avec un caractère. Chaque lien est en général faible.'],
    pgx:['Pharmacogenomics: how your genes change the way your body breaks down or responds to medicines.','Pharmacogénomique : comment vos gènes modifient la façon dont votre corps dégrade les médicaments ou y réagit.'],
    hla:['HLA genes give your immune system its own way of telling your cells from invaders. They matter for transplants and some autoimmune conditions.','Les gènes HLA donnent à votre système immunitaire sa façon de distinguer vos cellules des intrus. Ils comptent pour les greffes et certaines maladies auto-immunes.'],
    imp:['Imputation fills in places the chip did not read, by matching your DNA against fully read reference genomes.','L’imputation complète les positions que la puce n’a pas lues, en comparant votre ADN à des génomes de référence entièrement lus.'],
    recon:['DNA from relatives who tested, put together to recover parts of an ancestor who never did.','L’ADN de parents testés, assemblé pour retrouver une partie d’un ancêtre qui ne l’a jamais été.'],
    closest:['Your genome is compared, whole, with each reference population in turn, and the chance that each one is the best match is worked out. Unlike a mix of percentages, this was checked on reference people of known origin.','Votre génome est comparé, en entier, à chaque population de référence tour à tour, et l’on calcule la probabilité que chacune soit la meilleure correspondance. Contrairement à un mélange en pourcentages, la méthode a été vérifiée sur des personnes de référence d’origine connue.'],
    periods:['For each period, every ancient group with published DNA is tried as the single source of your genome, and the group that fits best is shown. A good fit means the closest match the method can find, not proven descent.','Pour chaque période, chaque groupe ancien dont l’ADN est publié est essayé comme source unique de votre génome, et le groupe qui convient le mieux est affiché. Un bon accord désigne la correspondance la plus proche, pas une descendance prouvée.'],
    selx:['Variants whose frequency rose quickly in ancient Europe and western Asia over the last 10,000 years, measured in thousands of ancient skeletons. Carrying one says where your ancestors came through, not how healthy you are today.','Des variants dont la fréquence a vite augmenté en Europe et en Asie occidentale au cours des 10 000 dernières années, mesurés sur des milliers de squelettes anciens. En porter un dit par où sont passés vos ancêtres, pas comment vous vous portez aujourd’hui.'],
    ibd:['Identical by descent: a long stretch of DNA shared with someone because you both inherited it from the same ancestor. With people who lived thousands of years ago, such stretches are almost always too short to see.','Identique par descendance : une longue portion d’ADN partagée avec quelqu’un parce que vous l’avez héritée tous deux du même ancêtre. Avec des personnes ayant vécu il y a des milliers d’années, ces portions sont presque toujours trop courtes pour être vues.'],
    pig:['A published model that weighs dozens of colour markers together and gives the chance of each eye and hair colour, instead of reading one marker at a time.','Un modèle publié qui pèse ensemble des dizaines de marqueurs de couleur et donne la probabilité de chaque couleur d’yeux et de cheveux, au lieu de lire un marqueur à la fois.'],
    vfx:['Computer programs (AlphaMissense, popEVE, CADD) that estimate how much a change in the DNA could disturb a protein. They are predictions, not diagnoses.','Des programmes (AlphaMissense, popEVE, CADD) qui estiment à quel point un changement dans l’ADN pourrait perturber une protéine. Ce sont des prédictions, pas des diagnostics.'],
    direct:['Part of what links a score to a trait comes from family surroundings shared with relatives, not from the person’s own genes. Studies of brothers and sisters measure the share that is the genes’ own: the direct effect.','Une partie de ce qui relie un score à un caractère vient du milieu familial partagé avec les proches, pas des gènes de la personne. Les études de frères et sœurs mesurent la part qui revient aux gènes eux-mêmes : l’effet direct.'],
    spec:['Findings from small or unrepeated studies. Kept because they are interesting, not because they are settled.','Des résultats d’études petites ou non reproduites. Gardés parce qu’ils sont intéressants, pas parce qu’ils sont établis.']};
  function gloss(k){const g=GL[k];if(!g)return'';const id=nid('gl');
    return`<button type="button" class="dna-gl" aria-expanded="false" aria-controls="${id}" data-show="${id}" data-lbl="keep" title="${esc(T('What this means','Ce que cela veut dire'))}"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M8 7.2v4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><circle cx="8" cy="4.9" r=".9" fill="currentColor"/></svg><span class="dna-sr">${esc(T('What this means','Ce que cela veut dire'))}</span></button><span class="dna-gdef" id="${id}" hidden>${esc(T(g[0],g[1]))}</span>`}
  /* the quiet technical line under a plain title */
  const FINEGL=new Set(['admix','calc','paint','pca','three','closest','nean']);
  const techLine=(tech,g)=>{if(!tech&&!g)return'';if(g&&FINEGL.has(g)&&GL[g])return`${tech?`<p class="dna-tech">${esc(tech)}</p>`:''}<p class="dna-cap dna-glf">${esc(T(GL[g][0],GL[g][1]))}</p>`;
    return`<p class="dna-tech">${esc(tech||'')}${gloss(g)}</p>`};
  /* group titles: plain words, the technical name, its glossary entry, and whether the detail starts folded */
  const GT={"resemble": ["How your DNA compares with people today", "Votre ADN comparé aux peuples actuels", "Admixture against reference populations", "Métissage par rapport à des populations de référence", "admix", 0], "calc": ["Several public tools, side by side", "Plusieurs outils publics, côte à côte", "Admixture calculators (GEDmatch style)", "Calculateurs de métissage (type GEDmatch)", "calc", 1], "paint": ["Your chromosomes, coloured by origin", "Vos chromosomes, colorés par origine", "Local ancestry (chromosome painting)", "Ascendance locale (peinture chromosomique)", "paint", 0], "pca": ["On a map of peoples drawn from DNA", "Sur une carte des peuples dessinée par l’ADN", "Principal component analysis (PCA)", "Analyse en composantes principales (ACP)", "pca", 0], "three": ["Hunters, farmers and herders", "Chasseurs, agriculteurs et pasteurs", "Ancient ancestry model (WHG, EEF, Steppe)", "Modèle d’ascendance ancienne (WHG, EEF, Steppe)", "three", 0], "nean": ["Neanderthal DNA", "ADN néandertalien", "Archaic admixture", "Métissage archaïque", "nean", 0], "nanc": ["The ancient peoples you resemble most", "Les peuples anciens qui vous ressemblent le plus", "Nearest ancient populations (G25-style distances)", "Populations anciennes les plus proches (distances type G25)", "ancient", 0], "nmod": ["The living peoples you resemble most", "Les peuples actuels qui vous ressemblent le plus", "Nearest modern populations", "Populations actuelles les plus proches", "", 0], "models": ["You as a mix of ancient peoples", "Vous, en mélange de peuples anciens", "Ancient source models", "Modèles de sources anciennes", "ancient", 0], "eras": ["Era by era", "Époque par époque", "Outgroup f3 statistics by period", "Statistiques f3 par période", "ancient", 1], "sel": ["What your ancestors survived", "Ce à quoi vos ancêtres ont survécu", "Selection signatures", "Signatures de sélection", "sel", 0], "ycar": ["Ancient men on your father’s line", "Des hommes anciens sur la lignée de votre père", "Ancient carriers of your Y haplogroup", "Porteurs anciens de votre haplogroupe Y", "haplo", 1], "mcar": ["Ancient people on your mother’s line", "Des personnes anciennes sur la lignée de votre mère", "Ancient carriers of your mtDNA haplogroup", "Porteurs anciens de votre haplogroupe ADNmt", "haplo", 1], "roh": ["Runs of identical DNA from both parents", "Portions d’ADN identiques venues des deux parents", "Runs of homozygosity (ROH)", "Segments homozygotes (ROH)", "roh", 0], "het": ["How varied your DNA is", "La diversité de votre ADN", "Heterozygosity and call rate", "Hétérozygotie et taux de lecture", "het", 0], "rare": ["Rare spellings in your DNA", "Lettres rares dans votre ADN", "Rare variants", "Variants rares", "rare", 1], "ptr": ["Traits shaped by many genes", "Caractères façonnés par de nombreux gènes", "Polygenic scores", "Scores polygéniques", "prs", 0], "imp": ["Read by filling in", "Lus en complétant", "Imputed lookups", "Consultations imputées", "imp", 1], "blood": ["Blood groups", "Groupes sanguins", "ABO, Rh and other blood group systems", "ABO, Rh et autres systèmes de groupes sanguins", "", 0], "hla": ["Your immune system types", "Les types de votre système immunitaire", "HLA types", "Types HLA", "hla", 0], "hla2": ["Immune types with a known meaning", "Types immunitaires à la signification connue", "HLA alleles", "Allèles HLA", "hla", 0], "single": ["Single markers linked to conditions", "Marqueurs isolés liés à des maladies", "Single-variant health markers", "Marqueurs de santé à variant unique", "marker", 0], "clinvar": ["Variants listed as disease-causing", "Variants classés pathogènes", "ClinVar findings", "Résultats ClinVar", "clinvar", 0], "prs": ["Scores adding up many small effects", "Scores additionnant de nombreux petits effets", "Polygenic scores", "Scores polygéniques", "prs", 0], "gwas": ["Published links you carry", "Liens publiés que vous portez", "GWAS Catalog associations", "Associations du catalogue GWAS", "gwas", 1], "gwas2": ["Published links", "Liens publiés", "GWAS Catalog associations", "Associations du catalogue GWAS", "gwas", 0], "pgx": ["Genes that handle medicines", "Les gènes qui traitent les médicaments", "Pharmacogenes (CPIC and PharmVar definitions)", "Pharmacogènes (définitions CPIC et PharmVar)", "pgx", 0], "pcat": ["Gene results from PharmCAT", "Résultats par gène de PharmCAT", "PharmCAT diplotypes", "Diplotypes PharmCAT", "pgx", 1], "guide": ["Prescribing guidance for your genes", "Recommandations de prescription pour vos gènes", "CPIC and DPWG guidelines", "Recommandations CPIC et DPWG", "pgx", 0], "gpar": ["Your chromosomes, grandparent by grandparent", "Vos chromosomes, grand-parent par grand-parent", "Phased segments by grandparent", "Segments phasés par grand-parent", "recon", 0], "ggp": ["A generation further back", "Une génération plus haut", "Partial recovery of great-grandparents", "Reconstitution partielle des arrière-grands-parents", "recon", 0], "src": ["Sources", "Sources", "", "", "", 1], "comp": ["Ancestry composition", "Composition des origines", "23andMe Ancestry Composition", "Composition des origines 23andMe", "admix", 0],
    "closest": ["The population you match best", "La population qui vous correspond le mieux", "Closest single population (likelihood against reference panels)", "Population unique la plus proche (vraisemblance face aux panels de référence)", "closest", 0],
    "periods": ["Who your ancestors were, period by period", "Qui étaient vos ancêtres, période par période", "Best-fitting ancient source per period (qpAdm-style models)", "Meilleure source ancienne par période (modèles type qpAdm)", "periods", 0],
    "ibd": ["Long stretches shared with ancient people", "Longues portions partagées avec des personnes anciennes", "Ancient IBD screen (ancIBD)", "Recherche d’IBD ancien (ancIBD)", "ibd", 0],
    "selx": ["Traits your ancestors were selected for", "Les caractères pour lesquels vos ancêtres ont été sélectionnés", "Loci under recent selection (Akbari et al. 2026)", "Loci sous sélection récente (Akbari et al. 2026)", "selx", 0],
    "pig": ["Eye and hair colour", "Couleur des yeux et des cheveux", "HIrisPlex prediction model (Walsh et al. 2013)", "Modèle de prédiction HIrisPlex (Walsh et al. 2013)", "pig", 0],
    "vfx": ["Computer predictions for rare and protein-changing variants", "Prédictions informatiques pour les variants rares et ceux qui modifient une protéine", "Variant effect predictions (AlphaMissense, popEVE, CADD)", "Prédictions d’effet des variants (AlphaMissense, popEVE, CADD)", "vfx", 1]};
  const G=k=>{const g=GT[k];return{t:T(g[0],g[1]),tech:g[2]?T(g[2],g[3]):'',g:g[4],fold:!!g[5]}};
  /* a group of findings: plain title first, technical name beneath; o.fold keeps the body closed until asked for */
  const grp=(title,body,note,o)=>{if(!body)return'';if(obj(title)){o=title;title=o.t}o=o||{};const id=o.fold?nid('f'):'';
    return`<div class="dna-grp" data-h="${esc((String(title)+' '+(o.tech||'')).toLowerCase())}">${title?`<h3>${esc(title)}</h3>`:''}${techLine(o.tech,o.g)}${note?`<p class="dna-note">${esc(note)}</p>`:''}${o.fold?`<button type="button" class="dna-show dna-fold" aria-expanded="false" aria-controls="${id}" data-show="${id}">${esc(T('Show','Afficher'))}</button><div class="dna-fb" id="${id}" hidden>${body}</div>`:body}</div>`};
  const medLine=()=>`<p class="dna-med" role="note">${esc(T('This page is informational, not medical advice.','Cette page est informative, ce n’est pas un avis médical.'))}</p>`;
  const gtText=g=>Object.entries(obj(g)||{}).filter(([k,v])=>v!=null&&v!=='').map(([k,v])=>`<code>${esc(k)} ${esc(String(v))}</code>`).join(' ');

  /* anything this file has no drawing for: scalars as a list, rows as a table, the rest nested */
  const SKIPK=/^(_.*|methods?|.*_method|caveats?|notes?|basis|seconds|errors?|definition|reference|files|json_parse_error|sha256)$/i;
  function generic(v,depth){
    depth=depth||0;
    if(isScal(v))return v==null||v===''?'':`<p class="dna-gp"${fa()}>${esc(scal(v))}</p>`;
    if(Array.isArray(v)){
      const a=v.filter(x=>x!=null&&x!=='');if(!a.length)return'';
      if(a.every(isScal))return`<p class="dna-gp"${fa()}>${esc(a.map(scal).join(', '))}</p>`;
      const rows=a.filter(obj),cols=[];
      rows.slice(0,40).forEach(r=>Object.keys(r).forEach(k=>{if(!SKIPK.test(k)&&k!=='confidence'&&isScal(r[k])&&r[k]!=null&&r[k]!==''&&!cols.includes(k))cols.push(k)}));
      const cs=cols.slice(0,6);
      if(!cs.length)return depth<3?rows.map(r=>generic(r,depth+1)).join(''):'';
      return table(cs.map(lab),rows.map(r=>({c:r.confidence,cells:cs.map(k=>esc(scal(r[k])))})),12);
    }
    const ks=Object.keys(v).filter(k=>!SKIPK.test(k)&&has(v[k])),flat=ks.filter(k=>isScal(v[k])),deep=ks.filter(k=>!isScal(v[k]));
    let h=flat.length?`<dl class="dna-dl"${fa(v.confidence)}>${flat.filter(k=>k!=='confidence').map(k=>`<dt>${esc(lab(k))}</dt><dd>${esc(scal(v[k]))}</dd>`).join('')}</dl>`:'';
    if(depth<3)deep.forEach(k=>{const b=generic(v[k],depth+1);if(b)h+=`<h4 class="dna-h4">${esc(lab(k))}</h4>${b}`});
    return h;
  }

  /* ---------- chromosomes ---------- */
  function chromList(painting){
    const cs=arr(painting&&painting.chromosomes).filter(c=>c&&c.chr!=null);
    return CHRS.map(k=>cs.find(c=>chrKey(c.chr)===k)).filter(Boolean).concat(cs.filter(c=>!CHRS.includes(chrKey(c.chr))));
  }
  const cmLen=c=>num(c.length_cm)?c.length_cm:CM[chrKey(c.chr)]||Math.max(1,...arr(c.segments).map(s=>s.end_cm||0));
  function segCM(c,s){
    const L=cmLen(c),mb=MB[chrKey(c.chr)];
    const a=num(s.start_cm)?s.start_cm:num(s.start_bp)&&mb?s.start_bp/1e6/mb*L:null;
    const b=num(s.end_cm)?s.end_cm:num(s.end_bp)&&mb?s.end_bp/1e6/mb*L:null;
    return a==null||b==null?null:[Math.max(0,a),Math.min(L,b)];
  }
  /* the two copies of a chromosome, when the data tells them apart */
  function hapRows(c,key){key=key||'hap';const segs=arr(c.segments).filter(Boolean),hs=[...new Set(segs.map(s=>s[key]).filter(h=>h!=null))].sort();
    return hs.length>1?hs.map(h=>segs.filter(s=>s[key]===h)):[segs]}
  const chrName=k=>k==='X'?T('the X chromosome','le chromosome X'):T('chromosome '+k,'chromosome '+k);
  const mbText=(a,b)=>T(`${fmt(a,1)} to ${fmt(b,1)} Mb`,`de ${fmt(a,1)} à ${fmt(b,1)} Mb`);
  const posText=(s,a,b)=>{
    let t=T(`${fmt(a,1)} to ${fmt(b,1)} cM`,`de ${fmt(a,1)} à ${fmt(b,1)} cM`);
    if(num(s.start_bp)&&num(s.end_bp)&&s.end_bp>s.start_bp)t+=', '+mbText(s.start_bp/1e6,s.end_bp/1e6);
    return t};
  /* the karyotype in miniature: one column per chromosome, split in two where both copies are painted */
  function karyoMini(chroms){
    if(!chroms.length)return'';
    const max=Math.max(...chroms.map(cmLen)),W=10,G=7,H=100;let defs='',body='';
    chroms.forEach((c,i)=>{const x=i*(W+G),L=cmLen(c),h=L/max*H,y=H-h,id=nid('k'),rows=hapRows(c),w=rows.length>1?(W-1)/rows.length:W;
      defs+=`<clipPath id="${id}"><rect x="${x}" y="${y.toFixed(2)}" width="${W}" height="${h.toFixed(2)}" rx="5"/></clipPath>`;
      body+=`<g clip-path="url(#${id})"><rect x="${x}" y="${y.toFixed(2)}" width="${W}" height="${h.toFixed(2)}" fill="var(--s2)"/>`;
      rows.forEach((row,ri)=>{const rx=x+ri*(w+1);let prev='';
        row.forEach(s=>{const r=segCM(c,s);if(!r)return;const f=famVar(s.pop||'');
          body+=`<rect x="${rx.toFixed(2)}" y="${(y+r[0]/max*H).toFixed(2)}" width="${w.toFixed(2)}" height="${Math.max(.3,(r[1]-r[0])/max*H).toFixed(2)}" fill="${f}"/>`;
          if(prev&&prev!==f)body+=`<rect x="${rx.toFixed(2)}" y="${(y+r[0]/max*H-.4).toFixed(2)}" width="${w.toFixed(2)}" height=".8" fill="var(--g)"/>`;prev=f})});
      if(rows.length>1)body+=`<rect x="${(x+w).toFixed(2)}" y="${y.toFixed(2)}" width="1" height="${h.toFixed(2)}" fill="var(--g)"/>`;
      body+='</g>'});
    const w=chroms.length*(W+G)-G;
    return`<svg class="dna-karyo" viewBox="0 -2 ${w} ${H+2}" preserveAspectRatio="xMinYMax meet" aria-hidden="true" focusable="false"><defs>${defs}</defs>${body}</svg>`;
  }
  /* rows of rounded bars, one per chromosome, to scale. items: [{k,L,rows:[[{a,b,fill,t,rare}]]}] */
  let zreg=[];
  function chromBars(items,unit){
    const max=Math.max(1,...items.map(c=>c.L)),rg=zreg.push({items,unit:unit||'Mb'})-1;
    return items.map((c,ci)=>{const R=Math.max(1,c.rows.length),H=R+(R-1)*.3;let s='',pins='';
      c.rows.forEach((row,ri)=>{const y=ri*1.3;let prev=null;
        if(R>1)s+=`<rect x="0" y="${y}" width="${c.L}" height="1" fill="var(--s2)"/>`;
        row.forEach(g=>{const w=Math.max(g.b-g.a,c.L*.003);
          s+=`<rect x="${g.a.toFixed(2)}" y="${y}" width="${w.toFixed(2)}" height="1" fill="${g.fill}"${g.t!=null?` data-t="${g.t}"`:''}${g.rare?` data-rare="${g.rare}"`:''}/>`;
          if(prev&&prev.fill!==g.fill&&g.a-prev.b<c.L*.004)s+=`<line x1="${g.a.toFixed(2)}" x2="${g.a.toFixed(2)}" y1="${y}" y2="${y+1}" stroke="var(--g)" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`;
          if(g.rare)pins+=`<span class="dna-pin" style="left:${((g.a+g.b)/2/c.L*100).toFixed(2)}%"><b>${g.rare}</b></span>`;
          prev=g})});
      return`<button type="button" class="n" data-zc="${rg}:${ci}" aria-label="${esc(T('Enlarge ','Agrandir ')+chrName(c.k))}">${esc(c.k)}</button><div class="dna-body${R>1?' two':''}" style="width:${(c.L/max*100).toFixed(2)}%"><svg viewBox="0 0 ${c.L} ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${s}</svg>${pins}</div>`}).join('');
  }
  /* local ancestry: every stretch of both copies, the longest pieces from elsewhere numbered */
  function painting(pt,chroms){
    const tot={},all=[],un=T('Unassigned','Non attribué');
    const items=chroms.map(c=>{const k=chrKey(c.chr),L=cmLen(c);
      return{k,L,rows:hapRows(c).map(row=>row.map(s=>{const r=segCM(c,s);if(!r||r[1]<=r[0])return null;const pop=s.pop||un,len=r[1]-r[0];
        tot[pop]=(tot[pop]||0)+len;const g={a:r[0],b:r[1],pop,len,s,k,fill:famVar(pop)};all.push(g);return g}).filter(Boolean))}});
    const sum=Object.values(tot).reduce((a,v)=>a+v,0)||1;
    let parts=partsOf(pt.summary_pct,famHex);
    if(!parts.length)parts=Object.entries(tot).map(([label,v])=>({label,v:v/sum*100,hex:famHex(label)})).sort((a,b)=>b.v-a.v);
    const main=parts[0]?parts[0].label:'';
    const rare=all.filter(g=>g.pop!==main&&g.pop!==un).sort((a,b)=>b.len-a.len).slice(0,12);
    rare.forEach((g,i)=>g.rare=i+1);
    all.forEach(g=>g.t=tip(`<b>${sw(g.fill)}${esc(g.pop)}</b><span>${esc(cap1(chrName(g.k)))}</span><span>${esc(posText(g.s,g.a,g.b))}</span><span>${esc(T(fmt(g.len,1)+' cM long',fmt(g.len,1)+' cM de long'))}</span>`));
    const two=items.some(c=>c.rows.length>1);
    const aria=T(`Painting of ${chroms.length} chromosomes. `,`Peinture de ${chroms.length} chromosomes. `)+parts.map(p=>`${p.label} ${pct(p.v)}`).join(', ')+'.';
    let rl='';
    if(rare.length)rl=`<h4 class="dna-h4">${esc(T('The longest pieces from elsewhere','Les plus longs fragments venus d’ailleurs'))}</h4><ol class="dna-rare">${rare.map((r,i)=>
      `<li${fa()}><button type="button" data-seg="${i+1}"><span class="k">${i+1}</span><span><span class="t">${sw(r.fill)}${esc(r.pop)}, ${esc(chrName(r.k))}</span><small>${esc(posText(r.s,r.a,r.b))}</small><small>${esc(T(fmt(r.len,1)+' cM long',fmt(r.len,1)+' cM de long'))}</small></span></button></li>`).join('')}</ol>`;
    return`<figure class="dna-fig" style="margin-top:26px"><div class="dna-paint" role="group" aria-label="${esc(aria)}">${chromBars(items,'cM')}</div>${legend(parts)}
<figcaption class="dna-cap">${esc(two?T('Each chromosome is drawn to scale as its two copies, one from each parent. Point at a stretch to read it.','Chaque chromosome est dessiné à l’échelle avec ses deux copies, une de chaque parent. Pointez une portion pour la lire.'):T('Each bar is one chromosome, drawn to scale. Point at a stretch to read it.','Chaque barre est un chromosome, à l’échelle. Pointez une portion pour la lire.'))}</figcaption>
${srTable(T('Painted share by population','Part peinte par population'),[T('Population','Population'),T('Share','Part')],parts.map(p=>[p.label,pct(p.v)]))}
${rare.length?srTable(T('Longest segments from elsewhere','Plus longs segments venus d’ailleurs'),[T('Population','Population'),T('Chromosome','Chromosome'),T('Position','Position')],rare.map(r=>[r.pop,r.k,posText(r.s,r.a,r.b)])):''}</figure>${rl}`;
  }
  /* marks on the 22 autosomes and X by physical position: [{chr,a,b (Mb),row,t}] */
  function mbRows(marks,fill,nrows){
    const by={};marks.forEach(m=>{(by[m.chr]=by[m.chr]||[]).push(m)});
    return chromBars(CHRS.filter(k=>k!=='X'||by.X).map(k=>{const L=MB[k],rows=[...Array(nrows||1)].map(()=>[]);
      (by[k]||[]).forEach(m=>{if(!(m.b>m.a))return;rows[Math.min(rows.length-1,m.row||0)].push({a:Math.max(0,m.a),b:Math.min(L,m.b),fill:m.fill||fill,t:m.t})});
      rows.forEach(r=>r.sort((x,y)=>x.a-y.a));return{k,L,rows}}));
  }

  /* ---------- PCA: drawn at the width it is given, labels placed so none overlap ---------- */
  let measure=null,pcas=[];
  const textW=s=>{if(!measure){const c=document.createElement('canvas');measure=c.getContext('2d')}measure.font='12px Geist, system-ui, sans-serif';return measure.measureText(s).width};
  function pcaFig(p,opts){
    if(!obj(p))return'';const refs=arr(p.refs).filter(r=>r&&num(r.x)&&num(r.y));if(!refs.length)return'';
    const cen=Object.entries(obj(p.centroids)||{}).filter(([k,c])=>obj(c)&&num(c.x)&&num(c.y)).map(([k,c])=>({pop:k,x:c.x,y:c.y}));
    const me=obj(p.me)&&num(p.me.x)&&num(p.me.y)?p.me:null,ax=arr(p.axes),named=cen.length?cen:refs;
    pcas.push({refs,cen,me,ax,ve:arr(p.variance_explained),opts:opts||{},v:null});
    return`<figure class="dna-fig dna-pca" data-pca="${pcas.length-1}"><div class="plot" role="img" aria-label="${esc(T(`Plot of genetic similarity: ${named.length} populations with you marked`,`Graphique de ressemblance génétique : ${named.length} populations, vous y compris`))}"></div>
<div class="dna-zc" role="group" aria-label="${esc(T('Look closer','Regarder de plus près'))}"><button type="button" data-z="in" aria-label="${esc(T('Zoom in','Zoomer'))}">+</button><button type="button" data-z="out" aria-label="${esc(T('Zoom out','Dézoomer'))}">−</button><button type="button" data-z="all">${esc(T('Whole map','Toute la carte'))}</button><button type="button" data-z="home">${esc(T('Reset','Réinitialiser'))}</button><span>${esc(T('Pinch, or drag to move.','Pincez, ou glissez pour déplacer.'))}</span></div>
${srTable(T('Principal components','Composantes principales'),[T('Population','Population'),ax[0]||'PC1',ax[1]||'PC2'],(me?[[T('You','Vous'),fmt(me.x,4),fmt(me.y,4)]]:[]).concat(named.slice(0,80).map(r=>[r.pop,fmt(r.x,4),fmt(r.y,4)])))}</figure>`;
  }
  /* the plot opens framed on the person and the nearest groups; zoom and pan change pc.v, Reset brings the frame back */
  function pcaFull(pc){const xs=pc.refs.map(r=>r.x).concat(pc.me?[pc.me.x]:[]),ys=pc.refs.map(r=>r.y).concat(pc.me?[pc.me.y]:[]);
    let x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);const px=(x1-x0||1)*.07,py=(y1-y0||1)*.09;return{x0:x0-px,x1:x1+px,y0:y0-py,y1:y1+py}}
  function pcaHome(pc){const F=pcaFull(pc);if(!pc.me)return F;const W=F.x1-F.x0,H=F.y1-F.y0,me=pc.me;
    const named=(pc.cen.length?pc.cen:pc.refs).slice().sort((a,b)=>Math.hypot((a.x-me.x)/W,(a.y-me.y)/H)-Math.hypot((b.x-me.x)/W,(b.y-me.y)/H)).slice(0,6);
    let x0=Math.min(me.x,...named.map(r=>r.x)),x1=Math.max(me.x,...named.map(r=>r.x)),y0=Math.min(me.y,...named.map(r=>r.y)),y1=Math.max(me.y,...named.map(r=>r.y));
    const w=Math.max((x1-x0)*1.5,W*.22),h=Math.max((y1-y0)*1.5,H*.22),cx=(x0+x1)/2,cy=(y0+y1)/2;
    return w>=W*.8&&h>=H*.8?F:{x0:cx-w/2,x1:cx+w/2,y0:cy-h/2,y1:cy+h/2}}
  function pcaZoom(box,f,fx,fy){const pc=pcas[+box.dataset.pca],v=pc.v||pcaHome(pc),F=pcaFull(pc);
    const cx=v.x0+(fx==null?.5:fx)*(v.x1-v.x0),cy=v.y0+(fy==null?.5:fy)*(v.y1-v.y0);
    let w=(v.x1-v.x0)*f,h=(v.y1-v.y0)*f;const W=F.x1-F.x0,H=F.y1-F.y0;w=Math.min(Math.max(w,W/60),W*1.2);h=Math.min(Math.max(h,H/60),H*1.2);
    const ax=fx==null?.5:fx,ay=fy==null?.5:fy;pc.v={x0:cx-ax*w,x1:cx+(1-ax)*w,y0:cy-ay*h,y1:cy+(1-ay)*h};drawPCA(box,pc)}
  function pcaWire(box){if(box._wired)return;box._wired=1;const plot=box.querySelector('.plot'),pts=new Map();let last=null;
    const frac=e=>{const r=plot.getBoundingClientRect(),pc=pcas[+box.dataset.pca],m=pc._m||{l:0,r:0,t:0,b:0};return[(e.clientX-r.left-m.l)/(r.width-m.l-m.r),1-(e.clientY-r.top-m.t)/(r.height-m.t-m.b)]};
    plot.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();const[fx,fy]=frac(e);pcaZoom(box,Math.exp(e.deltaY*.01),fx,fy)},{passive:false});
    plot.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;pts.set(e.pointerId,e);if(e.pointerType==='mouse'||pts.size===2){try{plot.setPointerCapture(e.pointerId)}catch(_){}}last=null});
    plot.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;const pc=pcas[+box.dataset.pca],v=pc.v||pcaHome(pc),r=plot.getBoundingClientRect(),m=pc._m;
      if(pts.size===1&&e.pointerType==='mouse'&&e.buttons){const p0=pts.get(e.pointerId),dx=(e.clientX-p0.clientX)/(r.width-m.l-m.r)*(v.x1-v.x0),dy=(e.clientY-p0.clientY)/(r.height-m.t-m.b)*(v.y1-v.y0);
        if(Math.abs(e.clientX-p0.clientX)+Math.abs(e.clientY-p0.clientY)<2)return;pc.v={x0:v.x0-dx,x1:v.x1-dx,y0:v.y0+dy,y1:v.y1+dy};pts.set(e.pointerId,e);box.classList.add('drag');drawPCA(box,pc);return}
      if(pts.size===2){e.preventDefault();pts.set(e.pointerId,e);const[a,b]=[...pts.values()],d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),mid={clientX:(a.clientX+b.clientX)/2,clientY:(a.clientY+b.clientY)/2};
        if(last&&d>0){const[fx,fy]=frac(mid);pcaZoom(box,last.d/d,fx,fy);const v2=pc.v,dx=(mid.clientX-last.mid.clientX)/(r.width-m.l-m.r)*(v2.x1-v2.x0),dy=(mid.clientY-last.mid.clientY)/(r.height-m.t-m.b)*(v2.y1-v2.y0);pc.v={x0:v2.x0-dx,x1:v2.x1-dx,y0:v2.y0+dy,y1:v2.y1+dy};drawPCA(box,pc)}
        last={d,mid}}});
    const up=e=>{pts.delete(e.pointerId);last=null;setTimeout(()=>box.classList.remove('drag'),0)};plot.addEventListener('pointerup',up);plot.addEventListener('pointercancel',up);
  }
  function drawPCA(box,pc){
    const W=Math.max(280,Math.round(box.clientWidth||600)),H=Math.round(W*(W<500?.9:.62)),m={l:22,r:12,t:12,b:26};pc._m=m;
    const{refs,cen,me,ax,ve}=pc;if(!refs.length)return;pcaWire(box);
    const F=pcaFull(pc),home=pcaHome(pc),v=pc.v||home,{x0,x1,y0,y1}=v;
    const X=x=>m.l+(x-x0)/(x1-x0)*(W-m.l-m.r),Y=y=>H-m.b-(y-y0)/(y1-y0)*(H-m.t-m.b);
    const inV=(x,y)=>x>=m.l&&x<=W-m.r&&y>=m.t&&y<=H-m.b;
    const cloud=cen.length>0,named=(cloud?cen:refs).map(r=>({r,x:X(r.x),y:Y(r.y)})).filter(p=>inV(p.x,p.y));
    const zoom=Math.min((F.x1-F.x0)/(x1-x0),(F.y1-F.y0)/(y1-y0)),atHome=pc.v==null||(Math.abs(v.x0-home.x0)<1e-12&&Math.abs(v.x1-home.x1)<1e-12);
    const placed=[],obst=named.map(p=>[p.x-5,p.y-5,p.x+5,p.y+5]);
    let mx=0,my=0,meBox=null;if(me){mx=X(me.x);my=Y(me.y);meBox=[mx-10,my-10,mx+10,my+10];obst.push(meBox)}
    const hit=(b,list)=>list.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]);
    const inside=b=>b[0]>=m.l+1&&b[2]<=W-m.r&&b[1]>=0&&b[3]<=H-m.b;
    function place(x,y,w,r,own){
      const h=13,c=[[x+r,y-h/2],[x-r-w,y-h/2],[x-w/2,y-r-h],[x-w/2,y+r],[x+r*.8,y-r*.8-h],[x+r*.8,y+r*.8],[x-r*.8-w,y-r*.8-h],[x-r*.8-w,y+r*.8]];
      for(const[bx,by]of c){const b=[bx-1,by-1,bx+w+1,by+h+1];if(inside(b)&&!hit(b,placed)&&!hit(b,obst.filter(o=>o!==own))){placed.push(b);return[bx,by+h-3]}}
      return null}
    const meIn=me&&inV(mx,my);let meLab='';
    if(meIn){const s=T('You','Vous'),w=textW(s)+4,p=place(mx,my,w,13,meBox);if(p)meLab=`<text class="me" x="${p[0].toFixed(1)}" y="${p[1].toFixed(1)}">${esc(s)}</text>`}
    /* only the groups nearest the person are named at first; looking closer names more */
    const maxL=Math.round(Math.min(40,(W<500?4:6)*(atHome?1:Math.max(1,zoom/ (Math.min((F.x1-F.x0)/(home.x1-home.x0),(F.y1-F.y0)/(home.y1-home.y0))||1)))));
    let order=named.map((p,i)=>i).sort((a,b)=>me?Math.hypot(named[a].x-mx,named[a].y-my)-Math.hypot(named[b].x-mx,named[b].y-my):0).slice(0,maxL);
    const labs=[];order.forEach(i=>{const p=named[i],w=textW(nice(p.r.pop)),q=place(p.x,p.y,w,7,obst[i]);if(q)labs.push(`<text x="${q[0].toFixed(1)}" y="${q[1].toFixed(1)}">${esc(nice(p.r.pop))}</text>`)});
    const fillOf=pop=>{const f=FAM.find(f=>f[0].test(pop));return f?cv(f[1]):'var(--mu)'};
    const vx=i=>num((ve||[])[i])&&ve[i]>0?` (${pct(ve[i]<1?ve[i]*100:ve[i],1)})`:'',A=(ax[0]||'PC1')+vx(0),B=(ax[1]||'PC2')+vx(1);
    const vis=refs.filter(r=>inV(X(r.x),Y(r.y))),big=named.length>80;
    const dotsS=cloud?vis.map(r=>`<circle cx="${X(r.x).toFixed(1)}" cy="${Y(r.y).toFixed(1)}" r="${zoom>3?3:2}" fill="${fillOf(r.pop||'')}" fill-opacity=".55"/>`).join('')
      :named.map(p=>{const t=tip(`<b>${esc(String(p.r.pop).replace(/_/g,' '))}</b>${num(p.r.bp)?`<span>${esc(ago(p.r.bp))}</span>`:''}<span>${esc(A+': '+fmt(p.r.x,4))}</span><span>${esc(B+': '+fmt(p.r.y,4))}</span>`);
        return`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${big?3:4}" fill="${fillOf(p.r.pop)}" fill-opacity=".8" stroke="var(--g)" stroke-width="${big?1:2}" data-t="${t}"/>`}).join('');
    const cenS=cloud?named.map(p=>`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.5" fill="none" stroke="var(--tx)" stroke-opacity=".55" data-t="${tip(`<b>${esc(nice(p.r.pop))}</b><span>${esc(T('centre of the group','centre du groupe'))}</span>`)}"/>`).join(''):'';
    const meS=meIn?`<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="13" fill="var(--acs)" stroke="var(--ac)" stroke-opacity=".5" stroke-width="1"/><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="6" fill="var(--ac)" stroke="var(--g)" stroke-width="2" data-t="${tip(`<b>${esc(T('You','Vous'))}</b><span>${esc(A+': '+fmt(me.x,4))}</span><span>${esc(B+': '+fmt(me.y,4))}</span>`)}"/>`:'';
    const frame=`<line x1="${m.l}" x2="${W-m.r}" y1="${H-m.b}" y2="${H-m.b}" stroke="var(--ln2)"/><line x1="${m.l}" x2="${m.l}" y1="${m.t}" y2="${H-m.b}" stroke="var(--ln2)"/>`;
    const titles=`<text x="${W-m.r}" y="${H-6}" text-anchor="end">${esc(A)}</text><text transform="translate(${m.l-8} ${m.t}) rotate(-90)" text-anchor="end">${esc(B)}</text>`;
    box.querySelector('.plot').innerHTML=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">${frame}${titles}${dotsS}${cenS}${labs.join('')}${meS}${meLab}</svg>`;
    const hb=box.querySelector('[data-z="home"]');if(hb)hb.disabled=atHome;
  }

  /* ---------- shared item renderers ---------- */
  const tested=t=>obj(t)&&t.tested!==false&&!/^not (tested|determinable|recovered|computed)|^insufficient/i.test(str(t.result||t.prediction));
  const isSpec=t=>confKey(t&&t.confidence)==='speculative';
  const itemName=t=>t.name||t.topic||t.trait||t.system||'';
  /* one marker and what it says; the genotype and its source sit behind "Detail" */
  function traitLi(t){
    const res=str(t.result)||str(t.prediction)||str(t.interpretation),id=nid('g');
    const g=gtText(t.genotypes)||(t.genotype?`<code>${esc((t.rsid?t.rsid+' ':'')+t.genotype)}</code>`:'');
    const extra=[t.story,t.explanation,t.interpretation,t.detail,t.markers_recovered,t.basis].filter(x=>str(x)&&x!==res).filter((x,i,a)=>a.indexOf(x)===i);
    const more=g||extra.length;
    return`<li${fa(t.confidence)}><div class="dna-tr"><span class="nm">${esc(itemName(t))}</span>${dots(t.confidence)}${more?`<button type="button" class="dna-tgl" aria-expanded="false" aria-controls="${id}" data-show="${id}" data-lbl="keep">${esc(T('Detail','Détail'))}</button>`:''}</div>
<span class="res">${esc(res)}</span>${freqLine(t)}${more?`<div class="dna-gt" id="${id}" hidden>${g}${extra.map(x=>`<p>${esc(x)}</p>`).join('')}</div>`:''}</li>`;
  }
  const traitList=(items,n)=>items.length?capped('<ul class="dna-traits"','</ul>',items.map(traitLi),n||40):'';
  /* a polygenic score on its 0 to 100 line; the shaded band is the middle half of people */
  /* what the two ends of a score mean, in the words of that score; better: which side is the healthier one, when there is one */
  const RISK=/disease|diabet|cancer|carcinoma|melanoma|alzheim|dementia|stroke|fibrillation|hypertens|asthma|arthritis|gout|coronary|heart|kidney|psoria|c(o)?eliac|crohn|colitis|lupus|multiple sclerosis|parkinson|osteopor|glaucoma|macular|thrombo|embolism|aneurysm|cirrhosis|fatty liver|obesity/i;
  const MINDRX=/depress|schizo|bipolar|disorder|adhd|autis|anxiety|neurotic|insomnia|anorexia|ptsd/i;
  function ends(name,kind){const n=String(name||'');
    if(/hair colou?r/i.test(n))return[T('Lighter hair','Cheveux plus clairs'),T('Darker hair','Cheveux plus foncés'),''];
    if(/height/i.test(n))return[T('Shorter','Plus petit'),T('Taller','Plus grand'),''];
    if(/\bhdl\b/i.test(n))return[T('Lower levels','Taux plus bas'),T('Higher levels','Taux plus élevés'),'high'];
    if(/\bldl\b|cholesterol|triglycer|lipoprotein|lp\(a\)/i.test(n))return[T('Lower levels','Taux plus bas'),T('Higher levels','Taux plus élevés'),'low'];
    if(/blood pressure/i.test(n))return[T('Lower blood pressure','Tension plus basse'),T('Higher blood pressure','Tension plus haute'),'low'];
    if(/bmi|body mass|weight/i.test(n)&&!/birth/i.test(n))return[T('Lighter build','Corpulence plus légère'),T('Heavier build','Corpulence plus forte'),''];
    if(/longevity|lifespan|parental age at death/i.test(n))return[T('Shorter-lived','Vie plus courte'),T('Longer-lived','Vie plus longue'),'high'];
    if(kind!=='mind'&&!MINDRX.test(n)&&RISK.test(n))return[T('Lower risk','Risque plus bas'),T('Higher risk','Risque plus élevé'),'low'];
    return[T('Lower genetic tendency','Tendance génétique plus faible'),T('Higher genetic tendency','Tendance génétique plus forte'),''];}
  /* the extended scores, found by PGS id or by name: an ancestry-adjusted percentile, and the direct-effect share from studies of siblings */
  let PX={id:{},nm:{}};
  const normT=s=>String(s||'').toLowerCase().replace(/\s+/g,' ').trim();
  function pxIndex(d){PX={id:{},nm:{}};const pe=live(d.prs_extended);if(!pe)return;
    [['adj',pe.ancestry_adjusted],['wf',pe.within_family]].forEach(([k,l])=>arr(l).forEach(x=>{if(!obj(x))return;
      if(x.pgs_id)(PX.id[x.pgs_id]=PX.id[x.pgs_id]||{})[k]=x;if(x.trait)(PX.nm[normT(x.trait)]=PX.nm[normT(x.trait)]||{})[k]=x}))}
  const pxOf=p=>{const id=p.pgs_id||(/PGS\d{6}/.exec(String(p.source||p.basis||''))||[])[0];return Object.assign({},PX.nm[normT(itemName(p))]||{},id&&PX.id[id]||{})};
  const lowerConf=(a,b)=>{const i=CONF.indexOf(confKey(a)),j=CONF.indexOf(confKey(b));return i<0?b:j<0?a:CONF[Math.min(i,j)]};
  function prsLi(p,kind){
    const x=pxOf(p),adj=x.adj&&num(x.adj.percentile_ancestry_adjusted)?x.adj.percentile_ancestry_adjusted:null,wf=x.wf&&num(x.wf.direct_effect_share)?x.wf:null;
    const isEur=/eur|europ/i.test(String(p.reference||p.result||p.caveat||'European'));
    /* the European rank: from the adjusted record when there is one, else the score's own percentile when its reference is European */
    const eu=x.adj&&num(x.adj.percentile_eur)?x.adj.percentile_eur:isEur&&num(p.percentile)?p.percentile:null;
    const v=Math.max(0,Math.min(100,adj!=null?adj:p.percentile)),r=Math.round(v),name=itemName(p),[lo,hi,better]=ends(name,kind),conf=wf?lowerConf(p.confidence,wf.confidence):p.confidence;
    const ref=adj!=null?T('people of similar ancestry','personnes d’ascendance proche'):isEur?T('people of European ancestry','personnes d’ascendance européenne'):T('people in the reference group','personnes du groupe de référence');
    const say=v>=55?T(`Higher than about ${r} of 100 ${ref}.`,`Plus élevé que chez environ ${r} ${ref} sur 100.`):v<=45?T(`Lower than about ${100-r} of 100 ${ref}.`,`Plus bas que chez environ ${100-r} ${ref} sur 100.`):T(`Typical: near the middle of 100 ${ref}.`,`Typique : vers le milieu de 100 ${ref}.`);
    const two=adj!=null&&eu!=null,ev=two?Math.max(0,Math.min(100,eu)):null;
    const pair=two?`<p class="dna-pair"><span><i class="a"></i>${esc(T('Among people of similar ancestry','Parmi les personnes d’ascendance proche'))}<b>${esc(fmt(Math.round(v)))}</b></span><span><i class="e"></i>${esc(T('Among Europeans','Parmi les Européens'))}<b>${esc(fmt(Math.round(ev)))}</b></span></p>`:'';
    const side=better==='low'?T('For this score, lower is the healthier side.','Pour ce score, plus bas est le côté le plus favorable.'):better==='high'?T('For this score, higher is the healthier side.','Pour ce score, plus haut est le côté le plus favorable.'):'';
    const ds=wf?pct(wf.direct_effect_share*100,0):'',dir=wf?T(`About ${ds} of this score’s link works through your own genes; the rest comes from family and surroundings.`,`Environ ${ds} du lien de ce score passe par vos propres gènes ; le reste vient de la famille et du milieu.`):'';
    const chip=wf?`<span class="dna-dir" title="${esc(T('Direct genetic effect, from studies of siblings','Effet génétique direct, d’après des études de frères et sœurs'))}">${esc(T(`${ds} direct`,`${ds} direct`))}</span>`:'';
    const tech=[T(`${ord(v)} percentile`,`${ord(v)} centile`)+(adj!=null?T(', adjusted for ancestry',', ajusté selon l’ascendance'):''),two?T(`${ord(ev)} among 1000 Genomes Europeans`,`${ord(ev)} parmi les Européens de 1000 Genomes`):'',
      wf?T(`direct-effect share ${ds}`,`part d’effet direct ${ds}`)+(num(wf.direct_effect_percentile)?T(`, ${ord(wf.direct_effect_percentile)} percentile on the direct part`,`, ${ord(wf.direct_effect_percentile)} centile sur la part directe`):'')+(str(wf.basis)?` (${wf.basis})`:''):'',
      p.n_snps?T(fmt(p.n_snps)+' markers',fmt(p.n_snps)+' marqueurs')+(num(p.coverage)&&p.coverage<.995?T(` (${pct(p.coverage*100)} of the score’s markers found)`,` (${pct(p.coverage*100)} des marqueurs du score trouvés)`):''):'',p.source||p.basis||'',p.pgs_id&&!String(p.source||'').includes(p.pgs_id)?p.pgs_id:''].filter(Boolean).join(', ');
    const aria=name+': '+say+(two?' '+T(`Among Europeans: ${Math.round(ev)} of 100.`,`Parmi les Européens : ${Math.round(ev)} sur 100.`):'')+' '+side+' '+dir;
    return`<li${fa(conf)}><div class="dna-pp"><div><h4>${esc(name)}${dots(conf)}${chip}</h4><p class="dna-psay">${esc(say)}${side||dir?` <span>${esc([side,dir].filter(Boolean).join(' '))}</span>`:''}</p>${pair}<p class="dna-tech">${esc(tech)}${wf?gloss('direct'):''}</p></div>
<div class="dna-track" role="img" aria-label="${esc(aria)}"><span class="mid" style="left:25%;width:50%"></span><span class="ln"></span>${[0,50,100].map(t=>`<span class="tk${t?t===100?' r':'':' l'}" style="left:${t}%">${esc(t===50?T('50, typical','50, typique'):fmt(t))}</span>`).join('')}<span class="dot" style="left:${v}%"></span>${two?`<span class="dot e" style="left:${ev}%"></span>`:''}<span class="end l">${esc(lo)}</span><span class="end r">${esc(hi)}</span></div></div></li>`;
  }
  const prsList=(items,n,kind)=>items.length?capped('<ul class="dna-prs"','</ul>',items.map(x=>prsLi(x,kind)),n||24):'';
  const PRSNOTE=()=>T('Each score adds up many small genetic effects and lines you up with 100 people. Left end (0): the lowest score of the 100; right end (100): the highest; 50 is the middle. The gold dot places you among people of similar ancestry; the ring, where shown, among Europeans. The shaded middle is where half of people fall.','Chaque score additionne de nombreux petits effets génétiques et vous aligne avec 100 personnes. Extrémité gauche (0) : le score le plus bas des 100 ; extrémité droite (100) : le plus haut ; 50 est le milieu. Le point doré vous situe parmi les personnes d’ascendance proche ; l’anneau, quand il figure, parmi les Européens. Le milieu grisé est l’endroit où se trouve la moitié des gens.');
  /* said once, under the health scores: why there is no worldwide rank, and how the ancestry adjustment was made */
  const PRSFINE=d=>{const rf=obj((obj(d.prs_extended)||{}).reference)||{};
    return`<p class="dna-cap">${esc(T('No score is ranked against the whole world: average scores differ between continents for technical reasons (allele frequencies and linkage patterns), so a worldwide rank would mislead.','Aucun score n’est classé face au monde entier : les moyennes diffèrent entre continents pour des raisons techniques (fréquences des allèles et liaisons), un classement mondial induirait donc en erreur.')+
      (num(rf.pcs)?' '+T(`“Similar ancestry” means the score is adjusted for ${rf.pcs} genetic ancestry coordinates`+(num(rf.pc_snps)?`, read from ${fmt(rf.pc_snps)} markers,`:'')+` against ${str(rf.panel)||'1000 Genomes'}.`,`« Ascendance proche » signifie que le score est ajusté sur ${rf.pcs} coordonnées d’ascendance génétique`+(num(rf.pc_snps)?`, lues sur ${fmt(rf.pc_snps)} marqueurs,`:'')+` face à ${str(rf.panel)||'1000 Genomes'}.`):''))}</p>`};
  /* names with a share of closeness: [{name,sub,w}] */
  const rank=(items,n)=>capped('<ol class="dna-rank"','</ol>',items.map(x=>`<li${fa(x.c)}><span>${esc(x.name)}${x.sub?`<small>${esc(x.sub)}</small>`:''}</span>${num(x.w)?`<span class="br" aria-hidden="true"><i style="width:${Math.max(3,Math.min(100,x.w*100)).toFixed(1)}%"></i></span>`:'<span></span>'}</li>`),n||8);
  function dateText(s){const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(String(s));const t=m?new Date(+m[1],m[2]-1,+m[3]).getTime():Date.parse(s);return isFinite(t)?new Date(t).toLocaleDateString(loc(),{day:'numeric',month:'long',year:'numeric'}):String(s)}

  /* ---------- the sections ---------- */
  /* ---------- against 1000 Genomes: where a measure sits among Europeans and among everyone ---------- */
  let CMP=null,CMPT={},cmpKey=false;
  function cmpIndex(d){CMP=live(d.comparisons);CMPT={};cmpKey=false;
    if(CMP)arr(CMP.traits).forEach(x=>{if(obj(x)&&x.name)CMPT[x.name+'|'+(x.rsid||'')]=x})}
  const GRPN={EUR:['Europeans','Européens'],AFR:['Africans','Africains'],EAS:['East Asians','Asiatiques de l’Est'],SAS:['South Asians','Sud-Asiatiques'],AMR:['Admixed Americans','Américains métissés'],ALL:['Everyone','Tout le monde']};
  const gName=k=>GRPN[k]?T(GRPN[k][0],GRPN[k][1]):k;
  /* "higher than about 70 of 100 Europeans" */
  const rankSay=(p,who)=>{const r=Math.round(p);return p>=55?T(`higher than about ${r} of 100 ${who}`,`plus élevé que chez environ ${r} ${who} sur 100`):p<=45?T(`lower than about ${100-r} of 100 ${who}`,`plus bas que chez environ ${100-r} ${who} sur 100`):T(`near the middle among ${who}`,`vers le milieu parmi les ${who}`)};
  /* how one measure's value is written */
  const CMPF={heterozygosity:v=>pct(v*100,1),roh_total_mb:v=>fmt(v,v<10?1:0)+' Mb',rare_variants:v=>fmt(v,0),neanderthal_pct:v=>pct(v,2)};
  /* what the two ends of each strip mean, and the one caution some of them need */
  const CMPE={heterozygosity:[['Less variety: parents’ families more alike','Moins de diversité : familles des parents plus proches'],['More variety: parents from more different backgrounds','Plus de diversité : parents d’origines plus différentes']],
    roh_total_mb:[['Less: parents’ families unrelated','Moins : familles des parents sans lien'],['More: a small or close-knit ancestral community','Plus : une communauté ancestrale petite ou soudée']],
    rare_variants:[['Fewer rare letters','Moins de lettres rares'],['More rare letters','Plus de lettres rares'],['Read this one loosely: the reference people were fully sequenced, while a chip often misreads very rare letters.','À lire avec souplesse : les personnes de référence ont été entièrement séquencées, alors qu’une puce lit souvent mal les lettres très rares.']],
    neanderthal_pct:[['Less Neanderthal DNA','Moins d’ADN néandertalien'],['More Neanderthal DNA','Plus d’ADN néandertalien'],['African groups sit near zero partly by design: the telling places were chosen because the Neanderthal letter is absent in Yoruba and Mbuti people.','Les groupes africains sont proches de zéro en partie par construction : les positions informatives ont été choisies parce que la lettre néandertalienne est absente chez les Yoruba et les Mbuti.']]};
  function cmpStrip(key){
    const m=CMP&&live(obj(CMP.measures)&&CMP.measures[key]);if(!m||!num(m.mine))return'';
    const G_=obj(m.groups)||{},eu=obj(G_.EUR),al=obj(G_.ALL);if(!eu||!al||!num(eu.percentile)||!num(al.percentile))return'';
    const f=CMPF[key]||(v=>fmt(v,2)),sup=['EUR','AFR','EAS','SAS','AMR'].filter(k=>obj(G_[k])&&num(G_[k].median));
    const vals=[m.mine,eu.p02,eu.p98,al.p02,al.p98].concat(sup.map(k=>G_[k].median)).filter(num);
    let lo=Math.min(...vals),hi=Math.max(...vals);const pad=(hi-lo)*.04||1;lo-=pad;hi+=pad;
    const X=v=>Math.max(0,Math.min(100,(v-lo)/(hi-lo)*100)).toFixed(2);
    const row=(k,g,extra)=>`<div class="dna-cmpr"><span class="lb">${esc(gName(k))}</span><div class="bar">${num(g.p10)&&num(g.p90)?`<span class="band" style="left:${X(g.p10)}%;width:${(X(g.p90)-X(g.p10)).toFixed(2)}%"></span>`:''}${num(g.median)?`<span class="med" style="left:${X(g.median)}%"></span>`:''}${extra||''}<span class="me" style="left:${X(m.mine)}%" data-t="${tip(`<b>${esc(T('You','Vous'))}</b><span>${esc(f(m.mine))}</span>`)}"></span></div></div>`;
    const ticks=sup.filter(k=>k!=='EUR').map(k=>`<span class="ct" style="left:${X(G_[k].median)}%" data-t="${tip(`<b>${esc(gName(k))}</b><span>${esc(T('Middle value ','Valeur médiane ')+f(G_[k].median))}</span><span>${esc(T(`You are ${rankSay(G_[k].percentile,gName(k))}`,`Vous êtes ${rankSay(G_[k].percentile,gName(k))}`))}</span>`)}"></span>`).join('');
    const say=cap1(rankSay(eu.percentile,gName('EUR')))+T('; ',' ; ')+rankSay(al.percentile,T('people worldwide','personnes dans le monde'))+'.';
    const tech=[T(`Yours ${f(m.mine)}`,`Le vôtre ${f(m.mine)}`)+(num(m.mine_pipeline)&&key!=='heterozygosity'&&f(m.mine_pipeline)!==f(m.mine)?T(` on the sites shared with the reference (${f(m.mine_pipeline)} on every chip site)`,` sur les positions communes avec la référence (${f(m.mine_pipeline)} sur toutes les positions de la puce)`):''),
      T(`Europeans: middle ${f(eu.median)}, most between ${f(eu.p10)} and ${f(eu.p90)}`,`Européens : milieu ${f(eu.median)}, la plupart entre ${f(eu.p10)} et ${f(eu.p90)}`),
      T(`everyone: middle ${f(al.median)}`,`tout le monde : milieu ${f(al.median)}`),
      T(`percentiles ${fmt(eu.percentile,0)} (Europeans) and ${fmt(al.percentile,0)} (all ${fmt(al.n)} people in 1000 Genomes)`,`centiles ${fmt(eu.percentile,0)} (Européens) et ${fmt(al.percentile,0)} (les ${fmt(al.n)} personnes de 1000 Genomes)`)].join('; ')+'.';
    const key1=!cmpKey;cmpKey=true;
    return`<div class="dna-cmp"${fa(key==='rare_variants'?'low':'')} role="group" aria-label="${esc(say)}"><p class="say">${esc(say)}</p>${row('EUR',eu)}${row('ALL',al,ticks)}
<div class="ends" aria-hidden="true"><span></span><span><em>${esc(CMPE[key]?T(...CMPE[key][0]):T('Lower','Plus bas'))}</em><em>${esc(CMPE[key]?T(...CMPE[key][1]):T('Higher','Plus haut'))}</em></span></div>
<p class="dna-tech">${esc(tech+(CMPE[key]&&CMPE[key][2]?' '+T(...CMPE[key][2]):''))}</p>${key1?`<p class="dna-cap">${esc(T('Compared with the 2,504 people of 1000 Genomes, measured the same way on the same places. Shaded: where 8 in 10 people fall; line: the middle person; faint ticks on the lower row: the middle of each other continental group (point at one to read it).','Comparé aux 2 504 personnes de 1000 Genomes, mesurées de la même façon aux mêmes positions. En grisé : là où se trouvent 8 personnes sur 10 ; trait : la personne du milieu ; repères pâles sur la ligne du bas : le milieu de chaque autre groupe continental (pointez-en un pour le lire).'))}</p>`:''}</div>`;
  }
  /* how common the person's genotype is at one trait marker */
  function freqLine(t){
    const rs=Object.keys(obj(t.genotypes)||{})[0]||t.rsid||'',c=CMPT[(t.name||'')+'|'+rs];if(!c)return'';
    const one=(g,who)=>{if(!obj(g)||!num(g.genotype_freq))return'';const f=g.genotype_freq;
      return f>=.3?T(`${pct(f*100,0)} of ${who}`,`${pct(f*100,0)} des ${who}`):f>0?T(`about 1 in ${fmt(Math.max(2,Math.round(1/f)))} ${who}`,`environ 1 sur ${fmt(Math.max(2,Math.round(1/f)))} parmi les ${who}`):T(`none of the ${who} in the reference`,`aucun des ${who} de la référence`)};
    const a=one(c.EUR,T('Europeans','Européens')),b=one(c.ALL,T('people worldwide','personnes dans le monde'));if(!a&&!b)return'';
    return`<span class="dna-freq">${esc(T('Your genotype here is shared by ','Votre génotype ici est partagé par ')+[a,b].filter(Boolean).join(T(' and ',' et '))+'.')}</span>`;
  }

  const SEC={ancestry:'anc',roots:'ro',lineages:'lin',structure:'str',traits:'tr',blood:'bl',health:'he',medicines:'rx',pharmacogenomics:'rx',mind:'mi',reconstructed:'rc',speculative:'sp',methods:'me'};
  function secOpening(d,chroms){
    const m=obj(d.meta)||{},name=whose;
    let stat='';
    if(num(m.snps))stat=`<div class="dna-stat"><b>${esc(fmt(m.snps))}</b><span>${esc(num(m.call_rate)?T(`places in your DNA were read, ${rate(m.call_rate)} of them cleanly.`,`positions de votre ADN ont été lues, dont ${rate(m.call_rate)} sans erreur.`):T('places in your DNA were read.','positions de votre ADN ont été lues.'))}</span></div>`;
    else{const f=partsOf(d.ancestry&&d.ancestry.admixture&&d.ancestry.admixture.fine,famHex);if(f.length)stat=`<div class="dna-stat"><b>${esc(String(f.length))}</b><span>${esc(T('populations can be read in your DNA.','populations se lisent dans votre ADN.'))}</span></div>`}
    const bits=[m.chip,m.generated?T('prepared ','préparé le ')+dateText(m.generated):''].filter(Boolean);
    const pgm=live(d.pigmentation),pgHL=arr(d.highlights).some(h=>h&&/hirisplex/i.test(String(h.title||'')));
    const hl=arr(d.highlights).filter(h=>h&&(h.title||h.text)).filter(h=>!(pgm&&pgHL&&/^(eye colou?r|hair( colou?r)?)$/i.test(String(h.title||'').trim())));
    return`<section class="dna-sec dna-hero" id="dna-op" aria-labelledby="dna-op-h"><p class="dna-who">${esc(name)}</p><h1 id="dna-op-h" tabindex="-1">${esc(title())}</h1>
${karyoMini(chroms)}${stat}${bits.length?`<p class="dna-meta">${esc(bits.join(', '))}</p>`:''}${m.chip?`<p class="dna-meta dna-chip" style="max-width:62ch;opacity:.75;font-size:12.5px;line-height:1.5">${esc(chipNote(m))}</p>`:''}
${hl.length?grp(T('What stands out','Ce qui ressort'),`<ul class="dna-hl">${hl.map(h=>{const s=SEC[String(h.section||'').toLowerCase()];
  return`<li${fa(h.confidence)}><div><h4>${esc(h.title||'')}</h4>${dots(h.confidence)}</div><div>${h.text?`<p>${esc(other?theirs(String(h.text)):h.text)}</p>`:''}${s&&present[s]?`<button type="button" class="dna-link" data-go="dna-${s}">${esc(T('Read more in ','Lire la suite : ')+secName(s))}</button>`:''}</div></li>`}).join('')}</ul>`):''}</section>`;
  }

  const REFPOP={GBR:['British','Britanniques'],French:['French','Français'],CHB:['Han Chinese','Chinois han'],YRI:['Yoruba','Yoroubas'],CEU:['Northwest Europeans','Européens du Nord-Ouest']};
  /* "French (all regions; sources)" reads as the name, with what is in brackets beneath it */
  const paren=s=>{const m=/^(.*?)\s*\((.*)\)\s*$/.exec(String(s||''));return m?[m[1],m[2]]:[String(s||''),'']};
  const live=o=>obj(o)&&!o.error?o:null;
  /* the single population that best explains the genome, its chance of being the best match, and the runners-up */
  function closestPop(ad){
    const cp=live(ad.closest_population);if(!cp||!str(cp.closest))return'';
    const rk=arr(cp.ranking).filter(x=>x&&x.population&&num(x.match_probability));
    const top=rk.find(x=>x.population===cp.closest),mp=num(cp.match_probability)?cp.match_probability:top?top.match_probability:null;
    const[nm,src]=paren(cp.closest),next=rk.filter(x=>x.population!==cp.closest).slice(0,2),nn=x=>paren(x.population)[0]+' ('+pct(x.match_probability*100)+')';
    let b=`<div${fa(cp.confidence)}><p class="dna-best"><b>${esc(nm)}</b>${dots(cp.confidence)}</p>`;
    if(num(mp))b+=`<p class="dna-say">${esc(T(`The single population that best explains your genome: a ${pct(mp*100)} chance of being the best match`+(next.length?`, ahead of ${next.map(nn).join(' and ')}.`:'.'),
      `La population qui explique le mieux votre génome : ${pct(mp*100)} de chances d’être la meilleure correspondance`+(next.length?`, devant ${next.map(nn).join(' et ')}.`:'.')))}</p>`;
    if(src)b+=`<p class="dna-tech" style="margin-top:6px">${esc(T('Reference: ','Référence : ')+src)}</p>`;
    b+='</div>';
    const mx=Math.max(...rk.map(x=>x.match_probability),0)||1;
    if(rk.length>1)b+=`<h4 class="dna-h4">${esc(T('Every population compared','Toutes les populations comparées'))}</h4>`+rank(rk.map(x=>{const[n,s]=paren(x.population);return{name:n,sub:[pct(x.match_probability*100),x.population===cp.closest?'':s].filter(Boolean).join(', '),w:x.match_probability/mx}}),5);
    const na=arr(cp.not_assessed_panel_too_small).filter(str);
    if(na.length)b+=`<p class="dna-cap">${esc(T('Not compared, too few reference people: ','Non comparées, trop peu de personnes de référence : ')+na.join(', ')+'.')}</p>`;
    const fr=live(ad.french_region);
    if(fr&&str(fr.closest)){const c=fr.confidence||'speculative',o=arr(fr.ranking).filter(x=>x&&x.region&&x.region!==fr.closest&&!/unspecified/i.test(x.region)).slice(0,2).map(x=>x.region);
      b+=`<p class="dna-say"${fa(c)} style="margin-top:22px">${esc(T(`Within France, the closest region is ${fr.closest}`+(o.length?`, then ${o.join(' and ')}`:'')+'. A hint only: each regional panel is small.',
        `En France, la région la plus proche est ${fr.closest}`+(o.length?`, puis ${o.join(' et ')}`:'')+'. Une simple piste : chaque panel régional est petit.'))} ${dots(c)}</p>`}
    return grp(G('closest'),b,T('Your whole genome set against each reference population in turn.','Votre génome entier comparé à chaque population de référence, tour à tour.'));
  }
  function secAncestry(d,a,chroms){
    let h='';const ad=obj(a.admixture)||{};
    h+=closestPop(ad);
    const broad=admixParts(ad.broad,ad.broad_detail,.1),fine=admixParts(ad.fine,ad.fine_detail,.5);
    if(broad.length||fine.length){
      let b='';const et=live(ad.european_total),fc=ad.fine_confidence,qt=!!(fc||ad.fine_note);
      const bl=T('Broad regions','Grandes régions')+(et&&num(et.pct)?T(`, ${pct(et.pct)} European in total`,`, ${pct(et.pct)} européen au total`):'');
      if(broad.length)b+=`<div class="dna-fig"${fa()}><p class="dna-seglab">${esc(bl)}</p>${segBar(broad,{name:bl})}${legend(broad,1)}</div>`;
      if(fine.length&&qt)b+=`<div class="dna-fig dna-quiet"${fa(fc)}><p class="dna-seglab">${esc(T('A finer mix, as a rough sketch','Un mélange plus fin, en esquisse'))}${dots(fc)}</p>${segBar(fine,{thin:1,name:T('Finer populations','Populations plus fines')})}${legend(fine,1)}
<p class="dna-cap">${esc(T('Neighbouring European peoples are hard to tell apart by mixing percentages, so these shares are rough. The best match above is the tested answer.','Les peuples européens voisins se distinguent mal par des pourcentages de mélange : ces parts sont approximatives. La meilleure correspondance ci-dessus est la réponse vérifiée.'))}</p></div>`;
      else if(fine.length)b+=`<div class="dna-fig"${fa()}><p class="dna-seglab">${esc(T('Finer populations','Populations plus fines'))}</p>${segBar(fine,{name:T('Finer populations','Populations plus fines')})}${legend(fine,1)}</div>`;
      const stt=arr(ad.fine_selftest).filter(x=>x&&x.group),sn=obj(ad.snps)||{};
      if(stt.length)b+=`<p class="dna-cap"${fa()}>${esc(T(`Check: a reference person left out of the comparison is placed mostly in their own group ${pct(stt.filter(x=>x.top===x.group).length/stt.length*100)} of the time.`,`Contrôle : une personne de référence retirée de la comparaison est placée surtout dans son propre groupe ${pct(stt.filter(x=>x.top===x.group).length/stt.length*100)} du temps.`))}</p>`;
      if(num(sn.broad)||num(sn.fine))b+=`<p class="dna-cap">${esc([num(sn.broad)?T(`Broad regions compared on ${fmt(sn.broad)} markers`,`Grandes régions comparées sur ${fmt(sn.broad)} marqueurs`):'',num(sn.fine)?T(`finer populations on ${fmt(sn.fine)}`,`populations plus fines sur ${fmt(sn.fine)}`):''].filter(Boolean).join(', ')+'.')}</p>`;
      if(broad.concat(fine).some(p=>p.ci))b+=`<p class="dna-cap">${esc(T('The small figures after each share are its 95% range.','Les petits chiffres après chaque part donnent son intervalle à 95 %.'))}</p>`;
      h+=grp(G('resemble'),b,T('Your genome compared with reference groups of people living today.','Votre génome comparé à des groupes de référence actuels.'));
    }
    const calcs=arr(a.calculators).filter(c=>c&&partsOf(c.components,()=>'').length);
    if(calcs.length){
      const rows=calcs.map(c=>{const ps=partsOf(c.components,()=>''),col=distinct(ps.map(p=>p.label));ps.forEach(p=>p.hex=col[p.label]);
        const top=ps.slice(0,3).map(p=>`<span>${sw(cv(p.hex))}${esc(p.label.replace(/_/g,' '))} ${esc(pct(p.v))}</span>`).join('');
        return`<div${fa()}><dt>${esc(c.name||c.model||'')}${num(c.k)?`<small>${esc(T(c.k+' groups',c.k+' groupes'))}</small>`:''}</dt><dd>${segBar(ps.map(p=>({...p,label:p.label.replace(/_/g,' ')})),{thin:1,name:c.name||''})}<p>${top}</p></dd></div>`});
      h+=grp(G('calc'),capped('<dl class="dna-calc"','</dl>',rows,6),T('Each public calculator splits the world its own way, so their labels differ; the shape is what to compare.','Chaque calculateur public découpe le monde à sa façon ; comparez la forme plutôt que les noms.'));
    }
    const pt=obj(a.painting)||{};
    if(chroms.length){
      let b=painting(pt,chroms);
      const dt=Object.entries(obj(pt.admixture_dating)||obj((obj(d.roots)||{}).admixture_dates)||{}).filter(([k,v])=>obj(v)&&num(v.generations));
      if(dt.length)b+=`<h4 class="dna-h4">${esc(T('When each ancestry joined your family','Quand chaque ascendance a rejoint votre famille'))}</h4><dl class="dna-eras">${dt.map(([k,v])=>
        `<div${fa()}><dt>${sw(famVar(k))}${esc(k)}</dt><dd>${esc(T(`About ${fmt(v.generations,0)} generations ago`,`Il y a environ ${fmt(v.generations,0)} générations`)+(num(v.approx_year)?T(`, around ${v.approx_year}`,`, vers ${v.approx_year}`):'')+(num(v.tracts_over_1cM)?T(`. Read from ${v.tracts_over_1cM} stretches`,`. Lu sur ${v.tracts_over_1cM} portions`)+(num(v.mean_tract_cm)?T(` averaging ${fmt(v.mean_tract_cm,1)} cM`,` de ${fmt(v.mean_tract_cm,1)} cM en moyenne`):''):'')+'.')}</dd></div>`).join('')}</dl>`;
      h+=grp(G('paint'),b,T('Every stretch of your chromosomes, coloured by the population it most resembles.','Chaque portion de vos chromosomes, colorée selon la population qu’elle rappelle le plus.'));
    }
    const pca=obj(a.pca)||{},p1=pcaFig(pca),p2=pcaFig(pca.world);
    if(p1||p2)h+=grp(G('pca'),(p1?`<h4 class="dna-h4">${esc(str(pca.name)||T('Europe and its neighbours','L’Europe et ses voisins'))}</h4>${p1}`:'')+(p2?`<h4 class="dna-h4">${esc(T('The whole world','Le monde entier'))}</h4>${p2}`:''),
      T('Maps of genetic similarity: each dot is a person from a reference population, and you are the gold point. Closer means more alike.','Des cartes de la ressemblance génétique : chaque point est une personne d’une population de référence, et vous êtes le point doré. Plus c’est proche, plus c’est semblable.'));
    const an=obj(a.ancient);
    if(an){const SENT={WHG:[T('Western hunter-gatherers','Chasseurs-cueilleurs de l’Ouest'),T('lived in Europe after the last Ice Age.','vivaient en Europe après la dernière glaciation.')],
      EEF:[T('Early European farmers','Premiers agriculteurs européens'),T('came from Anatolia about 8,000 years ago and brought farming.','sont venus d’Anatolie il y a environ 8 000 ans avec l’agriculture.')],
      Steppe:[T('Steppe herders','Pasteurs des steppes'),T('rode west from the Pontic steppe about 4,500 years ago.','sont arrivés de la steppe pontique il y a environ 4 500 ans.')]};
      const three=o=>['WHG','EEF','Steppe'].filter(k=>num(o[k])&&o[k]>0).map(k=>({label:SENT[k][0],v:o[k],hex:ANCIENT[k],k}));
      const parts=three(an),oth=obj(an.other)||{};
      Object.entries(oth).forEach(([k,v])=>{if(num(v)&&v>0)parts.push({label:k,v,hex:GREY})});
      const sup=obj(oth.supervised_projection)||{};parts.forEach(p=>{const ci=p.k&&obj(sup[p.k])&&arr(sup[p.k].ci95);if(ci&&ci.length===2)p.ci=ci});
      if(parts.length){
        let b=`<div class="dna-fig"${fa()}>${segBar(parts,{name:T('Ancient ancestry','Ascendance ancienne'),minLabel:9})}<ul class="dna-anc">${parts.map(p=>`<li>${sw(cv(p.hex))}<span><b>${esc(p.label)}, ${esc(pct(p.v))}.</b>${p.k?esc(T('They ','Ils ')+SENT[p.k][1]):''}</span></li>`).join('')}</ul></div>`;
        const ctx=Object.entries(obj(oth.reference_context_qpadm)||{}).filter(([k,v])=>obj(v)&&['WHG','EEF','Steppe'].every(x=>num(v[x])&&v[x]>=-2&&v[x]<=102)&&three(v).length);
        if(ctx.length)b+=`<h4 class="dna-h4">${esc(T('The same three, in other peoples','Les trois mêmes, chez d’autres peuples'))}</h4><dl class="dna-calc">${ctx.map(([k,v])=>{const ps=three(v);
          return`<div${fa()}><dt>${esc(REFPOP[k]?T(REFPOP[k][0],REFPOP[k][1]):k)}</dt><dd>${segBar(ps,{thin:1,name:k})}<p>${ps.map(p=>`<span>${sw(cv(p.hex))}${esc(p.label)} ${esc(pct(p.v))}</span>`).join('')}</p></dd></div>`}).join('')}</dl>`;
        h+=grp(G('three'),b,T('Nearly every European is a blend of the same three ancestral groups, in different amounts.','Presque tous les Européens mêlent les trois mêmes groupes ancestraux, en proportions diverses.'))}}
    h+=neanderthal(a,obj(d.archaic)||{});
    return h;
  }
  function neanderthal(a,ar){
    const nd=obj(a.neanderthal)||obj(ar.f4_ratio)||{},v=num(a.neanderthal_pct)?a.neanderthal_pct:nd.pct,sc=obj(ar.segments_and_counts)||{},ac=obj(nd.archaic_allele_count)||{};
    let b='';
    if(num(v)){const lo=num(nd.se)?Math.max(.1,2-2*nd.se):1.8,hi=num(nd.se)?2+2*nd.se:2.6,d0=Math.min(1,lo-.3,v-.2),d1=Math.max(3.2,hi+.3,v+.2),W=360,X=x=>8+(Math.min(d1,Math.max(d0,x))-d0)/(d1-d0)*(W-16);
      b+=`<div class="dna-nean"${fa(nd.confidence)}><b>${esc(pct(v))}</b><div><p>${esc(T('of your genome comes from Neanderthals, through ancestors who met them about 50,000 years ago.','de votre génome vient de Néandertal, par des ancêtres qui l’ont croisé il y a environ 50 000 ans.')+(num(ac.percentile_vs_gbr)&&!(CMP&&obj(CMP.measures)&&live(CMP.measures.neanderthal_pct))?' '+T(`You carry more Neanderthal variants than ${fmt(ac.percentile_vs_gbr)}% of British people.`,`Vous portez plus de variants néandertaliens que ${fmt(ac.percentile_vs_gbr)} % des Britanniques.`):''))}</p>
<svg viewBox="0 0 ${W} 44" role="img" aria-label="${esc(T(`You: ${pct(v)}. Most Europeans: ${pct(lo,1)} to ${pct(hi,1)}.`,`Vous : ${pct(v)}. La plupart des Européens : de ${pct(lo,1)} à ${pct(hi,1)}.`))}"><rect x="${X(lo)}" y="10" width="${X(hi)-X(lo)}" height="10" rx="2" fill="var(--s2)"/><line x1="8" x2="${W-8}" y1="15" y2="15" stroke="var(--ln2)"/>
${[[d0,'start',8],[lo,'middle',X(lo)],[hi,'middle',X(hi)],[d1,'end',W-8]].map(([t,an,x])=>`<text x="${x}" y="38" text-anchor="${an}">${esc(pct(t,1))}</text>`).join('')}
<circle cx="${X(v)}" cy="15" r="6" fill="var(--ac)" stroke="var(--g)" stroke-width="2"/></svg></div></div><p class="dna-cap">${esc(T('The shaded band is where most Europeans fall.','La bande grisée est la plage de la plupart des Européens.'))}</p>`;
      const cs=cmpStrip('neanderthal_pct');
      if(cs)b=b.replace(/<svg[\s\S]*?<\/svg>/,'').replace(/<p class="dna-cap">[^<]*<\/p>$/,'')+cs;
      const rp=obj(nd.reference_pops)||{},rpt=Object.entries(rp).filter(([k,x])=>num(x)).map(([k,x])=>(REFPOP[k]?T(REFPOP[k][0],REFPOP[k][1]):k)+' '+pct(x,2));
      if(num(nd.f4_ratio_raw_pct)||num(ac.informative_snps))b+=`<p class="dna-tech">${esc([num(ac.informative_snps)?T(`${fmt(ac.my_count)} Neanderthal variants on ${fmt(ac.informative_snps)} telling places`+(num(ac.gbr_mean)?` (British average ${fmt(ac.gbr_mean)})`:''),`${fmt(ac.my_count)} variants néandertaliens sur ${fmt(ac.informative_snps)} positions informatives`+(num(ac.gbr_mean)?` (moyenne britannique ${fmt(ac.gbr_mean)})`:'')):'',
        num(nd.f4_ratio_raw_pct)?T(`cross-check by f4-ratio ${pct(nd.f4_ratio_raw_pct,2)} raw`,`contrôle par rapport f4 ${pct(nd.f4_ratio_raw_pct,2)} brut`)+(num(nd.f4_ratio_se)?` ± ${fmt(nd.f4_ratio_se,2)}`:'')+(num(nd.f4_ratio_calibrated_pct)?T(`, ${pct(nd.f4_ratio_calibrated_pct,2)} calibrated`,`, ${pct(nd.f4_ratio_calibrated_pct,2)} calibré`):'')+(rpt.length?T(` (raw for references: ${rpt.join(', ')}; raw values run low on chip data)`,` (brut pour les références : ${rpt.join(', ')} ; les valeurs brutes sont basses sur puce)`):''):''].filter(Boolean).join('; ')+'.')}</p>`}
    b+=figs([[sc.neanderthal_segment_count,T('Neanderthal stretches found','portions néandertaliennes trouvées')],[sc.neanderthal_segment_total_mb,T('their total length','leur longueur totale'),'Mb'],[num(sc.nean_allele_copies)?sc.nean_allele_copies:ac.my_count,T('Neanderthal variants carried','variants néandertaliens portés')],[sc.den_allele_copies,T('Denisovan variants carried','variants dénisoviens portés')]]);
    const segs=arr(sc.neanderthal_segments).filter(s=>s&&s.chr!=null&&num(s.start)&&num(s.end));
    if(segs.length){const two=segs.some(s=>s.hap===1);
      b+=`<figure class="dna-fig"${fa()}><div class="dna-paint" role="group" aria-label="${esc(T(`${segs.length} Neanderthal stretches across your chromosomes`,`${segs.length} portions néandertaliennes sur vos chromosomes`))}">${mbRows(segs.map(s=>({chr:chrKey(s.chr),a:s.start/1e6,b:s.end/1e6,row:two?(s.hap||0):0,
        t:tip(`<b>${esc(T('Neanderthal stretch','Portion néandertalienne'))}</b><span>${esc(cap1(chrName(chrKey(s.chr))))}</span><span>${esc(mbText(s.start/1e6,s.end/1e6))}</span>${num(s.archaic_alleles)?`<span>${esc(T(s.archaic_alleles+' Neanderthal variants',s.archaic_alleles+' variants néandertaliens'))}</span>`:''}`)})),'var(--ac)',two?2:1)}</div>
<figcaption class="dna-cap">${esc(T('Gold marks are the stretches of your chromosomes inherited from Neanderthals.','Les marques dorées sont les portions de vos chromosomes héritées de Néandertal.'))}</figcaption></figure>`}
    const named=arr(ar.named_alleles).filter(tested).filter(t=>!isSpec(t));
    if(named.length)b+=`<h4 class="dna-h4">${esc(T('Named Neanderthal variants','Variants néandertaliens connus'))}</h4>${traitList(named)}`;
    b+=archaicGenes(live(ar.genes));
    return grp(G('nean'),b);
  }
  /* genes that sit inside the Neanderthal stretches: the ones with a known role first, then the plain list */
  function archaicGenes(gn){
    if(!gn)return'';const kl=arr(gn.known_functional_loci).filter(x=>x&&x.locus),got=kl.filter(x=>x.carried),not=kl.filter(x=>!x.carried),gl=arr(gn.genes).filter(x=>x&&x.gene);
    if(!kl.length&&!gl.length)return'';
    const short=l=>String(l).replace(/\.\.\.$|…$/,'').split('/').slice(0,3).join(', ');
    let b=`<h4 class="dna-h4">${esc(T('Genes inside your Neanderthal stretches','Les gènes dans vos portions néandertaliennes'))}</h4>`;
    if(got.length)b+=traitList(got.map(x=>({name:short(x.locus),result:x.function||'',confidence:x.confidence,basis:x.citation})));
    if(not.length)b+=`<p class="dna-note" style="margin-top:12px"${fa()}>${esc(T('Known Neanderthal versions you do not carry: ','Versions néandertaliennes connues que vous ne portez pas : ')+not.map(x=>short(x.locus)).join('; ')+'.')}</p>`;
    if(gl.length){const id=nid('f');
      b+=`<p class="dna-cap"${fa()}>${esc(num(gn.genes_overlapped)&&num(gn.segments_mapped)?T(`${fmt(gn.genes_overlapped)} genes sit inside your ${fmt(gn.segments_mapped)} longest Neanderthal stretches. Most such stretches have no known effect.`,`${fmt(gn.genes_overlapped)} gènes se trouvent dans vos ${fmt(gn.segments_mapped)} plus longues portions néandertaliennes. La plupart de ces portions n’ont pas d’effet connu.`):T(`${fmt(gl.length)} genes sit inside your Neanderthal stretches.`,`${fmt(gl.length)} gènes se trouvent dans vos portions néandertaliennes.`))}</p>
<button type="button" class="dna-show dna-fold" aria-expanded="false" aria-controls="${id}" data-show="${id}">${esc(T('Show','Afficher'))}</button><div class="dna-fb" id="${id}" hidden><ul class="dna-tags">${gl.map(x=>`<li${fa(x.confidence)}><i>${esc(x.gene)}</i></li>`).join('')}</ul></div>`}
    return b;
  }

  const MODEL={modern_reference_groups:['As a mix of peoples living today','Comme un mélange de peuples actuels'],WHG_EEF_Steppe:['Hunter-gatherers, farmers and herders','Chasseurs-cueilleurs, agriculteurs et pasteurs'],deep_5way:['Five deep sources','Cinq sources profondes']};
  function secRoots(d){
    const r=obj(d.roots)||{},g=obj(r.g25_style)||{},am=obj(r.ancient_matches)||{};let h='';
    const when=x=>[x.country,num(x.approx_bp)?ago(x.approx_bp):num(x.date_bp)?ago(x.date_bp):'',x.era].filter(Boolean).join(', ');
    const na=arr(g.nearest_ancient).filter(x=>x&&x.pop),nm=arr(g.nearest_modern).filter(x=>x&&x.pop);
    const near=list=>{const d0=Math.min(...list.map(x=>num(x.distance)?x.distance:Infinity));return list.map(x=>({name:nice(x.pop),sub:when(x),w:num(x.distance)&&x.distance>0&&isFinite(d0)?d0/x.distance:num(x.distance)?1:null}))};
    const mc=arr(g.my_coordinates),ap=pcaFig({axes:['PC1','PC2'],refs:arr(g.ancient_pca_points),me:num(mc[0])&&num(mc[1])?{x:mc[0],y:mc[1]}:null},{maxLabels:18});
    if(na.length||ap)h+=grp(G('nanc'),(na.length?rank(near(na),8):'')+(ap?`<h4 class="dna-h4">${esc(T('You among ancient populations','Vous parmi les populations anciennes'))}</h4>${ap}`:''),
      T('Your DNA placed among people whose remains were sequenced. The longer the bar, the closer the match.','Votre ADN situé parmi des personnes dont les restes ont été séquencés. Plus la barre est longue, plus la ressemblance est forte.'));
    if(nm.length)h+=grp(G('nmod'),rank(near(nm),8));
    const models=Object.entries(obj(g.models)||{}).filter(([k,v])=>obj(v)&&arr(v.sources).length);
    if(models.length)h+=grp(G('models'),`<dl class="dna-calc">${models.map(([k,v])=>{
      const ps=arr(v.sources).map(s=>Array.isArray(s)?{label:String(s[0]),v:+s[1]}:obj(s)?{label:String(s.name||s.pop||''),v:+(s.pct||s.weight||0)}:null).filter(p=>p&&num(p.v)&&p.v>0).sort((a,b)=>b.v-a.v);
      if(!ps.length)return'';const col=distinct(ps.map(p=>p.label));ps.forEach(p=>{p.hex=col[p.label];p.label=p.label.replace(/_/g,' ')});
      const nmK=MODEL[k]?T(MODEL[k][0],MODEL[k][1]):lab(k.replace(/^best_/,'').replace(/_sources$/,''));
      return`<div${fa(v.confidence)}><dt>${esc(nmK)}${dots(v.confidence)}</dt><dd>${segBar(ps,{thin:1,name:nmK})}<p>${ps.slice(0,6).map(p=>`<span>${sw(cv(p.hex))}${esc(p.label)} ${esc(pct(p.v))}</span>`).join('')}</p></dd></div>`}).join('')}</dl>`);
    const eras=arr(am.by_era).filter(e=>e&&arr(e.closest_groups).length),cg=arr(am.closest_groups).filter(x=>x&&x.group),ci=arr(am.closest_individuals).filter(x=>x&&(x.group||x.id));
    if(eras.length||cg.length||ci.length){
      let b=eras.length?`<dl class="dna-eras">${eras.map(e=>`<div${fa()}><dt>${esc(e.era||'')}</dt><dd>${esc(arr(e.closest_groups).slice(0,5).map(x=>nice(x.group)+(x.country?` (${x.country})`:'')).join(', '))}</dd></div>`).join('')}</dl>`:'';
      const f0=list=>Math.max(...list.map(x=>num(x.f3)?x.f3:0));
      if(cg.length){const m=f0(cg);b+=`<h4 class="dna-h4">${esc(T('Closest groups of any era','Groupes les plus proches, toutes époques'))}</h4>${rank(cg.map(x=>({name:nice(x.group),sub:when(x),w:m&&num(x.f3)?Math.pow(x.f3/m,8):null})),8)}`}
      if(ci.length)b+=`<h4 class="dna-h4">${esc(T('Closest single people','Personnes les plus proches'))}</h4>${table([T('Who','Qui'),T('Where','Où'),T('When','Quand')],ci.map(x=>({cells:[esc(nice(x.group||x.id))+(x.id&&x.group?`<small>${esc(x.id)}</small>`:''),esc([x.locality,x.country].filter(v=>v&&v!=='..'&&v!=='nan').join(', ')),esc(x.approx_date||(num(x.date_bp)?ago(x.date_bp):''))+(x.era?`<small>${esc(x.era)}</small>`:'')]})),8)}`;
      h+=grp(G('eras'),b,T('The ancient groups that share the most with you in each period.','Les groupes anciens qui partagent le plus avec vous à chaque période.'))}
    const sel=arr(r.selection).filter(s=>s&&s.name),got=sel.filter(s=>s.carried&&!isSpec(s)),not=sel.filter(s=>!s.carried);
    if(got.length||not.length)h+=grp(G('sel'),traitList(got.map(s=>({...s,result:s.story||'',story:''})))+(not.length?`<p class="dna-note" style="margin-top:16px"${fa()}>${esc(T('Not carried: ','Non portés : ')+not.map(s=>s.name).join(', ')+'.')}</p>`:''),
      T('Variants that spread because they helped people live through famine, disease or a new diet, and that you carry.','Des variants qui se sont répandus parce qu’ils aidaient à traverser famines, maladies ou nouveaux régimes, et que vous portez.'));
    h+=selOverlay(live(d.selection_overlay));
    const pr=periods(live((obj(d.ancestry)||{}).periods)),ib=ancientIBD(live(d.ancient_ibd));
    /* the periods lead the section; when the screen for shared stretches found nothing, its one line closes the timeline */
    const lead=(pr?grp(G('periods'),pr+(ib&&ib.line?ib.line:''),T('For each period, the ancient group your DNA fits best as a single source.','Pour chaque période, le groupe ancien auquel votre ADN correspond le mieux comme source unique.')):'')+
      (ib&&ib.card?grp(G('ibd'),ib.card):ib&&ib.line&&!pr?grp(G('ibd'),ib.line):'');
    return lead+h;
  }
  /* ancient group labels (AADR) in words: "Serbia_EBA_Maros" becomes "Serbia, Early Bronze Age (Maros)" */
  const AW={EBA:['Early Bronze Age','Bronze ancien'],MBA:['Middle Bronze Age','Bronze moyen'],LBA:['Late Bronze Age','Bronze final'],BA:['Bronze Age','âge du bronze'],
    EIA:['Early Iron Age','premier âge du fer'],LIA:['Late Iron Age','second âge du fer'],IA:['Iron Age','âge du fer'],N:['Neolithic','Néolithique'],EN:['Early Neolithic','Néolithique ancien'],
    MN:['Middle Neolithic','Néolithique moyen'],LN:['Late Neolithic','Néolithique final'],C:['Copper Age','Chalcolithique'],CA:['Copper Age','Chalcolithique'],Mesolithic:['Mesolithic','Mésolithique'],
    Medieval:['Medieval','médiéval'],EarlyMedieval:['early medieval','haut Moyen Âge'],EMedieval:['early medieval','haut Moyen Âge'],LateMedieval:['late medieval','bas Moyen Âge'],
    LateAntiquity:['Late Antiquity','Antiquité tardive'],ImperialRoman:['Imperial Roman','romain impérial'],Roman:['Roman','romain'],LaTene:['La Tène','La Tène'],Hallstatt:['Hallstatt','Hallstatt'],
    Classical:['Classical','classique'],LateArchaic:['Late Archaic','archaïque récent'],Archaic:['Archaic','archaïque'],Hellenistic:['Hellenistic','hellénistique'],Byzantine:['Byzantine','byzantin'],
    Slav:['Slavic','slave'],Viking:['Viking','viking'],Migration:['Migration period','grandes migrations'],Avar:['Avar','avar'],Lombard:['Lombard','lombard'],Merovingian:['Merovingian','mérovingien'],
    Thracian:['Thracian','thrace'],Celtic:['Celtic','celtique'],Saxon:['Saxon','saxon'],Anglo:['Anglo','anglo']};
  function aadrName(g,country){
    const t=String(g||'').split('_').filter(Boolean);if(!t.length)return'';
    const c=t[0],when=[],where=[];
    t.slice(1).forEach(x=>{const w=AW[x];if(w)when.push(T(w[0],w[1]));else where.push(x.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/(\d)$/,' $1'))});
    const ws=when.filter((w,i)=>!when.some((v,j)=>j!==i&&v.length>w.length&&v.toLowerCase().includes(w.toLowerCase())));
    return cap1([country||c,ws.join(', ')].filter(Boolean).join(', '))+(where.length?` (${where.join(' ')})`:'');
  }
  /* calendar years from years before 1950, to the nearest 50 */
  const calY=bp=>{const y=Math.round((1950-bp)/50)*50;return y};
  function calRange(old,yng){const a=calY(old),b=calY(yng);
    if(a<=0&&b<=0)return T(`${fmt(-a)} to ${fmt(-b)} BC`,`de ${fmt(-a)} à ${fmt(-b)} av. J.‑C.`);
    if(a<=0)return T(`${fmt(-a)} BC to AD ${fmt(b)}`,`de ${fmt(-a)} av. J.‑C. à ${fmt(b)} apr. J.‑C.`);
    return T(`AD ${a} to ${b}`,`de ${a} à ${b} apr. J.‑C.`)}
  const PERW={'Bronze Age':'Âge du bronze','Iron Age':'Âge du fer','Roman period':'Période romaine','Early medieval':'Haut Moyen Âge','High and late medieval':'Moyen Âge central et tardif','Neolithic':'Néolithique','Viking Age':'Époque viking'};
  /* one row per period, oldest first: the best-fitting ancient group, when they lived, and the others that also fit */
  function periods(pr){
    const ps=arr(pr&&pr.periods).filter(p=>p&&p.period&&arr(p.closest_single_sources).some(x=>x&&x.group)).sort((a,b)=>(arr(b.years_bp)[1]||0)-(arr(a.years_bp)[1]||0));
    if(!ps.length)return'';
    const rows=ps.map(p=>{const s=arr(p.closest_single_sources).filter(x=>x&&x.group),best=s[0],also=s.slice(1).filter(x=>num(x.p)&&x.p>=.05).slice(0,3),yb=arr(p.years_bp);
      const tech=[best.group,num(best.p)?T(`fit p = ${fmt(best.p,2)}`,`ajustement p = ${fmt(best.p,2)}`):'',num(p.groups_tested)?T(`${fmt(p.groups_fitting_p05||0)} of ${fmt(p.groups_tested)} groups fit`,`${fmt(p.groups_fitting_p05||0)} groupes sur ${fmt(p.groups_tested)} conviennent`):''].filter(Boolean).join(', ');
      return`<li${fa(p.confidence)}><div class="w"><b>${esc(T(p.period,PERW[p.period]||p.period))}</b>${yb.length===2&&num(yb[0])&&num(yb[1])?`<span>${esc(calRange(Math.max(...yb),Math.min(...yb)))}</span>`:''}</div>
<div class="g"><p class="nm">${esc(aadrName(best.group,best.country))}${dots(p.confidence)}</p>${num(best.median_bp)?`<p class="when">${esc(T('People who lived ','Des personnes qui vivaient ')+ago(best.median_bp)+(num(best.n)?T(`, ${fmt(best.n)} sampled`,`, ${fmt(best.n)} échantillonnées`):''))}</p>`:''}
${also.length?`<p class="also">${esc(T('Also fits: ','Convient aussi : ')+also.map(x=>aadrName(x.group,x.country)).join('; '))}</p>`:''}<p class="dna-tech">${esc(tech)}</p></div></li>`});
    const ne=obj(pr.non_european_source);
    return`<ol class="dna-per" aria-label="${esc(T('Periods, oldest first','Périodes, de la plus ancienne à la plus récente'))}">${rows.join('')}</ol><p class="dna-cap">${esc(T('A close fit is the nearest match among the ancient groups tested, not proof of descent.','Un bon accord est la correspondance la plus proche parmi les groupes anciens testés, pas une preuve de descendance.')+(ne&&num(ne.broad_pct)&&str(ne.component)?' '+T(`Each model also allows for your ${pct(ne.broad_pct)} ${ne.component} share.`,`Chaque modèle tient aussi compte de votre part ${ne.component} de ${pct(ne.broad_pct)}.`):''))}</p>`;
  }
  /* long stretches shared with ancient genomes: usually none, said calmly; a card for each one found */
  function ancientIBD(ai){
    if(!ai)return null;const segs=arr(ai.segments_over_12cm).filter(s=>s&&s.chr!=null&&num(s.length_cm)),n=ai.ancient_genomes_screened;
    if(!segs.length)return num(n)||str(ai.result)?{line:`<p class="dna-calm"${fa()}>${esc(num(n)?T(`No long stretch of DNA is shared with any of the ${fmt(n)} ancient genomes checked, as expected for people who lived so long ago.`,`Aucune longue portion d’ADN n’est partagée avec les ${fmt(n)} génomes anciens examinés, comme on s’y attend pour des personnes ayant vécu il y a si longtemps.`):ai.result)}${gloss('ibd')}</p>`}:null;
    const cards=segs.map(s=>`<article class="dna-card"${fa(s.confidence)}><h4>${esc(aadrName(s.group||s.ancient_id,s.country))}</h4><p class="rel">${esc([s.ancient_id,num(s.date_bp)?ago(s.date_bp):''].filter(Boolean).join(', '))}</p>
<div class="dna-rec"><b>${esc(fmt(s.length_cm,1))}</b><span>${esc(T('cM shared on ','cM partagés sur le ')+chrName(chrKey(s.chr))+(num(s.start_bp)&&num(s.end_bp)?', '+mbText(s.start_bp/1e6,s.end_bp/1e6):''))}</span></div><p class="sub">${dots(s.confidence)} ${esc(T('Confidence: ','Confiance : ')+(confWord(confKey(s.confidence))||''))}</p></article>`);
    const marks=segs.filter(s=>num(s.start_bp)&&num(s.end_bp)).map(s=>({chr:chrKey(s.chr),a:s.start_bp/1e6,b:s.end_bp/1e6,t:tip(`<b>${esc(aadrName(s.group||s.ancient_id,s.country))}</b><span>${esc(cap1(chrName(chrKey(s.chr))))}</span><span>${esc(fmt(s.length_cm,1)+' cM')}</span>`)}));
    return{card:`<p class="dna-say">${esc(segs.length===1?T(`One long stretch of your DNA matches an ancient genome. A shared stretch means a shared ancestor, not direct descent.`,`Une longue portion de votre ADN correspond à un génome ancien. Une portion partagée signifie un ancêtre commun, pas une descendance directe.`):T(`${segs.length} long stretches of your DNA match ancient genomes. A shared stretch means a shared ancestor, not direct descent.`,`${segs.length} longues portions de votre ADN correspondent à des génomes anciens. Une portion partagée signifie un ancêtre commun, pas une descendance directe.`))}</p><div class="dna-cards">${cards.join('')}</div>`+
      (marks.length?`<figure class="dna-fig"${fa()}><div class="dna-paint" role="group" aria-label="${esc(T('Shared stretches on your chromosomes','Portions partagées sur vos chromosomes'))}">${mbRows(marks,'var(--ac)')}</div></figure>`:'')};
  }
  /* the loci where natural selection acted in ancient West Eurasia: the ones with a known role first, the rest folded */
  function selOverlay(so){
    const L=arr(so&&so.loci).filter(l=>l&&num(l.posterior));if(!L.length)return'';
    const gene=l=>arr(l.genes).filter(Boolean).slice(0,2).join(', ')||l.rsid||'',cp=l=>num(l.copies_carried)?Math.max(0,Math.min(2,l.copies_carried)):0;
    const cw=l=>{const c=Math.round(cp(l));return c>=2?T('two copies','deux copies'):c===1?T('one copy','une copie'):T('none','aucune')};
    const pips=l=>{const c=cp(l),k=i=>c>=i+.75?'on':c>=i+.25?'half':'';return`<span class="dna-cp" aria-hidden="true"><i class="${k(0)}"></i><i class="${k(1)}"></i></span>`};
    const by=(a,b)=>b.posterior-a.posterior||(b.selection_coefficient||0)-(a.selection_coefficient||0);
    const known=L.filter(l=>str(l.known_function)).sort(by),rest=L.filter(l=>!str(l.known_function)&&l.posterior>=.99).sort(by);
    let b='';const got=so.rising_alleles_carried_posterior_99,ex=so.expected_for_average_european,n99=so.signals_posterior_99;
    if(num(got)&&num(ex)&&num(n99)){const r=got/ex,cmp=r>1.03?T('a few more than','un peu plus que'):r<.97?T('a few fewer than','un peu moins que'):T('about as many as','à peu près autant que');
      b+=`<p class="dna-say"${fa()}>${esc(T(`At the ${fmt(n99)} strongest signals you carry ${fmt(got,0)} copies of the variants that rose, ${cmp} the ${fmt(ex,0)} of an average European.`,`Aux ${fmt(n99)} signaux les plus forts, vous portez ${fmt(got,0)} copies des variants qui ont progressé, ${cmp} les ${fmt(ex,0)} d’un Européen moyen.`))}</p>`}
    const li=l=>`<li${fa(l.confidence)}><span><b>${esc(gene(l))}</b><small>${esc(l.known_function||'')}</small></span><span class="cp">${pips(l)}${esc(cw(l))}${dots(l.confidence)}</span></li>`;
    if(known.length)b+=`<h4 class="dna-h4">${esc(T('The best-known ones, strongest first','Les mieux connus, les plus forts d’abord'))}</h4>${capped('<ul class="dna-sx" aria-label="'+esc(T('Selected loci and the copies you carry','Loci sélectionnés et copies portées'))+'"','</ul>',known.map(li),8)}`;
    if(rest.length){const id=nid('f');
      b+=`<h4 class="dna-h4">${esc(T(`${fmt(rest.length)} more strong signals, role not yet known`,`${fmt(rest.length)} autres signaux forts, rôle encore inconnu`))}</h4><button type="button" class="dna-show dna-fold" aria-expanded="false" aria-controls="${id}" data-show="${id}">${esc(T('Show','Afficher'))}</button><div class="dna-fb" id="${id}" hidden>${
        table([T('Nearest gene','Gène le plus proche'),T('You carry','Vous portez'),T('Advantage per generation','Avantage par génération'),T('Common today','Fréquent aujourd’hui')],rest.map(l=>({c:l.confidence,cells:[`<i>${esc(gene(l))}</i>`,esc(cw(l))+(/imput/i.test(l.genotype_source||'')?`<small>${esc(T('filled in','complété'))}</small>`:''),esc(num(l.selection_coefficient)?pct(l.selection_coefficient*100,1):''),esc(num(l.freq_rising_allele_today)?pct(l.freq_rising_allele_today*100,0):'')]})),10)}</div>`}
    return grp(G('selx'),b,T('Variants that rose in ancient Europe because they helped people survive, and how many copies of each you carry.','Des variants qui ont progressé dans l’Europe ancienne parce qu’ils aidaient à survivre, et combien de copies vous en portez.'));
  }

  function secLineages(d){
    const l=obj(d.lineages)||{},hc=obj((obj(d.roots)||{}).haplogroup_ancient_carriers)||obj(l.ancient_carriers)||{};
    const one=(x,title,story,tech)=>{if(!obj(x)||!(x.haplogroup||arr(x.path).length))return'';const p=arr(x.path).filter(n=>n&&(n.name||n.snp));
      const q=num(x.quality)?`<p class="dna-note">${esc(T('Match quality ','Qualité de la correspondance : ')+pct(x.quality>1?x.quality:x.quality*100))}</p>`:'';
      const node=(n,i)=>{const last=i===p.length-1,yr=num(n.tmrca_ybp)?n.tmrca_ybp:null;
        return`<li${last?' class="me"':''}><span class="nm">${esc(n.name||n.snp)}</span>${n.snp&&n.name?`<span class="snp">${esc(String(n.snp).split(',').slice(0,3).join(', '))}</span>`:''}<span class="age">${esc([last?T('Your branch','Votre branche'):'',yr!=null?(last?T('shared ancestor ','ancêtre commun ')+ago(yr):cap1(ago(yr))):num(n.formed_ybp)?T('formed ','formée ')+ago(n.formed_ybp):''].filter(Boolean).join(', '))}</span></li>`};
      let tl='';
      if(p.length){const items=p.map(node),id=nid('l'),keep=9;let btn='';
        if(items.length>keep+2){lazy[id]={h:items.slice(0,items.length-keep).join(''),pre:1};btn=`<button type="button" class="dna-more" data-more="${id}" style="margin:0 0 4px">${esc(T(`Show the whole line, ${items.length} steps`,`Afficher toute la lignée, ${items.length} étapes`))}</button>`;items.splice(0,items.length-keep)}
        tl=`${btn}<ol class="dna-tl" id="${id}" aria-label="${esc(title+T(', from the root to your branch',', de la racine à votre branche'))}">${items.join('')}</ol>`}
      const st=arr(story).concat(arr(x.story)).filter(str).filter((s,i,a)=>a.indexOf(s)===i);
      const alt=arr(x.alternatives).filter(a=>a&&a.haplogroup).slice(0,4);
      const mk=v=>Array.isArray(v)?v.filter(Boolean).join(' '):str(v),fd=mk(x.found)||mk(x.derived_snps),ms=mk(x.missing),mid=nid('g');
      const marks=fd||ms?`<div${fa()}><button type="button" class="dna-tgl" aria-expanded="false" aria-controls="${mid}" data-show="${mid}" data-lbl="keep">${esc(T('Markers read on this line','Marqueurs lus sur cette lignée'))}</button><div class="dna-gt" id="${mid}" hidden>${fd?`<p style="margin:0">${esc(T('Found: ','Trouvés : '))}<code style="white-space:normal">${esc(fd)}</code></p>`:''}${ms?`<p>${esc(T('Expected but not found: ','Attendus mais absents : '))}<code style="white-space:normal">${esc(ms)}</code></p>`:''}</div></div>`:'';
      return`<div${fa(x.confidence)}><h3>${esc(title)}</h3>${techLine(tech,'haplo')}<p class="dna-hg">${esc(x.haplogroup||'')}</p>${x.haplogroup_long&&x.haplogroup_long!==x.haplogroup?`<p class="dna-hgl">${esc(x.haplogroup_long)}</p>`:''}${q}${tl}
${st.length?`<ul class="dna-story">${st.map(s=>{const i=s.indexOf(': ');return`<li>${i>0?`<b>${esc(s.slice(0,i))}.</b> ${esc(s.slice(i+2))}`:esc(s)}</li>`}).join('')}</ul>`:''}
${alt.length?`<p class="dna-note">${esc(T('Next closest: ','Les plus proches ensuite : ')+alt.map(a=>a.haplogroup+(num(a.quality)?` (${pct(a.quality>1?a.quality:a.quality*100)})`:'')).join(', '))}</p>`:''}${marks}</div>`};
    const r=obj(d.roots)||{};
    const y=one(l.y,T('Your father’s line','La lignée de votre père'),r.y_story,T('Y-DNA haplogroup','Haplogroupe ADN-Y')),mt=one(l.mt,T('Your mother’s line','La lignée de votre mère'),r.mt_story,T('mtDNA haplogroup','Haplogroupe ADNmt'));
    let h='';
    /* no Y line: for a woman that is expected, said in one quiet line; for a man, the chip read too few Y markers */
    const fem=/^f/i.test(String((obj(d.meta)||{}).inferred_sex||'')),noY=!y&&mt?`<div${fa()}><h3>${esc(T('Your father’s line','La lignée de votre père'))}</h3><p class="dna-calm" style="margin-top:10px">${esc(fem?T('Not in this test: the Y chromosome passes only from father to son, so a woman carries none. Your father’s line can be read from a brother, your father or a paternal uncle.','Absente de ce test : le chromosome Y ne passe que de père en fils, une femme n’en porte donc pas. La lignée paternelle peut se lire chez un frère, le père ou un oncle paternel.'):T('Too few Y markers were read to place this line.','Trop peu de marqueurs Y ont été lus pour situer cette lignée.'))}</p></div>`:'';
    if(y||mt)h+=`<div class="dna-grp" data-h=""><div class="dna-lin">${y}${noY}${mt}</div><p class="dna-cap" style="margin-top:20px">${esc(T('Steps are shown in order, not to scale; each age is when that branch’s last common ancestor lived.','Les étapes sont dans l’ordre, pas à l’échelle ; chaque âge indique quand vivait le dernier ancêtre commun de la branche.'))}</p></div>`;
    const car=(list,key)=>table([T('Who','Qui'),T('Where','Où'),T('When','Quand'),T('Branch','Branche')],arr(list).filter(x=>x&&(x.group||x.id)).map(x=>({cells:[esc(nice(x.group||x.id))+(x.id&&x.group?`<small>${esc(x.id)}</small>`:''),esc([x.locality,x.country].filter(v=>v&&v!=='..'&&v!=='nan').join(', ')),esc(x.date||(num(x.date_bp)?ago(x.date_bp):'')),esc(x[key]||'')+(x.match?`<small>${esc(x.match)}</small>`:'')]})),8);
    const cy=car(hc.y_carriers,'y'),cm=car(hc.mt_carriers,'mt');
    if(cy)h+=grp(G('ycar'),cy,num(hc.y_carriers_total)?T(`${fmt(hc.y_carriers_total)} sequenced ancient men share a branch of your Y line. The closest come first.`,`${fmt(hc.y_carriers_total)} hommes anciens séquencés partagent une branche de votre lignée Y. Les plus proches d’abord.`):'');
    if(cm)h+=grp(G('mcar'),cm,hc.mt_match_level?T(`Ancient people who carried mitochondrial group ${hc.mt_match_level}.`,`Des personnes anciennes qui portaient le groupe mitochondrial ${hc.mt_match_level}.`):'');
    return h;
  }

  function secStructure(d){
    const s=obj(d.structure)||{},r=obj(s.roh);let h='';
    if(r){let b=figs([[r.total_mb,T('total in runs','au total'),'Mb'],[r.count,T('runs','segments')],[r.longest_mb,T('longest run','le plus long'),'Mb'],[r.segments_over_5mb,T('runs over 5 Mb','segments de plus de 5 Mb')],[num(r.froh)?pct(r.froh*100):'',T('of your genome','de votre génome')]]);
      const segs=arr(r.segments).filter(x=>x&&x.chr!=null&&num(x.start)&&num(x.end));
      if(segs.length)b+=`<figure class="dna-fig"${fa()}><div class="dna-paint" role="group" aria-label="${esc(T(`${segs.length} runs of homozygosity across your chromosomes`,`${segs.length} segments homozygotes sur vos chromosomes`))}">${mbRows(segs.map(x=>({chr:chrKey(x.chr),a:x.start/1e6,b:x.end/1e6,
        t:tip(`<b>${esc(T('Run of homozygosity','Segment homozygote'))}</b><span>${esc(cap1(chrName(chrKey(x.chr))))}</span><span>${esc(mbText(x.start/1e6,x.end/1e6))}</span><span>${esc(fmt(num(x.mb)?x.mb:(x.end-x.start)/1e6,1)+' Mb')}</span>`)})),'var(--ac)')}</div>
<figcaption class="dna-cap">${esc(T('Chromosomes drawn to scale. Gold marks are stretches where both copies match.','Chromosomes à l’échelle. Les marques dorées sont les portions où les deux copies sont identiques.'))}</figcaption>
${srTable(T('Runs of homozygosity','Segments homozygotes'),[T('Chromosome','Chromosome'),T('Start (Mb)','Début (Mb)'),T('End (Mb)','Fin (Mb)'),T('Length (Mb)','Longueur (Mb)')],segs.map(x=>[chrKey(x.chr),fmt(x.start/1e6,1),fmt(x.end/1e6,1),num(x.mb)?fmt(x.mb,1):'']))}</figure>`;
      /* said from the numbers, with the pipeline's thresholds, so the words fit whoever's page this is */
      const t15=r.total_mb_over_1_5,lg=r.longest_mb,rohSay=num(t15)&&num(lg)?(lg>=20||t15>120?T('Long runs like these mean the parents were likely related within a few generations (second cousins or closer).','De si longs segments signifient que les parents étaient probablement apparentés à quelques générations près (cousins issus de germains ou plus proches).'):lg>=8||t15>50?T('Some long runs: the parents may share ancestry within roughly 5 to 8 generations, or come from a small, close-knit community.','Quelques longs segments : les parents partagent peut-être des ancêtres à 5 à 8 générations environ, ou viennent d’une petite communauté soudée.'):T('Few and short runs, typical of parents whose families were not related. These runs measure how related the mother’s and the father’s families were, not either side on its own.','Des segments peu nombreux et courts, typiques de parents dont les familles n’étaient pas apparentées. Ils mesurent la parenté entre la famille de la mère et celle du père, pas chaque côté isolément.')):'';
      if(rohSay||str(r.interpretation))b+=`<p class="dna-say"${fa()}>${esc(rohSay||r.interpretation)}</p>`;
      if(str(r.reference))b+=`<p class="dna-cap">${esc(/^Outbred Europeans on chip data/.test(r.reference)?T('Outbred Europeans on chip data typically show 0 to 40 Mb in runs over 1.5 Mb, the longest under 5 Mb; children of first cousins average about 180 Mb (6% of the genome).','Sur puce, les Européens sans consanguinité montrent en général 0 à 40 Mb en segments de plus de 1,5 Mb, le plus long sous 5 Mb ; les enfants de cousins germains en ont environ 180 Mb (6 % du génome).'):r.reference)}</p>`;
      const u=r.uniparental_isodisomy_screen,ul=arr(u).filter(x=>x&&x.chr!=null);
      if(str(u))b+=`<p class="dna-say"${fa()}>${esc(u)}.</p>`;
      else if(ul.length)b+=`<p class="dna-say"${fa()}>${esc(ul.map(x=>T(`${cap1(chrName(chrKey(x.chr)))} is ${num(x.fraction)?pct(x.fraction*100):''} homozygous${num(x.roh_mb)?` (${fmt(x.roh_mb,1)} Mb)`:''}`,`${cap1(chrName(chrKey(x.chr)))} est homozygote à ${num(x.fraction)?pct(x.fraction*100):''}${num(x.roh_mb)?` (${fmt(x.roh_mb,1)} Mb)`:''}`)).join('. ')+'.')}</p>`;
      b+=cmpStrip('roh_total_mb');
      h+=grp(G('roh'),b,T('Long stretches where the copy from your mother and the copy from your father are identical show how closely your parents were related.','Les longues portions où la copie de votre mère et celle de votre père sont identiques montrent à quel point vos parents étaient apparentés.'))}
    const het=s.heterozygosity,cr=num(s.call_rate)?s.call_rate:(obj(d.meta)||{}).call_rate;let v='';
    if(num(het)||num(cr))v=figs([[num(het)?pct(het<=1?het*100:het,1):'',T('of tested places where your two copies differ','des positions testées où vos deux copies diffèrent')],[num(cr)?rate(cr):'',T('of places read cleanly','des positions lues sans erreur')]]);
    else if(str(het))v=`<p class="dna-say">${esc(het)}</p>`;
    else if(obj(het))v=generic(het);
    v+=cmpStrip('heterozygosity');
    if(v)h+=grp(G('het'),`<div${fa()}>${v}</div>`);
    const rv=obj(s.rare_variants);
    if(rv&&num(rv.checked)){const ex=arr(rv.examples).filter(x=>x&&x.rsid);
      h+=grp(G('rare'),`<div${fa()}>${figs([[rv.checked,T('places compared','positions comparées')],[rv.rare_lt_0_5pct,T('carry a variant seen in under 0.5% of people','portent un variant vu chez moins de 0,5 % des gens')],[rv.rare_lt_0_1pct_or_singletonish,T('of those, under 0.1%','dont moins de 0,1 %')],[rv.nonref_not_in_1kg_panel,T('not seen in the reference at all','jamais vus dans la référence')]])}</div>`+
        cmpStrip('rare_variants')+(ex.length?table([T('Marker','Marqueur'),T('Position','Position'),T('Yours','Le vôtre'),T('Seen in','Vu chez')],ex.map(x=>({cells:[esc(x.rsid),esc(T('chr','chr')+' '+x.chr+(num(x.pos)?', '+fmt(x.pos):'')),esc((x.gt||'')+(x.alt?T(`, rare letter ${x.alt}`,`, lettre rare ${x.alt}`):'')),esc(num(x.af_1kg)?(x.af_1kg>0?pct(x.af_1kg*100):T('nobody','personne')):'')]})),6):''))}
    return h;
  }

  const pctOf=t=>{const m=/([\d.]+)\s*(?:st|nd|rd|th)?\s+percentile/i.exec(str(t.result));return num(t.percentile)?t.percentile:m?+m[1]:null};
  /* eye and hair colour from the combined model; the single markers it weighs become its supporting detail */
  const PIGRX=/eye|iris|hair colou?r|blond|red[- ]hair|\bMC1R\b|HERC2|OCA2|KITLG/i,PIGNOT=/skin|freckl|grey|gray|texture|curl|tann|balding/i;
  const OLDPIG=/prediction|plex-style|rule based/i;let pgHair=null;
  const isPigCall=t=>/pigment/i.test(t.category||'')&&PIGRX.test(itemName(t))&&!PIGNOT.test(itemName(t));
  function pigment(pg,support){
    if(!pg||!(obj(pg.eye)||obj(pg.hair)))return'';
    const EYE={Blue:['#6f9fe0',T('Blue','Bleu')],Intermediate:['#8fae6a',T('Green or hazel','Vert ou noisette')],Brown:['#93603f',T('Brown','Marron')]};
    const HAIR={Blond:['#dcb75c',T('Blond','Blond')],Brown:['#86593a',T('Brown','Châtain')],Black:['#4a3f38',T('Black','Noir')],Red:['#c9562f',T('Red','Roux')]};
    const one=(o,M,title,extra)=>{if(!obj(o)||!obj(o.probabilities))return'';
      const ps=Object.entries(o.probabilities).filter(([k,v])=>num(v)&&v>0).map(([k,v])=>({k,label:M[k]?M[k][1]:k,v:v*100,hex:M[k]?M[k][0]:GREY})).sort((a,b)=>b.v-a.v);if(!ps.length)return'';
      const call=ps.find(p=>p.k.toLowerCase()===String(o.call||'').toLowerCase())||ps[0];
      const close=ps.length>1&&ps[0].v-ps[1].v<5;
      return`<div class="dna-pigc"${fa(o.confidence)}><p class="k">${esc(title)}</p><p class="a">${esc(close?T(`${ps[0].label} or ${ps[1].label.toLowerCase()}: too close to call`,`${ps[0].label} ou ${ps[1].label.toLowerCase()} : trop proche pour trancher`):T(`${call.label}, most likely`,`${call.label}, le plus probable`))}${dots(o.confidence)}</p>${segBar(ps,{name:title,minLabel:13})}${legend(ps,1)}${extra||''}</div>`};
    const sh=obj(pg.hair)&&obj(pg.hair.shade)?Object.entries(pg.hair.shade).filter(([k,v])=>num(v)).sort((a,b)=>b[1]-a[1])[0]:null;
    const shade=sh?`<p class="dna-cap">${esc(/light/i.test(sh[0])?T(`A light shade is more likely (${pct(sh[1]*100)}).`,`Une nuance claire est plus probable (${pct(sh[1]*100)}).`):T(`A dark shade is more likely (${pct(sh[1]*100)}).`,`Une nuance foncée est plus probable (${pct(sh[1]*100)}).`))}</p>`:'';
    const cards=one(pg.eye,EYE,T('Eyes','Yeux'))+one(pg.hair,HAIR,T('Hair','Cheveux'),shade);if(!cards)return'';
    /* the older rule-based colour summaries are superseded by the model above, so they are not shown as rival answers */
    support=support.filter(t=>!OLDPIG.test(itemName(t)));
    const sk=obj(pg.skin),skin=sk&&sk.computed===false?`<p class="dna-calm" style="margin-top:14px">${esc(T('Skin colour is not predicted here: the published skin model cannot be run on this computer without sending DNA away, and that is never done.','La couleur de peau n’est pas prédite ici : le modèle publié ne peut pas tourner sur cet ordinateur sans envoyer l’ADN ailleurs, ce qui n’est jamais fait.'))}</p>`:'';
    const ph=pgHair&&num(pctOf(pgHair))&&obj(pg.hair)&&/blond/i.test(String(pg.hair.call||''))&&pctOf(pgHair)>=60?`<p class="dna-cap">${esc(T(`A separate many-marker score (under Polygenic traits) puts your hair darker than about ${Math.round(pctOf(pgHair))} of 100 Europeans. It ranks shade among Europeans, while the model here predicts the colour itself; the two can differ, and childhood blond often darkens with age.`,`Un score à nombreux marqueurs (dans Caractères polygéniques) place vos cheveux plus foncés que chez environ ${Math.round(pctOf(pgHair))} Européens sur 100. Il classe la nuance parmi les Européens, alors que le modèle ci-dessus prédit la couleur elle-même ; les deux peuvent différer, et le blond de l’enfance fonce souvent avec l’âge.`))}</p>`:'';
    const sm=obj(pg.snps_summary)||{},ms=arr(sm.missing),id=nid('g'),snps=arr(pg.snps).filter(s=>s&&s.rsid);
    const how=s=>/chip/i.test(s.source||'')?T('read directly','lu directement'):/imput/i.test(s.source||'')?T('filled in','complété'):T('not available','indisponible');
    const det=(snps.length?table([T('Marker','Marqueur'),T('Gene','Gène'),T('Yours','Le vôtre'),T('How it was read','Comment il a été lu')],snps.map(s=>({cells:[esc(s.rsid),esc(s.gene||''),esc(s.genotype||T('not read','non lu')),esc(how(s))]})),8):'')+
      (support.length?`<h4 class="dna-h4">${esc(T('The single markers, one at a time','Les marqueurs isolés, un par un'))}</h4><p class="dna-note">${esc(T('The model above weighs these together, so where one of them points elsewhere, the model is the better guide.','Le modèle ci-dessus les pèse ensemble : quand l’un d’eux indique autre chose, c’est le modèle qui fait foi.'))}</p>${traitList(support,12)}`:'');
    const foot=num(sm.total)?T(`Read from ${fmt(sm.total)} markers: ${fmt(sm.read_directly||0)} read directly, ${fmt(sm.imputed||0)} filled in`+(ms.length?`, ${fmt(ms.length)} not available.`:'.'),`Lu sur ${fmt(sm.total)} marqueurs : ${fmt(sm.read_directly||0)} lus directement, ${fmt(sm.imputed||0)} complétés`+(ms.length?`, ${fmt(ms.length)} indisponibles.`:'.')):'';
    return grp(G('pig'),`<div class="dna-pig">${cards}</div>${ph}${skin}${foot||det?`<div class="dna-tr" style="margin-top:18px"><span class="nm">${esc(foot)}</span>${det?`<button type="button" class="dna-tgl" aria-expanded="false" aria-controls="${id}" data-show="${id}" data-lbl="keep">${esc(T('Detail','Détail'))}</button>`:''}</div>${det?`<div class="dna-fb" id="${id}" hidden>${det}</div>`:''}`:''}`);
  }
  function secTraits(d){
    let list=arr(d.traits).filter(tested).filter(t=>!isSpec(t));const by=new Map(),pg=live(d.pigmentation);
    pgHair=list.find(t=>/polygenic/i.test(t.category||'')&&/hair colou?r/i.test(itemName(t)))||null;
    let pig='';if(pg&&(obj(pg.eye)||obj(pg.hair))){const sup=list.filter(isPigCall);pig=pigment(pg,sup);if(pig)list=list.filter(t=>!isPigCall(t))}
    list.forEach(t=>{const c=t.category||T('Other','Autres');if(!by.has(c))by.set(c,[]);by.get(c).push(t)});
    return pig+[...by].map(([c,ts])=>{const sc=ts.map(t=>({t,p:pctOf(t)})),poly=/polygenic/i.test(c)&&sc.every(x=>x.p!=null);
      return poly?grp(G('ptr'),prsList(sc.map(x=>({...x.t,percentile:x.p,source:x.t.basis||x.t.source}))),PRSNOTE()):grp(c,traitList(ts))}).join('')+
      (has((obj(d.annotation)||{}).imputed_lookups)?grp(G('imp'),generic(d.annotation.imputed_lookups),T('Markers the chip did not read, filled in from the reference panel and looked up.','Des marqueurs que la puce n’a pas lus, complétés à partir du panel de référence puis consultés.')):'');
  }

  function secBlood(d){
    let h='';const bl=arr(d.blood).filter(tested).filter(b=>!isSpec(b)),hl=obj(d.hla)||{};
    if(bl.length)h+=grp(G('blood'),traitList(bl.map(b=>({...b,name:b.system}))));
    const calls=arr(hl.calls).filter(c=>c&&c.locus&&(c.allele1||c.allele2));
    if(calls.length)h+=grp(G('hla'),table([T('Gene','Gène'),T('Your two types','Vos deux types')],calls.map(c=>({c:c.confidence||(num(c.posterior)?c.posterior:''),cells:[esc(c.locus),esc([c.allele1,c.allele2].filter(Boolean).join(' / '))]})),20),
      T('The genes your immune system uses to tell self from other.','Les gènes dont votre système immunitaire se sert pour distinguer le soi du non-soi.'))+(str(hl.caveat)?`<p class="dna-cap">${esc(hl.caveat)}</p>`:'');
    const nb=arr(hl.notable_alleles).filter(x=>x&&x.allele),cq=arr(hl.coeliac_dq).filter(str);
    if(nb.length||cq.length)h+=grp(G('hla2'),traitList(nb.map(x=>({name:x.allele+(x.kind?', '+x.kind:''),result:x.meaning,confidence:x.confidence})))+(cq.length?`<p class="dna-say"${fa()}>${esc(T('Coeliac types: ','Types cœliaques : ')+cq.join(', ')+'.')}</p>`:''));
    return h;
  }

  const gwasRows=list=>list.map(x=>({c:x.confidence,cells:[esc(x.trait||x.mapped_trait||'')+(x.study?`<small>${esc(x.study)}</small>`:''),
    esc([x.rsid,x.risk_allele].filter(Boolean).join('-')+(num(x.copies)?' ×'+x.copies:''))+(x.gene?`<small>${esc(x.gene)}</small>`:''),
    esc(num(x.effect)?(x.effect_type==='OR'?T('odds ratio ','rapport de cotes ')+fmt(x.effect,2):T('effect ','effet ')+fmt(x.effect,3)):'')]}));
  const GWHEAD=()=>[T('Trait','Caractère'),T('Variant you carry','Variant que vous portez'),T('Size','Ampleur')];
  function secHealth(d){
    const he=obj(d.health)||{},gw=obj((obj(d.annotation)||{}).gwas_catalog)||{};let h='';
    const rk=arr(he.risk).filter(tested).filter(r=>!isSpec(r));
    if(rk.length)h+=grp(G('single'),showAll()+rk.map(r=>{const res=str(r.result),it=str(r.interpretation);
      return disclosure(itemName(r),r.category||'',`${res?`<p${res.length<=44?' class="r"':''}>${esc(res)}</p>`:''}${it&&it!==res?`<p>${esc(it)}</p>`:''}<p class="mu">${gtText(r.genotypes)}</p>${str(r.basis)?`<p class="mu">${esc(r.basis)}</p>`:''}`,r.confidence)}).join(''),
      T('Single variants with a known link to a condition. Each stays closed until you open it.','Des variants isolés liés à une maladie connue. Chacun reste fermé jusqu’à ce que vous l’ouvriez.'));
    const ca=arr(he.carrier).filter(obj);
    if(ca.length)h+=grp(G('clinvar'),showAll()+ca.map(c=>disclosure(c.condition||c.gene||'',c.gene||'',
      `<p class="r">${esc(cap1(c.status||c.zygosity||''))}</p>${c.confirm?`<p>${esc(T('Read from a testing chip, which often misreads rare variants: confirm with a clinical test before acting on it.','Lu sur une puce, qui lit souvent mal les variants rares : à confirmer par un test clinique avant d’agir.'))}</p>`:''}<p>${esc(c.variant||'')}</p><p class="mu">${esc([c.genotype?T('genotype ','génotype ')+c.genotype:'',str(c.clinvar_significance).replace(/_/g,' '),num(c.review_stars)?T(`${c.review_stars} of 4 review stars`,`${c.review_stars} étoiles de revue sur 4`):''].filter(Boolean).join(', '))}</p>${c.all_conditions&&c.all_conditions!==c.condition?`<p class="mu">${esc(String(c.all_conditions).replace(/\|/g,', '))}</p>`:''}`,c.confidence)).join(''),
      T('Variants listed as disease-causing in the ClinVar database that your file shows you carry.','Des variants classés pathogènes dans la base ClinVar et que votre fichier indique chez vous.'));
    const pr=arr(he.prs).filter(p=>p&&num(p.percentile)&&!isSpec(p));
    if(pr.length)h+=grp(G('prs'),prsList(pr)+PRSFINE(d),PRSNOTE());
    const top=arr(gw.top).filter(x=>x&&(x.trait||x.mapped_trait)&&!isSpec(x)),bt=Object.entries(obj(gw.carried_by_trait_top60)||{}).filter(([k,v])=>num(v));
    if(top.length||bt.length||num(gw.carried))h+=grp(G('gwas'),
      `<div${fa()}>${figs([[gw.carried,T('associations carried','associations portées')],[gw.associations_tested,T('could be checked','vérifiables')]])}</div>`+table(GWHEAD(),gwasRows(top),12)+
      (bt.length?`<h4 class="dna-h4">${esc(bt.filter(([k])=>/^[A-Z][\w'’ -]* [A-Z]{1,3}$/.test(k)).length>bt.length/2?T('Studies with the most associations you carry, by first author','Études aux associations portées les plus nombreuses, par premier auteur'):T('Traits with the most associations','Caractères aux associations les plus nombreuses'))}</h4>${capped('<ul class="dna-tags"','</ul>',bt.map(([k,v])=>`<li${fa()}>${esc(k)}<b>${esc(fmt(v))}</b></li>`),24)}`:''),
      T('Every variant of yours that a published genome-wide study has tied to a trait, strongest first.','Chacun de vos variants qu’une étude pangénomique publiée a relié à un caractère, les plus forts d’abord.'));
    h+=varEffects(live(d.variant_effects));
    return h?medLine()+h:'';
  }
  /* AlphaMissense, popEVE and CADD: kept folded and secondary, every row low or speculative */
  function varEffects(vf){
    if(!vf)return'';const lp=arr(vf.missense_likely_pathogenic).filter(obj),pe=arr(vf.missense_popeve_most_deleterious_1pct).filter(obj),rc=arr(vf.rare_high_cadd).filter(obj);
    if(!lp.length&&!pe.length&&!rc.length&&!num(vf.missense_carried))return'';
    const zy=x=>/^hom/i.test(x.zygosity||'')?T('two copies','deux copies'):/^het/i.test(x.zygosity||'')?T('one copy','une copie'):'';
    const sc=x=>[num(x.am_pathogenicity)?'AlphaMissense '+fmt(x.am_pathogenicity,2):'',num(x.popeve_rank_pct)?T(`popEVE, most severe ${pct(x.popeve_rank_pct)}`,`popEVE, ${pct(x.popeve_rank_pct)} les plus sévères`):'',num(x.cadd_phred)?'CADD '+fmt(x.cadd_phred,0):''].filter(Boolean);
    const rows=l=>l.map(x=>({c:x.confidence,cells:[`<i>${esc(String(x.gene||'').split(',').join(', '))}</i>`+(x.protein_variant||x.id?`<small>${esc([x.protein_variant,x.id].filter(Boolean).join(', '))}</small>`:''),
      esc(sc(x)[0]||'')+(sc(x).length>1?`<small>${esc(sc(x).slice(1).join(', '))}</small>`:''),esc(zy(x))+(x.imputed?`<small>${esc(T('filled in','complété'))}</small>`:''),
      esc(num(x.af_1kg)?(x.af_1kg>0?pct(x.af_1kg*100):T('nobody','personne')):'')]}));
    const hd=[T('Gene','Gène'),T('Prediction','Prédiction'),T('You carry','Vous portez'),T('Seen in','Vu chez')];
    const cb=obj(vf.missense_by_class)||{};
    let b=`<div${fa()}>${figs([[vf.missense_carried,T('protein-changing variants carried','variants modifiant une protéine portés')],[cb.pathogenic,T('of them predicted damaging','dont prédits dommageables')],[vf.rare_carried,T('rare variants carried','variants rares portés')],[vf.rare_high_cadd_count,T('rare and scored as possibly harmful','rares et notés possiblement nocifs')]])}</div>`;
    if(lp.length)b+=`<h4 class="dna-h4">${esc(T('Protein changes most likely to matter','Les changements de protéine les plus susceptibles de compter'))}</h4>${table(hd,rows(lp),6)}`;
    if(pe.length)b+=`<h4 class="dna-h4">${esc(T('Rarest kinds of change, by popEVE','Les changements les plus rares, selon popEVE'))}</h4>${table(hd,rows(pe),6)}`;
    if(rc.length)b+=`<h4 class="dna-h4">${esc(T('Rare variants with the highest CADD scores','Variants rares aux scores CADD les plus élevés'))}</h4>${table(hd,rows(rc),6)}`;
    return grp(G('vfx'),b,T('These are computer predictions of possible harm, not diagnoses; everyone carries many, and most are harmless.','Ce sont des prédictions informatiques d’un effet possible, pas des diagnostics : tout le monde en porte beaucoup, et la plupart sont sans effet.'));
  }

  const STD=/standard|recommended starting dose|no action|does not provide|not possible/i;
  function secMeds(d){
    const he=obj(d.health)||{},pc=obj(d.pharmcat)||{};let h='';
    { /* the short version for a doctor or pharmacist: only genes that are not the usual type, and what they change */
      const odd=arr(he.pharmacogenomics).filter(p=>p&&p.gene&&!isSpec(p)&&p.phenotype&&!/^(normal|typical|not tested|unknown|indeterminate)/i.test(String(p.phenotype))&&!/normal (metabolizer|function|sensitivity)|typical/i.test(String(p.phenotype)));
      if(odd.length)h+=`<div class="dna-card dna-doc"><h4>${esc(T('Worth telling a doctor or pharmacist','À signaler à un médecin ou un pharmacien'))}</h4><ul>${odd.map(p=>`<li><b>${esc(p.gene)}</b>: ${esc(p.phenotype)}${p.drugs?`. ${esc(p.drugs)}`:''}</li>`).join('')}</ul><p class="dna-cap">${esc(T('From a consumer chip: ask for a clinical pharmacogenetic test before changing any medicine.','D’après une puce grand public : demandez un test pharmacogénétique clinique avant de changer un médicament.'))}</p></div>`;
    }
    const pg=arr(he.pharmacogenomics).filter(p=>p&&p.gene&&!isSpec(p));
    if(pg.length)h+=grp(G('pgx'),table([T('Gene','Gène'),T('Your type','Votre profil'),T('What it means for medicines','Ce que cela change pour les médicaments')],
      pg.map(p=>({c:p.confidence,cells:[esc(p.gene)+`<small>${esc(p.diplotype||'')}</small>`,esc(p.phenotype||''),esc(Array.isArray(p.drugs)?p.drugs.join(', '):p.drugs||'')]})),30),
      T('Worth showing to a doctor or pharmacist before a new prescription.','À montrer à un médecin ou un pharmacien avant une nouvelle ordonnance.'));
    const calls=arr(pc.calls).filter(c=>c&&c.gene);
    if(calls.length||str(pc.cyp2d6_from_snvs))h+=grp(G('pcat'),table([T('Gene','Gène'),T('Your type','Votre profil'),T('Function','Fonction')],
      calls.map(c=>({c:c.confidence,cells:[esc(c.gene),esc(c.diplotype||''),esc([c.phenotype,c.activity_score!=null&&c.activity_score!==''?T('activity score ','score d’activité ')+c.activity_score:''].filter(Boolean).join(', '))]})),30)+
      (str(pc.cyp2d6_from_snvs)?`<p class="dna-say"${fa('low')}>CYP2D6: ${esc(pc.cyp2d6_from_snvs.replace(/\s*\(.*\)\s*$/,''))} ${dots('low')}</p>`:''));
    const recs=arr(pc.recommendations).filter(r=>r&&r.drug&&r.recommendation);
    if(recs.length){const diff=recs.filter(r=>!STD.test(r.recommendation)),same=recs.filter(r=>STD.test(r.recommendation));
      const tb=(list,n)=>table([T('Medicine','Médicament'),T('Guidance','Recommandation')],list.map(r=>({c:r.confidence,cells:[esc(r.drug)+`<small>${esc(r.source||'')}</small>`,esc(r.recommendation)+(r.classification||arr(r.genotypes).length?`<small>${esc([r.classification,arr(r.genotypes).join(', ')].filter(Boolean).join(', '))}</small>`:'')]})),n);
      h+=grp(G('guide'),(diff.length?`<h4 class="dna-h4">${esc(T('Where the guidance differs from the usual','Là où la recommandation diffère de l’habituelle'))}</h4>${tb(diff,10)}`:'')+(same.length?`<h4 class="dna-h4">${esc(T('Where the usual dose applies','Là où la dose habituelle s’applique'))}</h4>${tb(same,4)}`:''),
        T('What the CPIC and DPWG guidelines say for each medicine, given your gene results.','Ce que disent les recommandations CPIC et DPWG pour chaque médicament, d’après vos gènes.'))}
    return h?medLine()+h:'';
  }

  function secMind(d){
    const list=arr(d.mind).filter(obj).filter(m=>!isSpec(m)),sc=list.filter(m=>num(m.percentile)),mk=list.filter(m=>!('percentile'in m)&&tested(m));let h='';
    if(sc.length)h+=grp(G('prs'),prsList(sc,24,'mind'),PRSNOTE());
    if(mk.length){const by=new Map();mk.forEach(t=>{const c=t.category||T('Single markers','Marqueurs isolés');if(!by.has(c))by.set(c,[]);by.get(c).push(t)});
      h+=[...by].map(([c,ts])=>grp(c,traitList(ts))).join('')}
    return h?medLine()+h:'';
  }

  /* everything marked speculative, wherever it came from, in one named place */
  function secSpec(d){
    const seen=new Set(),items=[];
    const add=x=>{if(!obj(x))return;const k=itemName(x)+'|'+(x.rsid||'');if(seen.has(k))return;seen.add(k);items.push(x)};
    arr(d.speculative).forEach(add);
    [d.traits,d.mind,(obj(d.health)||{}).risk,(obj(d.health)||{}).prs,d.blood,(obj(d.archaic)||{}).named_alleles,(obj(d.roots)||{}).selection].forEach(l=>arr(l).filter(isSpec).forEach(add));
    const ok=items.filter(x=>num(pctOf(x))||tested(x)),sc=ok.filter(x=>num(pctOf(x))),mk=ok.filter(x=>!num(pctOf(x)));let h='';
    const by=new Map();mk.forEach(t=>{const c=t.category||T('Single markers','Marqueurs isolés');if(!by.has(c))by.set(c,[]);by.get(c).push({...t,confidence:'speculative',name:itemName(t)||t.system})});
    h+=[...by].map(([c,ts])=>grp(c,traitList(ts))).join('');
    if(sc.length)h+=grp(G('prs'),prsList(sc.map(x=>({...x,percentile:pctOf(x),confidence:'speculative'}))));
    const gw=arr((obj((obj(d.annotation)||{}).gwas_catalog)||{}).top).filter(x=>x&&(x.trait||x.mapped_trait)&&isSpec(x));
    if(gw.length)h+=grp(G('gwas2'),table(GWHEAD(),gwasRows(gw),12));
    return h;
  }

  /* ---------- reconstructed ancestors (FamilyDNA/reconstruct, reconstructed.json) ---------- */
  /* reconstruction numbers count from the family root (David); re-count them from the person whose page this is */
  function ahnRel(n){if(!num(n))return n;const w=num(whoAhn)&&whoAhn>1?Math.floor(whoAhn).toString(2):'';if(!w)return n;const b=Math.floor(n).toString(2);return b.startsWith(w)?parseInt('1'+b.slice(w.length),2):0}
  function ahnLabel(n){
    n=ahnRel(n);if(!num(n)||n<2)return'';const bits=Math.floor(n).toString(2).slice(1).split('');
    if(T('en','fr')==='fr'){let s='votre '+(bits[0]==='0'?'père':'mère');for(let i=1;i<bits.length;i++)s=(bits[i]==='0'?'le père de ':'la mère de ')+s;return s}
    return(other?other+'’s ':'your ')+bits.map((b,i)=>(b==='0'?'father':'mother')+(i<bits.length-1?'’s':'')).join(' ')}
  function reconPaint(chs,sm){
    const marks=[],tot={};
    arr(chs).forEach(c=>{if(!c||c.chr==null)return;const k=chrKey(c.chr);arr(c.segments).forEach(s=>{if(!s||!num(s.start_bp)||!num(s.end_bp))return;const lb=s.ancestry||s.pop||s.from||'unassigned',un=/unassigned|unknown/i.test(lb);
      if(!un)tot[lb]=(tot[lb]||0)+(s.end_bp-s.start_bp);
      marks.push({chr:k,a:s.start_bp/1e6,b:s.end_bp/1e6,row:(num(c.copy)?c.copy:num(s.copy)?s.copy:1)-1,fill:un?'var(--ln2)':famVar(lb),
        t:tip(`<b>${un?'':sw(famVar(lb))}${esc(un?T('Not assigned','Non attribué'):lb)}</b><span>${esc(cap1(chrName(k)))}${num(c.copy)?esc(T(', copy ',', copie ')+c.copy):''}</span><span>${esc(mbText(s.start_bp/1e6,s.end_bp/1e6))}</span>`)})})});
    if(!marks.length)return'';
    const two=marks.some(m=>m.row>0),all=Object.values(tot).reduce((a,v)=>a+v,0)||1,parts=Object.entries(tot).map(([label,v])=>({label,v:v/all*100,hex:famHex(label)})).sort((a,b)=>b.v-a.v);
    return`<div class="dna-paint${sm?' sm':''}" role="group" aria-label="${esc(T('Chromosome painting: ','Peinture des chromosomes : ')+parts.map(p=>p.label+' '+pct(p.v)).join(', '))}">${mbRows(marks,'var(--mu)',two?2:1)}</div>${legend(parts)}`;
  }
  function cardBody(o){
    let h=`<h4>${esc(o.name)}</h4>${o.rel?`<p class="rel">${esc(cap1(o.rel))}</p>`:''}`;
    if(num(o.pct))h+=`<div class="dna-rec"><b>${esc(pct(o.pct))}</b><span>${esc(o.what)}</span></div><div class="dna-meter" aria-hidden="true"><i style="width:${Math.max(0,Math.min(100,o.pct)).toFixed(1)}%"></i></div>`;
    if(o.sub&&o.sub.length)h+=`<p class="sub">${esc(o.sub.join(', '))}</p>`;
    const an=obj(o.ancestry)||{},iv=obj(an.interval)||{},br=partsOf(an.broad,()=>'').filter(p=>p.v>=.05);
    if(br.length){const col=distinct(br.map(p=>p.label));br.forEach(p=>{p.hex=col[p.label];const ci=obj(iv[p.label])&&arr(iv[p.label].ci95_whole_person);if(ci&&ci.length===2&&num(ci[0])&&num(ci[1]))p.ci=ci});
      const fine=Object.entries(obj(an.fine)||obj(an.fine_top)||{}).map(([k,v])=>[k,obj(v)?v.pct:v]).filter(([k,v])=>num(v)&&v>=1).sort((a,b)=>b[1]-a[1]).slice(0,5);
      h+=`<h5>${esc(T('Ancestry','Ascendance'))}</h5>${segBar(br,{thin:1,name:T('Ancestry of ','Ascendance de ')+o.name})}${legend(br,1)}${fine.length?`<p class="sub">${esc(T('Closest groups: ','Groupes les plus proches : ')+fine.map(([k,v])=>k+' '+pct(v)).join(', '))}</p>`:''}`}
    if(o.lines&&o.lines.length)h+=`<h5>${esc(T('Lines','Lignées'))}</h5><dl class="dna-kv">${o.lines.map(l=>`<dt>${esc(l[0])}</dt><dd>${esc(l[1])}${l[2]?`<small>${esc(T('read from ','lu chez ')+l[2])}</small>`:''}</dd>`).join('')}</dl>`;
    const tr=arr(o.traits).filter(t=>obj(t)&&confKey(t.confidence)&&tested(t));
    if(tr.length)h+=`<h5>${esc(T('Traits','Caractères'))}</h5><ul class="dna-ct">${tr.map(t=>`<li${fa(t.confidence)}><span><small>${esc(str(t.name).replace(/\s*\(.*\)\s*$/,''))}</small>${esc(cap1(t.prediction||t.result||''))}</span>${dots(t.confidence)}</li>`).join('')}</ul>`;
    const pa=reconPaint((obj(o.painting)||{}).chromosomes,1);
    if(pa)h+=`<h5>${esc(T('Chromosomes recovered, by ancestry','Chromosomes retrouvés, par ascendance'))}</h5>${pa}`;
    else if(o.cols&&o.cols.length)h+=`<h5>${esc(T('Share recovered, chromosome by chromosome','Part retrouvée, chromosome par chromosome'))}</h5><div class="dna-cols" role="img" aria-label="${esc(o.cols.map(c=>c[0]+': '+pct(c[1])).join(', '))}">${o.cols.map(c=>`<i style="height:${Math.max(2,Math.min(100,c[1])).toFixed(0)}%" data-t="${tip(`<b>${esc(cap1(chrName(c[0])))}</b><span>${esc(pct(c[1]))}</span>`)}"></i>`).join('')}</div>`;
    return`<article class="dna-card"${fa()}>${h}</article>`;
  }
  /* ---------- from each parent: a child tested beside one parent (FamilyDNA/pipeline/duo.sh, duo.json) ---------- */
  function secDuo(du){
    const ck=obj(du.checks)||{},kin=obj(ck.kinship)||{},an=obj(du.ancestry)||{},m=obj(du.meta)||{};
    const half=(h,label)=>{const b=obj(h)||{},tot=Object.values(obj(b.broad)||{}).filter(num).reduce((x,y)=>x+y,0)||1;
      const br=partsOf(Object.fromEntries(Object.entries(obj(b.broad)||{}).map(([k,v])=>[k,num(v)?v/tot*100:0])),()=>'').filter(p=>p.v>=2);
      const col=distinct(br.map(p=>p.label));br.forEach(p=>p.hex=col[p.label]);
      const fine=Object.entries(obj(b.fine)||{}).filter(([k,v])=>num(v)&&v>=2).sort((a,c)=>c[1]-a[1]).slice(0,5);
      return`<div class="dna-card"><h4>${esc(label)}</h4>${br.length?segBar(br,{thin:1,name:label})+legend(br,1):''}${fine.length?`<p class="sub">${esc(T('Closest groups: ','Groupes les plus proches : ')+fine.map(([k,v])=>k.replace(/\s*\(.*\)/,'')+' '+pct(v)).join(', '))}</p>`:''}</div>`};
    let h='';
    if(num(kin.shared_ibd_pct))h+=`<p class="dna-lede">${esc(T(`The two files agree: you share ${fmt(kin.shared_ibd_pct,1)}% of your DNA with your mother, exactly what a son and mother share (kinship ${fmt(kin.king_robust_phi,3)}, against 0.25 expected). Everything below splits your DNA into the copy she gave you and the copy that came from your father.`,`Les deux fichiers concordent : vous partagez ${fmt(kin.shared_ibd_pct,1)} % de votre ADN avec votre mère, exactement ce qu’un fils et sa mère partagent (parenté ${fmt(kin.king_robust_phi,3)}, pour 0,25 attendu). Ci-dessous, votre ADN est séparé entre la copie qu’elle vous a donnée et celle venue de votre père.`))}</p>`;
    h+=`<div class="dna-cards">${half(an.maternal_half,T('From your mother','De votre mère'))}${half(an.paternal_half,T('From your father','De votre père'))}</div>`;
    h+=`<p class="dna-cap">${esc(T('Shares are of the DNA that could be assigned to a region; the rest is too close between neighbouring populations to call.','Les parts portent sur l’ADN attribuable à une région ; le reste est trop proche entre populations voisines pour être tranché.'))}</p>`;
    const pt=obj(an.painting)||{},chs=[];arr(pt.maternal_half).forEach(c=>c&&chs.push({chr:c.chr,copy:1,segments:arr(c.segments)}));arr(pt.paternal_half).forEach(c=>c&&chs.push({chr:c.chr,copy:2,segments:arr(c.segments)}));
    if(chs.length){const pp=reconPaint(chs);if(pp)h+=`<h3>${esc(T('Your chromosomes, one copy from each parent','Vos chromosomes, une copie de chaque parent'))}</h3><p class="dna-cap">${esc(T('Top row of each pair: the copy from your mother. Bottom row: the copy from your father. Grey is DNA too close between neighbouring populations to call.','Rangée du haut de chaque paire : la copie venue de votre mère. Rangée du bas : celle venue de votre père. Le gris est de l’ADN trop proche entre populations voisines pour être tranché.'))}</p>${pp}`}
    const xc=obj(ck.x_chromosome);if(xc&&num(xc.child_allele_in_mother)&&String((obj(m.child)||{}).sex||m.child_sex||'male').startsWith('m'))h+=`<h3>${esc(T('Your X chromosome','Votre chromosome X'))}</h3><p>${esc(T(`A son's X chromosome comes entirely from his mother; the father passes on his Y instead. ${fmt(xc.child_allele_in_mother*100,1)}% of your X readings match her file, as they should. Your X is a mix of the two X chromosomes she inherited, one from each of her parents.`,`Le chromosome X d’un fils vient entièrement de sa mère ; le père transmet son Y. ${fmt(xc.child_allele_in_mother*100,1)} % de vos lectures sur l’X concordent avec son fichier, comme il se doit. Votre X mêle les deux X qu’elle a hérités, un de chacun de ses parents.`))}</p>`;
    const pb=obj(du.prs_by_parent),sc=arr(pb&&pb.scores).filter(x=>x&&x.meaningful&&/^(health|traits?|body)$/i.test(String(x.group||''))&&num(x.maternal_z)&&num(x.paternal_z));
    if(sc.length){const side=x=>{const a=x.maternal_z,b=x.paternal_z,big=Math.abs(a)>Math.abs(b)?'m':'f',both=Math.sign(a)===Math.sign(b);
        const dir=v=>v>0?T('higher','plus haut'):T('lower','plus bas');
        return both?T(`Both sides push it ${dir(a+b)}, more from your ${big==='m'?'mother':'father'}`,`Les deux côtés le poussent ${dir(a+b)}, surtout votre ${big==='m'?'mère':'père'}`):T(`Your ${big==='m'?'mother':'father'}’s side pushes it ${dir(big==='m'?a:b)}, the other side the opposite way`,`Le côté de votre ${big==='m'?'mère':'père'} le pousse ${dir(big==='m'?a:b)}, l’autre côté en sens inverse`)};
      const rows=sc.sort((a,b)=>Math.abs(b.child_z)-Math.abs(a.child_z)).map(x=>({cells:[esc(x.trait),esc(fmt(x.maternal_z,2)),esc(fmt(x.paternal_z,2)),esc(side(x))]}));
      h+=`<h3>${esc(T('Health and trait scores, by parent','Scores de santé et de traits, par parent'))}</h3><p class="dna-cap">${esc(T('Each score split into the part on the copy from your mother and the part on the copy from your father, in steps of the European spread; the two parts add up to your own score.','Chaque score séparé entre la part portée par la copie de votre mère et celle de votre père, en écarts types européens ; les deux s’additionnent pour donner votre score.'))}</p>${table([T('Score','Score'),T('From your mother','De votre mère'),T('From your father','De votre père'),T('Where it comes from','D’où il vient')],rows,10)}`}
    const mc=arr(du.side_by_side);if(mc.length)h+=`<h3>${esc(T('You and your mother, side by side','Vous et votre mère, côte à côte'))}</h3>${table([T('','') ,T('You','Vous'),T('Your mother','Votre mère')],mc.map(r=>({cells:[esc(r[0]),esc(r[1]),esc(r[2])]})),30)}`;
    return h}
  function secRecon(rc){
    const anc=arr(rc.ancestors).filter(a=>obj(a)&&(a.id||a.name)),couples=arr(rc.couples).filter(obj),m=obj(rc.meta)||{};
    const names={};arr(m.inputs).forEach(i=>{if(obj(i)&&i.id)names[i.id]=i.name||i.id});
    const byId={};anc.forEach(a=>byId[a.id]=a);
    const named=a=>a&&num(a.recovered_pct)&&a.recovered_pct>=1,first=a=>str(a&&a.name).split(' ')[0]||(a&&a.id)||'';
    const hgOf=(a,k)=>{const x=obj((obj(a&&a.haplogroups)||{})[k]),r=x&&obj(x.result);return r&&r.haplogroup?[r.haplogroup,x.source?names[x.source]||x.source:'']:null};
    const lines=(a,who)=>{const o=[],y=hgOf(a,'y'),mt=hgOf(a,'mt'),p=who?who+', ':'';
      if(y)o.push([cap1(p+T('father’s line (Y)','lignée paternelle (Y)')),y[0],y[1]]);if(mt)o.push([cap1(p+T('mother’s line (mtDNA)','lignée maternelle (ADNmt)')),mt[0],mt[1]]);return o};
    const prec=a=>{const rd=obj(a.recovered_detail)||{},v=[a.precision_pct,a.precision,rd.precision_pct,rd.precision].find(num);return num(v)?(v<=1?v*100:v):null};
    const cards=[],pooled=[],used=new Set();
    couples.forEach(c=>{const f=byId[c.father],mo=byId[c.mother],pool=obj(c.pooled)||{};
      if(!(obj(c.pooled)||c.pooled===true||!(named(f)||named(mo))))return;
      const chs=arr(c.chromosomes).filter(x=>x&&num(x.inheritance_resolved_frac)),w=chs.reduce((a,x)=>a+(x.snps||1),0);
      const pp=[pool.recovered_pct,c.recovered_pct,pool.pair_pct,c.pair_pct,f&&(obj(f.recovered_detail)||{}).pair_level_pct_labels_ignored,mo&&(obj(mo.recovered_detail)||{}).pair_level_pct_labels_ignored,w?chs.reduce((a,x)=>a+x.inheritance_resolved_frac*(x.snps||1),0)/w*100:null].find(num);
      const ln=lines(f,first(f)).concat(lines(mo,first(mo)));
      [c.father,c.mother].forEach(i=>used.add(i));
      if(!(num(pp)&&pp>=.5)&&!ln.length)return;
      const par=ahnRel(f&&num(f.ahn)?Math.floor(f.ahn/2):mo&&num(mo.ahn)?Math.floor(mo.ahn/2):0),pl=par===1?(other?other:T('you','vous')):ahnLabel(par);
      pooled.push(cardBody({name:[f&&f.name||c.father,mo&&mo.name||c.mother].filter(Boolean).join(T(' and ',' et ')),rel:par?(par===1?(other?T(other+'’s parents','les parents de '+other):T('your parents','vos parents')):T(pl+'’s parents','les parents de '+pl))+T(', as a couple',', en couple'):'',
        pct:pp,what:T('of the couple’s DNA recovered, not yet told apart','de l’ADN du couple retrouvé, pas encore départagé'),ancestry:pool.ancestry||c.ancestry,traits:pool.traits||c.traits,painting:pool.painting||c.painting,lines:ln,
        cols:chs.map(x=>[chrKey(x.chr),x.inheritance_resolved_frac*100])}))});
    anc.forEach(a=>{if(used.has(a.id))return;const ln=lines(a);if(!named(a)&&!ln.length)return;
      const rd=obj(a.recovered_detail)||{},pr=prec(a),sub=[];
      if(num(pr))sub.push(T(`${pct(pr,1)} precision`,`précision ${pct(pr,1)}`));
      if(num(rd.at_least_one_copy_pct))sub.push(T(`one copy or more at ${pct(rd.at_least_one_copy_pct)} of places`,`au moins une copie sur ${pct(rd.at_least_one_copy_pct)} des positions`));
      if(num(rd.both_copies_pct))sub.push(T(`both copies at ${pct(rd.both_copies_pct)}`,`les deux copies sur ${pct(rd.both_copies_pct)}`));
      if(num(rd.x_pct))sub.push(T(`X chromosome ${pct(rd.x_pct)}`,`chromosome X ${pct(rd.x_pct)}`));
      cards.push(cardBody({name:a.name||a.id,rel:ahnLabel(a.ahn),pct:num(a.recovered_pct)?a.recovered_pct:null,what:T('of their genome recovered','de son génome retrouvé'),sub,ancestry:a.ancestry,traits:a.traits,painting:a.painting,lines:ln}))});
    let h=cards.length+pooled.length?`<div class="dna-grp" data-h=""><div class="dna-cards">${cards.concat(pooled).join('')}</div></div>`:'';
    /* the root's own chromosomes, grandparent by grandparent */
    const maps=obj(rc.maps)||{},mine=Object.values(maps).find(x=>obj(x)&&x.id===m.root)||null;
    if(mine){const who=[],marks=[],tot={};
      arr(mine.chromosomes).forEach(c=>{if(!c||c.chr==null)return;const k=chrKey(c.chr);arr(c.segments).forEach(s=>{if(!s||!num(s.start_bp)||!num(s.end_bp)||!s.from||/unknown/i.test(s.from))return;
        if(!who.includes(s.from))who.push(s.from);const fill=cv(KIN[who.indexOf(s.from)%KIN.length]);tot[s.from]=(tot[s.from]||0)+(s.end_bp-s.start_bp);
        marks.push({chr:k,a:s.start_bp/1e6,b:s.end_bp/1e6,row:/^m/i.test(s.hap||'')?1:0,fill,t:tip(`<b>${sw(fill)}${esc(s.from)}</b><span>${esc(cap1(chrName(k)))}, ${esc(/^m/i.test(s.hap||'')?T('copy from your mother','copie de votre mère'):T('copy from your father','copie de votre père'))}</span><span>${esc(mbText(s.start_bp/1e6,s.end_bp/1e6))}</span>`)})})});
      if(marks.length){const all=2*CHRS.slice(0,22).reduce((a,k)=>a+MB[k],0)*1e6,parts=who.map((n,i)=>({label:n,v:tot[n]/all*100,hex:KIN[i%KIN.length]}));
        h+=grp(G('gpar'),`<figure class="dna-fig"${fa()}><div class="dna-paint" role="group" aria-label="${esc(parts.map(p=>p.label+' '+pct(p.v)).join(', '))}">${mbRows(marks,'var(--mu)',2)}</div>${legend(parts,1)}
<figcaption class="dna-cap">${esc(T('The upper line of each pair is the copy from your father, the lower the copy from your mother.','La ligne du haut de chaque paire est la copie de votre père, celle du bas la copie de votre mère.'))}</figcaption></figure>`,
          T('Which grandparent each stretch of your DNA came from, where it could be told.','De quel grand-parent vient chaque portion de votre ADN, là où cela a pu être établi.'))}}
    /* great-grandparents, where part of one could be recovered */
    const by=arr(rc.beyond).filter(b=>obj(b)&&obj(b.inference)&&num(b.inference.recovered_pct_of_this_ancestor)&&b.inference.recovered_pct_of_this_ancestor>0);
    if(by.length)h+=grp(G('ggp'),`<dl class="dna-calc">${by.map(b=>{const inf=b.inference,ap=obj(inf.ancestry_of_recovered_part)||{},ps=partsOf(ap.broad,()=>'').filter(p=>p.v>=.05),col=distinct(ps.map(p=>p.label));ps.forEach(p=>p.hex=col[p.label]);
      const ft=Object.entries(obj(ap.fine_top)||{}).filter(([k,v])=>num(v)&&v>=1).slice(0,4);
      return`<div${fa()}><dt>${esc(b.name||b.id||'')}<small>${esc(cap1(ahnLabel(b.ahn))||(b.child?T('parent of ','parent de ')+b.child:''))}</small></dt><dd>${ps.length?segBar(ps,{thin:1,name:b.name||''}):''}<p><span>${esc(T(`${pct(inf.recovered_pct_of_this_ancestor)} of their genome recovered`,`${pct(inf.recovered_pct_of_this_ancestor)} de son génome retrouvé`))}</span>${ft.map(([k,v])=>`<span>${esc(k)} ${esc(pct(v))}</span>`).join('')}</p></dd></div>`}).join('')}</dl>`);
    if(!h)return'';
    const inp=arr(m.inputs).map(i=>obj(i)?i.name||i.id:i).filter(Boolean);
    return(inp.length?`<p class="dna-note" style="margin-top:14px">${esc(T('Rebuilt from the DNA of ','Reconstitué à partir de l’ADN de ')+inp.join(', ')+'.')}</p>`:'')+h;
  }

  /* ---------- keys this file does not know: nothing is dropped, it lands here ---------- */
  const KNOWN={'':['meta','highlights','duo','ancestry','lineages','structure','traits','health','mind','roots','speculative','blood','hla','archaic','annotation','pharmcat','imputation','methods','caveats','reconstructed','pigmentation','selection_overlay','ancient_ibd','variant_effects','prs_extended','comparisons'],
    meta:['file','sha256','chip','file_date','snps','call_rate','inferred_sex','generated','sources','pipeline','step_errors','runtime_seconds','name','rows','called','autosomal_called','autosomal_het','heterozygosity','x_het_rate','y_called'],
    ancestry:['calculators','admixture','painting','ancient','neanderthal_pct','neanderthal','pca','periods'],lineages:['y','mt','ancient_carriers'],structure:['roh','heterozygosity','rare_variants','chip','call_rate'],
    health:['pharmacogenomics','carrier','risk','prs'],roots:['ancient_matches','g25_style','haplogroup_ancient_carriers','admixture_dates','selection','y_story','mt_story','fine_scale_limits'],
    archaic:['named_alleles','segments_and_counts','f4_ratio','genes'],annotation:['gwas_catalog','clinvar','imputed_lookups'],hla:['calls','notable_alleles','coeliac_dq','model_snps','snps_supplied'],
    pharmcat:['calls','recommendations','cyp2d6_from_snvs','positions','called','from_chip','from_imputation','missing','allele_mismatch','outside_calls'],reconstructed:['meta','maps','ancestors','beyond','phasing','couples']};
  function secMore(d){
    let h='';
    Object.keys(d).forEach(k=>{if(KNOWN[''].includes(k)||SKIPK.test(k)||!has(d[k]))return;const b=generic(d[k]);if(b)h+=grp(lab(k),b)});
    Object.keys(KNOWN).filter(Boolean).forEach(sec=>{const o=obj(d[sec]);if(!o)return;
      Object.keys(o).forEach(k=>{if(KNOWN[sec].includes(k)||SKIPK.test(k)||!has(o[k]))return;const b=generic(isScal(o[k])?{[k]:o[k]}:o[k]);if(b)h+=grp(lab(sec)+', '+lab(k).toLowerCase(),b)})});
    return h;
  }

  /* a small footnote on what the testing chip could and could not see; one entry per 23andMe chip generation */
  const CHIPS=[
    [/v5/i,['23andMe v5 chip (Illumina Global Screening Array, from 2017), about 640,000 places read. Built for health and ancestry; it reads fewer places than older chips, so more of the genome here is filled in by imputation.',
            'Puce 23andMe v5 (Illumina Global Screening Array, depuis 2017), environ 640 000 positions lues. Conçue pour la santé et les origines ; elle lit moins de positions que les anciennes puces, donc une plus grande part du génome est complétée par imputation.']],
    [/v4/i,['23andMe v4 chip (Illumina OmniExpress, 2013 to 2017), about 570,000 places read; a smaller set than v3, filled in here by imputation.',
            'Puce 23andMe v4 (Illumina OmniExpress, 2013 à 2017), environ 570 000 positions lues ; moins que la v3, complétées ici par imputation.']],
    [/v3/i,['23andMe v3 chip (Illumina OmniExpress plus custom markers, about 2010 to 2013), about 960,000 places read: more than today\'s chip, which helps ancestry, imputation and comparing relatives. It predates some of the health and medicine markers added in 2017, so a few of those results here come from imputation rather than a direct reading.',
            'Puce 23andMe v3 (Illumina OmniExpress plus des marqueurs propres, vers 2010 à 2013), environ 960 000 positions lues : plus que la puce actuelle, ce qui aide les origines, l’imputation et la comparaison entre parents. Elle précède certains marqueurs de santé et de médicaments ajoutés en 2017 : quelques résultats viennent donc de l’imputation plutôt que d’une lecture directe.']],
    [/v2/i,['23andMe v2 chip (Illumina HumanHap550, 2008 to 2010), about 580,000 places read.','Puce 23andMe v2 (Illumina HumanHap550, 2008 à 2010), environ 580 000 positions lues.']]];
  const CHIPALL=['Any genotyping chip reads chosen places, not the whole genome: it cannot see copy number changes (such as extra copies of the CYP2D6 medicine gene or the RhD deletion), larger structural changes, or most rare variants, and rare health variants read from a chip need a clinical test to confirm.',
                 'Une puce de génotypage lit des positions choisies, pas tout le génome : elle ne voit ni les variations du nombre de copies (copies en plus du gène CYP2D6, délétion RhD), ni les grands remaniements, ni la plupart des variants rares, et un variant de santé rare lu sur une puce doit être confirmé par un test clinique.'];
  function chipNote(m){const c=CHIPS.find(x=>x[0].test(String(m.chip||'')));return(c?T(c[1][0],c[1][1])+' ':'')+T(CHIPALL[0],CHIPALL[1])}
  function secMethods(d){
    let h='';const ms=arr(d.methods).filter(Boolean),m=obj(d.meta)||{},src=arr(m.sources).filter(Boolean).concat(arr((obj((obj(d.reconstructed)||{}).meta)||{}).sources).filter(Boolean));
    if(ms.length)h+=grp(T('Step by step','Étape par étape'),`<ol class="dna-list">${ms.map(x=>`<li>${esc(String(x))}</li>`).join('')}</ol>`);
    if(src.length)h+=grp(G('src'),capped('<ul class="dna-list"','</ul>',src.map(x=>`<li>${esc(String(x))}</li>`),12));
    const rows=[[T('File','Fichier'),m.file],[T('Chip','Puce'),m.chip],[T('File dated','Fichier daté du'),m.file_date],[T('Markers','Marqueurs'),num(m.snps)?fmt(m.snps):null],[T('Call rate','Taux de lecture'),num(m.call_rate)?rate(m.call_rate):null],[T('Sex read from the file','Sexe lu dans le fichier'),m.inferred_sex],[T('Prepared','Préparé le'),m.generated?dateText(m.generated):null],
      [T('Markers used to fill in the rest','Marqueurs utilisés pour compléter le reste'),(()=>{const im=Object.values(obj(d.imputation)||{}).filter(x=>obj(x)&&num(x.typed_used));return im.length?T(`${fmt(im.reduce((a,x)=>a+x.typed_used,0))} on ${im.length} chromosomes`,`${fmt(im.reduce((a,x)=>a+x.typed_used,0))} sur ${im.length} chromosomes`):null})()]].filter(r=>r[1]);
    const se=Object.entries(obj(m.step_errors)||{}).filter(([k,v])=>v);
    if(se.length)h+=grp(T('Steps that did not finish','Étapes non terminées'),`<ul class="dna-list">${se.map(([k,v])=>`<li><b>${esc(k)}</b>: ${esc(String(obj(v)?v.error||JSON.stringify(v):v).slice(0,240))}</li>`).join('')}</ul>`,T('These parts of the analysis failed, so their results are missing from this page.','Ces parties de l’analyse ont échoué : leurs résultats manquent sur cette page.'));
    if(rows.length)h+=grp(T('The file','Le fichier'),`<dl class="dna-dl">${rows.map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(String(r[1]))}</dd>`).join('')}</dl>`);
    return h;
  }

  /* ---------- as reported by 23andMe: the company's own figures, where the archive holds them ---------- */
  function ahnOf(name){try{if(name&&typeof P!=='undefined')for(const[a,p]of P)if(p&&!p.ph&&p.name===name)return a}catch(e){}return 0}
  const ownerName=()=>{try{return(P.get(1)||{}).name||''}catch(e){return''}};
  function secReported(a){
    if(!a)return'';let h='';
    let og=null;try{og=typeof ORIGF!=='undefined'?ORIGF.get(a):null}catch(e){}
    const ms=og&&og.dna&&obj(og.dna.measured),pr=typeof ORIG!=='undefined'&&obj(ORIG.people)&&obj(ORIG.people[a])?obj(ORIG.people[a].dna)||{}:{};
    if(ms){const ps=partsOf(ms,()=>''),col=distinct(ps.map(p=>p.label));ps.forEach(p=>p.hex=col[p.label]);
      if(ps.length)h+=grp(G('comp'),`<div class="dna-fig"${fa()}>${segBar(ps,{name:T('Ancestry composition','Composition des origines'),minLabel:9})}${legend(ps,1)}</div>${str(pr.version)?`<p class="dna-rep-v">${esc(T('From the report: ','D’après le rapport : ')+pr.version)}</p>`:''}`)}
    /* the two lines 23andMe named for the owner pass unchanged down the direct father-to-son and mother-to-daughter lines */
    const R=typeof DNAREP!=='undefined'&&obj(DNAREP)?DNAREP:{},own=a===1&&!other,who=first(ownerName())||'David';
    const chain=step=>{const out=[];try{for(let x=a;P.has(x)&&out.length<40;x=step(x)){const p=P.get(x);if(!p.ph)out.push(p)}}catch(e){}return out.reverse()};
    const line=(on,hg,title,step,story,tech)=>{if(!on||!hg)return'';const ps=chain(step);
      const yrs=p=>p.b||p.d?[p.b||'?',p.d||''].join(p.d?'–':''):'';
      return`<div${fa()}><h3>${esc(title)}</h3>${techLine(tech,'haplo')}<p class="dna-hg">${esc(hg)}</p><p class="dna-hgl">${esc(own?T('As 23andMe reported it for you.','Tel que 23andMe l’a donné pour vous.'):T(`As 23andMe reported it for ${who}. It passes down this line unchanged.`,`Tel que 23andMe l’a donné pour ${who}. Il se transmet inchangé le long de cette lignée.`))}</p>
${ps.length>1?`<ol class="dna-tl" aria-label="${esc(title)}">${ps.map((p,i)=>`<li${i===ps.length-1?' class="me"':''}><span class="nm">${esc(p.name)}</span><span class="age">${esc(yrs(p))}</span></li>`).join('')}</ol>`:''}
${own&&str(story)?`<ul class="dna-story"><li>${esc(story)}</li></ul>`:''}</div>`};
    const yl=line(R.y&&a>0&&(a&(a-1))===0,R.y,T('Your father’s line','La lignée de votre père'),x=>x*2,(typeof D!=='undefined'&&D.yline)||'',T('Y-DNA haplogroup','Haplogroupe ADN-Y')),
      ml=line(R.mt&&((a+1)&a)===0,R.mt,T('Your mother’s line','La lignée de votre mère'),x=>x*2+1,(typeof D!=='undefined'&&D.mline)||'',T('mtDNA haplogroup','Haplogroupe ADNmt'));
    if(yl||ml)h+=`<div class="dna-grp" data-h="${esc(T('lineages','lignées'))}"><div class="dna-lin">${yl}${ml}</div></div>`;
    return h;
  }

  /* ---------- the layer ---------- */
  /* every section: a plain name first, then the technical one, quieter, with its glossary entry */
  const NAMES={op:['Overview','Vue d’ensemble'],
    anc:['Where your DNA comes from','D’où vient votre ADN','Ancestry and admixture','Origines et métissage','admix'],
    ro:['Your ancient ancestors','Vos ancêtres lointains','Ancient DNA comparisons','Comparaisons avec l’ADN ancien','ancient'],
    lin:['Your father’s and mother’s lines','Les lignées de votre père et de votre mère','Y-DNA and mtDNA haplogroups','Haplogroupes ADN-Y et ADNmt','haplo'],
    str:['Your two copies of DNA','Vos deux copies d’ADN','Genome structure','Structure du génome','roh'],
    pa:['From each parent','De chaque parent','Your two halves','Vos deux moitiés','duo'],
    rc:['Grandparents rebuilt from DNA','Des grands-parents reconstitués par l’ADN','Reconstructed ancestors','Ancêtres reconstitués','recon'],
    tm:['What 23andMe reported','Ce que 23andMe a donné','23andMe report','Rapport 23andMe',''],
    tr:['Looks, taste and habits','Apparence, goûts et habitudes','Traits','Caractères','marker'],
    bl:['Blood type and immunity','Groupe sanguin et immunité','Blood groups and HLA types','Groupes sanguins et types HLA','hla'],
    he:['Health markers','Marqueurs de santé','Disease-linked variants and risk scores','Variants liés à des maladies et scores de risque','prs'],
    rx:['How your body handles medicines','Comment votre corps traite les médicaments','Pharmacogenomics','Pharmacogénomique','pgx'],
    mi:['Mind and behaviour','Esprit et comportement','Behavioural genetics','Génétique du comportement','prs'],
    sp:['Results on thin evidence','Résultats aux preuves minces','Speculative findings','Résultats spéculatifs','spec'],
    xx:['Other results','Autres résultats','More results','Résultats supplémentaires',''],
    me:['How this was made','Comment cela a été fait','Methods and sources','Méthodes et sources','']};
  /* the few top-level parts the sections sit under */
  const PARTS=[['from',['Where you come from','D’où vous venez'],['anc','pa','ro','lin','str','rc','tm']],
    ['body',['Your body and health','Votre corps et votre santé'],['tr','bl','he','rx','mi']],
    ['about',['Behind the results','Derrière les résultats'],['sp','xx','me']]];
  const partOf=k=>(PARTS.find(p=>p[2].includes(k))||[''])[0];
  const SHORT={op:['Overview','Aperçu'],from:['Origins','Origines'],body:['Body & health','Corps et santé'],about:['About','Coulisses']};
  const partShort=pk=>SHORT[pk]?T(SHORT[pk][0],SHORT[pk][1]):partName(pk);
  const partName=pk=>{const p=PARTS.find(x=>x[0]===pk);return p?T(p[1][0],p[1][1]):''};
  const secName=k=>k==='op'&&!inline?title():T(NAMES[k][0],NAMES[k][1]);
  const secTech=k=>NAMES[k]&&NAMES[k][2]?techLine(T(NAMES[k][2],NAMES[k][3]),NAMES[k][4]):'';
  const title=()=>other?PT(`${other}’s genome`,`Le génome ${de(other)}`):PT('Your genome','Votre génome');
  const tmLede=()=>T('The figures from the 23andMe report, kept as they were given.','Les chiffres du rapport 23andMe, tels qu’ils ont été donnés.');
  let present={};
  let marked='',root=null,opener=null,prevOverflow='',io=null,ro=null,tipEl=null,tipFrom=null,data=null,query='',off=new Set();
  let inline=false,host=null,people=[],cur=0,whose='',whoAhn=0,seq=0;
  const cache={};
  const $=s=>root.querySelector(s);

  function render(d){
    tips=[];pal=[];uid=0;present={};lazy={};pcas=[];zreg=[];pxIndex(d);cmpIndex(d);
    const a=obj(d.ancestry)||{},chroms=chromList(a.painting);
    const parts={
      anc:()=>secAncestry(d,a,chroms),ro:()=>secRoots(d),lin:()=>secLineages(d),str:()=>secStructure(d),tr:()=>secTraits(d),
      bl:()=>{const h=secBlood(d);return h?medLine()+h:''},he:()=>secHealth(d),rx:()=>secMeds(d),mi:()=>secMind(d),
      pa:()=>obj(d.duo)?secDuo(d.duo):'',      rc:()=>obj(d.reconstructed)?secRecon(d.reconstructed):'',sp:()=>{const h=secSpec(d);return h?medLine()+h:''},tm:()=>secReported(whoAhn),xx:()=>secMore(d),me:()=>secMethods(d)};
    const LEDE={anc:T('Where your ancestors came from: by region, by calculator, chromosome by chromosome, on the map of peoples, and back to the first farmers.','D’où viennent vos ancêtres : par région, par calculateur, chromosome par chromosome, sur la carte des peuples, et jusqu’aux premiers agriculteurs.'),
      ro:T('The ancient people your DNA sits closest to, era by era, and what your ancestors lived through.','Les peuples anciens dont votre ADN est le plus proche, époque par époque, et ce que vos ancêtres ont traversé.'),
      lin:T('Two lines passed down almost unchanged: the Y chromosome from father to son, and mitochondrial DNA from mother to child.','Deux lignées transmises presque intactes : le chromosome Y de père en fils, et l’ADN mitochondrial de mère en enfant.'),
      str:T('How your two copies of the genome compare with each other, and what is rare in them.','Comment vos deux copies du génome se comparent, et ce qu’elles ont de rare.'),
      tr:T('What your markers say about how you look, taste, sleep and move.','Ce que vos marqueurs disent de votre apparence, de vos goûts, de votre sommeil et de vos mouvements.'),
      bl:T('Your blood groups and the HLA types your immune system runs on.','Vos groupes sanguins et les types HLA sur lesquels repose votre système immunitaire.'),
      he:T('Known markers, ClinVar findings, polygenic scores and every published association you carry.','Marqueurs connus, résultats ClinVar, scores polygéniques et toutes les associations publiées que vous portez.'),
      rx:T('How your genes handle medicines, and what the prescribing guidelines say about it.','Comment vos gènes traitent les médicaments, et ce qu’en disent les recommandations de prescription.'),
      mi:T('Scores and markers that studies have tied to temperament, attention, mood and learning.','Les scores et marqueurs que des études ont reliés au tempérament, à l’attention, à l’humeur et à l’apprentissage.'),
      pa:T('Which half of your DNA came from your mother and which from your father.','Quelle moitié de votre ADN vient de votre mère, et laquelle de votre père.'),
      rc:T('Grandparents who never took a test, rebuilt in part from the DNA their descendants carry.','Des grands-parents jamais testés, reconstitués en partie à partir de l’ADN que portent leurs descendants.'),
      sp:T('Results that rest on thin evidence, kept apart from everything else.','Des résultats qui reposent sur des preuves minces, tenus à l’écart de tout le reste.'),
      tm:tmLede(),
      xx:T('Other results in your file.','Les autres résultats de votre fichier.'),
      me:T('How these results were produced, and from what.','Comment ces résultats ont été produits, et à partir de quoi.')};
    const body={};Object.keys(parts).forEach(k=>{let h='';try{h=parts[k]()}catch(e){if(typeof console!=='undefined')console.warn('FPDNA: section '+k+' skipped',e)}if(h){body[k]=h;present[k]=1}});
    const open=secOpening(d,chroms);
    const sec=k=>`<section class="dna-sec" id="dna-${k}" data-part="${partOf(k)}" aria-labelledby="dna-${k}-h"><h2 id="dna-${k}-h" tabindex="-1">${esc(secName(k))}</h2>${secTech(k)}<p class="dna-lede">${esc(LEDE[k])}</p>${body[k]}</section>`;
    const html=open+PARTS.map(([pk,,ks])=>{const in_=ks.filter(k=>body[k]);return in_.length?`<div class="dna-part" id="dna-p-${pk}" data-part="${pk}"><p>${esc(partName(pk))}</p></div>`+in_.map(sec).join(''):''}).join('')+Object.keys(body).filter(k=>!partOf(k)).map(sec).join('');
    const idx=['op'].concat(Object.keys(body));
    return{html,idx};
  }

  /* whose page: the viewer's own first, then the others by name */
  function picker(){
    const label=w=>w.own?PT('You','Vous'):people.filter(x=>first(x.person)===first(w.person)).length>1?w.person:first(w.person);
    return`<nav class="dna-pick" aria-label="${esc(PT('Whose DNA','L’ADN de qui'))}">${people.map((w,i)=>`<button type="button" data-who="${i}" aria-current="${i===cur}">${esc(label(w))}</button>`).join('')}</nav>`}
  const css=()=>{if(!document.getElementById('fp-dna-css')){const st=el('style',{id:'fp-dna-css'});st.textContent=CSS;document.head.appendChild(st)}};
  /* the frame every page shares: top bar, index, page; solo pages (no results yet) have no index or search */
  function shell(html,idx,solo){
    css();
    let ps=document.getElementById('fp-dna-pal');if(!ps){ps=el('style',{id:'fp-dna-pal'});document.head.appendChild(ps)}ps.textContent=palCSS();
    root=el('div',{id:'fp-dna'});
    if(inline)root.classList.add('dna-in');else{root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label',T('Your genome, private to you','Votre génome, réservé à vous'))}
    if(solo)root.classList.add('dna-solo');
    const lv={high:T('High','Élevée'),medium:T('Medium','Moyenne'),low:T('Low','Faible'),speculative:T('Speculative','Spéculative')};
    const priv=other?PT(`Private to ${other}`,`Réservé à ${other}`):PT('Private to you','Réservé à vous');
    const brand=inline&&people.length>1?picker():`<p class="dna-brand">${esc(inline?PT('DNA','ADN'):'Family: Explained')}<small>${esc(priv)}</small></p>`;
    const tools=solo?'<div class="dna-tools"></div>':`<div class="dna-tools"><label class="dna-q"><span class="dna-sr">${esc(T('Search your findings','Chercher dans vos résultats'))}</span><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.6"/><path d="M10.6 10.6 14 14" stroke-linecap="round"/></svg><input type="search" placeholder="${esc(T('Search findings','Chercher un résultat'))}" autocomplete="off" spellcheck="false"></label>
<div class="dna-cf" role="group" aria-label="${esc(T('Confidence levels shown','Niveaux de confiance affichés'))}">${CONF.slice().reverse().map(k=>`<button type="button" aria-pressed="true" data-cf="${k}" title="${esc(T('Confidence: ','Confiance : ')+confWord(k))}">${dots(k,1)}<span>${esc(lv[k])}</span></button>`).join('')}</div></div>`;
    const end=other?PT(`Only ${other} and the people ${other} allows can open this page.`,`Seuls ${other} et les personnes autorisées peuvent ouvrir cette page.`):PT('Only you can open this page. Nothing on it is shared with the rest of the family.','Vous seul pouvez ouvrir cette page. Rien n’y est partagé avec le reste de la famille.');
    root.innerHTML=`<header class="dna-top">${brand}${tools}
${solo?'':`<button type="button" class="dna-btn dna-print">${esc(T('Save as PDF','Enregistrer en PDF'))}</button>`}${inline?'':`<button type="button" class="dna-btn dna-close">${esc(T('Close','Fermer'))}</button>`}</header>
<div class="dna-wrap">${idx.length?`<nav class="dna-idx" aria-label="${esc(T('Sections','Sections'))}"><ol class="dna-parts"><li><button type="button" class="pt" data-go="dna-op" data-pt="op" aria-label="${esc(secName('op'))}"><span class="lg">${esc(secName('op'))}</span><span class="sh">${esc(partShort('op'))}</span></button></li>${PARTS.map(([pk,,ks])=>{const in_=ks.filter(k=>idx.includes(k));return in_.length?`<li data-pt="${pk}"><span class="ptl">${esc(partName(pk))}</span><button type="button" class="pt" data-go="dna-p-${pk}" data-pt="${pk}" aria-label="${esc(partName(pk))}">${esc(partShort(pk))}</button><ol>${in_.map(k=>`<li><button type="button" data-go="dna-${k}">${esc(secName(k))}</button></li>`).join('')}</ol></li>`:''}).join('')}${idx.filter(k=>k!=='op'&&!partOf(k)).map(k=>`<li><button type="button" class="pt" data-go="dna-${k}">${esc(secName(k))}</button></li>`).join('')}</ol><div class="dna-sub" hidden></div></nav>`:''}
<main class="dna-main"><p class="dna-count" role="status" hidden></p>${html}<p class="dna-none" hidden>${esc(T('Nothing matches.','Rien ne correspond.'))}</p><p class="dna-end">${esc(end)}</p></main></div>
<div class="dna-tip" role="tooltip" hidden></div>`;
    if(!calm())root.classList.add('dna-anim');
    (inline&&host?host:document.body).appendChild(root);tipEl=$('.dna-tip');
    if($('.dna-cf')&&!root.querySelector('[data-c]'))$('.dna-cf').hidden=true;
    /* charts at their real width; the bar's height sets where the index sticks */
    const draw=()=>{if(!root)return;root.style.setProperty('--top',$('.dna-top').offsetHeight+'px');const ix=$('.dna-idx');root.style.setProperty('--idxh',(ix&&matchMedia('(max-width:860px)').matches?ix.offsetHeight:0)+'px');fitLabels();
      const q=$('.dna-q input');if(q)q.placeholder=root.clientWidth<560?T('Search','Chercher'):T('Search findings','Chercher un résultat');
      root.querySelectorAll('[data-pca]').forEach(box=>{const nw=Math.round(box.clientWidth);if(nw&&nw!==box._w){box._w=nw;drawPCA(box,pcas[+box.dataset.pca])}})};
    redraw=draw;draw();
    if('ResizeObserver'in window){ro=new ResizeObserver(draw);ro.observe($('.dna-main'));ro.observe($('.dna-top'))}
    /* the one reveal, and the index following the reader */
    const secs=[...root.querySelectorAll('.dna-sec')];
    if('IntersectionObserver'in window){
      io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{root,threshold:.02});
      secs.forEach((s,i)=>i?io.observe(s):s.classList.add('in'));
    }else secs.forEach(s=>s.classList.add('in'));
    markedPart='';mark('dna-op');
    root.addEventListener('click',onClick);
    const qi=$('.dna-q input');let wait=0;if(qi)qi.addEventListener('input',e=>{query=e.target.value;clearTimeout(wait);wait=setTimeout(applyFilter,120)});
    root.addEventListener('pointerover',onOver);root.addEventListener('pointermove',onMove);root.addEventListener('pointerout',onOut);
    let tick=0;root.addEventListener('scroll',()=>{if(pinned&&tipFrom){const q=tipFrom.getBoundingClientRect();place(q.left+q.width/2,q.bottom)}else hideTip();if(tick)return;tick=requestAnimationFrame(()=>{tick=0;if(!root)return;
      const live=secs.filter(s=>!s.hidden);if(!live.length)return;
      const ix=$('.dna-idx'),line=Math.max($('.dna-top').getBoundingClientRect().bottom,ix&&matchMedia('(max-width:860px)').matches?ix.getBoundingClientRect().bottom:0)+root.clientHeight*.2;let cur=live[0];live.forEach(s=>{if(s.getBoundingClientRect().top<=line)cur=s});
      if(root.scrollTop+root.clientHeight>=root.scrollHeight-4)cur=live[live.length-1];if(cur&&cur.id!==marked)mark(cur.id)})},{passive:true});
    document.addEventListener('keydown',onKey,true);
    if(!inline){prevOverflow=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden'}
  }
  function build(d){const{html,idx}=render(d);shell(html,idx,false)}

  /* ---------- no results yet: the chromosomes drawn unread, and a way to send the raw file ---------- */
  function karyoBlank(){const max=CM[1],W=10,G=7,H=100;
    return`<svg class="dna-karyo blank" viewBox="-1 -2 ${CHRS.length*(W+G)-G+2} ${H+3}" preserveAspectRatio="xMinYMax meet" aria-hidden="true" focusable="false">${CHRS.map((k,i)=>{const h=CM[k]/max*H;return`<rect x="${i*(W+G)}" y="${(H-h).toFixed(2)}" width="${W}" height="${h.toFixed(2)}" rx="5"/>`}).join('')}</svg>`}
  const MAXMB=50,MIB=1048576,okFile=f=>/\.(txt|csv|zip|gz)$/i.test(f.name||'');
  const size=n=>n<MIB?Math.max(1,Math.round(n/1024))+' KB':(n/MIB).toFixed(1)+' MB';
  function invite(w,failed){
    tips=[];pal=[];uid=0;present={};lazy={};pcas=[];zreg=[];
    const own=w.own,me=first(ownerName()),isOwner=ownerName()&&ownerName()===viewer();
    /* the invitation sits beside the hero (above the unread chromosomes on a phone), so it is seen first */
    const up=own&&!failed;
    let h=`<section class="dna-sec dna-hero${up?' dna-hup':''}" id="dna-op" aria-labelledby="dna-op-h"><div class="dna-ha"><p class="dna-who">${esc(whose)}</p><h1 id="dna-op-h" tabindex="-1">${esc(title())}</h1></div><div class="dna-hc">${karyoBlank()}</div>`;
    if(own&&failed)h+=`<p class="dna-say">${esc(PT('Your results could not be opened just now.','Vos résultats n’ont pas pu être ouverts pour le moment.'))}</p><button type="button" class="dna-btn" data-who="${cur}">${esc(PT('Try again','Réessayer'))}</button>`;
    else if(!own)h+=`<p class="dna-say">${esc(PT(`${other}’s results are not ready yet.`,`Les résultats ${de(other)} ne sont pas encore prêts.`))}</p>`;
    if(up)h+=`<div class="dna-up" id="dna-up" role="region" aria-labelledby="dna-up-h"><h2 id="dna-up-h" tabindex="-1">${esc(PT('Send your raw DNA file','Envoyez votre fichier ADN brut'))}</h2>
<p class="dna-lede">${esc(PT('If you have tested with 23andMe, AncestryDNA, MyHeritage, FamilyTreeDNA or LivingDNA, download your raw data file from their site and send it here. Your results will appear on this page.','Si vous avez fait un test chez 23andMe, AncestryDNA, MyHeritage, FamilyTreeDNA ou LivingDNA, téléchargez votre fichier de données brutes sur leur site et envoyez-le ici. Vos résultats apparaîtront sur cette page.'))}</p>
<p class="dna-note" style="margin-top:12px">${esc(isOwner?PT('The file stays private to the family archive.','Le fichier reste privé, dans les archives de la famille.'):PT(`The file stays private to the family archive and is analysed only with ${me}’s go-ahead.`,`Le fichier reste privé, dans les archives de la famille, et n’est analysé qu’avec l’accord de ${me}.`))}</p>
<div class="dna-state"></div>
<form class="dna-form" novalidate><div class="dna-drop"><input type="file" id="dna-file" accept=".txt,.csv,.zip,.gz,text/plain,text/csv,application/zip"><label for="dna-file">${esc(PT('Choose the file','Choisir le fichier'))}</label><span>${esc(PT('or drop it here. A .txt, .csv or .zip file of up to 50 MB; on their site, look for “Download raw data”.','ou déposez-le ici. Un fichier .txt, .csv ou .zip de 50 Mo au plus ; sur leur site, cherchez « Télécharger les données brutes ».'))}</span></div>
<p class="dna-chosen" hidden></p><button type="submit" class="dna-btn dna-send" disabled>${esc(PT('Send privately','Envoyer en privé'))}</button>
<div class="dna-bar" hidden><i></i></div><p class="dna-st" role="status" aria-live="polite"></p></form></div>`;
    h+='</section>';
    const rep=secReported(whoAhn);
    if(rep){present.tm=1;h+=`<section class="dna-sec" id="dna-tm" aria-labelledby="dna-tm-h"><h2 id="dna-tm-h" tabindex="-1">${esc(secName('tm'))}</h2>${secTech('tm')}<p class="dna-lede">${esc(tmLede())}</p>${rep}</section>`}
    shell(h,[],true);
    if(own&&!failed)wireUpload();
  }
  function wireUpload(){
    const form=$('.dna-form'),inp=$('#dna-file'),drop=$('.dna-drop'),chosen=$('.dna-chosen'),send=$('.dna-send'),bar=$('.dna-bar'),st=$('.dna-st'),state=$('.dna-state');
    let file=null,busy=false;
    const say=(t,bad)=>{st.textContent=t||'';st.classList.toggle('bad',!!bad)};
    function pick(f){if(busy)return;say('');
      if(!f)return;
      if(!okFile(f))return say(PT(`${f.name} is not a raw DNA file. It should end in .txt, .csv or .zip.`,`${f.name} n’est pas un fichier ADN brut. Il doit se terminer par .txt, .csv ou .zip.`),1);
      if(!f.size)return say(PT(`${f.name} is empty.`,`${f.name} est vide.`),1);
      if(f.size>MAXMB*MIB)return say(PT(`${f.name} is over 50 MB. If it came as a .txt, send the .zip instead.`,`${f.name} dépasse 50 Mo. S’il s’agit d’un .txt, envoyez plutôt le .zip.`),1);
      file=f;chosen.hidden=false;chosen.innerHTML=`<span>${esc(f.name)}</span><small>${esc(size(f.size))}</small><button type="button" class="dna-link dna-rm">${esc(PT('Remove','Retirer'))}</button>`;send.disabled=false}
    inp.addEventListener('change',()=>{pick(inp.files[0]);inp.value=''});
    chosen.addEventListener('click',e=>{if(e.target.closest('.dna-rm')&&!busy){file=null;chosen.hidden=true;send.disabled=true;inp.focus()}});
    drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('on')});
    drop.addEventListener('dragleave',e=>{if(!drop.contains(e.relatedTarget))drop.classList.remove('on')});
    drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('on');if(e.dataTransfer&&e.dataTransfer.files.length)pick(e.dataTransfer.files[0])});
    const when=s=>{try{return dateText(s)}catch(e){return''}};
    function received(item,name){
      const s=item&&item.status;
      state.innerHTML=s==='added'?`<p class="dna-got">${esc(PT('Analysed','Analysé'))}</p><p>${esc(PT('Sign out and sign in again to open your results.','Déconnectez-vous puis reconnectez-vous pour ouvrir vos résultats.'))}</p>`
        :`<p class="dna-got">${esc(s==='set aside'?PT('Received, set aside for now','Reçu, mis de côté pour le moment'):PT('Received, waiting to be analysed','Reçu, en attente d’analyse'))}</p><p>${esc([name,item&&item.created?PT('sent ','envoyé le ')+when(item.created):''].filter(Boolean).join(', '))}</p><button type="button" class="dna-link dna-again">${esc(PT('Send a different file','Envoyer un autre fichier'))}</button>`;
      form.hidden=true;
      const ag=state.querySelector('.dna-again');if(ag)ag.onclick=()=>{form.hidden=false;state.innerHTML='';inp.focus()}}
    if(typeof FPShare!=='undefined'&&FPShare.dnaSent)FPShare.dnaSent().then(items=>{if(root&&state.isConnected&&items&&items.length&&!busy)received(items[0],items[0].about||'')}).catch(()=>{});
    form.addEventListener('submit',async e=>{e.preventDefault();if(busy||!file)return;
      if(typeof FPShare==='undefined'||!FPShare.dna)return say(PT('Sending is not available on this page.','L’envoi n’est pas possible sur cette page.'),1);
      busy=true;send.disabled=true;bar.hidden=false;bar.firstChild.style.width='0';say(PT('Sending…','Envoi en cours…'));
      try{await FPShare.dna(file,f=>{bar.firstChild.style.width=(f*100).toFixed(1)+'%'});
        bar.firstChild.style.width='100%';received({status:'new',created:new Date().toISOString()},file.name);say('');file=null;chosen.hidden=true}
      catch(err){const w=err&&err.message;
        say(w==='unknown action'?PT('The archive cannot take DNA files yet. Please try again later.','Les archives ne peuvent pas encore recevoir de fichiers ADN. Veuillez réessayer plus tard.')
          :FPShare.say?FPShare.say(err):PT('That did not work. Check your connection and try again.','Cela n’a pas fonctionné. Vérifiez votre connexion et réessayez.'),1);
        send.disabled=false}
      finally{busy=false;bar.hidden=true}});
  }
  let redraw=()=>{};
  let markedPart='';
  function mark(id){marked=id;if(!root)return;
    if(/^dna-p-/.test(id)){const f=root.querySelector(`.dna-sec[data-part="${id.slice(6)}"]`);if(f)id=f.id}
    const sec=root.querySelector('#'+id),pk=id==='dna-op'?'op':sec&&sec.dataset.part||'',phone=matchMedia('(max-width:860px)').matches;
    const sub=$('.dna-sub');
    if(sub&&pk!==markedPart){const li=root.querySelector(`.dna-parts>li[data-pt="${pk}"]>ol`);sub.innerHTML=li?[...li.querySelectorAll('button')].map(b=>`<button type="button" data-go="${b.dataset.go}"${b.parentElement.hidden?' hidden':''}>${esc(b.textContent)}</button>`).join(''):'';sub.hidden=!li;markedPart=pk;redraw()}
    root.querySelectorAll('.dna-idx button').forEach(b=>{const on=b.dataset.pt?b.dataset.pt===pk:b.dataset.go===id;b.setAttribute('aria-current',on?'true':'false');
      if(on&&phone){const row=b.closest('.dna-sub')||b.closest('.dna-parts');if(row&&row.scrollWidth>row.clientWidth){const x=b.offsetLeft-row.clientWidth/2+b.offsetWidth/2;row.scrollTo({left:x,behavior:calm()?'auto':'smooth'})}}})}
  /* scroll the atlas itself, never the page behind it */
  function into(n,center){const pad=parseFloat(getComputedStyle(root).scrollPaddingTop)||0,r=n.getBoundingClientRect(),rr=root.getBoundingClientRect();
    const y=root.scrollTop+r.top-rr.top-(center?(root.clientHeight-r.height)/2:pad);root.scrollTo({top:Math.max(0,y),behavior:calm()||center||Math.abs(y-root.scrollTop)>root.clientHeight*3?'auto':'smooth'})}
  function go(id){const s=root.querySelector('#'+id);if(!s||s.hidden)return;s.classList.add('in');const h=s.querySelector('h1,h2');into(s);if(h)h.focus({preventScroll:true});mark(id)}

  /* ---------- search and the confidence filter ---------- */
  function unfold(id){const L=lazy[id],box=root.querySelector('#'+id);if(L==null||!box)return;box.insertAdjacentHTML(L.pre?'afterbegin':'beforeend',L.h||L);delete lazy[id];
    const b=root.querySelector(`[data-more="${id}"]`);if(b)b.remove()}
  const textOf=n=>n._s||(n._s=n.textContent.toLowerCase());
  function applyFilter(){
    if(!root)return;const q=query.trim().toLowerCase(),on=!!q||off.size>0;
    if(on)Object.keys(lazy).forEach(unfold);
    let n=0;
    root.querySelectorAll('.dna-grp').forEach(g=>{
      const items=g.querySelectorAll('[data-f]'),head=!!q&&!!g.dataset.h&&g.dataset.h.includes(q);let vis=0;
      items.forEach(it=>{const c=it.dataset.c||'',up=it.parentElement.closest('[data-f]');
        it._m=!q||head||(up&&up._m)||textOf(it).includes(q);
        const ok=it._m&&!(c&&off.has(c));it.hidden=!ok;if(ok&&!up)vis++});
      n+=vis;g.hidden=items.length?!vis:!!q&&!head});
    root.querySelectorAll('.dna-fb').forEach(f=>{if(on&&f.hidden){f.hidden=false;f._auto=1}else if(!on&&f._auto){f.hidden=true;f._auto=0}});
    root.querySelectorAll('.dna-sec').forEach(s=>{const gs=s.querySelectorAll('.dna-grp');s.hidden=on&&(!gs.length?!!q:![...gs].some(g=>!g.hidden));if(!s.hidden)s.classList.add('in');
      root.querySelectorAll(`.dna-idx [data-go="${s.id}"]`).forEach(b=>{if(b.parentElement.tagName==='LI')b.parentElement.hidden=s.hidden;else b.hidden=s.hidden})});
    root.querySelectorAll('.dna-part').forEach(p=>{const live=[...root.querySelectorAll(`.dna-sec[data-part="${p.dataset.part}"]`)].some(x=>!x.hidden);p.hidden=!live;const li=root.querySelector(`.dna-parts>li[data-pt="${p.dataset.part}"]`);if(li)li.hidden=!live});
    const cnt=$('.dna-count');cnt.hidden=!on;
    if(on)cnt.innerHTML=(q?`<b>${esc(n===1?T('1 finding','1 résultat'):T(`${fmt(n)} findings`,`${fmt(n)} résultats`))}</b><span>${esc(T('for ','pour ')+'“'+query.trim()+'”')}</span>`:'')+
      (off.size?`<span>${esc(T('Hidden: ','Masqué : ')+CONF.filter(k=>off.has(k)).reverse().map(confWord).join(', ')+T(' confidence',''))}</span>`:'')+`<button type="button" class="dna-link" data-clear>${esc(T('Show everything','Tout afficher'))}</button>`;
    $('.dna-none').hidden=!(on&&!n);
    redraw();
  }
  function clearFilter(){query='';off.clear();$('.dna-q input').value='';root.querySelectorAll('.dna-cf button').forEach(b=>b.setAttribute('aria-pressed','true'));applyFilter()}

  /* ---------- tooltips ---------- */
  let pinned=false;
  function showTip(t,x,y,from,pin){
    if(!tipEl||tips[t]==null)return;if(tipFrom&&tipFrom!==from&&tipFrom.classList)tipFrom.classList.remove('hi');
    tipEl.innerHTML=tips[t];tipEl.hidden=false;tipFrom=from||null;pinned=!!pin;place(x,y);
  }
  function place(x,y){
    const r=tipEl.getBoundingClientRect(),vw=innerWidth,vh=innerHeight;
    let L=x+14,Tp=y+16;if(L+r.width>vw-8)L=Math.max(8,x-r.width-14);if(Tp+r.height>vh-8)Tp=Math.max(8,y-r.height-14);
    tipEl.style.left=L+'px';tipEl.style.top=Tp+'px';
  }
  function hideTip(){pinned=false;if(tipEl&&!tipEl.hidden){tipEl.hidden=true;if(tipFrom&&tipFrom.classList)tipFrom.classList.remove('hi');tipFrom=null;return true}return false}
  const tipTarget=e=>e.target&&e.target.closest?e.target.closest('[data-t]'):null;
  function onOver(e){if(e.pointerType==='touch')return;const t=tipTarget(e);if(t&&!(pinned&&t===tipFrom))showTip(+t.dataset.t,e.clientX,e.clientY,t)}
  function onMove(e){if(e.pointerType==='touch')return;const t=tipTarget(e);if(t&&!(pinned&&t===tipFrom))showTip(+t.dataset.t,e.clientX,e.clientY,t)}
  function onOut(e){if(e.pointerType==='touch'||pinned)return;const t=tipTarget(e);if(t&&!(e.relatedTarget&&t.contains(e.relatedTarget)))hideTip()}

  /* one chromosome, enlarged under the figure, with a scale; the same number closes it */
  function enlarge(b){
    if(b.closest('.dna-zoomc'))return;const[r,i]=b.dataset.zc.split(':').map(Number),z=zreg[r],it=z&&z.items[i];if(!it)return;hideTip();
    const paint=b.closest('.dna-paint'),nx=paint.nextElementSibling,open=nx&&nx.classList.contains('dna-zoomc')?nx:null;
    paint.querySelectorAll('.n[aria-expanded]').forEach(x=>x.setAttribute('aria-expanded','false'));
    if(open){open.remove();if(open.dataset.zc===b.dataset.zc)return}
    paint.insertAdjacentHTML('afterend',`<div class="dna-zoomc" data-zc="${b.dataset.zc}"><div class="dna-zh"><b>${esc(cap1(chrName(it.k)))}</b><span>${esc(T('enlarged; point at a stretch to read it','agrandi ; pointez une portion pour la lire'))}</span><button type="button" class="dna-link" data-zclose>${esc(T('Close','Fermer'))}</button></div><div class="dna-paint big" role="group" aria-label="${esc(cap1(chrName(it.k)))}">${chromBars([it],z.unit)}</div><div class="dna-ticks" aria-hidden="true">${[0,.25,.5,.75,1].map(f=>`<span style="left:${f*100}%">${esc(fmt(it.L*f,0))}${f===1?' '+esc(z.unit):''}</span>`).join('')}</div></div>`);
    b.setAttribute('aria-expanded','true');
  }
  function setOpen(b,open){const p=root.querySelector('#'+b.dataset.show);if(!p)return;p.hidden=!open;b.setAttribute('aria-expanded',String(open));
    if(b.dataset.lbl!=='keep')b.textContent=open?T('Hide','Masquer'):T('Show','Afficher')}
  function onClick(e){
    const b=e.target.closest('button');
    if(b){
      if(b.classList.contains('dna-close'))return close();
      if(b.classList.contains('dna-print')){hideTip();return printPage()}
      if(b.dataset.who!=null)return pick(+b.dataset.who);
      if(b.dataset.z){const box=b.closest('[data-pca]'),pc=box&&pcas[+box.dataset.pca];if(!pc)return;hideTip();
        if(b.dataset.z==='home')pc.v=null;else if(b.dataset.z==='all')pc.v=pcaFull(pc);else return pcaZoom(box,b.dataset.z==='in'?.6:1/.6);return drawPCA(box,pc)}
      if(b.dataset.zc)return enlarge(b);
      if('zclose'in b.dataset){const z=b.closest('.dna-zoomc'),pv=z&&z.previousElementSibling;if(pv)pv.querySelectorAll('.n[aria-expanded]').forEach(x=>{x.setAttribute('aria-expanded','false');if(x.dataset.zc===z.dataset.zc)x.focus()});if(z)z.remove();return}
      if(b.dataset.go)return go(b.dataset.go);
      if(b.dataset.cf){const k=b.dataset.cf,was=b.getAttribute('aria-pressed')==='true';b.setAttribute('aria-pressed',String(!was));if(was)off.add(k);else off.delete(k);return applyFilter()}
      if('clear'in b.dataset)return clearFilter();
      if(b.dataset.more){unfold(b.dataset.more);if(query.trim()||off.size)applyFilter();return}
      if('all'in b.dataset){const open=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(open));b.textContent=open?T('Close all','Tout fermer'):T('Open all','Tout ouvrir');
        b.closest('.dna-grp').querySelectorAll('.dna-show').forEach(x=>setOpen(x,open));return}
      if(b.dataset.show)return setOpen(b,b.getAttribute('aria-expanded')!=='true');
      if(b.dataset.seg){const s=root.querySelector(`rect[data-rare="${b.dataset.seg}"]`);if(!s)return;hideTip();
        const r=s.getBoundingClientRect();if(r.top<160||r.bottom>innerHeight-60)into(s.closest('.dna-body'),1);
        const q=s.getBoundingClientRect();s.classList.add('hi');showTip(+s.dataset.t,q.left+q.width/2,q.bottom,s,true);return}
    }
    const t=tipTarget(e);
    if(t&&e.pointerType!=='mouse'){const r=t.getBoundingClientRect();showTip(+t.dataset.t,e.clientX||r.left+r.width/2,e.clientY||r.bottom,t);return}
    if(!t)hideTip();
  }

  /* ---------- keys and focus ---------- */
  const shown=()=>!!root&&root.getClientRects().length>0&&!root.closest('[hidden]');
  function onKey(e){
    if(!root)return;
    if(inline&&(!shown()||document.querySelector('.fp-dlg')))return;   /* the tab is hidden, or a dialog sits over it */
    if(e.key==='Escape'){if(hideTip()){e.preventDefault();return}if(query.trim()||off.size){e.preventDefault();return clearFilter()}
      if(!inline){e.preventDefault();e.stopPropagation();close()}return}
    if(e.key==='/'&&$('.dna-q input')&&!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||'')){e.preventDefault();$('.dna-q input').focus();return}
    if(e.key==='Tab'&&!inline){
      const f=[...root.querySelectorAll('button:not([disabled]),input,a[href],[tabindex]:not([tabindex="-1"])')].filter(x=>x.getClientRects().length&&!x.closest('[hidden]'));
      if(!f.length)return;const i=f.indexOf(document.activeElement);
      if(!root.contains(document.activeElement)||(e.shiftKey?i<=0:i===f.length-1)){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}
    }
  }
  /* the print layout is the overlay's: inside the page, the atlas steps out to the body while it prints */
  function printPage(){
    if(!inline)return print();
    const par=root.parentNode,nx=root.nextSibling,r=root;document.body.appendChild(r);
    const back=()=>{removeEventListener('afterprint',back);if(par&&r.isConnected)par.insertBefore(r,nx)};
    addEventListener('afterprint',back);print();setTimeout(()=>{if(r.parentNode===document.body&&!matchMedia('print').matches)back()},1500)}
  function teardown(){
    document.removeEventListener('keydown',onKey,true);
    if(io)io.disconnect();if(ro)ro.disconnect();io=ro=null;
    if(root)root.remove();root=null;tipEl=null;tips=[];lazy={};pcas=[];data=null;query='';off=new Set();redraw=()=>{};
  }
  function close(){
    if(!root||inline)return;teardown();document.documentElement.style.overflow=prevOverflow;
    const o=opener;opener=null;if(o&&o.isConnected&&o.focus)o.focus();
  }
  const viewer=()=>(typeof POV!=='undefined'&&POV.person)||ownerName();
  /* the full-screen page, for a decrypted file handed in directly */
  function open(d){
    if(!obj(d))return;
    if(root&&!inline){const o=opener;close();opener=o}else opener=document.activeElement;
    if(root&&inline)teardown();
    inline=false;const m=obj(d.meta)||{};whose=str(m.name)||viewer();other=whose&&whose!==viewer()?first(whose):'';whoAhn=ahnOf(whose);
    data=d;build(d);
    const st=typeof FPStore!=='undefined'?FPStore:null;if(st)try{st.set('fp.dna.seen',String(Date.now()))}catch(e){}
    $('.dna-close').focus();
  }

  /* ---------- the DNA tab ---------- */
  /* the viewer's own page first (it may have no key yet), then the others this sign-in may open */
  function roster(){
    const S=typeof FPStore!=='undefined'?FPStore:{get:()=>null};let o=[];try{o=JSON.parse(S.get('fp.pkeys')||'[]')}catch(e){}
    const me=viewer(),list=[{person:me,own:true,key:S.get('fp.pkey'),file:S.get('fp.pfile')}];
    (Array.isArray(o)?o:[]).filter(x=>x&&x.person&&x.key&&x.file&&x.person!==me).sort((a,b)=>String(a.person).localeCompare(String(b.person))).forEach(x=>list.push({person:x.person,key:x.key,file:x.file}));
    return list}
  /* a private page: fetched, then opened with the key only its owner's sign-in (and those they allow) receive */
  async function unlock(w){
    if(cache[w.file])return cache[w.file];
    const r=await fetch(w.file,{cache:'no-cache'});if(!r.ok)throw new Error('missing');
    const b=new Uint8Array(await r.arrayBuffer());
    const k=await crypto.subtle.importKey('raw',Uint8Array.from(atob(w.key),c=>c.charCodeAt(0)),'AES-GCM',false,['decrypt']);
    const z=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(3,15)},k,b.slice(15));
    const txt=await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    return cache[w.file]=JSON.parse(txt)}
  async function pick(i){
    if(!host)return;people=roster();cur=Math.max(0,Math.min(i|0,people.length-1));const w=people[cur],my=++seq;
    if(root&&!inline)close();
    teardown();inline=true;css();
    whose=w.person||viewer();other=w.own?'':first(whose);whoAhn=ahnOf(whose);
    if(w.key&&w.file&&!cache[w.file])host.innerHTML=`<div id="fp-dna" class="dna-in"><p class="dna-wait" role="status">${esc(PT('Opening…','Ouverture…'))}</p></div>`;
    let d=null,failed=false;
    if(w.key&&w.file){try{d=await unlock(w)}catch(e){failed=true}}
    if(my!==seq)return;
    host.innerHTML='';
    if(d){const m=obj(d.meta)||{};if(!w.person&&str(m.name))whose=m.name;data=d;build(d);
      if(w.own){const st=typeof FPStore!=='undefined'?FPStore:null;if(st)try{st.set('fp.dna.seen',String(Date.now()))}catch(e){}}}
    else invite(w,failed);
    const fb=root&&root.querySelector(`[data-who="${cur}"]`);if(fb&&document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.who!=null)fb.focus();
  }
  /* the area below the header; on a phone it stays clear of the bottom tab bar */
  function fit(){if(!host)return;const hb=document.querySelector('header.bar'),tb=document.querySelector('header.bar .tabs'),on=!host.hidden&&innerWidth<=940;
    document.documentElement.classList.toggle('fdna-on',on);if(on)still();
    host.style.setProperty('--fdna-top',(hb?Math.round(hb.offsetTop+hb.offsetHeight):0)+'px');
    host.style.setProperty('--fdna-bot',(tb&&getComputedStyle(tb).position==='fixed'?tb.offsetHeight:0)+'px')}
  /* while the atlas covers the page on a phone, the page behind it (and the header above it) stays put */
  function still(){if(scrollY)scrollTo(0,0);if(document.body.scrollTop)document.body.scrollTop=0}
  function mount(n){host=n;fit();addEventListener('resize',fit);
    document.addEventListener('scroll',e=>{if(document.documentElement.classList.contains('fdna-on')&&(e.target===document||e.target===document.body))still()},true);
    new MutationObserver(()=>{fit();if(!n.hidden)redraw()}).observe(n,{attributes:true,attributeFilter:['hidden']});
    pick(cur)}
  /* the tab registers with tabs.js, which places #fdna over the page below the header */
  if(typeof FPViews!=='undefined')FPViews.dna=()=>{const n=el('div',{id:'fdna'});document.body.appendChild(n);mount(n)};
  /* open the DNA tab at one person's page (by file), or at the viewer's own */
  function show(file){const list=roster(),i=Math.max(0,list.findIndex(w=>file?w.file===file:w.own)),fresh=!host;cur=i;
    if(typeof FPViews!=='undefined'&&FPViews.open){FPViews.open('dna');if(!fresh)pick(i)}}
  return{open,close,show};
})();
