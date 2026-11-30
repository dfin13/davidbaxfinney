/* David's own DNA: a private, full-screen atlas of one genome. FPDNA.open(data) takes the
   decrypted me_dna.json (FamilyDNA/pipeline, dnapipe/report.py) and draws every section it holds;
   anything missing is skipped and any key this file does not know lands in "More results".
   data.reconstructed, when present, is the reconstructed.json of FamilyDNA/reconstruct.
   Needs el, esc, T and (optionally) FPStore and P from the page. Charts are inline SVG or plain
   HTML drawn here, each with a text alternative for screen readers. */
const FPDNA=(()=>{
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
#fp-dna .dna-brand{flex:1 1 0}
#fp-dna .dna-tools{order:3;flex:1 0 100%;justify-content:space-between}
#fp-dna .dna-q{flex:1 1 0}
#fp-dna .dna-idx{position:sticky;top:var(--top);z-index:3;padding:0;margin:0 -16px;background:var(--g);border-bottom:1px solid var(--ln);max-height:none;overflow:visible}
#fp-dna .dna-idx ol{display:flex;gap:4px;overflow-x:auto;border:0;padding:0 12px;scrollbar-width:none}
#fp-dna .dna-idx ol::-webkit-scrollbar{display:none}
#fp-dna .dna-idx button{white-space:nowrap;border-left:0;border-bottom:2px solid transparent;margin:0;padding:12px 8px 10px}
#fp-dna .dna-idx button[aria-current="true"]{border-bottom-color:var(--ac)}
#fp-dna{scroll-padding-top:calc(var(--top) + 60px)}
#fp-dna .dna-count{top:calc(var(--top) + 46px)}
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
#fp-dna .dna-karyo{height:88px;margin-top:32px}
#fp-dna .dna-paint{row-gap:8px;column-gap:8px;grid-template-columns:18px minmax(0,1fr)}
#fp-dna .dna-figs{gap:14px 32px}
#fp-dna .dna-tbl thead{display:none}
#fp-dna .dna-tbl tr{display:block;border-bottom:1px solid var(--ln);padding:11px 0}
#fp-dna .dna-tbl td{display:block;border:0;padding:1px 0;width:auto}
#fp-dna .dna-tbl td:not(:first-child):not(.cf)[data-l]::before{content:attr(data-l) ' ';color:var(--mu);font-size:12.5px;margin-right:4px}
#fp-dna .dna-tbl td.cf{padding-top:6px}
#fp-dna .dna-card{padding:18px 16px 16px}}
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
  const grp=(title,body,note)=>body?`<div class="dna-grp" data-h="${esc(String(title).toLowerCase())}">${title?`<h3>${esc(title)}</h3>`:''}${note?`<p class="dna-note">${esc(note)}</p>`:''}${body}</div>`:'';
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
  function chromBars(items){
    const max=Math.max(1,...items.map(c=>c.L));
    return items.map(c=>{const R=Math.max(1,c.rows.length),H=R+(R-1)*.3;let s='',pins='';
      c.rows.forEach((row,ri)=>{const y=ri*1.3;let prev=null;
        if(R>1)s+=`<rect x="0" y="${y}" width="${c.L}" height="1" fill="var(--s2)"/>`;
        row.forEach(g=>{const w=Math.max(g.b-g.a,c.L*.003);
          s+=`<rect x="${g.a.toFixed(2)}" y="${y}" width="${w.toFixed(2)}" height="1" fill="${g.fill}"${g.t!=null?` data-t="${g.t}"`:''}${g.rare?` data-rare="${g.rare}"`:''}/>`;
          if(prev&&prev.fill!==g.fill&&g.a-prev.b<c.L*.004)s+=`<line x1="${g.a.toFixed(2)}" x2="${g.a.toFixed(2)}" y1="${y}" y2="${y+1}" stroke="var(--g)" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`;
          if(g.rare)pins+=`<span class="dna-pin" style="left:${((g.a+g.b)/2/c.L*100).toFixed(2)}%"><b>${g.rare}</b></span>`;
          prev=g})});
      return`<span class="n" aria-hidden="true">${esc(c.k)}</span><div class="dna-body${R>1?' two':''}" style="width:${(c.L/max*100).toFixed(2)}%"><svg viewBox="0 0 ${c.L} ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${s}</svg>${pins}</div>`}).join('');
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
    return`<figure class="dna-fig" style="margin-top:26px"><div class="dna-paint" role="img" aria-label="${esc(aria)}">${chromBars(items)}</div>${legend(parts)}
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
    pcas.push({refs,cen,me,ax,opts:opts||{}});
    return`<figure class="dna-fig dna-pca" data-pca="${pcas.length-1}" role="img" aria-label="${esc(T(`Plot of genetic similarity: ${named.length} populations with you marked`,`Graphique de ressemblance génétique : ${named.length} populations, vous y compris`))}"><div class="plot"></div>
${srTable(T('Principal components','Composantes principales'),[T('Population','Population'),ax[0]||'PC1',ax[1]||'PC2'],(me?[[T('You','Vous'),fmt(me.x,4),fmt(me.y,4)]]:[]).concat(named.slice(0,80).map(r=>[r.pop,fmt(r.x,4),fmt(r.y,4)])))}</figure>`;
  }
  function drawPCA(box,pc){
    const W=Math.max(280,Math.round(box.clientWidth||600)),H=Math.round(W*(W<500?.9:.66)),m={l:22,r:12,t:12,b:26};
    const{refs,cen,me,ax,opts}=pc;
    const xs=refs.map(r=>r.x).concat(me?[me.x]:[]),ys=refs.map(r=>r.y).concat(me?[me.y]:[]);
    if(!xs.length)return;
    let x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    const px=(x1-x0||1)*.07,py=(y1-y0||1)*.09;x0-=px;x1+=px;y0-=py;y1+=py;
    const X=v=>m.l+(v-x0)/(x1-x0)*(W-m.l-m.r),Y=v=>H-m.b-(v-y0)/(y1-y0)*(H-m.t-m.b);
    const cloud=cen.length>0,named=(cloud?cen:refs).map(r=>({r,x:X(r.x),y:Y(r.y)}));
    const placed=[],obst=cloud?[]:named.map(p=>[p.x-4,p.y-4,p.x+4,p.y+4]);
    let mx=0,my=0,meBox=null;if(me){mx=X(me.x);my=Y(me.y);meBox=[mx-10,my-10,mx+10,my+10];obst.push(meBox)}
    const hit=(b,list)=>list.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]);
    const inside=b=>b[0]>=m.l+1&&b[2]<=W-m.r&&b[1]>=0&&b[3]<=H-m.b;
    function place(x,y,w,r,own){
      const h=13,c=[[x+r,y-h/2],[x-r-w,y-h/2],[x-w/2,y-r-h],[x-w/2,y+r],[x+r*.8,y-r*.8-h],[x+r*.8,y+r*.8],[x-r*.8-w,y-r*.8-h],[x-r*.8-w,y+r*.8]];
      for(const[bx,by]of c){const b=[bx-1,by-1,bx+w+1,by+h+1];if(inside(b)&&!hit(b,placed)&&!hit(b,obst.filter(o=>o!==own))){placed.push(b);return[bx,by+h-3]}}
      return null}
    let meLab='';
    if(me){const s=T('You','Vous'),w=textW(s)+4,p=place(mx,my,w,13,meBox);
      if(p)meLab=`<text class="me" x="${p[0].toFixed(1)}" y="${p[1].toFixed(1)}">${esc(s)}</text>`}
    /* label the ones nearest him first, then outward */
    let order=named.map((p,i)=>i).sort((a,b)=>me?Math.hypot(named[a].x-mx,named[a].y-my)-Math.hypot(named[b].x-mx,named[b].y-my):0);
    if(opts.maxLabels)order=order.slice(0,opts.maxLabels);
    const labs=[];order.forEach(i=>{const p=named[i],w=textW(nice(p.r.pop)),q=place(p.x,p.y,w,cloud?3:6,cloud?null:obst[i]);if(q)labs.push(`<text x="${q[0].toFixed(1)}" y="${q[1].toFixed(1)}">${esc(nice(p.r.pop))}</text>`)});
    const fillOf=pop=>{const f=FAM.find(f=>f[0].test(pop));return f?cv(f[1]):'var(--mu)'};
    const A=ax[0]||'PC1',B=ax[1]||'PC2';
    const dotsS=cloud?refs.map(r=>`<circle cx="${X(r.x).toFixed(1)}" cy="${Y(r.y).toFixed(1)}" r="2" fill="${fillOf(r.pop||'')}" fill-opacity=".55"/>`).join('')
      :named.map(p=>{const t=tip(`<b>${esc(String(p.r.pop).replace(/_/g,' '))}</b>${num(p.r.bp)?`<span>${esc(ago(p.r.bp))}</span>`:''}<span>${esc(A+': '+fmt(p.r.x,4))}</span><span>${esc(B+': '+fmt(p.r.y,4))}</span>`);
        return`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${named.length>80?3:4}" fill="${fillOf(p.r.pop)}" fill-opacity=".8" stroke="var(--g)" stroke-width="${named.length>80?1:2}" data-t="${t}"/>`}).join('');
    const meS=me?`<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="13" fill="var(--acs)" stroke="var(--ac)" stroke-opacity=".5" stroke-width="1"/><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="6" fill="var(--ac)" stroke="var(--g)" stroke-width="2" data-t="${tip(`<b>${esc(T('You','Vous'))}</b><span>${esc(A+': '+fmt(me.x,4))}</span><span>${esc(B+': '+fmt(me.y,4))}</span>`)}"/>`:'';
    const frame=`<line x1="${m.l}" x2="${W-m.r}" y1="${H-m.b}" y2="${H-m.b}" stroke="var(--ln2)"/><line x1="${m.l}" x2="${m.l}" y1="${m.t}" y2="${H-m.b}" stroke="var(--ln2)"/>`;
    const titles=`<text x="${W-m.r}" y="${H-6}" text-anchor="end">${esc(A)}</text><text transform="translate(${m.l-8} ${m.t}) rotate(-90)" text-anchor="end">${esc(B)}</text>`;
    box.querySelector('.plot').innerHTML=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">${frame}${titles}${dotsS}${labs.join('')}${meS}${meLab}</svg>`;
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
<span class="res">${esc(res)}</span>${more?`<div class="dna-gt" id="${id}" hidden>${g}${extra.map(x=>`<p>${esc(x)}</p>`).join('')}</div>`:''}</li>`;
  }
  const traitList=(items,n)=>items.length?capped('<ul class="dna-traits"','</ul>',items.map(traitLi),n||40):'';
  /* a polygenic score on its 0 to 100 line; the shaded band is the middle half of people */
  function prsLi(p){
    const v=Math.max(0,Math.min(100,p.percentile)),sub=[p.n_snps?T(fmt(p.n_snps)+' markers',fmt(p.n_snps)+' marqueurs'):'',p.source||p.basis||''].filter(Boolean).join(', ');
    const lb=T(`${ord(v)} percentile`,`${ord(v)} centile`),name=itemName(p);
    return`<li${fa(p.confidence)}><div class="dna-pp"><h4>${esc(name)}${dots(p.confidence)}${sub?`<small>${esc(sub)}</small>`:''}</h4><div class="dna-track" role="img" aria-label="${esc(name+': '+lb)}"><span class="mid" style="left:25%;width:50%"></span><span class="ln"></span>${[0,50,100].map(t=>`<span class="tk" style="left:${t}%">${t}</span>`).join('')}<span class="dot" style="left:${v}%"></span><span class="val" style="left:${Math.min(90,Math.max(10,v))}%">${esc(lb)}</span></div></div></li>`;
  }
  const prsList=(items,n)=>items.length?capped('<ul class="dna-prs"','</ul>',items.map(prsLi),n||24):'';
  const PRSNOTE=()=>T('Many small effects added up and placed among 100 people of similar ancestry. The shaded band is the middle half.','De nombreux petits effets additionnés, situés parmi 100 personnes d’ascendance proche. La bande grisée est la moitié centrale.');
  /* names with a share of closeness: [{name,sub,w}] */
  const rank=(items,n)=>capped('<ol class="dna-rank"','</ol>',items.map(x=>`<li${fa(x.c)}><span>${esc(x.name)}${x.sub?`<small>${esc(x.sub)}</small>`:''}</span>${num(x.w)?`<span class="br" aria-hidden="true"><i style="width:${Math.max(3,Math.min(100,x.w*100)).toFixed(1)}%"></i></span>`:'<span></span>'}</li>`),n||8);
  function dateText(s){const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(String(s));const t=m?new Date(+m[1],m[2]-1,+m[3]).getTime():Date.parse(s);return isFinite(t)?new Date(t).toLocaleDateString(loc(),{day:'numeric',month:'long',year:'numeric'}):String(s)}

  /* ---------- the sections ---------- */
  const SEC={ancestry:'anc',roots:'ro',lineages:'lin',structure:'str',traits:'tr',blood:'bl',health:'he',medicines:'rx',pharmacogenomics:'rx',mind:'mi',reconstructed:'rc',speculative:'sp',methods:'me'};
  function secOpening(d,chroms){
    const m=obj(d.meta)||{},name=m.name||(typeof P!=='undefined'&&P&&P.get&&P.get(1)&&P.get(1).name)||'David';
    let stat='';
    if(num(m.snps))stat=`<div class="dna-stat"><b>${esc(fmt(m.snps))}</b><span>${esc(num(m.call_rate)?T(`places in your DNA were read, ${rate(m.call_rate)} of them cleanly.`,`positions de votre ADN ont été lues, dont ${rate(m.call_rate)} sans erreur.`):T('places in your DNA were read.','positions de votre ADN ont été lues.'))}</span></div>`;
    else{const f=partsOf(d.ancestry&&d.ancestry.admixture&&d.ancestry.admixture.fine,famHex);if(f.length)stat=`<div class="dna-stat"><b>${esc(String(f.length))}</b><span>${esc(T('populations can be read in your DNA.','populations se lisent dans votre ADN.'))}</span></div>`}
    const bits=[m.chip,m.generated?T('prepared ','préparé le ')+dateText(m.generated):''].filter(Boolean);
    const hl=arr(d.highlights).filter(h=>h&&(h.title||h.text));
    return`<section class="dna-sec dna-hero" id="dna-op" aria-labelledby="dna-op-h"><p class="dna-who">${esc(name)}</p><h1 id="dna-op-h" tabindex="-1">${esc(T('Your genome','Votre génome'))}</h1>
${karyoMini(chroms)}${stat}${bits.length?`<p class="dna-meta">${esc(bits.join(', '))}</p>`:''}${m.chip?`<p class="dna-meta dna-chip" style="max-width:62ch;opacity:.75;font-size:12.5px;line-height:1.5">${esc(chipNote(m))}</p>`:''}
${hl.length?grp(T('What stands out','Ce qui ressort'),`<ul class="dna-hl">${hl.map(h=>{const s=SEC[String(h.section||'').toLowerCase()];
  return`<li${fa(h.confidence)}><div><h4>${esc(h.title||'')}</h4>${dots(h.confidence)}</div><div>${h.text?`<p>${esc(h.text)}</p>`:''}${s&&present[s]?`<button type="button" class="dna-link" data-go="dna-${s}">${esc(T('Read more in ','Lire la suite : ')+secName(s))}</button>`:''}</div></li>`}).join('')}</ul>`):''}</section>`;
  }

  const REFPOP={GBR:['British','Britanniques'],French:['French','Français'],CHB:['Han Chinese','Chinois han'],YRI:['Yoruba','Yoroubas'],CEU:['Northwest Europeans','Européens du Nord-Ouest']};
  function secAncestry(d,a,chroms){
    let h='';const ad=obj(a.admixture)||{};
    const broad=admixParts(ad.broad,ad.broad_detail,.1),fine=admixParts(ad.fine,ad.fine_detail,.5);
    if(broad.length||fine.length){
      let b='';
      if(broad.length)b+=`<div class="dna-fig"${fa()}><p class="dna-seglab">${esc(T('Broad regions','Grandes régions'))}</p>${segBar(broad,{name:T('Broad regions','Grandes régions')})}${legend(broad,1)}</div>`;
      if(fine.length)b+=`<div class="dna-fig"${fa()}><p class="dna-seglab">${esc(T('Finer populations','Populations plus fines'))}</p>${segBar(fine,{name:T('Finer populations','Populations plus fines')})}${legend(fine,1)}</div>`;
      if(broad.concat(fine).some(p=>p.ci))b+=`<p class="dna-cap">${esc(T('The small figures after each share are its 95% range.','Les petits chiffres après chaque part donnent son intervalle à 95 %.'))}</p>`;
      h+=grp(T('Where your DNA resembles','À quoi ressemble votre ADN'),b,T('Your genome compared with reference groups of people living today.','Votre génome comparé à des groupes de référence actuels.'));
    }
    const calcs=arr(a.calculators).filter(c=>c&&partsOf(c.components,()=>'').length);
    if(calcs.length){
      const rows=calcs.map(c=>{const ps=partsOf(c.components,()=>''),col=distinct(ps.map(p=>p.label));ps.forEach(p=>p.hex=col[p.label]);
        const top=ps.slice(0,3).map(p=>`<span>${sw(cv(p.hex))}${esc(p.label.replace(/_/g,' '))} ${esc(pct(p.v))}</span>`).join('');
        return`<div${fa()}><dt>${esc(c.name||c.model||'')}${num(c.k)?`<small>${esc(T(c.k+' groups',c.k+' groupes'))}</small>`:''}</dt><dd>${segBar(ps.map(p=>({...p,label:p.label.replace(/_/g,' ')})),{thin:1,name:c.name||''})}<p>${top}</p></dd></div>`});
      h+=grp(T('The calculators, side by side','Les calculateurs, côte à côte'),capped('<dl class="dna-calc"','</dl>',rows,6),T('Each public calculator splits the world its own way, so their labels differ; the shape is what to compare.','Chaque calculateur public découpe le monde à sa façon ; comparez la forme plutôt que les noms.'));
    }
    const pt=obj(a.painting)||{};
    if(chroms.length){
      let b=painting(pt,chroms);
      const dt=Object.entries(obj(pt.admixture_dating)||obj((obj(d.roots)||{}).admixture_dates)||{}).filter(([k,v])=>obj(v)&&num(v.generations));
      if(dt.length)b+=`<h4 class="dna-h4">${esc(T('When each ancestry joined your family','Quand chaque ascendance a rejoint votre famille'))}</h4><dl class="dna-eras">${dt.map(([k,v])=>
        `<div${fa()}><dt>${sw(famVar(k))}${esc(k)}</dt><dd>${esc(T(`About ${fmt(v.generations,0)} generations ago`,`Il y a environ ${fmt(v.generations,0)} générations`)+(num(v.approx_year)?T(`, around ${v.approx_year}`,`, vers ${v.approx_year}`):'')+(num(v.tracts_over_1cM)?T(`. Read from ${v.tracts_over_1cM} stretches`,`. Lu sur ${v.tracts_over_1cM} portions`)+(num(v.mean_tract_cm)?T(` averaging ${fmt(v.mean_tract_cm,1)} cM`,` de ${fmt(v.mean_tract_cm,1)} cM en moyenne`):''):'')+'.')}</dd></div>`).join('')}</dl>`;
      h+=grp(T('Your chromosomes, painted','Vos chromosomes, peints'),b,T('Every stretch of your chromosomes, coloured by the population it most resembles.','Chaque portion de vos chromosomes, colorée selon la population qu’elle rappelle le plus.'));
    }
    const pca=obj(a.pca)||{},p1=pcaFig(pca),p2=pcaFig(pca.world);
    if(p1||p2)h+=grp(T('On the map of peoples','Sur la carte des peuples'),(p1?`<h4 class="dna-h4">${esc(str(pca.name)||T('Europe and its neighbours','L’Europe et ses voisins'))}</h4>${p1}`:'')+(p2?`<h4 class="dna-h4">${esc(T('The whole world','Le monde entier'))}</h4>${p2}`:''),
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
        h+=grp(T('Three ancient peoples','Trois peuples anciens'),b,T('Nearly every European is a blend of the same three ancestral groups, in different amounts.','Presque tous les Européens mêlent les trois mêmes groupes ancestraux, en proportions diverses.'))}}
    h+=neanderthal(a,obj(d.archaic)||{});
    return h;
  }
  function neanderthal(a,ar){
    const nd=obj(a.neanderthal)||obj(ar.f4_ratio)||{},v=num(a.neanderthal_pct)?a.neanderthal_pct:nd.pct,sc=obj(ar.segments_and_counts)||{},ac=obj(nd.archaic_allele_count)||{};
    let b='';
    if(num(v)){const lo=num(nd.se)?Math.max(.1,2-2*nd.se):1.8,hi=num(nd.se)?2+2*nd.se:2.6,d0=Math.min(1,lo-.3,v-.2),d1=Math.max(3.2,hi+.3,v+.2),W=360,X=x=>8+(Math.min(d1,Math.max(d0,x))-d0)/(d1-d0)*(W-16);
      b+=`<div class="dna-nean"${fa(nd.confidence)}><b>${esc(pct(v))}</b><div><p>${esc(T('of your genome comes from Neanderthals, through ancestors who met them about 50,000 years ago.','de votre génome vient de Néandertal, par des ancêtres qui l’ont croisé il y a environ 50 000 ans.')+(num(ac.percentile_vs_gbr)?' '+T(`You carry more Neanderthal variants than ${fmt(ac.percentile_vs_gbr)}% of British people.`,`Vous portez plus de variants néandertaliens que ${fmt(ac.percentile_vs_gbr)} % des Britanniques.`):''))}</p>
<svg viewBox="0 0 ${W} 44" role="img" aria-label="${esc(T(`You: ${pct(v)}. Most Europeans: ${pct(lo,1)} to ${pct(hi,1)}.`,`Vous : ${pct(v)}. La plupart des Européens : de ${pct(lo,1)} à ${pct(hi,1)}.`))}"><rect x="${X(lo)}" y="10" width="${X(hi)-X(lo)}" height="10" rx="2" fill="var(--s2)"/><line x1="8" x2="${W-8}" y1="15" y2="15" stroke="var(--ln2)"/>
${[[d0,'start',8],[lo,'middle',X(lo)],[hi,'middle',X(hi)],[d1,'end',W-8]].map(([t,an,x])=>`<text x="${x}" y="38" text-anchor="${an}">${esc(pct(t,1))}</text>`).join('')}
<circle cx="${X(v)}" cy="15" r="6" fill="var(--ac)" stroke="var(--g)" stroke-width="2"/></svg></div></div><p class="dna-cap">${esc(T('The shaded band is where most Europeans fall.','La bande grisée est la plage de la plupart des Européens.'))}</p>`}
    b+=figs([[sc.neanderthal_segment_count,T('Neanderthal stretches found','portions néandertaliennes trouvées')],[sc.neanderthal_segment_total_mb,T('their total length','leur longueur totale'),'Mb'],[num(sc.nean_allele_copies)?sc.nean_allele_copies:ac.my_count,T('Neanderthal variants carried','variants néandertaliens portés')],[sc.den_allele_copies,T('Denisovan variants carried','variants dénisoviens portés')]]);
    const segs=arr(sc.neanderthal_segments).filter(s=>s&&s.chr!=null&&num(s.start)&&num(s.end));
    if(segs.length){const two=segs.some(s=>s.hap===1);
      b+=`<figure class="dna-fig"${fa()}><div class="dna-paint" role="img" aria-label="${esc(T(`${segs.length} Neanderthal stretches across your chromosomes`,`${segs.length} portions néandertaliennes sur vos chromosomes`))}">${mbRows(segs.map(s=>({chr:chrKey(s.chr),a:s.start/1e6,b:s.end/1e6,row:two?(s.hap||0):0,
        t:tip(`<b>${esc(T('Neanderthal stretch','Portion néandertalienne'))}</b><span>${esc(cap1(chrName(chrKey(s.chr))))}</span><span>${esc(mbText(s.start/1e6,s.end/1e6))}</span>${num(s.archaic_alleles)?`<span>${esc(T(s.archaic_alleles+' Neanderthal variants',s.archaic_alleles+' variants néandertaliens'))}</span>`:''}`)})),'var(--ac)',two?2:1)}</div>
<figcaption class="dna-cap">${esc(T('Gold marks are the stretches of your chromosomes inherited from Neanderthals.','Les marques dorées sont les portions de vos chromosomes héritées de Néandertal.'))}</figcaption></figure>`}
    const named=arr(ar.named_alleles).filter(tested).filter(t=>!isSpec(t));
    if(named.length)b+=`<h4 class="dna-h4">${esc(T('Named Neanderthal variants','Variants néandertaliens connus'))}</h4>${traitList(named)}`;
    return grp(T('Neanderthal','Néandertal'),b);
  }

  const MODEL={modern_reference_groups:['As a mix of peoples living today','Comme un mélange de peuples actuels'],WHG_EEF_Steppe:['Hunter-gatherers, farmers and herders','Chasseurs-cueilleurs, agriculteurs et pasteurs'],deep_5way:['Five deep sources','Cinq sources profondes']};
  function secRoots(d){
    const r=obj(d.roots)||{},g=obj(r.g25_style)||{},am=obj(r.ancient_matches)||{};let h='';
    const when=x=>[x.country,num(x.approx_bp)?ago(x.approx_bp):num(x.date_bp)?ago(x.date_bp):'',x.era].filter(Boolean).join(', ');
    const na=arr(g.nearest_ancient).filter(x=>x&&x.pop),nm=arr(g.nearest_modern).filter(x=>x&&x.pop);
    const near=list=>{const d0=Math.min(...list.map(x=>num(x.distance)?x.distance:Infinity));return list.map(x=>({name:nice(x.pop),sub:when(x),w:num(x.distance)&&x.distance>0&&isFinite(d0)?d0/x.distance:num(x.distance)?1:null}))};
    const mc=arr(g.my_coordinates),ap=pcaFig({axes:['PC1','PC2'],refs:arr(g.ancient_pca_points),me:num(mc[0])&&num(mc[1])?{x:mc[0],y:mc[1]}:null},{maxLabels:18});
    if(na.length||ap)h+=grp(T('The ancient peoples you resemble most','Les peuples anciens qui vous ressemblent le plus'),(na.length?rank(near(na),8):'')+(ap?`<h4 class="dna-h4">${esc(T('You among ancient populations','Vous parmi les populations anciennes'))}</h4>${ap}`:''),
      T('Your DNA placed among people whose remains were sequenced. The longer the bar, the closer the match.','Votre ADN situé parmi des personnes dont les restes ont été séquencés. Plus la barre est longue, plus la ressemblance est forte.'));
    if(nm.length)h+=grp(T('The living peoples you resemble most','Les peuples actuels qui vous ressemblent le plus'),rank(near(nm),8));
    const models=Object.entries(obj(g.models)||{}).filter(([k,v])=>obj(v)&&arr(v.sources).length);
    if(models.length)h+=grp(T('You as a mix of ancient peoples','Vous, en mélange de peuples anciens'),`<dl class="dna-calc">${models.map(([k,v])=>{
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
      h+=grp(T('Era by era','Époque par époque'),b,T('The ancient groups that share the most with you in each period.','Les groupes anciens qui partagent le plus avec vous à chaque période.'))}
    const sel=arr(r.selection).filter(s=>s&&s.name),got=sel.filter(s=>s.carried&&!isSpec(s)),not=sel.filter(s=>!s.carried);
    if(got.length||not.length)h+=grp(T('What your ancestors survived','Ce à quoi vos ancêtres ont survécu'),traitList(got.map(s=>({...s,result:s.story||'',story:''})))+(not.length?`<p class="dna-note" style="margin-top:16px"${fa()}>${esc(T('Not carried: ','Non portés : ')+not.map(s=>s.name).join(', ')+'.')}</p>`:''),
      T('Variants that spread because they helped people live through famine, disease or a new diet, and that you carry.','Des variants qui se sont répandus parce qu’ils aidaient à traverser famines, maladies ou nouveaux régimes, et que vous portez.'));
    return h;
  }

  function secLineages(d){
    const l=obj(d.lineages)||{},hc=obj((obj(d.roots)||{}).haplogroup_ancient_carriers)||obj(l.ancient_carriers)||{};
    const one=(x,title,story)=>{if(!obj(x)||!(x.haplogroup||arr(x.path).length))return'';const p=arr(x.path).filter(n=>n&&(n.name||n.snp));
      const q=num(x.quality)?`<p class="dna-note">${esc(T('Match quality ','Qualité de la correspondance : ')+pct(x.quality>1?x.quality:x.quality*100))}</p>`:'';
      const node=(n,i)=>{const last=i===p.length-1,yr=num(n.tmrca_ybp)?n.tmrca_ybp:null;
        return`<li${last?' class="me"':''}><span class="nm">${esc(n.name||n.snp)}</span>${n.snp&&n.name?`<span class="snp">${esc(String(n.snp).split(',').slice(0,3).join(', '))}</span>`:''}<span class="age">${esc([last?T('Your branch','Votre branche'):'',yr!=null?(last?T('shared ancestor ','ancêtre commun ')+ago(yr):cap1(ago(yr))):num(n.formed_ybp)?T('formed ','formée ')+ago(n.formed_ybp):''].filter(Boolean).join(', '))}</span></li>`};
      let tl='';
      if(p.length){const items=p.map(node),id=nid('l'),keep=9;let btn='';
        if(items.length>keep+2){lazy[id]={h:items.slice(0,items.length-keep).join(''),pre:1};btn=`<button type="button" class="dna-more" data-more="${id}" style="margin:0 0 4px">${esc(T(`Show the whole line, ${items.length} steps`,`Afficher toute la lignée, ${items.length} étapes`))}</button>`;items.splice(0,items.length-keep)}
        tl=`${btn}<ol class="dna-tl" id="${id}" aria-label="${esc(title+T(', from the root to your branch',', de la racine à votre branche'))}">${items.join('')}</ol>`}
      const st=arr(story).concat(arr(x.story)).filter(str).filter((s,i,a)=>a.indexOf(s)===i);
      const alt=arr(x.alternatives).filter(a=>a&&a.haplogroup).slice(0,4);
      return`<div${fa(x.confidence)}><h3>${esc(title)}</h3><p class="dna-hg">${esc(x.haplogroup||'')}</p>${x.haplogroup_long&&x.haplogroup_long!==x.haplogroup?`<p class="dna-hgl">${esc(x.haplogroup_long)}</p>`:''}${q}${tl}
${st.length?`<ul class="dna-story">${st.map(s=>{const i=s.indexOf(': ');return`<li>${i>0?`<b>${esc(s.slice(0,i))}.</b> ${esc(s.slice(i+2))}`:esc(s)}</li>`}).join('')}</ul>`:''}
${alt.length?`<p class="dna-note">${esc(T('Next closest: ','Les plus proches ensuite : ')+alt.map(a=>a.haplogroup+(num(a.quality)?` (${pct(a.quality>1?a.quality:a.quality*100)})`:'')).join(', '))}</p>`:''}</div>`};
    const r=obj(d.roots)||{};
    const y=one(l.y,T('Your father’s line (Y)','La lignée de votre père (Y)'),r.y_story),mt=one(l.mt,T('Your mother’s line (mtDNA)','La lignée de votre mère (ADNmt)'),r.mt_story);
    let h='';
    if(y||mt)h+=`<div class="dna-grp" data-h=""><div class="dna-lin">${y}${mt}</div><p class="dna-cap" style="margin-top:20px">${esc(T('Steps are shown in order, not to scale; each age is when that branch’s last common ancestor lived.','Les étapes sont dans l’ordre, pas à l’échelle ; chaque âge indique quand vivait le dernier ancêtre commun de la branche.'))}</p></div>`;
    const car=(list,key)=>table([T('Who','Qui'),T('Where','Où'),T('When','Quand'),T('Branch','Branche')],arr(list).filter(x=>x&&(x.group||x.id)).map(x=>({cells:[esc(nice(x.group||x.id))+(x.id&&x.group?`<small>${esc(x.id)}</small>`:''),esc([x.locality,x.country].filter(v=>v&&v!=='..'&&v!=='nan').join(', ')),esc(x.date||(num(x.date_bp)?ago(x.date_bp):'')),esc(x[key]||'')+(x.match?`<small>${esc(x.match)}</small>`:'')]})),8);
    const cy=car(hc.y_carriers,'y'),cm=car(hc.mt_carriers,'mt');
    if(cy)h+=grp(T('Ancient men on your father’s line','Des hommes anciens sur la lignée de votre père'),cy,num(hc.y_carriers_total)?T(`${fmt(hc.y_carriers_total)} sequenced ancient men share a branch of your Y line. The closest come first.`,`${fmt(hc.y_carriers_total)} hommes anciens séquencés partagent une branche de votre lignée Y. Les plus proches d’abord.`):'');
    if(cm)h+=grp(T('Ancient people on your mother’s line','Des personnes anciennes sur la lignée de votre mère'),cm,hc.mt_match_level?T(`Ancient people who carried mitochondrial group ${hc.mt_match_level}.`,`Des personnes anciennes qui portaient le groupe mitochondrial ${hc.mt_match_level}.`):'');
    return h;
  }

  function secStructure(d){
    const s=obj(d.structure)||{},r=obj(s.roh);let h='';
    if(r){let b=figs([[r.total_mb,T('total in runs','au total'),'Mb'],[r.count,T('runs','segments')],[r.longest_mb,T('longest run','le plus long'),'Mb'],[r.segments_over_5mb,T('runs over 5 Mb','segments de plus de 5 Mb')],[num(r.froh)?pct(r.froh*100):'',T('of your genome','de votre génome')]]);
      const segs=arr(r.segments).filter(x=>x&&x.chr!=null&&num(x.start)&&num(x.end));
      if(segs.length)b+=`<figure class="dna-fig"${fa()}><div class="dna-paint" role="img" aria-label="${esc(T(`${segs.length} runs of homozygosity across your chromosomes`,`${segs.length} segments homozygotes sur vos chromosomes`))}">${mbRows(segs.map(x=>({chr:chrKey(x.chr),a:x.start/1e6,b:x.end/1e6,
        t:tip(`<b>${esc(T('Run of homozygosity','Segment homozygote'))}</b><span>${esc(cap1(chrName(chrKey(x.chr))))}</span><span>${esc(mbText(x.start/1e6,x.end/1e6))}</span><span>${esc(fmt(num(x.mb)?x.mb:(x.end-x.start)/1e6,1)+' Mb')}</span>`)})),'var(--ac)')}</div>
<figcaption class="dna-cap">${esc(T('Chromosomes drawn to scale. Gold marks are stretches where both copies match.','Chromosomes à l’échelle. Les marques dorées sont les portions où les deux copies sont identiques.'))}</figcaption>
${srTable(T('Runs of homozygosity','Segments homozygotes'),[T('Chromosome','Chromosome'),T('Start (Mb)','Début (Mb)'),T('End (Mb)','Fin (Mb)'),T('Length (Mb)','Longueur (Mb)')],segs.map(x=>[chrKey(x.chr),fmt(x.start/1e6,1),fmt(x.end/1e6,1),num(x.mb)?fmt(x.mb,1):'']))}</figure>`;
      if(str(r.interpretation))b+=`<p class="dna-say"${fa()}>${esc(r.interpretation)}</p>`;
      if(str(r.reference))b+=`<p class="dna-cap">${esc(r.reference)}</p>`;
      const u=r.uniparental_isodisomy_screen,ul=arr(u).filter(x=>x&&x.chr!=null);
      if(str(u))b+=`<p class="dna-say"${fa()}>${esc(u)}.</p>`;
      else if(ul.length)b+=`<p class="dna-say"${fa()}>${esc(ul.map(x=>T(`${cap1(chrName(chrKey(x.chr)))} is ${num(x.fraction)?pct(x.fraction*100):''} homozygous${num(x.roh_mb)?` (${fmt(x.roh_mb,1)} Mb)`:''}`,`${cap1(chrName(chrKey(x.chr)))} est homozygote à ${num(x.fraction)?pct(x.fraction*100):''}${num(x.roh_mb)?` (${fmt(x.roh_mb,1)} Mb)`:''}`)).join('. ')+'.')}</p>`;
      h+=grp(T('Where your two copies match','Là où vos deux copies sont identiques'),b,T('Long stretches where the copy from your mother and the copy from your father are identical show how closely your parents were related.','Les longues portions où la copie de votre mère et celle de votre père sont identiques montrent à quel point vos parents étaient apparentés.'))}
    const het=s.heterozygosity,cr=num(s.call_rate)?s.call_rate:(obj(d.meta)||{}).call_rate;let v='';
    if(num(het)||num(cr))v=figs([[num(het)?pct(het<=1?het*100:het,1):'',T('of tested places where your two copies differ','des positions testées où vos deux copies diffèrent')],[num(cr)?rate(cr):'',T('of places read cleanly','des positions lues sans erreur')]]);
    else if(str(het))v=`<p class="dna-say">${esc(het)}</p>`;
    else if(obj(het))v=generic(het);
    if(v)h+=grp(T('How varied you are','Votre diversité'),`<div${fa()}>${v}</div>`);
    const rv=obj(s.rare_variants);
    if(rv&&num(rv.checked)){const ex=arr(rv.examples).filter(x=>x&&x.rsid);
      h+=grp(T('Rare variants','Variants rares'),`<div${fa()}>${figs([[rv.checked,T('places compared','positions comparées')],[rv.rare_lt_0_5pct,T('carry a variant seen in under 0.5% of people','portent un variant vu chez moins de 0,5 % des gens')],[rv.rare_lt_0_1pct_or_singletonish,T('of those, under 0.1%','dont moins de 0,1 %')],[rv.nonref_not_in_1kg_panel,T('not seen in the reference at all','jamais vus dans la référence')]])}</div>`+
        (ex.length?table([T('Marker','Marqueur'),T('Position','Position'),T('Yours','Le vôtre'),T('Seen in','Vu chez')],ex.map(x=>({cells:[esc(x.rsid),esc(T('chr','chr')+' '+x.chr+(num(x.pos)?', '+fmt(x.pos):'')),esc((x.gt||'')+(x.alt?T(`, rare letter ${x.alt}`,`, lettre rare ${x.alt}`):'')),esc(num(x.af_1kg)?(x.af_1kg>0?pct(x.af_1kg*100):T('nobody','personne')):'')]})),6):''))}
    return h;
  }

  const pctOf=t=>{const m=/([\d.]+)\s*(?:st|nd|rd|th)?\s+percentile/i.exec(str(t.result));return num(t.percentile)?t.percentile:m?+m[1]:null};
  function secTraits(d){
    const list=arr(d.traits).filter(tested).filter(t=>!isSpec(t)),by=new Map();
    list.forEach(t=>{const c=t.category||T('Other','Autres');if(!by.has(c))by.set(c,[]);by.get(c).push(t)});
    return[...by].map(([c,ts])=>{const sc=ts.map(t=>({t,p:pctOf(t)})),poly=/polygenic/i.test(c)&&sc.every(x=>x.p!=null);
      return poly?grp(T('Polygenic traits','Caractères polygéniques'),prsList(sc.map(x=>({...x.t,percentile:x.p,source:x.t.basis||x.t.source}))),PRSNOTE()):grp(c,traitList(ts))}).join('');
  }

  function secBlood(d){
    let h='';const bl=arr(d.blood).filter(tested).filter(b=>!isSpec(b)),hl=obj(d.hla)||{};
    if(bl.length)h+=grp(T('Blood groups','Groupes sanguins'),traitList(bl.map(b=>({...b,name:b.system}))));
    const calls=arr(hl.calls).filter(c=>c&&c.locus&&(c.allele1||c.allele2));
    if(calls.length)h+=grp(T('HLA types','Types HLA'),table([T('Gene','Gène'),T('Your two types','Vos deux types')],calls.map(c=>({c:c.confidence||(num(c.posterior)?c.posterior:''),cells:[esc(c.locus),esc([c.allele1,c.allele2].filter(Boolean).join(' / '))]})),20),
      T('The genes your immune system uses to tell self from other.','Les gènes dont votre système immunitaire se sert pour distinguer le soi du non-soi.'));
    const nb=arr(hl.notable_alleles).filter(x=>x&&x.allele),cq=arr(hl.coeliac_dq).filter(str);
    if(nb.length||cq.length)h+=grp(T('HLA types with a known meaning','Types HLA à la signification connue'),traitList(nb.map(x=>({name:x.allele+(x.kind?', '+x.kind:''),result:x.meaning,confidence:x.confidence})))+(cq.length?`<p class="dna-say"${fa()}>${esc(T('Coeliac types: ','Types cœliaques : ')+cq.join(', ')+'.')}</p>`:''));
    return h;
  }

  const gwasRows=list=>list.map(x=>({c:x.confidence,cells:[esc(x.trait||x.mapped_trait||'')+(x.study?`<small>${esc(x.study)}</small>`:''),
    esc([x.rsid,x.risk_allele].filter(Boolean).join('-')+(num(x.copies)?' ×'+x.copies:''))+(x.gene?`<small>${esc(x.gene)}</small>`:''),
    esc(num(x.effect)?(x.effect_type==='OR'?T('odds ratio ','rapport de cotes ')+fmt(x.effect,2):T('effect ','effet ')+fmt(x.effect,3)):'')]}));
  const GWHEAD=()=>[T('Trait','Caractère'),T('Variant you carry','Variant que vous portez'),T('Size','Ampleur')];
  function secHealth(d){
    const he=obj(d.health)||{},gw=obj((obj(d.annotation)||{}).gwas_catalog)||{};let h='';
    const rk=arr(he.risk).filter(tested).filter(r=>!isSpec(r));
    if(rk.length)h+=grp(T('Single markers','Marqueurs isolés'),showAll()+rk.map(r=>{const res=str(r.result),it=str(r.interpretation);
      return disclosure(itemName(r),r.category||'',`${res?`<p${res.length<=44?' class="r"':''}>${esc(res)}</p>`:''}${it&&it!==res?`<p>${esc(it)}</p>`:''}<p class="mu">${gtText(r.genotypes)}</p>${str(r.basis)?`<p class="mu">${esc(r.basis)}</p>`:''}`,r.confidence)}).join(''),
      T('Single variants with a known link to a condition. Each stays closed until you open it.','Des variants isolés liés à une maladie connue. Chacun reste fermé jusqu’à ce que vous l’ouvriez.'));
    const ca=arr(he.carrier).filter(obj);
    if(ca.length)h+=grp(T('ClinVar findings','Résultats ClinVar'),showAll()+ca.map(c=>disclosure(c.condition||c.gene||'',c.gene||'',
      `<p class="r">${esc(cap1(c.status||c.zygosity||''))}</p><p>${esc(c.variant||'')}</p><p class="mu">${esc([c.genotype?T('genotype ','génotype ')+c.genotype:'',str(c.clinvar_significance).replace(/_/g,' '),num(c.review_stars)?T(`${c.review_stars} of 4 review stars`,`${c.review_stars} étoiles de revue sur 4`):''].filter(Boolean).join(', '))}</p>${c.all_conditions&&c.all_conditions!==c.condition?`<p class="mu">${esc(String(c.all_conditions).replace(/\|/g,', '))}</p>`:''}`,c.confidence)).join(''),
      T('Variants listed as disease-causing in the ClinVar database that your file shows you carry.','Des variants classés pathogènes dans la base ClinVar et que votre fichier indique chez vous.'));
    const pr=arr(he.prs).filter(p=>p&&num(p.percentile)&&!isSpec(p));
    if(pr.length)h+=grp(T('Polygenic scores','Scores polygéniques'),prsList(pr),PRSNOTE());
    const top=arr(gw.top).filter(x=>x&&(x.trait||x.mapped_trait)&&!isSpec(x)),bt=Object.entries(obj(gw.carried_by_trait_top60)||{}).filter(([k,v])=>num(v));
    if(top.length||bt.length||num(gw.carried))h+=grp(T('Published associations you carry','Associations publiées que vous portez'),
      `<div${fa()}>${figs([[gw.carried,T('associations carried','associations portées')],[gw.associations_tested,T('could be checked','vérifiables')]])}</div>`+table(GWHEAD(),gwasRows(top),12)+
      (bt.length?`<h4 class="dna-h4">${esc(T('Traits with the most associations','Caractères aux associations les plus nombreuses'))}</h4>${capped('<ul class="dna-tags"','</ul>',bt.map(([k,v])=>`<li${fa()}>${esc(k)}<b>${esc(fmt(v))}</b></li>`),24)}`:''),
      T('Every variant of yours that a published genome-wide study has tied to a trait, strongest first.','Chacun de vos variants qu’une étude pangénomique publiée a relié à un caractère, les plus forts d’abord.'));
    return h?medLine()+h:'';
  }

  const STD=/standard|recommended starting dose|no action|does not provide|not possible/i;
  function secMeds(d){
    const he=obj(d.health)||{},pc=obj(d.pharmcat)||{};let h='';
    const pg=arr(he.pharmacogenomics).filter(p=>p&&p.gene&&!isSpec(p));
    if(pg.length)h+=grp(T('Genes that handle medicines','Les gènes qui traitent les médicaments'),table([T('Gene','Gène'),T('Your type','Votre profil'),T('What it means for medicines','Ce que cela change pour les médicaments')],
      pg.map(p=>({c:p.confidence,cells:[esc(p.gene)+`<small>${esc(p.diplotype||'')}</small>`,esc(p.phenotype||''),esc(Array.isArray(p.drugs)?p.drugs.join(', '):p.drugs||'')]})),30),
      T('Worth showing to a doctor or pharmacist before a new prescription.','À montrer à un médecin ou un pharmacien avant une nouvelle ordonnance.'));
    const calls=arr(pc.calls).filter(c=>c&&c.gene);
    if(calls.length||str(pc.cyp2d6_from_snvs))h+=grp(T('PharmCAT gene results','Résultats PharmCAT par gène'),table([T('Gene','Gène'),T('Your type','Votre profil'),T('Function','Fonction')],
      calls.map(c=>({c:c.confidence,cells:[esc(c.gene),esc(c.diplotype||''),esc([c.phenotype,c.activity_score!=null&&c.activity_score!==''?T('activity score ','score d’activité ')+c.activity_score:''].filter(Boolean).join(', '))]})),30)+
      (str(pc.cyp2d6_from_snvs)?`<p class="dna-say"${fa('low')}>CYP2D6: ${esc(pc.cyp2d6_from_snvs.replace(/\s*\(.*\)\s*$/,''))} ${dots('low')}</p>`:''));
    const recs=arr(pc.recommendations).filter(r=>r&&r.drug&&r.recommendation);
    if(recs.length){const diff=recs.filter(r=>!STD.test(r.recommendation)),same=recs.filter(r=>STD.test(r.recommendation));
      const tb=(list,n)=>table([T('Medicine','Médicament'),T('Guidance','Recommandation')],list.map(r=>({c:r.confidence,cells:[esc(r.drug)+`<small>${esc(r.source||'')}</small>`,esc(r.recommendation)+(r.classification||arr(r.genotypes).length?`<small>${esc([r.classification,arr(r.genotypes).join(', ')].filter(Boolean).join(', '))}</small>`:'')]})),n);
      h+=grp(T('Prescribing guidance for your genes','Recommandations de prescription pour vos gènes'),(diff.length?`<h4 class="dna-h4">${esc(T('Where the guidance differs from the usual','Là où la recommandation diffère de l’habituelle'))}</h4>${tb(diff,10)}`:'')+(same.length?`<h4 class="dna-h4">${esc(T('Where the usual dose applies','Là où la dose habituelle s’applique'))}</h4>${tb(same,4)}`:''),
        T('What the CPIC and DPWG guidelines say for each medicine, given your gene results.','Ce que disent les recommandations CPIC et DPWG pour chaque médicament, d’après vos gènes.'))}
    return h?medLine()+h:'';
  }

  function secMind(d){
    const list=arr(d.mind).filter(obj).filter(m=>!isSpec(m)),sc=list.filter(m=>num(m.percentile)),mk=list.filter(m=>!('percentile'in m)&&tested(m));let h='';
    if(sc.length)h+=grp(T('Polygenic scores','Scores polygéniques'),prsList(sc),PRSNOTE());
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
    if(sc.length)h+=grp(T('Polygenic scores','Scores polygéniques'),prsList(sc.map(x=>({...x,percentile:pctOf(x),confidence:'speculative'}))));
    const gw=arr((obj((obj(d.annotation)||{}).gwas_catalog)||{}).top).filter(x=>x&&(x.trait||x.mapped_trait)&&isSpec(x));
    if(gw.length)h+=grp(T('Published associations','Associations publiées'),table(GWHEAD(),gwasRows(gw),12));
    return h;
  }

  /* ---------- reconstructed ancestors (FamilyDNA/reconstruct, reconstructed.json) ---------- */
  function ahnLabel(n){
    if(!num(n)||n<2)return'';const bits=Math.floor(n).toString(2).slice(1).split('');
    if(T('en','fr')==='fr'){let s='votre '+(bits[0]==='0'?'père':'mère');for(let i=1;i<bits.length;i++)s=(bits[i]==='0'?'le père de ':'la mère de ')+s;return s}
    return'your '+bits.map((b,i)=>(b==='0'?'father':'mother')+(i<bits.length-1?'’s':'')).join(' ')}
  function reconPaint(chs,sm){
    const marks=[],tot={};
    arr(chs).forEach(c=>{if(!c||c.chr==null)return;const k=chrKey(c.chr);arr(c.segments).forEach(s=>{if(!s||!num(s.start_bp)||!num(s.end_bp))return;const lb=s.ancestry||s.pop||s.from||'unassigned',un=/unassigned|unknown/i.test(lb);
      if(!un)tot[lb]=(tot[lb]||0)+(s.end_bp-s.start_bp);
      marks.push({chr:k,a:s.start_bp/1e6,b:s.end_bp/1e6,row:(num(c.copy)?c.copy:num(s.copy)?s.copy:1)-1,fill:un?'var(--ln2)':famVar(lb),
        t:tip(`<b>${un?'':sw(famVar(lb))}${esc(un?T('Not assigned','Non attribué'):lb)}</b><span>${esc(cap1(chrName(k)))}${num(c.copy)?esc(T(', copy ',', copie ')+c.copy):''}</span><span>${esc(mbText(s.start_bp/1e6,s.end_bp/1e6))}</span>`)})})});
    if(!marks.length)return'';
    const two=marks.some(m=>m.row>0),all=Object.values(tot).reduce((a,v)=>a+v,0)||1,parts=Object.entries(tot).map(([label,v])=>({label,v:v/all*100,hex:famHex(label)})).sort((a,b)=>b.v-a.v);
    return`<div class="dna-paint${sm?' sm':''}" role="img" aria-label="${esc(T('Chromosome painting: ','Peinture des chromosomes : ')+parts.map(p=>p.label+' '+pct(p.v)).join(', '))}">${mbRows(marks,'var(--mu)',two?2:1)}</div>${legend(parts)}`;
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
      const par=f&&num(f.ahn)?Math.floor(f.ahn/2):mo&&num(mo.ahn)?Math.floor(mo.ahn/2):0,pl=par===1?T('you','vous'):ahnLabel(par);
      pooled.push(cardBody({name:[f&&f.name||c.father,mo&&mo.name||c.mother].filter(Boolean).join(T(' and ',' et ')),rel:par?(par===1?T('your parents','vos parents'):T(pl+'’s parents','les parents de '+pl))+T(', as a couple',', en couple'):'',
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
        h+=grp(T('Your chromosomes, grandparent by grandparent','Vos chromosomes, grand-parent par grand-parent'),`<figure class="dna-fig"${fa()}><div class="dna-paint" role="img" aria-label="${esc(parts.map(p=>p.label+' '+pct(p.v)).join(', '))}">${mbRows(marks,'var(--mu)',2)}</div>${legend(parts,1)}
<figcaption class="dna-cap">${esc(T('The upper line of each pair is the copy from your father, the lower the copy from your mother.','La ligne du haut de chaque paire est la copie de votre père, celle du bas la copie de votre mère.'))}</figcaption></figure>`,
          T('Which grandparent each stretch of your DNA came from, where it could be told.','De quel grand-parent vient chaque portion de votre ADN, là où cela a pu être établi.'))}}
    /* great-grandparents, where part of one could be recovered */
    const by=arr(rc.beyond).filter(b=>obj(b)&&obj(b.inference)&&num(b.inference.recovered_pct_of_this_ancestor)&&b.inference.recovered_pct_of_this_ancestor>0);
    if(by.length)h+=grp(T('A generation further back','Une génération plus haut'),`<dl class="dna-calc">${by.map(b=>{const inf=b.inference,ap=obj(inf.ancestry_of_recovered_part)||{},ps=partsOf(ap.broad,()=>'').filter(p=>p.v>=.05),col=distinct(ps.map(p=>p.label));ps.forEach(p=>p.hex=col[p.label]);
      const ft=Object.entries(obj(ap.fine_top)||{}).filter(([k,v])=>num(v)&&v>=1).slice(0,4);
      return`<div${fa()}><dt>${esc(b.name||b.id||'')}<small>${esc(cap1(ahnLabel(b.ahn))||(b.child?T('parent of ','parent de ')+b.child:''))}</small></dt><dd>${ps.length?segBar(ps,{thin:1,name:b.name||''}):''}<p><span>${esc(T(`${pct(inf.recovered_pct_of_this_ancestor)} of their genome recovered`,`${pct(inf.recovered_pct_of_this_ancestor)} de son génome retrouvé`))}</span>${ft.map(([k,v])=>`<span>${esc(k)} ${esc(pct(v))}</span>`).join('')}</p></dd></div>`}).join('')}</dl>`);
    if(!h)return'';
    const inp=arr(m.inputs).map(i=>obj(i)?i.name||i.id:i).filter(Boolean);
    return(inp.length?`<p class="dna-note" style="margin-top:14px">${esc(T('Rebuilt from the DNA of ','Reconstitué à partir de l’ADN de ')+inp.join(', ')+'.')}</p>`:'')+h;
  }

  /* ---------- keys this file does not know: nothing is dropped, it lands here ---------- */
  const KNOWN={'':['meta','highlights','ancestry','lineages','structure','traits','health','mind','roots','speculative','blood','hla','archaic','annotation','pharmcat','imputation','methods','caveats','reconstructed'],
    meta:['file','sha256','chip','file_date','snps','call_rate','inferred_sex','generated','sources','pipeline','step_errors','runtime_seconds','name','rows','called','autosomal_called','autosomal_het','heterozygosity','x_het_rate','y_called'],
    ancestry:['calculators','admixture','painting','ancient','neanderthal_pct','neanderthal','pca'],lineages:['y','mt','ancient_carriers'],structure:['roh','heterozygosity','rare_variants','chip','call_rate'],
    health:['pharmacogenomics','carrier','risk','prs'],roots:['ancient_matches','g25_style','haplogroup_ancient_carriers','admixture_dates','selection','y_story','mt_story','fine_scale_limits'],
    archaic:['named_alleles','segments_and_counts','f4_ratio'],annotation:['gwas_catalog','clinvar','imputed_lookups'],hla:['calls','notable_alleles','coeliac_dq','model_snps','snps_supplied'],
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
    if(ms.length)h+=grp(T('How this was made','Comment cela a été fait'),`<ol class="dna-list">${ms.map(x=>`<li>${esc(String(x))}</li>`).join('')}</ol>`);
    if(src.length)h+=grp(T('Sources','Sources'),capped('<ul class="dna-list"','</ul>',src.map(x=>`<li>${esc(String(x))}</li>`),12));
    const rows=[[T('File','Fichier'),m.file],[T('Chip','Puce'),m.chip],[T('File dated','Fichier daté du'),m.file_date],[T('Markers','Marqueurs'),num(m.snps)?fmt(m.snps):null],[T('Call rate','Taux de lecture'),num(m.call_rate)?rate(m.call_rate):null],[T('Sex read from the file','Sexe lu dans le fichier'),m.inferred_sex],[T('Prepared','Préparé le'),m.generated?dateText(m.generated):null]].filter(r=>r[1]);
    if(rows.length)h+=grp(T('The file','Le fichier'),`<dl class="dna-dl">${rows.map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(String(r[1]))}</dd>`).join('')}</dl>`);
    return h;
  }

  /* ---------- the layer ---------- */
  const NAMES={op:['Your genome','Votre génome'],anc:['Ancestry','Ascendance'],ro:['Deep roots','Racines anciennes'],lin:['Lineages','Lignées'],str:['Genome structure','Structure du génome'],tr:['Traits','Caractères'],
    bl:['Blood and immune types','Sang et immunité'],he:['Health','Santé'],rx:['Medicines','Médicaments'],mi:['Mind and behaviour','Esprit et comportement'],rc:['Reconstructed ancestors','Ancêtres reconstitués'],
    sp:['Speculative','Spéculatif'],xx:['More results','Autres résultats'],me:['Methods and sources','Méthodes et sources']};
  const secName=k=>T(NAMES[k][0],NAMES[k][1]);
  let present={};
  let marked='',root=null,opener=null,prevOverflow='',io=null,ro=null,tipEl=null,tipFrom=null,data=null,query='',off=new Set();
  const $=s=>root.querySelector(s);

  function render(d){
    tips=[];pal=[];uid=0;present={};lazy={};pcas=[];
    const a=obj(d.ancestry)||{},chroms=chromList(a.painting);
    const parts={
      anc:()=>secAncestry(d,a,chroms),ro:()=>secRoots(d),lin:()=>secLineages(d),str:()=>secStructure(d),tr:()=>secTraits(d),
      bl:()=>{const h=secBlood(d);return h?medLine()+h:''},he:()=>secHealth(d),rx:()=>secMeds(d),mi:()=>secMind(d),
      rc:()=>obj(d.reconstructed)?secRecon(d.reconstructed):'',sp:()=>{const h=secSpec(d);return h?medLine()+h:''},xx:()=>secMore(d),me:()=>secMethods(d)};
    const LEDE={anc:T('Where your ancestors came from: by region, by calculator, chromosome by chromosome, on the map of peoples, and back to the first farmers.','D’où viennent vos ancêtres : par région, par calculateur, chromosome par chromosome, sur la carte des peuples, et jusqu’aux premiers agriculteurs.'),
      ro:T('The ancient people your DNA sits closest to, era by era, and what your ancestors lived through.','Les peuples anciens dont votre ADN est le plus proche, époque par époque, et ce que vos ancêtres ont traversé.'),
      lin:T('Two lines passed down almost unchanged: the Y chromosome from father to son, and mitochondrial DNA from mother to child.','Deux lignées transmises presque intactes : le chromosome Y de père en fils, et l’ADN mitochondrial de mère en enfant.'),
      str:T('How your two copies of the genome compare with each other, and what is rare in them.','Comment vos deux copies du génome se comparent, et ce qu’elles ont de rare.'),
      tr:T('What your markers say about how you look, taste, sleep and move.','Ce que vos marqueurs disent de votre apparence, de vos goûts, de votre sommeil et de vos mouvements.'),
      bl:T('Your blood groups and the HLA types your immune system runs on.','Vos groupes sanguins et les types HLA sur lesquels repose votre système immunitaire.'),
      he:T('Known markers, ClinVar findings, polygenic scores and every published association you carry.','Marqueurs connus, résultats ClinVar, scores polygéniques et toutes les associations publiées que vous portez.'),
      rx:T('How your genes handle medicines, and what the prescribing guidelines say about it.','Comment vos gènes traitent les médicaments, et ce qu’en disent les recommandations de prescription.'),
      mi:T('Scores and markers that studies have tied to temperament, attention, mood and learning.','Les scores et marqueurs que des études ont reliés au tempérament, à l’attention, à l’humeur et à l’apprentissage.'),
      rc:T('Grandparents who never took a test, rebuilt in part from the DNA their descendants carry.','Des grands-parents jamais testés, reconstitués en partie à partir de l’ADN que portent leurs descendants.'),
      sp:T('Results that rest on thin evidence, kept apart from everything else.','Des résultats qui reposent sur des preuves minces, tenus à l’écart de tout le reste.'),
      xx:T('Other results in your file.','Les autres résultats de votre fichier.'),
      me:T('How these results were produced, and from what.','Comment ces résultats ont été produits, et à partir de quoi.')};
    const body={};Object.keys(parts).forEach(k=>{let h='';try{h=parts[k]()}catch(e){if(typeof console!=='undefined')console.warn('FPDNA: section '+k+' skipped',e)}if(h){body[k]=h;present[k]=1}});
    const open=secOpening(d,chroms);
    const html=open+Object.keys(body).map(k=>`<section class="dna-sec" id="dna-${k}" aria-labelledby="dna-${k}-h"><h2 id="dna-${k}-h" tabindex="-1">${esc(secName(k))}</h2><p class="dna-lede">${esc(LEDE[k])}</p>${body[k]}</section>`).join('');
    const idx=['op'].concat(Object.keys(body));
    return{html,idx};
  }

  function build(d){
    if(!document.getElementById('fp-dna-css')){const st=el('style',{id:'fp-dna-css'});st.textContent=CSS;document.head.appendChild(st)}
    const{html,idx}=render(d);
    let ps=document.getElementById('fp-dna-pal');if(!ps){ps=el('style',{id:'fp-dna-pal'});document.head.appendChild(ps)}ps.textContent=palCSS();
    root=el('div',{id:'fp-dna'});root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label',T('Your genome, private to you','Votre génome, réservé à vous'));
    const lv={high:T('High','Élevée'),medium:T('Medium','Moyenne'),low:T('Low','Faible'),speculative:T('Speculative','Spéculative')};
    root.innerHTML=`<header class="dna-top"><p class="dna-brand">Family: Explained<small>${esc(T('Private to you','Réservé à vous'))}</small></p>
<div class="dna-tools"><label class="dna-q"><span class="dna-sr">${esc(T('Search your findings','Chercher dans vos résultats'))}</span><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.6"/><path d="M10.6 10.6 14 14" stroke-linecap="round"/></svg><input type="search" placeholder="${esc(T('Search findings','Chercher un résultat'))}" autocomplete="off" spellcheck="false"></label>
<div class="dna-cf" role="group" aria-label="${esc(T('Confidence levels shown','Niveaux de confiance affichés'))}">${CONF.slice().reverse().map(k=>`<button type="button" aria-pressed="true" data-cf="${k}" title="${esc(T('Confidence: ','Confiance : ')+confWord(k))}">${dots(k,1)}<span>${esc(lv[k])}</span></button>`).join('')}</div></div>
<button type="button" class="dna-btn dna-print">${esc(T('Save as PDF','Enregistrer en PDF'))}</button><button type="button" class="dna-btn dna-close">${esc(T('Close','Fermer'))}</button></header>
<div class="dna-wrap"><nav class="dna-idx" aria-label="${esc(T('Sections','Sections'))}"><ol>${idx.map(k=>`<li><button type="button" data-go="dna-${k}">${esc(secName(k))}</button></li>`).join('')}</ol></nav>
<main class="dna-main"><p class="dna-count" role="status" hidden></p>${html}<p class="dna-none" hidden>${esc(T('Nothing matches.','Rien ne correspond.'))}</p><p class="dna-end">${esc(T('Only you can open this page. Nothing on it is shared with the rest of the family.','Vous seul pouvez ouvrir cette page. Rien n’y est partagé avec le reste de la famille.'))}</p></main></div>
<div class="dna-tip" role="tooltip" hidden></div>`;
    if(!calm())root.classList.add('dna-anim');
    document.body.appendChild(root);tipEl=$('.dna-tip');
    if(!root.querySelector('[data-c]'))$('.dna-cf').hidden=true;
    /* charts at their real width; the bar's height sets where the index sticks */
    const draw=()=>{if(!root)return;root.style.setProperty('--top',$('.dna-top').offsetHeight+'px');fitLabels();
      $('.dna-q input').placeholder=root.clientWidth<560?T('Search','Chercher'):T('Search findings','Chercher un résultat');
      root.querySelectorAll('[data-pca]').forEach(box=>{const nw=Math.round(box.clientWidth);if(nw&&nw!==box._w){box._w=nw;drawPCA(box,pcas[+box.dataset.pca])}})};
    redraw=draw;draw();
    if('ResizeObserver'in window){ro=new ResizeObserver(draw);ro.observe($('.dna-main'));ro.observe($('.dna-top'))}
    /* the one reveal, and the index following the reader */
    const secs=[...root.querySelectorAll('.dna-sec')];
    if('IntersectionObserver'in window){
      io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{root,threshold:.02});
      secs.forEach((s,i)=>i?io.observe(s):s.classList.add('in'));
    }else secs.forEach(s=>s.classList.add('in'));
    mark('dna-op');
    root.addEventListener('click',onClick);
    let wait=0;$('.dna-q input').addEventListener('input',e=>{query=e.target.value;clearTimeout(wait);wait=setTimeout(applyFilter,120)});
    root.addEventListener('pointerover',onOver);root.addEventListener('pointermove',onMove);root.addEventListener('pointerout',onOut);
    let tick=0;root.addEventListener('scroll',()=>{if(pinned&&tipFrom){const q=tipFrom.getBoundingClientRect();place(q.left+q.width/2,q.bottom)}else hideTip();if(tick)return;tick=requestAnimationFrame(()=>{tick=0;if(!root)return;
      const live=secs.filter(s=>!s.hidden);if(!live.length)return;
      const line=root.clientHeight*.3;let cur=live[0];live.forEach(s=>{if(s.getBoundingClientRect().top<=line)cur=s});
      if(root.scrollTop+root.clientHeight>=root.scrollHeight-4)cur=live[live.length-1];if(cur&&cur.id!==marked)mark(cur.id)})},{passive:true});
    document.addEventListener('keydown',onKey,true);
    prevOverflow=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden';
  }
  let redraw=()=>{};
  function mark(id){marked=id;root.querySelectorAll('.dna-idx button').forEach(b=>{const on=b.dataset.go===id;b.setAttribute('aria-current',on?'true':'false');if(on&&matchMedia('(max-width:860px)').matches){const ol=b.closest('ol');const x=b.offsetLeft-ol.clientWidth/2+b.offsetWidth/2;ol.scrollTo({left:x,behavior:calm()?'auto':'smooth'})}})}
  function go(id){const s=root.querySelector('#'+id);if(!s||s.hidden)return;s.classList.add('in');const h=s.querySelector('h1,h2');s.scrollIntoView({behavior:calm()?'auto':'smooth',block:'start'});if(h)h.focus({preventScroll:true});mark(id)}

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
    const idx=root.querySelectorAll('.dna-idx li');
    root.querySelectorAll('.dna-sec').forEach((s,i)=>{const gs=s.querySelectorAll('.dna-grp');s.hidden=on&&(!gs.length?!!q:![...gs].some(g=>!g.hidden));if(!s.hidden)s.classList.add('in');if(idx[i])idx[i].hidden=s.hidden});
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

  function setOpen(b,open){const p=root.querySelector('#'+b.dataset.show);if(!p)return;p.hidden=!open;b.setAttribute('aria-expanded',String(open));
    if(b.dataset.lbl!=='keep')b.textContent=open?T('Hide','Masquer'):T('Show','Afficher')}
  function onClick(e){
    const b=e.target.closest('button');
    if(b){
      if(b.classList.contains('dna-close'))return close();
      if(b.classList.contains('dna-print')){hideTip();return print()}
      if(b.dataset.go)return go(b.dataset.go);
      if(b.dataset.cf){const k=b.dataset.cf,was=b.getAttribute('aria-pressed')==='true';b.setAttribute('aria-pressed',String(!was));if(was)off.add(k);else off.delete(k);return applyFilter()}
      if('clear'in b.dataset)return clearFilter();
      if(b.dataset.more){unfold(b.dataset.more);if(query.trim()||off.size)applyFilter();return}
      if('all'in b.dataset){const open=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(open));b.textContent=open?T('Close all','Tout fermer'):T('Open all','Tout ouvrir');
        b.closest('.dna-grp').querySelectorAll('.dna-show').forEach(x=>setOpen(x,open));return}
      if(b.dataset.show)return setOpen(b,b.getAttribute('aria-expanded')!=='true');
      if(b.dataset.seg){const s=root.querySelector(`rect[data-rare="${b.dataset.seg}"]`);if(!s)return;hideTip();
        const r=s.getBoundingClientRect();if(r.top<160||r.bottom>innerHeight-60)s.closest('.dna-body').scrollIntoView({behavior:'auto',block:'center'});
        const q=s.getBoundingClientRect();s.classList.add('hi');showTip(+s.dataset.t,q.left+q.width/2,q.bottom,s,true);return}
    }
    const t=tipTarget(e);
    if(t&&e.pointerType!=='mouse'){const r=t.getBoundingClientRect();showTip(+t.dataset.t,e.clientX||r.left+r.width/2,e.clientY||r.bottom,t);return}
    if(!t)hideTip();
  }

  /* ---------- keys and focus ---------- */
  function onKey(e){
    if(!root)return;
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(hideTip())return;if(query.trim()||off.size)return clearFilter();close();return}
    if(e.key==='/'&&!/^(INPUT|TEXTAREA)$/.test((document.activeElement||{}).tagName||'')){e.preventDefault();$('.dna-q input').focus();return}
    if(e.key==='Tab'){
      const f=[...root.querySelectorAll('button:not([disabled]),input,a[href],[tabindex]:not([tabindex="-1"])')].filter(x=>x.getClientRects().length&&!x.closest('[hidden]'));
      if(!f.length)return;const i=f.indexOf(document.activeElement);
      if(!root.contains(document.activeElement)||(e.shiftKey?i<=0:i===f.length-1)){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}
    }
  }
  function close(){
    if(!root)return;document.removeEventListener('keydown',onKey,true);
    if(io)io.disconnect();if(ro)ro.disconnect();io=ro=null;
    root.remove();root=null;tipEl=null;tips=[];lazy={};pcas=[];data=null;query='';off=new Set();redraw=()=>{};document.documentElement.style.overflow=prevOverflow;
    const o=opener;opener=null;if(o&&o.isConnected&&o.focus)o.focus();
  }
  function open(d){
    if(!obj(d))return;
    if(root){const o=opener;close();opener=o}else opener=document.activeElement;
    data=d;build(d);
    const st=typeof FPStore!=='undefined'?FPStore:null;if(st)try{st.set('fp.dna.seen',String(Date.now()))}catch(e){}
    $('.dna-close').focus();
  }
  return{open,close};
})();
