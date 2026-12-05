
(function(){
'use strict';

function v99EscText(x){return String(x==null?'':x).replace(/[<>&]/g,'');}
function v99Profiles(){try{return typeof getProfils==='function'?(getProfils()||{}):{};}catch(e){return {};}}
function v99ResolveProfileKey(){
  const all=v99Profiles(),sel=document.getElementById('v37-profile-select');
  const selected=sel&&sel.value&&all[sel.value]?sel.value:'';
  const active=localStorage.getItem('astro_paquita_profil_actif_v38')||'';
  if(selected)return selected;
  if(active&&all[active])return active;
  if(window.USER){const k=Object.keys(all).find(x=>String(all[x]?.prenom||'')===String(USER.prenom||'')&&String(all[x]?.date||'')===String(USER.dateRaw||''));if(k)return k;}
  return Object.keys(all)[0]||'';
}

window.v99OpenProfileFromNav=function(){
  try{if(typeof majMobileNav==='function')majMobileNav('compte');}catch(e){}
  const all=v99Profiles(),k=v99ResolveProfileKey();
  if(!k||!all[k]){ if(typeof scrollVersSaisie==='function')scrollVersSaisie(); return; }
  localStorage.setItem('astro_paquita_profil_actif_v38',k);
  const sel=document.getElementById('v37-profile-select');if(sel)sel.value=k;
  try{if(typeof v37ChangerProfil==='function')v37ChangerProfil(k);}catch(e){}
  // Le bouton Profil doit ouvrir le profil, jamais la modale de compte.
  if(typeof window.v98OpenProfile==='function'){window.v98OpenProfile();return;}
};

function v99CleanQuestionUI(){
  document.querySelectorAll("button[onclick*='acheterPackQuestions'],button[onclick*=\"irVersModule('question')\"],button[onclick*=\"switchMod('question'\"]").forEach(e=>e.remove());
  const q=document.getElementById('mod-question');if(q)q.remove();
  const cq=document.getElementById('compte-questions');if(cq)cq.remove();
  document.querySelectorAll('.cabinet-plan-row').forEach(r=>{if(/question offerte|questions astrologiques|pack/i.test(r.textContent||''))r.remove();});
  document.querySelectorAll('#v30-profil tr').forEach(r=>{if(/questions astrologiques|question offerte|packs? séparés/i.test(r.textContent||''))r.remove();});
};

function v99RemoveContextFromJournal(){
  // Le contexte personnel vit désormais dans Profil, pas dans Journal.
  const ids=['ap-life-relationship','ap-life-activity','ap-life-children','ap-life-housing'];
  for(const id of ids){const e=document.getElementById(id);if(e){const panel=e.closest('.ap-panel');if(panel)panel.remove();break;}}
}

// Le visuel cosmique doit apparaître dès qu'un ancien progress-wrap est visible,
// même si une fonction n'a pas pu être enveloppée par le wrapper V98.
let V99_PROGRESS_VISIBLE=false;
function v99AnyProgressVisible(){
  return [...document.querySelectorAll('.progress-wrap')].some(e=>{const s=getComputedStyle(e);return s.display!=='none'&&s.visibility!=='hidden'&&e.offsetParent!==null;});
}
function v99SyncCosmicLoader(){
  const loader=document.getElementById('ap-cosmic-loader'),visible=v99AnyProgressVisible();if(!loader)return;
  V99_PROGRESS_VISIBLE=visible;
  if(visible){loader.classList.add('show');loader.setAttribute('aria-hidden','false');document.body.classList.add('v99-progress-busy');}
  else{document.body.classList.remove('v99-progress-busy');if(!document.body.classList.contains('v98-busy')){loader.classList.remove('show');loader.setAttribute('aria-hidden','true');}}
}
function v99InstallProgressObserver(){
  const obs=new MutationObserver(()=>requestAnimationFrame(v99SyncCosmicLoader));
  document.querySelectorAll('.progress-wrap').forEach(e=>obs.observe(e,{attributes:true,attributeFilter:['style','class'],subtree:true,childList:true,characterData:true}));
  // Certains modules changent directement la largeur/texte avant l'affichage du bloc.
  setInterval(v99SyncCosmicLoader,250);
}

function v99StableProfileSelection(){
  const sel=document.getElementById('v37-profile-select');if(!sel)return;
  const sync=()=>{const all=v99Profiles(),k=sel.value&&all[sel.value]?sel.value:v99ResolveProfileKey();if(k&&all[k]){localStorage.setItem('astro_paquita_profil_actif_v38',k);sel.value=k;setTimeout(()=>{if(all[k])sel.value=k;},80);}};
  sel.addEventListener('change',sync);
  sel.addEventListener('input',sync);
}

function v99Install(){
  v99CleanQuestionUI();
  v99RemoveContextFromJournal();
  v99StableProfileSelection();
  v99InstallProgressObserver();
  const btn=document.getElementById('v99-profile-btn');if(btn)btn.addEventListener('click',e=>{e.preventDefault();v99OpenProfileFromNav();});
  // Des composants mobiles sont ajoutés après DOMContentLoaded : refaire le nettoyage une fois.
  setTimeout(()=>{v99CleanQuestionUI();v99RemoveContextFromJournal();try{if(typeof v98EnsureProfileCard==='function')v98EnsureProfileCard();if(typeof v98RefreshProfileCard==='function')v98RefreshProfileCard();}catch(e){}},500);
  setTimeout(v99CleanQuestionUI,1600);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',v99Install,{once:true});else setTimeout(v99Install,0);
})();
