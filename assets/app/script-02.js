
(function(){
  function isMobile(){return window.matchMedia('(max-width:700px)').matches;}
  window.v30ShowScreen=function(name){
    if(!isMobile()) return;
    const app=document.getElementById('v30-app'); if(!app) return;

    // V40 — navigation basse : ferme le formulaire/module avant de changer d'écran
    // Quand on vient d'un formulaire ou d'un module, ceux-ci restaient visibles
    // au-dessus de l'application mobile. On les ferme explicitement avant de
    // changer d'onglet pour que la navigation du bas réagisse immédiatement.
    const modules=document.getElementById('section-modules');
    const saisie=document.getElementById('section-saisie');
    if(modules) modules.classList.remove('visible');
    if(saisie) saisie.classList.remove('visible');
    try { if(typeof masquerVitrine==='function') masquerVitrine(); } catch(e) {}

    app.classList.remove('v30-hidden');
    document.querySelectorAll('.v30-screen').forEach(s=>s.classList.toggle('actif',s.id==='v30-'+name));
    document.querySelectorAll('.v30-nav-btn').forEach(b=>b.classList.toggle('actif',b.dataset.v30===name));
    requestAnimationFrame(()=>window.scrollTo({top:0,behavior:'auto'}));
    if(name==='profil') v30RefreshProfile();
  };
  window.v30Sync=function(){
    if(!isMobile()) return;
    const app=document.getElementById('v30-app'); if(!app) return;
    const modules=document.getElementById('section-modules'), saisie=document.getElementById('section-saisie');
    const busy=(modules&&modules.classList.contains('visible'))||(saisie&&saisie.classList.contains('visible'));
    app.classList.toggle('v30-hidden',!!busy);
  };
  window.v30GoModule=function(id){
    if(typeof irVersModule==='function') irVersModule(id);
    setTimeout(v30Sync,80);
  };
  window.v30OpenForecast=function(period){
    if(typeof irVersModule==='function') irVersModule('prev');
    setTimeout(()=>{
      const btn=[...document.querySelectorAll('#p-form .per-btn')].find(x=>String(x.getAttribute('onclick')||'').includes("'"+period+"'"));
      if(btn && typeof selP==='function') selP('p',period,btn);
      v30Sync();
    },120);
  };
  window.v30OpenRelation=function(mode){
    if(typeof irVersModule==='function') irVersModule('synastrie');
    setTimeout(()=>{
      const sel=document.getElementById('y-type-relation');
      if(sel){sel.value=mode;sel.dispatchEvent(new Event('change',{bubbles:true}));}
      v30Sync();
    },120);
  };
  window.v30RefreshProfile=function(){
    const u=window.USER_CONNECTE||null;
    const name=document.getElementById('v30-profile-name');
    const badge=document.getElementById('v30-profile-badge');
    const sub=document.getElementById('v30-profile-sub');
    const title=document.getElementById('v30-plan-title');
    const planSub=document.getElementById('v30-plan-sub');
    if(!u){if(name)name.textContent='Mon profil';if(badge)badge.textContent='COMPTE GRATUIT';if(sub)sub.textContent='Connectez-vous pour accéder à votre espace.';if(title)title.textContent='Compte gratuit';if(planSub)planSub.textContent='Portrait complet + prévision du jour + tableau de bord';return;}
    if(name) name.textContent=u.prenom||String(u.email||'').split('@')[0]||'Mon profil';
    if(badge) badge.textContent=u.role==='admin'?'ADMINISTRATEUR':(u.premium?'MEMBRE PREMIUM':'COMPTE GRATUIT');
    const exp=u.premium_expires_at?new Date(u.premium_expires_at):null;
    if(sub) sub.textContent=u.email||'';
    if(title) title.textContent=u.role==='admin'?'Profil Administrateur':(u.premium?'Premium actif':'Compte gratuit');
    if(planSub) planSub.textContent=u.role==='admin'?'Accès complet + administration':(u.premium?(exp&&!isNaN(exp)?'Actif jusqu’au '+exp.toLocaleDateString((typeof apLocale==='function'?apLocale():'fr-FR')):'Premium actif'):'Portrait complet + prévision du jour + tableau de bord');
  };
  document.addEventListener('DOMContentLoaded',()=>{
    const mods=document.getElementById('section-modules'), saisie=document.getElementById('section-saisie');
    const obs=new MutationObserver(v30Sync); if(mods)obs.observe(mods,{attributes:true,attributeFilter:['class']}); if(saisie)obs.observe(saisie,{attributes:true,attributeFilter:['class']});
    v30RefreshProfile();v30Sync();
  });
  window.addEventListener('resize',v30Sync);
})();
