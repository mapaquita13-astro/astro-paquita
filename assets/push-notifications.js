/* Astro Paquita — notification du jour (8h30).
   Ajoute un encart sur la page Profil pour activer, tester ou couper la notification. */
(function(){
'use strict';
if(window.__AP_PUSH__)return;
window.__AP_PUSH__=true;
const API='https://astro-paquita-backend.onrender.com';
const top=(()=>{try{return window.top.navigator?window.top:window;}catch(e){return window;}})();
const nav=top.navigator||navigator;
function token(){try{return localStorage.getItem('astro-token')||'';}catch(e){return '';}}
function supporte(){return 'serviceWorker' in nav&&'PushManager' in top&&'Notification' in top;}
function ios(){return /iphone|ipad|ipod/i.test(nav.userAgent||'');}
function installee(){try{return top.matchMedia('(display-mode: standalone)').matches||nav.standalone===true;}catch(e){return false;}}
function versCle(b64){const p='='.repeat((4-b64.length%4)%4);const s=atob((b64+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(s,c=>c.charCodeAt(0));}
async function enregistrement(){return nav.serviceWorker.register('/sw.js',{scope:'/'});}
async function abonnementActuel(){try{const reg=await nav.serviceWorker.getRegistration('/');return reg?await reg.pushManager.getSubscription():null;}catch(e){return null;}}
async function api(path,body){const r=await fetch(API+path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token()},body:JSON.stringify(body||{})});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.erreur||('Erreur '+r.status));return d;}
async function activer(){
  const perm=await top.Notification.requestPermission();
  if(perm!=='granted')throw new Error('Notifications refusées. Autorise-les dans les réglages du navigateur pour ce site.');
  const reg=await enregistrement();await nav.serviceWorker.ready;
  const {publicKey}=await (await fetch(API+'/api/push/public-key',{cache:'no-store'})).json();
  let sub=await reg.pushManager.getSubscription();
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:versCle(publicKey)});
  await api('/api/me/push/subscribe',{subscription:sub.toJSON()});
}
async function desactiver(){const sub=await abonnementActuel();if(sub){try{await api('/api/me/push/unsubscribe',{endpoint:sub.endpoint});}catch(e){}await sub.unsubscribe();}}
async function rendre(box){
  const msg=t=>{box.querySelector('.ap-push-msg').textContent=t||'';};
  let html='';
  if(!supporte()){
    html=ios()&&!installee()
      ?'<p>Sur iPhone, ajoute d’abord Astro Paquita à l’écran d’accueil (Partager → « Sur l’écran d’accueil »), puis ouvre-le depuis l’icône pour activer la notification.</p>'
      :'<p>Ce navigateur ne permet pas les notifications.</p>';
  }else{
    const sub=await abonnementActuel();
    const actif=!!sub&&top.Notification.permission==='granted';
    html=actif
      ?'<p>🔔 Activée sur cet appareil : chaque matin vers 8h30.</p><div class="ap-actions"><button class="ap-btn ap-btn-outline" data-push="test">Envoyer un test</button><button class="ap-btn ap-btn-outline" data-push="off">Désactiver</button></div>'
      :'<p>Reçois chaque matin vers 8h30 un rappel « Ton ciel du jour est prêt ».</p><div class="ap-actions"><button class="ap-btn ap-btn-primary" data-push="on">🔔 Activer la notification du jour</button></div>';
  }
  box.innerHTML='<h3 style="margin:0 0 6px">Notification du jour</h3>'+html+'<p class="ap-push-msg" style="font-size:13px;opacity:.85;margin:8px 0 0"></p>';
  box.querySelectorAll('[data-push]').forEach(b=>b.onclick=async()=>{
    b.disabled=true;
    try{
      const a=b.dataset.push;
      if(a==='on'){await activer();await rendre(box);msg('Notification activée.');return;}
      if(a==='off'){await desactiver();await rendre(box);msg('Notification désactivée sur cet appareil.');return;}
      if(a==='test'){await api('/api/me/push/test');msg('Test envoyé : la notification doit arriver dans quelques secondes.');}
    }catch(e){msg(e.message||'Action impossible.');}
    finally{b.disabled=false;}
  });
}
function injecter(){
  const ancre=document.getElementById('ap-profile-account');
  if(!ancre||document.getElementById('ap-push-card')||!token())return;
  const bloc=ancre.closest('.ap-actions');if(!bloc)return;
  const box=document.createElement('div');box.id='ap-push-card';box.className='ap-card';
  box.style.cssText='margin-top:16px;padding:16px;border-radius:16px';
  bloc.insertAdjacentElement('afterend',box);
  rendre(box).catch(()=>{box.remove();});
}
new MutationObserver(injecter).observe(document.documentElement,{childList:true,subtree:true});
injecter();
})();
