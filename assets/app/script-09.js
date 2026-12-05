
(function(){
  let AP_RESET_TOKEN='';
  let AP_RESET_EMAIL='';
  window.ouvrirMotDePasseOublie=function(){
    try{fermerCompte()}catch(e){}
    const m=document.getElementById('ap-reset-modal'); if(!m)return;
    document.getElementById('ap-reset-request-view').style.display='block';
    document.getElementById('ap-reset-new-view').style.display='none';
    const email=document.getElementById('compte-champ-email')?.value||'';
    document.getElementById('ap-reset-email').value=email;
    document.getElementById('ap-reset-request-msg').textContent='';
    m.style.display='flex';
  };
  window.fermerMotDePasseOublie=function(){const m=document.getElementById('ap-reset-modal');if(m)m.style.display='none';};
  window.demanderLienMotDePasse=async function(){
    const email=(document.getElementById('ap-reset-email').value||'').trim().toLowerCase();
    const msg=document.getElementById('ap-reset-request-msg');
    if(!email){msg.style.color='#a13e45';msg.textContent='Saisis ton adresse e-mail.';return;}
    msg.style.color='#7a6674';msg.textContent='Envoi en cours…';
    try{
      const r=await fetch(BACKEND_URL+'/api/auth/forgot-password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})});
      const d=await r.json().catch(()=>({}));
      if(!r.ok)throw new Error(d.erreur||'Erreur');
      if(d.email_configured===false){msg.style.color='#a8792e';msg.textContent='La réinitialisation est prête, mais l’envoi d’e-mail n’est pas encore configuré. L’administratrice peut réinitialiser le mot de passe depuis son espace Admin.';}else{msg.style.color='#2d7a50';msg.textContent='Si ce compte existe, le lien vient d’être envoyé. Vérifie aussi les courriers indésirables.';}
    }catch(e){msg.style.color='#a13e45';msg.textContent='Impossible d’envoyer le lien pour le moment.';}
  };
  window.validerNouveauMotDePasse=async function(){
    const p1=document.getElementById('ap-reset-new-password').value||'';
    const p2=document.getElementById('ap-reset-new-password2').value||'';
    const msg=document.getElementById('ap-reset-new-msg');
    if(p1.length<8){msg.style.color='#a13e45';msg.textContent='8 caractères minimum.';return;}
    if(p1!==p2){msg.style.color='#a13e45';msg.textContent='Les deux mots de passe ne correspondent pas.';return;}
    msg.style.color='#7a6674';msg.textContent='Mise à jour en cours…';
    try{
      const r=await fetch(BACKEND_URL+'/api/auth/reset-password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:AP_RESET_EMAIL,token:AP_RESET_TOKEN,motDePasse:p1})});
      const d=await r.json().catch(()=>({}));
      if(!r.ok)throw new Error(d.erreur||'Erreur');
      if(d.token && typeof definirToken==='function')definirToken(d.token);
      if(d.token){window.USER_CONNECTE=d;try{USER_CONNECTE=d;PREMIUM=!!d.premium||d.role==='admin';majBoutonCompte();majAccesPremiumUI();}catch(e){}}
      msg.style.color='#2d7a50';msg.textContent='Mot de passe modifié. Tu es reconnectée.';
      history.replaceState({},document.title,location.pathname+location.hash);
      setTimeout(()=>{fermerMotDePasseOublie();location.reload();},900);
    }catch(e){msg.style.color='#a13e45';msg.textContent=e.message||'Lien invalide ou expiré.';}
  };
  function initResetLink(){
    const qs=new URLSearchParams(location.search);
    const token=qs.get('reset_token'),email=qs.get('reset_email');
    if(!token||!email)return;
    AP_RESET_TOKEN=token;AP_RESET_EMAIL=email;
    try{fermerCompte()}catch(e){}
    const m=document.getElementById('ap-reset-modal'); if(!m)return;
    document.getElementById('ap-reset-request-view').style.display='none';
    document.getElementById('ap-reset-new-view').style.display='block';
    m.style.display='flex';
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initResetLink,{once:true});else initResetLink();
})();
