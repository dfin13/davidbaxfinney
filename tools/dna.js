/* David's own DNA: a private, full-screen atlas of one genome. FPDNA.open(data) takes the
   decrypted me_dna.json and draws whatever sections it holds; anything missing is skipped.
   Needs el, esc, T and (optionally) FPStore and P from the page. Charts are inline SVG or plain
   HTML drawn here, each with a text alternative for screen readers. */
const FPDNA=(()=>{
  /* ---------- colour: the family palette, a calm set for anything else, a day version of each ---------- */
  const FAM=[
    [/malagas|madagas/i,'#e062cb'],
    [/south ?east asia|austrones|indonesi|malay|borneo|philippin|east asia/i,'#35d0c0'],
    [/india|south asia|gujarat|tamil|dravid/i,'#ff8447'],
    [/africa|bantu|yoruba|mbuti|nilo|sub-?saharan/i,'#c078ff'],
    [/scot|orcad/i,'#ff9ab8'],
    [/irish|ireland/i,'#3ddc97'],
    [/english|british|anglo|cornish|welsh/i,'#ff7391'],
    [/flemish|flanders|belgi|dutch|netherl/i,'#8fd0ff'],
    [/german|austria|swiss/i,'#b79cff'],
    [/slovak|carpath|czech|hungar|polish|ukrain|rusyn/i,'#f0ab45'],
    [/french|france|breton|occitan|gascon/i,'#5b93ff'],
    [/^other$|unassigned|unknown/i,'#8794b3']];
  const EXTRA=['#7aa6c2','#c9a46a','#8fbf8a','#c48aa8','#9b93d6','#d4c07a','#6fbfb6','#c9876f','#a3a9bd','#b5c98a'];
  const ANCIENT={WHG:'#5fb3a1',EEF:'#d9a65b',Steppe:'#a08fd8'};
  const NONEURO=/malagas|madagas|south ?east asia|austrones|east asia|india|south asia|africa|bantu|yoruba|sub-?saharan|native americ|papuan|oceania|siberia|amerind/i;
  const hashIdx=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h%EXTRA.length};
  const famHex=label=>{const f=FAM.find(f=>f[0].test(label));return f?f[1]:EXTRA[hashIdx(label)]};
  let pal=[];                                       /* hex values in use; each becomes --pk{i} */
  const cv=hex=>{let i=pal.indexOf(hex);if(i<0){i=pal.length;pal.push(hex)}return`var(--pk${i})`};
  const ctv=hex=>{cv(hex);return`var(--pt${pal.indexOf(hex)})`}; /* text set inside that colour */
  const famVar=label=>cv(famHex(label));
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
  const has=v=>Array.isArray(v)?v.length>0:obj(v)?Object.keys(v).length>0:v!=null&&v!=='';
  const loc=()=>T('en-GB','fr-FR');
  const fmt=(v,d)=>Number(v).toLocaleString(loc(),{maximumFractionDigits:d==null?0:d,minimumFractionDigits:0});
  const rate=v=>pct(v>1?v:v*100,1);
  const pct=(v,d)=>(d!=null?fmt(v,d):v>=10?fmt(v,0):v>=.1?fmt(v,1):fmt(v,2))+(T('%',' %'));
  const ord=n=>{n=Math.round(n);if(T('en','fr')==='fr')return n===1?'1er':n+'e';const s=n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th';return n+s};
  function ago(y){if(!num(y))return'';const r=y>=10000?Math.round(y/1000)*1000:y>=1000?Math.round(y/100)*100:Math.max(50,Math.round(y/50)*50);
    return T(`about ${fmt(r)} years ago`,`il y a environ ${fmt(r)} ans`)}
  const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
  const confLevel=c=>{if(num(c))return c>=.75||c>=75?3:c>=.45&&c<1||c>=45?2:1;const s=String(c||'').toLowerCase();
    return/high|strong|élev/.test(s)?3:/med|moder|moy/.test(s)?2:/low|weak|faible/.test(s)?1:0};
  function dots(c){const n=confLevel(c);if(!n)return'';const w=[T('low','faible'),T('medium','moyenne'),T('high','élevée')][n-1];
    return`<span class="dna-conf" role="img" aria-label="${esc(T('Confidence: ','Confiance : ')+w)}" title="${esc(T('Confidence: ','Confiance : ')+w)}">${[1,2,3].map(i=>`<i${i<=n?' class="on"':''}></i>`).join('')}</span>`}
  const SENS=/apoe|alzheim|brca|cancer|tumou?r|lynch|huntington|parkinson|dementia|disease|maladie|diabet|coronary|heart|cardi|stroke|thromb|clot|factor v|prothrombin|risk|schizo|bipolar|depress|als\b|sclerosis/i;
  let uid=0;const nid=p=>'dna-'+p+(++uid);

  /* tooltips: one floating panel, filled from this list by data-t */
  let tips=[];
  const tip=html=>{tips.push(html);return tips.length-1};
  const sw=hexOrVar=>`<i class="dna-sw" style="background:${hexOrVar}"></i>`;

  /* ---------- styles ---------- */
  const CSS=`#fp-dna{--g:#060913;--s:#0d1526;--s2:#111b30;--ln:#1a2640;--ln2:#26365a;--tx:#eef1f8;--mu:#9ba7c0;--ac:#e9bd5b;--acs:rgba(233,189,91,.16);
position:fixed;inset:0;z-index:92;overflow-y:auto;overflow-x:hidden;background:var(--g);color:var(--tx);font:16px/1.6 Geist,system-ui,sans-serif;color-scheme:dark;overscroll-behavior:contain;-webkit-text-size-adjust:100%;scroll-padding-top:72px}
html[data-theme="day"] #fp-dna{--g:#F6F7F4;--s:#FFFFFF;--s2:#ECEFEB;--ln:#D5DBD8;--ln2:#BCC5C2;--tx:#14233B;--mu:#55677A;--ac:#B8862B;--acs:rgba(184,134,43,.13);color-scheme:light}
#fp-dna *{box-sizing:border-box}
#fp-dna :focus-visible{outline:2px solid var(--ac);outline-offset:3px;border-radius:3px}
#fp-dna p{margin:0 0 12px}
#fp-dna .dna-sr{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0}
#fp-dna button{font:inherit;color:inherit;cursor:pointer}
#fp-dna .dna-btn{font-size:14px;line-height:1;color:var(--tx);background:transparent;border:1px solid var(--ln2);border-radius:999px;padding:9px 16px;min-height:38px}
#fp-dna .dna-btn:hover{border-color:var(--mu);background:var(--s)}
#fp-dna .dna-link{background:none;border:0;padding:4px 0;color:var(--mu);font-size:14px;text-decoration:underline;text-decoration-color:var(--ln2);text-underline-offset:4px}
#fp-dna .dna-link:hover{color:var(--tx);text-decoration-color:var(--tx)}

/* top bar */
#fp-dna .dna-top{position:sticky;top:0;z-index:4;display:flex;align-items:center;gap:10px;padding:12px 24px;background:var(--g);border-bottom:1px solid var(--ln)}
#fp-dna .dna-brand{font:500 17px/1.2 Fraunces,Georgia,serif;margin:0 auto 0 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#fp-dna .dna-brand small{font:400 13px Geist,system-ui,sans-serif;color:var(--mu);margin-left:10px}
#fp-dna .dna-brand small::before{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--ac);margin-right:7px;vertical-align:1px}

/* frame: index and page */
#fp-dna .dna-wrap{display:grid;grid-template-columns:184px minmax(0,1fr);gap:64px;max-width:1140px;margin:0 auto;padding:0 32px 120px}
#fp-dna .dna-idx{position:sticky;top:64px;align-self:start;padding-top:80px}
#fp-dna .dna-idx ol{list-style:none;margin:0;padding:0;border-left:1px solid var(--ln)}
#fp-dna .dna-idx button{display:block;width:100%;text-align:left;background:none;border:0;border-left:2px solid transparent;margin-left:-1px;color:var(--mu);font-size:14px;line-height:1.35;padding:7px 0 7px 16px}
#fp-dna .dna-idx button:hover{color:var(--tx)}
#fp-dna .dna-idx button[aria-current="true"]{color:var(--tx);border-left-color:var(--ac)}
#fp-dna .dna-main{min-width:0;max-width:760px}

/* sections */
#fp-dna .dna-sec{padding:88px 0 8px}
#fp-dna .dna-sec+.dna-sec{border-top:1px solid var(--ln);margin-top:72px}
#fp-dna h2{font:350 clamp(34px,5.4vw,48px)/1.08 Fraunces,Georgia,serif;letter-spacing:-.015em;margin:0 0 14px;font-variation-settings:'opsz' 96}
#fp-dna h2:focus{outline:none}
#fp-dna h3{font:450 22px/1.25 Fraunces,Georgia,serif;margin:64px 0 8px;letter-spacing:-.005em}
#fp-dna h4{font:600 15px/1.35 Geist,system-ui,sans-serif;margin:0}
#fp-dna .dna-lede{color:var(--mu);font-size:18px;line-height:1.55;max-width:56ch;margin:0}
#fp-dna .dna-note{color:var(--mu);font-size:14.5px;max-width:62ch}
#fp-dna .dna-fig{margin:22px 0 0;position:relative}
#fp-dna .dna-cap{color:var(--mu);font-size:13.5px;margin:12px 0 0;max-width:62ch}

/* opening */
#fp-dna .dna-hero{padding-top:80px}
#fp-dna .dna-who{color:var(--mu);font-size:15px;margin:0 0 4px;letter-spacing:.01em}
#fp-dna h1{font:300 clamp(56px,11vw,112px)/.92 Fraunces,Georgia,serif;letter-spacing:-.035em;margin:0;font-variation-settings:'opsz' 144}
#fp-dna .dna-karyo{display:block;height:116px;width:100%;margin:44px 0 0}
#fp-dna .dna-stat{display:grid;grid-template-columns:auto 1fr;gap:6px 22px;align-items:baseline;margin:28px 0 0;padding-top:22px;border-top:1px solid var(--ln)}
#fp-dna .dna-stat b{font:600 clamp(40px,6.4vw,60px)/1 Geist,system-ui,sans-serif;letter-spacing:-.03em}
#fp-dna .dna-stat span{color:var(--mu);max-width:34ch;font-size:16px;line-height:1.45}
#fp-dna .dna-meta{color:var(--mu);font-size:13.5px;margin:18px 0 0}
#fp-dna .dna-hl{list-style:none;counter-reset:hl;margin:18px 0 0;padding:0}
#fp-dna .dna-hl li{display:grid;grid-template-columns:52px minmax(0,1fr);padding:22px 0 18px;border-top:1px solid var(--ln)}
#fp-dna .dna-hl li::before{content:counter(hl);counter-increment:hl;font:300 38px/1 Fraunces,Georgia,serif;color:var(--ac);font-variant-numeric:oldstyle-nums;margin-top:-4px}
#fp-dna .dna-hl h4{font:450 20px/1.3 Fraunces,Georgia,serif;margin:0 0 4px}
#fp-dna .dna-hl p{color:var(--mu);margin:0 0 4px;max-width:58ch}

/* segmented bars and legends */
#fp-dna .dna-seg{display:flex;gap:2px;height:28px;width:100%}
#fp-dna .dna-seg>span{flex:1 1 0;min-width:2px;border-radius:4px;display:flex;align-items:center;padding:0;font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;font-variant-numeric:tabular-nums}
#fp-dna .dna-seg em{font-style:normal;padding:0 8px}
#fp-dna .dna-seg>span.nolab em{visibility:hidden}
#fp-dna .dna-leg b[hidden]{display:none}
#fp-dna .dna-seg.thin{height:10px}
#fp-dna .dna-seg.thin>span{border-radius:3px;padding:0}
#fp-dna .dna-seglab{font-size:13.5px;color:var(--mu);margin:22px 0 8px}
#fp-dna .dna-leg{display:flex;flex-wrap:wrap;gap:6px 20px;list-style:none;padding:0;margin:12px 0 0;font-size:13.5px;color:var(--mu)}
#fp-dna .dna-leg b{color:var(--tx);font-weight:500;font-variant-numeric:tabular-nums;margin-left:5px}
#fp-dna .dna-sw{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:7px;vertical-align:-1px;flex:none}
#fp-dna .dna-calc{display:grid;grid-template-columns:148px minmax(0,1fr);gap:6px 20px;align-items:center;margin:22px 0 0}
#fp-dna .dna-calc dt{font-size:14px;line-height:1.3}
#fp-dna .dna-calc dt small{display:block;color:var(--mu);font-size:12.5px}
#fp-dna .dna-calc dd{margin:0;padding:10px 0}
#fp-dna .dna-calc dd p{font-size:12.5px;color:var(--mu);margin:7px 0 0;line-height:1.4}

/* painting */
#fp-dna .dna-paint{display:grid;grid-template-columns:22px minmax(0,1fr);column-gap:10px;row-gap:9px;align-items:center}
#fp-dna .dna-paint .n{font-size:11.5px;color:var(--mu);text-align:right;font-variant-numeric:tabular-nums;line-height:1}
#fp-dna .dna-body{position:relative;height:13px;border-radius:7px;background:var(--s2)}
#fp-dna .dna-body>svg{display:block;width:100%;height:100%;border-radius:7px;overflow:hidden}
#fp-dna .dna-body rect[data-t]{cursor:crosshair}
#fp-dna .dna-body rect.hi{stroke:var(--tx);stroke-width:2px;vector-effect:non-scaling-stroke}
#fp-dna .dna-pin{position:absolute;top:-6px;width:0;height:25px;border-left:1.5px solid var(--tx);pointer-events:none}
#fp-dna .dna-pin b{position:absolute;left:3px;top:-9px;font-size:10.5px;font-weight:600;line-height:1;color:var(--tx);font-variant-numeric:tabular-nums}
#fp-dna .dna-rare{list-style:none;padding:0;margin:20px 0 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:2px 24px}
#fp-dna .dna-rare button{display:grid;grid-template-columns:22px minmax(0,1fr);gap:8px;width:100%;text-align:left;background:none;border:0;border-top:1px solid var(--ln);padding:10px 0;font-size:14px;line-height:1.4}
#fp-dna .dna-rare button:hover .t{text-decoration:underline;text-underline-offset:3px}
#fp-dna .dna-rare .k{font-weight:600;font-size:12.5px;color:var(--mu);font-variant-numeric:tabular-nums;padding-top:1px}
#fp-dna .dna-rare small{display:block;color:var(--mu);font-size:12.5px}

/* pca, ancient, neanderthal */
#fp-dna .dna-pca{width:100%;position:relative}
#fp-dna .dna-pca svg{display:block;width:100%;height:auto;overflow:visible}
#fp-dna .dna-pca text{font:12px Geist,system-ui,sans-serif;fill:var(--mu)}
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

/* lineages */
#fp-dna .dna-lin{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:8px}
#fp-dna .dna-lin h3{margin-top:48px}
#fp-dna .dna-hg{font:350 34px/1.1 Fraunces,Georgia,serif;letter-spacing:-.01em;margin:2px 0 18px}
#fp-dna .dna-tl{list-style:none;margin:0;padding:0;position:relative}
#fp-dna .dna-tl li{position:relative;padding:0 0 15px 26px}
#fp-dna .dna-tl li::before{content:'';position:absolute;left:5px;top:8px;bottom:-8px;width:1px;background:var(--mu);opacity:.45}
#fp-dna .dna-tl li:last-child::before{display:none}
#fp-dna .dna-tl li::after{content:'';position:absolute;left:1px;top:6px;width:9px;height:9px;border-radius:50%;background:var(--g);border:1.5px solid var(--mu)}
#fp-dna .dna-tl li.me::after{left:-2px;top:3px;width:15px;height:15px;background:var(--ac);border:3px solid var(--g);box-shadow:0 0 0 1.5px var(--ac)}
#fp-dna .dna-tl .nm{font-weight:600;font-size:15px}
#fp-dna .dna-tl .snp{color:var(--mu);font-size:12.5px;margin-left:8px}
#fp-dna .dna-tl .age{display:block;color:var(--mu);font-size:13px;line-height:1.35}
#fp-dna .dna-tl li.me .nm{font:500 18px/1.3 Fraunces,Georgia,serif}
#fp-dna .dna-tl li.me .age{color:var(--tx)}

/* structure */
#fp-dna .dna-figs{display:flex;flex-wrap:wrap;gap:16px 44px;margin:28px 0 26px;padding:0}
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
#fp-dna .dna-conf i{width:6px;height:6px;border-radius:50%;border:1px solid var(--mu);opacity:.7}
#fp-dna .dna-conf i.on{background:var(--mu);opacity:1}
#fp-dna .dna-gt{font-size:13.5px;color:var(--mu);margin:8px 0 0;padding:10px 12px;background:var(--s);border-radius:6px}
#fp-dna .dna-gt code{font:inherit;color:var(--tx);font-variant-numeric:tabular-nums;margin-right:14px;white-space:nowrap}
#fp-dna .dna-gt p{margin:6px 0 0}
#fp-dna .dna-tgl{background:none;border:0;padding:2px 0;font-size:12.5px;color:var(--mu);text-decoration:underline;text-decoration-color:var(--ln2);text-underline-offset:3px;flex:none}
#fp-dna .dna-tgl:hover{color:var(--tx)}

/* health */
#fp-dna .dna-warn{margin:32px 0 0;padding:18px 20px;border:1px solid var(--ln2);border-radius:8px;background:var(--s);display:grid;grid-template-columns:22px minmax(0,1fr);gap:12px;max-width:640px}
#fp-dna .dna-warn svg{width:20px;height:20px;margin-top:2px;stroke:var(--ac);fill:none;stroke-width:1.6}
#fp-dna .dna-warn p{margin:0;font-size:15px}
#fp-dna .dna-warn p+p{color:var(--mu);font-size:14px;margin-top:6px}
#fp-dna .dna-tbl{width:100%;border-collapse:collapse;margin-top:14px;font-size:14.5px}
#fp-dna .dna-tbl th{text-align:left;font-weight:500;font-size:12.5px;color:var(--mu);padding:0 14px 8px 0;border-bottom:1px solid var(--ln2)}
#fp-dna .dna-tbl td{vertical-align:top;padding:12px 14px 12px 0;border-bottom:1px solid var(--ln);line-height:1.45}
#fp-dna .dna-tbl td:first-child b{display:block;font-weight:600}
#fp-dna .dna-tbl td small{color:var(--mu);font-size:12.5px;font-variant-numeric:tabular-nums}
#fp-dna .dna-tbl td.mu{color:var(--mu)}
#fp-dna .dna-disc{border-top:1px solid var(--ln);padding:12px 0}
#fp-dna .dna-dh{display:flex;align-items:center;gap:12px;min-height:36px}
#fp-dna .dna-dh h4{flex:1}
#fp-dna .dna-dh h4 small{display:block;font-weight:400;color:var(--mu);font-size:12.5px}
#fp-dna .dna-show{font-size:13px;color:var(--tx);background:transparent;border:1px solid var(--ln2);border-radius:999px;padding:6px 14px;min-height:32px}
#fp-dna .dna-show:hover{border-color:var(--mu)}
#fp-dna .dna-dbody{padding:8px 0 4px;font-size:15px;max-width:62ch}
#fp-dna .dna-dbody .r{font:450 20px/1.3 Fraunces,Georgia,serif;margin:0 0 6px}
#fp-dna .dna-dbody .mu{color:var(--mu);font-size:14px}
#fp-dna .dna-prs{list-style:none;margin:8px 0 0;padding:0}
#fp-dna .dna-prs>li{border-top:1px solid var(--ln);padding:14px 0 10px}
#fp-dna .dna-pp{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:4px 28px;align-items:center}
#fp-dna .dna-pp h4 small{display:block;font-weight:400;color:var(--mu);font-size:12.5px;margin-top:2px}
#fp-dna .dna-track{position:relative;height:34px}
#fp-dna .dna-track .ln{position:absolute;left:0;right:0;top:11px;height:1px;background:var(--ln2)}
#fp-dna .dna-track .mid{position:absolute;top:5px;height:13px;background:var(--s2);border-radius:2px}
#fp-dna .dna-track .tk{position:absolute;top:22px;font-size:11px;color:var(--mu);transform:translateX(-50%);font-variant-numeric:tabular-nums;line-height:1}
#fp-dna .dna-track .dot{position:absolute;top:5px;width:13px;height:13px;margin-left:-6.5px;border-radius:50%;background:var(--ac);box-shadow:0 0 0 2px var(--g)}
#fp-dna .dna-track .val{position:absolute;top:-14px;transform:translateX(-50%);font-size:12px;font-weight:600;white-space:nowrap;line-height:1}
#fp-dna .dna-prs p{margin:4px 0 0;font-size:13.5px;color:var(--mu);max-width:64ch}

/* methods */
#fp-dna .dna-list{margin:10px 0 0;padding:0 0 0 20px;max-width:64ch;color:var(--tx)}
#fp-dna .dna-list li{margin:0 0 8px;padding-left:4px}
#fp-dna .dna-list li::marker{color:var(--mu)}
#fp-dna .dna-dl{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:6px 24px;margin:28px 0 0;font-size:14px}
#fp-dna .dna-dl dt{color:var(--mu)}
#fp-dna .dna-dl dd{margin:0;overflow-wrap:anywhere}
#fp-dna .dna-end{margin:80px 0 0;color:var(--mu);font-size:13px}

/* tooltip */
#fp-dna .dna-tip{position:fixed;z-index:6;max-width:260px;padding:10px 12px;background:var(--s);color:var(--tx);border:1px solid var(--ln2);border-radius:8px;font-size:13px;line-height:1.45;pointer-events:none;box-shadow:0 6px 24px rgba(0,0,0,.28)}
#fp-dna .dna-tip[hidden]{display:none}
#fp-dna .dna-tip b{font-weight:600}
#fp-dna .dna-tip span{color:var(--mu);display:block}

/* the one reveal */
#fp-dna.dna-anim .dna-sec{transition:opacity .9s ease,transform .9s cubic-bezier(.2,.7,.2,1)}
#fp-dna.dna-anim .dna-sec:not(.in){opacity:0;transform:translateY(16px)}

@media(max-width:860px){
#fp-dna .dna-wrap{display:block;padding:0 16px 96px}
#fp-dna .dna-top{padding:10px 16px}
#fp-dna .dna-idx{position:sticky;top:59px;z-index:3;padding:0;margin:0 -16px;background:var(--g);border-bottom:1px solid var(--ln)}
#fp-dna .dna-idx ol{display:flex;gap:4px;overflow-x:auto;border:0;padding:0 12px;scrollbar-width:none}
#fp-dna .dna-idx ol::-webkit-scrollbar{display:none}
#fp-dna .dna-idx button{white-space:nowrap;border-left:0;border-bottom:2px solid transparent;margin:0;padding:12px 8px 10px}
#fp-dna .dna-idx button[aria-current="true"]{border-bottom-color:var(--ac)}
#fp-dna{scroll-padding-top:112px}
#fp-dna .dna-sec{padding-top:56px}#fp-dna .dna-sec+.dna-sec{margin-top:56px}
#fp-dna .dna-hero{padding-top:44px}
#fp-dna h3{margin-top:48px}
#fp-dna .dna-lin,#fp-dna .dna-traits{grid-template-columns:1fr}
#fp-dna .dna-lin{gap:0}
#fp-dna .dna-pp{grid-template-columns:1fr}
#fp-dna .dna-pp .dna-track{margin-top:16px}}
@media(max-width:560px){
#fp-dna .dna-brand small{display:none}
#fp-dna .dna-print{display:none}
#fp-dna .dna-calc{grid-template-columns:1fr;gap:0}
#fp-dna .dna-calc dd{padding:6px 0 14px}
#fp-dna .dna-stat{grid-template-columns:1fr}
#fp-dna .dna-nean{grid-template-columns:1fr}
#fp-dna .dna-karyo{height:88px;margin-top:32px}
#fp-dna .dna-hl li{grid-template-columns:38px minmax(0,1fr)}
#fp-dna .dna-hl li::before{font-size:30px}
#fp-dna .dna-paint{row-gap:8px;column-gap:8px;grid-template-columns:18px minmax(0,1fr)}
#fp-dna .dna-tbl thead{display:none}
#fp-dna .dna-tbl tr{display:block;border-bottom:1px solid var(--ln);padding:12px 0}
#fp-dna .dna-tbl td{display:block;border:0;padding:2px 0}
#fp-dna .dna-tbl td.cf{padding-top:6px}}
@media(pointer:coarse){#fp-dna .dna-btn{min-height:44px}#fp-dna .dna-show{min-height:40px}#fp-dna .dna-tgl{padding:8px 0}}
@media(prefers-reduced-motion:reduce){#fp-dna.dna-anim .dna-sec{transition:none;opacity:1;transform:none}}
@media print{
html,body{overflow:visible!important;height:auto!important;background:#fff!important}
body>*:not(#fp-dna){display:none!important}
#fp-dna{position:static;inset:auto;overflow:visible;background:#fff;color:#14233B;--g:#FFFFFF;--s:#F4F6F3;--s2:#ECEFEB;--ln:#D5DBD8;--ln2:#BCC5C2;--tx:#14233B;--mu:#55677A;--ac:#B8862B;color-scheme:light;font-size:11pt}
#fp-dna .dna-top,#fp-dna .dna-idx,#fp-dna .dna-tip,#fp-dna .dna-show,#fp-dna .dna-tgl,#fp-dna .dna-hl .dna-link{display:none!important}
#fp-dna .dna-wrap{display:block;padding:0;max-width:none}
#fp-dna .dna-main{max-width:none}
#fp-dna .dna-sec{opacity:1!important;transform:none!important;padding-top:28px}
#fp-dna .dna-sec+.dna-sec{break-before:page;margin-top:0;border:0}
#fp-dna .dna-fig,#fp-dna .dna-disc,#fp-dna .dna-traits li,#fp-dna .dna-prs li,#fp-dna .dna-tl li,#fp-dna tr{break-inside:avoid}
#fp-dna h2,#fp-dna h3{break-after:avoid}
#fp-dna *{-webkit-print-color-adjust:exact;print-color-adjust:exact}}`;

  /* ---------- building blocks ---------- */
  /* one whole split into parts: [{label,v,hex}] */
  function segBar(parts,opts){
    opts=opts||{};const tot=parts.reduce((a,p)=>a+p.v,0)||1;
    const name=opts.name||'';
    const aria=name+': '+parts.map(p=>p.label+' '+pct(p.v)).join(', ');
    const spans=parts.map(p=>{
      const share=p.v/tot*100,inside=!opts.thin&&share>=(opts.minLabel||8);
      const t=tip(`<b>${sw(cv(p.hex))}${esc(p.label)}</b><span>${esc(pct(p.v))}${opts.what?' '+esc(opts.what):''}</span>`);
      return`<span data-t="${t}" style="flex-grow:${share.toFixed(3)};background:${cv(p.hex)};color:${ctv(p.hex)}">${inside?`<em>${esc(pct(p.v))}</em>`:''}</span>`}).join('');
    return`<div class="dna-seg${opts.thin?' thin':''}" role="img" aria-label="${esc(aria)}">${spans}</div>`;
  }
  function legend(parts){
    return`<ul class="dna-leg" aria-hidden="true">${parts.map(p=>`<li>${sw(cv(p.hex))}${esc(p.label)}<b>${esc(pct(p.v))}</b></li>`).join('')}</ul>`;
  }
  /* a share is printed inside its block only where it fits; otherwise the legend carries it */
  function fitLabels(){
    if(!root)return;
    root.querySelectorAll('.dna-seg:not(.thin)').forEach(bar=>{const leg=bar.nextElementSibling&&bar.nextElementSibling.classList.contains('dna-leg')?bar.nextElementSibling:null;
      [...bar.children].forEach((sp,i)=>{const em=sp.querySelector('em'),b=leg&&leg.children[i]?leg.children[i].querySelector('b'):null;
        let fits=false;if(em){sp.classList.remove('nolab');fits=em.offsetWidth+14<=sp.clientWidth;sp.classList.toggle('nolab',!fits)}
        if(b)b.hidden=fits})});
  }
  const partsOf=(o,hexFn)=>Object.entries(obj(o)||{}).filter(([k,v])=>num(+v)&&+v>0).map(([k,v])=>({label:k,v:+v,hex:hexFn(k)})).sort((a,b)=>b.v-a.v);
  const srTable=(cap,head,rows)=>`<div class="dna-sr"><table><caption>${esc(cap)}</caption><thead><tr>${head.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>i?`<td>${esc(c)}</td>`:`<th scope="row">${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  function disclosure(title,sub,body){
    const id=nid('d');
    return`<div class="dna-disc"><div class="dna-dh"><h4>${esc(title)}${sub?`<small>${esc(sub)}</small>`:''}</h4><button type="button" class="dna-show" aria-expanded="false" aria-controls="${id}" data-show="${id}">${esc(T('Show','Afficher'))}</button></div><div class="dna-dbody" id="${id}" hidden>${body}</div></div>`;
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
  const chrName=k=>k==='X'?T('the X chromosome','le chromosome X'):T('chromosome '+k,'chromosome '+k);
  const posText=(s,a,b)=>{
    let t=T(`${fmt(a,1)} to ${fmt(b,1)} cM`,`de ${fmt(a,1)} à ${fmt(b,1)} cM`);
    if(num(s.start_bp)&&num(s.end_bp)&&s.end_bp>s.start_bp)t+=T(`, ${fmt(s.start_bp/1e6,1)} to ${fmt(s.end_bp/1e6,1)} Mb`,`, de ${fmt(s.start_bp/1e6,1)} à ${fmt(s.end_bp/1e6,1)} Mb`);
    return t};
  /* the karyotype in miniature: 23 columns, the opening's signature */
  function karyoMini(chroms){
    if(!chroms.length)return'';
    const max=Math.max(...chroms.map(cmLen)),W=10,G=7,H=100;let defs='',body='';
    chroms.forEach((c,i)=>{const x=i*(W+G),L=cmLen(c),h=L/max*H,y=H-h,id=nid('k');
      defs+=`<clipPath id="${id}"><rect x="${x}" y="${y.toFixed(2)}" width="${W}" height="${h.toFixed(2)}" rx="5"/></clipPath>`;
      body+=`<g clip-path="url(#${id})"><rect x="${x}" y="${y.toFixed(2)}" width="${W}" height="${h.toFixed(2)}" fill="var(--s2)"/>`;
      arr(c.segments).forEach(s=>{const r=segCM(c,s);if(!r)return;body+=`<rect x="${x}" y="${(y+r[0]/max*H).toFixed(2)}" width="${W}" height="${Math.max(.3,(r[1]-r[0])/max*H).toFixed(2)}" fill="${famVar(s.pop||'')}"/>`});
      arr(c.segments).forEach((s,j)=>{const r=segCM(c,s);if(!r||!j)return;body+=`<rect x="${x}" y="${(y+r[0]/max*H-.5).toFixed(2)}" width="${W}" height="1" fill="var(--g)"/>`});
      body+='</g>'});
    const w=chroms.length*(W+G)-G;
    return`<svg class="dna-karyo" viewBox="0 -2 ${w} ${H+2}" preserveAspectRatio="xMinYMax meet" aria-hidden="true" focusable="false"><defs>${defs}</defs>${body}</svg>`;
  }
  /* painting rows: one rounded bar per chromosome, to scale by cM */
  function painting(chroms){
    const max=Math.max(...chroms.map(cmLen)),rare=[],tot={};
    const rows=chroms.map(c=>{
      const k=chrKey(c.chr),L=cmLen(c);let rects='',gaps='',pins='';
      arr(c.segments).forEach((s,j)=>{const r=segCM(c,s);if(!r||r[1]<=r[0])return;const pop=s.pop||T('Unassigned','Non attribué'),len=r[1]-r[0];
        tot[pop]=(tot[pop]||0)+len;
        let rid='';if(NONEURO.test(pop)){rare.push({k,pop,a:r[0],b:r[1],s});rid=` data-rare="${rare.length}"`}
        const t=tip(`<b>${sw(famVar(pop))}${esc(pop)}</b><span>${esc(cap1(chrName(k)))}</span><span>${esc(posText(s,r[0],r[1]))}</span><span>${esc(T(fmt(len,1)+' cM long',fmt(len,1)+' cM de long'))}</span>`);
        rects+=`<rect x="${r[0].toFixed(2)}" y="0" width="${len.toFixed(2)}" height="1" fill="${famVar(pop)}" data-t="${t}"${rid}/>`;
        if(j)gaps+=`<line x1="${r[0].toFixed(2)}" x2="${r[0].toFixed(2)}" y1="0" y2="1" stroke="var(--g)" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
        if(rid)pins+=`<span class="dna-pin" style="left:${((r[0]+r[1])/2/L*100).toFixed(2)}%"><b>${rare.length}</b></span>`});
      return`<span class="n" aria-hidden="true">${esc(k)}</span><div class="dna-body" style="width:${(L/max*100).toFixed(2)}%"><svg viewBox="0 0 ${L} 1" preserveAspectRatio="none" aria-hidden="true" focusable="false">${rects}${gaps}</svg>${pins}</div>`}).join('');
    const parts=Object.entries(tot).map(([label,v])=>({label,v,hex:famHex(label)})).sort((a,b)=>b.v-a.v),all=parts.reduce((a,p)=>a+p.v,0)||1;
    const leg=`<ul class="dna-leg" aria-hidden="true">${parts.map(p=>`<li>${sw(cv(p.hex))}${esc(p.label)}<b>${esc(pct(p.v/all*100))}</b></li>`).join('')}</ul>`;
    const sum=T(`Painting of ${chroms.length} chromosomes. `,`Peinture de ${chroms.length} chromosomes. `)+parts.map(p=>`${p.label} ${pct(p.v/all*100)}`).join(', ')+'.';
    let rl='';
    if(rare.length)rl=`<h4 style="margin-top:26px">${esc(T('The rare pieces','Les fragments rares'))}</h4><p class="dna-note" style="margin:4px 0 0">${esc(T('Segments that match populations outside Europe, numbered on the chromosomes above.','Les segments qui ressemblent à des populations hors d’Europe, numérotés sur les chromosomes ci-dessus.'))}</p><ol class="dna-rare">${rare.map((r,i)=>
      `<li><button type="button" data-seg="${i+1}"><span class="k">${i+1}</span><span><span class="t">${sw(famVar(r.pop))}${esc(r.pop)}, ${esc(chrName(r.k))}</span><small>${esc(posText(r.s,r.a,r.b))}</small><small>${esc(T(fmt(r.b-r.a,1)+' cM long',fmt(r.b-r.a,1)+' cM de long'))}</small></span></button></li>`).join('')}</ol>`;
    return`<figure class="dna-fig" style="margin-top:26px"><div class="dna-paint" role="img" aria-label="${esc(sum)}">${rows}</div>${leg}
<figcaption class="dna-cap">${esc(T('Each bar is one chromosome, drawn to scale by genetic length. Point at a segment to read it.','Chaque barre est un chromosome, à l’échelle de sa longueur génétique. Pointez un segment pour le lire.'))}</figcaption>
${srTable(T('Painted segments by population','Segments peints par population'),[T('Population','Population'),T('Total length','Longueur totale'),T('Share','Part')],parts.map(p=>[p.label,fmt(p.v,1)+' cM',pct(p.v/all*100)]))}
${rare.length?srTable(T('Segments from outside Europe','Segments hors d’Europe'),[T('Population','Population'),T('Chromosome','Chromosome'),T('Position','Position')],rare.map(r=>[r.pop,r.k,posText(r.s,r.a,r.b)])):''}</figure>${rl}`;
  }
  function rohRows(segs){
    const by={};segs.forEach(s=>{const k=chrKey(s.chr);(by[k]=by[k]||[]).push(s)});
    const max=MB[1];
    const rows=CHRS.map(k=>{const L=MB[k];let r='';
      (by[k]||[]).forEach(s=>{let a=num(s.start)?s.start/1e6:null,b=num(s.end)?s.end/1e6:null;if(a==null||b==null||b<=a)return;
        b=Math.min(L,b);const w=Math.max(b-a,L*.006);
        const t=tip(`<b>${esc(T('Run of homozygosity','Segment homozygote'))}</b><span>${esc(cap1(chrName(k)))}</span><span>${esc(T(`${fmt(a,1)} to ${fmt(b,1)} Mb`,`de ${fmt(a,1)} à ${fmt(b,1)} Mb`))}</span><span>${esc(fmt(num(s.mb)?s.mb:b-a,1)+' Mb')}</span>`);
        r+=`<rect x="${a.toFixed(2)}" y="0" width="${w.toFixed(2)}" height="1" fill="var(--ac)" data-t="${t}"/>`});
      return`<span class="n" aria-hidden="true">${k}</span><div class="dna-body" style="width:${(L/max*100).toFixed(2)}%"><svg viewBox="0 0 ${L} 1" preserveAspectRatio="none" aria-hidden="true" focusable="false">${r}</svg></div>`}).join('');
    return rows;
  }

  /* ---------- PCA: drawn at the width it is given, labels placed so none overlap ---------- */
  let measure=null;
  const textW=s=>{if(!measure){const c=document.createElement('canvas');measure=c.getContext('2d')}measure.font='12px Geist, system-ui, sans-serif';return measure.measureText(s).width};
  function drawPCA(box,pca){
    const W=Math.max(280,Math.round(box.clientWidth||600)),H=Math.round(W*(W<500?.9:.66)),m={l:22,r:12,t:12,b:26};
    const refs=arr(pca.refs).filter(r=>num(r.x)&&num(r.y)),me=obj(pca.me)&&num(pca.me.x)&&num(pca.me.y)?pca.me:null;
    const xs=refs.map(r=>r.x).concat(me?[me.x]:[]),ys=refs.map(r=>r.y).concat(me?[me.y]:[]);
    if(!xs.length)return;
    let x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    const px=(x1-x0||1)*.07,py=(y1-y0||1)*.09;x0-=px;x1+=px;y0-=py;y1+=py;
    const X=v=>m.l+(v-x0)/(x1-x0)*(W-m.l-m.r),Y=v=>H-m.b-(v-y0)/(y1-y0)*(H-m.t-m.b);
    const pts=refs.map(r=>({r,x:X(r.x),y:Y(r.y)}));
    const placed=[],obst=pts.map(p=>[p.x-4,p.y-4,p.x+4,p.y+4]);
    let mx=0,my=0;if(me){mx=X(me.x);my=Y(me.y);obst.push([mx-10,my-10,mx+10,my+10])}
    const hit=(b,list)=>list.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]);
    const inside=b=>b[0]>=m.l+1&&b[2]<=W-m.r&&b[1]>=0&&b[3]<=H-m.b;
    function place(x,y,w,r,own){
      const h=13,c=[[x+r,y-h/2,'start'],[x-r-w,y-h/2,'end'],[x-w/2,y-r-h,'middle'],[x-w/2,y+r,'middle'],[x+r*.8,y-r*.8-h,'start'],[x+r*.8,y+r*.8,'start'],[x-r*.8-w,y-r*.8-h,'end'],[x-r*.8-w,y+r*.8,'end']];
      for(const[bx,by]of c){const b=[bx-1,by-1,bx+w+1,by+h+1];if(inside(b)&&!hit(b,placed)&&!hit(b,obst.filter(o=>o!==own))){placed.push(b);return[bx,by+h-3]}}
      return null}
    let meLab='';
    if(me){const s=T('You','Vous'),w=textW(s)+4,p=place(mx,my,w,13,obst[obst.length-1]);
      if(p)meLab=`<text class="me" x="${p[0].toFixed(1)}" y="${p[1].toFixed(1)}">${esc(s)}</text>`}
    /* label the ones nearest him first, then outward */
    const order=pts.map((p,i)=>i).sort((a,b)=>me?Math.hypot(pts[a].x-mx,pts[a].y-my)-Math.hypot(pts[b].x-mx,pts[b].y-my):0);
    const labs=[];order.forEach(i=>{const p=pts[i],w=textW(p.r.pop),q=place(p.x,p.y,w,6,obst[i]);if(q)labs.push(`<text x="${q[0].toFixed(1)}" y="${q[1].toFixed(1)}">${esc(p.r.pop)}</text>`)});
    const ax=arr(pca.axes);
    const dotsS=pts.map(p=>{const f=FAM.find(f=>f[0].test(p.r.pop)),fill=f?cv(f[1]):'var(--mu)';
      const t=tip(`<b>${esc(p.r.pop)}</b><span>${esc((ax[0]||'PC1')+': '+fmt(p.r.x,4))}</span><span>${esc((ax[1]||'PC2')+': '+fmt(p.r.y,4))}</span>`);
      return`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="${fill}" fill-opacity="${f?1:.75}" stroke="var(--g)" stroke-width="2" data-t="${t}"/>`}).join('');
    const meS=me?`<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="13" fill="var(--acs)" stroke="var(--ac)" stroke-opacity=".5" stroke-width="1"/><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="6" fill="var(--ac)" stroke="var(--g)" stroke-width="2" data-t="${tip(`<b>${esc(T('You','Vous'))}</b><span>${esc((ax[0]||'PC1')+': '+fmt(me.x,4))}</span><span>${esc((ax[1]||'PC2')+': '+fmt(me.y,4))}</span>`)}"/>`:'';
    const frame=`<line x1="${m.l}" x2="${W-m.r}" y1="${H-m.b}" y2="${H-m.b}" stroke="var(--ln2)"/><line x1="${m.l}" x2="${m.l}" y1="${m.t}" y2="${H-m.b}" stroke="var(--ln2)"/>`;
    const titles=`<text x="${W-m.r}" y="${H-6}" text-anchor="end">${esc(ax[0]||'PC1')}</text><text transform="translate(${m.l-8} ${m.t}) rotate(-90)" text-anchor="end">${esc(ax[1]||'PC2')}</text>`;
    box.querySelector('.plot').innerHTML=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">${frame}${titles}${dotsS}${labs.join('')}${meS}${meLab}</svg>`;
  }
  const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1);

  /* ---------- the sections ---------- */
  function secOpening(d,chroms){
    const m=obj(d.meta)||{},name=m.name||(typeof P!=='undefined'&&P&&P.get&&P.get(1)&&P.get(1).name)||'David';
    let stat='';
    if(num(m.snps))stat=`<div class="dna-stat"><b>${esc(fmt(m.snps))}</b><span>${esc(num(m.call_rate)?T(`places in your DNA were read, ${rate(m.call_rate)} of them cleanly.`,`positions de votre ADN ont été lues, dont ${rate(m.call_rate)} sans erreur.`):T('places in your DNA were read.','positions de votre ADN ont été lues.'))}</span></div>`;
    else{const f=partsOf(d.ancestry&&d.ancestry.admixture&&d.ancestry.admixture.fine,famHex);if(f.length)stat=`<div class="dna-stat"><b>${esc(String(f.length))}</b><span>${esc(T('populations can be read in your DNA.','populations se lisent dans votre ADN.'))}</span></div>`}
    const bits=[m.chip,m.generated?T('prepared ','préparé le ')+dateText(m.generated):''].filter(Boolean);
    const hl=arr(d.highlights).filter(h=>h&&(h.title||h.text));
    const SEC={ancestry:'anc',lineages:'lin',structure:'str',traits:'tr',health:'he',methods:'me'};
    return`<section class="dna-sec dna-hero" id="dna-op" aria-labelledby="dna-op-h"><p class="dna-who">${esc(name)}</p><h1 id="dna-op-h" tabindex="-1">${esc(T('Your genome','Votre génome'))}</h1>
${karyoMini(chroms)}${stat}${bits.length?`<p class="dna-meta">${esc(bits.join(', '))}</p>`:''}
${hl.length?`<h3 style="margin-top:72px">${esc(T('What stands out','Ce qui ressort'))}</h3><ol class="dna-hl">${hl.map(h=>{const s=SEC[String(h.section||'').toLowerCase()];
  return`<li><div><h4>${esc(h.title||'')}</h4>${h.text?`<p>${esc(h.text)}</p>`:''}${s&&present[s]?`<button type="button" class="dna-link" data-go="dna-${s}">${esc(T('Read more in ','Lire la suite : ')+secName(s))}</button>`:''}</div></li>`}).join('')}</ol>`:''}</section>`;
  }
  function dateText(s){const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(String(s));const t=m?new Date(+m[1],m[2]-1,+m[3]).getTime():Date.parse(s);return isFinite(t)?new Date(t).toLocaleDateString(loc(),{day:'numeric',month:'long',year:'numeric'}):String(s)}

  function secAncestry(a,chroms){
    let h='';const ad=obj(a.admixture)||{};
    const broad=partsOf(ad.broad,famHex),fine=partsOf(ad.fine,famHex);
    if(broad.length||fine.length){
      h+=`<h3>${esc(T('Where your DNA resembles','À quoi ressemble votre ADN'))}</h3><p class="dna-note">${esc(T('Your genome compared with reference groups of people living today.','Votre génome comparé à des groupes de référence actuels.'))}</p>`;
      if(broad.length)h+=`<div class="dna-fig"><p class="dna-seglab">${esc(T('Broad regions','Grandes régions'))}</p>${segBar(broad,{name:T('Broad regions','Grandes régions')})}${legend(broad)}</div>`;
      if(fine.length)h+=`<div class="dna-fig"><p class="dna-seglab">${esc(T('Finer populations','Populations plus fines'))}</p>${segBar(fine,{name:T('Finer populations','Populations plus fines')})}${legend(fine)}</div>`;
    }
    const calcs=arr(a.calculators).filter(c=>c&&has(c.components));
    if(calcs.length){
      h+=`<h3>${esc(T('The calculators, side by side','Les calculateurs, côte à côte'))}</h3><p class="dna-note">${esc(T('Each public calculator splits Europe its own way, so their labels differ; the shape is what to compare.','Chaque calculateur public découpe l’Europe à sa façon ; comparez la forme plutôt que les noms.'))}</p><dl class="dna-calc">`;
      calcs.forEach(c=>{let j=0;const used=new Set();
        const parts=partsOf(c.components,()=>'').map(p=>{const f=FAM.find(f=>f[0].test(p.label));let hx=f?f[1]:null;
          if(!hx||used.has(hx)){while(used.has(EXTRA[j%EXTRA.length])&&j<EXTRA.length*2)j++;hx=EXTRA[j++%EXTRA.length]}used.add(hx);return{...p,hex:hx}});
        const top=parts.slice(0,3).map(p=>`${sw(cv(p.hex))}${esc(p.label)} ${esc(pct(p.v))}`).join('<span style="display:inline-block;width:14px"></span>');
        h+=`<dt>${esc(c.name||'')}${num(c.k)?`<small>${esc(T(c.k+' groups',c.k+' groupes'))}</small>`:''}</dt><dd>${segBar(parts,{thin:1,name:c.name||''})}<p>${top}</p></dd>`});
      h+='</dl>';
    }
    if(chroms.length){
      h+=`<h3>${esc(T('Your chromosomes, painted','Vos chromosomes, peints'))}</h3><p class="dna-note">${esc(T('Every stretch of your 22 autosomes and X chromosome, coloured by the population it most resembles.','Chaque portion de vos 22 autosomes et du chromosome X, colorée selon la population qu’elle rappelle le plus.'))}</p>${painting(chroms)}`;
    }
    const pca=obj(a.pca);
    if(pca&&arr(pca.refs).length){
      const ax=arr(pca.axes),refs=arr(pca.refs).filter(r=>num(r.x)&&num(r.y));
      h+=`<h3>${esc(T('Among the peoples of Europe','Parmi les peuples d’Europe'))}</h3><p class="dna-note">${esc(T('A map of genetic similarity: each dot is a reference population, and you are the gold point. Closer means more alike.','Une carte de la ressemblance génétique : chaque point est une population de référence, et vous êtes le point doré. Plus c’est proche, plus c’est semblable.'))}</p>
<figure class="dna-fig dna-pca" data-pca role="img" aria-label="${esc(T('Principal component plot of ','Analyse en composantes principales de ')+refs.length+T(' reference populations with you marked',' populations de référence, vous y compris'))}"><div class="plot"></div>
${srTable(T('Principal components','Composantes principales'),[T('Population','Population'),ax[0]||'PC1',ax[1]||'PC2'],(pca.me&&num(pca.me.x)?[[T('You','Vous'),fmt(pca.me.x,4),fmt(pca.me.y,4)]]:[]).concat(refs.map(r=>[r.pop,fmt(r.x,4),fmt(r.y,4)])))}</figure>`;
    }
    const an=obj(a.ancient);
    if(an){const SENT={WHG:[T('Western hunter-gatherers','Chasseurs-cueilleurs de l’Ouest'),T('lived in Europe after the last Ice Age.','vivaient en Europe après la dernière glaciation.')],
      EEF:[T('Early European farmers','Premiers agriculteurs européens'),T('came from Anatolia about 8,000 years ago and brought farming.','sont venus d’Anatolie il y a environ 8 000 ans avec l’agriculture.')],
      Steppe:[T('Steppe herders','Pasteurs des steppes'),T('rode west from the Pontic steppe about 4,500 years ago.','sont arrivés de la steppe pontique il y a environ 4 500 ans.')]};
      const parts=['WHG','EEF','Steppe'].filter(k=>num(an[k])&&an[k]>0).map(k=>({label:SENT[k][0],v:an[k],hex:ANCIENT[k],k}));
      Object.entries(obj(an.other)||{}).forEach(([k,v])=>{if(num(v)&&v>0)parts.push({label:k,v,hex:'#8794b3'})});
      if(parts.length){h+=`<h3>${esc(T('Three ancient peoples','Trois peuples anciens'))}</h3><p class="dna-note">${esc(T('Nearly every European is a blend of the same three ancestral groups, in different amounts.','Presque tous les Européens mêlent les trois mêmes groupes ancestraux, en proportions diverses.'))}</p>
<div class="dna-fig">${segBar(parts,{name:T('Ancient ancestry','Ascendance ancienne'),minLabel:9})}<ul class="dna-anc">${parts.map(p=>`<li>${sw(cv(p.hex))}<span><b>${esc(p.label)}, ${esc(pct(p.v))}.</b>${p.k?esc(T('They ','Ils ')+SENT[p.k][1]):''}</span></li>`).join('')}</ul></div>`}}
    if(num(a.neanderthal_pct)){const v=a.neanderthal_pct,lo=1,hi=3.2,W=360,X=x=>8+(Math.min(hi,Math.max(lo,x))-lo)/(hi-lo)*(W-16);
      h+=`<h3>${esc(T('Neanderthal','Néandertal'))}</h3><div class="dna-nean"><b>${esc(pct(v))}</b><div><p>${esc(T(`of your genome comes from Neanderthals, through ancestors who met them about 50,000 years ago. Most people of European descent carry between 1.8% and 2.6%.`,`de votre génome vient de Néandertal, par des ancêtres qui l’ont croisé il y a environ 50 000 ans. La plupart des Européens en portent entre 1,8 % et 2,6 %.`))}</p>
<svg viewBox="0 0 ${W} 44" role="img" aria-label="${esc(T(`You: ${pct(v)}. Typical range 1.8% to 2.6%.`,`Vous : ${pct(v)}. Plage habituelle de 1,8 % à 2,6 %.`))}"><rect x="${X(1.8)}" y="10" width="${X(2.6)-X(1.8)}" height="10" rx="2" fill="var(--s2)"/><line x1="8" x2="${W-8}" y1="15" y2="15" stroke="var(--ln2)"/>
${[[1,'start'],[1.8,'middle'],[2.6,'middle'],[3.2,'end']].map(([t,a])=>`<text x="${t===1?8:t===3.2?W-8:X(t)}" y="38" text-anchor="${a}">${esc(pct(t,1))}</text>`).join('')}
<circle cx="${X(v)}" cy="15" r="6" fill="var(--ac)" stroke="var(--g)" stroke-width="2"/></svg></div></div>`}
    return h;
  }

  function secLineages(l){
    const one=(x,title)=>{if(!obj(x)||!(x.haplogroup||arr(x.path).length))return'';const p=arr(x.path).filter(n=>n&&(n.name||n.snp));
      const q=num(x.quality)?`<p class="dna-note">${esc(T('Match quality ','Qualité de la correspondance : ')+pct(x.quality>1?x.quality:x.quality*100))}</p>`:'';
      return`<div><h3>${esc(title)}</h3><p class="dna-hg">${esc(x.haplogroup||'')}</p>${q}${p.length?`<ol class="dna-tl" aria-label="${esc(title+T(', from the root to your branch',', de la racine à votre branche'))}">${p.map((n,i)=>{const last=i===p.length-1;
        return`<li${last?' class="me"':''}><span class="nm">${esc(n.name||n.snp)}</span>${n.snp&&n.name?`<span class="snp">${esc(n.snp)}</span>`:''}<span class="age">${esc([last?T('Your branch','Votre branche'):'',num(n.tmrca_ybp)?(last?T('shared ancestor ','ancêtre commun ')+ago(n.tmrca_ybp):cap1(ago(n.tmrca_ybp))):''].filter(Boolean).join(T(', ',', ')))}</span></li>`}).join('')}</ol>`:''}${x.notes?`<p class="dna-note" style="margin-top:14px">${esc(x.notes)}</p>`:''}</div>`};
    const y=one(l.y,T('Your father’s line (Y)','La lignée de votre père (Y)')),mt=one(l.mt,T('Your mother’s line (mtDNA)','La lignée de votre mère (ADNmt)'));
    if(!y&&!mt)return'';
    return`<div class="dna-lin">${y}${mt}</div><p class="dna-cap" style="margin-top:20px">${esc(T('Steps are shown in order, not to scale; each age is when that branch’s last common ancestor lived.','Les étapes sont dans l’ordre, pas à l’échelle ; chaque âge indique quand vivait le dernier ancêtre commun de la branche.'))}</p>`;
  }

  function secStructure(s){
    const r=obj(s.roh);let h='';
    if(r){const figs=[[r.total_mb,T('total in runs','au total'),'Mb'],[r.count,T('runs','segments'),''],[r.longest_mb,T('longest run','le plus long'),'Mb']].filter(f=>num(f[0]));
      if(figs.length)h+=`<dl class="dna-figs">${figs.map(f=>`<div><dt>${esc(f[1])}</dt><dd>${esc(fmt(f[0],f[2]?1:0))}${f[2]?`<small>${f[2]}</small>`:''}</dd></div>`).join('')}</dl>`;
      const segs=arr(r.segments).filter(x=>x&&x.chr!=null);
      if(segs.length)h+=`<figure class="dna-fig"><div class="dna-paint" role="img" aria-label="${esc(T(`${segs.length} runs of homozygosity across your chromosomes`,`${segs.length} segments homozygotes sur vos chromosomes`))}">${rohRows(segs)}</div>
<figcaption class="dna-cap">${esc(T('Chromosomes drawn to scale by physical length. Gold marks are stretches where both copies match.','Chromosomes à l’échelle de leur longueur physique. Les marques dorées sont les portions où les deux copies sont identiques.'))}</figcaption>
${srTable(T('Runs of homozygosity','Segments homozygotes'),[T('Chromosome','Chromosome'),T('Start (Mb)','Début (Mb)'),T('End (Mb)','Fin (Mb)'),T('Length (Mb)','Longueur (Mb)')],segs.map(x=>[chrKey(x.chr),num(x.start)?fmt(x.start/1e6,1):'',num(x.end)?fmt(x.end/1e6,1):'',num(x.mb)?fmt(x.mb,1):'']))}</figure>`;
      if(r.interpretation)h+=`<p style="margin-top:24px;max-width:60ch">${esc(r.interpretation)}</p>`}
    const het=s.heterozygosity;
    if(num(het))h+=`<p class="dna-note">${esc(T(`Heterozygosity: ${fmt(het,3)}, the share of tested places where your two copies differ.`,`Hétérozygotie : ${fmt(het,3)}, la part des positions testées où vos deux copies diffèrent.`))}</p>`;
    else if(het&&typeof het==='string')h+=`<p class="dna-note">${esc(het)}</p>`;
    else if(obj(het))h+=`<p class="dna-note">${esc(Object.entries(het).map(([k,v])=>k+': '+(num(v)?fmt(v,3):v)).join(', '))}</p>`;
    return h;
  }

  function gtText(g){return Object.entries(obj(g)||{}).map(([k,v])=>`<code>${esc(k)} ${esc(String(v))}</code>`).join(' ')}
  function secTraits(list){
    const by=new Map();list.forEach(t=>{const c=t.category||T('Other','Autres');if(!by.has(c))by.set(c,[]);by.get(c).push(t)});
    return[...by].map(([c,ts])=>`<h3>${esc(c)}</h3><ul class="dna-traits">${ts.map(t=>{const g=gtText(t.genotypes),id=nid('g'),more=g||t.explanation;
      return`<li><div class="dna-tr"><span class="nm">${esc(t.name||'')}</span>${dots(t.confidence)}${more?`<button type="button" class="dna-tgl" aria-expanded="false" aria-controls="${id}" data-show="${id}" data-lbl="gt">${esc(T('Genotype','Génotype'))}</button>`:''}</div>
<span class="res">${esc(t.result||'')}</span>${more?`<div class="dna-gt" id="${id}" hidden>${g}${t.explanation?`<p>${esc(t.explanation)}</p>`:''}</div>`:''}</li>`}).join('')}</ul>`).join('');
  }

  function secHealth(he){
    let h=`<div class="dna-warn" role="note"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.2"/><path d="M10 9v5M10 6.2v.1" stroke-linecap="round"/></svg><div><p>${esc(T('This is informational, not a diagnosis.','Ceci est informatif, ce n’est pas un diagnostic.'))}</p><p>${esc(T('Chip data can be wrong, especially for rare variants. Confirm anything important with a doctor and a clinical test before acting on it. The most sensitive results stay hidden until you choose to show them.','Les données de puce peuvent se tromper, surtout pour les variants rares. Faites confirmer tout résultat important par un médecin et un test clinique avant d’agir. Les résultats les plus sensibles restent masqués jusqu’à ce que vous choisissiez de les afficher.'))}</p></div></div>`;
    const pg=arr(he.pharmacogenomics).filter(Boolean);
    if(pg.length)h+=`<h3>${esc(T('Medicines','Médicaments'))}</h3><p class="dna-note">${esc(T('Genes that change how your body handles some medicines. Worth showing to a doctor or pharmacist before a new prescription.','Des gènes qui modifient la façon dont votre corps traite certains médicaments. À montrer à un médecin ou un pharmacien avant une nouvelle ordonnance.'))}</p>
<table class="dna-tbl"><thead><tr><th scope="col">${esc(T('Gene','Gène'))}</th><th scope="col">${esc(T('Your type','Votre profil'))}</th><th scope="col">${esc(T('What it means for medicines','Ce que cela change pour les médicaments'))}</th><th scope="col">${esc(T('Confidence','Confiance'))}</th></tr></thead><tbody>${pg.map(p=>
      `<tr><td><b>${esc(p.gene||'')}</b><small>${esc(p.diplotype||'')}</small></td><td>${esc(p.phenotype||'')}</td><td class="mu">${esc(Array.isArray(p.drugs)?p.drugs.join(', '):p.drugs||'')}</td><td class="cf">${dots(p.confidence)}</td></tr>`).join('')}</tbody></table>`;
    const ca=arr(he.carrier).filter(Boolean);
    if(ca.length)h+=`<h3>${esc(T('Carrier findings','Porteur sain'))}</h3><p class="dna-note">${esc(T('Variants that usually cause no illness in you but could matter for children.','Des variants qui ne vous rendent généralement pas malade mais peuvent compter pour vos enfants.'))}</p>`+ca.map(c=>disclosure(c.condition||c.gene||'',c.gene||'',
      `<p class="r">${esc(c.status||'')}</p><p>${esc([c.variant,c.genotype?T('genotype ','génotype ')+c.genotype:''].filter(Boolean).join(', '))}</p>${c.confirm?`<p class="mu">${esc(typeof c.confirm==='string'?c.confirm:T('Confirm with a clinical test.','À confirmer par un test clinique.'))}</p>`:''}`)).join('');
    const rk=arr(he.risk).filter(Boolean);
    if(rk.length)h+=`<h3>${esc(T('Risk markers','Marqueurs de risque'))}</h3><p class="dna-note">${esc(T('Single variants with a known link to a condition. Each is hidden until you open it.','Des variants isolés liés à une maladie connue. Chacun reste masqué jusqu’à ce que vous l’ouvriez.'))}</p>`+rk.map(r=>disclosure(r.topic||'','',
      `<p class="r">${esc(r.result||'')}</p>${r.interpretation?`<p>${esc(r.interpretation)}</p>`:''}<p class="mu">${gtText(r.genotypes)}${confLevel(r.confidence)?' '+dots(r.confidence):''}</p>`)).join('');
    const pr=arr(he.prs).filter(p=>p&&num(p.percentile));
    if(pr.length){h+=`<h3>${esc(T('Polygenic scores','Scores polygéniques'))}</h3><p class="dna-note">${esc(T('Thousands of small effects added up, and placed against 100 people of similar ancestry. The shaded band is the middle half.','Des milliers de petits effets additionnés, situés parmi 100 personnes d’ascendance proche. La bande grisée est la moitié centrale.'))}</p><ul class="dna-prs">`;
      pr.forEach(p=>{const v=Math.max(0,Math.min(100,p.percentile)),sub=[p.n_snps?T(fmt(p.n_snps)+' markers',fmt(p.n_snps)+' marqueurs'):'',p.source||''].filter(Boolean).join(', ');
        const lab=T(`${ord(v)} percentile`,`${ord(v)} centile`);
        const plot=`<div class="dna-pp"><h4>${esc(p.trait||'')}${sub?`<small>${esc(sub)}</small>`:''}</h4><div class="dna-track" role="img" aria-label="${esc((p.trait||'')+': '+lab)}"><span class="mid" style="left:25%;width:50%"></span><span class="ln"></span>${[0,50,100].map(t=>`<span class="tk" style="left:${t}%">${t}</span>`).join('')}<span class="dot" style="left:${v}%"></span><span class="val" style="left:${Math.min(92,Math.max(8,v))}%">${esc(lab)}</span></div></div>${p.caveat?`<p>${esc(p.caveat)}</p>`:''}`;
        h+=SENS.test(p.trait||'')?`<li style="padding:0;border:0">${disclosure(p.trait||'',sub,`<div style="padding-top:20px">${plot.replace(/<h4>[\s\S]*?<\/h4>/,'<span></span>')}</div>`)}</li>`:`<li>${plot}</li>`});
      h+='</ul>'}
    return h;
  }

  function secMethods(d){
    let h='';const ms=arr(d.methods).filter(Boolean),cs=arr(d.caveats).filter(Boolean),m=obj(d.meta)||{},src=arr(m.sources).filter(Boolean);
    if(ms.length)h+=`<h3>${esc(T('How this was made','Comment cela a été fait'))}</h3><ol class="dna-list">${ms.map(x=>`<li>${esc(String(x))}</li>`).join('')}</ol>`;
    if(cs.length)h+=`<h3>${esc(T('What to keep in mind','À garder en tête'))}</h3><ul class="dna-list">${cs.map(x=>`<li>${esc(String(x))}</li>`).join('')}</ul>`;
    if(src.length)h+=`<h3>${esc(T('Sources','Sources'))}</h3><ul class="dna-list">${src.map(x=>`<li>${esc(String(x))}</li>`).join('')}</ul>`;
    const rows=[[T('File','Fichier'),m.file],[T('Chip','Puce'),m.chip],[T('Markers','Marqueurs'),num(m.snps)?fmt(m.snps):null],[T('Call rate','Taux de lecture'),num(m.call_rate)?rate(m.call_rate):null],[T('Prepared','Préparé le'),m.generated?dateText(m.generated):null]].filter(r=>r[1]);
    if(rows.length)h+=`<dl class="dna-dl">${rows.map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(String(r[1]))}</dd>`).join('')}</dl>`;
    return h;
  }

  /* ---------- the layer ---------- */
  const NAMES={op:['Your genome','Votre génome'],anc:['Ancestry','Ascendance'],lin:['Lineages','Lignées'],str:['Genome structure','Structure du génome'],tr:['Traits','Caractères'],he:['Health','Santé'],me:['Methods and sources','Méthodes et sources']};
  const secName=k=>T(NAMES[k][0],NAMES[k][1]);
  let present={};
  let marked='',root=null,opener=null,prevOverflow='',io=null,ro=null,tipEl=null,tipFrom=null,data=null;
  const $=s=>root.querySelector(s);

  function render(d){
    tips=[];pal=[];uid=0;present={};
    const a=obj(d.ancestry)||{},chroms=chromList(a.painting),he=obj(d.health)||{};
    const parts={
      anc:()=>secAncestry(a,chroms),
      lin:()=>obj(d.lineages)?secLineages(d.lineages):'',
      str:()=>obj(d.structure)?secStructure(d.structure):'',
      tr:()=>arr(d.traits).filter(Boolean).length?secTraits(arr(d.traits).filter(Boolean)):'',
      he:()=>[he.pharmacogenomics,he.carrier,he.risk,he.prs].some(x=>arr(x).length)?secHealth(he):'',
      me:()=>secMethods(d)};
    const LEDE={anc:T('Where your ancestors came from, read five ways: by region, by calculator, chromosome by chromosome, on a map of Europe, and back to the first farmers.','D’où viennent vos ancêtres, lu de cinq façons : par région, par calculateur, chromosome par chromosome, sur une carte de l’Europe, et jusqu’aux premiers agriculteurs.'),
      lin:T('Two lines passed down almost unchanged: the Y chromosome from father to son, and mitochondrial DNA from mother to child.','Deux lignées transmises presque intactes : le chromosome Y de père en fils, et l’ADN mitochondrial de mère en enfant.'),
      str:T('Long stretches where the copy from your mother and the copy from your father are identical say something about how closely your parents were related.','Les longues portions où la copie de votre mère et celle de votre père sont identiques disent à quel point vos parents étaient apparentés.'),
      tr:T('What single markers suggest about how you look, taste and sleep. Most traits depend on many genes and on life, so read these as leanings.','Ce que des marqueurs isolés suggèrent de votre apparence, de vos goûts et de votre sommeil. La plupart des caractères dépendent de nombreux gènes et de la vie : lisez-les comme des tendances.'),
      he:T('Medicines, carrier status, a few known risk markers and polygenic scores.','Médicaments, statut de porteur, quelques marqueurs de risque connus et scores polygéniques.'),
      me:T('How these results were produced and how far to trust them.','Comment ces résultats ont été produits et jusqu’où leur faire confiance.')};
    const body={};Object.keys(parts).forEach(k=>{const h=parts[k]();if(h){body[k]=h;present[k]=1}});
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
    root.innerHTML=`<header class="dna-top"><p class="dna-brand">Family: Explained<small>${esc(T('Private to you','Réservé à vous'))}</small></p><button type="button" class="dna-btn dna-print">${esc(T('Save as PDF','Enregistrer en PDF'))}</button><button type="button" class="dna-btn dna-close">${esc(T('Close','Fermer'))}</button></header>
<div class="dna-wrap"><nav class="dna-idx" aria-label="${esc(T('Sections','Sections'))}"><ol>${idx.map(k=>`<li><button type="button" data-go="dna-${k}">${esc(secName(k))}</button></li>`).join('')}</ol></nav>
<main class="dna-main">${html}<p class="dna-end">${esc(T('Only you can open this page. Nothing on it is shared with the rest of the family.','Vous seul pouvez ouvrir cette page. Rien n’y est partagé avec le reste de la famille.'))}</p></main></div>
<div class="dna-tip" role="tooltip" hidden></div>`;
    if(!calm())root.classList.add('dna-anim');
    document.body.appendChild(root);tipEl=$('.dna-tip');
    /* PCA at its real width */
    const box=$('[data-pca]');
    let w=0;const draw=()=>{fitLabels();if(!box)return;const nw=Math.round(box.clientWidth);if(nw&&nw!==w){w=nw;drawPCA(box,d.ancestry.pca)}};draw();
    if('ResizeObserver'in window){ro=new ResizeObserver(draw);ro.observe($('.dna-main'))}
    /* the one reveal, and the index following the reader */
    const secs=[...root.querySelectorAll('.dna-sec')];
    if('IntersectionObserver'in window){
      io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{root,threshold:.04});
      secs.forEach((s,i)=>i?io.observe(s):s.classList.add('in'));
    }else secs.forEach(s=>s.classList.add('in'));
    mark('dna-op');
    root.addEventListener('click',onClick);
    root.addEventListener('pointerover',onOver);root.addEventListener('pointermove',onMove);root.addEventListener('pointerout',onOut);
    let tick=0;root.addEventListener('scroll',()=>{if(pinned&&tipFrom){const q=tipFrom.getBoundingClientRect();place(q.left+q.width/2,q.bottom)}else hideTip();if(tick)return;tick=requestAnimationFrame(()=>{tick=0;if(!root)return;
      const line=root.clientHeight*.3;let cur=secs[0];secs.forEach(s=>{if(s.getBoundingClientRect().top<=line)cur=s});
      if(root.scrollTop+root.clientHeight>=root.scrollHeight-4)cur=secs[secs.length-1];if(cur&&cur.id!==marked)mark(cur.id)})},{passive:true});
    document.addEventListener('keydown',onKey,true);
    prevOverflow=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden';
  }
  function mark(id){marked=id;root.querySelectorAll('.dna-idx button').forEach(b=>{const on=b.dataset.go===id;b.setAttribute('aria-current',on?'true':'false');if(on&&matchMedia('(max-width:860px)').matches){const ol=b.closest('ol');const x=b.offsetLeft-ol.clientWidth/2+b.offsetWidth/2;ol.scrollTo({left:x,behavior:calm()?'auto':'smooth'})}})}
  function go(id){const s=root.querySelector('#'+id);if(!s)return;s.classList.add('in');const h=s.querySelector('h1,h2');s.scrollIntoView({behavior:calm()?'auto':'smooth',block:'start'});if(h)h.focus({preventScroll:true});mark(id)}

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

  function onClick(e){
    const b=e.target.closest('button');
    if(b){
      if(b.classList.contains('dna-close'))return close();
      if(b.classList.contains('dna-print')){hideTip();return print()}
      if(b.dataset.go)return go(b.dataset.go);
      if(b.dataset.show){const p=root.querySelector('#'+b.dataset.show),open=b.getAttribute('aria-expanded')!=='true';
        p.hidden=!open;b.setAttribute('aria-expanded',String(open));
        if(b.dataset.lbl!=='gt')b.textContent=open?T('Hide','Masquer'):T('Show','Afficher');return}
      if(b.dataset.seg){const s=root.querySelector(`rect[data-rare="${b.dataset.seg}"]`);if(!s)return;hideTip();
        const r=s.getBoundingClientRect();if(r.top<120||r.bottom>innerHeight-60)s.closest('.dna-body').scrollIntoView({behavior:'auto',block:'center'});
        const q=s.getBoundingClientRect();s.classList.add('hi');showTip(+s.dataset.t,q.left+q.width/2,q.bottom,s,true);return}
    }
    const t=tipTarget(e);
    if(t&&e.pointerType!=='mouse'){const r=t.getBoundingClientRect();showTip(+t.dataset.t,e.clientX||r.left+r.width/2,e.clientY||r.bottom,t);return}
    if(!t)hideTip();
  }

  /* ---------- keys and focus ---------- */
  function onKey(e){
    if(!root)return;
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(!hideTip())close();return}
    if(e.key==='Tab'){
      const f=[...root.querySelectorAll('button:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])')].filter(x=>x.getClientRects().length&&!x.closest('[hidden]'));
      if(!f.length)return;const i=f.indexOf(document.activeElement);
      if(!root.contains(document.activeElement)||(e.shiftKey?i<=0:i===f.length-1)){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}
    }
  }
  function close(){
    if(!root)return;document.removeEventListener('keydown',onKey,true);
    if(io)io.disconnect();if(ro)ro.disconnect();io=ro=null;
    root.remove();root=null;tipEl=null;tips=[];data=null;document.documentElement.style.overflow=prevOverflow;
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
