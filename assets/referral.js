/* Astro Paquita — parrainage.
   - Écran de connexion : rappel du code de parrainage reçu par lien.
   - Onglet « Plus » : code personnel, partage, nombre de filleuls.
   - Après l'inscription : confirmation des jours Premium offerts. */
(function(){
'use strict';
if(window.__AP_REFERRAL__)return;
window.__AP_REFERRAL__=true;
const API='https://astro-paquita-backend.onrender.com';
function token(){try{return localStorage.getItem('astro-token')||'';}catch(e){return '';}}
function lire(k){try{return localStorage.getItem(k)||'';}catch(e){return '';}}
function esc(v){return String(v==null?'':v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
let infos=null,chargement=null;
function charger(){
  if(infos)return Promise.resolve(infos);
  if(!chargement)chargement=fetch(API+'/api/me/referral',{headers:{Authorization:'Bearer '+token()},cache:'no-store'})
    .then(r=>r.ok?r.json():null).then(d=>{infos=d;chargement=null;return d;}).catch(()=>{chargement=null;return null;});
  return chargement;
}
async function partager(d,box){
  const texte='Je découvre mon ciel avec Astro Paquita. Avec mon lien, tu as '+d.jours+' jours Premium offerts :';
  const msg=box.querySelector('.ap-ref-msg');
  try{
    if(navigator.share){await navigator.share({title:'Astro Paquita',text:texte,url:d.lien});return;}
  }catch(e){if(e&&e.name==='AbortError')return;}
  try{await navigator.clipboard.writeText(texte+' '+d.lien);msg.textContent='Lien copié : colle-le dans un message.';}
  catch(e){msg.textContent='Ton lien : '+d.lien;}
}
let indisponible=false;
function carte(page){
  if(indisponible||document.getElementById('ap-ref-card'))return;
  const box=document.createElement('div');box.id='ap-ref-card';box.className='apn-card';
  box.style.cssText='margin:0 0 14px;padding:16px 18px;border-radius:18px;background:#2a1633;border:1px solid rgba(255,246,223,.10);color:#f1e4ee';
  const apres=document.getElementById('ap-push-card');
  if(apres)apres.insertAdjacentElement('afterend',box);else (document.getElementById('apn-compte')||page).insertAdjacentElement('beforeend',box);
  box.innerHTML='<h3 style="margin:0 0 6px;font-family:Cormorant Garamond,Georgia,serif;font-size:22px;font-weight:600;color:#fff6df">🎁 Parrainage</h3><p style="margin:0">Chargement…</p>';
  charger().then(d=>{
    if(!d||!d.code){indisponible=true;box.remove();return;}
    box.innerHTML='<h3 style="margin:0 0 6px;font-family:Cormorant Garamond,Georgia,serif;font-size:22px;font-weight:600;color:#fff6df">🎁 Parrainage</h3>'
      +'<p style="margin:0 0 10px">Offre <b>'+d.jours+' jours Premium</b> à une personne qui s’inscrit avec ton lien, et reçois-en '+d.jours+' toi aussi.</p>'
      +'<p style="margin:0 0 10px;font-size:14px">Ton code : <b style="letter-spacing:.06em;color:#f4dfaa">'+esc(d.code)+'</b>'
      +(d.filleuls?' · '+d.filleuls+' filleul'+(d.filleuls>1?'s':'')+(d.jours_gagnes?' · '+d.jours_gagnes+' jours gagnés':''):'')+'</p>'
      +'<div class="ap-actions"><button class="ap-btn ap-btn-primary" data-ref="share">Partager mon lien</button></div>'
      +'<p class="ap-ref-msg" style="font-size:13px;margin:8px 0 0;overflow-wrap:anywhere"></p>';
    box.querySelector('[data-ref=share]').onclick=()=>partager(d,box);
  });
}
function noteConnexion(){
  const code=lire('ap-parrain');
  const carteAuth=document.querySelector('.ap-auth-card');
  if(!code||!carteAuth||document.getElementById('ap-ref-auth'))return;
  const n=document.createElement('div');n.id='ap-ref-auth';
  n.style.cssText='margin:0 0 12px;padding:10px 12px;border-radius:12px;background:rgba(201,168,76,.16);font-size:13px;line-height:1.45';
  n.innerHTML='🎁 Code de parrainage <b>'+esc(code)+'</b> : des jours Premium offerts en créant ton compte (onglet Inscription).';
  const tabs=carteAuth.querySelector('.ap-auth-tabs');
  (tabs||carteAuth.firstChild).insertAdjacentElement(tabs?'afterend':'beforebegin',n);
}
function confirmation(page){
  const ok=lire('ap-parrainage-ok');
  if(!ok||document.getElementById('ap-ref-ok'))return;
  let d={};try{d=JSON.parse(ok);}catch(e){}
  try{localStorage.removeItem('ap-parrainage-ok');}catch(e){}
  const n=document.createElement('div');n.id='ap-ref-ok';n.className='apn-card';
  n.style.cssText='margin:0 0 14px;padding:14px 16px;border-radius:16px';
  n.innerHTML='🎁 <b>'+(Number(d.jours)||7)+' jours Premium offerts</b>'+(d.parrain?' grâce à '+esc(d.parrain):'')+'. Bonne découverte !';
  page.insertAdjacentElement('afterbegin',n);
  setTimeout(()=>n.remove(),12000);
}
function verifier(){
  noteConnexion();
  if(!token())return;
  const page=document.getElementById('ap-page');if(!page)return;
  confirmation(page);
  if(document.getElementById('apn-compte'))carte(page);
}
new MutationObserver(verifier).observe(document.documentElement,{childList:true,subtree:true});
verifier();
})();
