
(function(){
'use strict';

// 1) Ma question n'est plus proposée au public : aucun appel IA ne peut être lancé depuis ce module.
function v98HideQuestionUI(){
  document.querySelectorAll("button[onclick*='question']").forEach(b=>{
    const oc=String(b.getAttribute('onclick')||'');
    if(oc.includes("irVersModule('question')")||oc.includes("switchMod('question'")) b.style.display='none';
  });
  const mod=document.getElementById('mod-question'); if(mod)mod.style.display='none';
  document.querySelectorAll('.cabinet-plan-row').forEach(r=>{if(/question offerte/i.test(r.textContent||''))r.style.display='none';});
  document.querySelectorAll('#v30-profil tr').forEach(r=>{if(/questions astrologiques/i.test(r.textContent||''))r.style.display='none';});
  document.querySelectorAll("button[onclick*='acheterPackQuestions']").forEach(b=>b.style.display='none');
}

// 2) Situation personnelle désormais attachée au profil actif (avec compatibilité de l'ancien Journal).
function v98ActiveKey(){
  try{const p=typeof getProfils==='function'?getProfils():{};let k=localStorage.getItem('astro_paquita_profil_actif_v38')||'';if(k&&p[k])return k;const s=document.getElementById('v37-profile-select');if(s&&s.value&&p[s.value])return s.value;return Object.keys(p).length===1?Object.keys(p)[0]:'';}catch(e){return '';}
}
const v98OldGetContext=typeof apGetLifeContext==='function'?apGetLifeContext:null;
const v98OldSetContext=typeof apSetLifeContext==='function'?apSetLifeContext:null;
window.apGetLifeContext = function(){
  try{const all=typeof getProfils==='function'?getProfils():{},k=v98ActiveKey();if(k&&all[k]&&all[k].life_context)return all[k].life_context;}catch(e){}
  return v98OldGetContext?v98OldGetContext():{};
};
window.apSetLifeContext = function(ctx){
  if(v98OldSetContext)try{v98OldSetContext(ctx);}catch(e){}
  try{const all=typeof getProfils==='function'?getProfils():{},k=v98ActiveKey();if(k&&all[k]){all[k]={...all[k],life_context:{...(ctx||{}),updatedAt:new Date().toISOString()}};setProfils(all);}}catch(e){}
};

window.v98OpenProfile=function(){
  const all=typeof getProfils==='function'?getProfils():{},k=v98ActiveKey(),p=k?all[k]:null;
  if(!p){ if(typeof scrollVersSaisie==='function')scrollVersSaisie(); return; }
  const gender=p.genre==='F'?'Femme':p.genre==='H'?'Homme':p.genre==='N'?'Autre':'Non renseigné';
  document.getElementById('v98-p-name').textContent=p.prenom||k;
  document.getElementById('v98-p-birth').textContent=[p.date||'—',p.heure||''].filter(Boolean).join(' · ');
  document.getElementById('v98-p-place').textContent=p.ville||'—';
  document.getElementById('v98-p-gender').textContent=gender;
  const c=apGetLifeContext()||{};
  [['relationship','v98-life-relationship'],['activity','v98-life-activity'],['children','v98-life-children'],['housing','v98-life-housing']].forEach(([x,id])=>{const e=document.getElementById(id);if(e)e.value=c[x]||'';});
  const msg=document.getElementById('v98-profile-msg');if(msg)msg.textContent='';
  const m=document.getElementById('v98-profile-modal');m.classList.add('open');m.setAttribute('aria-hidden','false');
};
window.v98CloseProfile=function(){const m=document.getElementById('v98-profile-modal');if(m){m.classList.remove('open');m.setAttribute('aria-hidden','true');}};
window.v98SaveProfileContext=function(){
  const k=v98ActiveKey();if(!k){return;}
  const ctx={relationship:document.getElementById('v98-life-relationship').value,activity:document.getElementById('v98-life-activity').value,children:document.getElementById('v98-life-children').value,housing:document.getElementById('v98-life-housing').value};
  apSetLifeContext(ctx);
  const msg=document.getElementById('v98-profile-msg');if(msg)msg.textContent='✓ Situation enregistrée dans ce profil.';
  v98RefreshProfileCard();
};
let V98_EDITING_KEY='';
window.v98EditBirthProfile=function(){
  const all=typeof getProfils==='function'?getProfils():{},k=v98ActiveKey(),p=k?all[k]:null;if(!p)return;
  V98_EDITING_KEY=k;
  if(typeof v37RemplirChampsProfil==='function')v37RemplirChampsProfil(p);
  else if(typeof chargerProfil==='function'){const s=document.getElementById('profils-select');if(s){s.value=k;chargerProfil();}}
  v98CloseProfile();
  const sec=document.getElementById('section-saisie');if(sec){sec.classList.add('visible');sec.scrollIntoView({behavior:'smooth',block:'start'});}
  const msg=document.getElementById('profils-msg');if(msg){msg.textContent='Vous modifiez le profil « '+(p.prenom||k)+' ». Enregistrez pour mettre à jour ce profil.';msg.classList.add('vis');}
};

// Une modification d'un profil remplace l'ancien au lieu de donner l'impression d'en recréer un.
if(typeof window.sauvegarderProfil==='function'&&!window.__v98SaveWrapped){
  window.__v98SaveWrapped=true;
  const oldSave=window.sauvegarderProfil;
  window.sauvegarderProfil=sauvegarderProfil=function(){
    const oldKey=V98_EDITING_KEY, oldAll=typeof getProfils==='function'?getProfils():{}, oldP=oldKey?oldAll[oldKey]:null, oldCtx=oldP&&oldP.life_context?oldP.life_context:(typeof apGetLifeContext==='function'?apGetLifeContext():{});
    const r=oldSave.apply(this,arguments);
    if(oldKey){
      const prenom=document.getElementById('s-prenom').value.trim(),date=document.getElementById('s-date').value.trim(),newKey=prenom+' ('+date+')';
      const all=getProfils();if(!all[newKey])return r;all[newKey].life_context=oldCtx||{};if(oldKey!==newKey)delete all[oldKey];setProfils(all);localStorage.setItem('astro_paquita_profil_actif_v38',newKey);if(typeof v37ChangerProfil==='function')v37ChangerProfil(newKey);V98_EDITING_KEY='';
      const m=document.getElementById('profils-msg');if(m){m.textContent='Profil mis à jour.';m.classList.add('vis');}
    }
    v98RefreshProfileCard();return r;
  };
}

// Le Journal redevient un vrai journal : la situation personnelle n'y est plus cachée.
if(typeof window.apJournalHtml==='function'||typeof apJournalHtml==='function'){
  window.apJournalHtml = apJournalHtml = function(){return `<div class="ap-panel"><h2 data-ap="journal_title"></h2><p class="ap-muted" data-ap="journal_sub"></p><div class="ap-form-row"><div class="ap-field"><label data-ap="date"></label><input id="ap-jdate" type="date"></div><div class="ap-field"><label data-ap="category"></label><select id="ap-jcat"><option value="general">${apT('general')}</option><option value="work">${apT('work')}</option><option value="money">${apT('money')}</option><option value="love">${apT('love')}</option><option value="family">${apT('family')}</option><option value="home">${apT('home')}</option><option value="studies">${apT('studies')}</option></select></div></div><div class="ap-field" style="margin-top:.65rem"><label data-ap="note"></label><textarea id="ap-jtext"></textarea></div><button class="ap-btn gold" onclick="apAddJournal()" data-ap="journal_add"></button><div id="ap-journal-list" class="ap-journal-list"></div></div><div class="ap-panel"><h2 data-ap="saved_windows"></h2><div id="ap-window-list" class="ap-window-list"></div></div><div class="ap-panel"><h3 data-ap="notification_title"></h3><p class="ap-muted" data-ap="notification_explain"></p><button class="ap-btn" onclick="apEnableNotifications()" data-ap="notification_enable"></button></div>`;};
}

function v98LifeText(c){
  const r={single:'Célibataire',couple:'En couple',complicated:'Situation compliquée'},a={student:'Études / formation',employee:'Salarié(e)',self_employed:'Indépendant(e)',unemployed:'Sans emploi',retired:'Retraité(e)',other:'Autre'},ch={none:'Sans enfant',yes:'Avec enfant(s)'},h={owner:'Propriétaire',tenant:'Locataire',hosted:'Hébergé(e)',other:'Autre logement'};
  return [r[c.relationship],a[c.activity],ch[c.children],h[c.housing]].filter(Boolean).join(' · ')||'Situation actuelle non renseignée';
}
function v98EnsureProfileCard(){
  const screen=document.getElementById('v30-profil'),content=screen&&screen.querySelector('.v30-content');if(!content||document.getElementById('v98-v30-profile-card'))return;
  const top=content.querySelector('.v30-profile-top');const d=document.createElement('div');d.id='v98-v30-profile-card';d.innerHTML=`<div class="v98-v30-head"><strong>Mon profil astrologique</strong><button class="v30-outline-btn" onclick="return v100OpenProfile(event)">Voir / modifier</button></div><div id="v98-v30-details" class="v98-v30-details">Choisissez un profil pour afficher ses informations.</div>`;if(top)top.insertAdjacentElement('afterend',d);else content.prepend(d);
}
window.v98RefreshProfileCard=function(){
  v98EnsureProfileCard();const d=document.getElementById('v98-v30-details');if(!d)return;const all=typeof getProfils==='function'?getProfils():{},k=v98ActiveKey(),p=k?all[k]:null;if(!p){d.textContent='Choisissez un profil pour afficher ses informations.';return;}const c=apGetLifeContext()||{};d.innerHTML=`<b>${String(p.prenom||k).replace(/[<>&]/g,'')}</b> · ${String(p.date||'').replace(/[<>&]/g,'')} ${p.heure?'à '+String(p.heure).replace(/[<>&]/g,''):''}<br>${String(p.ville||'').replace(/[<>&]/g,'')}<br>${v98LifeText(c)}`;
};

// 3) Attente cosmique. Compteur pour supporter les appels imbriqués sans clignotement.
let V98_BUSY_COUNT=0,V98_BUSY_TIMER=null;
function v98BusyShow(){V98_BUSY_COUNT++;clearTimeout(V98_BUSY_TIMER);V98_BUSY_TIMER=setTimeout(()=>{const e=document.getElementById('ap-cosmic-loader');if(e){e.classList.add('show');e.setAttribute('aria-hidden','false');document.body.classList.add('v98-busy');}},120);}
function v98BusyHide(){V98_BUSY_COUNT=Math.max(0,V98_BUSY_COUNT-1);if(V98_BUSY_COUNT)return;clearTimeout(V98_BUSY_TIMER);const e=document.getElementById('ap-cosmic-loader');if(e){e.classList.remove('show');e.setAttribute('aria-hidden','true');document.body.classList.remove('v98-busy');}}
window.apCosmicBusyStart=v98BusyShow;window.apCosmicBusyStop=v98BusyHide;
function v98WrapBusy(name){
  const fn=window[name];if(typeof fn!=='function'||fn.__v98busy)return;
  const wrapped=async function(){v98BusyShow();try{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return await fn.apply(this,arguments);}finally{v98BusyHide();}};wrapped.__v98busy=true;window[name]=wrapped;
}
function v98InstallBusy(){['genererNatal','lancerPrev','lancerFenetre','genererEvenements','analyserSynastrie','analyserPrevisionsSynastrie','apRunDashboard','apRunTimeline','apFindAvoid'].forEach(v98WrapBusy);if(typeof window.appelerClaude==='function'&&!window.appelerClaude.__v98busy){const old=window.appelerClaude;const wrapped=async function(){v98BusyShow();try{return await old.apply(this,arguments);}finally{v98BusyHide();}};wrapped.__v98busy=true;window.appelerClaude=wrapped;}}

function v98Install(){
  v98HideQuestionUI();v98EnsureProfileCard();v98RefreshProfileCard();v98InstallBusy();
  const modal=document.getElementById('v98-profile-modal');if(modal)modal.addEventListener('click',e=>{if(e.target===modal)v98CloseProfile();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')v98CloseProfile();});
  // Réactualiser la carte dès que le profil actif change.
  const sel=document.getElementById('v37-profile-select');if(sel)sel.addEventListener('change',()=>setTimeout(v98RefreshProfileCard,100));
  setTimeout(v98HideQuestionUI,300);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',v98Install,{once:true});else setTimeout(v98Install,0);
})();
