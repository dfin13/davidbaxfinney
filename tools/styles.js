/* Styles: the same archive, shown different ways. The choice is kept per browser
   (localStorage 'fp.style'). To add one: list it here, then write a file that
   starts with  if(FPStyle.current!=='its-id')return;  and add it to build_portal.py. */
const FPStyle=(()=>{
  const KEY='fp.style';
  const list=[
    {id:'stars',name:'Constellation',blurb:'A star map of the family. Every light is a person.',sw:['#060913','#e9bd5b','#5b93ff']},
    {id:'oldmap',name:'Old chart',blurb:'An antique sea chart of where the family lived and sailed.',sw:['#EFE3C8','#3B2A1A','#9C3B24']},
    {id:'classic',name:'Classic',blurb:'Plain lists to read: ancestors, relatives, stories.',sw:['#E9EEF0','#14233B','#2F6B4F']},
  ];
  let current='stars';try{current=localStorage.getItem(KEY)||'stars'}catch(e){}
  if(!list.some(s=>s.id===current))current='stars';
  const set=id=>{try{localStorage.setItem(KEY,id)}catch(e){}location.hash='';location.reload()};
  function choose(){
    if(document.getElementById('fp-styles'))return;
    const ov=el('div',{id:'fp-styles',role:'dialog','aria-modal':'true','aria-label':'Choose a style'});
    ov.innerHTML=`<style>#fp-styles{position:fixed;inset:0;z-index:95;display:grid;place-items:center;padding:16px;background:rgba(10,14,24,.6);font:15px/1.45 Geist,system-ui,sans-serif}
#fp-styles .box{width:min(440px,100%);background:#fff;color:#14233B;border-radius:10px;padding:22px}
#fp-styles h2{font:500 20px Geist,system-ui,sans-serif;margin:0 0 14px;color:#14233B}
#fp-styles button{display:grid;grid-template-columns:54px 1fr;gap:14px;align-items:center;width:100%;text-align:left;font:inherit;color:inherit;background:#fff;border:1px solid #cfd6dc;border-radius:8px;padding:12px;margin-top:8px;cursor:pointer}
#fp-styles button:hover{border-color:#14233B}#fp-styles button[aria-current=true]{border:2px solid #14233B;padding:11px}
#fp-styles button:focus-visible{outline:2px solid #2F6B4F;outline-offset:2px}
#fp-styles i{display:flex;height:36px;border-radius:5px;overflow:hidden;border:1px solid #cfd6dc}#fp-styles i b{flex:1}
#fp-styles strong{display:block;font-weight:500}#fp-styles small{color:#55677A;font-size:13.5px}</style>
<div class="box"><h2>How would you like to see the archive?</h2>${list.map(s=>`<button data-id="${s.id}" aria-current="${s.id===current}"><i>${s.sw.map(c=>`<b style="background:${c}"></b>`).join('')}</i><span><strong>${s.name}</strong><small>${s.blurb}</small></span></button>`).join('')}</div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(b){b.dataset.id===current?ov.remove():set(b.dataset.id)}else if(e.target===ov)ov.remove()});
    ov.addEventListener('keydown',e=>{if(e.key==='Escape')ov.remove()});
    ov.querySelector('[aria-current=true]').focus();
  }
  /* the Constellation header gets the chooser button */
  const bar=document.querySelector('header.bar');
  if(bar){const b=el('button',{class:'pov-me',title:'Change how the archive looks'},'Style');b.onclick=choose;bar.insertBefore(b,document.getElementById('askbar'))}
  return{current,set,choose,list};
})();
