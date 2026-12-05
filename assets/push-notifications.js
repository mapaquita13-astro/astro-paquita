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
  if(top.Notification.permission==='denied')throw new Error('BLOQUE');
  const perm=await top.Notification.requestPermission();
  if(perm!=='granted')throw new Error(perm==='denied'?'BLOQUE':'REFUSE');
  const reg=await enregistrement();await nav.serviceWorker.ready;
  const {publicKey}=await (await fetch(API+'/api/push/public-key',{cache:'no-store'})).json();
  let sub=await reg.pushManager.getSubscription();
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:versCle(publicKey)});
  await api('/api/me/push/subscribe',{subscription:sub.toJSON()});
}
async function desactiver(){const sub=await abonnementActuel();if(sub){try{await api('/api/me/push/unsubscribe',{endpoint:sub.endpoint});}catch(e){}await sub.unsubscribe();}}

const AIDE='<ol style="margin:6px 0 0;padding-left:18px;line-height:1.5"><li>Touche le cadenas à gauche de l’adresse.</li><li>Autorisations → Notifications → Autoriser.</li><li>Recharge la page et réessaie.</li></ol>';
function afficherErreur(zone,e){
  const code=e&&e.message;
  if(code==='REFUSE'){zone.innerHTML='Notifications non autorisées.';return;}
  if(code!=='BLOQUE'){zone.textContent=(e&&e.message)||'Action impossible.';return;}
  zone.innerHTML='<span style="display:flex;justify-content:space-between;gap:10px;align-items:center"><span>Ton navigateur bloque les notifications. <a href="#" data-aide style="color:inherit;font-weight:700;text-decoration:underline">Comment faire ?</a></span><button type="button" data-fermer aria-label="Fermer" style="flex:0 0 32px;height:32px;border:0;border-radius:50%;background:rgba(127,127,127,.18);color:inherit;font-size:16px;cursor:pointer">✕</button></span><div data-detail hidden style="font-size:13px"></div>';
  zone.querySelector('[data-aide]').onclick=ev=>{ev.preventDefault();const d=zone.querySelector('[data-detail]');d.innerHTML=AIDE;d.hidden=!d.hidden;};
  zone.querySelector('[data-fermer]').onclick=()=>{zone.innerHTML='';};
}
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
  box.innerHTML='<h3 style="margin:0 0 6px;font-family:Cormorant Garamond,Georgia,serif;font-size:22px;font-weight:600;color:#fff6df">🔔 Notification du jour</h3>'+html+'<p class="ap-push-msg" style="font-size:13px;opacity:.85;margin:8px 0 0"></p>';
  box.querySelectorAll('[data-push]').forEach(b=>b.onclick=async()=>{
    b.disabled=true;
    try{
      const a=b.dataset.push;
      if(a==='on'){await activer();await rendre(box);msg('Notification activée.');return;}
      if(a==='off'){await desactiver();await rendre(box);msg('Notification désactivée sur cet appareil.');return;}
      if(a==='test'){await api('/api/me/push/test');msg('Test envoyé : la notification doit arriver dans quelques secondes.');}
    }catch(e){afficherErreur(box.querySelector('.ap-push-msg'),e);}
    finally{b.disabled=false;}
  });
}
function injecter(){
  if(!token())return;
  const page=document.getElementById('ap-page');if(!page)return;
  // Page Profil (onglet « Plus ») : encart en haut de la page.
  if(document.getElementById('apn-compte')&&!document.getElementById('ap-push-card')){
    const box=document.createElement('div');box.id='ap-push-card';box.className='apn-card';
    box.style.cssText='margin:0 0 14px;padding:16px 18px;border-radius:18px;background:#2a1633;border:1px solid rgba(255,246,223,.10);color:#f1e4ee';
    (document.getElementById('apn-compte')||page).insertAdjacentElement('afterbegin',box);
    rendre(box).catch(()=>{box.innerHTML='';box.style.display='none';});
  }
  // Accueil : bandeau tant que la notification n'est pas activée (masquable).
  const hero=page.querySelector('.apx-home > .apx-hero');
  if(hero&&!document.getElementById('ap-push-home')&&supporte()){
    let masque=false;try{masque=localStorage.getItem('ap-push-home-masque')==='1';}catch(e){}
    if(masque||top.Notification.permission==='denied')return;
    const box=document.createElement('div');box.id='ap-push-home';box.className='apn-card';
    box.style.cssText='margin:14px 0;padding:14px 16px;border-radius:18px;display:none;background:#2a1633;border:1px solid rgba(255,246,223,.10);color:#f1e4ee';
    hero.insertAdjacentElement('afterend',box);
    abonnementActuel().then(sub=>{
      if(sub&&top.Notification.permission==='granted'){box.remove();return;}
      box.style.display='block';
      box.innerHTML='<p style="margin:0 0 10px"><b>🔔 Ton ciel du jour chaque matin</b><br><span style="font-size:14px;opacity:.85">Un rappel vers 8h30 quand ta lecture du jour est prête.</span></p><div class="ap-actions"><button class="ap-btn ap-btn-primary" data-h="on">Activer</button><button class="ap-btn ap-btn-outline" data-h="non">Plus tard</button></div><p class="ap-push-msg" style="font-size:13px;margin:8px 0 0"></p>';
      box.querySelector('[data-h=non]').onclick=()=>{try{localStorage.setItem('ap-push-home-masque','1');}catch(e){}box.remove();};
      box.querySelector('[data-h=on]').onclick=async(ev)=>{ev.target.disabled=true;try{await activer();box.innerHTML='<p style="margin:0">🔔 Notification activée : à demain matin !</p>';setTimeout(()=>box.remove(),4000);}catch(e){afficherErreur(box.querySelector('.ap-push-msg'),e);ev.target.disabled=false;}};
    }).catch(()=>box.remove());
  }
}
new MutationObserver(injecter).observe(document.documentElement,{childList:true,subtree:true});
injecter();
})();
