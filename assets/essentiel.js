/* Astro Paquita — « L'essentiel en 3 points » en tête des lectures.
   L'IA termine chaque lecture par une ligne « ESSENTIEL: a | b | c » ; cette ligne est retirée
   du texte et affichée sous forme d'encadré en haut de la lecture. */
(function(){
'use strict';
if(window.__AP_ESSENTIEL__)return;window.__AP_ESSENTIEL__=true;
const RX=/\*{0,2}\s*ESSENTIEL\s*\*{0,2}\s*[:：]\s*\*{0,2}([^\n]+)$/i;
const TITRES={fr:'L’essentiel en 3 points',en:'The essentials in 3 points',es:'Lo esencial en 3 puntos',ar:'الأساسي في 3 نقاط'};
function langue(){try{return localStorage.getItem('astro-lang')||'fr';}catch(e){return'fr';}}
function esc(v){return String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function carte(points){
  const d=document.createElement('div');d.className='apn-essentiel';
  d.style.cssText='margin:0 0 18px;padding:16px 16px 14px;border-radius:18px;background:#f7efe1;color:#2a1129;border:1px solid #e6d3ae';
  d.innerHTML='<div style="font:700 12px Lato,Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#8a5a17">'+esc(TITRES[langue()]||TITRES.fr)+'</div>'
   +'<ol style="list-style:none;margin:12px 0 0;padding:0;display:flex;flex-direction:column;gap:10px">'
   +points.map((t,i)=>'<li style="display:flex;gap:12px;align-items:flex-start"><span aria-hidden="true" style="flex:0 0 26px;height:26px;border-radius:50%;background:#2a1129;color:#f4dfaa;display:flex;align-items:center;justify-content:center;font:700 13px Lato,Arial,sans-serif">'+(i+1)+'</span><span style="font:15px/1.45 Lato,Arial,sans-serif">'+esc(t)+'</span></li>').join('')+'</ol>';
  return d;
}
function traiter(){
  const page=document.getElementById('ap-page')||document.body;if(!page)return;
  const w=document.createTreeWalker(page,NodeFilter.SHOW_TEXT,{acceptNode:n=>/ESSENTIEL\s*\**\s*[:：]/i.test(n.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT});
  const trouves=[];let n;while((n=w.nextNode()))trouves.push(n);
  for(const t of trouves){
    // L'élément qui porte la ligne (paragraphe, puce…) et le texte complet de cette ligne.
    let bloc=t.parentElement;while(bloc&&bloc!==page&&!/^(P|LI|DIV|H\d|BLOCKQUOTE)$/.test(bloc.tagName))bloc=bloc.parentElement;
    if(!bloc||bloc===page)bloc=t.parentElement;
    const texte=(bloc.textContent||'').trim();const m=texte.match(RX)||texte.match(/ESSENTIEL\s*\**\s*[:：]\s*\**(.+)$/i);
    if(!m)continue;
    const points=m[1].split('|').map(x=>x.replace(/\*+/g,'').trim()).filter(Boolean).slice(0,3);
    const rapport=bloc.closest('.ap-report')||bloc.closest('[id$="-result"],[id$="-report"]')||bloc.parentElement;
    if(texte.replace(m[0],'').trim()==='')bloc.remove();else t.nodeValue=t.nodeValue.replace(/\*{0,2}\s*ESSENTIEL[\s\S]*$/i,'');
    if(points.length<2||!rapport||rapport.querySelector(':scope > .apn-essentiel'))continue;
    rapport.insertBefore(carte(points),rapport.firstChild);
  }
}
let enAttente=false;
new MutationObserver(()=>{if(enAttente)return;enAttente=true;requestAnimationFrame(()=>{enAttente=false;try{traiter();}catch(e){}});}).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
})();
