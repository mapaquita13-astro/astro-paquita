
(function(){
'use strict';
function v101Profiles(){try{return typeof getProfils==='function'?(getProfils()||{}):{};}catch(e){return {};}}
function v101ActiveKey(){
  const all=v101Profiles();
  const sel=document.getElementById('v37-profile-select');
  if(sel&&sel.value&&all[sel.value])return sel.value;
  const k=localStorage.getItem('astro_paquita_profil_actif_v38')||'';
  if(k&&all[k])return k;
  return Object.keys(all)[0]||'';
}
function v101ShortName(name){
  const first=String(name||'').trim().split(/\s+/)[0]||'';
  if(!first) return 'Profil';
  return first.slice(0,4);
}
window.v101RefreshTopProfileButton=function(){
  const btn=document.getElementById('v100-profile-btn'); if(!btn) return;
  const all=v101Profiles(),k=v101ActiveKey(),p=k&&all[k]?all[k]:null;
  const full=(p&&(p.prenom||k))?String(p.prenom||k).trim().split(/\s+/)[0]:'';
  if(window.matchMedia('(max-width:700px)').matches){
    btn.textContent=v101ShortName(full);
    btn.title=full?('Profil : '+full):'Voir ou modifier le profil';
    btn.setAttribute('aria-label',full?('Profil de '+full):'Voir ou modifier le profil');
  }else{
    btn.textContent=full?('Profil · '+full):'Profil';
    btn.title=full?('Profil : '+full):'Voir ou modifier le profil';
    btn.setAttribute('aria-label',full?('Profil de '+full):'Voir ou modifier le profil');
  }
};
function install(){
  v101RefreshTopProfileButton();
  const sel=document.getElementById('v37-profile-select');
  if(sel){sel.addEventListener('change',()=>setTimeout(v101RefreshTopProfileButton,30));sel.addEventListener('input',()=>setTimeout(v101RefreshTopProfileButton,30));}
  window.addEventListener('resize',v101RefreshTopProfileButton);
  setTimeout(v101RefreshTopProfileButton,250);
  setTimeout(v101RefreshTopProfileButton,1200);
  const mo=new MutationObserver(()=>setTimeout(v101RefreshTopProfileButton,20));
  const dock=document.getElementById('v37-profile-dock'); if(dock) mo.observe(dock,{childList:true,subtree:true,characterData:true});
}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
