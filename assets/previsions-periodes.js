/* Astro Paquita — Prévisions par période (05/12/2026).
   Au-dessus de la lecture IA, un aperçu visuel calculé localement (moteur AstroTruth) :
   semaine = frise des 7 jours, mois = calendrier coloré, trimestre = 3 mois,
   12 mois = graphique de l'année, jour = notes par domaine. Aucun appel IA. */
(function(){
'use strict';
if(window.__AP_PERIODES__)return;window.__AP_PERIODES__=true;
const MOIS={janv:0,'janv.':0,janvier:0,'févr':1,'févr.':1,'février':1,fevr:1,mars:2,avr:3,'avr.':3,avril:3,mai:4,juin:5,juil:6,'juil.':6,juillet:6,'août':7,aout:7,sept:8,'sept.':8,septembre:8,oct:9,'oct.':9,octobre:9,nov:10,'nov.':10,novembre:10,'déc':11,'déc.':11,'décembre':11,dec:11};
const NOMS_MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const JOURS=['dim.','lun.','mar.','mer.','jeu.','ven.','sam.'];
const CG="font-family:'Cormorant Garamond',Georgia,serif";
function esc(v){return String(v==null?'':v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function labels(){try{return AstroTruth.labels();}catch(e){return{amour:'Amour',travail:'Travail',argent:'Argent',bienetre:'Bien-être',famille:'Famille',voyage:'Voyage'};}}
function scoreJour(sig){return (sig||[]).reduce((n,s)=>n+(s.polarity==='difficile'?-1:s.polarity==='positive'?1:0)*Math.max(1,Math.min(8,s.force||1)),0);}
function scoresDomaines(sig){const out={},cnt={};(sig||[]).forEach(s=>{if(!s.domain)return;const v=(s.polarity==='difficile'?-1:s.polarity==='positive'?1:0)*Math.max(1,Math.min(8,s.force||1));out[s.domain]=(out[s.domain]||0)+v;cnt[s.domain]=(cnt[s.domain]||0)+1;});Object.keys(out).forEach(k=>out[k]=Math.max(-5,Math.min(5,out[k]/Math.sqrt(cnt[k]))));return out;}
function moyenneDomaines(res){const somme={},n={};res.forEach(r=>{const sc=scoresDomaines(r.sig);Object.keys(sc).forEach(k=>{somme[k]=(somme[k]||0)+sc[k];n[k]=(n[k]||0)+1;});});const out={};Object.keys(somme).forEach(k=>out[k]=somme[k]/res.length);return out;}
function note(v){return Math.max(1,Math.min(5,Math.round(3+v*0.8)));}
function points(n){return '<span aria-label="'+n+' sur 5" style="display:inline-flex;gap:4px">'+[0,1,2,3,4].map(k=>'<span style="width:8px;height:8px;border-radius:50%;background:'+(k<n?'#e5c984':'rgba(229,201,132,.25)')+'"></span>').join('')+'</span>';}
function motDomaine(v){return v>1.5?'Très porteur':v>0.4?'Favorable':v<-1.5?'À ménager':v<-0.4?'Délicat':'Neutre';}
function joursPlage(start,n){const out=[];for(let i=0;i<n;i++){const d=new Date(start.getFullYear(),start.getMonth(),start.getDate()+i);out.push(d);}return out;}
function iso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}

function periodeActive(page){const b=page.querySelector('.ap-period-choice.active[data-per]');return b?b.dataset.per:'';}
function debutPlage(page,per){
  const di=page.querySelector('#ap-forecast-date');
  if((per==='date')&&di&&di.value){const d=new Date(di.value+'T12:00:00');if(!isNaN(d))return new Date(d.getFullYear(),d.getMonth(),d.getDate());}
  const lab=page.querySelector('.ap-forecast-range-label');
  if(lab){const m=lab.textContent.trim().toLowerCase().match(/(\d{1,2})\s+([a-zéûô.]+)\s+(\d{4})/);if(m&&MOIS[m[2]]!=null)return new Date(+m[3],MOIS[m[2]],+m[1]);}
  const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate());
}
function carteStyle(){return 'margin:14px 0;padding:16px;border-radius:20px;background:#2a1633;border:1px solid rgba(255,246,223,.10);color:#f1e4ee';}
function titre(t){return '<div style="font:700 12px Lato,Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#e5c984;margin-bottom:12px">'+esc(t)+'</div>';}
function blocDomaines(sc){
  const L=labels();const rows=Object.keys(L).filter(k=>k in sc).sort((a,b)=>sc[b]-sc[a]);
  if(!rows.length)return '';
  return '<div style="margin-top:14px;display:flex;flex-direction:column;gap:8px">'+rows.map(k=>'<div style="display:grid;grid-template-columns:96px 1fr auto;gap:10px;align-items:center"><span style="color:#fff6df;font-weight:700;font-size:14px">'+esc(L[k])+'</span><span style="font-size:13px;color:#cdb8c8">'+esc(motDomaine(sc[k]))+'</span>'+points(note(sc[k]))+'</div>').join('')+'</div>';
}
function couleurs(vals){const tri=vals.slice().sort((a,b)=>a-b);const haut=tri[Math.floor(tri.length*0.75)],bas=tri[Math.floor(tri.length*0.15)];return v=>v>=haut&&v>0?'p':v<=bas&&v<0?'r':'n';}
const COL={p:'background:#e5c984;color:#2a1129;font-weight:700',n:'background:rgba(229,201,132,.14);color:#f1e4ee',r:'background:#9b4a5c;color:#fff6df'};
const LEGENDE='<div style="display:flex;gap:14px;justify-content:center;margin-top:10px;font-size:12px;color:#cdb8c8"><span style="display:flex;align-items:center;gap:6px"><span style="width:10px;height:10px;border-radius:3px;background:#e5c984"></span>Porteur</span><span style="display:flex;align-items:center;gap:6px"><span style="width:10px;height:10px;border-radius:3px;background:rgba(229,201,132,.3)"></span>Neutre</span><span style="display:flex;align-items:center;gap:6px"><span style="width:10px;height:10px;border-radius:3px;background:#9b4a5c"></span>Prudence</span></div>';

// Calcul jour par jour, découpé pour ne pas figer l'écran.
function calculerJours(dates,fin){const res=[];let i=0;(function suite(){const t=performance.now();while(i<dates.length&&performance.now()-t<40){let sig=[];try{sig=(AstroTruth.day(dates[i],'all').signals)||[];}catch(e){}res.push({date:dates[i],sig,score:scoreJour(sig)});i++;}if(i<dates.length)setTimeout(suite,0);else fin(res);})();}

function rendreSemaine(box,res){
  const col=couleurs(res.map(r=>r.score));const max=Math.max(1,...res.map(r=>Math.abs(r.score)));
  const meilleur=res.slice().sort((a,b)=>b.score-a.score)[0];
  let sig=[];res.forEach(r=>sig=sig.concat(r.sig));
  box.innerHTML=titre('Ta semaine jour par jour')+'<div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px">'+res.map(r=>{const c=col(r.score);const h=8+Math.round(Math.max(0,r.score+max)/(2*max)*34);return '<div style="display:flex;flex-direction:column;align-items:center;gap:5px;padding:8px 0;border-radius:12px;'+(r===meilleur?'background:rgba(229,201,132,.14);border:1px solid rgba(229,201,132,.5)':'border:1px solid transparent')+'"><span style="font-size:11px;color:#cdb8c8">'+JOURS[r.date.getDay()]+'</span><span style="font-weight:700;color:#fff6df">'+r.date.getDate()+'</span><span style="width:8px;height:'+h+'px;border-radius:4px;background:'+(c==='p'?'#e5c984':c==='r'?'#9b4a5c':'rgba(229,201,132,.45)')+'"></span></div>';}).join('')+'</div>'
   +(meilleur&&meilleur.score>0?'<p style="margin:12px 0 0;font-size:14px;color:#f4dfaa"><b>Meilleur jour :</b> '+esc(meilleur.date.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}))+'</p>':'')
   +blocDomaines(moyenneDomaines(res));
}
function rendreMois(box,res){
  const col=couleurs(res.map(r=>r.score));const premier=res[0].date;const decal=(premier.getDay()+6)%7;
  const porteurs=res.filter(r=>col(r.score)==='p').map(r=>r.date.getDate());const prudence=res.filter(r=>col(r.score)==='r').map(r=>r.date.getDate());
  let sig=[];res.forEach(r=>sig=sig.concat(r.sig));
  box.innerHTML=titre('Ton mois jour par jour')+'<div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;font-size:11px;color:#cdb8c8;text-align:center;margin-bottom:5px">'+['L','M','M','J','V','S','D'].map(j=>'<div>'+j+'</div>').join('')+'</div><div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px">'+'<div></div>'.repeat(decal)+res.map(r=>'<div title="'+esc(r.date.toLocaleDateString('fr-FR',{day:'numeric',month:'long'}))+'" style="aspect-ratio:1;display:flex;align-items:center;justify-content:center;border-radius:9px;font-size:13px;'+COL[col(r.score)]+'">'+(r.date.getDate()===1?'1<small style="font-size:8px;margin-left:1px">'+NOMS_MOIS[r.date.getMonth()].slice(0,3)+'</small>':r.date.getDate())+'</div>').join('')+'</div>'+LEGENDE
   +(porteurs.length?'<p style="margin:12px 0 0;font-size:14px;color:#f4dfaa"><b>Jours porteurs :</b> '+porteurs.join(', ')+'</p>':'')
   +(prudence.length?'<p style="margin:4px 0 0;font-size:14px;color:#e8b6c0"><b>À ménager :</b> '+prudence.join(', ')+'</p>':'')
   +blocDomaines(moyenneDomaines(res));
}
function rendreMoisGroupes(box,start,n,titreTxt){
  const pts=arguments[4]||[];if(!pts.length){box.innerHTML=titre(titreTxt)+'<div style="font-size:14px;color:#cdb8c8">Calcul impossible pour ce profil (heure de naissance nécessaire).</div>';return;}
  const moyen=pt=>{const v=Object.values(pt.scores||{});return v.length?v.reduce((a,b)=>a+b,0)/v.length:0;};
  const L=labels();
  if(n<=3){
    box.innerHTML=titre(titreTxt)+'<div style="display:flex;flex-direction:column;gap:8px">'+pts.map(pt=>{const [y,m]=pt.month.split('-').map(Number);const sc=pt.scores||{};const top=Object.keys(sc).filter(k=>L[k]).sort((a,b)=>sc[b]-sc[a]);const fort=top[0],faible=top[top.length-1];return '<div style="padding:12px 14px;border-radius:16px;background:rgba(255,246,223,.05)"><div style="display:flex;justify-content:space-between;align-items:center"><span style="'+CG+';font-size:21px;font-weight:600;color:#fff6df;text-transform:capitalize">'+NOMS_MOIS[m-1]+' '+y+'</span>'+points(note(moyen(pt)))+'</div><div style="font-size:13.5px;color:#cdb8c8;margin-top:4px">'+(fort&&sc[fort]>0.4?'Porteur pour <b style="color:#f4dfaa">'+esc(L[fort].toLowerCase())+'</b>':'Mois plutôt calme')+(faible&&sc[faible]<-0.4?' · à ménager : '+esc(L[faible].toLowerCase()):'')+'</div></div>';}).join('')+'</div>';
    return;
  }
  const vals=pts.map(moyen);if(vals.every(v=>Math.abs(v)<0.05)){box.innerHTML=titre(titreTxt)+'<div style="font-size:14px;color:#cdb8c8">Aucun mois ne se détache nettement : année plutôt régulière.</div>';return;}
  const lo=Math.min(...vals),hi=Math.max(...vals),max=Math.max(0.05,(hi-lo)/2),mid=(hi+lo)/2;const tri=pts.map((pt,i)=>({pt,v:vals[i]})).sort((a,b)=>b.v-a.v);
  const meilleurs=tri.slice(0,2).filter(x=>x.v>0).map(x=>NOMS_MOIS[Number(x.pt.month.split('-')[1])-1]);
  const delicats=tri.slice(-2).filter(x=>x.v<0).map(x=>NOMS_MOIS[Number(x.pt.month.split('-')[1])-1]);
  box.innerHTML=titre(titreTxt)+'<div style="display:grid;grid-template-columns:repeat('+pts.length+',minmax(0,1fr));gap:4px;align-items:end;height:120px">'+vals.map(v=>'<div style="height:'+(14+Math.round((v-lo)/(2*max)*100))+'px;border-radius:6px 6px 3px 3px;background:'+(v-mid>max*0.4&&v>0?'#e5c984':v-mid<-max*0.4&&v<0?'#9b4a5c':'rgba(229,201,132,.5)')+'"></div>').join('')+'</div><div style="display:grid;grid-template-columns:repeat('+pts.length+',minmax(0,1fr));gap:4px;margin-top:6px;font-size:10.5px;color:#cdb8c8;text-align:center">'+pts.map(pt=>'<div>'+NOMS_MOIS[Number(pt.month.split('-')[1])-1].slice(0,1).toUpperCase()+'</div>').join('')+'</div>'
   +'<p style="margin:10px 0 0;font-size:12.5px;color:#cdb8c8;text-align:center">Plus la barre est haute, plus le mois t’est favorable.</p>'+(meilleurs.length?'<p style="margin:12px 0 0;font-size:14px;color:#f4dfaa"><b>Tes meilleurs mois :</b> '+meilleurs.join(' et ')+'</p>':'')
   +(delicats.length?'<p style="margin:4px 0 0;font-size:14px;color:#e8b6c0"><b>Plus exigeants :</b> '+delicats.join(' et ')+'</p>':'');
}

function moisCalcules(start,n,fin){const s0=new Date(start.getFullYear(),start.getMonth(),1);const dates=[];for(let i=0;i<n;i++)[3,10,17,24].forEach(j=>dates.push(new Date(s0.getFullYear(),s0.getMonth()+i,j)));
  calculerJours(dates,res=>{const pts=[];for(let i=0;i<n;i++){const grp=res.slice(i*4,i*4+4);const m=new Date(s0.getFullYear(),s0.getMonth()+i,1);const sc={};Object.keys(labels()).forEach(k=>sc[k]=0);const md=moyenneDomaines(grp);Object.keys(md).forEach(k=>sc[k]=md[k]);pts.push({month:m.getFullYear()+'-'+String(m.getMonth()+1).padStart(2,'0'),scores:sc});}fin(pts);});}
let derniereCle='';
function verifier(){
  const page=document.getElementById('ap-page');if(!page)return;
  const nav=page.querySelector('.ap-forecast-period-nav');const ecran=page.querySelector('.ap-forecast-screen');
  if(!ecran||!nav){derniereCle='';return;}
  const per=periodeActive(page);if(!per)return;
  const start=debutPlage(page,per);const cle=per+'|'+iso(start);
  let box=page.querySelector('#apn-periode');
  if(box&&box.dataset.cle===cle)return;
  if(!box){box=document.createElement('section');box.id='apn-periode';box.setAttribute('aria-label','Aperçu de la période');nav.insertAdjacentElement('afterend',box);}
  box.dataset.cle=cle;box.style.cssText=carteStyle();
  box.innerHTML='<div style="font-size:13px;color:#cdb8c8">Calcul de la période…</div>';
  derniereCle=cle;
  try{AstroTruth.currentProfile&&AstroTruth.currentProfile();}catch(e){}
  if(per==='semaine'){calculerJours(joursPlage(start,7),res=>{if(box.dataset.cle===cle)rendreSemaine(box,res);});}
  else if(per==='mois'){calculerJours(joursPlage(start,31),res=>{if(box.dataset.cle===cle)rendreMois(box,res);});}
  else if(per==='trimestre'){moisCalcules(start,3,pts=>{if(box.dataset.cle===cle)rendreMoisGroupes(box,start,3,'Tes 3 mois',pts);});}
  else if(per==='annee'){moisCalcules(start,12,pts=>{if(box.dataset.cle===cle)rendreMoisGroupes(box,start,12,'Ton année en un coup d’œil',pts);});}
  else {calculerJours([start],res=>{if(box.dataset.cle!==cle)return;const r=res[0];box.innerHTML=titre('Ta journée par domaine')+(r.sig.length?blocDomaines(scoresDomaines(r.sig)):'<div style="font-size:14px;color:#cdb8c8">Peu d’influences marquées ce jour-là.</div>');});}
}
let attente=false;
new MutationObserver(()=>{if(attente)return;attente=true;setTimeout(()=>{attente=false;try{verifier();}catch(e){}},120);}).observe(document.documentElement,{childList:true,subtree:true});
})();
