
(function(){
'use strict';
function profiles(){try{return typeof getProfils==='function'?(getProfils()||{}):JSON.parse(localStorage.getItem('astra_profils')||'{}');}catch(e){return {};}}
function activeKey(all){
  const sel=document.getElementById('v37-profile-select');
  if(sel&&sel.value&&all[sel.value])return sel.value;
  const k=localStorage.getItem('astro_paquita_profil_actif_v38')||'';
  if(k&&all[k])return k;
  try{if(window.USER){const found=Object.keys(all).find(x=>String(all[x]?.prenom||'')===String(USER.prenom||'')&&(String(all[x]?.date||'')===String(USER.dateRaw||'')||String(all[x]?.date||'')===String(USER.dateISO||'')));if(found)return found;}}catch(e){}
  return Object.keys(all)[0]||'';
}
function text(id,v){const e=document.getElementById(id);if(e)e.textContent=v||'—';}
function val(id,v){const e=document.getElementById(id);if(e)e.value=v||'';}
function lifeContext(p){if(p&&p.life_context)return p.life_context;try{if(typeof apGetLifeContext==='function')return apGetLifeContext()||{};}catch(e){}return {};}
function forceOpenModal(){
  const m=document.getElementById('v98-profile-modal');if(!m)return false;
  m.style.display='flex';m.style.visibility='visible';m.style.opacity='1';m.style.pointerEvents='auto';
  m.classList.add('open','v100-open');m.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';return true;
}
window.v100CloseProfile=function(){
  const m=document.getElementById('v98-profile-modal');if(!m)return false;
  m.classList.remove('open','v100-open');m.setAttribute('aria-hidden','true');m.style.display='none';m.style.visibility='';m.style.opacity='';m.style.pointerEvents='';document.body.style.overflow='';return false;
};
window.v100OpenProfile=function(ev){
  try{if(ev){ev.preventDefault();ev.stopPropagation();if(ev.stopImmediatePropagation)ev.stopImmediatePropagation();}}catch(e){}
  const all=profiles(),k=activeKey(all),p=k?all[k]:null;
  if(!p){
    text('v98-p-name','Aucun profil sélectionné');text('v98-p-birth','—');text('v98-p-place','—');text('v98-p-gender','—');
    val('v98-life-relationship','');val('v98-life-activity','');val('v98-life-children','');val('v98-life-housing','');
    const msg=document.getElementById('v98-profile-msg');if(msg)msg.textContent='Choisissez un nom en haut, ou utilisez le bouton + pour créer votre profil.';
    forceOpenModal();return false;
  }
  localStorage.setItem('astro_paquita_profil_actif_v38',k);
  const sel=document.getElementById('v37-profile-select');if(sel){sel.value=k;setTimeout(()=>{if(all[k])sel.value=k;},100);}
  try{if(typeof v37ChangerProfil==='function')v37ChangerProfil(k);}catch(e){}
  const gender=p.genre==='F'?'Femme':p.genre==='H'?'Homme':p.genre==='N'?'Autre':'Non renseigné';
  text('v98-p-name',p.prenom||k);text('v98-p-birth',[p.date||'—',p.heure||''].filter(Boolean).join(' · '));text('v98-p-place',p.ville||'—');text('v98-p-gender',gender);
  const c=lifeContext(p);val('v98-life-relationship',c.relationship);val('v98-life-activity',c.activity);val('v98-life-children',c.children);val('v98-life-housing',c.housing);
  const msg=document.getElementById('v98-profile-msg');if(msg)msg.textContent='';
  forceOpenModal();return false;
};
function install(){
  const close=document.querySelector('#v98-profile-modal .v98-profile-close');if(close)close.setAttribute('onclick','return v100CloseProfile()');
  const modal=document.getElementById('v98-profile-modal');if(modal)modal.addEventListener('click',function(e){if(e.target===modal)v100CloseProfile();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')v100CloseProfile();});
  document.addEventListener('click',function(e){const b=e.target&&e.target.closest?e.target.closest('#v100-profile-btn'):null;if(b)v100OpenProfile(e);},true);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
