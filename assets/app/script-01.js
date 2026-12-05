

// ============================================================
// COMPATIBILITÉ iPHONE / SAFARI
// ============================================================
(function(){
  if (window.NodeList && !NodeList.prototype.forEach) {
    NodeList.prototype.forEach = Array.prototype.forEach;
  }
  if (window.HTMLCollection && !HTMLCollection.prototype.forEach) {
    HTMLCollection.prototype.forEach = Array.prototype.forEach;
  }
  if (!String.prototype.padStart) {
    String.prototype.padStart = function padStart(targetLength, padString) {
      targetLength = targetLength >> 0;
      padString = String(typeof padString !== 'undefined' ? padString : ' ');
      if (this.length >= targetLength) return String(this);
      targetLength = targetLength - this.length;
      if (targetLength > padString.length) {
        padString += padString.repeat(targetLength / padString.length);
      }
      return padString.slice(0, targetLength) + String(this);
    };
  }
})();

function texteClaude(data) {
  try {
    if (!data || !data.content || !data.content.length) return '';
    if (typeof data.content[0].text === 'string') return data.content[0].text;
    if (data.content[0].type === 'text' && typeof data.content[0].text === 'string') return data.content[0].text;
  } catch(e) {}
  return '';
}

function messageErreurApiIOS(e) {
  var msg = e && e.message ? e.message : String(e || 'Erreur inconnue');
  if (/failed to fetch|load failed|networkerror|abort/i.test(msg)) {
    return "Connexion au backend Astro Paquita impossible. Recharge la page puis réessaie. Si le problème persiste, vérifie que la règle Render /api/* → astro-paquita-backend est bien active.";
  }
  return msg;
}

// ============================================================
// COMPTE / BACKEND SÉCURISÉ
// ============================================================
// V97 — toutes les requêtes API passent par le même domaine que le site.
// Render réécrit /api/* vers le Web Service astro-paquita-backend.
// Cela évite les appels cross-origin qui peuvent être bloqués sur certains mobiles/navigateurs.
const BACKEND_URL = '';

// ============================================================
// MODE MAINTENANCE GLOBAL — piloté depuis admin.html
// ============================================================
// Adresse absolue : ce contrôle part avant le raccord des appels /api/ fait par index.html.
const MAINT_API='https://astro-paquita-backend.onrender.com';
async function verifierMaintenanceSite(){
  try{
    const r=await fetch(MAINT_API+'/api/status?ts='+Date.now(),{cache:'no-store'});
    if(!r.ok)return;
    const data=await r.json();
    const m=data&&data.maintenance;
    const ecran=document.getElementById('astro-maintenance-screen');
    if(!m||!m.enabled){if(ecran){ecran.remove();document.documentElement.style.overflow='';}return;}

    // L'Administrateur et les comptes autorisés (liste gérée dans admin.html) traversent la maintenance.
    const tok=localStorage.getItem('astro-token');
    if(tok){
      try{
        const me=await fetch(MAINT_API+'/api/me',{headers:{Authorization:'Bearer '+tok},cache:'no-store'});
        if(me.ok){const u=await me.json();if(u&&(u.role==='admin'||u.maintenance_allowed)){if(ecran){ecran.remove();document.documentElement.style.overflow='';}return;}}
      }catch(e){}
    }
    if(ecran){ecran.style.display='flex';document.documentElement.style.overflow='hidden';return;}
    const el=document.createElement('div');
    el.id='astro-maintenance-screen';
    el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');
    el.innerHTML=`<div style="max-width:620px;padding:42px 30px;text-align:center"><div style="font-size:42px;color:#c9a84c;margin-bottom:10px">✦ ☾ ✦</div><div style="font-family:Georgia,serif;font-size:34px;color:#fff6df;letter-spacing:.04em">ASTRO PAQUITA</div><div style="width:90px;height:1px;background:#c9a84c;margin:22px auto"></div><h1 style="font-family:Georgia,serif;font-size:29px;color:#f4dfaa;margin:0 0 14px">Le cabinet est momentanément fermé</h1><p style="font-size:17px;line-height:1.65;color:#f6edf3">${String(m.message||'Astro Paquita se refait une beauté. Le site sera de retour très bientôt.').replace(/</g,'&lt;')}</p><p style="font-size:13px;color:#cdb8c8;margin-top:28px">Merci pour votre patience.</p><button type="button" id="astro-maintenance-login" style="margin-top:22px;background:transparent;border:1px solid rgba(229,201,132,.6);color:#f4dfaa;border-radius:999px;padding:9px 20px;font:600 13px Lato,Arial,sans-serif;cursor:pointer">Accès autorisé : se connecter</button></div>`;
    Object.assign(el.style,{position:'fixed',inset:'0',zIndex:'2147483646',display:'flex',alignItems:'center',justifyContent:'center',background:'radial-gradient(circle at 50% 10%,#5b264f 0,#35102f 42%,#180b19 100%)',fontFamily:'Lato,Arial,sans-serif'});
    document.documentElement.style.overflow='hidden';document.body.appendChild(el);
    // Un compte autorisé se connecte : l'écran s'efface, puis la vérification reprend
    // dès que le jeton change (non autorisé = l'écran revient).
    el.querySelector('#astro-maintenance-login').onclick=()=>{
      try{localStorage.removeItem('astro-token');}catch(e){}
      el.style.display='none';document.documentElement.style.overflow='';
      if(window.USER_CONNECTE){location.reload();}
    };
  }catch(e){console.warn('Statut maintenance indisponible',e)}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',verifierMaintenanceSite,{once:true});else verifierMaintenanceSite();
// Revérifie à chaque connexion/déconnexion et toutes les 2 minutes.
(function(){let dernier=null;try{dernier=localStorage.getItem('astro-token');}catch(e){}
  setInterval(()=>{let t=null;try{t=localStorage.getItem('astro-token');}catch(e){}if(t!==dernier){dernier=t;verifierMaintenanceSite();}},1500);
  setInterval(verifierMaintenanceSite,120000);
  try{localStorage.removeItem('astro-maintenance-bypass');}catch(e){}
})();


let TOKEN = localStorage.getItem('astro-token') || null;
let USER_CONNECTE = null; // { email, prenom, premium, role, is_admin }

function definirToken(token) {
  TOKEN = token;
  if (token) localStorage.setItem('astro-token', token);
  else localStorage.removeItem('astro-token');
}

async function enregistrerVisiteUneFoisParSession() {
  if (!TOKEN || !USER_CONNECTE || !USER_CONNECTE.email) return;
  const cle = 'astro-visite-session-' + USER_CONNECTE.email.toLowerCase();
  try {
    if (sessionStorage.getItem(cle)) return;
    const resp = await fetch(BACKEND_URL + '/api/activity/visit', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + TOKEN }
    });
    if (resp.ok) sessionStorage.setItem(cle, '1');
  } catch (e) {}
}

function compteAdminActif() {
  return !!(USER_CONNECTE && (
    USER_CONNECTE.role === 'admin' ||
    USER_CONNECTE.is_admin === true ||
    USER_CONNECTE.questions_unlimited === true
  ));
}

function majCreditsQuestionsUI() {
  const estAdmin = compteAdminActif();
  const n = USER_CONNECTE ? Number(USER_CONNECTE.question_credits || 0) : 0;
  const compte = document.getElementById('compte-questions');
  const qbox = document.getElementById('q-credit-box');
  const qpack = document.getElementById('q-pack-btn');
  const texte = estAdmin ? '👑 Questions illimitées — Administrateur' : `🔮 Questions disponibles : ${n}`;
  if (compte) compte.textContent = texte;
  if (qbox) qbox.textContent = texte;
  if (qpack) qpack.style.display = USER_CONNECTE && !estAdmin && n <= 0 ? 'inline-block' : 'none';
}

function majAccesPremiumUI() {
  document.querySelectorAll('#p-periodes .per-btn').forEach((b) => {
    const estAujourdhui = /aujourd/i.test(b.textContent || '');
    b.classList.toggle('premium-verrouille', !PREMIUM && !estAujourdhui);
    if (!PREMIUM && !estAujourdhui) b.title = 'Réservé Premium';
    else b.removeAttribute('title');
  });
  majCreditsQuestionsUI();
}

function apComptePriveActif() {
  return !!(window.USER_CONNECTE && window.USER_CONNECTE.email && localStorage.getItem('astro-token'));
}

function apEffacerDonneesPriveesAffichees() {
  try {
    USER = null;
    const ids=['s-prenom','s-date','s-heure','s-ville','s-lat','s-lon'];
    ids.forEach(id=>{const e=document.getElementById(id); if(e)e.value='';});
    const coords=document.getElementById('s-coords'); if(coords){coords.textContent='';coords.style.display='none';}
    const ps=document.getElementById('profils-select'); if(ps)ps.innerHTML='<option value="">— Sélectionner un profil —</option>';
    const pb=document.getElementById('profils-bloc'); if(pb)pb.style.display='none';
    const ys=document.getElementById('y-profils-select'); if(ys)ys.innerHTML='<option value="">— Sélectionner un profil —</option>';
    const yb=document.getElementById('y-profils-bloc'); if(yb)yb.style.display='none';
    const top=document.getElementById('v37-profile-select'); if(top)top.innerHTML='<option value="">— Profil —</option>';
  } catch(e) {}
}

function apChargerProfilActifPrive() {
  if (!apComptePriveActif()) { apEffacerDonneesPriveesAffichees(); return false; }
  try {
    if (typeof v37RafraichirSelectProfil==='function') v37RafraichirSelectProfil();
    if (typeof rafraichirSelectProfils==='function') rafraichirSelectProfils();
    if (typeof rafraichirSelectProfilsSynastrie==='function') rafraichirSelectProfilsSynastrie();
    const profils=typeof getProfils==='function'?getProfils():{};
    const active=localStorage.getItem('astro_paquita_profil_actif_v38')||'';
    const cle=(active&&profils[active])?active:(Object.keys(profils).length===1?Object.keys(profils)[0]:'');
    const sel=document.getElementById('v37-profile-select');
    if(cle && typeof v37ChangerProfil==='function') { if(sel)sel.value=cle; v37ChangerProfil(cle); }
    return !!cle;
  } catch(e) { return false; }
}

function apRafraichirViePriveeV102() {
  if (!apComptePriveActif()) apEffacerDonneesPriveesAffichees();
  else apChargerProfilActifPrive();
  try { if (typeof window.v100PrivacyRefresh==='function') window.v100PrivacyRefresh(); } catch(e) {}
}

async function chargerStatutCompte() {
  if (!TOKEN) {
    USER_CONNECTE = null;
    window.USER_CONNECTE = null;
    PREMIUM = false;
    majBoutonCompte();
    majAccesPremiumUI();
    apRafraichirViePriveeV102();
    return;
  }
  try {
    const headersCompte = { 'Authorization': 'Bearer ' + TOKEN };
    // V127 : aucune clé d'administration n'est lue ni stockée côté navigateur.
    const resp = await fetch(BACKEND_URL + '/api/me?ts=' + Date.now(), {
      headers: headersCompte,
      cache: 'no-store'
    });
    if (!resp.ok) {
      definirToken(null);
      USER_CONNECTE = null;
      window.USER_CONNECTE = null;
      PREMIUM = false;
      majBoutonCompte();
      majAccesPremiumUI();
      apRafraichirViePriveeV102();
      return;
    }
    const data = await resp.json();
    USER_CONNECTE = data;
    window.USER_CONNECTE = USER_CONNECTE;
    PREMIUM = !!data.premium || data.role === 'admin';
    majBoutonCompte();
    majVueCompte();
    majAccesPremiumUI();
    rafraichirVerrousFenetre();
    rafraichirLockSynastrie();
    await enregistrerVisiteUneFoisParSession();
    apRafraichirViePriveeV102();
    await apSyncProfilesV94();
  } catch (e) {
    majBoutonCompte();
  }
}

// Si le rôle du compte est modifié dans admin.html, le site principal se
// resynchronise automatiquement dès que l'on revient sur l'onglet.
window.addEventListener('focus', () => {
  if (TOKEN) chargerStatutCompte();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && TOKEN) chargerStatutCompte();
});

function majBoutonCompte() {
  const btn = document.getElementById('btn-compte');
  if (btn) {
    if (USER_CONNECTE) btn.textContent = (USER_CONNECTE.role==='admin' ? '👑 ' : USER_CONNECTE.premium ? '💎 ' : '👤 ') + (USER_CONNECTE.prenom || USER_CONNECTE.email.split('@')[0]);
    else btn.textContent = '🔑 Connexion';
  }
  const out=document.getElementById('v37-logout-btn');
  if(out)out.style.display=USER_CONNECTE?'inline-flex':'none';
}

function dateIsoLocale(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

// Appel sécurisé à Claude via le backend. "feature" permet au serveur de faire respecter
// les droits réels : gratuit aujourd'hui, Premium pour le futur, crédits pour les questions.
const AP_COHERENCE_POLICY = `
RÈGLE CENTRALE ASTRO PAQUITA — COHÉRENCE ENTRE TOUS LES MODULES :
- Les calculs fournis par le site sont la source de vérité de cette réponse. Tu ne modifies jamais leur polarité, leur domaine principal ni leur niveau de convergence pour rendre le texte plus spectaculaire.
- Une même période et un même domaine doivent garder le même sens dans Prévisions, Grands événements, Timeline, Fenêtre idéale, Comparateur, Questions et Synastrie. Une différence de niveau est permise parce que les modules n'ont pas le même seuil, mais pas une inversion favorable/difficile sans donnée calculée qui l'explique.
- Favorable = ouverture/opportunité ; difficile = contrainte/vigilance ; mixte = coexistence d'ouverture et d'ajustement. N'assombris pas le favorable, n'embellis pas le difficile.
- Ne cherche ni à rassurer ni à inquiéter. Une période presque équilibrée doit rester MIXTE : ne la force jamais en favorable ou difficile pour rendre la réponse plus tranchée.
- Quand des indices constructifs et exigeants coexistent, expose les deux sans donner automatiquement le dernier mot au positif ni au négatif.
- Les techniques indépendantes se confirment, elles ne se comptent pas plusieurs fois lorsqu'elles décrivent le même phénomène. Les techniques lentes donnent le contexte ; les techniques rapides servent surtout au timing.
- Aucun domaine de vie n'est prioritaire par défaut. Respecte l'âge, l'étape de vie et la situation réelle connue du profil.
- N'invente jamais un événement pour remplir une période. Ne transforme jamais un classement astrologique en probabilité statistique.
- Aucun diagnostic médical et aucune certitude sur décès, grossesse, rupture, licenciement, gain d'argent ou autre événement concret.
- Réponds dans la langue actuellement choisie sur le site : français, anglais, espagnol ou arabe. En arabe, utilise un arabe naturel et lisible.
`;

function apSystemCoherent(system, feature){
  const lang=(typeof AP_LANG!=='undefined'?AP_LANG:(localStorage.getItem('astro-lang')||'fr'));
  const langRule={fr:'Réponds intégralement en français.',en:'Answer entirely in English.',es:'Responde íntegramente en español.',ar:'أجب بالكامل باللغة العربية.'}[lang]||'Réponds intégralement en français.';
  // Nouveaux écrans (05/12/2026) : « L'essentiel en 3 points » affiché en tête de chaque lecture.
  const essentiel='\nÀ la toute fin de ta réponse, ajoute une dernière ligne, seule, au format exact « ESSENTIEL: idée 1 | idée 2 | idée 3 » : les trois idées clés de la lecture, chacune en une phrase courte (12 mots maximum), en langage clair et concret, dans la langue et le registre de la lecture, sans jargon technique (pas de degrés, de maisons, ni de noms d’aspects).';
  return String(system||'')+'\n\n'+AP_COHERENCE_POLICY+'\n'+langRule+essentiel+'\nModule : '+String(feature||'general')+'.';
}

async function appelerClaude({ system, messages, max_tokens, model, feature, featureContext }) {
  if (!TOKEN) {
    ouvrirCompte();
    throw new Error('Connecte-toi (gratuit) pour utiliser cette fonctionnalité.');
  }
  const headersClaude = { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN };
  // V127 : les droits admin sont déterminés exclusivement par le jeton serveur.
  const resp = await fetch(BACKEND_URL + '/api/claude', {
    method: 'POST',
    headers: headersClaude,
    body: JSON.stringify({ system: apSystemCoherent(system, feature), messages, max_tokens, model, feature, featureContext })
  });
  const data = await resp.json();
  if (!resp.ok) {
    if (resp.status === 401) {
      definirToken(null);
      USER_CONNECTE = null;
      window.USER_CONNECTE = null;
      PREMIUM = false;
      majBoutonCompte();
      ouvrirCompte();
    }
    const err = new Error(data.erreur || 'Erreur API');
    err.code = data.code || '';
    throw err;
  }
  if (data.astro_meta && USER_CONNECTE) {
    USER_CONNECTE.question_credits = Number(data.astro_meta.question_credits || 0);
    majCreditsQuestionsUI();
  }
  return data;
}

// ---- Modale compte : connexion / inscription / promo / premium ----
function ouvrirCompte() {
  document.getElementById('modal-compte').style.display = 'flex';
  document.getElementById('compte-erreur').textContent = '';
  majVueCompte();
}
function fermerCompte() { document.getElementById('modal-compte').style.display = 'none'; }

function majVueCompte() {
  document.getElementById('compte-vue-connexion').style.display = USER_CONNECTE ? 'none' : 'block';
  document.getElementById('compte-vue-profil').style.display = USER_CONNECTE ? 'block' : 'none';
  if (USER_CONNECTE) {
    document.getElementById('compte-email').textContent = USER_CONNECTE.email;
    const exp = USER_CONNECTE.premium_expires_at ? new Date(USER_CONNECTE.premium_expires_at) : null;
    document.getElementById('compte-statut').textContent = USER_CONNECTE.role === 'admin'
      ? '👑 Profil Administrateur — accès complet de test'
      : USER_CONNECTE.premium
        ? '💎 Premium actif' + (exp && !Number.isNaN(exp.getTime()) ? ' jusqu’au ' + exp.toLocaleDateString((typeof apLocale==='function'?apLocale():'fr-FR')) : '')
        : '🔓 Compte gratuit — portrait + prévision du jour + tableau de bord';
    const btnAdmin = document.getElementById('btn-administration');
    if (btnAdmin) btnAdmin.style.display = USER_CONNECTE.role === 'admin' ? 'block' : 'none';
    const btnPremium = document.getElementById('btn-passer-premium');
    if (btnPremium) btnPremium.style.display = (USER_CONNECTE.premium || USER_CONNECTE.role === 'admin') ? 'none' : 'block';
    majCreditsQuestionsUI();
  }
}

async function soumettreConnexion(estInscription) {
  const email = document.getElementById('compte-champ-email').value.trim();
  const motDePasse = document.getElementById('compte-champ-mdp').value;
  const prenom = document.getElementById('compte-champ-prenom').value.trim();
  const erreurEl = document.getElementById('compte-erreur');
  erreurEl.textContent = '';

  if (!email || !motDePasse) { erreurEl.textContent = 'Email et mot de passe requis.'; return; }

  try {
    const resp = await fetch(BACKEND_URL + '/api/auth/' + (estInscription ? 'signup' : 'login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(estInscription ? { email, motDePasse, prenom, consentement: !!window.__AP_CONSENT__, consentement_version: '2026-12', parrain: (()=>{try{return localStorage.getItem('ap-parrain')||undefined;}catch(e){return undefined;}})() } : { email, motDePasse, prenom })
    });
    const data = await resp.json();
    if (!resp.ok) { erreurEl.textContent = data.erreur || 'Erreur.'; return; }
    if (estInscription) { try { localStorage.removeItem('ap-parrain'); if (data.parrainage) localStorage.setItem('ap-parrainage-ok', JSON.stringify(data.parrainage)); } catch (e) {} }
    definirToken(data.token);
    USER_CONNECTE = data;
    window.USER_CONNECTE = USER_CONNECTE;
    PREMIUM = !!data.premium || data.role === 'admin';
    majBoutonCompte();
    majVueCompte();
    majAccesPremiumUI();
    rafraichirVerrousFenetre();
    rafraichirLockSynastrie();
    await enregistrerVisiteUneFoisParSession();
    apRafraichirViePriveeV102();
    await apSyncProfilesV94();
  } catch (e) { erreurEl.textContent = 'Connexion au serveur impossible.'; }
}

function deconnexionCompte() {
  definirToken(null);
  USER_CONNECTE = null;
  window.USER_CONNECTE = null;
  PREMIUM = false;
  majBoutonCompte();
  majVueCompte();
  majAccesPremiumUI();
  rafraichirVerrousFenetre();
  rafraichirLockSynastrie();
  apRafraichirViePriveeV102();
}

function verifierAccesModulePremium(id) {
  if (!['fenetre','evenements','synastrie'].includes(id) || PREMIUM) return true;
  ouvrirCompte();
  const msg = document.getElementById('compte-promo-msg');
  if (msg) {
    msg.textContent = '💎 Ce module est réservé aux profils Premium.';
    msg.style.color = '#e8c97a';
  }
  return false;
}

async function supprimerCompte() {
  const confirmation = confirm(
    "Es-tu sûre de vouloir supprimer définitivement ton compte ? Cette action est irréversible : ton abonnement Premium (s'il y en a un) sera annulé et toutes tes données de compte seront effacées. (Tes profils astro enregistrés localement sur cet appareil ne seront pas touchés.)"
  );
  if (!confirmation) return;

  try {
    const resp = await fetch(BACKEND_URL + '/api/me', {
      method: 'DELETE',
      headers: { 'Authorization': 'Bearer ' + TOKEN }
    });
    if (!resp.ok) {
      const data = await resp.json().catch(() => ({}));
      alert(data.erreur || 'Erreur lors de la suppression. Réessaie ou contacte le support.');
      return;
    }
    alert('Ton compte a bien été supprimé.');
    deconnexionCompte();
    fermerCompte();
  } catch (e) {
    alert('Connexion au serveur impossible. Réessaie dans un instant.');
  }
}

async function appliquerCodePromo(code, msgEl) {
  const valeurCode=String(code||'').trim().toUpperCase();
  if (!valeurCode) return null;
  if (!TOKEN) {
    if (msgEl) { msgEl.textContent = 'Connecte-toi d’abord pour utiliser ton code.'; msgEl.style.color = '#e8c97a'; }
    ouvrirCompte();
    return null;
  }
  try {
    const resp = await fetch(BACKEND_URL + '/api/promo/redeem', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN },
      body: JSON.stringify({ code: valeurCode })
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      if (msgEl) { msgEl.textContent = data.erreur || 'Code invalide, expiré ou déjà utilisé.'; msgEl.style.color = '#f87171'; }
      return null;
    }
    if (msgEl) {
      msgEl.textContent = data.type === 'questions_gratuites'
        ? `Code appliqué ✓ +${Number(data.valeur)||0} question${Number(data.valeur)===1?'':'s'} gratuite${Number(data.valeur)===1?'':'s'}`
        : 'Code appliqué ✓';
      msgEl.style.color = '#4ade80';
    }
    await chargerStatutCompte();
    return data;
  } catch (e) {
    if (msgEl) { msgEl.textContent = 'Erreur réseau. Réessaie dans un instant.'; msgEl.style.color = '#f87171'; }
    return null;
  }
}

async function validerCodePromo() {
  const input=document.getElementById('compte-champ-promo');
  const msgEl=document.getElementById('compte-promo-msg');
  if(!input)return;
  const data=await appliquerCodePromo(input.value,msgEl);
  if(data)input.value='';
}

function toggleCodePromoQuestion() {
  if (!TOKEN) { ouvrirCompte(); return; }
  const zone=document.getElementById('q-promo-zone');
  const input=document.getElementById('q-champ-promo');
  if(!zone)return;
  const ouvre=zone.style.display==='none'||!zone.style.display;
  zone.style.display=ouvre?'block':'none';
  if(ouvre)setTimeout(()=>input&&input.focus(),30);
}

async function validerCodePromoQuestion() {
  const input=document.getElementById('q-champ-promo');
  const msgEl=document.getElementById('q-promo-msg');
  if(!input)return;
  if(!input.value.trim()){
    if(msgEl){msgEl.textContent='Saisis ton code promo.';msgEl.style.color='#e8c97a';}
    return;
  }
  const data=await appliquerCodePromo(input.value,msgEl);
  if(data){
    input.value='';
    // Le compteur de questions est rafraîchi par chargerStatutCompte().
    // Le formulaire reste ouvert pour pouvoir poser immédiatement la question offerte.
  }
}

async function passerPremium() {
  try {
    const resp = await fetch(BACKEND_URL + '/api/stripe/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN },
      body: JSON.stringify({})
    });
    const data = await resp.json();
    if (!resp.ok) { alert(data.erreur || 'Paiement indisponible pour le moment.'); return; }
    window.location.href = data.url;
  } catch (e) { alert('Erreur de connexion au paiement.'); }
}

async function acheterPackQuestions() {
  if (!TOKEN) { ouvrirCompte(); return; }
  try {
    const resp = await fetch(BACKEND_URL + '/api/stripe/questions-pack', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN },
      body: JSON.stringify({})
    });
    const data = await resp.json();
    if (!resp.ok) { alert(data.erreur || 'Paiement indisponible pour le moment.'); return; }
    window.location.href = data.url;
  } catch (e) { alert('Erreur de connexion au paiement.'); }
}

async function gererRetourPackQuestions() {
  const params = new URLSearchParams(window.location.search);
  const statut = params.get('questions');
  const sessionId = params.get('session_id');
  if (statut !== 'succes' || !sessionId || !TOKEN) return;

  try {
    const resp = await fetch(BACKEND_URL + '/api/stripe/questions-pack/confirm?session_id=' + encodeURIComponent(sessionId), {
      headers: { 'Authorization': 'Bearer ' + TOKEN }
    });
    const data = await resp.json();
    if (resp.ok && USER_CONNECTE) {
      USER_CONNECTE.question_credits = Number(data.question_credits || 0);
      majCreditsQuestionsUI();
      majVueCompte();
      alert('Paiement validé : 5 questions ont été ajoutées à ton compte.');
    }
  } catch (e) {}

  params.delete('questions');
  params.delete('session_id');
  const qs = params.toString();
  history.replaceState({}, '', window.location.pathname + (qs ? '?' + qs : '') + window.location.hash);
}


// ============================================================
// ASTRO PAQUITA — NAVIGATION MOBILE PRO
// ============================================================
const MOBILE_TITRES = {
  natal:'Votre thème', prev:'Votre avenir', fenetre:'Meilleur moment',
  evenements:'Grands événements', question:'Ma question', synastrie:'Vos relations'
};

function majMobileAccueil() {
  const titre = document.getElementById('mobile-welcome-title');
  const txt = document.getElementById('mobile-welcome-text');
  const badge = document.getElementById('mobile-plan-badge');
  if (!titre || !txt || !badge) return;
  const prenom = (USER && USER.prenom) || (USER_CONNECTE && USER_CONNECTE.prenom) || '';
  titre.textContent = prenom ? `Bonjour ${prenom} ✦` : 'Votre espace astrologique';
  badge.textContent = PREMIUM ? 'PREMIUM' : 'GRATUIT';
  txt.textContent = 'Votre portrait, vos prévisions et vos grandes périodes au même endroit.';
}

function majMobileNav(id='home') {
  document.querySelectorAll('.mobile-nav-item').forEach(b => b.classList.toggle('actif', b.dataset.mobileNav === id));
}

function majMobileTitreModule(id) {
  const el = document.getElementById('mobile-module-title');
  if (el) el.textContent = MOBILE_TITRES[id] || 'Mon espace';
}

function mobileNaviguer(id) {
  if (id === 'home') { retourAccueil(); return; }
  if (id === 'compte') { majMobileNav('compte'); ouvrirCompte(); return; }
  irVersModule(id);
}

function mobileOuvrirAujourdhui() {
  irVersModule('prev');
  setTimeout(() => {
    const btn = document.querySelector('#p-form .per-btn[onclick*="aujourdhui"]');
    if (btn) selP('p','aujourdhui',btn);
  }, 120);
}


function toggleCabinetMenu(force) {
  const drawer = document.getElementById('cabinet-menu-drawer');
  const overlay = document.getElementById('cabinet-menu-overlay');
  if (!drawer || !overlay) return;
  const ouvert = typeof force === 'boolean' ? force : !drawer.classList.contains('ouvert');
  drawer.classList.toggle('ouvert', ouvert);
  overlay.classList.toggle('ouvert', ouvert);
  document.body.classList.toggle('cabinet-menu-open', ouvert);
}

// ============================================================
// NAVIGATION
// ============================================================
// ============================================================
// EXPORT PDF (impression navigateur)
// ============================================================
function exporterPDF(containerId, titre) {
  const src = document.getElementById(containerId);
  if (!src) return;
  const clone = src.cloneNode(true);
  clone.querySelectorAll('.btn-retour, .progress-wrap, .p-nav').forEach(el => el.remove());

  const w = window.open('', '_blank');
  w.document.write(`<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8">
<title>${titre} — Astro Paquita</title>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600&family=Lato:wght@300;400;700&display=swap" rel="stylesheet">
<style>
  body{font-family:'Lato',sans-serif;color:#241a3d;background:#fff;padding:2rem;max-width:640px;margin:0 auto;line-height:1.7;}
  h1,.res-titre,.rapport-bloc-titre{font-family:'Cormorant Garamond',serif;color:#5b21b6;}
  .res-titre{font-size:1.5rem;margin-bottom:0.2rem;}
  .res-sous{font-size:0.85rem;color:#6b6088;margin-bottom:1.2rem;}
  .rapport-bloc-titre{font-size:1rem;margin:1.2rem 0 0.4rem;border-bottom:1px solid #e4d6fb;padding-bottom:0.3rem;}
  .rapport-texte{font-size:0.95rem;}
  .en-tete-pdf{text-align:center;margin-bottom:1.5rem;padding-bottom:1rem;border-bottom:2px solid #a855f7;}
  .en-tete-pdf div{font-family:'Cormorant Garamond',serif;letter-spacing:0.3em;color:#7c3aed;font-size:1.1rem;}
  table{border-collapse:collapse;width:100%;}
  @media print { body{padding:0.5cm;} }


/* ══ PATCH iPHONE / SAFARI MOBILE + LISIBILITÉ CYCLES LONGS ══ */
html {
  -webkit-text-size-adjust: 100%;
  touch-action: manipulation;
}
body {
  padding-top: env(safe-area-inset-top);
  padding-left: env(safe-area-inset-left);
  padding-right: env(safe-area-inset-right);
  -webkit-overflow-scrolling: touch;
}
button, input, select, textarea {
  font-size: 16px; /* évite le zoom automatique iPhone */
  -webkit-tap-highlight-color: rgba(192,132,252,0.25);
}
button, .service-card, .mod-onglet, .dom-btn, .per-btn, .f-btn, .btn-principal, .btn-retour, .btn-profil {
  min-height: 44px; /* zone tactile minimale iOS */
}
select.champ-input, select.profils-select {
  -webkit-appearance: none;
  appearance: none;
  background-image: linear-gradient(45deg, transparent 50%, rgba(240,236,255,0.9) 50%), linear-gradient(135deg, rgba(240,236,255,0.9) 50%, transparent 50%);
  background-position: calc(100% - 18px) calc(50% - 3px), calc(100% - 12px) calc(50% - 3px);
  background-size: 6px 6px, 6px 6px;
  background-repeat: no-repeat;
  padding-right: 2.4rem;
}
.ios-info, .periode-info {
  background: rgba(201,168,76,0.08);
  border: 1px solid rgba(201,168,76,0.28);
  color: var(--or-clair);
  border-radius: 10px;
  padding: 0.75rem 0.9rem;
  font-size: 0.9rem;
  line-height: 1.55;
  margin-top: 0.75rem;
}
.mode-cycle-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.25rem 0.6rem;
  border-radius: 999px;
  background: rgba(192,132,252,0.12);
  border: 1px solid rgba(192,132,252,0.35);
  color: var(--violet-cl);
  font-size: 0.78rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  margin-top: 0.35rem;
}
@supports (-webkit-touch-callout: none) {
  .header { backdrop-filter: none; -webkit-backdrop-filter: none; }
  .hero { min-height: 100dvh; }
  input, select, textarea { transform: translateZ(0); }
}
@media (max-width: 430px) {
  .header { height: 60px; padding: 0 0.8rem; }
  .logo-nom { font-size: 1rem; letter-spacing: 0.14em; }
  .logo-tagline { display: none; }
  .header-btn { padding: 0.45rem 0.75rem; font-size: 0.68rem; letter-spacing: 0.08em; }
  .hero { padding-top: calc(80px + env(safe-area-inset-top)); }
  .services-grille { grid-template-columns: 1fr; }
  .modules-onglets-row,
  .modules-onglets-row:first-child,
  .modules-onglets-row:last-child { grid-template-columns: repeat(2, 1fr); }
  .mod-onglet { padding: 0.75rem 0.35rem; }
  .mod-onglet-label { font-size: 0.68rem; letter-spacing: 0.06em; }
  .champ-row, .domaines, .f-intentions { grid-template-columns: 1fr; }
  .bloc, .profils-bloc, .rapport-bloc, .planetes-tableau { padding: 1.05rem; }
  .resultats { padding: 1.1rem 0.9rem; }
  .grand-titre { font-size: 2rem; }
  .grand-sous { letter-spacing: 0.18em; }
}

</style>
<style id="astro-paquita-cabinet-v29">
/* V29 — reproduction renforcée du Concept 2 validé */
:root{
  --v29-cream:#f8f1e7;
  --v29-paper:#fffaf2;
  --v29-plum:#35102f;
  --v29-plum-deep:#260920;
  --v29-gold:#c58c36;
  --v29-gold-soft:#e2b76d;
  --v29-ink:#2c1730;
  --v29-muted:#675160;
  --v29-line:#dfc9a7;
}
body{background:var(--v29-cream)!important;color:var(--v29-ink)!important}
/* Ecran d'accueil : reprend les proportions du téléphone de la maquette */
@media(max-width:700px){
  html,body{background:var(--v29-cream)!important}
  body{padding-bottom:calc(62px + env(safe-area-inset-bottom))!important}
  .header{display:none!important}
  .hero.cabinet-home-hero{
    height:304px!important;min-height:304px!important;max-height:304px!important;
    padding:18px 22px 16px!important;
    display:flex!important;flex-direction:column!important;justify-content:flex-start!important;align-items:center!important;
    background:
      radial-gradient(circle at 50% 27%,rgba(226,183,109,.10),transparent 24%),
      radial-gradient(1.2px 1.2px at 12% 33%,#d7a855 58%,transparent 62%),
      radial-gradient(1.2px 1.2px at 23% 47%,#d7a855 58%,transparent 62%),
      radial-gradient(1.2px 1.2px at 82% 22%,#d7a855 58%,transparent 62%),
      radial-gradient(1.2px 1.2px at 89% 51%,#d7a855 58%,transparent 62%),
      radial-gradient(1px 1px at 72% 66%,#d7a855 58%,transparent 62%),
      linear-gradient(180deg,#34102f 0%,#381231 100%)!important;
    border-bottom:1px solid rgba(197,140,54,.28)!important;
    box-shadow:none!important;
  }
  .hero.cabinet-home-hero:before{
    display:block!important;content:''!important;position:absolute!important;inset:0!important;
    background:
      linear-gradient(35deg,transparent 49.2%,rgba(223,185,116,.24) 49.8%,transparent 50.4%) 10% 24%/86px 58px no-repeat,
      linear-gradient(-31deg,transparent 49.2%,rgba(223,185,116,.20) 49.8%,transparent 50.4%) 87% 34%/92px 62px no-repeat,
      linear-gradient(70deg,transparent 49.2%,rgba(223,185,116,.13) 49.8%,transparent 50.4%) 18% 12%/55px 80px no-repeat!important;
    opacity:.75!important
  }
  .hero.cabinet-home-hero:after{content:'☾'!important;right:18%!important;top:90px!important;font-size:1.9rem!important;color:var(--v29-gold-soft)!important;opacity:.95!important}
  .cabinet-home-top{height:30px!important;width:100%!important;max-width:390px!important;margin:0 auto 0!important;padding:0 1px!important;z-index:5!important}
  .cab-menu-trigger,.cab-home-account{font-size:1.18rem!important;color:var(--v29-gold-soft)!important;line-height:1!important}
  .cab-home-account{font-size:1.08rem!important}
  .cabinet-sun-mark{width:76px!important;height:76px!important;margin:2px auto 3px!important;filter:drop-shadow(0 0 1px rgba(227,184,110,.35))!important;mix-blend-mode:normal!important}
  .hero.cabinet-home-hero .hero-nom{font-size:2.28rem!important;line-height:.89!important;letter-spacing:.075em!important;font-weight:500!important;margin:0!important;color:#e6bb70!important;-webkit-text-fill-color:#e6bb70!important}
  .hero.cabinet-home-hero .hero-intro{font-size:.94rem!important;line-height:1.18!important;margin:8px auto 0!important;max-width:260px!important;color:#fff8ef!important;font-family:'Cormorant Garamond',serif!important}

  .services.cabinet-home-services{padding:14px 14px 76px!important;background:var(--v29-cream)!important;min-height:auto!important}
  .cabinet-main-cards{gap:10px!important;max-width:390px!important;margin:0 auto!important}
  .service-card.cabinet-main-card{
    min-height:96px!important;height:96px!important;
    grid-template-columns:78px minmax(0,1fr) 16px!important;gap:10px!important;
    padding:8px 11px!important;border-radius:13px!important;
    background:linear-gradient(145deg,#fffdf8 0%,#fbf1e5 100%)!important;
    border:1px solid #dcc29a!important;
    box-shadow:0 4px 10px rgba(74,39,49,.11)!important;
  }
  .cabinet-card-art{width:74px!important;height:74px!important;border-radius:50%!important;box-shadow:0 2px 5px rgba(82,43,55,.08)!important}
  .cabinet-main-card .service-nom{font-size:1.22rem!important;line-height:1!important;margin:0 0 5px!important;color:#311b34!important}
  .cabinet-main-card .service-desc{font-size:.75rem!important;line-height:1.24!important;color:#453542!important;font-family:'Cormorant Garamond',serif!important}
  .cabinet-card-arrow{font-size:1.75rem!important;color:#c58c36!important}
  .cabinet-day-button{height:50px!important;max-width:390px!important;margin:12px auto 0!important;padding:0 16px!important;border-radius:11px!important;font-size:1.16rem!important;background:linear-gradient(135deg,#4d1745,#31102e)!important;color:#e7bb70!important;box-shadow:0 5px 12px rgba(58,19,52,.18)!important}
  .cabinet-home-shortcuts{display:none!important}
  .confiance,.footer{display:none!important}

  /* Navigation identique à l'esprit de la maquette : fond ivoire, quatre entrées */
  .mobile-bottom-nav{
    display:grid!important;grid-template-columns:repeat(4,1fr)!important;
    height:calc(60px + env(safe-area-inset-bottom))!important;
    padding:5px 9px env(safe-area-inset-bottom)!important;
    background:rgba(255,250,243,.995)!important;border-top:1px solid #deccb0!important;
    box-shadow:0 -3px 10px rgba(63,31,43,.08)!important;backdrop-filter:none!important;
  }
  .mobile-nav-item{color:#765e58!important;border-radius:0!important;gap:1px!important;background:transparent!important}
  .mobile-nav-item>span{font-size:1.08rem!important;color:#a36d41!important}
  .mobile-nav-item small{font-family:'Cormorant Garamond',serif!important;font-size:.60rem!important;font-weight:600!important;color:#765e58!important}
  .mobile-nav-item.actif>span,.mobile-nav-item.actif small{color:#35102f!important}

  /* Page de saisie : vrai papier clair, sans traces de l'ancien thème violet */
  .section-saisie{padding:18px 14px calc(78px + env(safe-area-inset-bottom))!important;background:var(--v29-cream)!important;max-width:none!important}
  .section-saisie .grand-titre{font-size:2rem!important;color:#35102f!important;margin-top:0!important}
  .section-saisie .grand-sous{color:#7b6574!important;letter-spacing:.12em!important}
  .section-saisie .bloc,.section-saisie .profils-bloc{background:#fffaf3!important;border:1px solid #dfccb0!important;border-radius:14px!important;box-shadow:0 5px 14px rgba(72,36,50,.08)!important}

  /* Pages internes : bandeau prune comme écran central de la maquette */
  .section-modules{background:var(--v29-cream)!important;padding:0 0 calc(76px + env(safe-area-inset-bottom))!important;min-height:100dvh!important}
  .mobile-module-head{
    display:grid!important;grid-template-columns:40px 1fr 40px!important;align-items:center!important;
    position:sticky!important;top:0!important;z-index:120!important;margin:0!important;
    min-height:62px!important;padding:8px 10px!important;
    background:linear-gradient(180deg,#3a1234,#32102e)!important;border-bottom:1px solid rgba(226,183,109,.25)!important;
  }
  .mobile-back{width:36px!important;height:36px!important;border:0!important;background:transparent!important;color:#fff9f1!important;font-size:1.7rem!important}
  .mobile-module-head>div{grid-column:2;text-align:center!important}
  .mobile-module-kicker{display:none!important}
  .mobile-module-title{font-family:'Cormorant Garamond',serif!important;font-size:1.28rem!important;line-height:1!important;color:#fff9f0!important;text-align:center!important;margin:0!important}
  .mobile-module-head:after{content:'ⓘ';grid-column:3;color:#fff9f0;font-size:1rem;text-align:center;opacity:.85}
  .modules-onglets{display:none!important}
  .mod-panneau{padding:14px!important;background:transparent!important}
  .bloc,.profils-bloc,.rapport-bloc,.planetes-tableau,.resultats,.fenetre-card,.y-card{
    background:linear-gradient(145deg,#fffdf8,#fbf1e7)!important;border:1px solid #e0cdb4!important;border-radius:14px!important;box-shadow:0 5px 14px rgba(68,31,46,.075)!important;color:#2d1930!important
  }
  .bloc-titre,.rapport-bloc-titre,.profils-titre,.res-titre,.grand-titre{font-family:'Cormorant Garamond',serif!important;color:#35102f!important}
  .champ-label{color:#513a4f!important;font-weight:700!important}
  .champ-input,.profils-select,select.champ-input,textarea.champ-input{background:#fffdf9!important;border:1px solid #d8c3a7!important;color:#2d1930!important;border-radius:10px!important}
  .genre-btn,.dom-btn,.per-btn,.f-btn,.btn-profil{background:#fffaf2!important;border:1px solid #ddc8aa!important;color:#35102f!important;border-radius:10px!important}
  .genre-btn.actif,.dom-btn.actif,.per-btn.actif,.f-btn.actif{background:#35102f!important;color:#fffaf1!important;border-color:#35102f!important}
  .btn-principal{min-height:48px!important;border-radius:11px!important;background:linear-gradient(135deg,#4c1744,#30102d)!important;color:#e9be74!important;font-family:'Cormorant Garamond',serif!important;font-size:1.06rem!important;box-shadow:0 4px 10px rgba(52,17,47,.16)!important}
  .btn-retour{background:#fffaf3!important;border:1px solid #dbc5a6!important;color:#35102f!important;border-radius:10px!important}

  /* Grands événements : carte + lecture + chronologie comme le 2e téléphone */
  #mod-evenements{padding:12px 14px 18px!important}
  #mod-evenements #ev-form{padding:8px 0 0!important}
  .ev-hero-title{font-size:1.58rem!important;text-align:center!important;color:#35102f!important;margin:0!important}
  .ev-hero-sub{font-size:.88rem!important;text-align:center!important;color:#6f5768!important;margin:1px 0 12px!important}
  .ev-section-titre{font-family:'Cormorant Garamond',serif!important;font-size:1.08rem!important;letter-spacing:0!important;text-transform:none!important;color:#35102f!important;margin:14px 0 7px!important}
  .ev-card{position:relative!important;padding:16px 15px!important;border-radius:16px!important;background:linear-gradient(145deg,#fffefb 0%,#f7edf1 100%)!important;border:1px solid #decbb8!important;box-shadow:0 6px 14px rgba(67,31,46,.11)!important;margin-bottom:13px!important}
  .ev-card-header{display:block!important;padding-right:0!important}
  .ev-card-titre{font-family:'Cormorant Garamond',serif!important;font-size:1.42rem!important;color:#35102f!important;line-height:1.05!important;margin-bottom:4px!important}
  .ev-trend{font-family:'Cormorant Garamond',serif!important;font-size:.90rem!important;padding:0!important;border:0!important;background:transparent!important;text-transform:none!important;letter-spacing:0!important}
  .ev-meta-grid{margin:10px 0 9px!important;border-top:1px solid #e3d7c9!important;display:block!important}
  .ev-meta-pill{display:grid!important;grid-template-columns:98px 1fr!important;min-height:32px!important;align-items:center!important;padding:5px 0!important;background:transparent!important;border:0!important;border-bottom:1px solid #eee4d8!important;border-radius:0!important}
  .ev-meta-pill small{font-size:.67rem!important;text-transform:none!important;letter-spacing:0!important;color:#6d5967!important;margin:0!important}
  .ev-meta-pill strong{font-family:'Cormorant Garamond',serif!important;font-size:.91rem!important;color:#2d1930!important}
  .ev-card-date{font-family:'Cormorant Garamond',serif!important;color:#38263a!important;font-size:.85rem!important;margin:8px 0!important}
  .ev-card-desc{font-size:.79rem!important;line-height:1.48!important;color:#4d3c49!important}
  .ev-card-compte{display:none!important}
  #ev-cycles{display:grid!important;gap:8px!important}
  .ev-cycle{padding:11px!important;background:#fffaf3!important;border:1px solid #dfcbae!important;border-radius:12px!important;box-shadow:none!important}
  .ev-cycle-titre{font-family:'Cormorant Garamond',serif!important;color:#35102f!important;font-size:.94rem!important}
  .ev-cycle-desc{font-size:.75rem!important;line-height:1.4!important;color:#5e4c59!important}
  .ev-timeline-help{font-size:.72rem!important;color:#806f79!important;margin:-2px 0 9px!important}
  .ev-timeline{padding-left:32px!important;margin:0!important}
  .ev-timeline:before{left:12px!important;width:1px!important;background:#c6923f!important}
  .ev-timeline-item{padding:0 0 14px 11px!important}
  .ev-timeline-dot{left:-26px!important;top:1px!important;width:29px!important;height:29px!important;border-radius:50%!important;background:#4d1745!important;border:2px solid #f8f1e7!important;box-shadow:0 0 0 1px #6e3b63!important}
  .ev-timeline-dot:after{content:'✦';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff9ef;font-size:.65rem}
  .ev-timeline-dot.pic{background:#c58c36!important;box-shadow:0 0 0 1px #b17a29!important}
  .ev-timeline-dot.pic:after{content:'✶'}
  .ev-timeline-dot.fin:after{content:'⚑'}
  .ev-timeline-date{font-family:'Cormorant Garamond',serif!important;font-size:.87rem!important;color:#35102f!important;text-transform:none!important;letter-spacing:0!important;font-weight:700!important}
  .ev-timeline-title{font-family:'Cormorant Garamond',serif!important;font-size:.90rem!important;color:#2d1930!important;margin:1px 0!important}
  .ev-timeline-kind{font-size:.72rem!important;line-height:1.35!important;color:#6c5967!important}

  /* Compte / Premium : panneau blanc et tableau plum-or */
  #modal-compte{background:rgba(42,14,37,.54)!important;align-items:flex-end!important;padding:0!important}
  #modal-compte>div{width:100%!important;max-width:none!important;max-height:92dvh!important;overflow:auto!important;border-radius:22px 22px 0 0!important;background:#fffaf3!important;border:1px solid #d9bd91!important;color:#2d1930!important;padding:18px 15px!important;box-shadow:0 -12px 34px rgba(43,14,38,.22)!important}
  #modal-compte h3{font-family:'Cormorant Garamond',serif!important;color:#35102f!important;text-align:center!important;font-size:1.5rem!important}
  #modal-compte input{background:#fffdf9!important;border:1px solid #d9c3a4!important;color:#2d1930!important;border-radius:10px!important}
  .cabinet-premium-panel{border-radius:14px!important;border:1px solid #dfcdb4!important;background:#fffdf8!important;overflow:hidden!important}
  .cabinet-premium-title{font-size:1.22rem!important;padding:12px 8px!important;color:#35102f!important}
  .cabinet-plan-head>div{padding:10px 6px!important}
  .cabinet-plan-head .premium{background:#4a1844!important;color:#fff8ee!important}
  .cabinet-plan-row{grid-template-columns:minmax(0,1fr) 38px 38px!important}
  .cabinet-plan-row>span{font-size:.64rem!important;padding:7px!important}
  #btn-passer-premium{height:46px!important;margin-top:10px!important;border-radius:999px!important;background:linear-gradient(135deg,#d2a04f,#b97c29)!important;color:#fffaf1!important;font-family:'Cormorant Garamond',serif!important;font-size:1.03rem!important}
}

/* Bureau/tablette : même identité, composition plus éditoriale */
@media(min-width:701px){
  body{background:#f8f1e7!important}
  .hero.cabinet-home-hero{min-height:420px!important;background:linear-gradient(180deg,#35102f,#3d1437)!important}
  .services.cabinet-home-services{max-width:760px!important;margin:0 auto!important}
  .cabinet-main-cards{max-width:720px!important}
  .service-card.cabinet-main-card{min-height:132px!important;background:#fffaf3!important;border:1px solid #dcc49e!important}
}
</style>
</head><body>
  <div class="en-tete-pdf"><div>ASTRO PAQUITA</div></div>
  ${clone.innerHTML}


</body></html>`);
  w.document.close();
  setTimeout(() => { w.focus(); w.print(); }, 400);
}

function scrollVersSaisie() {
  const s = document.getElementById('section-saisie');
  s.classList.add('visible');
  s.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function irVersModule(id) {
  if (USER) {
    masquerVitrine();
    document.getElementById('section-saisie').classList.remove('visible');
    document.getElementById('section-modules').classList.add('visible');
    document.getElementById('section-modules').scrollIntoView({ behavior: 'smooth' });
    const onglet = document.querySelector(`.mod-onglet[onclick*="'${id}'"]`);
    switchMod(id, onglet);
    majMobileTitreModule(id);
    majMobileNav(id==='evenements'?'evenements':id==='fenetre'?'fenetre':'home');
  } else {
    scrollVersSaisie();
  }
}

function masquerVitrine() {
  const a = document.getElementById('section-apercu');
  const s = document.getElementById('section-services');
  if (a) a.style.display = 'none';
  if (s) s.style.display = 'none';
}

function afficherVitrine() {
  const a = document.getElementById('section-apercu');
  const s = document.getElementById('section-services');
  if (a) a.style.display = '';
  if (s) s.style.display = '';
}

function retourAccueil() {
  afficherVitrine();
  const modules = document.getElementById('section-modules');
  const saisie = document.getElementById('section-saisie');
  if (modules) modules.classList.remove('visible');
  if (saisie) saisie.classList.remove('visible');
  majMobileNav('home');
  majMobileAccueil();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function modifierSaisie() {
  afficherVitrine();
  document.getElementById('section-modules').classList.remove('visible');
  document.getElementById('section-saisie').classList.add('visible');
  document.getElementById('section-saisie').scrollIntoView({ behavior: 'smooth' });
}

function switchMod(id, el) {
  if (!verifierAccesModulePremium(id)) return;
  majMobileTitreModule(id);
  majMobileNav(id==='evenements'?'evenements':id==='fenetre'?'fenetre':'home');
  document.querySelectorAll('.mod-panneau').forEach(p => p.classList.remove('actif'));
  document.querySelectorAll('.mod-onglet').forEach(o => o.classList.remove('actif'));
  document.getElementById('mod-' + id).classList.add('actif');
  if (el) el.classList.add('actif');

  if (id === 'fenetre') rafraichirVerrousFenetre();
  if (id === 'synastrie') { rafraichirLockSynastrie(); rafraichirSelectProfilsSynastrie(); }
  if (id === 'question') chargerHistorique();

  // Remettre le formulaire visible si résultat affiché
  const pRes = document.getElementById('p-res');
  const pForm = document.getElementById('p-form');
  if (pRes && pRes.style.display === 'block') {
    pRes.style.display = 'none';
    if (pForm) pForm.style.display = 'block';
    domP = null; perP = null;
    document.querySelectorAll('#p-form .dom-btn, #p-form .per-btn').forEach(b => b.classList.remove('actif'));
    document.getElementById('p-jour-champ').style.display='none';
  }
  const nRes = document.getElementById('n-res');
  if (nRes && nRes.style.display === 'block') {
    nRes.style.display = 'none';
    document.getElementById('n-btn').disabled = false;
  }
}

function resetRes(prefix) {
  // Cacher les résultats
  document.getElementById(prefix + '-res').style.display = 'none';

  // Réafficher le formulaire selon le module
  if (prefix === 'n') {
    // Portrait : juste le bouton, pas de form séparé
    document.getElementById('n-btn').disabled = false;
    document.getElementById('n-pw').style.display = 'none';
    document.getElementById('n-pb').style.width = '0%';
  } else if (prefix === 'q') {
    nouvelleQuestion();
  } else if (prefix === 'p') {
    const form = document.getElementById('p-form');
    if (form) form.style.display = 'block';
    document.getElementById('p-btn').disabled = false;
    document.getElementById('p-pw').style.display = 'none';
    document.getElementById('p-pb').style.width = '0%';
    // Réinitialiser les sélections
    domP = null; perP = null;
    document.querySelectorAll('#p-form .dom-btn').forEach(b => b.classList.remove('actif'));
    document.querySelectorAll('#p-form .per-btn').forEach(b => b.classList.remove('actif'));
    document.getElementById('p-jour-champ').style.display = 'none';
    const pDepart = document.getElementById('p-depart-champ');
    if (pDepart) pDepart.style.display = 'block';
    const pDateDepart = document.getElementById('p-date-depart');
    if (pDateDepart) pDateDepart.value = '';
    document.getElementById('p-date-jour').value = '';

  }
}

// ============================================================
// FORMAT DATE AUTO
// ============================================================
function initDateAuto(id) {
  const input = document.getElementById(id);
  if (!input) return;
  input.addEventListener('input', (e) => {
    let v = e.target.value.replace(/\D/g, '');
    if (v.length >= 3 && v.length <= 4) v = v.slice(0,2) + '/' + v.slice(2);
    else if (v.length >= 5) v = v.slice(0,2) + '/' + v.slice(2,4) + '/' + v.slice(4,8);
    e.target.value = v;
  });
}

// ============================================================
// ÉTAT
// ============================================================
let USER = null;
let domP = null, perP = null;

const DOM_LABELS = {amour:'Amour & Relations',travail:'Travail & Carrière',argent:'Finances & Argent',sante:'Bien-être / récupération',famille:'Famille',voyage:'Voyage',spirituel:'Spiritualité',general:'Général',finances:'Finances',chance:'Chance Générale',tous:'Tous domaines'};
const DOM_ICONES = {amour:'💑',travail:'💼',argent:'💰',sante:'🌿',famille:'👨‍👩‍👧',voyage:'✈️',spirituel:'🌙',general:'✦',finances:'◉',chance:'★',tous:'✦'};


function genreCtx() {
  const g = USER.genre || 'N';
  const prenom = USER.prenom;
  return {
    pronom: g==='F' ? 'elle' : g==='H' ? 'il' : 'cette personne',
    possessif: g==='F' ? 'sa' : g==='H' ? 'son' : 'leur',
    accord: g==='F' ? 'e' : '',
    contexte: g==='F' ? `${prenom} est une femme.` : g==='H' ? `${prenom} est un homme.` : '',
    grossesse: '',
    carriere: '',
  };
}

function contexteGenrePour(age, genre, prenom){
  const g=genre||'N';
  const nom=prenom||'La personne';
  if(g!=='F'&&g!=='H') return `Sexe/genre non précisé pour ${nom}. N'invente aucune différence liée au sexe ou au genre.`;
  const label=g==='F'?'femme':'homme';
  const jeune=age!==null&&age<18;
  return `Sexe/genre renseigné : ${nom} est ${g==='F'?'une':'un'} ${label}. Cette donnée NE CHANGE PAS les positions, aspects, scores ni dates astrologiques. Utilise-la pour les pronoms et seulement lorsqu'elle est concrètement pertinente pour interpréter un sujet réellement activé (par exemple corps/reproduction ou parentalité à l'âge adulte). ${jeune?'Comme la personne est mineure, interdiction de projeter grossesse, maternité, paternité, sexualité ou rôle parental adulte.':''} N'en déduis jamais automatiquement maternité/paternité, carrière, comportement, couple, rôle social ou destin différent. Deux thèmes astrologiquement identiques peuvent légitimement donner des tendances très proches : ne fabrique jamais une différence uniquement parce que l'un est homme et l'autre femme.`;
}
function contexteGenreVie(dateRef){
  return contexteGenrePour(ageAuMoment(dateRef||new Date()), USER&&USER.genre?USER.genre:'N', USER&&USER.prenom?USER.prenom:'La personne');
}

function ageAuMoment(dateRef){
  if(!USER || !USER.dateISO) return null;
  const dN=new Date(USER.dateISO+'T12:00:00');
  const dR=dateRef instanceof Date ? dateRef : new Date(dateRef||Date.now());
  if(Number.isNaN(dN.getTime())||Number.isNaN(dR.getTime())) return null;
  let a=dR.getFullYear()-dN.getFullYear();
  const avantAnniv=(dR.getMonth()<dN.getMonth())||(dR.getMonth()===dN.getMonth()&&dR.getDate()<dN.getDate());
  if(avantAnniv)a--;
  return Math.max(0,a);
}
function etapeVie(dateRef){
  const age=ageAuMoment(dateRef);
  if(age===null)return {age:null,code:'inconnu',label:'âge non déterminé'};
  if(age<=2)return {age,code:'bebe',label:'bébé / petite enfance'};
  if(age<=11)return {age,code:'enfant',label:'enfant'};
  if(age<=17)return {age,code:'ado',label:'adolescent'};
  if(age<=24)return {age,code:'jeune',label:'jeune adulte'};
  if(age<=64)return {age,code:'adulte',label:'adulte'};
  return {age,code:'senior',label:'senior'};
}
function contraintesAge(dateRef){
  const e=etapeVie(dateRef);
  if(e.code==='bebe')return `Âge au moment de l'analyse : ${e.age} an(s), étape : ${e.label}. INTERDICTION de parler de couple, rencontre amoureuse, travail, carrière, emploi, argent personnel, grossesse ou choix d'adulte. Les domaines pertinents sont : développement/adaptation, foyer, proches, personnes qui s'occupent de l'enfant, sécurité affective, routines, sommeil/énergie sans diagnostic, déplacements familiaux et changements de cadre.`;
  if(e.code==='enfant')return `Âge au moment de l'analyse : ${e.age} ans, étape : ${e.label}. INTERDICTION de parler de couple, sexualité, emploi, carrière, crédit, investissement ou responsabilités d'adulte. Parle de développement, famille, école/apprentissages, camarades, activités, sécurité, rythme de vie, changements de foyer ou d'organisation.`;
  if(e.code==='ado')return `Âge au moment de l'analyse : ${e.age} ans, étape : ${e.label}. Ne parle pas de carrière installée, mariage, crédit ou parentalité comme si la personne était adulte. Traduis le travail en études/orientation/stage/projets, et l'affectif en relations adaptées à l'âge.`;
  if(e.code==='senior')return `Âge au moment de l'analyse : ${e.age} ans, étape : ${e.label}. Ne suppose pas que la personne travaille ni qu'elle cherche une promotion. Explore sans biais : direction personnelle, relations, famille/proches, foyer/logement, finances/patrimoine, activités/projets, transmission, déplacements, rythme/énergie et réseau. Si le domaine Travail est explicitement choisi, parle d'activité, responsabilités, engagement, projet ou transmission, sans supposer un emploi salarié.`;
  return `Âge au moment de l'analyse : ${e.age} ans, étape : ${e.label}. Adapte tous les scénarios à cet âge réel et n'invente jamais une situation de vie incompatible.`;
}

function domainesVieUniversels(dateRef){
  const e=etapeVie(dateRef||new Date());
  if(e.code==='bebe')return 'développement/adaptation, famille et personnes qui s’occupent de l’enfant, foyer/cadre de vie, rythme/routines/énergie, déplacements/changements de cadre';
  if(e.code==='enfant')return 'développement/autonomie, famille/proches, foyer/cadre de vie, école/apprentissages, camarades/activités/projets, rythme/énergie, déplacements/changements de cadre';
  if(e.code==='ado')return 'direction personnelle, études/orientation/stage, relations/sentiments adaptés à l’âge, famille/proches, foyer/logement, argent de poche/ressources si pertinent, projets/activités/réseau, voyages/mobilité, rythme/énergie';
  if(e.code==='senior')return 'direction personnelle, relations, famille/proches, foyer/logement, finances/patrimoine, activités/engagements/transmission, projets/réseau, voyages/mobilité, rythme/énergie';
  return 'direction personnelle, travail/activité/statut, couple/relations, famille/proches, foyer/logement, finances/patrimoine, enfants/projets personnels, études/orientation, voyages/mobilité, rythme/énergie, projets/réseau';
}

function contexteAnalyseUniversel(dateRef, specialise=false){
  const age=contraintesAge(dateRef||new Date());
  const domaines=domainesVieUniversels(dateRef||new Date());
  const portee=specialise
    ? 'Cette analyse est spécialisée : reste centré sur le sujet demandé, mais ne déduis jamais automatiquement famille, couple ou travail si les données ne les indiquent pas.'
    : 'Cette analyse est large : explore réellement tous les domaines pertinents avant de hiérarchiser ceux qui ressortent le plus fort.';
  return `${age}
${contexteGenreVie(dateRef||new Date())}
RÈGLE GLOBALE DE COHÉRENCE : ${portee}
Domaines pertinents à examiner pour cet âge : ${domaines}.
AUCUN domaine n'est prioritaire par défaut. La famille, le couple et le travail ne doivent apparaître que s'ils sont réellement soutenus par les données ou explicitement demandés.
Le favorable exceptionnel, le difficile exceptionnel et le contrasté ont exactement le même niveau de priorité.
N'invente jamais un événement pour remplir une analyse ordinaire.`;
}

function ageDepuisISO(iso,dateRef){
  if(!iso)return null;
  const dN=new Date(iso+'T12:00:00'), dR=dateRef instanceof Date?dateRef:new Date(dateRef||Date.now());
  if(Number.isNaN(dN.getTime())||Number.isNaN(dR.getTime()))return null;
  let a=dR.getFullYear()-dN.getFullYear();
  if(dR.getMonth()<dN.getMonth()||(dR.getMonth()===dN.getMonth()&&dR.getDate()<dN.getDate()))a--;
  return Math.max(0,a);
}

function relationCompatibleAge(mode,dateISO1,dateISO2,dateRef){
  const a1=ageDepuisISO(dateISO1,dateRef||new Date()), a2=ageDepuisISO(dateISO2,dateRef||new Date());
  const mineurJeune=(a1!==null&&a1<=11)||(a2!==null&&a2<=11);
  const mineur=(a1!==null&&a1<18)||(a2!==null&&a2<18);
  if(mineurJeune && ['couple','rencontre','ex','compliquee','pro'].includes(mode))return false;
  if(mineur && mode==='pro')return false;
  return true;
}

function intentionCompatibleAge(intention,dateRef){
  const e=etapeVie(dateRef||new Date());
  if(e.code==='bebe'||e.code==='enfant')return !['argent','travail','investir','amour','enfant'].includes(intention);
  if(e.code==='ado')return !['investir','enfant'].includes(intention);
  if(e.code==='senior')return intention!=='enfant';
  return true;
}
function adapterInterfaceAge(dateRef){
  if(!USER)return;
  const e=etapeVie(dateRef||new Date());
  const boutons=document.querySelectorAll('#p-domaines .dom-btn');
  boutons.forEach(b=>{
    const oc=String(b.getAttribute('onclick')||'');
    const lab=b.querySelector('.dom-label');
    b.style.display=''; b.style.opacity=''; b.style.pointerEvents='';
    if(e.code==='bebe'||e.code==='enfant'){
      if(/'amour'|'travail'|'argent'/.test(oc)){b.style.display='none';if(b.classList.contains('actif'))b.classList.remove('actif');}
    } else if(e.code==='ado'){
      if(/'travail'/.test(oc)&&lab)lab.textContent='Études / orientation';
      if(/'amour'/.test(oc)&&lab)lab.textContent='Relations';
    } else if(e.code==='senior'){
      if(/'travail'/.test(oc)&&lab)lab.textContent='Activité / projets';
    } else {
      if(/'travail'/.test(oc)&&lab)lab.textContent='Travail';
      if(/'amour'/.test(oc)&&lab)lab.textContent='Amour';
    }
  });
  const intents=document.querySelectorAll('#f-intentions .f-btn');
  intents.forEach(b=>{
    const oc=String(b.getAttribute('onclick')||'');
    b.style.display='';
    if(e.code==='bebe'||e.code==='enfant'){
      if(/'argent'|'travail'|'investir'|'amour'|'enfant'/.test(oc))b.style.display='none';
    } else if(e.code==='ado'){
      if(/'investir'|'enfant'/.test(oc))b.style.display='none';
      const lab=b.querySelector('.f-label'); if(/'travail'/.test(oc)&&lab)lab.textContent='Études / orientation';
    } else if(e.code==='senior'){
      if(/'enfant'/.test(oc))b.style.display='none';
      const lab=b.querySelector('.f-label'); if(/'travail'/.test(oc)&&lab)lab.textContent='Activité / projet';
    }
  });
  const qBoutons=document.querySelectorAll('#q-domaines .dom-btn');
  qBoutons.forEach(b=>{
    const oc=String(b.getAttribute('onclick')||'');
    const lab=b.querySelector('.dom-label');
    b.style.display='';
    if(e.code==='bebe'||e.code==='enfant'){
      if(/'amour'|'travail'|'argent'/.test(oc)){b.style.display='none';if(b.classList.contains('actif'))b.classList.remove('actif');}
    } else if(e.code==='ado'){
      if(/'travail'/.test(oc)&&lab)lab.textContent='Études / orientation';
      if(/'amour'/.test(oc)&&lab)lab.textContent='Relations';
    } else if(e.code==='senior'){
      if(/'travail'/.test(oc)&&lab)lab.textContent='Activité / projets';
    } else {
      if(/'travail'/.test(oc)&&lab)lab.textContent='Travail';
      if(/'amour'/.test(oc)&&lab)lab.textContent='Amour';
    }
  });
  if((e.code==='bebe'||e.code==='enfant')&&['amour','travail','argent'].includes(domP))domP=null;
  if((e.code==='bebe'||e.code==='enfant')&&['amour','travail','argent'].includes(domQ))domQ=null;
  if(intentionF && !intentionCompatibleAge(intentionF,dateRef||new Date()))intentionF=null;
}

function selGenre(val, el) {
  document.getElementById('s-genre').value = val;
  document.querySelectorAll('.genre-btn').forEach(b => b.classList.remove('actif'));
  el.classList.add('actif');
}
function selD(ctx, val, el) {
  if (ctx==='p') domP=val;
  const container = ctx==='p' ? document.getElementById('p-form') : document.getElementById('c-form');
  if (container) container.querySelectorAll('.dom-btn').forEach(b => b.classList.remove('actif'));
  el.classList.add('actif');
}
function selP(ctx, val, el) {
  if (ctx==='p') {
    perP=val;
    // Afficher le champ date si "jour" sélectionné
    const jouChamp = document.getElementById('p-jour-champ');
    if (jouChamp) jouChamp.style.display = (val==='jour' || val==='journee') ? 'block' : 'none';
    const pDep = document.getElementById('p-depart-champ');
    if (pDep) pDep.style.display = 'none';
    document.querySelectorAll('#p-form .per-btn').forEach(b => b.classList.remove('actif'));
  }
  el.classList.add('actif');
}

// ============================================================
// VALIDATION SAISIE
// ============================================================
function validerSaisie() {
  const prenom = document.getElementById('s-prenom').value.trim();
  const dateRaw = document.getElementById('s-date').value.trim();
  const heureRaw = document.getElementById('s-heure').value.trim();
  const lat = parseFloat(document.getElementById('s-lat').value);
  const lon = parseFloat(document.getElementById('s-lon').value);
  const tz = document.getElementById('s-tz').value;
  const ville = document.getElementById('s-ville').value;

  // Valider heure HH:MM
  const heureMatch = heureRaw.match(/^(\d{1,2}):(\d{2})$/);
  if (!heureMatch) { affErr('s-erreur','Format d\'heure invalide. Ex : 03:30'); return; }
  const heure = `${heureMatch[1].padStart(2,'0')}:${heureMatch[2]}`;

  const dateISO = parseDate(dateRaw);
  if (!prenom) { affErr('s-erreur', 'Veuillez saisir votre prénom.'); return; }
  if (!dateISO) { affErr('s-erreur', 'Format de date invalide. Ex : 31/12/1990'); return; }
  if (!heure) { affErr('s-erreur', 'Veuillez indiquer votre heure de naissance.'); return; }
  if (isNaN(lat) || isNaN(lon)) { affErr('s-erreur', 'Veuillez choisir votre ville de naissance dans la liste.'); return; }

  document.getElementById('s-erreur').style.display = 'none';

  // Mémoriser
  const u = convUTC(dateISO, heure, tz);
  const jd = julianDay(u.y, u.m, u.d, u.h);
  const pos = calcPos(jd);
  const { AS, MC } = calcASMC(jd, lat, lon);

  const genre = document.getElementById('s-genre').value || 'N';
  USER = { prenom, dateISO, dateRaw, heure, lat, lon, tz, ville, jd, pos, AS, MC, genre };
  domaineGratuitFenetre = null;
  try{adapterInterfaceAge(new Date());}catch(e){}

  // Afficher modules
  const mNom = document.getElementById('m-nom'); if(mNom) mNom.textContent = prenom;
  const mInfo = document.getElementById('m-info'); if(mInfo) mInfo.textContent = `${dateRaw} · ${heure} · ${ville}`;
  masquerVitrine();
  document.getElementById('section-saisie').classList.remove('visible');
  document.getElementById('section-modules').classList.add('visible');
  document.getElementById('section-modules').scrollIntoView({ behavior: 'smooth' });

  // Activer premier onglet
  switchMod('natal', document.querySelector('.mod-onglet'));
}

// ============================================================
// ÉPHÉMÉRIDES
// ============================================================
function parseDate(raw){const p=raw.trim().split('/');if(p.length!==3||p[2].length!==4)return null;return`${p[2]}-${p[1].padStart(2,'0')}-${p[0].padStart(2,'0')}`;}
function julianDay(y,mo,d,h){if(mo<=2){y--;mo+=12;}const A=Math.floor(y/100),B=2-A+Math.floor(A/4);return Math.floor(365.25*(y+4716))+Math.floor(30.6001*(mo+1))+d+B-1524.5+h/24;}
function calcSoleilApproxV88(jd){const T=(jd-2451545)/36525;let L0=280.46646+36000.76983*T;let M=(357.52911+35999.05029*T)*Math.PI/180;const C=(1.914602-0.004817*T)*Math.sin(M)+(0.019993-0.000101*T)*Math.sin(2*M);return((L0+C)%360+360)%360;}
function calcLuneApproxV88(jd){const T=(jd-2451545)/36525;const D=(297.85036+445267.11148*T)*Math.PI/180,M=(357.52772+35999.05034*T)*Math.PI/180,Mp=(134.96298+477198.867398*T)*Math.PI/180,F=(93.27191+483202.017538*T)*Math.PI/180;let lon=218.3165+481267.8813*T;lon+=6.28875*Math.sin(Mp)+1.27402*Math.sin(2*D-Mp)+0.65831*Math.sin(2*D)+0.2135*Math.sin(2*Mp)-0.18479*Math.sin(M)-0.1144*Math.sin(2*F)-0.05877*Math.sin(2*D+Mp)+0.04987*Math.sin(D);return((lon%360)+360)%360;}
function calcPlaneteApproxV88(jd,p){const T=(jd-2451545)/36525,d2r=Math.PI/180,r2d=180/Math.PI;const els={mercure:{L:252.25032350+149472.67411175*T,a:0.38709927,e:0.20563593,I:7.00497902,O:48.33076593,w:77.45779628},venus:{L:181.97980085+58517.81538729*T,a:0.72333566,e:0.00677672,I:3.39467605,O:76.67984255,w:131.60246718},mars:{L:355.45332867+19140.30268499*T,a:1.52371034,e:0.09339410,I:1.84969142,O:49.55953891,w:336.06023395},jupiter:{L:34.39644051+3034.74612775*T,a:5.202887,e:0.04838624,I:1.30439695,O:100.47390909,w:14.72847983},saturne:{L:49.95424423+1222.49362201*T,a:9.53667594,e:0.05386179,I:2.48599187,O:113.66242448,w:92.59887831},uranus:{L:313.23810451+428.48202785*T,a:19.18916464,e:0.04725744,I:0.77263783,O:74.01692503,w:170.95427630},neptune:{L:-55.12002969+218.45945325*T,a:30.06992276,e:0.00859048,I:1.77004347,O:131.78422574,w:44.96476227},pluton:{L:238.92903833+145.20780515*T,a:39.48211675,e:0.24882730,I:17.14001206,O:110.30393684,w:224.06891629}};
const el=els[p];if(!el)return 0;
let M=((el.L-el.w)%360+360)%360*d2r,E=M;for(let i=0;i<10;i++)E=M+el.e*Math.sin(E);
const xv=el.a*(Math.cos(E)-el.e),yv=el.a*Math.sqrt(1-el.e*el.e)*Math.sin(E);
const v=Math.atan2(yv,xv)*r2d,r=Math.sqrt(xv*xv+yv*yv);
const lp=((v+el.w)%360+360)%360*d2r,I_r=el.I*d2r,O_r=el.O*d2r;
const xh=r*(Math.cos(O_r)*Math.cos(lp-O_r)-Math.sin(O_r)*Math.sin(lp-O_r)*Math.cos(I_r));
const yh=r*(Math.sin(O_r)*Math.cos(lp-O_r)+Math.cos(O_r)*Math.sin(lp-O_r)*Math.cos(I_r));
const slon=(calcSoleilApproxV88(jd)+180)*d2r;
return((Math.atan2(yh-Math.sin(slon),xh-Math.cos(slon))*r2d)%360+360)%360;}
function calcNoeud(jd){const T=(jd-2451545)/36525;return((125.04452-1934.136261*T)%360+360)%360;}
// V88 — éphémérides géocentriques haute précision.
// Astronomy Engine est utilisé en priorité (positions apparentes, écliptique vraie de date).
// Les anciennes formules restent uniquement comme repli si le CDN est indisponible.
function astroEngineReadyV88(){
  return typeof window!=='undefined' && window.Astronomy && Astronomy.GeoVector && Astronomy.Ecliptic;
}
function astroDateFromJDV88(jd){ return new Date((jd-2440587.5)*86400000); }
function astroNormV88(x){ return ((Number(x)%360)+360)%360; }
function astroBodyV88(p){
  if(!astroEngineReadyV88()||!Astronomy.Body)return null;
  const m={mercure:'Mercury',venus:'Venus',mars:'Mars',jupiter:'Jupiter',saturne:'Saturn',uranus:'Uranus',neptune:'Neptune',pluton:'Pluto'};
  return Astronomy.Body[m[String(p||'').toLowerCase()]]||null;
}
function astroGeoLonV88(jd,kind){
  if(!astroEngineReadyV88()) return null;
  try{
    const date=astroDateFromJDV88(jd);
    if(kind==='soleil'){
      const s=Astronomy.SunPosition(date); return Number.isFinite(s?.elon)?astroNormV88(s.elon):null;
    }
    if(kind==='lune'){
      const m=Astronomy.EclipticGeoMoon(date); return Number.isFinite(m?.lon)?astroNormV88(m.lon):null;
    }
    const body=astroBodyV88(kind); if(!body)return null;
    const vec=Astronomy.GeoVector(body,date,true);
    const ecl=Astronomy.Ecliptic(vec);
    return Number.isFinite(ecl?.elon)?astroNormV88(ecl.elon):null;
  }catch(e){ return null; }
}
function calcSoleil(jd){ const v=astroGeoLonV88(jd,'soleil'); return v===null?calcSoleilApproxV88(jd):v; }
function calcLune(jd){ const v=astroGeoLonV88(jd,'lune'); return v===null?calcLuneApproxV88(jd):v; }
function calcPlanete(jd,p){ const v=astroGeoLonV88(jd,p); return v===null?calcPlaneteApproxV88(jd,p):v; }

// Déclinaison géocentrique vraie de date, utilisée seulement pour une information OOB fiable.
function astroDeclinationV88(jd,nom){
  if(!astroEngineReadyV88())return null;
  try{
    const map={Soleil:'Sun',Lune:'Moon',Mercure:'Mercury',Venus:'Venus',Mars:'Mars',Jupiter:'Jupiter',Saturne:'Saturn',Uranus:'Uranus',Neptune:'Neptune',Pluton:'Pluto'};
    const body=Astronomy.Body?.[map[nom]]; if(!body)return null;
    const date=astroDateFromJDV88(jd),vec=Astronomy.GeoVector(body,date,true);
    const rot=Astronomy.Rotation_EQJ_EQD(date),eqd=Astronomy.RotateVector(rot,vec);
    const dec=Math.atan2(eqd.z,Math.hypot(eqd.x,eqd.y))*180/Math.PI;
    return Number.isFinite(dec)?dec:null;
  }catch(e){return null;}
}

function calcASMC(jd,lat,lon){const T=(jd-2451545)/36525;let GMST=280.46061837+360.98564736629*(jd-2451545)+0.000387933*T*T;const LMST=(((GMST+lon)%360)+360)%360,eps=(23.439291111-0.013004167*T)*Math.PI/180,LMST_r=LMST*Math.PI/180,lat_r=lat*Math.PI/180;let MC=Math.atan2(Math.tan(LMST_r),Math.cos(eps))*180/Math.PI;MC=((MC%360)+360)%360;if(LMST>180){if(MC<180)MC+=180;}else{if(MC>180)MC-=180;}MC=((MC%360)+360)%360;let AS=((Math.atan2(-Math.cos(LMST_r),Math.sin(eps)*Math.tan(lat_r)+Math.cos(eps)*Math.sin(LMST_r))*180/Math.PI)%360+360)%360;AS=(AS+180)%360;return{AS,MC};}

function calcObliquite(jd){const T=(jd-2451545)/36525;return 23.439291111-0.013004167*T-0.000000164*T*T;}
const ASTRO_POS_CACHE_V88=new Map();
function calcPos(jd){
  // V88 — cache d'éphémérides : indispensable pour les scans 10 ans (Fenêtre/Timeline/Question).
  // La clé au millionième de jour garde une précision sub-seconde tout en mutualisant les appels identiques.
  const key=Number(jd).toFixed(6);const hit=ASTRO_POS_CACHE_V88.get(key);if(hit)return hit;
  const out={Soleil:calcSoleil(jd),Lune:calcLune(jd),Mercure:calcPlanete(jd,'mercure'),Venus:calcPlanete(jd,'venus'),Mars:calcPlanete(jd,'mars'),Jupiter:calcPlanete(jd,'jupiter'),Saturne:calcPlanete(jd,'saturne'),Uranus:calcPlanete(jd,'uranus'),Neptune:calcPlanete(jd,'neptune'),Pluton:calcPlanete(jd,'pluton'),Noeud:calcNoeud(jd)};
  if(ASTRO_POS_CACHE_V88.size>25000)ASTRO_POS_CACHE_V88.clear();ASTRO_POS_CACHE_V88.set(key,out);return out;
}
function convUTC(ds,hs,tz){
  // Luxon est utilisé quand il est disponible. Sur certains iPhone ou en ouverture locale,
  // le CDN peut ne pas charger : on garde alors un repli pour éviter que tout le site bloque.
  try {
    if (window.luxon && luxon.DateTime) {
      const DateTime = luxon.DateTime;
      const dt=DateTime.fromISO(`${ds}T${hs}`,{zone:tz});
      if(!dt.isValid)throw new Error('Fuseau invalide');
      const u=dt.toUTC();
      return{h:u.hour+u.minute/60,y:u.year,m:u.month,d:u.day};
    }
  } catch(e) {}
  const parts = ds.split('-').map(Number);
  const hp = hs.split(':').map(Number);
  const local = new Date(parts[0], parts[1]-1, parts[2], hp[0]||0, hp[1]||0, 0);
  return {h: local.getUTCHours() + local.getUTCMinutes()/60, y: local.getUTCFullYear(), m: local.getUTCMonth()+1, d: local.getUTCDate()};
}
function jdVersDate(jd){const z=Math.floor(jd+0.5),a=z<2299161?z:z+1+Math.floor((z-1867216.25)/36524.25)-Math.floor((z-1867216.25)/36524.25/4),b=a+1524,c=Math.floor((b-122.1)/365.25),d=Math.floor(365.25*c),e=Math.floor((b-d)/30.6001),day=b-d-Math.floor(30.6001*e),month=e<14?e-1:e-13,year=month>2?c-4716:c-4715;return new Date(year,month-1,day);}

// ============================================================
// V89 — ancien tableau de pondération générique supprimé : le moteur sectoriel V51/V82 est la source unique des prévisions.
// Les progressions secondaires restent calculées ci-dessous avec le rapport jour-pour-an.
function calcAnneeVieExacte(jdNatal, jdAnalyse) {
  // Année tropique = 365.24219 jours
  // On calcule le nombre précis d'années écoulées
  const ANNEE_TROPIQUE = 365.24219;
  const joursEcoules = jdAnalyse - jdNatal;
  return joursEcoules / ANNEE_TROPIQUE;
}

function calcProgressions(jdNatal, anneeVie) {
  // jdProg = natal + nombre d'années écoulées (converti en jours 1:1)
  // anneeVie est déjà en années — on l'ajoute directement en jours
  const jdProg = jdNatal + anneeVie;
  const pos = calcPos(jdProg);
  const { AS, MC } = calcASMC(jdProg, USER.lat, USER.lon);
  return { ...pos, AS, MC };
}





// ============================================================
// PROFECTIONS ANNUELLES
// ============================================================
function calcProfection(jdNatal, jdAnalyse) {
  const ageExact = calcAnneeVieExacte(jdNatal, jdAnalyse);
  const age = Math.max(0, Math.floor(ageExact));
  const maisonProfectee = age % 12; // 0 = maison I, 9 = maison X
  const signeAsc = Math.floor((((USER && USER.AS !== undefined ? USER.AS : 0) % 360) + 360) % 360 / 30);
  const signeActive = (signeAsc + maisonProfectee) % 12;
  // Maîtrises traditionnelles : Bélier→Mars, Taureau→Vénus, etc.
  const maitres = ['Mars','Venus','Mercure','Lune','Soleil','Mercure','Venus','Mars','Jupiter','Saturne','Saturne','Jupiter'];
  return { maisonProfectee, age, ageExact, signeActive, maitreAnnee: maitres[signeActive] };
}


// ============================================================
// RÉVOLUTION SOLAIRE
// ============================================================
function calcRevolutionSolaire(jdNatal, annee) {
  const solNatal = calcSoleil(jdNatal);
  // Point de départ : jdNatal + annee jours (1 an = 365.24219 jours)
  let jdRS = jdNatal + annee * 365.24219;
  // Affiner par itération (convergence rapide)
  for (let i = 0; i < 30; i++) {
    const solTransit = calcSoleil(jdRS);
    let diff = solTransit - solNatal;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    if (Math.abs(diff) < 0.0001) break;
    jdRS -= diff / 360 * 365.24219;
  }
  return jdRS;
}

function scoreRevolutionSolaire(jdNatal, jdAnalyse, posN, AS, MC, dom) {
  const annee = Math.floor(calcAnneeVieExacte(jdNatal, jdAnalyse));
  const jdRS = calcRevolutionSolaire(jdNatal, annee);
  // Positions au moment de la révolution solaire
  const posRS = calcPos(jdRS);
  const { AS: AS_rs, MC: MC_rs } = calcASMC(jdRS, USER.lat, USER.lon);
  // Aspects entre RS et natal
  let s = 0;
  const points = { ...posRS, AS: AS_rs, MC: MC_rs };
  const natal = { ...posN, AS, MC };
  const aspects = [0, 60, 90, 120, 180];
  const orbe = 1.20;
  for (const [nomT, degT] of Object.entries(points)) {
    for (const [nomN, degN] of Object.entries(natal)) {
      let diff = Math.abs(degT - degN);
      if (diff > 180) diff = 360 - diff;
      for (const a of aspects) {
        const ecart = Math.abs(diff - a);
        if (ecart <= orbe) {
          const est_harm = a === 0 || a === 60 || a === 120;
          const est_ben = nomT === 'Jupiter' || nomT === 'Venus' || nomT === 'Soleil';
          const est_mal = nomT === 'Saturne' || nomT === 'Mars' || nomT === 'Pluton';
          if (est_harm && est_ben) s += (1 - ecart/orbe) * 1.5;
          if (!est_harm && est_mal) s -= (1 - ecart/orbe) * 1.5;
          if (est_harm && est_mal) s += (1 - ecart/orbe) * 0.5;
          if (!est_harm && est_ben) s -= (1 - ecart/orbe) * 0.5;
        }
      }
    }
  }
  return s * 0.5; // Pondération RS
}

// ============================================================
// ÉCLIPSES (solaires et lunaires)
// ============================================================
const ECLIPSES_OFFICIELLES_2025_2030 = [
  // Dates du maximum d'éclipse — tables NASA/GSFC 2021-2030.
  ['2025-03-14','lunaire'],['2025-03-29','solaire'],['2025-09-07','lunaire'],['2025-09-21','solaire'],
  ['2026-02-17','solaire'],['2026-03-03','lunaire'],['2026-08-12','solaire'],['2026-08-28','lunaire'],
  ['2027-02-06','solaire'],['2027-02-20','lunaire'],['2027-07-18','lunaire'],['2027-08-02','solaire'],['2027-08-17','lunaire'],
  ['2028-01-12','lunaire'],['2028-01-26','solaire'],['2028-07-06','lunaire'],['2028-07-22','solaire'],['2028-12-31','lunaire'],
  ['2029-01-14','solaire'],['2029-06-12','solaire'],['2029-06-26','lunaire'],['2029-07-11','solaire'],['2029-12-05','solaire'],['2029-12-20','lunaire'],
  ['2030-06-01','solaire'],['2030-06-15','lunaire'],['2030-11-25','solaire'],['2030-12-09','lunaire'],
  // NASA/GSFC 2031-2036 — couverture complète de la Timeline 10 ans au départ de 2026
  ['2031-05-07','lunaire'],['2031-05-21','solaire'],['2031-06-05','lunaire'],['2031-10-30','lunaire'],['2031-11-14','solaire'],
  ['2032-04-25','lunaire'],['2032-05-09','solaire'],['2032-10-18','lunaire'],['2032-11-03','solaire'],
  ['2033-03-30','solaire'],['2033-04-14','lunaire'],['2033-09-23','solaire'],['2033-10-08','lunaire'],
  ['2034-03-20','solaire'],['2034-04-03','lunaire'],['2034-09-12','solaire'],['2034-09-28','lunaire'],
  ['2035-02-22','lunaire'],['2035-03-09','solaire'],['2035-08-19','lunaire'],['2035-09-02','solaire'],
  ['2036-02-11','lunaire'],['2036-02-27','solaire'],['2036-07-23','solaire'],['2036-08-07','lunaire'],['2036-08-21','solaire']
];

const ECLIPSE_CACHE_V88 = new Map();
const ECLIPSE_YEAR_CACHE_V89 = new Map();
function prevEclipseFactorV89(type,kind){
  try{
    if(type==='lunaire'){
      if(Astronomy?.EclipseKind && kind===Astronomy.EclipseKind.Penumbral) return .65;
      if(Astronomy?.EclipseKind && kind===Astronomy.EclipseKind.Partial) return .85;
      return 1;
    }
    if(Astronomy?.EclipseKind && kind===Astronomy.EclipseKind.Partial) return .85;
    return 1;
  }catch(e){return 1;}
}
function prevEclipseFallbackYearV89(year){
  return ECLIPSES_OFFICIELLES_2025_2030.filter(([iso])=>Number(iso.slice(0,4))===year).map(([iso,type])=>{
    const [y,m,d]=iso.split('-').map(Number); let jdE=julianDay(y,m,d,12);
    try{
      if(astroEngineReadyV88() && Astronomy.SearchMoonPhase){
        const phase=Astronomy.SearchMoonPhase(type==='solaire'?0:180,astroDateFromJDV88(jdE-2.2),4.4);
        if(phase?.date)jdE=phase.date.getTime()/86400000+2440587.5;
      }
    }catch(e){}
    return {jd:jdE,type,date:astroDateFromJDV88(jdE),kind:null,factor:1,source:'table de secours + syzygie astronomique'};
  });
}
function prevEclipseYearV89(year){
  year=Number(year); if(ECLIPSE_YEAR_CACHE_V89.has(year))return ECLIPSE_YEAR_CACHE_V89.get(year);
  let out=[];
  if(astroEngineReadyV88() && Astronomy.SearchGlobalSolarEclipse && Astronomy.NextGlobalSolarEclipse && Astronomy.SearchLunarEclipse && Astronomy.NextLunarEclipse){
    try{
      const begin=new Date(Date.UTC(year,0,1,0,0,0)), end=new Date(Date.UTC(year,11,31,23,59,59));
      let s=Astronomy.SearchGlobalSolarEclipse(new Date(Date.UTC(year,0,1)-40*86400000));
      for(let guard=0;s&&guard<8;guard++){
        const d=s.peak?.date; if(!(d instanceof Date))break;
        if(d>end)break;
        if(d>=begin){const jd=d.getTime()/86400000+2440587.5;out.push({jd,type:'solaire',date:d,kind:s.kind,factor:prevEclipseFactorV89('solaire',s.kind),source:'Astronomy Engine — éclipse solaire exacte'});}
        s=Astronomy.NextGlobalSolarEclipse(s.peak);
      }
      let l=Astronomy.SearchLunarEclipse(new Date(Date.UTC(year,0,1)-40*86400000));
      for(let guard=0;l&&guard<8;guard++){
        const d=l.peak?.date; if(!(d instanceof Date))break;
        if(d>end)break;
        if(d>=begin){const jd=d.getTime()/86400000+2440587.5;out.push({jd,type:'lunaire',date:d,kind:l.kind,factor:prevEclipseFactorV89('lunaire',l.kind),source:'Astronomy Engine — éclipse lunaire exacte'});}
        l=Astronomy.NextLunarEclipse(l.peak);
      }
    }catch(e){out=[];}
  }
  if(!out.length)out=prevEclipseFallbackYearV89(year);
  const uniq=new Map();
  for(const e of out){const k=`${e.type}|${Math.round(e.jd*24)}`;if(!uniq.has(k))uniq.set(k,e);}
  out=[...uniq.values()].sort((a,b)=>a.jd-b.jd); ECLIPSE_YEAR_CACHE_V89.set(year,out); return out;
}
function prevEclipseRangeV89(startDate,endDate){
  const a=startDate instanceof Date?startDate:new Date(startDate), b=endDate instanceof Date?endDate:new Date(endDate);
  if(isNaN(a)||isNaN(b))return [];
  const out=[];for(let y=a.getUTCFullYear();y<=b.getUTCFullYear();y++)for(const e of prevEclipseYearV89(y))if(e.date>=a&&e.date<=b)out.push(e);
  return out.sort((x,y)=>x.jd-y.jd);
}
function calcEclipses(jdAnalyse) {
  const d=astroDateFromJDV88(jdAnalyse), years=[d.getUTCFullYear()-1,d.getUTCFullYear(),d.getUTCFullYear()+1];
  const out=[];
  for(const y of years)for(const raw of prevEclipseYearV89(y)){
    if(Math.abs(jdAnalyse-raw.jd)>1.35)continue;
    const key=`${raw.type}|${raw.jd.toFixed(6)}`;let e=ECLIPSE_CACHE_V88.get(key);
    if(!e){const lon=raw.type==='solaire'?calcSoleil(raw.jd):calcLune(raw.jd);e={...raw,lon,dateISO:raw.date.toISOString().slice(0,10)};ECLIPSE_CACHE_V88.set(key,e);}
    out.push(e);
  }
  return out;
}


// ============================================================
// ARC DE SOLEIL
// ============================================================
function calcArcSoleil(jdNatal, anneeVie) {
  const solNatal = calcSoleil(jdNatal);
  const solProg = calcSoleil(jdNatal + anneeVie);
  return ((solProg - solNatal + 360) % 360); // Arc en degrés
}


// ============================================================
// NŒUDS LUNAIRES (transits)
// ============================================================

// ============================================================
// ANTISCIA
// ============================================================
function calcAntiscia(deg) {
  // Réflexion par axe 0°Cancer/0°Capricorne (90°/270°)
  return (180 - deg + 360) % 360;
}


// ============================================================
// PART DE FORTUNE ET POINTS ARABES
// ============================================================
function prevHouseNumberFromCuspsV88(lon,cusps){
  const x=((lon%360)+360)%360;
  for(let h=1;h<=12;h++){
    const a=Number(cusps?.['H'+h]), b=Number(cusps?.['H'+(h===12?1:h+1)]);
    if(!Number.isFinite(a)||!Number.isFinite(b))continue;
    const span=((b-a)%360+360)%360,dist=((x-a)%360+360)%360;
    if(dist<span || Math.abs(dist-span)<1e-9)return h;
  }
  return null;
}
function prevChartIsNightV88(jd,lat,lon,soleil,AS,MC){
  try{
    const c=prevHouseCuspsV80(Number(AS),Number(MC),jd,Number(lat),Number(lon));
    const h=prevHouseNumberFromCuspsV88(soleil,c);
    if(h===null)return false;
    return h>=1&&h<=6;
  }catch(e){return false;}
}
function calcPartFortune(AS, soleil, lune, nocturne=false) {
  return nocturne ? ((AS + soleil - lune)%360+360)%360 : ((AS + lune - soleil)%360+360)%360;
}
function calcPartEsprit(AS, soleil, lune, nocturne=false) {
  return nocturne ? ((AS + lune - soleil)%360+360)%360 : ((AS + soleil - lune)%360+360)%360;
}


// ============================================================
// PLANÈTES HORS-LIMITES (déclinaison)
// ============================================================
function calcDeclinaison(jd, planete, nomPlanete) {
  const precise=nomPlanete?astroDeclinationV88(jd,nomPlanete):null;
  if(precise!==null)return precise;
  // Repli indicatif uniquement : longitude seule ne suffit pas à une vraie déclinaison.
  const eps=calcObliquite(jd)*Math.PI/180,lon=Number(planete)*Math.PI/180;
  return Math.asin(Math.sin(eps)*Math.sin(lon))*180/Math.PI;
}

// ============================================================
// RETOURS LUNAIRES
// ============================================================
function calcRetourLunaire(jdNatal, jdAnalyse) {
  const luneNatale = calcLune(jdNatal);
  // Chercher le retour lunaire le plus proche de jdAnalyse
  let jdRL = jdAnalyse - 29.53;
  for (let i = 0; i < 50; i++) {
    const luneT = calcLune(jdRL);
    let diff = luneT - luneNatale;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    jdRL -= diff / 360 * 29.53059;
    if (Math.abs(diff) < 0.01) break;
  }
  return jdRL;
}


// ============================================================
// ENRICHISSEMENT COMPLET
// ============================================================




function ecartAspectExact(a,b,aspects=[0,60,90,120,180]){
  let diff=Math.abs(a-b); if(diff>180)diff=360-diff;
  let best={aspect:null,ecart:999};
  for(const asp of aspects){const e=Math.abs(diff-asp);if(e<best.ecart)best={aspect:asp,ecart:e};}
  return best;
}

function impactConcretCible(cible, dom, dateRef){
  const ev=etapeVie(dateRef||new Date());
  if(ev.code==='bebe') return 'foyer, proches, personnes qui s’occupent de l’enfant, sécurité affective, routines ou changement d’organisation familiale';
  if(ev.code==='enfant') return 'famille, école/apprentissages, camarades, activités, rythme de vie ou changement d’organisation';
  if(ev.code==='ado'&&dom==='travail') return 'études, orientation, examens, stage ou projet d’avenir';
  if(ev.code==='senior'&&dom==='travail') return 'activité, responsabilités, engagement, projet, transmission ou changement de rythme';
  if(dom==='travail') return 'travail, responsabilités, statut ou orientation professionnelle';
  if(dom==='amour') return ev.code==='ado' ? 'relations affectives adaptées à l’âge, rapprochement, clarification ou prise de distance' : 'couple, relation, engagement, rapprochement ou prise de distance';
  if(dom==='finances'||dom==='argent') return 'revenus, dépenses importantes, contrat, achat ou sécurité matérielle';
  if(dom==='famille') return 'foyer, famille, logement ou organisation familiale';
  if(dom==='voyage') return 'déplacement, voyage, étranger, formation ou changement d’horizon';
  if(dom==='sante') return 'énergie, rythme, fatigue, récupération et hygiène de vie';
  if(dom==='spirituel') return 'priorités intérieures, sens, intuition et changement de regard';
  const map={MC:'carrière, statut et direction professionnelle',AS:'identité, mode de vie et direction personnelle',Soleil:'affirmation, décisions et cap personnel',Lune:'foyer, famille et sécurité émotionnelle',Venus:'relations, plaisir et finances',Mars:'action, conflit, effort et décisions',Jupiter:'expansion, opportunités et projets',Saturne:'responsabilités, limites et engagements'};
  return map[cible]||'un domaine important de la vie quotidienne';
}

function analyserSignaturesJour(jdJour, heure, posN, AS, MC, dom, jdNatal){
  // V88 : l'heure reçue est une heure LOCALE du profil ; conversion UTC avant calcul.
  const jd=apJDForLocalHourV86(jdJour,heure);
  const t=calcPos(jd);
  const natal={...posN,AS,MC};
  const age=calcAnneeVieExacte(jdNatal,jdJour);
  const signatures=[];
  const ajouter=(famille,poids,texte,cible)=>signatures.push({famille,poids,texte,cible,impact:impactConcretCible(cible,dom,jdVersDate(jdJour))});

  // 1) Transits lents : prioritaires lorsqu'ils touchent un point personnel/angle avec un orbe serré.
  for(const pl of ['Pluton','Uranus','Saturne','Neptune','Jupiter']){
    const orbe={Pluton:.95,Uranus:1.0,Saturne:1.05,Neptune:.85,Jupiter:1.15}[pl];
    for(const cible of ['Soleil','Lune','AS','MC','Venus']){
      if(t[pl]===undefined||natal[cible]===undefined)continue;
      const a=ecartAspectExact(t[pl],natal[cible],[0,60,90,120,180]);
      if(a.ecart<=orbe){
        const majeur=['Pluton','Uranus','Saturne','Neptune'].includes(pl)&&['Soleil','Lune','AS','MC'].includes(cible);
        ajouter('transit-lent',majeur?3.2:pl==='Jupiter'?1.8:2.2,`${pl} ${a.aspect}° ${cible} (écart ${a.ecart.toFixed(2)}°)`,cible);
      }
    }
  }

  // 2) Progressions secondaires : orbe très serré.
  if(age>=0){
    try{
      const prog=calcProgressions(jdNatal,age);
      for(const pp of ['Soleil','Lune','Venus','AS','MC']){
        for(const cible of ['Soleil','Lune','AS','MC','Venus']){
          if(prog[pp]===undefined||natal[cible]===undefined)continue;
          const a=ecartAspectExact(prog[pp],natal[cible],[0,60,90,120,180]);
          if(a.ecart<=(pp==='Lune'?.65:.50))ajouter('progression',2.2,`${pp} progressé ${a.aspect}° ${cible} (écart ${a.ecart.toFixed(2)}°)`,cible);
        }
      }
    }catch(e){}
  }

  // 3) Directions par arc solaire : on retient les contacts exacts aux angles/luminaires.
  if(age>=0){
    try{
      const arc=calcArcSoleil(jdNatal,age);
      for(const src of ['Soleil','Lune','AS','MC','Jupiter','Saturne','Uranus','Pluton']){
        if(natal[src]===undefined)continue;
        const dirige=(natal[src]+arc)%360;
        for(const cible of ['Soleil','Lune','AS','MC']){
          if(src===cible||natal[cible]===undefined)continue;
          const a=ecartAspectExact(dirige,natal[cible],[0,60,90,120,180]);
          if(a.ecart<=0.45)ajouter('arc-solaire',2.6,`${src} dirigé ${a.aspect}° ${cible} (écart ${a.ecart.toFixed(2)}°)`,cible);
        }
      }
    }catch(e){}
  }

  // 4) Éclipse officielle très proche d'un angle/luminaire.
  try{
    for(const ecl of calcEclipses(jdJour)){
      for(const cible of ['Soleil','Lune','AS','MC']){
        let d=Math.abs(ecl.lon-natal[cible]);if(d>180)d=360-d;
        if(d<=1.45)ajouter('eclipse',3.1,`Éclipse ${ecl.type} officielle sur ${cible} (écart ${d.toFixed(2)}°)`,cible);
      }
    }
  }catch(e){}

  // 5) Maître de l'année de profection : confirmation seulement, jamais preuve unique.
  try{
    const prof=calcProfection(jdNatal,jdJour); const mp=prof.maitreAnnee;
    if(mp&&t[mp]!==undefined){
      for(const cible of ['Soleil','Lune','AS','MC']){
        const a=ecartAspectExact(t[mp],natal[cible],[0,60,90,120,180]);
        if(a.ecart<=.80)ajouter('profection',1.25,`Maître annuel ${mp} active ${cible}`,cible);
      }
    }
  }catch(e){}

  // 6) Révolution solaire : contexte annuel GENERAL seulement.
  // Elle ne doit jamais être convertie en Travail/Famille/Amour selon le bouton choisi.
  if(dom==='general'||dom==='tous'){
    try{
      const rs=scoreRevolutionSolaire(jdNatal,jdJour,posN,AS,MC,'general');
      if(Math.abs(rs)>=1.15)ajouter('revolution-solaire',1.0,`Révolution solaire ${rs>0?'porteuse':'exigeante'} (${rs.toFixed(1)})`,'Soleil');
    }catch(e){}
  }

  // 7) Nœuds : confirmation de timing si contact serré à un angle/luminaire.
  if(t.Noeud!==undefined){
    for(const cible of ['Soleil','Lune','AS','MC']){
      let d=Math.abs(t.Noeud-natal[cible]);if(d>180)d=360-d;
      let ds=Math.abs(((t.Noeud+180)%360)-natal[cible]);if(ds>180)ds=360-ds;
      if(Math.min(d,ds)<=.80)ajouter('noeuds',1.35,`Axe nodal active ${cible}`,cible);
    }
  }

  // Déduplication au sein d'une même famille/cible : on garde le signal le plus fort.
  const uniq=[]; const vus=new Map();
  for(const sig of signatures.sort((a,b)=>b.poids-a.poids)){
    const k=sig.famille+'|'+sig.cible;
    if(!vus.has(k)){vus.set(k,true);uniq.push(sig);}
  }
  const familles=[...new Set(uniq.map(x=>x.famille))];
  const poids=uniq.reduce((a,b)=>a+b.poids,0);
  const niveau=familles.length>=3||poids>=7?'forte':familles.length>=2||poids>=4?'confirmee':uniq.some(x=>x.poids>=3)?'majeure-seule':'faible';
  return {niveau,familles,poids,signatures:uniq.slice(0,8),impact:uniq[0]?uniq[0].impact:impactConcretCible(null,dom,jdVersDate(jdJour))};
}

function analyserCriseFamiliale(jdJour,posN,AS,MC,jdNatal){
  const jd=jdJour+0.5, t=calcPos(jd), age=calcAnneeVieExacte(jdNatal,jdJour);
  const IC=(MC+180)%360;
  const natal={...posN,AS,MC,IC};
  const sig=[];
  const add=(famille,poids,texte,cible,core=false)=>sig.push({famille,poids,texte,cible,core});
  const hard=(a,b,orbe,aspects=[0,90,180])=>{const x=ecartAspectExact(a,b,aspects);return x.ecart<=orbe?x:null;};

  // Une alerte familiale lourde doit toucher réellement le foyer/la Lune.
  // Soleil/AS seuls ne suffisent plus à transformer un tournant personnel en "problème familial".
  for(const pl of ['Saturne','Pluton','Uranus','Neptune']){
    for(const cible of ['Lune','IC']){
      if(t[pl]===undefined||natal[cible]===undefined)continue;
      const a=hard(t[pl],natal[cible],pl==='Neptune'?0.85:1.0);
      if(a){
        const w=(pl==='Saturne'||pl==='Pluton')?3.35:2.85;
        add('transit-lent',w,`${pl} aspect dur ${cible} (${a.ecart.toFixed(2)}°)`,cible,true);
      }
    }
    // Soleil/AS = confirmation secondaire seulement.
    for(const cible of ['Soleil','AS']){
      if(t[pl]===undefined||natal[cible]===undefined)continue;
      const a=hard(t[pl],natal[cible],0.75);
      if(a)add('transit-lent',1.25,`${pl} confirme sur ${cible} (${a.ecart.toFixed(2)}°)`,cible,false);
    }
  }

  if(age>=0){
    try{
      const p=calcProgressions(jdNatal,age);
      if(p.Lune!==undefined){
        for(const cible of ['Saturne','Pluton','IC']){
          if(natal[cible]===undefined)continue;
          const a=hard(p.Lune,natal[cible],0.55);
          if(a)add('progression',2.55,`Lune progressée active ${cible} (${a.ecart.toFixed(2)}°)`,cible,true);
        }
      }
      for(const src of ['Soleil','AS','MC']){
        if(p[src]===undefined)continue;
        for(const cible of ['Lune','IC']){
          const a=hard(p[src],natal[cible],0.5);
          if(a)add('progression',2.1,`${src} progressé active ${cible} (${a.ecart.toFixed(2)}°)`,cible,true);
        }
      }
    }catch(e){}

    try{
      const arc=calcArcSoleil(jdNatal,age);
      for(const src of ['Saturne','Pluton','Uranus','Lune','Soleil','AS','MC']){
        if(natal[src]===undefined)continue;
        const dirige=(natal[src]+arc)%360;
        for(const cible of ['Lune','IC']){
          if(src===cible||natal[cible]===undefined)continue;
          const a=hard(dirige,natal[cible],0.5);
          if(a)add('arc-solaire',3.0,`${src} dirigé active ${cible} (${a.ecart.toFixed(2)}°)`,cible,true);
        }
      }
    }catch(e){}
  }

  try{
    for(const ecl of calcEclipses(jdJour)){
      for(const cible of ['Lune','IC']){
        let d=Math.abs(ecl.lon-natal[cible]);if(d>180)d=360-d;
        if(d<=1.35)add('eclipse',3.25,`Éclipse sur ${cible} (${d.toFixed(2)}°)`,cible,true);
      }
    }
  }catch(e){}

  if(t.Noeud!==undefined){
    for(const cible of ['Lune','IC']){
      let d=Math.abs(t.Noeud-natal[cible]);if(d>180)d=360-d;
      let ds=Math.abs(((t.Noeud+180)%360)-natal[cible]);if(ds>180)ds=360-ds;
      if(Math.min(d,ds)<=0.75)add('noeuds',1.45,`Axe nodal sur ${cible}`,cible,true);
    }
  }

  // Une famille technique compte une seule fois.
  const parFam=new Map();
  for(const x of sig.sort((a,b)=>b.poids-a.poids))if(!parFam.has(x.famille))parFam.set(x.famille,x);
  const uniques=[...parFam.values()];
  const familles=uniques.map(x=>x.famille);
  const poids=uniques.reduce((a,b)=>a+b.poids,0);
  const hasCore=uniques.some(x=>x.core);
  const niveau=(hasCore&&familles.length>=3&&poids>=7.8)?'critique':
               (hasCore&&familles.length>=2&&poids>=5.8)?'forte':
               (hasCore&&uniques.some(x=>x.poids>=3.4))?'marquee':'faible';
  const texte=niveau==='critique'?'Crise familiale ou bouleversement du foyer très fortement signalé':
              niveau==='forte'?'Période familiale lourde : perte, séparation, deuil ou bouleversement du foyer fait partie des scénarios possibles':
              niveau==='marquee'?'Un signal familial marqué existe, mais il n’est pas assez confirmé pour être présenté comme un événement familial majeur':
              'Aucune alerte familiale lourde spécifique';
  return {niveau,poids,familles,signatures:uniques,texte};
}

function analyserExceptionnelPositif(jdJour,posN,AS,MC,jdNatal,dom){
  const jd=jdJour+0.5, t=calcPos(jd), age=calcAnneeVieExacte(jdNatal,jdJour);
  const natal={...posN,AS,MC};
  const sig=[];
  const add=(famille,poids,texte,cible)=>sig.push({famille,poids,texte,cible,impact:impactConcretCible(cible,dom,jdVersDate(jdJour))});
  const doux=(a,b,orbe,aspects=[0,60,120])=>{const x=ecartAspectExact(a,b,aspects);return x.ecart<=orbe?x:null;};

  // Jupiter sur les angles/luminaires : moteur positif principal, mais jamais suffisant à lui seul.
  if(t.Jupiter!==undefined){
    for(const cible of ['Soleil','Lune','AS','MC','Venus']){
      const a=doux(t.Jupiter,natal[cible],1.0);
      if(a){
        let w=['AS','MC','Soleil','Lune'].includes(cible)?2.65:2.2;
        if(a.aspect===0)w+=0.25;
        add('transit-jupiter',w,`Jupiter favorable ${cible} (${a.aspect}°, écart ${a.ecart.toFixed(2)}°)`,cible);
      }
    }
  }

  // Saturne harmonique peut confirmer une réussite durable mais ne crée pas l'exceptionnel seul.
  if(t.Saturne!==undefined){
    for(const cible of ['Soleil','AS','MC']){
      const a=doux(t.Saturne,natal[cible],0.75,[60,120]);
      if(a)add('transit-structure',1.25,`Saturne stabilise ${cible} (${a.aspect}°, écart ${a.ecart.toFixed(2)}°)`,cible);
    }
  }

  if(age>=0){
    try{
      const p=calcProgressions(jdNatal,age);
      for(const src of ['Soleil','Lune','Venus','AS','MC']){
        if(p[src]===undefined)continue;
        for(const cible of ['Jupiter','Venus','Soleil','AS','MC']){
          if(natal[cible]===undefined)continue;
          const a=doux(p[src],natal[cible],0.55);
          if(a)add('progression',2.15,`${src} progressé favorable ${cible} (${a.aspect}°, écart ${a.ecart.toFixed(2)}°)`,cible);
        }
      }
    }catch(e){}

    try{
      const arc=calcArcSoleil(jdNatal,age);
      for(const src of ['Jupiter','Venus','Soleil']){
        if(natal[src]===undefined)continue;
        const dirige=(natal[src]+arc)%360;
        for(const cible of ['AS','MC','Soleil','Lune','Venus']){
          if(natal[cible]===undefined||src===cible)continue;
          const a=doux(dirige,natal[cible],0.45);
          if(a)add('arc-solaire',3.0,`${src} dirigé favorable ${cible} (${a.aspect}°, écart ${a.ecart.toFixed(2)}°)`,cible);
        }
      }
    }catch(e){}
  }

  // Révolution solaire = contexte annuel général seulement.
  // Elle ne crée aucun domaine spécialisé.
  if(dom==='general'||dom==='tous'){
    try{
      const rs=scoreRevolutionSolaire(jdNatal,jdJour,posN,AS,MC,'general');
      if(rs>=1.5)add('revolution-solaire',1.0,`Révolution solaire très porteuse (${rs.toFixed(1)})`,'Soleil');
    }catch(e){}
  }

  // Maître de l'année bénéfique = confirmation seulement.
  try{
    const prof=calcProfection(jdNatal,jdJour);
    const mp=prof&&prof.maitreAnnee;
    if((mp==='Jupiter'||mp==='Venus')&&t[mp]!==undefined){
      for(const cible of ['Soleil','Lune','AS','MC']){
        const a=doux(t[mp],natal[cible],0.9);
        if(a)add('profection',1.25,`Maître annuel ${mp} favorable ${cible}`,cible);
      }
    }
  }catch(e){}

  // Vénus rapide ne fait que confirmer une fenêtre déjà soutenue.
  if(t.Venus!==undefined){
    for(const cible of ['AS','MC','Soleil','Lune','Venus']){
      const a=doux(t.Venus,natal[cible],0.65);
      if(a)add('transit-venus',0.7,`Vénus soutient ${cible}`,cible);
    }
  }

  const parFam=new Map();
  for(const x of sig.sort((a,b)=>b.poids-a.poids))if(!parFam.has(x.famille))parFam.set(x.famille,x);
  const uniques=[...parFam.values()];
  const familles=uniques.map(x=>x.famille);
  const poids=uniques.reduce((a,b)=>a+b.poids,0);

  // "Exceptionnel" exige une vraie convergence indépendante.
  const niveau=(familles.length>=3&&poids>=7.0)?'exceptionnelle':
               (familles.length>=2&&poids>=5.0)?'forte':
               (uniques.some(x=>x.poids>=3.0))?'marquee':'faible';
  const dominant=uniques[0];
  const impact=dominant?dominant.impact:impactConcretCible(null,dom,jdVersDate(jdJour));
  const texte=niveau==='exceptionnelle'?`Ouverture exceptionnellement favorable confirmée dans ${impact}`:
              niveau==='forte'?`Très forte période d’ouverture ou d’aboutissement dans ${impact}`:
              niveau==='marquee'?`Signal positif marqué dans ${impact}, mais pas assez confirmé pour parler d’événement exceptionnel`:
              'Aucune ouverture positive exceptionnelle spécifique';
  return {niveau,poids,familles,signatures:uniques,impact,texte};
}



// ============================================================
// V51 — ÉVÉNEMENTS EXCEPTIONNELS : TOUS LES DOMAINES DE VIE
// Le moteur ne privilégie plus la famille. Il classe les convergences
// par domaine concret puis laisse le prompt hiérarchiser ce qui ressort.
// ============================================================
const PREV_DOMAIN_LABELS_V51 = {
  identity:'Direction de vie / identité',
  work:'Travail / activité / statut',
  couple:'Couple / relations / associations',
  family:'Famille / proches',
  home:'Foyer / logement / patrimoine',
  money:'Finances / revenus / patrimoine',
  children:'Enfants / projets personnels / créativité',
  studies:'Études / orientation / apprentissages',
  travel:'Voyages / mobilité / étranger / démarches',
  daily:'Rythme de vie / responsabilités / énergie',
  projects:'Projets / réseau / vie sociale',
  spiritual:'Sens / intériorité / recul'
};

function prevEtapeAutoriseDomaineV51(domain,dateRef){
  const ev=etapeVie(dateRef||new Date());
  if(ev.code==='bebe') return ['identity','family','home','daily','travel'].includes(domain);
  if(ev.code==='enfant') return ['identity','family','home','daily','studies','travel','projects'].includes(domain);
  return true;
}

function prevLabelDomaineAgeV51(domain,dateRef){
  const ev=etapeVie(dateRef||new Date());
  if(ev.code==='bebe'){
    return ({identity:'Développement / adaptation',family:'Famille / personnes qui s’occupent de l’enfant',home:'Foyer / cadre de vie',daily:'Rythme / routines / énergie',travel:'Déplacements / changements de cadre'})[domain]||PREV_DOMAIN_LABELS_V51[domain]||domain;
  }
  if(ev.code==='enfant'){
    return ({identity:'Développement / confiance / autonomie',studies:'École / apprentissages',projects:'Activités / camarades / projets',daily:'Rythme / organisation / énergie'})[domain]||PREV_DOMAIN_LABELS_V51[domain]||domain;
  }
  if(ev.code==='ado'){
    return ({work:'Études / orientation / premier projet professionnel',couple:'Vie relationnelle / sentiments',studies:'Études / orientation / examens'})[domain]||PREV_DOMAIN_LABELS_V51[domain]||domain;
  }
  if(ev.code==='senior'){
    return ({work:'Activité / responsabilités / engagement / transmission',daily:'Rythme de vie / responsabilités / énergie'})[domain]||PREV_DOMAIN_LABELS_V51[domain]||domain;
  }
  return PREV_DOMAIN_LABELS_V51[domain]||domain;
}

function prevNormDegV80(x){ return ((Number(x)||0)%360+360)%360; }

function prevTraditionalRulerV80(lon){
  const rulers=['Mars','Venus','Mercure','Lune','Soleil','Mercure','Venus','Mars','Jupiter','Saturne','Saturne','Jupiter'];
  return rulers[Math.floor(prevNormDegV80(lon)/30)] || null;
}

// V87 — Domification Placidus réelle.
// Jusqu'à V86, les maisons intermédiaires étaient espacées artificiellement de 30°
// depuis l'Ascendant. Cela pouvait déplacer H2/H3/H5/H6/H8/H9/H11/H12 de plusieurs
// dizaines de degrés et donc fausser le domaine attribué à un événement.
//
// Ici on calcule les cuspides Placidus à partir de l'ARMC (dérivée du MC), de
// l'obliquité à la date natale et de la latitude. Les formules suivent la division
// temporelle des semi-arcs diurnes/nocturnes. Aux latitudes où Placidus devient
// mathématiquement indéterminé, on utilise Porphyre comme repli stable au lieu de
// revenir aux maisons égales.
function prevObliquityV87(jd){
  const J=Number(jd);
  const T=Number.isFinite(J)?(J-2451545)/36525:0;
  return 23.439291111-0.013004167*T;
}
function prevRaDecEclV87(lon,epsDeg){
  const l=prevNormDegV80(lon)*Math.PI/180, e=Number(epsDeg)*Math.PI/180;
  const ra=prevNormDegV80(Math.atan2(Math.sin(l)*Math.cos(e),Math.cos(l))*180/Math.PI);
  const dec=Math.asin(Math.sin(e)*Math.sin(l))*180/Math.PI;
  return {ra,dec};
}
function prevEclLonFromRaV87(ra,epsDeg){
  const a=prevNormDegV80(ra)*Math.PI/180, e=Number(epsDeg)*Math.PI/180;
  return prevNormDegV80(Math.atan2(Math.sin(a)/Math.cos(e),Math.cos(a))*180/Math.PI);
}
function prevSignedDegV87(x){ return ((Number(x)||0)+540)%360-180; }
function prevSolvePlacidusCuspV87(kind,armc,lat,eps,guess){
  const phi=Number(lat)*Math.PI/180;
  if(!Number.isFinite(phi) || Math.abs(Number(lat))>=89.5) return null;
  let lon=prevNormDegV80(guess);
  for(let i=0;i<60;i++){
    const rd=prevRaDecEclV87(lon,eps);
    const x=-Math.tan(phi)*Math.tan(rd.dec*Math.PI/180);
    // Un degré circumpolaire n'a pas de lever/coucher : Placidus n'est alors
    // pas défini pour cette cuspide à cette latitude.
    if(!Number.isFinite(x) || x<=-1 || x>=1) return null;
    const H0=Math.acos(Math.max(-1,Math.min(1,x)))*180/Math.PI;
    let targetRA;
    if(kind===11) targetRA=armc+H0/3;
    else if(kind===12) targetRA=armc+2*H0/3;
    else if(kind===2) targetRA=armc+60+2*H0/3;
    else if(kind===3) targetRA=armc+120+H0/3;
    else return null;
    const next=prevEclLonFromRaV87(targetRA,eps);
    const delta=prevSignedDegV87(next-lon);
    lon=prevNormDegV80(lon+delta);
    if(Math.abs(delta)<1e-8) return lon;
  }
  return lon;
}
function prevPorphyryCuspsV87(AS,MC){
  const as=prevNormDegV80(AS), mc=prevNormDegV80(MC), ic=prevNormDegV80(mc+180);
  const q10to1=prevNormDegV80(as-mc), q1to4=prevNormDegV80(ic-as);
  const h11=prevNormDegV80(mc+q10to1/3), h12=prevNormDegV80(mc+2*q10to1/3);
  const h2=prevNormDegV80(as+q1to4/3), h3=prevNormDegV80(as+2*q1to4/3);
  return {
    H1:as,H2:h2,H3:h3,H4:ic,H5:prevNormDegV80(h11+180),H6:prevNormDegV80(h12+180),
    H7:prevNormDegV80(as+180),H8:prevNormDegV80(h2+180),H9:prevNormDegV80(h3+180),
    H10:mc,H11:h11,H12:h12,_system:'Porphyry'
  };
}
function prevHouseCuspsV80(AS,MC,jdNatal,lat,lon){
  const as=prevNormDegV80(AS), mc=prevNormDegV80(MC);
  const J=Number(jdNatal!==undefined&&jdNatal!==null?jdNatal:(typeof USER!=='undefined'&&USER?USER.jd:NaN));
  const la=Number(lat!==undefined&&lat!==null?lat:(typeof USER!=='undefined'&&USER?USER.lat:NaN));
  // La longitude n'est pas nécessaire ici : l'ARMC est déduite du MC réel.
  // On garde le paramètre pour que tous les appels transportent explicitement les
  // coordonnées du profil et éviter tout mélange entre deux personnes en Relations.
  void lon;
  if(!Number.isFinite(J) || !Number.isFinite(la)) return prevPorphyryCuspsV87(as,mc);
  const eps=prevObliquityV87(J);
  const armc=prevRaDecEclV87(mc,eps).ra;
  const h11=prevSolvePlacidusCuspV87(11,armc,la,eps,prevNormDegV80(mc+30));
  const h12=prevSolvePlacidusCuspV87(12,armc,la,eps,prevNormDegV80(mc+60));
  const h2=prevSolvePlacidusCuspV87(2,armc,la,eps,prevNormDegV80(as+30));
  const h3=prevSolvePlacidusCuspV87(3,armc,la,eps,prevNormDegV80(as+60));
  if(![h11,h12,h2,h3].every(v=>Number.isFinite(Number(v)))) return prevPorphyryCuspsV87(as,mc);
  return {
    H1:as,H2:h2,H3:h3,H4:prevNormDegV80(mc+180),H5:prevNormDegV80(h11+180),H6:prevNormDegV80(h12+180),
    H7:prevNormDegV80(as+180),H8:prevNormDegV80(h2+180),H9:prevNormDegV80(h3+180),
    H10:mc,H11:h11,H12:h12,_system:'Placidus'
  };
}

function prevHouseRulerTargetsV80(posN,AS,MC,jdNatal,lat,lon){
  const cusps=prevHouseCuspsV80(AS,MC,jdNatal,lat,lon), out={};
  for(let h=1;h<=12;h++){
    const ruler=prevTraditionalRulerV80(cusps['H'+h]);
    if(ruler && posN && Number.isFinite(Number(posN[ruler]))) out['R'+h]=Number(posN[ruler]);
  }
  return out;
}

function prevDomainsForTargetV51(target){
  // V80 — une cible n'est reliée qu'aux domaines qu'elle signifie réellement.
  // Les planètes génériques restent du contexte ; les cuspides et leurs maîtres sont
  // les preuves sectorielles. Un même événement peut concerner plusieurs domaines
  // seulement si la cible astrologique est réellement partagée entre ces domaines.
  const map={
    MC:[['work',1]], IC:[['home',1],['family',.95]], DS:[['couple',1]], AS:[['identity',1]],
    Soleil:[['identity',.75]],
    Lune:[['family',.35],['home',.25],['daily',.15],['children',.18]],
    Venus:[['couple',.35],['money',.30],['children',.15]],
    Mercure:[['studies',.35],['projects',.25],['travel',.15],['work',.15]],
    Mars:[['daily',.30],['projects',.25],['work',.25]],
    Jupiter:[['travel',.30],['studies',.25],['projects',.25],['money',.25],['children',.18]],
    Neptune:[['spiritual',.35],['daily',.15]],
    Saturne:[['work',.25],['daily',.25],['identity',.20],['money',.15],['family',.15]],
    H2:[['money',1]],
    H3:[['studies',1],['travel',.55]],
    H5:[['children',1],['projects',.65],['couple',.55]],
    H6:[['daily',1],['work',.70]],
    H8:[['money',1],['couple',.45]],
    H9:[['travel',1],['studies',.85]],
    H11:[['projects',1]],
    H12:[['spiritual',1],['daily',.45]],
    // Maîtres des maisons : preuves sectorielles supplémentaires, jamais reconstruction
    // à partir d'un autre domaine (ex. évolution pro => finance).
    R1:[['identity',1]],
    R2:[['money',1]],
    R3:[['studies',.95],['travel',.60]],
    R4:[['family',1],['home',1]],
    R5:[['children',1],['projects',.70],['couple',.60]],
    R6:[['daily',1],['work',.75]],
    R7:[['couple',1]],
    R8:[['money',1],['couple',.50]],
    R9:[['travel',1],['studies',.90]],
    R10:[['work',1]],
    R11:[['projects',1]],
    R12:[['spiritual',1],['daily',.50]]
  };
  const arr=map[target]||[];
  return arr.map(x=>Array.isArray(x)?x:[String(x),1]);
}

function prevTechniqueRootV80(famille){
  const f=String(famille||'');
  if(/^retour-(jupiter|saturne|uranus|neptune|pluton)$/i.test(f)) return 'retour-planetaire';
  if(/^declencheur-rapide/i.test(f)) return 'declencheur-rapide';
  if(/^progression-mineure/i.test(f)) return 'progression';
  if(/^arc-solaire-mineur/i.test(f)) return 'arc-solaire';
  if(/^progression-converse(?:-|$)/i.test(f)) return 'progression-converse';
  if(/^arc-solaire-converse(?:-|$)/i.test(f)) return 'arc-solaire-converse';
  if(/^transit-vers-progresse/i.test(f)) return 'transit-progresse';
  if(/^station-/i.test(f)) return 'station-planetaire';
  if(/^franchissement-cuspide-/i.test(f)) return 'franchissement-cuspide';
  if(/^(antiscia|contra-antiscia)-/i.test(f)) return f.split('-')[0]==='contra'?'contra-antiscia':'antiscia';
  if(/^revolution-solaire-/i.test(f)) return 'revolution-solaire';
  return f.replace(/-(secondaire|secteur|ruler)$/,'');
}

function prevDomainAnchorKindV80(target,domain){
  const t=String(target||'');
  if(/^R(?:[1-9]|1[0-2])$/.test(t)) return 'ruler';
  const unique={identity:['AS','Soleil'],work:['MC'],couple:['DS'],money:['H2'],projects:['H11']};
  if((unique[domain]||[]).includes(t)) return 'direct-unique';
  const shared={
    family:['IC'],home:['IC'],children:['H5'],studies:['H3','H9'],travel:['H3','H9'],
    daily:['H6','H12'],work:['H6'],couple:['H5','H8'],money:['H8'],projects:['H5'],spiritual:['H12']
  };
  if((shared[domain]||[]).includes(t)) return 'direct-shared';
  return 'none';
}

function prevDomainAnchorV76(target,domain){
  return prevDomainAnchorKindV80(target,domain)!=='none';
}

function prevDomainProofV77(domain,signals){
  // V80 — preuve de domaine stricte mais complète : angle/cuspide exclusive, maître
  // de maison, ou secteur partagé confirmé indépendamment. Les planètes génériques
  // ne peuvent jamais créer seules un domaine.
  const u=signals||[];
  const anchors=u.filter(x=>x.anchor);
  if(!anchors.length)return {confirmed:false,type:'none',anchors:[],supports:[]};

  const directUnique=anchors.filter(x=>x.anchorKind==='direct-unique');
  if(directUnique.length)return {confirmed:true,type:'direct-unique',anchors:directUnique,supports:[]};

  // Un maître de maison réellement touché est une preuve sectorielle autonome.
  // Il peut légitimement activer plusieurs maisons s'il les gouverne réellement ;
  // ce n'est pas une adaptation d'un domaine vers un autre.
  const rulers=anchors.filter(x=>x.anchorKind==='ruler');
  if(rulers.length)return {confirmed:true,type:'house-ruler',anchors:rulers,supports:[]};

  const shared=anchors.filter(x=>x.anchorKind==='direct-shared');
  const sharedRoots=new Set(shared.map(x=>prevTechniqueRootV80(x.famille)));
  if(sharedRoots.size>=2)return {confirmed:true,type:'shared-sector-convergence',anchors:shared,supports:[]};

  // Une cuspide partagée (H5/H6/H8/H9/H12, IC) exige un soutien indépendant
  // du même domaine : une autre technique ou un significateur contextuel assez fort.
  const anchorRoots=new Set(anchors.map(x=>prevTechniqueRootV80(x.famille)));
  const sharedTargets=new Set(shared.map(x=>String(x.target||'')));
  const supports=u.filter(x=>!x.anchor && Number(x.poids||0)>=.60 && !anchorRoots.has(prevTechniqueRootV80(x.famille)) && !sharedTargets.has(String(x.target||'')));
  if(shared.length && supports.length)return {confirmed:true,type:'shared-sector+independent-support',anchors:shared,supports};
  return {confirmed:false,type:'ambiguous-only',anchors,supports:[]};
}

function apDomainKeysForSelectionV76(dom){
  const d=String(dom||'general').toLowerCase();
  const map={
    amour:['couple'],
    travail:['work'],
    finances:['money'], argent:['money'],
    famille:['family','home','children'],
    voyage:['travel'],
    sante:['daily'],
    spirituel:['spiritual'],
    chance:['projects','travel','money']
  };
  return map[d]||[];
}

function apBestDomainRowV76(rows,dom){
  const keys=apDomainKeysForSelectionV76(dom);
  if(!keys.length)return null;
  return (rows||[])
    .filter(r=>keys.includes(r.domain) && Number(r.anchorCount||0)>0)
    .sort((a,b)=>(Number(b.force)||0)-(Number(a.force)||0))[0]||null;
}

function apSignedDomainScoreV76(row){
  if(!row)return 0;
  let s=(Number(row.poidsPos)||0)-(Number(row.poidsNeg)||0);
  if(Math.abs(s)<0.25){
    if(row.polarite==='positive')s=Math.max(.25,Number(row.force)||0);
    else if(row.polarite==='difficile')s=-Math.max(.25,Number(row.force)||0);
    else s=0;
  }
  return Math.max(-12,Math.min(12,s));
}

function apConvergenceFromRowV76(row,dom,date){
  if(!row)return {niveau:'faible',familles:[],poids:0,signatures:[],impact:impactConcretCible(null,dom,date)};
  const fam=(row.anchorFamilies&&row.anchorFamilies.length?row.anchorFamilies:(row.coreFamilies||row.familles||[]));
  const niveau=row.niveau==='exceptionnel'||row.niveau==='fort'?'forte':row.niveau==='marque'?'confirmee':'faible';
  return {niveau,familles:fam,poids:Number(row.force)||0,signatures:(row.signatures||[]).filter(x=>x.anchor).slice(0,6),impact:row.label||impactConcretCible(null,dom,date)};
}

function prevPolariteV51(source,aspect){
  const harm=aspect===60||aspect===120;
  const dur=aspect===90||aspect===180;
  // V90 — calibration de polarité : une conjonction n'est pas automatiquement
  // « bonne » ou « mauvaise ». Mars/Pluton en conjonction sont donc classés MIXTES
  // (activation/intensification) ; Saturne reste exigeant en conjonction, tandis que
  // Jupiter/Vénus/Mercure gardent leur potentiel constructif. Les carrés/oppositions
  // et sextiles/trigones restent strictement symétriques dans les seuils.
  if(source==='Jupiter'||source==='Venus') return (aspect===0||harm)?'positive':(dur?'difficile':'mixte');
  if(source==='Saturne') return harm?'positive':((aspect===0||dur)?'difficile':'mixte');
  if(source==='Pluton') return harm?'positive':(dur?'difficile':'mixte');
  if(source==='Uranus') return harm?'positive':(dur?'difficile':'mixte');
  if(source==='Neptune') return harm?'positive':(dur?'difficile':'mixte');
  if(source==='Mars') return harm?'positive':(dur?'difficile':'mixte');
  if(source==='Mercure') return (aspect===0||harm)?'positive':(dur?'difficile':'mixte');
  return 'mixte';
}

function prevScenarioV51(domain,pol,dateRef){
  const ev=etapeVie(dateRef||new Date());
  const pos={
    identity:['prise de décision qui ouvre une nouvelle étape','changement de statut ou de priorité vécu comme une avancée','gain d’autonomie ou nouveau cap personnel'],
    work:['reconnaissance, nouvelle responsabilité ou projet qui avance','contrat, mission ou changement d’activité favorable','aboutissement professionnel ou nouvelle place plus satisfaisante'],
    couple:['rapprochement, clarification ou engagement important','rencontre ou partenariat significatif si la situation s’y prête','relation qui franchit une étape constructive'],
    family:['heureuse nouvelle, rapprochement ou soutien familial important','réconciliation ou nouvelle organisation qui améliore le climat','événement marquant concernant un proche ou la famille'],
    home:['déménagement choisi, achat/vente ou projet de logement favorable','travaux ou changement du cadre de vie qui améliore le quotidien','décision patrimoniale liée au foyer qui avance'],
    money:['amélioration de revenus ou accord financier favorable','vente, achat, financement ou négociation qui aboutit','réorganisation matérielle qui sécurise davantage la situation'],
    children:['heureux événement ou étape importante concernant un enfant','projet personnel ou créatif qui prend de l’ampleur','activité ou projet affectif qui apporte beaucoup de satisfaction'],
    studies:['réussite, admission, examen ou orientation favorable','formation ou apprentissage qui ouvre une porte','décision d’études qui clarifie la suite'],
    travel:['voyage, mobilité ou projet à l’étranger qui se concrétise','démarche administrative ou internationale qui avance','changement d’horizon ou déplacement important vécu positivement'],
    daily:['nouvelle organisation qui allège ou stabilise le quotidien','rythme plus adapté et responsabilités mieux réparties','période de récupération ou de reprise d’élan sans implication médicale'],
    projects:['projet qui obtient du soutien ou franchit une étape','rencontre utile ou réseau qui ouvre une possibilité','objectif à long terme qui commence réellement à se concrétiser'],
    spiritual:['prise de recul qui clarifie profondément les priorités','période d’intériorité, d’intuition ou de recherche de sens réellement marquée','changement de regard qui aide à réorienter une décision concrète']
  };
  const neg={
    identity:['remise en question forte du cap personnel','changement subi qui oblige à redéfinir les priorités','fin d’une ancienne manière de vivre ou de se positionner'],
    work:['réorganisation, conflit de responsabilités ou changement de poste difficile','ralentissement, refus ou contrainte professionnelle importante','départ, rupture de contrat ou reconversion possible si d’autres indices vont dans ce sens'],
    couple:['tension, prise de distance ou mise au point décisive','relation qui doit changer de fonctionnement','séparation possible seulement si plusieurs indices convergent et si le contexte le permet'],
    family:['responsabilité lourde envers un proche ou crise familiale','éloignement, conflit ou changement difficile dans l’organisation familiale','perte, séparation ou deuil possible uniquement si la convergence familiale est exceptionnellement forte'],
    home:['déménagement contraint, travaux lourds ou changement de logement difficile','pression patrimoniale ou familiale liée au lieu de vie','réorganisation du foyer imposée par les circonstances'],
    money:['dépense importante, retard ou pression budgétaire','crédit, dette, contrat ou patrimoine à réorganiser','baisse ou instabilité financière demandant des arbitrages'],
    children:['responsabilité ou préoccupation importante concernant un enfant','projet personnel retardé ou remis en cause','changement affectif ou familial qui modifie les projets'],
    studies:['examen, orientation ou admission qui demande une révision du plan','retard, changement d’établissement ou difficulté d’organisation','formation ou projet d’études à réajuster'],
    travel:['retard, annulation ou obstacle administratif dans une mobilité','déplacement ou projet étranger à réorganiser','changement d’horizon imposé ou plus compliqué que prévu'],
    daily:['surcharge, fatigue ou contraintes de rythme à réorganiser','responsabilités quotidiennes plus lourdes','besoin de ralentir ou de changer l’organisation sans poser de diagnostic médical'],
    projects:['projet retardé, refus ou changement de stratégie','rupture avec un groupe, un réseau ou un objectif devenu inadapté','priorité à revoir avant de pouvoir avancer'],
    spiritual:['période de doute ou de retrait qui demande de revoir les priorités','confusion intérieure ou perte de repères à clarifier avant une décision','besoin de recul plus fort avant de retrouver une direction cohérente']
  };
  const mix={
    identity:['changement de cap avec une ouverture réelle mais aussi des choix à assumer','phase de transition personnelle : certaines portes s’ouvrent tandis qu’un ancien fonctionnement doit être ajusté','période importante pour redéfinir les priorités sans conclusion entièrement positive ou négative'],
    work:['évolution professionnelle avec opportunité possible mais responsabilités ou conditions à négocier','changement de rôle, d’organisation ou de mission qui comporte à la fois potentiel et contraintes','période de transition professionnelle : avancée possible si le cadre est clarifié'],
    couple:['relation en évolution avec rapprochement possible mais mise au point nécessaire','période importante pour le lien : ouverture et ajustements coexistent','changement de dynamique relationnelle sans indication univoque de rapprochement ou d’éloignement'],
    family:['réorganisation familiale pouvant apporter une amélioration tout en demandant des ajustements','événement ou changement concernant un proche avec effets à la fois soutenants et exigeants','période familiale importante où soutien et responsabilités se superposent'],
    home:['changement de foyer ou de logement offrant des possibilités mais demandant arbitrages ou organisation','projet de logement/patrimoine qui avance avec des contraintes pratiques à résoudre','réorganisation du cadre de vie ni entièrement favorable ni entièrement difficile'],
    money:['mouvement financier avec possibilité d’amélioration mais arbitrages, dépenses ou conditions à gérer','réorganisation d’argent, contrat ou patrimoine comportant à la fois opportunités et contraintes','période financière active sans direction univoque : gains possibles et charges/ajustements à surveiller'],
    children:['étape importante concernant un enfant ou un projet personnel avec satisfaction et responsabilités mêlées','projet créatif/personnel qui évolue mais demande encore des ajustements','période active autour d’un enfant ou projet sans tonalité uniquement favorable ou difficile'],
    studies:['évolution d’études ou d’orientation avec ouverture possible mais effort ou réajustement nécessaire','période d’apprentissage active : progrès et contraintes se combinent','décision ou étape d’étude à préciser avant d’en connaître pleinement l’issue'],
    travel:['mobilité ou voyage possible mais avec contraintes logistiques ou administratives à gérer','changement d’horizon qui ouvre une possibilité tout en demandant adaptation','période de déplacement active sans indication totalement favorable ou défavorable'],
    daily:['réorganisation du quotidien pouvant améliorer certaines choses tout en demandant plus de discipline','changement de rythme avec bénéfices possibles et contraintes d’adaptation','période active pour le quotidien : allègement et responsabilités peuvent coexister'],
    projects:['projet ou réseau en évolution avec soutien possible mais stratégie encore à ajuster','objectif qui avance tout en demandant sélection, patience ou changement de méthode','période de transition dans les projets sans issue entièrement positive ou négative'],
    spiritual:['phase d’intériorité qui peut clarifier certaines priorités tout en faisant émerger des doutes','changement de regard mêlant intuition, questionnement et besoin de vérification','période de recul importante sans conclusion univoque, utile pour réévaluer la direction']
  };
  let arr=(pol==='positive'?pos:pol==='difficile'?neg:mix)[domain]||[];
  if(ev.code==='bebe'){
    const special={identity:['étape importante d’adaptation ou de développement','nouveau rythme ou changement de cadre à intégrer'],family:['changement important chez les proches ou les personnes qui s’occupent de l’enfant','réorganisation familiale avec plusieurs ajustements possibles'],home:['changement de logement ou de cadre de vie familial','nouvelle organisation du foyer'],daily:['changement marqué de rythme, routines ou organisation','période demandant davantage d’adaptation au quotidien'],travel:['déplacement ou changement de cadre familial important']};
    arr=special[domain]||arr;
  } else if(ev.code==='enfant'&&domain==='studies') {
    arr=pol==='positive'?['progrès scolaire ou apprentissage important','nouvelle activité ou étape scolaire favorable','réussite ou reconnaissance dans les apprentissages']:
        pol==='difficile'?['difficulté scolaire ou changement d’organisation','orientation ou apprentissage à réajuster','période demandant davantage d’accompagnement']:
        ['évolution scolaire avec progrès possibles et organisation à ajuster','étape d’apprentissage active mais encore contrastée','orientation ou activité qui demande encore confirmation'];
  } else if(ev.code==='senior'&&domain==='work') {
    arr=pol==='positive'?['projet, activité ou engagement qui apporte de la reconnaissance','responsabilité ou transmission valorisante','nouvelle organisation d’activité plus satisfaisante']:
        pol==='difficile'?['responsabilité ou engagement à alléger','changement de rythme ou fin d’une activité','réorganisation d’un projet ou d’une responsabilité']:
        ['évolution d’activité avec intérêt réel mais rythme ou responsabilités à ajuster','nouvelle organisation mêlant transmission et nécessité de préserver l’équilibre','transition d’activité sans tonalité entièrement favorable ou difficile'];
  }
  return arr.slice(0,3);
}


// ============================================================
// V82 — 20 TECHNIQUES COMPLÉMENTAIRES
// Elles complètent le moteur central sans contourner la règle de domaine :
// une technique n'est interprétée dans un domaine que si elle touche une ancre
// réellement rattachée à ce domaine. Les techniques de contexte restent NON-ANCHOR.
// ============================================================
function prevNormV82(x){return ((Number(x)||0)%360+360)%360;}
function prevDistV82(a,b){let d=Math.abs(prevNormV82(a)-prevNormV82(b));return d>180?360-d:d;}
function prevSignedDeltaV82(a,b){let d=prevNormV82(a)-prevNormV82(b);if(d>180)d-=360;if(d<-180)d+=360;return d;}
function prevAspectV82(a,b,aspects=[0,60,90,120,180],orb=.5){
  if(!Number.isFinite(Number(a))||!Number.isFinite(Number(b)))return null;
  const d=prevDistV82(a,b);let best=null;
  for(const asp of aspects){const e=Math.abs(d-asp);if(e<=orb&&(!best||e<best.ecart))best={aspect:asp,ecart:e};}
  return best;
}
function prevMidpointV82(a,b){const d=prevSignedDeltaV82(b,a);return prevNormV82(Number(a)+d/2);}
function prevSignEdgeV82(x){const r=prevNormV82(x)%30;return Math.min(r,30-r);}
function calcConverseProgressionsV82(jdNatal,age,lat,lon){
  const jdP=jdNatal-Math.max(0,Number(age)||0),pos=calcPos(jdP);
  let ax={AS:undefined,MC:undefined};
  try{if(Number.isFinite(Number(lat))&&Number.isFinite(Number(lon)))ax=calcASMC(jdP,Number(lat),Number(lon));}catch(e){}
  return {...pos,AS:ax.AS,MC:ax.MC};
}
function calcConverseArcV82(jdNatal,age){
  const s0=calcSoleil(jdNatal),sc=calcSoleil(jdNatal-Math.max(0,Number(age)||0));
  return prevNormV82(s0-sc);
}
function prevProfectionLordV82(jdNatal,jdAnalyse,AS){
  const age=Math.max(0,Math.floor(calcAnneeVieExacte(jdNatal,jdAnalyse))),house=age%12;
  const signAsc=Math.floor(prevNormV82(AS)/30),sign=(signAsc+house)%12;
  const rulers=['Mars','Venus','Mercure','Lune','Soleil','Mercure','Venus','Mars','Jupiter','Saturne','Saturne','Jupiter'];
  return {house,age,sign,lord:rulers[sign]};
}
function prevStationSpeedV82(jd,pl){
  try{return Math.abs(prevSignedDeltaV82(calcPos(jd+.5)[pl],calcPos(jd-.5)[pl]));}catch(e){return 999;}
}
function prevV82Apply(jdJour,jd,t,posN,natal,jdNatal,age,targetsMajor,targetsSector,targetsRuler,add,addSupport,addGlobalSupport,test){
  const allTargets=[...targetsMajor,...targetsSector,...targetsRuler];
  let p=null,pc=null;
  if(age>=0){
    try{p=calcProgressions(jdNatal,age);}catch(e){}
    try{pc=calcConverseProgressionsV82(jdNatal,age,USER.lat,USER.lon);}catch(e){}
  }

  // 01 — Progressions secondaires converses : RENFORT uniquement. Elles ne peuvent jamais créer ni dominer un domaine sans preuve classique indépendante.
  if(pc){
    for(const src of ['Soleil','Lune','Venus','Mercure','Mars','AS','MC']){
      if(pc[src]===undefined)continue;
      for(const target of targetsMajor){const a=prevAspectV82(pc[src],natal[target],[0,60,90,120,180],src==='Lune'?.55:.38);if(a)addSupport('progression-converse',1.85,'mixte',`${src} progressé converse ${a.aspect}° ${target} (${a.ecart.toFixed(2)}°)`,target);}
      for(const target of targetsSector){const a=prevAspectV82(pc[src],natal[target],[0,60,90,120,180],.30);if(a)addSupport('progression-converse-secteur',1.55,'mixte',`${src} progressé converse active ${target} (${a.aspect}°, ${a.ecart.toFixed(2)}°)`,target);}
      for(const target of targetsRuler){const a=prevAspectV82(pc[src],natal[target],[0,60,90,120,180],.28);if(a)addSupport('progression-converse-ruler',1.65,'mixte',`${src} progressé converse active le maître ${target.slice(1)} (${a.aspect}°, ${a.ecart.toFixed(2)}°)`,target);}
    }
  }

  // 02 — Arc solaire converse : RENFORT uniquement, indépendant de l'arc direct mais jamais preuve sectorielle autonome.
  if(age>=0){
    try{
      const arcC=calcConverseArcV82(jdNatal,age);
      for(const src of ['Soleil','Lune','Venus','Mars','Jupiter','Saturne','Uranus','Neptune','Pluton','AS','MC']){
        if(natal[src]===undefined)continue;const dirige=prevNormV82(natal[src]-arcC);
        for(const target of targetsMajor){if(src===target)continue;const a=prevAspectV82(dirige,natal[target],[0,60,90,120,180],.34);if(a)addSupport('arc-solaire-converse',2.15,prevPolariteV51(src,a.aspect),`${src} arc solaire converse ${a.aspect}° ${target} (${a.ecart.toFixed(2)}°)`,target);}
        for(const target of targetsRuler){const a=prevAspectV82(dirige,natal[target],[0,60,90,120,180],.26);if(a)addSupport('arc-solaire-converse-ruler',1.85,prevPolariteV51(src,a.aspect),`${src} arc converse active le maître ${target.slice(1)} (${a.aspect}°, ${a.ecart.toFixed(2)}°)`,target);}
      }
    }catch(e){}
  }

  // 03 — Transits lents vers les points progressés directs (confirmation croisée).
  if(p){
    for(const pl of ['Jupiter','Saturne','Uranus','Neptune','Pluton'])for(const target of ['Soleil','Lune','Venus','Mercure','Mars','AS','MC']){
      if(p[target]===undefined)continue;const a=prevAspectV82(t[pl],p[target],[0,60,90,120,180],.48);if(a)addSupport('transit-vers-progresse-'+pl.toLowerCase(),.52,prevPolariteV51(pl,a.aspect),`${pl} transit ${a.aspect}° ${target} progressé`,target);
    }
  }

  // 04 — Transits lents vers les points progressés converses.
  if(pc){
    for(const pl of ['Jupiter','Saturne','Uranus','Neptune','Pluton'])for(const target of ['Soleil','Lune','Venus','Mercure','Mars','AS','MC']){
      if(pc[target]===undefined)continue;const a=prevAspectV82(t[pl],pc[target],[0,60,90,120,180],.42);if(a)addSupport('transit-vers-progresse-converse-'+pl.toLowerCase(),.46,prevPolariteV51(pl,a.aspect),`${pl} transit ${a.aspect}° ${target} progressé converse`,target);
    }
  }

  // 05 — Aspects internes des progressions aux angles progressés.
  if(p&&p.AS!==undefined&&p.MC!==undefined){
    for(const src of ['Soleil','Lune','Venus','Mercure','Mars'])for(const target of ['AS','MC']){
      const a=prevAspectV82(p[src],p[target],[0,60,90,120,180],src==='Lune'?.45:.28);if(a)addSupport('progression-interne',.48,'mixte',`${src} progressé ${a.aspect}° ${target} progressé`,target);
    }
  }

  // 06 — Cycle de lunaison progressée Soleil/Lune (nouvelle, quartiers, pleine phase).
  if(p&&p.Soleil!==undefined&&p.Lune!==undefined){
    const ph=prevAspectV82(p.Lune,p.Soleil,[0,90,180],1.35);if(ph)addGlobalSupport('phase-lunaire-progressee',.55,'mixte',`Phase Soleil/Lune progressée proche de ${ph.aspect}° (${ph.ecart.toFixed(2)}°)`);
  }

  // 07 — Ingressions de l'Ascendant/MC progressés dans un nouveau signe.
  if(p)for(const target of ['AS','MC'])if(p[target]!==undefined&&prevSignEdgeV82(p[target])<=.35)addSupport('ingression-angle-progresse',.50,'mixte',`${target} progressé change de signe`,target);

  // 08 — Stations des planètes lentes sur une ancre du thème.
  const stationCut={Jupiter:.05,Saturne:.035,Uranus:.018,Neptune:.012,Pluton:.010};
  for(const pl of ['Jupiter','Saturne','Uranus','Neptune','Pluton']){
    const sp=prevStationSpeedV82(jd,pl);if(sp>stationCut[pl])continue;
    for(const target of allTargets){const a=prevAspectV82(t[pl],natal[target],[0,90,180],.75);if(a)addSupport('station-'+pl.toLowerCase(),.62,prevPolariteV51(pl,a.aspect),`${pl} stationnaire près de ${target} (${a.aspect}°, ${a.ecart.toFixed(2)}°)`,target);}
  }

  // 09 — Franchissement exact d'une cuspide/angle par une planète lente.
  for(const pl of ['Jupiter','Saturne','Uranus','Neptune','Pluton'])for(const target of ['AS','MC','IC','DS',...targetsSector]){
    const a=prevAspectV82(t[pl],natal[target],[0],.30);if(a)addSupport('franchissement-cuspide-'+pl.toLowerCase(),.60,prevPolariteV51(pl,0),`${pl} franchit ${target} (${a.ecart.toFixed(2)}°)`,target);
  }

  // 10 — Nouvelle Lune activant une ancre déjà significative.
  const phaseSM=prevDistV82(t.Soleil,t.Lune);
  if(phaseSM<=5.0)for(const target of allTargets){const d=Math.min(prevDistV82(t.Soleil,natal[target]),prevDistV82(t.Lune,natal[target]));if(d<=1.25)addSupport('nouvelle-lune',.43,'mixte',`Nouvelle Lune active ${target} (${d.toFixed(2)}°)`,target);}

  // 11 — Pleine Lune activant une ancre.
  if(Math.abs(phaseSM-180)<=5.0)for(const target of allTargets){const d=Math.min(prevDistV82(t.Soleil,natal[target]),prevDistV82(t.Lune,natal[target]));if(d<=1.25)addSupport('pleine-lune',.43,'mixte',`Pleine Lune active ${target} (${d.toFixed(2)}°)`,target);}

  // 12 — Carrés de l'axe nodal aux ancres (en plus des conjonctions/oppositions V81).
  if(t.Noeud!==undefined)for(const target of allTargets){const a=prevAspectV82(t.Noeud,natal[target],[90],.62);if(a)addSupport('noeuds-carre',.42,'mixte',`Axe nodal carré ${target} (${a.ecart.toFixed(2)}°)`,target);}

  // 13 — Retour/opposition nodale : cycle de fond, jamais preuve de domaine.
  if(t.Noeud!==undefined&&posN.Noeud!==undefined){const a=prevAspectV82(t.Noeud,posN.Noeud,[0,180],.85);if(a)addGlobalSupport('cycle-nodal',.46,'mixte',`${a.aspect===0?'Retour':'Opposition'} nodal (${a.ecart.toFixed(2)}°)`);}

  // 14 — Antiscia des transits lents vers les ancres.
  for(const pl of ['Jupiter','Saturne','Uranus','Neptune','Pluton']){
    const anti=calcAntiscia(t[pl]);for(const target of allTargets){const d=prevDistV82(anti,natal[target]);if(d<=.42)addSupport('antiscia-'+pl.toLowerCase(),.38,prevPolariteV51(pl,0),`Antisce de ${pl} sur ${target} (${d.toFixed(2)}°)`,target);}
  }

  // 15 — Contra-antiscia des transits lents.
  for(const pl of ['Jupiter','Saturne','Uranus','Neptune','Pluton']){
    const ca=prevNormV82(calcAntiscia(t[pl])+180);for(const target of allTargets){const d=prevDistV82(ca,natal[target]);if(d<=.38)addSupport('contra-antiscia-'+pl.toLowerCase(),.34,prevPolariteV51(pl,180),`Contra-antisce de ${pl} sur ${target} (${d.toFixed(2)}°)`,target);}
  }

  // 16 — Transits lents au midpoint natal Soleil/Lune.
  if(posN.Soleil!==undefined&&posN.Lune!==undefined){const mid=prevMidpointV82(posN.Soleil,posN.Lune);for(const pl of ['Jupiter','Saturne','Uranus','Neptune','Pluton']){const a=prevAspectV82(t[pl],mid,[0,90,180],.55);if(a)addGlobalSupport('midpoint-soleil-lune',.36,prevPolariteV51(pl,a.aspect),`${pl} active le midpoint Soleil/Lune (${a.aspect}°, ${a.ecart.toFixed(2)}°)`);}}

  // 17 — Transits lents au midpoint natal Vénus/Mars.
  if(posN.Venus!==undefined&&posN.Mars!==undefined){const mid=prevMidpointV82(posN.Venus,posN.Mars);for(const pl of ['Jupiter','Saturne','Uranus','Neptune','Pluton']){const a=prevAspectV82(t[pl],mid,[0,90,180],.55);if(a)addGlobalSupport('midpoint-venus-mars',.36,prevPolariteV51(pl,a.aspect),`${pl} active le midpoint Vénus/Mars (${a.aspect}°, ${a.ecart.toFixed(2)}°)`);}}

  // 18 — Parts arabes : Part de Fortune + Part d'Esprit natales.
  try{
    const nuit=USER?prevChartIsNightV88(jdNatal,USER.lat,USER.lon,posN.Soleil,natal.AS,natal.MC):false,pf=calcPartFortune(natal.AS,posN.Soleil,posN.Lune,nuit),pe=calcPartEsprit(natal.AS,posN.Soleil,posN.Lune,nuit);
    for(const pl of ['Jupiter','Saturne','Uranus','Neptune','Pluton','Venus'])for(const [nm,pt] of [['Fortune',pf],['Esprit',pe]]){const a=prevAspectV82(t[pl],pt,[0,90,180],.58);if(a)addGlobalSupport('part-'+nm.toLowerCase(),.38,prevPolariteV51(pl,a.aspect),`${pl} active la Part de ${nm} (${a.aspect}°, ${a.ecart.toFixed(2)}°)`);}
  }catch(e){}

  // 19 — Maître de l'année profecté : ses transits précisent où l'année se concrétise.
  try{
    const prof=prevProfectionLordV82(jdNatal,jdJour,natal.AS),lord=prof.lord;
    if(lord&&t[lord]!==undefined)for(const target of allTargets){const a=prevAspectV82(t[lord],natal[target],[0,60,90,120,180],.62);if(a)addSupport('maitre-annee-profecte',.52,prevPolariteV51(lord,a.aspect),`${lord}, maître de l'année, ${a.aspect}° ${target}`,target);}
  }catch(e){}

  // 20 — Révolution solaire détaillée : angles RS et planètes RS sur ancres natales.
  try{
    const yr=Math.max(0,Math.floor(calcAnneeVieExacte(jdNatal,jdJour))),jdRS=calcRevolutionSolaire(jdNatal,yr),rs=calcPos(jdRS),ax=calcASMC(jdRS,USER.lat,USER.lon);
    for(const src of ['AS','MC']){const val=src==='AS'?ax.AS:ax.MC;for(const target of allTargets){const a=prevAspectV82(val,natal[target],[0,90,180],.65);if(a)addSupport('revolution-solaire-angle',.46,'mixte',`${src} de RS ${a.aspect}° ${target}`,target);}}
    for(const pl of ['Jupiter','Saturne','Uranus','Neptune','Pluton','Venus','Mars'])for(const target of ['AS','MC','IC','DS',...targetsSector,...targetsRuler]){const a=prevAspectV82(rs[pl],natal[target],[0,60,90,120,180],.55);if(a)addSupport('revolution-solaire-detail',.42,prevPolariteV51(pl,a.aspect),`${pl} de RS ${a.aspect}° ${target}`,target);}
  }catch(e){}
}

function analyserExceptionnelsTousDomainesV51(jdJour,posN,AS,MC,jdNatal,domSelection){
  const date=jdVersDate(jdJour), jd=jdJour+0.5, t=calcPos(jd), age=calcAnneeVieExacte(jdNatal,jdJour);
  const houses=prevHouseCuspsV80(AS,MC,jdNatal,USER?.lat,USER?.lon);
  const IC=houses.H4, DS=houses.H7;
  const rulers=prevHouseRulerTargetsV80(posN,AS,MC,jdNatal,USER?.lat,USER?.lon);
  const natal={...posN,AS,MC,IC,DS,H2:houses.H2,H3:houses.H3,H5:houses.H5,H6:houses.H6,H8:houses.H8,H9:houses.H9,H11:houses.H11,H12:houses.H12,...rulers};
  const targetsMajor=['Soleil','Lune','AS','MC','IC','DS','Venus'];
  const targetsPlanetsSec=['Mercure','Mars','Jupiter','Saturne'];
  const targetsSector=['H2','H3','H5','H6','H8','H9','H11','H12'];
  const targetsRuler=Object.keys(rulers);
  const sig=[];
  const globalSupports=[];
  const add=(famille,poids,pol,texte,target,core=true)=>{
    for(const [domain,factor] of prevDomainsForTargetV51(target)){
      if(!prevEtapeAutoriseDomaineV51(domain,date)) continue;
      const anchorKind=prevDomainAnchorKindV80(target,domain);
      sig.push({famille,poids:poids*factor,pol,texte,target,domain,core:core&&factor>=.7,anchor:anchorKind!=='none',anchorKind});
    }
  };
  // V81 — confirmations/déclencheurs : ils peuvent renforcer ou dater un domaine
  // déjà prouvé, mais ne créent JAMAIS le domaine à eux seuls.
  const addSupport=(famille,poids,pol,texte,target)=>{
    for(const [domain,factor] of prevDomainsForTargetV51(target)){
      if(!prevEtapeAutoriseDomaineV51(domain,date)) continue;
      sig.push({famille,poids:poids*factor,pol,texte,target,domain,core:false,anchor:false,anchorKind:'support'});
    }
  };
  const addGlobalSupport=(famille,poids,pol,texte)=>{
    globalSupports.push({famille,poids,pol,texte,target:'cycle',core:false,anchor:false,anchorKind:'support'});
  };
  const test=(value,target,aspects,orbe)=>{if(value===undefined||natal[target]===undefined)return null;const a=ecartAspectExact(value,natal[target],aspects);return a.ecart<=orbe?a:null;};

  // Transits lents = moteurs principaux. Les secteurs secondaires ne confirment jamais seuls un événement exceptionnel.
  for(const pl of ['Pluton','Uranus','Saturne','Neptune','Jupiter']){
    const base={Pluton:3.3,Uranus:3.05,Saturne:3.15,Neptune:2.7,Jupiter:2.45}[pl];
    const orb={Pluton:1.0,Uranus:1.05,Saturne:1.1,Neptune:.9,Jupiter:1.15}[pl];
    for(const target of targetsMajor){
      const a=test(t[pl],target,[0,60,90,120,180],orb); if(!a)continue;
      add('transit-'+pl.toLowerCase(),base,prevPolariteV51(pl,a.aspect),`${pl} ${a.aspect}° ${target} (${a.ecart.toFixed(2)}°)`,target,true);
    }
    for(const target of targetsPlanetsSec){
      const a=test(t[pl],target,[0,60,90,120,180],orb*.70); if(!a)continue;
      add('transit-'+pl.toLowerCase()+'-secondaire',base*.58,prevPolariteV51(pl,a.aspect),`${pl} contexte ${target} (${a.aspect}°, ${a.ecart.toFixed(2)}°)`,target,false);
    }
    for(const target of targetsSector){
      const a=test(t[pl],target,[0,60,90,120,180],orb*.78); if(!a)continue;
      add('transit-'+pl.toLowerCase()+'-secteur',base*.92,prevPolariteV51(pl,a.aspect),`${pl} active ${target} (${a.aspect}°, ${a.ecart.toFixed(2)}°)`,target,true);
    }
    for(const target of targetsRuler){
      const a=test(t[pl],target,[0,60,90,120,180],orb*.72); if(!a)continue;
      add('transit-'+pl.toLowerCase()+'-ruler',base*.94,prevPolariteV51(pl,a.aspect),`${pl} active le maître de maison ${target.slice(1)} (${a.aspect}°, ${a.ecart.toFixed(2)}°)`,target,true);
    }
  }

  // V81 — RETOURS PLANÉTAIRES : contexte de cycle, jamais preuve sectorielle autonome.
  for(const pl of ['Jupiter','Saturne','Uranus','Neptune','Pluton']){
    if(t[pl]===undefined||posN[pl]===undefined) continue;
    let d=Math.abs(t[pl]-posN[pl]); if(d>180)d=360-d;
    const orb={Jupiter:1.15,Saturne:1.0,Uranus:.75,Neptune:.70,Pluton:.65}[pl];
    if(d<=orb){
      const w={Jupiter:1.15,Saturne:1.30,Uranus:1.05,Neptune:.95,Pluton:1.10}[pl];
      addGlobalSupport('retour-'+pl.toLowerCase(),w,'mixte',`Retour planétaire de ${pl} (écart ${d.toFixed(2)}°)`);
    }
  }

  // V81 — RETOUR LUNAIRE : déclencheur mensuel de timing uniquement.
  // Échantillonnage intrajournalier pour ne pas rater le retour exact au milieu de la journée.
  try{
    let best=999;
    for(const off of [0,.25,.5,.75,1]){
      const lp=calcPos(jdJour+off).Lune;
      let d=Math.abs(lp-posN.Lune); if(d>180)d=360-d;
      if(d<best)best=d;
    }
    if(best<=1.35) addGlobalSupport('retour-lunaire',.45,'mixte',`Retour lunaire proche (écart ${best.toFixed(2)}°)`);
  }catch(e){}

  // V81 — TRANSITS RAPIDES : Soleil, Mercure, Vénus, Mars et Lune servent à préciser
  // la date d'un cycle déjà établi. Ils sont volontairement NON-ANCHOR et NON-CORE.
  for(const src of ['Soleil','Mercure','Venus','Mars','Lune']){
    if(t[src]===undefined) continue;
    const orb={Soleil:.55,Mercure:.45,Venus:.50,Mars:.50,Lune:1.15}[src];
    const w={Soleil:.60,Mercure:.55,Venus:.65,Mars:.70,Lune:.35}[src];
    for(const target of [...targetsMajor,...targetsSector,...targetsRuler]){
      const a=test(t[src],target,[0,60,90,120,180],orb); if(!a)continue;
      const pol=(src==='Soleil'||src==='Lune')?'mixte':prevPolariteV51(src,a.aspect);
      const label=/^R/.test(target)?`maître de maison ${target.slice(1)}`:target;
      addSupport('declencheur-rapide-'+src.toLowerCase(),w,pol,`${src} déclenche ${label} (${a.aspect}°, ${a.ecart.toFixed(2)}°)`,target);
    }
  }

  // Progressions secondaires : timing lent/personnel, surtout comme confirmation de domaine.
  if(age>=0){
    try{
      const p=calcProgressions(jdNatal,age);
      for(const src of ['Soleil','Lune','Venus','Mercure','Mars','AS','MC']){
        if(p[src]===undefined)continue;
        for(const target of targetsMajor){
          const a=test(p[src],target,[0,60,90,120,180],src==='Lune'?.65:.5); if(!a)continue;
          const pol=src==='Venus'?prevPolariteV51('Venus',a.aspect):'mixte';
          add('progression',2.25,pol,`${src} progressé ${a.aspect}° ${target} (${a.ecart.toFixed(2)}°)`,target,true);
        }
        // Les secteurs financiers, études, projets, enfants et rythme peuvent aussi devenir majeurs,
        // mais seulement avec un contact progressé très serré ET une autre technique indépendante.
        for(const target of targetsSector){
          const a=test(p[src],target,[0,60,90,120,180],.40); if(!a)continue;
          const pol=src==='Venus'?prevPolariteV51('Venus',a.aspect):'mixte';
          add('progression-secteur',2.25,pol,`${src} progressé active ${target} (${a.aspect}°, ${a.ecart.toFixed(2)}°)`,target,true);
        }
        for(const target of targetsRuler){
          const a=test(p[src],target,[0,60,90,120,180],.36); if(!a)continue;
          const pol=src==='Venus'?prevPolariteV51('Venus',a.aspect):src==='Mars'?prevPolariteV51('Mars',a.aspect):'mixte';
          add('progression-ruler',2.35,pol,`${src} progressé active le maître de maison ${target.slice(1)} (${a.aspect}°, ${a.ecart.toFixed(2)}°)`,target,true);
        }
        // Aspects secondaires 45°/135° : confirmation seulement, jamais preuve de domaine.
        for(const target of [...targetsMajor,...targetsSector,...targetsRuler]){
          const a=test(p[src],target,[45,135],src==='Lune'?.28:.20); if(!a)continue;
          const pol=(src==='Venus'||src==='Mars')?prevPolariteV51(src,a.aspect):'mixte';
          addSupport('progression-mineure',.70,pol,`${src} progressé ${a.aspect}° ${target} (${a.ecart.toFixed(2)}°)`,target);
        }
      }
    }catch(e){}

    // Arc solaire : très fort si exact sur angles/luminaires.
    try{
      const arc=calcArcSoleil(jdNatal,age);
      for(const src of ['Soleil','Lune','Venus','Mars','Jupiter','Saturne','Uranus','Neptune','Pluton','AS','MC']){
        if(natal[src]===undefined)continue;
        const dirige=(natal[src]+arc)%360;
        for(const target of targetsMajor){
          if(src===target)continue;
          const a=test(dirige,target,[0,60,90,120,180],.42); if(!a)continue;
          const pol=['Jupiter','Venus','Saturne','Pluton','Uranus','Neptune','Mars'].includes(src)?prevPolariteV51(src,a.aspect):'mixte';
          add('arc-solaire',3.05,pol,`${src} dirigé ${a.aspect}° ${target} (${a.ecart.toFixed(2)}°)`,target,true);
        }
        for(const target of targetsSector){
          const a=test(dirige,target,[0,60,90,120,180],.34); if(!a)continue;
          const pol=['Jupiter','Venus','Saturne','Pluton','Uranus','Neptune','Mars'].includes(src)?prevPolariteV51(src,a.aspect):'mixte';
          add('arc-solaire-secteur',2.50,pol,`${src} dirigé active ${target} (${a.aspect}°, ${a.ecart.toFixed(2)}°)`,target,true);
        }
        for(const target of targetsRuler){
          const a=test(dirige,target,[0,60,90,120,180],.32); if(!a)continue;
          const pol=['Jupiter','Venus','Saturne','Pluton','Uranus','Neptune','Mars'].includes(src)?prevPolariteV51(src,a.aspect):'mixte';
          add('arc-solaire-ruler',2.65,pol,`${src} dirigé active le maître de maison ${target.slice(1)} (${a.aspect}°, ${a.ecart.toFixed(2)}°)`,target,true);
        }
        // Semi-carré / sesqui-carré par arc solaire : indicateur secondaire très serré.
        for(const target of [...targetsMajor,...targetsSector,...targetsRuler]){
          if(src===target)continue;
          const a=test(dirige,target,[45,135],.18); if(!a)continue;
          const pol=['Jupiter','Venus','Saturne','Pluton','Uranus','Neptune','Mars'].includes(src)?prevPolariteV51(src,a.aspect):'mixte';
          addSupport('arc-solaire-mineur',.85,pol,`${src} dirigé ${a.aspect}° ${target} (${a.ecart.toFixed(2)}°)`,target);
        }
      }
    }catch(e){}
  }

  // V82 — applique les 20 techniques supplémentaires dans le même moteur central.
  // Les 20 techniques V82 sont désormais des RENFORTS/DECLENCHEURS. Elles peuvent
  // augmenter la solidité ou préciser le timing d'un domaine déjà prouvé, jamais le créer.
  try{prevV82Apply(jdJour,jd,t,posN,natal,jdNatal,age,targetsMajor,targetsSector,targetsRuler,add,addSupport,addGlobalSupport,test);}catch(e){}

  // Éclipses : elles signalent un pic, mais ne sont ni bonnes ni mauvaises par elles-mêmes.
  try{
    for(const ecl of calcEclipses(jdJour)){
      for(const target of ['Soleil','Lune','AS','MC','IC','DS']){
        let d=Math.abs(ecl.lon-natal[target]); if(d>180)d=360-d;
        if(d<=1.45)add('eclipse',3.0*Number(ecl.factor||1),'mixte',`Éclipse sur ${target} (${d.toFixed(2)}°)`,target,true);
      }
      for(const target of targetsSector){
        let d=Math.abs(ecl.lon-natal[target]); if(d>180)d=360-d;
        if(d<=.8)add('eclipse-secteur',2.0*Number(ecl.factor||1),'mixte',`Éclipse active ${target} (${d.toFixed(2)}°)`,target,true);
      }
      for(const target of targetsRuler){
        let d=Math.abs(ecl.lon-natal[target]); if(d>180)d=360-d;
        if(d<=.65)add('eclipse-ruler',1.75*Number(ecl.factor||1),'mixte',`Éclipse touche le maître de maison ${target.slice(1)} (${d.toFixed(2)}°)`,target,true);
      }
    }
  }catch(e){}

  // Nœuds : confirmation de timing, jamais preuve unique.
  if(t.Noeud!==undefined){
    for(const target of ['Soleil','Lune','AS','MC','IC','DS']){
      let d=Math.abs(t.Noeud-natal[target]);if(d>180)d=360-d;
      let ds=Math.abs(((t.Noeud+180)%360)-natal[target]);if(ds>180)ds=360-ds;
      if(Math.min(d,ds)<=.8)add('noeuds',1.35,'mixte',`Axe nodal sur ${target}`,target,true);
    }
  }

  // Profection : active le domaine annuel, mais reste une confirmation faible.
  try{
    const prof=calcProfection(jdNatal,jdJour);
    const houseDomains={0:['identity'],1:['money'],2:['studies','travel'],3:['home','family'],4:['children','projects'],5:['daily','work'],6:['couple'],7:['money','couple'],8:['travel','studies'],9:['work'],10:['projects'],11:['spiritual','daily']};
    const ds=houseDomains[prof.maisonProfectee]||[];
    for(const domain of ds){
      if(!prevEtapeAutoriseDomaineV51(domain,date))continue;
      sig.push({famille:'profection',poids:1.0,pol:'mixte',texte:`Contexte annuel actif pour ${domain}`,target:'profection',domain,core:false,anchor:false});
    }
  }catch(e){}

  // V76 — la Révolution solaire est un contexte annuel global. Elle ne crée JAMAIS
  // un domaine à partir du choix de l'utilisateur. Les domaines doivent déjà être
  // prouvés par leurs propres angles/secteurs dans les signaux ci-dessus.
  let rsContexte=0;
  try{ rsContexte=scoreRevolutionSolaire(jdNatal,jdJour,posN,AS,MC,'general')||0; }catch(e){}

  // Agrégation : une technique ne compte qu'une fois par domaine (signal le plus fort).
  const parDom={};
  for(const x of sig.sort((a,b)=>b.poids-a.poids)){
    if(!parDom[x.domain])parDom[x.domain]=new Map();
    const k=x.famille;
    const old=parDom[x.domain].get(k);
    if(!old||x.poids>old.poids)parDom[x.domain].set(k,x);
  }
  const out=[];
  for(const [domain,map] of Object.entries(parDom)){
    const u=[...map.values()];
    const anchorSignals=u.filter(x=>x.anchor);
    const domainProof=prevDomainProofV77(domain,u);
    if(!domainProof.confirmed) continue; // V77 : aucune adaptation d'une maison ambiguë vers un domaine.
    // V83 — stabilité : les techniques ajoutées en V82 ne peuvent pas être la preuve fondatrice
    // d'un domaine. Il faut au moins une ancre issue du noyau classique (transit lent,
    // progression directe, arc solaire direct, éclipse/noeud selon les règles existantes).
    const classicAnchorSignals=anchorSignals.filter(x=>!['progression-converse','arc-solaire-converse','transit-progresse','station-planetaire','franchissement-cuspide','antiscia','contra-antiscia','revolution-solaire'].includes(prevTechniqueRootV80(x.famille)));
    if(!classicAnchorSignals.length) continue;

    // V89 — CONTEXTE GLOBAL ≠ PREUVE SECTORIELLE.
    // Retours planétaires, retour lunaire, phase progressée globale et score global de RS
    // peuvent aider à dater/interpréter un cycle, mais ils n'augmentent PLUS la force de
    // Travail/Finance/Famille/etc. sans contact sectoriel propre. Les variantes ciblées de
    // ces techniques (RS sur une ancre, maître de l'année sur une ancre...) restent, elles,
    // dans `u` via addSupport car elles touchent réellement le domaine.
    const contextSupports=[...globalSupports].sort((a,b)=>Math.abs(b.poids)-Math.abs(a.poids)).slice(0,6);
    if(Math.abs(rsContexte)>=1.35)contextSupports.push({famille:'revolution-solaire-globale',poids:0,pol:'mixte',texte:`Contexte annuel global RS (${rsContexte.toFixed(1)})`,target:'RS',core:false,anchor:false});

    const fam=new Set(u.map(x=>prevTechniqueRootV80(x.famille)));
    const coreFamilies=new Set(u.filter(x=>x.core&&x.poids>=1.8).map(x=>prevTechniqueRootV80(x.famille)));
    const anchorFamilies=new Set(anchorSignals.filter(x=>x.poids>=1.0).map(x=>prevTechniqueRootV80(x.famille)));
    // V82 — cap de contribution des confirmations. Les techniques principales/ancres
    // portent l'événement ; les 20 techniques complémentaires affinent et renforcent sans le fabriquer.
    const mainU=u.filter(x=>x.core||x.anchor), supportU=u.filter(x=>!x.core&&!x.anchor);
    const posMain=mainU.filter(x=>x.pol==='positive').reduce((a,b)=>a+b.poids,0);
    const negMain=mainU.filter(x=>x.pol==='difficile').reduce((a,b)=>a+b.poids,0);
    const mixMain=mainU.filter(x=>x.pol==='mixte').reduce((a,b)=>a+b.poids,0);
    const posSup=Math.min(2.0,supportU.filter(x=>x.pol==='positive').reduce((a,b)=>a+b.poids,0));
    const negSup=Math.min(2.0,supportU.filter(x=>x.pol==='difficile').reduce((a,b)=>a+b.poids,0));
    const mixSup=Math.min(2.2,supportU.filter(x=>x.pol==='mixte').reduce((a,b)=>a+b.poids,0));
    const posEff=posMain+posSup+(mixMain+mixSup)*.32, negEff=negMain+negSup+(mixMain+mixSup)*.32;
    let pol='mixte',force=Math.max(posEff,negEff),niveau='faible';
    // V90 — une convergence forte presque à égalité reste MIXTE. Le seuil de dominance
    // augmente avec la quantité totale de preuves afin d'éviter de transformer un 8/7 en
    // « positif » ou « difficile » alors que le signal est objectivement contrasté.
    const directionalTotal=posEff+negEff;
    const polarityMargin=Math.max(1.0,directionalTotal*.16);
    if(posEff>=negEff+polarityMargin)pol='positive'; else if(negEff>=posEff+polarityMargin)pol='difficile';

    // Les niveaux forts exigent une vraie convergence du domaine, pas seulement des
    // facteurs généraux. Un anchor unique peut donner une période « marquée », mais
    // pas un événement exceptionnel à lui seul.
    if(anchorFamilies.size>=2&&coreFamilies.size>=3&&force>=7.0)niveau='exceptionnel';
    else if(anchorFamilies.size>=1&&coreFamilies.size>=2&&force>=5.2)niveau='fort';
    else if(anchorFamilies.size>=1&&force>=2.2)niveau='marque';
    if(pol==='mixte'&&anchorFamilies.size>=2&&coreFamilies.size>=2&&(posEff+negEff)>=8.0)niveau='fort';

    const label=prevLabelDomaineAgeV51(domain,date);
    out.push({domain,label,polarite:pol,niveau,force,poidsPos:posEff,poidsNeg:negEff,familles:[...fam],coreFamilies:[...coreFamilies],anchorFamilies:[...anchorFamilies],anchorCount:anchorSignals.length,domainProof:domainProof.type,signatures:u.slice(0,8),contextSupports:contextSupports.slice(0,7),scenarios:prevScenarioV51(domain,pol,date)});
  }
  return out.sort((a,b)=>b.force-a.force);
}

function regrouperExceptionnelsDomainesV51(resultats){
  const rows=[];
  for(const r of resultats){
    for(const e of (r.exceptionnelsDomaines||[])){
      if(e.niveau!=='fort'&&e.niveau!=='exceptionnel')continue;
      rows.push({date:r.date,...e});
    }
  }
  rows.sort((a,b)=>a.date-b.date||b.force-a.force);
  const groups=[];
  for(const x of rows){
    let g=groups.find(q=>q.domain===x.domain&&q.polarite===x.polarite&&(x.date-q.fin)/86400000<=35);
    if(!g){g={domain:x.domain,label:x.label,polarite:x.polarite,niveau:x.niveau,debut:x.date,fin:x.date,peak:x,force:x.force,familles:new Set(x.familles||[]),scenarios:x.scenarios||[]};groups.push(g);}
    else{
      g.fin=x.date; (x.familles||[]).forEach(f=>g.familles.add(f));
      if(x.force>g.force){g.force=x.force;g.peak=x;g.niveau=x.niveau;g.label=x.label;g.scenarios=x.scenarios||g.scenarios;}
      if(x.niveau==='exceptionnel')g.niveau='exceptionnel';
    }
  }
  return groups.sort((a,b)=>b.force-a.force).slice(0,10);
}

function selectionnerMomentsDistincts(resultats, sens='haut', n=3, espacement=1){
  const tries=[...resultats].sort((a,b)=>sens==='haut'?b.score-a.score:a.score-b.score);
  const out=[];
  for(const r of tries){
    if(out.every(x=>Math.abs((r.date-x.date)/86400000)>=espacement))out.push(r);
    if(out.length>=n)break;
  }
  return out;
}

function regrouperConvergences(resultats){
  const forts=resultats.filter(r=>r.convergence&&r.convergence.niveau!=='faible');
  const groupes=[];
  for(const r of forts){
    const key=(r.convergence.familles||[]).slice().sort().join('|')+'|'+r.convergence.impact;
    const last=groupes[groupes.length-1];
    if(last&&last.key===key&&(r.date-last.fin)/86400000<=4){
      last.fin=r.date;
      if(r.convergence.poids>last.meilleur.convergence.poids)last.meilleur=r;
    }else groupes.push({key,debut:r.date,fin:r.date,meilleur:r});
  }
  return groupes.sort((a,b)=>b.meilleur.convergence.poids-a.meilleur.convergence.poids).slice(0,6);
}


// ============================================================
// V84 — MICRO-CLIMAT JOURNALIER PAR DOMAINE
// Objectif : rendre la prévision du jour précise sans réintroduire l'ancienne
// adaptation artificielle des domaines. Les transits rapides ne créent JAMAIS
// un grand événement : ils ne servent qu'à dater/qualifier la journée lorsqu'ils
// touchent une ancre réelle du domaine (angle, cuspide ou maître de maison).
// ============================================================
function apDailyPolarityV84(source,aspect){
  // V90 — à l'échelle d'une journée, la conjonction signifie d'abord « activation ».
  // Elle n'est donc pas comptée comme favorable par défaut pour Vénus/Mercure ni comme
  // difficile par défaut pour Mars. Résultat : 2 aspects constructifs, 2 exigeants,
  // 1 mixte, sans biais arithmétique positif ou négatif dans le micro-climat.
  if(aspect===60||aspect===120)return 'positive';
  if(aspect===90||aspect===180)return 'difficile';
  return 'mixte';
}

function apDailyHintV84(domain,source,pol){
  const positive=pol==='positive', difficult=pol==='difficile';
  const D={
    work:{
      Mercure:positive?'échange, mail, dossier, rendez-vous ou négociation plus fluide':difficult?'malentendu, retard de réponse, dossier à reprendre ou discussion à cadrer':'échange ou décision professionnelle à clarifier',
      Venus:positive?'coopération, appui, reconnaissance ou climat relationnel plus souple':difficult?'désaccord de forme, attente de reconnaissance ou compromis à revoir':'relation professionnelle ou accord à ajuster',
      Mars:positive?'initiative, action rapide, prise de décision ou tâche à débloquer':difficult?'pression, conflit de priorité, impatience ou surcharge ponctuelle':'besoin d’agir ou de trancher sur un sujet professionnel',
      Soleil:positive?'visibilité, décision, prise de responsabilité ou moment pour se positionner':difficult?'pression autour d’une décision, d’un responsable ou d’une priorité':'mise en lumière d’un sujet professionnel',
      Lune:positive?'échange réactif, retour rapide ou ambiance de travail plus réceptive':difficult?'réactivité, changement de rythme ou tension passagère dans l’organisation':'variation d’ambiance ou de rythme dans le travail'
    },
    money:{
      Mercure:positive?'négociation, facture, banque, contrat, paiement ou démarche financière facilitée':difficult?'erreur, retard, discussion de prix ou papier financier à vérifier':'échange ou décision concernant argent, paiement ou contrat',
      Venus:positive?'accord financier, achat choisi, remboursement, négociation ou confort matériel favorisé':difficult?'dépense de confort, envie d’achat ou accord financier à réévaluer':'question de valeur, achat ou accord matériel',
      Mars:positive?'action utile sur un paiement, budget, vente, achat ou négociation':difficult?'dépense urgente, tension sur un montant ou décision financière impulsive':'mouvement financier demandant une décision rapide',
      Soleil:positive?'décision claire concernant budget, revenu, achat ou organisation matérielle':difficult?'pression autour d’une dépense, d’un paiement ou d’un arbitrage':'mise au premier plan d’un sujet financier',
      Lune:positive?'petite amélioration pratique, règlement ou réaction favorable sur un sujet d’argent':difficult?'petite dépense, imprévu matériel ou inquiétude passagère':'mouvement matériel ou budgétaire ponctuel'
    },
    couple:{
      Mercure:positive?'conversation, message, clarification ou proposition plus facile':difficult?'malentendu, mot maladroit ou discussion qui demande de la précision':'échange relationnel important à clarifier',
      Venus:positive?'rapprochement, geste tendre, rendez-vous ou climat plus harmonieux':difficult?'attente affective, déception légère ou besoin de rééquilibrer les attentes':'question d’affection, de proximité ou de valeur dans le lien',
      Mars:positive?'initiative, désir, décision ou mise au point franche mais constructive':difficult?'irritation, impatience, désaccord ou réaction trop vive':'tension ou besoin d’agir dans le lien',
      Soleil:positive?'moment pour exprimer clairement une intention ou donner une place au lien':difficult?'ego, susceptibilité ou besoin de repositionnement':'mise en lumière de la relation ou d’une attente',
      Lune:positive?'réceptivité, disponibilité ou échange émotionnel plus naturel':difficult?'hypersensibilité, humeur changeante ou réaction émotionnelle ponctuelle':'climat émotionnel du lien plus visible'
    },
    family:{
      Mercure:positive?'discussion familiale, organisation, nouvelle ou démarche plus facile':difficult?'malentendu familial, information à vérifier ou organisation à reprendre':'échange ou décision familiale à clarifier',
      Venus:positive?'apaisement, aide, visite, geste de soutien ou moment agréable en famille':difficult?'attente de reconnaissance ou petit désaccord sur les besoins de chacun':'besoin d’harmonie ou de compromis familial',
      Mars:positive?'action concrète pour régler une organisation, une tâche ou une décision familiale':difficult?'tension, impatience ou conflit d’organisation dans le foyer ou avec un proche':'besoin d’agir sur une question familiale',
      Soleil:positive?'décision familiale, prise de responsabilité ou sujet du foyer mis au clair':difficult?'pression autour d’une responsabilité ou d’une décision familiale':'mise au premier plan d’un sujet familial',
      Lune:positive?'soutien, proximité ou climat familial plus réceptif':difficult?'susceptibilité, fatigue relationnelle ou petit changement d’organisation':'ambiance familiale plus sensible ou mouvante'
    },
    home:{
      Mercure:positive?'démarche, rendez-vous, devis, papier ou décision liée au logement facilitée':difficult?'papier, devis, organisation ou communication autour du logement à vérifier':'démarche ou décision concernant le foyer/logement',
      Venus:positive?'amélioration du cadre de vie, achat utile ou accord lié au logement':difficult?'dépense de confort ou désaccord sur un choix pour le foyer':'question de confort ou d’accord liée au logement',
      Mars:positive?'travaux, rangement, démarche ou décision concrète qui avance':difficult?'panne, contrariété, travaux urgents ou tension sur l’organisation du foyer':'action concrète nécessaire dans le foyer',
      Soleil:positive?'décision claire ou priorité donnée au logement et au cadre de vie':difficult?'pression autour d’une décision de foyer ou de logement':'sujet du foyer placé au premier plan',
      Lune:positive?'moment favorable pour s’occuper du foyer ou régler une petite question domestique':difficult?'imprévu domestique, changement de rythme ou besoin de calme chez soi':'variation ponctuelle dans le foyer'
    },
    children:{
      Mercure:positive?'échange, nouvelle, organisation ou démarche concernant un enfant/projet personnel facilitée':difficult?'discussion ou organisation à reprendre autour d’un enfant/projet':'information ou organisation concernant un enfant ou projet personnel',
      Venus:positive?'moment agréable, soutien ou satisfaction autour d’un enfant/projet créatif':difficult?'attente ou petit désaccord affectif autour d’un enfant/projet':'besoin d’équilibre autour d’un enfant ou projet',
      Mars:positive?'initiative utile, activité ou décision qui fait avancer un projet personnel':difficult?'impatience, surcharge ou conflit de rythme autour d’un enfant/projet':'action ou tension autour d’un enfant/projet personnel',
      Soleil:positive?'mise en valeur, décision ou étape visible d’un projet personnel':difficult?'pression ou besoin de recadrer un projet personnel':'mise au premier plan d’un enfant/projet',
      Lune:positive?'réceptivité, disponibilité ou petit moment satisfaisant autour d’un enfant/projet':difficult?'humeur, imprévu ou changement de rythme autour d’un enfant/projet':'variation ponctuelle autour d’un enfant/projet'
    },
    travel:{
      Mercure:positive?'réservation, trajet, dossier, rendez-vous ou démarche administrative plus fluide':difficult?'retard, erreur d’horaire, papier ou communication de déplacement à vérifier':'démarche, trajet ou organisation de déplacement à clarifier',
      Venus:positive?'déplacement agréable, accord, réservation ou rencontre utile favorisée':difficult?'dépense ou compromis à revoir autour d’un déplacement':'question de confort ou d’accord liée à un déplacement',
      Mars:positive?'déplacement, démarche ou décision rapide qui débloque une situation':difficult?'précipitation, contretemps, tension logistique ou trajet plus fatigant':'action rapide liée à un déplacement ou une démarche',
      Soleil:positive?'décision, validation ou étape claire dans un projet de mobilité':difficult?'pression de délai ou décision de mobilité à reprendre':'mise au premier plan d’un déplacement ou projet d’horizon',
      Lune:positive?'trajet ou adaptation de planning qui se passe plus facilement':difficult?'changement de programme, attente ou petit contretemps':'variation de planning ou de déplacement'
    },
    studies:{
      Mercure:positive?'compréhension, entretien, dossier, examen ou travail intellectuel plus fluide':difficult?'distraction, erreur, dossier à corriger ou consigne à clarifier':'travail intellectuel ou démarche d’étude à clarifier',
      Venus:positive?'échange agréable, soutien ou travail créatif facilité':difficult?'motivation fluctuante ou compromis à revoir':'climat d’étude ou de collaboration à ajuster',
      Mars:positive?'concentration active, décision ou effort qui fait avancer un dossier':difficult?'stress, précipitation ou conflit de méthode':'effort ou tension dans les études/démarches',
      Soleil:positive?'moment pour présenter, décider ou se positionner clairement':difficult?'pression de résultat ou besoin de revoir une priorité':'mise au premier plan d’un sujet d’étude/orientation',
      Lune:positive?'bonne réceptivité ou adaptation à un rythme d’apprentissage':difficult?'distraction, fatigue passagère ou changement de rythme':'variation de concentration ou d’organisation'
    },
    daily:{
      Mercure:positive?'organisation, rendez-vous, planning ou démarche quotidienne plus fluide':difficult?'dispersion, oubli, surcharge d’informations ou planning à corriger':'organisation quotidienne à clarifier',
      Venus:positive?'rythme plus doux, coopération ou moment propice à récupérer':difficult?'tendance à trop en faire pour le confort ou à repousser une contrainte':'équilibre entre confort et obligations',
      Mars:positive?'élan utile pour agir, bouger ou régler une tâche en retard':difficult?'nervosité, précipitation ou surcharge ponctuelle':'niveau d’activité plus intense',
      Soleil:positive?'priorités plus claires et bonne capacité à structurer la journée':difficult?'pression, fatigue de concentration ou journée trop chargée':'priorité du jour plus visible',
      Lune:positive?'rythme plus souple et meilleure écoute de ses besoins':difficult?'fatigue passagère, humeur changeante ou besoin de ralentir':'variation de rythme et de récupération'
    },
    projects:{
      Mercure:positive?'contact, message, réunion, réseau ou idée de projet qui avance':difficult?'malentendu, délai ou information à revoir dans un projet':'échange ou coordination de projet à clarifier',
      Venus:positive?'soutien, rencontre utile, accord ou collaboration agréable':difficult?'attente de validation ou compromis à revoir avec un groupe':'relation ou accord autour d’un projet',
      Mars:positive?'initiative, relance ou décision qui fait avancer le projet':difficult?'conflit de priorité, impatience ou effort mal coordonné':'action ou tension dans un projet',
      Soleil:positive?'visibilité, décision ou étape claire pour un objectif':difficult?'pression de résultat ou besoin de redéfinir une priorité':'mise au premier plan d’un projet',
      Lune:positive?'retour, soutien ou interaction utile avec un groupe/réseau':difficult?'réaction changeante d’un groupe ou petit imprévu':'ambiance ponctuelle autour d’un projet/réseau'
    },
    spiritual:{
      Mercure:positive?'prise de recul, écriture, réflexion ou conversation qui clarifie une décision':difficult?'rumination, hésitation ou information difficile à intégrer':'réflexion intérieure à clarifier',
      Venus:positive?'moment plus doux, créatif ou propice à retrouver ce qui fait du bien':difficult?'idéalisation ou difficulté à distinguer envie et besoin réel':'besoin de rééquilibrer ses priorités',
      Mars:positive?'décision concrète après une période d’hésitation':difficult?'tension intérieure, impatience ou besoin de ne pas agir trop vite':'besoin d’agir après une réflexion intérieure',
      Soleil:positive?'priorité ou intention plus claire, décision alignée avec ce qui compte':difficult?'questionnement sur une priorité ou un choix de direction':'mise au premier plan d’une question de sens',
      Lune:positive?'intuition plus lisible ou besoin de calme utile pour décider':difficult?'hypersensibilité ou besoin de recul avant de conclure':'climat intérieur plus sensible'
    }
  };
  const bucket=D[domain]||D.projects;
  return bucket[source]||'activation ponctuelle du domaine à observer concrètement dans la journée';
}

// ============================================================
// V91 — PRÉVISION DU JOUR : PLANÈTES NATALES PERSONNELLES EN COUCHE SECONDAIRE
// L'ancien moteur quotidien semblait souvent plus « parlant » parce qu'il touchait
// davantage de points personnels. On réintroduit ici uniquement la partie utile :
// un transit rapide vers Soleil/Lune/Mercure/Vénus/Mars natal peut décrire un fait
// quotidien concret SI cette planète natale se trouve dans une maison réellement
// liée au domaine demandé. Cela ne crée jamais un grand événement ni un domaine.
// ============================================================
function apDailyPersonalTargetsV91(posN,houses,keys){
  const planetFactor={Soleil:.66,Lune:.60,Mercure:.58,Venus:.62,Mars:.62};
  const out=[];
  for(const p of Object.keys(planetFactor)){
    const deg=Number(posN&&posN[p]);
    if(!Number.isFinite(deg))continue;
    const h=prevHouseNumberFromCuspsV88(deg,houses);
    if(!h)continue;
    let best=null;
    for(const [domain,factor] of prevDomainsForTargetV51('H'+h)){
      if(keys.includes(domain)&&(!best||factor>best.factor))best={domain,factor};
    }
    if(!best)continue;
    out.push({target:'N'+p,deg,domain:best.domain,factor:Math.min(.72,best.factor*planetFactor[p]),personal:true,natalPlanet:p,natalHouse:h});
  }
  return out;
}

function apDailyDedupeTargetsV91(targets){
  const out=[];
  for(const t of targets||[]){
    const old=out.find(x=>x.domain===t.domain&&Math.abs((((Number(x.deg)-Number(t.deg)+540)%360)-180))<.02);
    if(!old)out.push(t);
    else if(Number(t.factor||0)>Number(old.factor||0))Object.assign(old,t);
  }
  return out;
}

function apDailyMicroDomainV84(jdJour,posN,AS,MC,dom,posCache){
  const keys=apDomainKeysForSelectionV76(dom);
  if(!keys.length)return {hasSignal:false,signals:[],bestScore:0,worstScore:0,bestHour:12,worstHour:12,dominantScore:0};
  const houses=prevHouseCuspsV80(AS,MC,USER?.jd,USER?.lat,USER?.lon), rulers=prevHouseRulerTargetsV80(posN,AS,MC,USER?.jd,USER?.lat,USER?.lon);
  const natal={...posN,AS,MC,IC:houses.H4,DS:houses.H7,H2:houses.H2,H3:houses.H3,H5:houses.H5,H6:houses.H6,H8:houses.H8,H9:houses.H9,H11:houses.H11,H12:houses.H12,...rulers};
  const possible=['MC','IC','DS','H2','H3','H5','H6','H8','H9','H11','H12',...Object.keys(rulers)];
  let targets=[];
  for(const target of possible){
    let best=null;
    for(const [domain,factor] of prevDomainsForTargetV51(target)){
      if(keys.includes(domain)&&(!best||factor>best.factor))best={domain,factor};
    }
    if(best&&Number.isFinite(Number(natal[target])))targets.push({target,deg:Number(natal[target]),domain:best.domain,factor:best.factor,personal:false});
  }
  // Couche quotidienne secondaire : planètes natales personnelles situées dans
  // une maison du domaine. Elles enrichissent les manifestations concrètes mais
  // restent moins pondérées que cuspides/angles/maîtres de maison.
  targets.push(...apDailyPersonalTargetsV91(posN,houses,keys));
  targets=apDailyDedupeTargetsV91(targets);
  if(!targets.length)return {hasSignal:false,signals:[],bestScore:0,worstScore:0,bestHour:12,worstHour:12,dominantScore:0};

  const sources=['Lune','Mercure','Venus','Mars','Soleil'];
  const orb={Lune:1.35,Mercure:.70,Venus:.75,Mars:.72,Soleil:.78};
  const base={Lune:.70,Mercure:1.00,Venus:1.10,Mars:1.15,Soleil:.90};
  const aspW={0:1,60:.82,90:.95,120:.88,180:1};
  const raw=[]; const posBy=Array(24).fill(0),negBy=Array(24).fill(0),mixBy=Array(24).fill(0);
  for(let h=0;h<24;h++){
    let t={}; try{t=(posCache&&posCache[h])?posCache[h]:calcPos(jdJour+h/24);}catch(e){continue;}
    for(const source of sources){
      if(t[source]===undefined)continue;
      for(const tg of targets){
        const a=ecartAspectExact(t[source],tg.deg,[0,60,90,120,180]);
        if(!a||a.ecart>orb[source])continue;
        const pol=apDailyPolarityV84(source,a.aspect);
        const closeness=Math.max(.25,1-(a.ecart/orb[source])*.72);
        const strength=base[source]*tg.factor*(aspW[a.aspect]||.8)*closeness;
        if(pol==='positive')posBy[h]+=strength;
        else if(pol==='difficile')negBy[h]+=strength;
        else mixBy[h]+=strength;
        raw.push({source,target:tg.target,domain:tg.domain,aspect:a.aspect,ecart:a.ecart,pol,heure:h,importance:strength+(pol==='mixte'?.12:0),hint:apDailyHintV84(tg.domain,source,pol),personal:!!tg.personal,natalPlanet:tg.natalPlanet||null,natalHouse:tg.natalHouse||null});
      }
    }
  }
  const uniq=new Map();
  for(const s of raw){
    const k=[s.source,s.target,s.domain,s.aspect].join('|');
    const old=uniq.get(k);
    if(!old||s.ecart<old.ecart)uniq.set(k,s);
  }
  const signals=[...uniq.values()].sort((a,b)=>b.importance-a.importance||a.ecart-b.ecart).slice(0,10);
  const argMax=a=>a.reduce((bi,v,i)=>v>a[bi]?i:bi,0), argMaxAbs=a=>a.reduce((bi,v,i)=>Math.abs(v)>Math.abs(a[bi])?i:bi,0);
  const bestHour=argMax(posBy), worstHour=argMax(negBy);
  const bestScore=posBy[bestHour], worstScore=-negBy[worstHour];
  const totalPos=posBy.reduce((a,b)=>a+b,0),totalNeg=negBy.reduce((a,b)=>a+b,0),totalMix=mixBy.reduce((a,b)=>a+b,0);
  let dominantScore=(totalPos-totalNeg)/Math.max(1,Math.sqrt(24));
  if(Math.abs(dominantScore)<.15&&totalMix>0)dominantScore=0;
  return {hasSignal:signals.length>0,signals,bestScore,worstScore,bestHour,worstHour,dominantScore,totalMix,targets};
}

function apDailyMicroAllV84(jdJour,posN,AS,MC,posCache){
  const sels=['travail','finances','amour','famille','voyage','sante','spirituel'];
  const all=[],parts=[];
  for(const dom of sels){
    const r=apDailyMicroDomainV84(jdJour,posN,AS,MC,dom,posCache);parts.push({dom,r});
    for(const s of (r.signals||[]))all.push({...s,selection:dom});
  }
  const uniq=new Map();
  for(const s of all){
    const k=[s.source,s.target,s.domain,s.aspect,s.heure].join('|');
    const old=uniq.get(k); if(!old||s.importance>old.importance)uniq.set(k,s);
  }
  const signals=[...uniq.values()].sort((a,b)=>b.importance-a.importance||a.ecart-b.ecart).slice(0,12);
  const best=parts.reduce((a,b)=>Number(b.r?.bestScore||0)>Number(a.r?.bestScore||0)?b:a,{dom:'',r:{bestScore:0,bestHour:12}});
  const worst=parts.reduce((a,b)=>Number(b.r?.worstScore||0)<Number(a.r?.worstScore||0)?b:a,{dom:'',r:{worstScore:0,worstHour:12}});
  const dominant=parts.reduce((s,x)=>s+Number(x.r?.dominantScore||0),0)/Math.max(1,parts.length);
  return {hasSignal:signals.length>0,signals,bestScore:Number(best.r.bestScore||0),worstScore:Number(worst.r.worstScore||0),bestHour:Number(best.r.bestHour||12),worstHour:Number(worst.r.worstHour||12),dominantScore:dominant,bestDomain:best.dom,worstDomain:worst.dom};
}


// ============================================================
// V86 — HIÉRARCHIE DES ÉVÉNEMENTS D'UNE JOURNÉE
// Une prévision quotidienne ne doit pas confondre :
// 1) cycle de fond actif, 2) déclencheur concret du jour, 3) simple micro-climat.
// Un événement principal exige soit un pic exact d'une technique de fond,
// soit un déclencheur rapide qui rejoint une vraie ancre déjà activée,
// soit plusieurs déclencheurs rapides indépendants convergeant sur le même sujet.
// La Lune seule ne suffit jamais à fabriquer un « événement important ».
// ============================================================
function apJDForLocalHourV86(jdJour,hour){
  try{
    const d=jdVersDate(jdJour);
    const pad=n=>String(n).padStart(2,'0');
    const ds=`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
    const hs=`${pad(Math.max(0,Math.min(23,Math.floor(hour))))}:00`;
    const u=convUTC(ds,hs,(USER&&USER.tz)||'Europe/Paris');
    return julianDay(u.y,u.m,u.d,u.h);
  }catch(e){return jdJour+Number(hour||0)/24;}
}

function apDailyCoreExactV86(row){
  if(!row||!(row.signatures||[]).length)return false;
  const rootsOK=new Set(['transit-pluton','transit-uranus','transit-saturne','transit-neptune','transit-jupiter','progression','arc-solaire','eclipse','noeuds']);
  return (row.signatures||[]).some(s=>{
    if(!s.anchor||!s.core)return false;
    const root=prevTechniqueRootV80(s.famille);
    if(!rootsOK.has(root))return false;
    const m=String(s.texte||'').match(/(?:écart\s*)?([0-9]+(?:\.[0-9]+)?)°\)?\s*$/i);
    const e=m?Number(m[1]):999;
    const lim=(root==='eclipse'||root==='noeuds')?.35:.22;
    return Number.isFinite(e)&&e<=lim;
  });
}

function apDailySignalExactBonusV86(s){
  if(!s)return 0;
  const lim=s.source==='Lune'?.45:.24;
  return Number(s.ecart)<=lim?.32:0;
}

function apDailyClustersV86(signals,row){
  const u=(signals||[]).slice().sort((a,b)=>a.heure-b.heure||b.importance-a.importance);
  const anchorTargets=new Set((row&&row.signatures||[]).filter(x=>x.anchor).map(x=>String(x.target||'')));
  const clusters=[];
  for(const s of u){
    let g=clusters.find(x=>x.domain===s.domain&&x.target===s.target&&Math.abs(x.center-s.heure)<=2);
    if(!g){g={domain:s.domain,target:s.target,items:[],center:s.heure};clusters.push(g);}
    g.items.push(s);
    g.center=g.items.reduce((a,b)=>a+Number(b.heure||0),0)/g.items.length;
  }
  return clusters.map(g=>{
    const sources=[...new Set(g.items.map(x=>x.source))];
    const nonMoon=sources.filter(x=>x!=='Lune');
    const pos=g.items.filter(x=>x.pol==='positive').reduce((a,b)=>a+Number(b.importance||0),0);
    const neg=g.items.filter(x=>x.pol==='difficile').reduce((a,b)=>a+Number(b.importance||0),0);
    const mix=g.items.filter(x=>x.pol==='mixte').reduce((a,b)=>a+Number(b.importance||0),0);
    const best=[...g.items].sort((a,b)=>(Number(b.importance||0)+apDailySignalExactBonusV86(b))-(Number(a.importance||0)+apDailySignalExactBonusV86(a)))[0];
    const matchesBackground=!!row&&anchorTargets.has(String(g.target||''));
    const diversity=Math.max(0,sources.length-1)*.42;
    const exact=g.items.reduce((a,b)=>a+apDailySignalExactBonusV86(b),0);
    const background=matchesBackground?(row.niveau==='exceptionnel'?2.0:row.niveau==='fort'?1.45:row.niveau==='marque'?.85:.35):0;
    let rank=Math.max(pos,neg)+mix*.35+diversity+exact+background;
    if(!nonMoon.length)rank=Math.min(rank,.95); // Lune seule = ambiance, jamais événement principal.
    const pol=pos>=neg+.35?'positive':neg>=pos+.35?'difficile':'mixte';
    return {...g,sources,nonMoon,pol,best,matchesBackground,rank,hints:[...new Set(g.items.map(x=>x.hint).filter(Boolean))]};
  }).sort((a,b)=>b.rank-a.rank);
}

function apDailyEventProfileV86(r,dom,analyseGenerale){
  const allRows=(r.exceptionnelsDomaines||[]).filter(x=>x.niveau!=='faible');
  const signals=(r.microDomaine&&r.microDomaine.signals)||[];
  const domains=new Set();
  if(analyseGenerale){allRows.forEach(x=>domains.add(x.domain));signals.forEach(x=>domains.add(x.domain));}
  else apDomainKeysForSelectionV76(dom).forEach(x=>domains.add(x));
  const events=[];
  for(const domain of domains){
    const row=(analyseGenerale?allRows.filter(x=>x.domain===domain):((r.domainRow&&r.domainRow.domain===domain)?[r.domainRow]:allRows.filter(x=>x.domain===domain)))
      .sort((a,b)=>Number(b.force||0)-Number(a.force||0))[0]||null;
    const ds=signals.filter(x=>x.domain===domain);
    const clusters=apDailyClustersV86(ds,row);
    const best=clusters[0]||null;
    const exactCore=apDailyCoreExactV86(row);
    const strongBg=!!row&&(row.niveau==='fort'||row.niveau==='exceptionnel');
    const markedBg=!!row&&row.niveau==='marque';
    const convergentFast=!!best&&best.sources.length>=2&&best.nonMoon.length>=1&&best.rank>=1.35;
    const triggeredBg=!!best&&best.matchesBackground&&best.nonMoon.length>=1;
    let level='calme';
    if(strongBg&&(exactCore||triggeredBg))level='majeur';
    else if((markedBg&&(exactCore||triggeredBg))||convergentFast)level='marquant';
    else if(best&&best.nonMoon.length>=1&&best.rank>=.75)level='ponctuel';
    else if(strongBg||markedBg)level='fond';
    const baseRank=(level==='majeur'?7:level==='marquant'?5:level==='ponctuel'?2.5:level==='fond'?1.5:0)+(best?best.rank:0)+(row?Math.min(2,Number(row.force||0)*.2):0);
    if(level!=='calme')events.push({domain,row,best,clusters,level,rank:baseRank,exactCore});
  }
  events.sort((a,b)=>b.rank-a.rank);
  const principal=events[0]||null;
  const windows=[];
  for(const ev of events){
    for(const c of ev.clusters||[]){
      if(!c.best)continue;
      const hour=Math.round(c.center);
      if(windows.some(w=>w.domain===ev.domain&&Math.abs(w.hour-hour)<3))continue;
      windows.push({domain:ev.domain,hour,pol:c.pol,rank:c.rank,hint:c.best.hint,sources:c.sources,target:c.target,level:ev.level,matchesBackground:c.matchesBackground});
    }
  }
  windows.sort((a,b)=>b.rank-a.rank);
  return {principal,events:events.slice(0,3),windows:windows.slice(0,3),hasImportant:!!principal&&(principal.level==='majeur'||principal.level==='marquant')};
}

// ============================================================
// V92 — HOROSCOPE QUOTIDIEN : COUCHE DE VIE COURANTE
// Le quotidien ne doit pas être traité comme une recherche de « grand événement ».
// Cette couche conserve les petits faits pertinents : humeur, échanges, démarches,
// décisions, rendez-vous, organisation, dépenses, déplacements, rythme et contacts.
// Un signal lunaire isolé peut donc décrire une ambiance ou un moment, sans jamais
// être promu en tournant de vie. Les grands cycles restent une couche séparée.
// ============================================================
function apDailyLunarFocusV92(jdJour,posN,AS,MC,dom,analyseGenerale,posCache){
  try{
    const houses=prevHouseCuspsV80(AS,MC,USER?.jd,USER?.lat,USER?.lon);
    const keys=analyseGenerale?null:new Set(apDomainKeysForSelectionV76(dom));
    const samples=[];
    for(const hour of [6,12,18]){
      const p=(posCache&&posCache[hour])?posCache[hour]:calcPos(apJDForLocalHourV86(jdJour,hour));
      const moon=Number(p&&p.Lune); if(!Number.isFinite(moon))continue;
      const h=prevHouseNumberFromCuspsV88(moon,houses); if(!h)continue;
      const domains=(prevDomainsForTargetV51('H'+h)||[]).map(x=>x[0]);
      if(!analyseGenerale&&!domains.some(d=>keys.has(d)))continue;
      samples.push({hour,house:h,domains});
    }
    if(!samples.length)return null;
    const labels={1:'initiative personnelle, présence et rythme propre',2:'argent, achats, ressources et sécurité matérielle',3:'messages, appels, démarches et petits déplacements',4:'foyer, famille et vie privée',5:'plaisirs, créativité, enfants ou projets personnels',6:'travail concret, tâches, organisation et rythme',7:'relations, échanges à deux et réactions des autres',8:'argent partagé, engagements, sujets sensibles ou à régler',9:'déplacements plus larges, études, démarches ou ouverture',10:'activité, visibilité, responsabilités et décisions',11:'amis, réseau, projets et contacts',12:'repos, retrait, récupération et choses à terminer'};
    const first=samples[0], last=samples[samples.length-1];
    const changes=first.house!==last.house;
    return {samples,changes,text:changes
      ? `La Lune déplace le centre d'attention de ${labels[first.house]||('maison '+first.house)} vers ${labels[last.house]||('maison '+last.house)} au fil de la journée.`
      : `La Lune met surtout l'accent sur ${labels[first.house]||('la maison '+first.house)} aujourd'hui.`};
  }catch(e){return null;}
}

function apDailyLifeProfileV92(r,dom,analyseGenerale,lunarFocus){
  const micro=r&&r.microDomaine;
  const signals=(micro&&micro.signals?micro.signals:[]).slice().sort((a,b)=>Number(b.importance||0)-Number(a.importance||0)||Number(a.ecart||9)-Number(b.ecart||9));
  const moments=[];
  const seenHints=new Set();
  for(const s of signals){
    const hint=String(s.hint||'').trim(); if(!hint)continue;
    const hk=hint.toLowerCase().replace(/[^a-zà-ÿ0-9]+/g,' ').trim();
    if(seenHints.has(hk))continue;
    if(moments.some(m=>m.source===s.source&&Math.abs(Number(m.hour)-Number(s.heure))<3))continue;
    seenHints.add(hk);
    const imp=Number(s.importance||0);
    let intensity=imp>=1.15?'accentué':imp>=.72?'notable':'léger';
    if(s.source==='Lune'&&intensity==='accentué')intensity='notable';
    moments.push({hour:Number(s.heure||12),source:s.source,domain:s.domain,pol:s.pol,hint,intensity,importance:imp,personal:!!s.personal});
    if(moments.length>=5)break;
  }
  const pos=signals.filter(s=>s.pol==='positive').reduce((a,b)=>a+Number(b.importance||0),0);
  const neg=signals.filter(s=>s.pol==='difficile').reduce((a,b)=>a+Number(b.importance||0),0);
  const mix=signals.filter(s=>s.pol==='mixte').reduce((a,b)=>a+Number(b.importance||0),0);
  let tone='équilibré / variable';
  if(pos>neg+Math.max(.35,(pos+neg+mix)*.12))tone='plutôt fluide';
  else if(neg>pos+Math.max(.35,(pos+neg+mix)*.12))tone='plus exigeant';
  else if(mix>.6)tone='actif mais contrasté';
  return {tone,moments,lunarFocus,hasEveryday:moments.length>0||!!lunarFocus};
}


// ============================================================
// V85 — MICRO-CHRONOLOGIE SEMAINE / MOIS
// La prévision quotidienne V84 reste inchangée. Pour 7 à 30 jours, on calcule
// aussi les activations rapides des VRAIES ancres sectorielles afin d'éviter les
// prévisions vides/vagues quand aucun « grand tournant » n'est présent.
// Ces activations ne deviennent jamais des événements majeurs : elles décrivent
// seulement des jours/périodes concrètement plus actifs.
// ============================================================
function apDailyMicroAllFastV85(jdJour,posN,AS,MC,posCache){
  const selections=['travail','finances','amour','famille','voyage','sante','spirituel'];
  const allowed=new Set(selections.flatMap(apDomainKeysForSelectionV76));
  const houses=prevHouseCuspsV80(AS,MC,USER?.jd,USER?.lat,USER?.lon), rulers=prevHouseRulerTargetsV80(posN,AS,MC,USER?.jd,USER?.lat,USER?.lon);
  const natal={...posN,AS,MC,IC:houses.H4,DS:houses.H7,H2:houses.H2,H3:houses.H3,H5:houses.H5,H6:houses.H6,H8:houses.H8,H9:houses.H9,H11:houses.H11,H12:houses.H12,...rulers};
  const possible=['MC','IC','DS','H2','H3','H5','H6','H8','H9','H11','H12',...Object.keys(rulers)];
  const targets=[];
  for(const target of possible){
    for(const [domain,factor] of prevDomainsForTargetV51(target)){
      if(allowed.has(domain)&&Number.isFinite(Number(natal[target]))) targets.push({target,deg:Number(natal[target]),domain,factor});
    }
  }
  if(!targets.length)return {hasSignal:false,signals:[],bestScore:0,worstScore:0,bestHour:12,worstHour:12,dominantScore:0};
  const sources=['Lune','Mercure','Venus','Mars','Soleil'];
  const orb={Lune:1.35,Mercure:.70,Venus:.75,Mars:.72,Soleil:.78};
  const base={Lune:.70,Mercure:1.00,Venus:1.10,Mars:1.15,Soleil:.90};
  const aspW={0:1,60:.82,90:.95,120:.88,180:1};
  const raw=[]; const posBy=Array(24).fill(0),negBy=Array(24).fill(0),mixBy=Array(24).fill(0);
  for(let h=0;h<24;h++){
    let t={}; try{t=(posCache&&posCache[h])?posCache[h]:calcPos(jdJour+h/24);}catch(e){continue;}
    for(const source of sources){
      if(t[source]===undefined)continue;
      for(const tg of targets){
        const a=ecartAspectExact(t[source],tg.deg,[0,60,90,120,180]);
        if(!a||a.ecart>orb[source])continue;
        const pol=apDailyPolarityV84(source,a.aspect);
        const closeness=Math.max(.25,1-(a.ecart/orb[source])*.72);
        const strength=base[source]*tg.factor*(aspW[a.aspect]||.8)*closeness;
        if(pol==='positive')posBy[h]+=strength; else if(pol==='difficile')negBy[h]+=strength; else mixBy[h]+=strength;
        raw.push({source,target:tg.target,domain:tg.domain,aspect:a.aspect,ecart:a.ecart,pol,heure:h,importance:strength+(pol==='mixte'?.12:0),hint:apDailyHintV84(tg.domain,source,pol)});
      }
    }
  }
  const uniq=new Map();
  for(const s of raw){
    const k=[s.source,s.target,s.domain,s.aspect].join('|');
    const old=uniq.get(k); if(!old||s.ecart<old.ecart)uniq.set(k,s);
  }
  const signals=[...uniq.values()].sort((a,b)=>b.importance-a.importance||a.ecart-b.ecart).slice(0,16);
  const argMax=a=>a.reduce((bi,v,i)=>v>a[bi]?i:bi,0);
  const bestHour=argMax(posBy),worstHour=argMax(negBy);
  const totalPos=posBy.reduce((a,b)=>a+b,0),totalNeg=negBy.reduce((a,b)=>a+b,0),totalMix=mixBy.reduce((a,b)=>a+b,0);
  let dominantScore=(totalPos-totalNeg)/Math.max(1,Math.sqrt(24)); if(Math.abs(dominantScore)<.15&&totalMix>0)dominantScore=0;
  return {hasSignal:signals.length>0,signals,bestScore:posBy[bestHour],worstScore:-negBy[worstHour],bestHour,worstHour,dominantScore,totalMix,targets};
}

function apPeriodMicroGroupsV85(resultats,nbJours){
  const rows=[];
  for(const r of resultats){
    const m=r.microDomaine;
    if(!m||!m.hasSignal||!(m.signals||[]).length)continue;
    for(const s of m.signals){
      const sourceBonus=s.source==='Lune'?-.18:(s.source==='Mars'||s.source==='Venus'||s.source==='Mercure'?.15:0);
      rows.push({date:r.date,source:s.source,target:s.target,domain:s.domain,aspect:s.aspect,pol:s.pol,heure:s.heure,hint:s.hint,force:(s.importance||0)+sourceBonus,ecart:s.ecart});
    }
  }
  rows.sort((a,b)=>a.date-b.date||b.force-a.force);
  const gapMax=nbJours<=7?1:3;
  const groups=[];
  for(const x of rows){
    const key=[x.domain,x.target,x.pol].join('|');
    let g=[...groups].reverse().find(q=>q.key===key&&(x.date-q.fin)/86400000<=gapMax);
    if(!g){g={key,domain:x.domain,pol:x.pol,debut:x.date,fin:x.date,peak:x,force:x.force,sources:new Set([x.source]),hints:new Set([x.hint])};groups.push(g);}
    else{
      g.fin=x.date; g.sources.add(x.source); g.hints.add(x.hint);
      if(x.force>g.force){g.force=x.force;g.peak=x;}
    }
  }
  // Évite que la Lune seule remplisse la période si des déclencheurs plus structurants existent.
  const scored=groups.map(g=>({...g,rank:g.force+([...g.sources].some(s=>s!=='Lune')?.25:-.15)})).sort((a,b)=>b.rank-a.rank);
  const max=nbJours<=7?5:7;
  const kept=[];
  for(const g of scored){
    const duplicate=kept.some(k=>k.domain===g.domain&&k.pol===g.pol&&k.peak.hint===g.peak.hint&&Math.abs((g.debut-k.debut)/86400000)<=2);
    if(!duplicate)kept.push(g);
    if(kept.length>=max)break;
  }
  return kept.sort((a,b)=>a.debut-b.debut);
}

function apMarkedPeriodGroupsV85(resultats,dom,analyseGenerale,nbJours){
  const keys=analyseGenerale?null:apDomainKeysForSelectionV76(dom);
  const rows=[];
  for(const r of resultats){
    for(const e of (r.exceptionnelsDomaines||[])){
      if(e.niveau==='faible')continue;
      if(keys&&!keys.includes(e.domain))continue;
      rows.push({date:r.date,...e});
    }
  }
  rows.sort((a,b)=>a.date-b.date||b.force-a.force);
  const gapMax=nbJours<=7?2:nbJours<=31?6:nbJours<=100?15:35;
  const groups=[];
  for(const x of rows){
    const root=(x.anchorFamilies&&x.anchorFamilies[0])||(x.coreFamilies&&x.coreFamilies[0])||(x.familles&&x.familles[0])||'cycle';
    const key=[x.domain,x.polarite,root].join('|');
    let g=[...groups].reverse().find(q=>q.key===key&&(x.date-q.fin)/86400000<=gapMax);
    if(!g){g={key,domain:x.domain,label:x.label,polarite:x.polarite,niveau:x.niveau,debut:x.date,fin:x.date,peak:x,force:x.force,familles:new Set(x.familles||[]),scenarios:new Set(x.scenarios||[])};groups.push(g);}
    else{
      g.fin=x.date;(x.familles||[]).forEach(f=>g.familles.add(f));(x.scenarios||[]).forEach(s=>g.scenarios.add(s));
      if(x.force>g.force){g.force=x.force;g.peak=x;g.label=x.label;g.niveau=x.niveau;}
      if(x.niveau==='exceptionnel')g.niveau='exceptionnel'; else if(x.niveau==='fort'&&g.niveau==='marque')g.niveau='fort';
    }
  }
  const max=nbJours<=7?4:nbJours<=31?6:nbJours<=100?8:10;
  return groups.sort((a,b)=>b.force-a.force).slice(0,max).sort((a,b)=>a.debut-b.debut);
}

async function scannerJours(jdD,nb,posN,AS,MC,dom,onProg){
  const res=[];
  const jdNatal = USER ? USER.jd : jdD;
  const analyseGenerale = dom==='general'||dom==='tous';
  for(let j=0;j<nb;j++){
    const jdJ=jdD+j, date=jdVersDate(jdJ);
    const anneeVie = calcAnneeVieExacte(jdNatal, jdJ);
    // V89 — les prévisions importantes ne sont plus classées par l'ancien score générique.
    // On calcule les 24 positions uniquement pour le timing fin. Le classement provient
    // ensuite de V51/V82 (preuves de domaine) + micro-déclencheurs sectoriels réels.
    let maxS=0,maxH=12,minS=0,minH=12;
    const rawPosCache=Array(24);
    for(let h=0;h<24;h++){
      try { rawPosCache[h]=calcPos(apJDForLocalHourV86(jdJ,h)); } catch(e) {}
    }
    let declencheurs=[];
    let convergence=null;

    // V76 : on calcule tous les domaines objectivement, puis on filtre seulement après.
    let exceptionnelsDomaines=[];
    try{exceptionnelsDomaines=analyserExceptionnelsTousDomainesV51(jdJ,posN,AS,MC,jdNatal,'general');}catch(e){exceptionnelsDomaines=[];}

    // V85 — timing fin pour le jour + micro-chronologie pour semaine/mois.
    // Pour 7/30 jours, cette couche est conservée comme INFORMATION DE TIMING :
    // elle ne modifie jamais le niveau « grand événement » du domaine.
    let microDomaine=null;
    if(nb<=31){
      try{
        if(nb===1) microDomaine=analyseGenerale?apDailyMicroAllV84(jdJ,posN,AS,MC,rawPosCache):apDailyMicroDomainV84(jdJ,posN,AS,MC,dom,rawPosCache);
        else microDomaine=analyseGenerale?apDailyMicroAllFastV85(jdJ,posN,AS,MC,rawPosCache):apDailyMicroDomainV84(jdJ,posN,AS,MC,dom,rawPosCache);
      }catch(e){microDomaine=null;}
    }

    let domainRow=null;
    let critique=false, positifExceptionnel=false, scoreDominant=0;
    if(!analyseGenerale){
      domainRow=apBestDomainRowV76(exceptionnelsDomaines,dom);
      const microActif=nb===1&&microDomaine&&microDomaine.hasSignal;
      if(domainRow){
        const signed=apSignedDomainScoreV76(domainRow);
        scoreDominant=signed;
        if(microActif){
          // Le cycle de fond garde la priorité ; le micro-climat précise les heures.
          maxH=microDomaine.bestHour; minH=microDomaine.worstHour;
          maxS=Math.max(microDomaine.bestScore, signed>0?Math.min(4,signed):0);
          minS=Math.min(microDomaine.worstScore, signed<0?Math.max(-4,signed):0);
          if(Math.abs(microDomaine.dominantScore)>Math.abs(scoreDominant)&&domainRow.niveau==='faible')scoreDominant=microDomaine.dominantScore;
        }else if(domainRow.polarite==='positive'){
          maxS=Math.max(.1,signed); minS=0;
        }else if(domainRow.polarite==='difficile'){
          maxS=0; minS=Math.min(-.1,signed);
        }else{
          // Un signal mixte est important mais ne doit pas être déguisé en bon ou mauvais jour.
          maxS=0; minS=0; scoreDominant=0;
        }
        convergence=apConvergenceFromRowV76(domainRow,dom,date);
        critique=(domainRow.niveau==='fort'||domainRow.niveau==='exceptionnel')&&(domainRow.polarite==='difficile'||domainRow.polarite==='mixte');
        positifExceptionnel=(domainRow.niveau==='fort'||domainRow.niveau==='exceptionnel')&&(domainRow.polarite==='positive'||domainRow.polarite==='mixte');
      }else if(microActif){
        // Une activation rapide d'une vraie ancre décrit le climat concret du JOUR,
        // mais reste volontairement distincte d'un tournant majeur de vie.
        maxH=microDomaine.bestHour; minH=microDomaine.worstHour;
        maxS=microDomaine.bestScore; minS=microDomaine.worstScore;
        scoreDominant=microDomaine.dominantScore;
        convergence={niveau:'faible',familles:[],poids:0,signatures:[],impact:impactConcretCible(null,dom,date)};
      }else{
        // Aucun ancrage propre au domaine : aucun événement spécialisé n'est fabriqué.
        maxS=0; minS=0; scoreDominant=0;
        convergence={niveau:'faible',familles:[],poids:0,signatures:[],impact:impactConcretCible(null,dom,date)};
      }
    }else{
      const activeRows=exceptionnelsDomaines.filter(e=>e.niveau!=='faible').sort((a,b)=>b.force-a.force);
      const exceptionnelsForts=activeRows.filter(e=>e.niveau==='fort'||e.niveau==='exceptionnel');
      const negExceptionnel=exceptionnelsForts.some(e=>e.polarite==='difficile'||e.polarite==='mixte');
      const posExceptionnel=exceptionnelsForts.some(e=>e.polarite==='positive'||e.polarite==='mixte');
      critique=negExceptionnel; positifExceptionnel=posExceptionnel;

      const posRows=activeRows.filter(e=>e.polarite==='positive').sort((a,b)=>b.force-a.force);
      const negRows=activeRows.filter(e=>e.polarite==='difficile').sort((a,b)=>b.force-a.force);
      if(posRows.length)maxS=Math.max(.1,apSignedDomainScoreV76(posRows[0]));
      if(negRows.length)minS=Math.min(-.1,apSignedDomainScoreV76(negRows[0]));

      // Sur 1 à 30 jours, une journée sans grand cycle peut quand même comporter une
      // activation concrète. Elle est classée uniquement à partir des ancres sectorielles
      // du micro-moteur, jamais par un aspect générique sans domaine.
      if(microDomaine&&microDomaine.hasSignal){
        maxH=Number(microDomaine.bestHour||12);minH=Number(microDomaine.worstHour||12);
        maxS=Math.max(maxS,Math.min(3.6,Number(microDomaine.bestScore||0)));
        minS=Math.min(minS,Math.max(-3.6,Number(microDomaine.worstScore||0)));
      }
      const strongest=activeRows[0]||null;
      convergence=strongest?apConvergenceFromRowV76(strongest,'general',date):{niveau:'faible',familles:[],poids:0,signatures:[],impact:impactConcretCible(null,'general',date)};
      scoreDominant=(Math.abs(minS)>Math.abs(maxS)?minS:maxS);
      if(strongest&&strongest.polarite==='mixte'&&Math.abs(scoreDominant)<.1)scoreDominant=0;
    }

    let dailyEventProfile=null,dailyLunarFocus=null,dailyLifeProfile=null;
    if(nb===1){
      try{dailyEventProfile=apDailyEventProfileV86({date,exceptionnelsDomaines,domainRow,microDomaine},dom,analyseGenerale);}catch(e){dailyEventProfile=null;}
      try{dailyLunarFocus=apDailyLunarFocusV92(jdJ,posN,AS,MC,dom,analyseGenerale,rawPosCache);}catch(e){dailyLunarFocus=null;}
      try{dailyLifeProfile=apDailyLifeProfileV92({date,exceptionnelsDomaines,domainRow,microDomaine},dom,analyseGenerale,dailyLunarFocus);}catch(e){dailyLifeProfile=null;}
    }
    res.push({date,score:maxS<-900?0:maxS,heure:maxH,scoreMin:minS>900?0:minS,heureMin:minH,scoreDominant,critique,positifExceptionnel,declencheurs,convergence,exceptionnelsDomaines,domainRow,microDomaine,dailyEventProfile,dailyLunarFocus,dailyLifeProfile});
    if(j%5===0){onProg(j/nb);await new Promise(r=>setTimeout(r,0));}
  }
  return res;
}

function scoreLabel(s){
  if(s>=7)return{label:'Excellent',bg:'rgba(42,122,74,0.85)',e:'★★★★★'};
  if(s>=4)return{label:'Très bon',bg:'rgba(58,154,90,0.6)',e:'★★★★☆'};
  if(s>=1)return{label:'Favorable',bg:'rgba(201,168,76,0.4)',e:'★★★☆☆'};
  // V90 — zone neutre symétrique autour de zéro : +1 ouvre le favorable, -1 la vigilance.
  if(s>=-1)return{label:'Neutre',bg:'rgba(58,74,106,0.5)',e:'★★☆☆☆'};
  return{label:'Vigilance',bg:'rgba(122,48,48,0.7)',e:'★☆☆☆☆'};
}

// ============================================================
// V89 — ancien catalogue de déclencheurs génériques supprimé : le timing est fourni par les ancres sectorielles V84/V86.
// ============================================================
function formatRapport(texte){
  texte = texte.replace(/^-{3,}\s*$/gm, '');
  return texte.split('\n').map(l => {
    const t = l.trim();
    if (!t) return '';
    if (t.match(/^#{1,2}\s+/)) return `<span class="s-titre">${t.replace(/^#{1,2}\s+/, '')}</span>`;
    if (t.match(/^\d+\.\s+/))  return `<span class="s-titre">${t.replace(/^\d+\.\s+/, '')}</span>`;
    return `<p>${t}</p>`;
  }).join('');
}

function afficherTop(liste, containerId, titreId, nbJours) {
  const tl = document.getElementById(containerId);
  tl.innerHTML = '';
  if (titreId) document.getElementById(titreId).textContent = nbJours===1 ? 'Meilleures fenêtres' : `Top 5 — ${DOM_LABELS[domP]}`;
  liste.forEach((r,i) => {
    const {e} = scoreLabel(r.score);
    const ds = nbJours===1
      ? `${String(r.heure).padStart(2,'0')}h00 — ${String(Math.min(r.heure+2,23)).padStart(2,'0')}h00`
      : r.date.toLocaleDateString((typeof apLocale==='function'?apLocale():'fr-FR'),{weekday:'long',day:'numeric',month:'long',year:'numeric'});
    const sub = nbJours===1 ? `Score ${r.score.toFixed(1)}` : `Pic à ${String(r.heure).padStart(2,'0')}h00`;
    tl.innerHTML += `<div class="top-item"><div class="top-rang">${i+1}</div><div class="top-infos"><div class="top-date">${ds}</div><div class="top-heure">${sub}</div></div><div class="top-etoiles">${e}</div></div>`;
  });
}

// ============================================================
// PORTRAIT NATAL
// ============================================================
async function genererNatal() {
  if (!USER) return;
  document.getElementById('n-err').style.display='none';
  document.getElementById('n-btn').disabled=true;
  const pw=document.getElementById('n-pw'),pb=document.getElementById('n-pb'),pl=document.getElementById('n-pl');
  pw.style.display='block'; pb.style.width='30%'; pl.textContent='Calcul du thème natal…';

  const SIGNES=['Bélier','Taureau','Gémeaux','Cancer','Lion','Vierge','Balance','Scorpion','Sagittaire','Capricorne','Verseau','Poissons'];
  const fmt=d=>{d=((d%360)+360)%360;const s=Math.floor(d/30),r=d%30,deg=Math.floor(r),min=Math.floor((r-deg)*60);return`${deg}°${String(min).padStart(2,'0')} ${SIGNES[s]}`;};
  const natalList=Object.entries(USER.pos).map(([n,d])=>`${n} : ${fmt(d)}`).join('\n');

  pb.style.width='60%'; pl.textContent='Paquita consulte les astres…';

  const prompt=`Voici les données natales de ${USER.prenom} :
Ascendant : ${fmt(USER.AS)} | MC : ${fmt(USER.MC)}
${natalList}

Données supplémentaires : ${USER.genre==='F'?USER.prenom+' est une femme.':USER.genre==='H'?USER.prenom+' est un homme.':''}

${contexteAnalyseUniversel(new Date(), false)}

Rédige un portrait astrologique en 4 sections (3-5 phrases chacune).
Format STRICT — utilise exactement cette structure, sans rien d'autre :

1. QUI TU ES
[texte]

2. CE QUI TE MOTIVE EN PROFONDEUR
[texte]

3. TON RAPPORT AUX AUTRES
[texte]

4. TES FORCES ET TES DÉFIS
[texte]

RÈGLES ABSOLUES :
- Aucun jargon astrologique. Pas de planètes, degrés, signes, maisons, aspects, conjonctions.
- Pas de titre de document, pas de ligne ---
- Parle directement à ${USER.prenom} (tutoiement). Ton direct, chaleureux, précis.
- Le portrait doit rester valable à l'étape de vie actuelle : aucune carrière, sexualité, couple, parentalité, crédit ou responsabilité adulte attribuée à un bébé/enfant ; aucune activité professionnelle supposée chez un senior.
- Explore la personnalité de façon équilibrée : identité, besoins, rapport aux autres, manière d'agir, sécurité, autonomie, créativité, apprentissages/projets et adaptation au changement selon l'âge. Ne ramène pas automatiquement le portrait à la famille, au couple ou au travail.`;

  try {
    const data = await appelerClaude({feature:'portrait',featureContext:{label:'Portrait natal'},model:'claude-sonnet-4-6',max_tokens:2000,system:'Tu es un astrologue expérimenté. Tu rédiges des portraits personnalisés sans aucun jargon astrologique. Tu adaptes strictement le contenu à l’âge et à l’étape de vie. Tu explores la personnalité sans privilégier famille, couple ou travail par défaut et tu n’inventes aucun rôle de vie incompatible. Ton chaleureux, direct et précis.',messages:[{role:'user',content:prompt}]});
    document.getElementById('n-rapport').innerHTML=formatRapport(texteClaude(data)||'Erreur');
    afficherTableauPlanetes();
    document.getElementById('n-res-titre').textContent=`Portrait de ${USER.prenom}`;
    document.getElementById('n-res-sous').textContent=`${USER.dateRaw} · ${USER.heure} · ${USER.ville}`;
    document.getElementById('n-res').style.display='block';
  } catch(e) { affErr('n-err','Erreur API : '+messageErreurApiIOS(e)); }

  pb.style.width='100%'; setTimeout(()=>pw.style.display='none',1500);
  document.getElementById('n-btn').disabled=false;
}

// ============================================================
// PRÉVISIONS
// ============================================================
// Variables navigation prévisions
let prevNavDateDebut = null;
let prevNavNbJours = 0;
let prevNavPer = null;

async function naviguerPrev(sens) {
  if (!prevNavDateDebut || !prevNavNbJours) return;
  const nouvelleDate = new Date(prevNavDateDebut);
  nouvelleDate.setDate(nouvelleDate.getDate() + sens * prevNavNbJours);
  prevNavDateDebut = nouvelleDate;
  await lancerPrevDepuis(prevNavDateDebut, prevNavNbJours, prevNavPer);
}

async function lancerPrev() {
  if (!USER) return;
  if (!domP) { affErr('p-err','Choisissez un domaine.'); return; }
  if (!perP) { affErr('p-err','Choisissez une période.'); return; }
  if (!PREMIUM && perP !== 'aujourdhui') {
    affErr('p-err', "En accès gratuit, la prévision est disponible uniquement pour aujourd'hui. Les autres périodes sont Premium.");
    return;
  }

  let dateDebut, nbJours;
  if (perP==='jour' || perP==='journee') {
    const djISO=parseDate(document.getElementById('p-date-jour').value);
    if(!djISO){affErr('p-err','Saisissez une date valide.');document.getElementById('p-btn').disabled=false;return;}
    dateDebut=new Date(djISO+'T00:00:00'); nbJours=1;
  } else if (perP==='aujourdhui') {
    dateDebut=new Date(); nbJours=1;
  } else {
    dateDebut = new Date();
    nbJours = perP==='semaine'?7 : perP==='mois'||perP==='1mois'?30 : perP==='trimestre'||perP==='3mois'?90 : perP==='annee'||perP==='1an'?365 : 30;
  }

  // Stocker pour navigation
  prevNavDateDebut = new Date(dateDebut);
  prevNavNbJours = nbJours;
  prevNavPer = perP;

  await lancerPrevDepuis(dateDebut, nbJours, perP);
}

async function lancerPrevDepuis(dateDebut, nbJours, per) {
  document.getElementById('p-err').style.display='none';
  document.getElementById('p-btn').disabled=true;

  // Détecter si on est déjà sur les résultats (navigation) ou sur le formulaire
  const surResultats = document.getElementById('p-res').style.display === 'block';
  let pw, pb, pl;
  if (surResultats) {
    pw = document.getElementById('p-nav-pw');
    pb = document.getElementById('p-nav-pb');
    pl = document.getElementById('p-nav-pl');
    document.getElementById('p-rapport').innerHTML = '<p style="color:var(--texte-doux);text-align:center;padding:1rem">Calcul en cours…</p>';
    const nav = document.getElementById('p-nav');
    if(nav) nav.style.display = 'none';
  } else {
    pw = document.getElementById('p-pw');
    pb = document.getElementById('p-pb');
    pl = document.getElementById('p-pl');
  }
  pw.style.display='block'; pb.style.width='0%';

  const jdD=julianDay(dateDebut.getFullYear(),dateDebut.getMonth()+1,dateDebut.getDate(),0);
  pl.textContent='Calcul heure par heure…';
  const resultats=await scannerJours(jdD,nbJours,USER.pos,USER.AS,USER.MC,domP,pct=>{pb.style.width=Math.round(pct*80)+'%';pl.textContent=`Analyse… ${Math.round(pct*80)}%`;});

  pb.style.width='88%'; pl.textContent='Paquita consulte les astres…';

  // Les meilleures / moins bonnes dates doivent être réellement distinctes.
  // V90 : mêmes plafonds d'affichage dans les deux sens (3 / 3). Une date neutre
  // n'est jamais transformée en favorable ou en vigilance pour remplir la page.
  const analyseGeneraleP=domP==='general'||domP==='tous';
  const espacement = nbJours<=7 ? 1 : nbJours<=31 ? 3 : nbJours<=100 ? 7 : 14;
  const top3=selectionnerMomentsDistincts(
    resultats.map(r=>({...r,score:nbJours===1?r.score:(Number.isFinite(r.scoreDominant)?r.scoreDominant:r.score)})).filter(r=>r.score>0),
    'haut',3,espacement
  );
  const pires3=selectionnerMomentsDistincts(
    resultats.map(r=>({...r,score:Number.isFinite(r.scoreMin)?r.scoreMin:r.score,heure:Number.isFinite(r.heureMin)?r.heureMin:r.heure})).filter(r=>r.score<0),
    'bas',3,espacement
  );
  const scoreMoyen = resultats.reduce((s,r)=>s+(Number.isFinite(r.scoreDominant)?r.scoreDominant:r.score),0)/Math.max(1,resultats.length);
  const preuveFondP = analyseGeneraleP ? resultats.some(r=>(r.exceptionnelsDomaines||[]).some(e=>e.niveau!=='faible')) : resultats.some(r=>r.domainRow);
  const preuveMicroP = nbJours<=31 && resultats.some(r=>r.microDomaine&&r.microDomaine.hasSignal);
  const preuveDomaine = preuveFondP || preuveMicroP;
  const tendance = !preuveDomaine ? 'aucun mouvement suffisamment confirmé dans ce domaine'
    : (!preuveFondP&&preuveMicroP) ? 'pas de grand tournant, mais plusieurs activations concrètes ponctuelles'
    : scoreMoyen > 4 ? 'globalement favorable'
    : scoreMoyen > 1 ? 'plutôt favorable'
    : scoreMoyen > -1 ? 'neutre ou peu marquée'
    : scoreMoyen > -3 ? 'contrastée'
    : 'exigeante';

  const dateFin=new Date(dateDebut); dateFin.setDate(dateDebut.getDate()+nbJours-1);
  const fmtD=d=>d.toLocaleDateString((typeof apLocale==='function'?apLocale():'fr-FR'),{day:'numeric',month:'long',year:'numeric'});
  const fmtL=d=>d.toLocaleDateString((typeof apLocale==='function'?apLocale():'fr-FR'),{weekday:'long',day:'numeric',month:'long'});
  const periodeStr=nbJours===1?`le ${fmtD(dateDebut)}`:`du ${fmtD(dateDebut)} au ${fmtD(dateFin)}`;
  const contexteAge=contexteAnalyseUniversel(dateDebut, !(domP==='general'||domP==='tous'));
  // V51 : regroupement des tournants exceptionnels dans TOUS les domaines.
  const groupesExc=regrouperExceptionnelsDomainesV51(resultats);
  const groupesPertinents=groupesExc.filter(g=>{
    if(analyseGeneraleP)return true;
    return apDomainKeysForSelectionV76(domP).includes(g.domain);
  }).slice(0,7);
  const exceptionnelsTxt=groupesPertinents.map(g=>{
    const periode=(g.debut.toDateString()===g.fin.toDateString())?fmtL(g.debut):`${fmtL(g.debut)} → ${fmtL(g.fin)}`;
    const sens=g.polarite==='positive'?'FAVORABLE':g.polarite==='difficile'?'DIFFICILE':'CONTRASTÉ';
    const scenarios=(g.scenarios||[]).join(' / ');
    return `${periode} — ${g.label} — ${sens} ${g.niveau.toUpperCase()} — force ${g.force.toFixed(1)} — techniques indépendantes : ${[...g.familles].join(', ')} — formes concrètes possibles : ${scenarios}`;
  }).join('\n');

  const topTxt = top3.map(r=>`${fmtL(r.date)} — score ${r.score.toFixed(1)}${nbJours===1?' — meilleure fenêtre autour de '+String(r.heure).padStart(2,'0')+'h00':''}`).join('\n');
  const pireTxt = pires3.map(r=>`${fmtL(r.date)} — score ${r.score.toFixed(1)}`).join('\n');

  // Convergences techniques regroupées en périodes, pas en répétitions quotidiennes.
  const convGroupes=regrouperConvergences(resultats);
  const convergenceTxt=convGroupes.map(g=>{
    const r=g.meilleur, c=r.convergence;
    const dates=(g.debut.toDateString()===g.fin.toDateString())?fmtL(g.debut):`${fmtL(g.debut)} → ${fmtL(g.fin)}`;
    const sig=(c.signatures||[]).map(x=>x.texte).join(' | ');
    return `${dates} — convergence ${c.niveau} — domaine concret : ${c.impact} — familles indépendantes : ${(c.familles||[]).join(', ')||'aucune'} — ${sig}`;
  }).join('\n');

  // V84 — informations fines destinées uniquement à la prévision d'une date précise.
  // Elles donnent à l'IA des faits de timing concrets sans leur permettre d'inventer
  // un événement majeur lorsque le moteur de fond n'en confirme aucun.
  const microJour=nbJours===1&&resultats[0]?resultats[0].microDomaine:null;
  const microTxt=(microJour&&microJour.signals&&microJour.signals.length)?microJour.signals.slice(0,8).map(s=>{
    const sens=s.pol==='positive'?'OUVERTURE':s.pol==='difficile'?'VIGILANCE':'ACTIVATION';
    const dlab=PREV_DOMAIN_LABELS_V51[s.domain]||DOM_LABELS[domP]||s.domain;
    return `${String(s.heure).padStart(2,'0')}h — ${sens} — ${dlab} — indice interne : ${s.source} ${s.aspect}° ${s.target} (écart ${s.ecart.toFixed(2)}°) — manifestation concrète possible : ${s.hint}`;
  }).join('\n'):'Aucun déclencheur horaire sectoriel suffisamment exact : ne fabrique pas une heure clé.';


  // V86 — hiérarchie spécifique à UNE journée : on distingue un vrai événement
  // quotidien soutenu par convergence, un cycle de fond simplement actif et le micro-climat.
  const dailyProfile=nbJours===1&&resultats[0]?resultats[0].dailyEventProfile:null;
  const dailyEventTxt=(dailyProfile&&dailyProfile.events&&dailyProfile.events.length)?dailyProfile.events.map((ev,i)=>{
    const dlab=PREV_DOMAIN_LABELS_V51[ev.domain]||DOM_LABELS[domP]||ev.domain;
    const niveau=ev.level==='majeur'?'ÉVÉNEMENT PRINCIPAL POSSIBLE':ev.level==='marquant'?'SÉQUENCE MARQUANTE':ev.level==='ponctuel'?'ACTIVATION PONCTUELLE':'CYCLE DE FOND ACTIF';
    const timing=ev.best?`pic autour de ${String(Math.round(ev.best.center)).padStart(2,'0')}h ; déclencheurs indépendants : ${ev.best.sources.join(', ')} ; ${ev.best.matchesBackground?'rejoint directement une ancre du cycle de fond':'activation sectorielle directe'}`:(ev.exactCore?'pic exact d’une technique de fond aujourd’hui':'aucun déclencheur journalier assez exact');
    const concret=ev.best&&ev.best.best?ev.best.best.hint:'aucune manifestation quotidienne précise à forcer';
    return `${i+1}. ${niveau} — ${dlab} — ${timing} — manifestation la plus concrète soutenue : ${concret}`;
  }).join('\n'):'Aucun événement quotidien assez convergent pour être qualifié de marquant. La journée peut néanmoins comporter des activations ponctuelles.';
  const dailyWindowsTxt=(dailyProfile&&dailyProfile.windows&&dailyProfile.windows.length)?dailyProfile.windows.map(w=>{
    const dlab=PREV_DOMAIN_LABELS_V51[w.domain]||DOM_LABELS[domP]||w.domain;
    const sens=w.pol==='positive'?'OUVERTURE':w.pol==='difficile'?'VIGILANCE':'MIXTE';
    return `${String(w.hour).padStart(2,'0')}h environ — ${sens} — ${dlab} — ${w.hint} — ${w.sources.length} déclencheur(s) distinct(s)${w.matchesBackground?' + cycle de fond actif':''}`;
  }).join('\n'):'Aucun créneau de convergence forte ; les petits moments du quotidien restent décrits séparément.';

  // V92 — couche quotidienne ordinaire : elle est volontairement plus large que
  // la seule recherche d'événements majeurs. Un signal lunaire isolé peut être cité
  // comme humeur/timing, et une activation rapide unique comme petit fait concret.
  const dailyLife=nbJours===1&&resultats[0]?resultats[0].dailyLifeProfile:null;
  const dailyLifeTxt=(dailyLife&&dailyLife.moments&&dailyLife.moments.length)?dailyLife.moments.map((m,i)=>{
    const sens=m.pol==='positive'?'FLUIDE':m.pol==='difficile'?'À SURVEILLER':'ACTIF / MIXTE';
    const dlab=PREV_DOMAIN_LABELS_V51[m.domain]||DOM_LABELS[domP]||m.domain;
    return `${i+1}. ${String(Math.round(m.hour)).padStart(2,'0')}h environ — ${m.intensity.toUpperCase()} — ${sens} — ${dlab} — ${m.hint}${m.source==='Lune'?' (signal court : ambiance/timing)':''}`;
  }).join('\n'):'Peu de micro-signaux nets : décris une journée simple sans inventer de faits.';
  const lunarFocusTxt=(dailyLife&&dailyLife.lunarFocus&&dailyLife.lunarFocus.text)?dailyLife.lunarFocus.text:'Aucun focus lunaire sectoriel suffisamment pertinent pour le domaine demandé.';


  // V85 — données adaptées à la granularité de la période.
  const microGroupesP=(nbJours>1&&nbJours<=31)?apPeriodMicroGroupsV85(resultats,nbJours):[];
  const microPeriodeTxt=microGroupesP.length?microGroupesP.map(g=>{
    const dates=g.debut.toDateString()===g.fin.toDateString()?fmtL(g.debut):`${fmtL(g.debut)} → ${fmtL(g.fin)}`;
    const sens=g.pol==='positive'?'OUVERTURE':g.pol==='difficile'?'VIGILANCE':'ACTIVATION';
    const dlab=PREV_DOMAIN_LABELS_V51[g.domain]||DOM_LABELS[domP]||g.domain;
    const sources=[...g.sources].join(', ');
    return `${dates} — ${sens} — ${dlab} — déclencheurs distincts : ${sources} — manifestation concrète la plus nette : ${g.peak.hint}`;
  }).join('\n'):'Aucune micro-période sectorielle suffisamment exacte : ne remplis pas artificiellement les jours.';

  const groupesMarquesP=nbJours>1?apMarkedPeriodGroupsV85(resultats,domP,analyseGeneraleP,nbJours):[];
  const marquesTxt=groupesMarquesP.length?groupesMarquesP.map(g=>{
    const dates=g.debut.toDateString()===g.fin.toDateString()?fmtL(g.debut):`${fmtL(g.debut)} → ${fmtL(g.fin)}`;
    const sens=g.polarite==='positive'?'FAVORABLE':g.polarite==='difficile'?'DIFFICILE':'CONTRASTÉ';
    const scen=[...g.scenarios].slice(0,3).join(' / ');
    return `${dates} — ${g.label} — ${sens} — niveau ${g.niveau} — force ${g.force.toFixed(1)} — scénarios concrets déjà associés : ${scen||'à traduire uniquement à partir des preuves du domaine'}`;
  }).join('\n'):'Aucune période sectorielle marquée au-dessus du seuil intermédiaire.';

  const granulariteV85 = nbJours<=7
    ? `GRANULARITÉ SEMAINE : raconte un FIL CHRONOLOGIQUE. Ne fais pas sept horoscopes génériques. Ne cite que les jours qui se distinguent réellement. Si un même phénomène dure plusieurs jours, regroupe-le en une seule séquence et indique le jour de pic. Les activations rapides servent à parler d'appels, messages, rendez-vous, décisions, dépenses, démarches, discussions, déplacements ou organisation — jamais à inventer un tournant de vie.`
    : nbJours<=31
    ? `GRANULARITÉ MOIS : construis une chronologie en 2 à 5 PHASES RÉELLES. Regroupe les répétitions d'un même phénomène. Utilise la micro-chronologie pour identifier les jours de concrétisation à l'intérieur d'une phase, mais n'énumère pas 30 jours. Une période calme doit rester calme.`
    : nbJours<=100
    ? `GRANULARITÉ TRIMESTRE : structure la réponse en phases de plusieurs semaines. Les périodes de niveau « marqué » comptent même si elles ne sont pas des grands tournants. N'utilise les dates journalières que comme pics d'une phase ; ne transforme pas le trimestre en liste de jours.`
    : `GRANULARITÉ ANNÉE : raconte une chronologie de cycles et de phases, pas une succession de dates isolées. Les niveaux « marqué », « fort » et « exceptionnel » doivent être hiérarchisés. Une année peut avoir des mois calmes ; ne fabrique rien pour les remplir.`;

  const structureV85 = nbJours<=7
    ? `Rédige 4 parties :
1. FIL DE LA SEMAINE — 4 à 7 phrases maximum, chronologiques.
2. JOURS / SÉQUENCES QUI COMPTENT — 2 à 5 blocs maximum ; pour chacun : date/période + ce qui peut se manifester concrètement + pourquoi cette séquence se distingue dans le domaine, sans jargon.
3. VIGILANCES RÉELLES — uniquement celles soutenues par les données ; sinon dis qu'aucune vigilance nette ne se détache.
4. À FAIRE CETTE SEMAINE — 2 ou 3 actions concrètes.`
    : nbJours<=31
    ? `Rédige 4 parties :
1. CE QUI CARACTÉRISE LE MOIS — 4 à 6 phrases maximum.
2. LES PHASES QUI COMPTENT — 2 à 5 périodes distinctes, avec début/fin ou date de pic et manifestation concrète.
3. DATES DE CONCRÉTISATION / VIGILANCE — seulement les dates qui ajoutent une information nouvelle ; ne répète jamais une phase déjà expliquée.
4. CE QUI RESTE CALME + ACTIONS — précise les sujets sans activation nette et donne 2 ou 3 actions utiles.`
    : nbJours<=100
    ? `Rédige 4 parties :
1. TENDANCE DU TRIMESTRE — ce qui domine réellement, sans généralités.
2. PHASES DU TRIMESTRE — 2 à 5 séquences de plusieurs semaines, niveau marqué/fort/exceptionnel hiérarchisé.
3. PICS OU TOURNANTS — seulement les dates qui constituent un vrai pic ; aucune répétition.
4. CE QUI PEUT CONCRÈTEMENT BOUGER + CE QUI RESTE CALME.`
    : `Rédige 4 parties :
1. FIL DE L'ANNÉE — les domaines/axes réellement dominants.
2. CYCLES ET PHASES — 3 à 7 périodes maximum, du plus structurant au plus secondaire mais présentées chronologiquement.
3. MOMENTS DE CONCRÉTISATION / VIGILANCE — uniquement les vrais pics.
4. BILAN PRATIQUE — ce qui peut évoluer concrètement et ce qui ne présente pas de signal suffisant.`;

  const GUIDE_DOMAINE = {
    amour:'Parle de rencontre, évolution d’une relation existante, engagement, rapprochement, mise au point, prise de distance ou séparation uniquement si les indicateurs le justifient.',
    travail:'Parle de poste, responsabilités, promotion, changement d’équipe ou de direction, contrat, recherche d’emploi, reconversion, départ ou reconnaissance uniquement si les indicateurs le justifient.',
    finances:'Parle de revenus, dépenses, achat important, négociation, contrat, crédit, épargne ou réorganisation budgétaire. Ne promets jamais un gain certain.',
    argent:'Parle de revenus, dépenses, achat important, négociation, contrat, crédit, épargne ou réorganisation budgétaire. Ne promets jamais un gain certain.',
    famille:'Parle de foyer, proches, enfants si pertinent, déménagement, organisation familiale, rapprochement ou tensions concrètes.',
    voyage:'Parle de déplacement, voyage, étranger, démarches, études ou changement d’horizon.',
    sante:'Parle seulement d’énergie, fatigue, rythme, récupération et hygiène de vie. Aucun diagnostic, aucune maladie annoncée, aucun conseil médical.',
    spirituel:'Parle de priorités, sens, intuition, créativité, besoin de recul et changement de regard, avec des conséquences concrètes dans les décisions.',
    chance:'Parle d’opportunités réelles à saisir, de rencontres utiles, de portes qui s’ouvrent et de timing, sans promettre de résultat.',
    tous:'Hiérarchise sans biais les domaines réellement les plus touchés : direction personnelle, activité/travail, couple/relations, famille/proches, foyer/logement, finances/patrimoine, enfants/projets personnels, études/orientation, voyages/mobilité, rythme/énergie et projets/réseau.',
    general:'Hiérarchise sans biais les domaines réellement les plus touchés : direction personnelle, activité/travail, couple/relations, famille/proches, foyer/logement, finances/patrimoine, enfants/projets personnels, études/orientation, voyages/mobilité, rythme/énergie et projets/réseau.'
  };
  let guideDomaine=GUIDE_DOMAINE[domP]||GUIDE_DOMAINE.general;
  const ev=etapeVie(dateDebut);
  if(ev.code==='bebe')guideDomaine='Parle uniquement du foyer, des proches, des personnes qui s’occupent du bébé, de la sécurité affective, des routines, des déplacements familiaux et du rythme/énergie sans diagnostic.';
  else if(ev.code==='enfant')guideDomaine='Parle de famille, école/apprentissages, camarades, activités, foyer, rythme de vie et changements d’organisation. Aucun couple ni emploi.';
  else if(ev.code==='ado'&&domP==='travail')guideDomaine='Traduis ce domaine en études, orientation, stage, examens et projets d’avenir.';
  else if(ev.code==='senior'&&(domP==='general'||domP==='tous'))guideDomaine='Hiérarchise famille, foyer, bien-être, rythme et récupération sans diagnostic, finances, patrimoine, activités, projets, transmission, déplacements et relations. Ne suppose pas d’emploi.';

  const titreTourneV76=analyseGeneraleP?'TOURNANTS CONFIRMÉS — TOUS DOMAINES':'TOURNANTS CONFIRMÉS — DOMAINE DEMANDÉ UNIQUEMENT';
  const reglePorteeV76=analyseGeneraleP
    ? `PORTÉE DE L’ANALYSE : compare tous les domaines objectivement et hiérarchise uniquement ceux qui possèdent leurs propres preuves astrologiques. Aucun domaine n'est prioritaire par défaut.`
    : `PORTÉE STRICTE : cette prévision concerne UNIQUEMENT ${DOM_LABELS[domP]}. Un événement d'un autre domaine, même exceptionnel, doit être ignoré ici. Ne transforme jamais un signal professionnel en signal familial, amoureux ou autre ; ne transforme jamais un signal familial en signal professionnel, etc. Si aucun signal propre à ${DOM_LABELS[domP]} n'est suffisamment confirmé, dis clairement qu'aucun événement marquant ne ressort dans ce domaine.`;

  const prompt = nbJours===1
    ? `Horoscope quotidien personnalisé pour ${USER.prenom}, ${periodeStr}. Domaine demandé : ${DOM_LABELS[domP]}.
${contexteAge}

IMPORTANT : il s'agit d'abord d'un HOROSCOPE DU QUOTIDIEN. Ne traite pas la journée comme une recherche de tournant de vie. Décris en priorité les petits faits, rythmes, échanges, démarches, réactions, décisions et moments concrets réellement soutenus. Un événement majeur, s'il existe vraiment, doit être signalé clairement mais ne doit pas faire disparaître le reste de la journée.

CLIMAT QUOTIDIEN CALCULÉ : ${(dailyLife&&dailyLife.tone)||'équilibré / variable'}.
FOCUS LUNAIRE DU JOUR : ${lunarFocusTxt}

MOMENTS ET SITUATIONS DU QUOTIDIEN — ils peuvent être modestes et restent pertinents :
${dailyLifeTxt}

FENÊTRES DE CONVERGENCE PLUS NETTES — seulement si elles existent :
${dailyWindowsTxt}

${titreTourneV76} — COUCHE DE FOND, À NE PAS CONFONDRE AVEC LE QUOTIDIEN :
${exceptionnelsTxt||'Aucun tournant majeur suffisamment confirmé aujourd’hui dans la portée demandée.'}

ÉVÉNEMENT / SÉQUENCE PLUS IMPORTANTE — uniquement si le calcul le justifie :
${dailyEventTxt}

DÉTAILS TECHNIQUES INTERNES DES MICRO-DÉCLENCHEURS — à traduire sans jargon :
${microTxt}

Convergences de fond :
${convergenceTxt||'Aucune convergence de fond forte ; la journée peut malgré tout être riche en petits faits concrets.'}

${guideDomaine}

Réponds en 4 blocs :
1. MA JOURNÉE CONCRÈTEMENT — 4 à 7 phrases sur le rythme réel de la journée. Commence par le quotidien, pas par l'absence ou la présence d'un grand événement. Décris ce qui peut se jouer dans les échanges, tâches, réactions, décisions, démarches, dépenses, déplacements, rendez-vous ou organisation lorsque les données le soutiennent.
2. LES MOMENTS QUI SE DÉTACHENT — 2 à 4 moments maximum, chronologiques. Une activation rapide unique ou la Lune seule peut être utilisée ici comme petit signal de timing/humeur, clairement présenté comme bref et non déterminant. Si aucun horaire exact n'est suffisamment soutenu, donne plutôt matin / milieu de journée / fin de journée sans inventer une heure.
3. À NOTER SI QUELQUE CHOSE DE PLUS IMPORTANT SE JOUE — uniquement s'il existe un événement majeur ou une séquence marquante réellement confirmée. Dans ce cas, explique-la en quelques phrases et relie-la au quotidien. Sinon, une seule phrase suffit : ne construis pas toute la réponse autour du fait qu'il n'y a « rien de majeur ».
4. CONSEIL PRATIQUE DU JOUR — 1 à 3 actions simples et directement utilisables.

${reglePorteeV76}
- Hiérarchie pour les GRANDS événements uniquement : cycle de fond exact + déclencheur du jour > convergence de plusieurs déclencheurs rapides > activation rapide unique.
- Pour le QUOTIDIEN, une activation rapide unique est parfaitement pertinente si elle décrit un petit fait ou un moment concret ; elle ne doit simplement pas être appelée « événement majeur ».
- La Lune seule peut décrire humeur, disponibilité, rythme, petite interaction ou timing pendant quelques heures. Elle ne prouve jamais un changement majeur.
- Les transits rapides servent précisément à rendre la journée parlante : messages, appels, rendez-vous, tâches, achats, décisions, retards, tensions légères, moments agréables, déplacements, démarches ou organisation, selon le domaine réellement activé.
- Un cycle de fond fort sans déclencheur journalier exact reste « actif en arrière-plan » et ne doit pas effacer les micro-événements de la journée.
- Les activations de planètes natales personnelles sont une couche quotidienne normale lorsqu'elles sont reliées au domaine demandé ; elles précisent échange, humeur, décision, initiative ou interaction, sans devenir des tournants de vie.
- Ne cherche jamais à remplir artificiellement la journée. Mais ne réduis pas non plus une journée ordinaire à « rien à signaler » si des micro-signaux existent.
- Ne répète pas la même idée dans plusieurs blocs.

INTERDIT : jargon astrologique, noms de planètes, maisons, aspects, « énergies », « vibrations », « transformation » sans objet concret, formulations catastrophistes ou euphorisantes, phrases vagues comme « quelque chose se prépare », « restez ouverte aux possibilités », « écoutez votre intuition » sans action précise. Ne transforme jamais une possibilité en certitude.`

    : `Prévision pour ${USER.prenom}, ${periodeStr}. Domaine demandé : ${DOM_LABELS[domP]}.
${contexteAge}
Tendance calculée : ${tendance}. Score moyen : ${scoreMoyen.toFixed(1)}.

${titreTourneV76} — uniquement les niveaux forts/exceptionnels :
${exceptionnelsTxt||'Aucun tournant fort ou exceptionnel suffisamment confirmé dans la portée demandée sur cette période.'}

PÉRIODES RÉELLEMENT MARQUÉES — inclut le niveau intermédiaire « marqué » :
${marquesTxt}

${nbJours<=31?'MICRO-CHRONOLOGIE CONCRÈTE — déclencheurs rapides sur ancres réelles du domaine, jamais des grands événements :\n'+microPeriodeTxt:''}

DATES FAVORABLES DISTINCTES :
${topTxt||'Aucune date nettement favorable selon le moteur de fond.'}

DATES DE VIGILANCE DISTINCTES :
${pireTxt||'Aucune date de vigilance particulière selon le moteur de fond.'}

CONVERGENCES TECHNIQUES INTERNES REGROUPÉES EN PÉRIODES :
${convergenceTxt||'Aucune convergence technique forte sur cette période.'}

OBJECTIF : dire ce qui a le plus de chances de se manifester CONCRÈTEMENT dans ${DOM_LABELS[domP]}, avec une granularité adaptée à ${nbJours} jours. Une absence de grand tournant ne signifie pas une absence de situations, démarches, échanges ou décisions ponctuelles ; inversement, les petits déclencheurs ne doivent jamais être gonflés en événements majeurs.
${guideDomaine}
${granulariteV85}

${structureV85}

RÈGLES ABSOLUES :
- La hiérarchie est : tournant fort/exceptionnel > période marquée > micro-déclencheur concret. Ne mélange jamais ces niveaux.
- Aucun jargon astrologique et aucun nom de technique/planète dans la réponse finale.
- Pas de répétition : une même activation = une seule phase, même si elle apparaît plusieurs jours ou plusieurs fois dans les données.
- Chaque phrase prédictive doit contenir un OBJET CONCRET lorsque les données le permettent : échange, dossier, décision, rendez-vous, paiement, dépense, contrat, organisation, déplacement, discussion, relation, foyer, projet, etc.
- Pas de phrase bateau : "une transformation", "une consolidation", "un nouveau cycle", "une énergie", "des opportunités" sont interdits sans objet concret.
- Ne prédis jamais une grossesse, un décès, une maladie, un licenciement ou une rupture comme une certitude. Présente seulement des scénarios possibles si les indicateurs fournis les soutiennent clairement.
- N’invente rien qui ne soit pas appuyé par les données ci-dessus.
- Pour semaine/mois, n'invente aucune heure exacte : la micro-chronologie sert à sélectionner des JOURS, pas à afficher des horaires. Les horaires restent réservés à la prévision d'une journée précise.
${reglePorteeV76}
- Traite le positif, le difficile et le contrasté avec le MÊME niveau de priorité quand ils appartiennent réellement à la portée demandée.
- Respecte strictement l'âge et l'étape de vie indiqués : aucune carrière ou couple pour un bébé/enfant, et aucun emploi supposé pour un senior en analyse générale.`;

  try {
    const data=await appelerClaude({feature:(per==='aujourdhui'?'forecast_today':'forecast_future'),featureContext:{date:dateIsoLocale(dateDebut),days:nbJours,period:per,domain:domP,label:DOM_LABELS[domP]||domP},model:'claude-sonnet-4-6',max_tokens:2000,system:'Tu es un astrologue de prévision expérimenté. RÈGLE CENTRALE : le domaine choisi par l’utilisateur ne crée jamais un événement. Tu pars uniquement des domaines réellement prouvés par les calculs. Dans une prévision spécialisée, tu ignores totalement les événements des autres domaines, même s’ils sont plus forts ; tu ne les reformules jamais pour les faire entrer dans le thème demandé. Dans une prévision générale, tu compares tous les domaines objectivement. Tu hiérarchises les informations par convergence de techniques indépendantes, précision du timing ET domaine de vie réellement touché. Aucun domaine n’est prioritaire par défaut. Tu traduis les calculs en situations de vie concrètes, accessibles et nuancées. Aucun jargon astrologique dans la réponse finale. Tu n\'inventes pas d\'événement pour remplir une période ordinaire. Tu respectes strictement l\'âge et l\'étape de vie. Bien-être / récupération : aucune prédiction médicale ni diagnostic.',messages:[{role:'user',content:prompt}]});
    document.getElementById('p-rapport').innerHTML=formatRapport(texteClaude(data)||'Erreur');
    const pTopListe = document.getElementById('p-top-liste');
    if (pTopListe) afficherTop(top3,'p-top-liste','p-top-titre',nbJours);
    document.getElementById('p-res-icone').textContent=DOM_ICONES[domP]||'☽';
    document.getElementById('p-res-titre').textContent=DOM_LABELS[domP]||domP;
    document.getElementById('p-res-sous').textContent=periodeStr.charAt(0).toUpperCase()+periodeStr.slice(1);
    document.getElementById('p-form').style.display='none';
    document.getElementById('p-res').style.display='block';

    // Afficher navigation si période > 1 jour
    const nav = document.getElementById('p-nav');
    if (nav && nbJours > 1) {
      nav.style.display = 'flex';
      const labels = {7:'Semaine',30:'Mois',90:'Trimestre',365:'Année'};
      const label = labels[nbJours] || `${nbJours}j`;
      document.getElementById('p-nav-periode').textContent =
        `${label} · ${fmtD(dateDebut)} → ${fmtD(dateFin)}`;
    } else if (nav) {
      nav.style.display = 'none';
    }
  } catch(e) { affErr('p-err','Erreur API : '+messageErreurApiIOS(e)); }

  pb.style.width='100%'; setTimeout(()=>pw.style.display='none',1500);
  document.getElementById('p-btn').disabled=false;
}

// ============================================================
// CALENDRIER — navigation par mois, tous domaines
// ============================================================








function filtrerDeclenheursLents(data, annee, mois) {
  const LENTES = ['sat-sol-dur','plu-sol-dur','ura-dur'];
  const jousDuMois = data.filter(r => r.date.getFullYear()===annee && r.date.getMonth()===mois);

  for(const idDec of LENTES) {
    // Trouver tous les jours qui ont ce déclencheur ce mois
    const joursAvecDec = jousDuMois.filter(r =>
      r.declencheurs && r.declencheurs.some(d => d.id === idDec)
    );
    if(joursAvecDec.length <= 1) continue;

    // Calculer pour chaque jour l'exactitude de l'aspect (score négatif = plus exact)
    // On garde seulement le jour où le score est le plus bas (aspect le plus tendu)
    const triParScore = [...joursAvecDec].sort((a,b) => a.score - b.score);
    const jourPic = triParScore[0];

    // Supprimer ce déclencheur de tous les autres jours
    joursAvecDec.forEach(r => {
      if(r.date.getDate() !== jourPic.date.getDate()) {
        r.declencheurs = r.declencheurs.filter(d => d.id !== idDec);
      }
    });
  }
}


function afficherDetailJour(r, cellEl, etoiles) {
  document.querySelectorAll('.cal-cell.sel').forEach(x => x.classList.remove('sel'));
  if(cellEl) cellEl.classList.add('sel');
  const detail = document.getElementById('c-detail');
  if(!detail) return; // Module calendrier absent
  const cJdDate = document.getElementById('c-jd-date'); if(cJdDate) cJdDate.textContent =
    r.date.toLocaleDateString((typeof apLocale==='function'?apLocale():'fr-FR'), {weekday:'long', day:'numeric', month:'long', year:'numeric'});
  const cJdGlobal = document.getElementById('c-jd-global'); if(cJdGlobal) cJdGlobal.textContent = etoiles;

  const domsEl = document.getElementById('c-jd-domaines');
  if(!domsEl) return;
  domsEl.innerHTML = '';
  const labelsMap = {amour:'♡ Amour',travail:'◈ Travail',finances:'◉ Finances',sante:'🌿 Bien-être / récupération',chance:'★ Chance'};
  Object.entries(r.scores||{}).sort((a,b)=>b[1]-a[1]).forEach(([d,v]) => {
    const s = v>=5?'★★★★★':v>=3?'★★★★☆':v>=1?'★★★☆☆':v>=-1?'★★☆☆☆':'★☆☆☆☆';
    domsEl.innerHTML += `<div class="jd-dom-item"><span class="jd-dom-nom">${labelsMap[d]}</span><span class="jd-dom-score">${s}</span></div>`;
  });

  // Heure adaptée selon le contexte
  const heureEl = document.getElementById('c-jd-heure');
  const hasDec = r.declencheurs && r.declencheurs.length > 0;
  const hasDecNeg = hasDec && r.declencheurs.some(d => d.type==='neg' && d.force>=4);
  const heure = String(r.heure).padStart(2,'0');
  const heureFin = String(Math.min(r.heure+2,23)).padStart(2,'0');

  if (hasDecNeg) {
    if(!heureEl) return;
  heureEl.textContent = `Moment de vigilance maximale : ${heure}h00`;
    heureEl.style.color = '#e06060';
  } else if (r.score >= 2) {
    heureEl.textContent = `Meilleure fenêtre : ${heure}h00 — ${heureFin}h00`;
    heureEl.style.color = '';
  } else {
    heureEl.textContent = `Moment le plus actif : ${heure}h00`;
    heureEl.style.color = '';
  }

  // Déclencheurs — uniquement si actifs
  const decEl = document.getElementById('c-jd-declencheurs');
  if(!decEl) return;
  decEl.innerHTML = '';
  if (hasDec) {
    decEl.innerHTML = `<div style="font-size:0.79rem;text-transform:uppercase;letter-spacing:0.15em;color:var(--texte-doux);margin:0.8rem 0 0.4rem">Événements probables</div>`;
    r.declencheurs.forEach(d => {
      decEl.innerHTML += `
        <div class="declencheur-bloc ${d.type}">
          <div class="declencheur-label">${d.label}</div>
          <div class="declencheur-desc">${d.desc}</div>
        </div>`;
    });
  }

  detail.style.display = 'block';
}


// ============================================================
// UTILITAIRES
// ============================================================
function affErr(id,msg){const el=document.getElementById(id);el.textContent=msg;el.style.display='block';document.querySelectorAll('.btn-principal').forEach(b=>b.disabled=false);}

// ============================================================
// VILLES
// ============================================================
const VILLES=[
  {n:"Paris",p:"France",lat:48.8566,lon:2.3522,tz:"Europe/Paris"},
  {n:"Boulogne-Billancourt",p:"France",lat:48.8352,lon:2.2401,tz:"Europe/Paris"},
  {n:"Saint-Denis",p:"France",lat:48.9362,lon:2.3574,tz:"Europe/Paris"},
  {n:"Argenteuil",p:"France",lat:48.9472,lon:2.2467,tz:"Europe/Paris"},
  {n:"Montreuil",p:"France",lat:48.8638,lon:2.4483,tz:"Europe/Paris"},
  {n:"Versailles",p:"France",lat:48.8014,lon:2.1301,tz:"Europe/Paris"},
  {n:"Le Chesnay-Rocquencourt",p:"France",lat:48.8229,lon:2.1284,tz:"Europe/Paris"},
  {n:"Nanterre",p:"France",lat:48.8924,lon:2.2071,tz:"Europe/Paris"},
  {n:"Vitry-sur-Seine",p:"France",lat:48.7872,lon:2.3928,tz:"Europe/Paris"},
  {n:"Créteil",p:"France",lat:48.7773,lon:2.4556,tz:"Europe/Paris"},
  {n:"Colombes",p:"France",lat:48.9231,lon:2.2571,tz:"Europe/Paris"},
  {n:"Asnières-sur-Seine",p:"France",lat:48.9115,lon:2.2844,tz:"Europe/Paris"},
  {n:"Courbevoie",p:"France",lat:48.8974,lon:2.2566,tz:"Europe/Paris"},
  {n:"Aulnay-sous-Bois",p:"France",lat:48.9389,lon:2.4948,tz:"Europe/Paris"},
  {n:"Rueil-Malmaison",p:"France",lat:48.8771,lon:2.1889,tz:"Europe/Paris"},
  {n:"Champigny-sur-Marne",p:"France",lat:48.8175,lon:2.5155,tz:"Europe/Paris"},
  {n:"Aubervilliers",p:"France",lat:48.9136,lon:2.3825,tz:"Europe/Paris"},
  {n:"Vincennes",p:"France",lat:48.8479,lon:2.4394,tz:"Europe/Paris"},
  {n:"Neuilly-sur-Seine",p:"France",lat:48.8846,lon:2.2686,tz:"Europe/Paris"},
  {n:"Levallois-Perret",p:"France",lat:48.8944,lon:2.2877,tz:"Europe/Paris"},
  {n:"Issy-les-Moulineaux",p:"France",lat:48.8232,lon:2.2705,tz:"Europe/Paris"},
  {n:"Roubaix",p:"France",lat:50.6942,lon:3.1746,tz:"Europe/Paris"},
  {n:"Clichy",p:"France",lat:48.9042,lon:2.305,tz:"Europe/Paris"},
  {n:"Évry-Courcouronnes",p:"France",lat:48.6281,lon:2.4265,tz:"Europe/Paris"},
  {n:"Épinay-sur-Seine",p:"France",lat:48.9556,lon:2.3099,tz:"Europe/Paris"},
  {n:"Sartrouville",p:"France",lat:48.9372,lon:2.1628,tz:"Europe/Paris"},
  {n:"Clamart",p:"France",lat:48.7996,lon:2.2635,tz:"Europe/Paris"},
  {n:"Drancy",p:"France",lat:48.9346,lon:2.4551,tz:"Europe/Paris"},
  {n:"Noisy-le-Grand",p:"France",lat:48.8408,lon:2.5506,tz:"Europe/Paris"},
  {n:"Meudon",p:"France",lat:48.8138,lon:2.2286,tz:"Europe/Paris"},
  {n:"Ivry-sur-Seine",p:"France",lat:48.8073,lon:2.3838,tz:"Europe/Paris"},
  {n:"Bobigny",p:"France",lat:48.9077,lon:2.4406,tz:"Europe/Paris"},
  {n:"Sarcelles",p:"France",lat:49.0011,lon:2.3833,tz:"Europe/Paris"},
  {n:"Pantin",p:"France",lat:48.8975,lon:2.4034,tz:"Europe/Paris"},
  {n:"Fontenay-sous-Bois",p:"France",lat:48.8516,lon:2.4785,tz:"Europe/Paris"},
  {n:"Choisy-le-Roi",p:"France",lat:48.7637,lon:2.4093,tz:"Europe/Paris"},
  {n:"Rosny-sous-Bois",p:"France",lat:48.8698,lon:2.4912,tz:"Europe/Paris"},
  {n:"Chelles",p:"France",lat:48.8783,lon:2.6026,tz:"Europe/Paris"},
  {n:"Le Blanc-Mesnil",p:"France",lat:48.9394,lon:2.462,tz:"Europe/Paris"},
  {n:"Massy",p:"France",lat:48.7309,lon:2.2728,tz:"Europe/Paris"},
  {n:"Meaux",p:"France",lat:48.9602,lon:2.8889,tz:"Europe/Paris"},
  {n:"Bezons",p:"France",lat:48.9237,lon:2.2105,tz:"Europe/Paris"},
  {n:"Montrouge",p:"France",lat:48.8196,lon:2.3205,tz:"Europe/Paris"},
  {n:"Maisons-Alfort",p:"France",lat:48.806,lon:2.4374,tz:"Europe/Paris"},
  {n:"Antony",p:"France",lat:48.7536,lon:2.2975,tz:"Europe/Paris"},
  {n:"Villejuif",p:"France",lat:48.7946,lon:2.3616,tz:"Europe/Paris"},
  {n:"Saint-Maur-des-Fossés",p:"France",lat:48.7995,lon:2.4975,tz:"Europe/Paris"},
  {n:"Châtenay-Malabry",p:"France",lat:48.7661,lon:2.2652,tz:"Europe/Paris"},
  {n:"Poissy",p:"France",lat:48.9286,lon:2.0494,tz:"Europe/Paris"},
  {n:"Bondy",p:"France",lat:48.9025,lon:2.4825,tz:"Europe/Paris"},
  {n:"Gennevilliers",p:"France",lat:48.9258,lon:2.2934,tz:"Europe/Paris"},
  {n:"Noisiel",p:"France",lat:48.845,lon:2.6236,tz:"Europe/Paris"},
  {n:"Gagny",p:"France",lat:48.8847,lon:2.5366,tz:"Europe/Paris"},
  {n:"Nogent-sur-Marne",p:"France",lat:48.8373,lon:2.4796,tz:"Europe/Paris"},
  {n:"Villeneuve-Saint-Georges",p:"France",lat:48.733,lon:2.449,tz:"Europe/Paris"},
  {n:"Sevran",p:"France",lat:48.9415,lon:2.531,tz:"Europe/Paris"},
  {n:"Tremblay-en-France",p:"France",lat:48.96,lon:2.565,tz:"Europe/Paris"},
  {n:"Stains",p:"France",lat:48.9486,lon:2.387,tz:"Europe/Paris"},
  {n:"Alfortville",p:"France",lat:48.8002,lon:2.4235,tz:"Europe/Paris"},
  {n:"Mantes-la-Jolie",p:"France",lat:48.99,lon:1.7167,tz:"Europe/Paris"},
  {n:"Palaiseau",p:"France",lat:48.7165,lon:2.2451,tz:"Europe/Paris"},
  {n:"Pontault-Combault",p:"France",lat:48.7957,lon:2.6055,tz:"Europe/Paris"},
  {n:"Châtillon",p:"France",lat:48.8027,lon:2.2937,tz:"Europe/Paris"},
  {n:"Vanves",p:"France",lat:48.8235,lon:2.289,tz:"Europe/Paris"},
  {n:"Suresnes",p:"France",lat:48.8715,lon:2.2284,tz:"Europe/Paris"},
  {n:"Le Perreux-sur-Marne",p:"France",lat:48.8417,lon:2.5039,tz:"Europe/Paris"},
  {n:"Cergy",p:"France",lat:49.0361,lon:2.0759,tz:"Europe/Paris"},
  {n:"Saint-Germain-en-Laye",p:"France",lat:48.898,lon:2.0875,tz:"Europe/Paris"},
  {n:"Bussy-Saint-Georges",p:"France",lat:48.8417,lon:2.6956,tz:"Europe/Paris"},
  {n:"Villepinte",p:"France",lat:48.9635,lon:2.5454,tz:"Europe/Paris"},
  {n:"Livry-Gargan",p:"France",lat:48.9177,lon:2.5300,tz:"Europe/Paris"},
  {n:"Clichy-sous-Bois",p:"France",lat:48.9097,lon:2.5543,tz:"Europe/Paris"},
  {n:"Montfermeil",p:"France",lat:48.9011,lon:2.5654,tz:"Europe/Paris"},
  {n:"Corbeil-Essonnes",p:"France",lat:48.6091,lon:2.4812,tz:"Europe/Paris"},
  {n:"Torcy",p:"France",lat:48.8503,lon:2.6503,tz:"Europe/Paris"},
  {n:"Clamart",p:"France",lat:48.7996,lon:2.2635,tz:"Europe/Paris"},
  {n:"Velizy-Villacoublay",p:"France",lat:48.7828,lon:2.1948,tz:"Europe/Paris"},
  {n:"Gif-sur-Yvette",p:"France",lat:48.7022,lon:2.133,tz:"Europe/Paris"},
  {n:"Bois-Colombes",p:"France",lat:48.9196,lon:2.2711,tz:"Europe/Paris"},
  {n:"La Garenne-Colombes",p:"France",lat:48.9069,lon:2.2456,tz:"Europe/Paris"},
  {n:"Châtou",p:"France",lat:48.8895,lon:2.161,tz:"Europe/Paris"},
  {n:"Puteaux",p:"France",lat:48.8837,lon:2.2391,tz:"Europe/Paris"},
  {n:"Bagneux",p:"France",lat:48.7949,lon:2.3063,tz:"Europe/Paris"},
  {n:"Fontenay-aux-Roses",p:"France",lat:48.7919,lon:2.2911,tz:"Europe/Paris"},
  {n:"Villemomble",p:"France",lat:48.8806,lon:2.5163,tz:"Europe/Paris"},
  {n:"Vincennes",p:"France",lat:48.8479,lon:2.4394,tz:"Europe/Paris"},
  {n:"Limeil-Brévannes",p:"France",lat:48.744,lon:2.489,tz:"Europe/Paris"},
  {n:"Orly",p:"France",lat:48.7449,lon:2.399,tz:"Europe/Paris"},
  {n:"Fresnes",p:"France",lat:48.7575,lon:2.322,tz:"Europe/Paris"},
  {n:"Savigny-sur-Orge",p:"France",lat:48.6773,lon:2.3477,tz:"Europe/Paris"},
  {n:"Grigny",p:"France",lat:48.6536,lon:2.396,tz:"Europe/Paris"},
  {n:"Viry-Châtillon",p:"France",lat:48.6704,lon:2.3725,tz:"Europe/Paris"},
  {n:"Juvisy-sur-Orge",p:"France",lat:48.6869,lon:2.3726,tz:"Europe/Paris"},
  {n:"Brunoy",p:"France",lat:48.6974,lon:2.5049,tz:"Europe/Paris"},
  {n:"Yerres",p:"France",lat:48.7115,lon:2.4899,tz:"Europe/Paris"},
  {n:"Montgeron",p:"France",lat:48.701,lon:2.46,tz:"Europe/Paris"},
  {n:"Draveil",p:"France",lat:48.6826,lon:2.4153,tz:"Europe/Paris"},
  {n:"Athis-Mons",p:"France",lat:48.7045,lon:2.3921,tz:"Europe/Paris"},
  {n:"Morangis",p:"France",lat:48.7003,lon:2.3331,tz:"Europe/Paris"},
  {n:"Longjumeau",p:"France",lat:48.6923,lon:2.2968,tz:"Europe/Paris"},
  {n:"Massy",p:"France",lat:48.7309,lon:2.2728,tz:"Europe/Paris"},
  {n:"Les Ulis",p:"France",lat:48.6826,lon:2.1667,tz:"Europe/Paris"},
  {n:"Orsay",p:"France",lat:48.7001,lon:2.1869,tz:"Europe/Paris"},
  {n:"Saclay",p:"France",lat:48.7356,lon:2.1681,tz:"Europe/Paris"},
  {n:"Saint-Quentin-en-Yvelines",p:"France",lat:48.775,lon:1.9958,tz:"Europe/Paris"},
  {n:"Guyancourt",p:"France",lat:48.771,lon:2.0765,tz:"Europe/Paris"},
  {n:"Trappes",p:"France",lat:48.7756,lon:1.9882,tz:"Europe/Paris"},
  {n:"Élancourt",p:"France",lat:48.7812,lon:1.9571,tz:"Europe/Paris"},
  {n:"Maurepas",p:"France",lat:48.7614,lon:1.9411,tz:"Europe/Paris"},
  {n:"Plaisir",p:"France",lat:48.8211,lon:1.9521,tz:"Europe/Paris"},
  {n:"Les Mureaux",p:"France",lat:48.9904,lon:1.9157,tz:"Europe/Paris"},
  {n:"Conflans-Sainte-Honorine",p:"France",lat:49.0007,lon:2.0981,tz:"Europe/Paris"},
  {n:"Achères",p:"France",lat:48.9666,lon:2.0721,tz:"Europe/Paris"},
  {n:"Maisons-Laffitte",p:"France",lat:48.9476,lon:2.1487,tz:"Europe/Paris"},
  {n:"Le Vesinet",p:"France",lat:48.8957,lon:2.134,tz:"Europe/Paris"},
  {n:"Houilles",p:"France",lat:48.9276,lon:2.1888,tz:"Europe/Paris"},
  {n:"Montesson",p:"France",lat:48.9059,lon:2.1548,tz:"Europe/Paris"},
  {n:"Carrières-sur-Seine",p:"France",lat:48.9127,lon:2.1665,tz:"Europe/Paris"},
  {n:"Chatou",p:"France",lat:48.8895,lon:2.161,tz:"Europe/Paris"},
  {n:"Saint-Cloud",p:"France",lat:48.846,lon:2.2143,tz:"Europe/Paris"},
  {n:"Garches",p:"France",lat:48.8437,lon:2.1865,tz:"Europe/Paris"},
  {n:"Marnes-la-Coquette",p:"France",lat:48.8339,lon:2.187,tz:"Europe/Paris"},
  {n:"Vaucresson",p:"France",lat:48.837,lon:2.1567,tz:"Europe/Paris"},
  {n:"Chaville",p:"France",lat:48.8082,lon:2.1906,tz:"Europe/Paris"},
  {n:"Viroflay",p:"France",lat:48.8025,lon:2.1688,tz:"Europe/Paris"},
  {n:"Vélizy-Villacoublay",p:"France",lat:48.7828,lon:2.1948,tz:"Europe/Paris"},
  {n:"Jouy-en-Josas",p:"France",lat:48.7651,lon:2.17,tz:"Europe/Paris"},
  {n:"Bièvres",p:"France",lat:48.7488,lon:2.216,tz:"Europe/Paris"},
  {n:"Wissous",p:"France",lat:48.72,lon:2.3151,tz:"Europe/Paris"},
  {n:"Rungis",p:"France",lat:48.7456,lon:2.3571,tz:"Europe/Paris"},
  {n:"Chevilly-Larue",p:"France",lat:48.7665,lon:2.3548,tz:"Europe/Paris"},
  {n:"Thiais",p:"France",lat:48.761,lon:2.3926,tz:"Europe/Paris"},
  {n:"Valenton",p:"France",lat:48.748,lon:2.4596,tz:"Europe/Paris"},
  {n:"Sucy-en-Brie",p:"France",lat:48.7705,lon:2.5218,tz:"Europe/Paris"},
  {n:"Boissy-Saint-Léger",p:"France",lat:48.7531,lon:2.5178,tz:"Europe/Paris"},
  {n:"Santeny",p:"France",lat:48.7167,lon:2.5667,tz:"Europe/Paris"},
  {n:"Ozoir-la-Ferrière",p:"France",lat:48.7574,lon:2.6701,tz:"Europe/Paris"},
  {n:"Combs-la-Ville",p:"France",lat:48.6737,lon:2.5597,tz:"Europe/Paris"},
  {n:"Lieusaint",p:"France",lat:48.6318,lon:2.5584,tz:"Europe/Paris"},
  {n:"Savigny-le-Temple",p:"France",lat:48.5949,lon:2.5828,tz:"Europe/Paris"},
  {n:"Sénart",p:"France",lat:48.63,lon:2.52,tz:"Europe/Paris"},
  {n:"Melun",p:"France",lat:48.5402,lon:2.6527,tz:"Europe/Paris"},
  {n:"Fontainebleau",p:"France",lat:48.4085,lon:2.6989,tz:"Europe/Paris"},
  {n:"Nemours",p:"France",lat:48.2658,lon:2.6916,tz:"Europe/Paris"},
  {n:"Montereau-Fault-Yonne",p:"France",lat:48.3829,lon:2.9535,tz:"Europe/Paris"},
  {n:"Provins",p:"France",lat:48.5601,lon:3.2994,tz:"Europe/Paris"},
  {n:"Coulommiers",p:"France",lat:48.8178,lon:3.084,tz:"Europe/Paris"},
  {n:"Lagny-sur-Marne",p:"France",lat:48.8733,lon:2.713,tz:"Europe/Paris"},
  {n:"Thorigny-sur-Marne",p:"France",lat:48.8798,lon:2.72,tz:"Europe/Paris"},
  {n:"Marne-la-Vallée",p:"France",lat:48.845,lon:2.65,tz:"Europe/Paris"},
  {n:"Pontoise",p:"France",lat:49.0535,lon:2.0978,tz:"Europe/Paris"},
  {n:"Cergy-Pontoise",p:"France",lat:49.0361,lon:2.0759,tz:"Europe/Paris"},
  {n:"Éragny",p:"France",lat:49.0215,lon:2.101,tz:"Europe/Paris"},
  {n:"Saint-Ouen-l\'Aumône",p:"France",lat:49.0487,lon:2.1106,tz:"Europe/Paris"},
  {n:"Osny",p:"France",lat:49.0672,lon:2.0683,tz:"Europe/Paris"},
  {n:"Méry-sur-Oise",p:"France",lat:49.0596,lon:2.1823,tz:"Europe/Paris"},
  {n:"Vauréal",p:"France",lat:49.0344,lon:2.0346,tz:"Europe/Paris"},
  {n:"Jouy-le-Moutier",p:"France",lat:49.0107,lon:2.0408,tz:"Europe/Paris"},
  {n:"Neuville-sur-Oise",p:"France",lat:49.0119,lon:2.0816,tz:"Europe/Paris"},
  {n:"Garges-lès-Gonesse",p:"France",lat:48.9741,lon:2.4014,tz:"Europe/Paris"},
  {n:"Gonesse",p:"France",lat:48.9875,lon:2.4497,tz:"Europe/Paris"},
  {n:"Goussainville",p:"France",lat:49.0285,lon:2.4735,tz:"Europe/Paris"},
  {n:"Villiers-le-Bel",p:"France",lat:49.0031,lon:2.4,tz:"Europe/Paris"},
  {n:"Taverny",p:"France",lat:49.0267,lon:2.2262,tz:"Europe/Paris"},
  {n:"Saint-Leu-la-Forêt",p:"France",lat:49.0232,lon:2.2449,tz:"Europe/Paris"},
  {n:"Montmorency",p:"France",lat:49.0024,lon:2.3202,tz:"Europe/Paris"},
  {n:"Enghien-les-Bains",p:"France",lat:48.9706,lon:2.3071,tz:"Europe/Paris"},
  {n:"Deuil-la-Barre",p:"France",lat:48.9728,lon:2.327,tz:"Europe/Paris"},
  {n:"Soisy-sous-Montmorency",p:"France",lat:48.9888,lon:2.3031,tz:"Europe/Paris"},
  {n:"Andilly",p:"France",lat:49.0002,lon:2.2969,tz:"Europe/Paris"},
  {n:"Sannois",p:"France",lat:48.9713,lon:2.2621,tz:"Europe/Paris"},
  {n:"Argenteuil",p:"France",lat:48.9472,lon:2.2467,tz:"Europe/Paris"},
  {n:"Cormeilles-en-Parisis",p:"France",lat:48.973,lon:2.1997,tz:"Europe/Paris"},
  {n:"Franconville",p:"France",lat:49.0012,lon:2.2337,tz:"Europe/Paris"},
  {n:"Ermont",p:"France",lat:48.9983,lon:2.26,tz:"Europe/Paris"},
  {n:"Eaubonne",p:"France",lat:48.9933,lon:2.2826,tz:"Europe/Paris"},
  {n:"Saint-Gratien",p:"France",lat:48.9753,lon:2.2869,tz:"Europe/Paris"},
  {n:"Écouen",p:"France",lat:49.0211,lon:2.3796,tz:"Europe/Paris"},
  {n:"Louvres",p:"France",lat:49.0466,lon:2.5021,tz:"Europe/Paris"},
  {n:"Roissy-en-France",p:"France",lat:49.0069,lon:2.5178,tz:"Europe/Paris"},
  {n:"Mitry-Mory",p:"France",lat:48.9789,lon:2.6196,tz:"Europe/Paris"},
  {n:"Lille",p:"France",lat:50.6292,lon:3.0573,tz:"Europe/Paris"},
  {n:"Roubaix",p:"France",lat:50.6942,lon:3.1746,tz:"Europe/Paris"},
  {n:"Tourcoing",p:"France",lat:50.7215,lon:3.1606,tz:"Europe/Paris"},
  {n:"Dunkerque",p:"France",lat:51.0383,lon:2.3775,tz:"Europe/Paris"},
  {n:"Calais",p:"France",lat:50.9513,lon:1.8587,tz:"Europe/Paris"},
  {n:"Boulogne-sur-Mer",p:"France",lat:50.7264,lon:1.6147,tz:"Europe/Paris"},
  {n:"Lens",p:"France",lat:50.4315,lon:2.8274,tz:"Europe/Paris"},
  {n:"Valenciennes",p:"France",lat:50.3573,lon:3.5238,tz:"Europe/Paris"},
  {n:"Douai",p:"France",lat:50.3714,lon:3.0803,tz:"Europe/Paris"},
  {n:"Arras",p:"France",lat:50.2925,lon:2.7771,tz:"Europe/Paris"},
  {n:"Villeneuve-d\'Ascq",p:"France",lat:50.6221,lon:3.1437,tz:"Europe/Paris"},
  {n:"Maubeuge",p:"France",lat:50.2775,lon:3.9722,tz:"Europe/Paris"},
  {n:"Béthune",p:"France",lat:50.5299,lon:2.6414,tz:"Europe/Paris"},
  {n:"Liévin",p:"France",lat:50.4261,lon:2.7779,tz:"Europe/Paris"},
  {n:"Bruay-la-Buissière",p:"France",lat:50.4893,lon:2.545,tz:"Europe/Paris"},
  {n:"Hénin-Beaumont",p:"France",lat:50.4188,lon:2.9498,tz:"Europe/Paris"},
  {n:"Cambrai",p:"France",lat:50.1762,lon:3.234,tz:"Europe/Paris"},
  {n:"Grande-Synthe",p:"France",lat:51.012,lon:2.3045,tz:"Europe/Paris"},
  {n:"Wattrelos",p:"France",lat:50.7035,lon:3.2162,tz:"Europe/Paris"},
  {n:"Marcq-en-Barœul",p:"France",lat:50.6726,lon:3.0986,tz:"Europe/Paris"},
  {n:"Avion",p:"France",lat:50.4101,lon:2.8337,tz:"Europe/Paris"},
  {n:"Sin-le-Noble",p:"France",lat:50.3591,lon:3.1163,tz:"Europe/Paris"},
  {n:"Lomme",p:"France",lat:50.6381,lon:2.9844,tz:"Europe/Paris"},
  {n:"Loos",p:"France",lat:50.6106,lon:3.014,tz:"Europe/Paris"},
  {n:"Seclin",p:"France",lat:50.5496,lon:3.0346,tz:"Europe/Paris"},
  {n:"Haubourdin",p:"France",lat:50.5986,lon:2.9806,tz:"Europe/Paris"},
  {n:"La Madeleine",p:"France",lat:50.6605,lon:3.0658,tz:"Europe/Paris"},
  {n:"Mons-en-Barœul",p:"France",lat:50.6431,lon:3.1178,tz:"Europe/Paris"},
  {n:"Lambersart",p:"France",lat:50.6503,lon:3.0203,tz:"Europe/Paris"},
  {n:"Saint-André-lez-Lille",p:"France",lat:50.668,lon:3.0273,tz:"Europe/Paris"},
  {n:"Armentières",p:"France",lat:50.6884,lon:2.8826,tz:"Europe/Paris"},
  {n:"Bailleul",p:"France",lat:50.7384,lon:2.7348,tz:"Europe/Paris"},
  {n:"Hazebrouck",p:"France",lat:50.7258,lon:2.5389,tz:"Europe/Paris"},
  {n:"Isbergues",p:"France",lat:50.6218,lon:2.4595,tz:"Europe/Paris"},
  {n:"Carvin",p:"France",lat:50.4919,lon:2.9601,tz:"Europe/Paris"},
  {n:"Nœux-les-Mines",p:"France",lat:50.4733,lon:2.6578,tz:"Europe/Paris"},
  {n:"Laon",p:"France",lat:49.5633,lon:3.6242,tz:"Europe/Paris"},
  {n:"Saint-Quentin",p:"France",lat:49.8476,lon:3.2876,tz:"Europe/Paris"},
  {n:"Soissons",p:"France",lat:49.3817,lon:3.3233,tz:"Europe/Paris"},
  {n:"Compiègne",p:"France",lat:49.4176,lon:2.8229,tz:"Europe/Paris"},
  {n:"Creil",p:"France",lat:49.2589,lon:2.4856,tz:"Europe/Paris"},
  {n:"Beauvais",p:"France",lat:49.4295,lon:2.09,tz:"Europe/Paris"},
  {n:"Amiens",p:"France",lat:49.8942,lon:2.2958,tz:"Europe/Paris"},
  {n:"Abbeville",p:"France",lat:50.1053,lon:1.8342,tz:"Europe/Paris"},
  {n:"Boulogne-sur-Mer",p:"France",lat:50.7264,lon:1.6147,tz:"Europe/Paris"},
  {n:"Rouen",p:"France",lat:49.4432,lon:1.0993,tz:"Europe/Paris"},
  {n:"Le Havre",p:"France",lat:49.4944,lon:0.1079,tz:"Europe/Paris"},
  {n:"Caen",p:"France",lat:49.1829,lon:0.3707,tz:"Europe/Paris"},
  {n:"Cherbourg-en-Cotentin",p:"France",lat:49.6344,lon:-1.622,tz:"Europe/Paris"},
  {n:"Évreux",p:"France",lat:49.0263,lon:1.1508,tz:"Europe/Paris"},
  {n:"Alençon",p:"France",lat:48.4296,lon:0.093,tz:"Europe/Paris"},
  {n:"Dieppe",p:"France",lat:49.9244,lon:1.0801,tz:"Europe/Paris"},
  {n:"Lisieux",p:"France",lat:49.1471,lon:0.2272,tz:"Europe/Paris"},
  {n:"Argentan",p:"France",lat:48.7449,lon:0.0175,tz:"Europe/Paris"},
  {n:"Flers",p:"France",lat:48.7487,lon:-0.5742,tz:"Europe/Paris"},
  {n:"Saint-Lô",p:"France",lat:49.1163,lon:-1.0836,tz:"Europe/Paris"},
  {n:"Cherbourg",p:"France",lat:49.6344,lon:-1.622,tz:"Europe/Paris"},
  {n:"Coutances",p:"France",lat:49.0459,lon:-1.4453,tz:"Europe/Paris"},
  {n:"Avranches",p:"France",lat:48.6854,lon:-1.3558,tz:"Europe/Paris"},
  {n:"Granville",p:"France",lat:48.8364,lon:-1.5988,tz:"Europe/Paris"},
  {n:"Bayeux",p:"France",lat:49.2745,lon:-0.7028,tz:"Europe/Paris"},
  {n:"Vire",p:"France",lat:48.8368,lon:-0.8898,tz:"Europe/Paris"},
  {n:"Fécamp",p:"France",lat:49.7586,lon:0.3742,tz:"Europe/Paris"},
  {n:"Louviers",p:"France",lat:49.2256,lon:1.1685,tz:"Europe/Paris"},
  {n:"Vernon",p:"France",lat:49.0917,lon:1.4811,tz:"Europe/Paris"},
  {n:"Elbeuf",p:"France",lat:49.2879,lon:1.0169,tz:"Europe/Paris"},
  {n:"Sotteville-lès-Rouen",p:"France",lat:49.4087,lon:1.0875,tz:"Europe/Paris"},
  {n:"Saint-Étienne-du-Rouvray",p:"France",lat:49.3793,lon:1.1001,tz:"Europe/Paris"},
  {n:"Évreux",p:"France",lat:49.0263,lon:1.1508,tz:"Europe/Paris"},
  {n:"Rennes",p:"France",lat:48.1173,lon:-1.6778,tz:"Europe/Paris"},
  {n:"Brest",p:"France",lat:48.3904,lon:-4.4861,tz:"Europe/Paris"},
  {n:"Quimper",p:"France",lat:47.996,lon:-4.0972,tz:"Europe/Paris"},
  {n:"Lorient",p:"France",lat:47.749,lon:-3.3672,tz:"Europe/Paris"},
  {n:"Vannes",p:"France",lat:47.6559,lon:-2.7606,tz:"Europe/Paris"},
  {n:"Saint-Malo",p:"France",lat:48.6493,lon:-2.0258,tz:"Europe/Paris"},
  {n:"Saint-Brieuc",p:"France",lat:48.5137,lon:-2.7659,tz:"Europe/Paris"},
  {n:"Lannion",p:"France",lat:48.7321,lon:-3.46,tz:"Europe/Paris"},
  {n:"Pontivy",p:"France",lat:48.0667,lon:-2.9833,tz:"Europe/Paris"},
  {n:"Fougères",p:"France",lat:48.3518,lon:-1.1985,tz:"Europe/Paris"},
  {n:"Vitré",p:"France",lat:48.124,lon:-1.2073,tz:"Europe/Paris"},
  {n:"Saint-Nazaire",p:"France",lat:47.2763,lon:-2.2138,tz:"Europe/Paris"},
  {n:"Concarneau",p:"France",lat:47.8726,lon:-3.9185,tz:"Europe/Paris"},
  {n:"Douarnenez",p:"France",lat:48.0941,lon:-4.3325,tz:"Europe/Paris"},
  {n:"Morlaix",p:"France",lat:48.5788,lon:-3.8325,tz:"Europe/Paris"},
  {n:"Landerneau",p:"France",lat:48.453,lon:-4.2512,tz:"Europe/Paris"},
  {n:"Guingamp",p:"France",lat:48.5604,lon:-3.1508,tz:"Europe/Paris"},
  {n:"Dinan",p:"France",lat:48.4569,lon:-2.0486,tz:"Europe/Paris"},
  {n:"Dinard",p:"France",lat:48.6312,lon:-2.0641,tz:"Europe/Paris"},
  {n:"Auray",p:"France",lat:47.6666,lon:-2.9851,tz:"Europe/Paris"},
  {n:"Hennebont",p:"France",lat:47.802,lon:-3.2755,tz:"Europe/Paris"},
  {n:"Lanester",p:"France",lat:47.7621,lon:-3.3428,tz:"Europe/Paris"},
  {n:"Ploemeur",p:"France",lat:47.7359,lon:-3.4289,tz:"Europe/Paris"},
  {n:"Guidel",p:"France",lat:47.786,lon:-3.4813,tz:"Europe/Paris"},
  {n:"Quimperlé",p:"France",lat:47.8734,lon:-3.5495,tz:"Europe/Paris"},
  {n:"Carhaix-Plouguer",p:"France",lat:48.2759,lon:-3.5774,tz:"Europe/Paris"},
  {n:"Châteaulin",p:"France",lat:48.1913,lon:-4.0847,tz:"Europe/Paris"},
  {n:"Pont-l\'Abbé",p:"France",lat:47.8663,lon:-4.2193,tz:"Europe/Paris"},
  {n:"Landivisiau",p:"France",lat:48.5093,lon:-4.0697,tz:"Europe/Paris"},
  {n:"Nantes",p:"France",lat:47.2184,lon:-1.5536,tz:"Europe/Paris"},
  {n:"Angers",p:"France",lat:47.4784,lon:-0.5632,tz:"Europe/Paris"},
  {n:"Le Mans",p:"France",lat:48.0061,lon:0.1996,tz:"Europe/Paris"},
  {n:"Saint-Nazaire",p:"France",lat:47.2763,lon:-2.2138,tz:"Europe/Paris"},
  {n:"Laval",p:"France",lat:48.0733,lon:-0.7689,tz:"Europe/Paris"},
  {n:"La Roche-sur-Yon",p:"France",lat:46.6702,lon:-1.4265,tz:"Europe/Paris"},
  {n:"Cholet",p:"France",lat:47.0596,lon:-0.8775,tz:"Europe/Paris"},
  {n:"Saint-Herblain",p:"France",lat:47.2111,lon:-1.6494,tz:"Europe/Paris"},
  {n:"Rezé",p:"France",lat:47.1829,lon:-1.5556,tz:"Europe/Paris"},
  {n:"Trélazé",p:"France",lat:47.4524,lon:-0.4733,tz:"Europe/Paris"},
  {n:"Saumur",p:"France",lat:47.2603,lon:-0.0835,tz:"Europe/Paris"},
  {n:"Les Sables-d\'Olonne",p:"France",lat:46.4977,lon:-1.7817,tz:"Europe/Paris"},
  {n:"Fontenay-le-Comte",p:"France",lat:46.4667,lon:-0.8079,tz:"Europe/Paris"},
  {n:"Challans",p:"France",lat:46.8479,lon:-1.8779,tz:"Europe/Paris"},
  {n:"La Flèche",p:"France",lat:47.6962,lon:-0.0766,tz:"Europe/Paris"},
  {n:"Mayenne",p:"France",lat:48.3017,lon:-0.6051,tz:"Europe/Paris"},
  {n:"Château-Gontier",p:"France",lat:47.827,lon:-0.7034,tz:"Europe/Paris"},
  {n:"Segré",p:"France",lat:47.6861,lon:-0.8752,tz:"Europe/Paris"},
  {n:"Ancenis",p:"France",lat:47.3677,lon:-1.1787,tz:"Europe/Paris"},
  {n:"Saint-Sébastien-sur-Loire",p:"France",lat:47.204,lon:-1.5024,tz:"Europe/Paris"},
  {n:"Vertou",p:"France",lat:47.1704,lon:-1.472,tz:"Europe/Paris"},
  {n:"Orvault",p:"France",lat:47.2779,lon:-1.6296,tz:"Europe/Paris"},
  {n:"Sainte-Luce-sur-Loire",p:"France",lat:47.25,lon:-1.4839,tz:"Europe/Paris"},
  {n:"La Chapelle-sur-Erdre",p:"France",lat:47.2975,lon:-1.5554,tz:"Europe/Paris"},
  {n:"Carquefou",p:"France",lat:47.2983,lon:-1.4943,tz:"Europe/Paris"},
  {n:"Tours",p:"France",lat:47.3941,lon:0.6848,tz:"Europe/Paris"},
  {n:"Orléans",p:"France",lat:47.9029,lon:1.9092,tz:"Europe/Paris"},
  {n:"Bourges",p:"France",lat:47.081,lon:2.3988,tz:"Europe/Paris"},
  {n:"Blois",p:"France",lat:47.5861,lon:1.3359,tz:"Europe/Paris"},
  {n:"Châteauroux",p:"France",lat:46.8133,lon:1.6911,tz:"Europe/Paris"},
  {n:"Chartres",p:"France",lat:48.4469,lon:1.4849,tz:"Europe/Paris"},
  {n:"Dreux",p:"France",lat:48.735,lon:1.366,tz:"Europe/Paris"},
  {n:"Chinon",p:"France",lat:47.1674,lon:0.2436,tz:"Europe/Paris"},
  {n:"Amboise",p:"France",lat:47.4136,lon:0.9815,tz:"Europe/Paris"},
  {n:"Vendôme",p:"France",lat:47.7956,lon:1.0657,tz:"Europe/Paris"},
  {n:"Vierzon",p:"France",lat:47.2222,lon:2.0681,tz:"Europe/Paris"},
  {n:"Montargis",p:"France",lat:47.9989,lon:2.7335,tz:"Europe/Paris"},
  {n:"Gien",p:"France",lat:47.6919,lon:2.6309,tz:"Europe/Paris"},
  {n:"Chateaudun",p:"France",lat:48.0699,lon:1.3384,tz:"Europe/Paris"},
  {n:"Nogent-le-Rotrou",p:"France",lat:48.3201,lon:0.82,tz:"Europe/Paris"},
  {n:"Loir-en-Vallée",p:"France",lat:47.78,lon:0.54,tz:"Europe/Paris"},
  {n:"Dijon",p:"France",lat:47.322,lon:5.0415,tz:"Europe/Paris"},
  {n:"Besançon",p:"France",lat:47.2378,lon:6.0241,tz:"Europe/Paris"},
  {n:"Belfort",p:"France",lat:47.638,lon:6.8628,tz:"Europe/Paris"},
  {n:"Mulhouse",p:"France",lat:47.7508,lon:7.3359,tz:"Europe/Paris"},
  {n:"Auxerre",p:"France",lat:47.7981,lon:3.5671,tz:"Europe/Paris"},
  {n:"Chalon-sur-Saône",p:"France",lat:46.7806,lon:4.8523,tz:"Europe/Paris"},
  {n:"Mâcon",p:"France",lat:46.3071,lon:4.8299,tz:"Europe/Paris"},
  {n:"Montbéliard",p:"France",lat:47.51,lon:6.7988,tz:"Europe/Paris"},
  {n:"Pontarlier",p:"France",lat:46.9025,lon:6.3556,tz:"Europe/Paris"},
  {n:"Dole",p:"France",lat:47.0942,lon:5.4921,tz:"Europe/Paris"},
  {n:"Lons-le-Saunier",p:"France",lat:46.6731,lon:5.5542,tz:"Europe/Paris"},
  {n:"Vesoul",p:"France",lat:47.6213,lon:6.1567,tz:"Europe/Paris"},
  {n:"Gray",p:"France",lat:47.4502,lon:5.5966,tz:"Europe/Paris"},
  {n:"Sens",p:"France",lat:48.1978,lon:3.2893,tz:"Europe/Paris"},
  {n:"Joigny",p:"France",lat:47.9826,lon:3.3971,tz:"Europe/Paris"},
  {n:"Avallon",p:"France",lat:47.4874,lon:3.9101,tz:"Europe/Paris"},
  {n:"Autun",p:"France",lat:46.9521,lon:4.2986,tz:"Europe/Paris"},
  {n:"Le Creusot",p:"France",lat:46.8079,lon:4.4313,tz:"Europe/Paris"},
  {n:"Montceau-les-Mines",p:"France",lat:46.6731,lon:4.371,tz:"Europe/Paris"},
  {n:"Nevers",p:"France",lat:46.9901,lon:3.1572,tz:"Europe/Paris"},
  {n:"Moulins",p:"France",lat:46.5634,lon:3.3331,tz:"Europe/Paris"},
  {n:"Vichy",p:"France",lat:46.1177,lon:3.426,tz:"Europe/Paris"},
  {n:"Lyon",p:"France",lat:45.764,lon:4.8357,tz:"Europe/Paris"},
  {n:"Grenoble",p:"France",lat:45.1885,lon:5.7245,tz:"Europe/Paris"},
  {n:"Saint-Étienne",p:"France",lat:45.4347,lon:4.3903,tz:"Europe/Paris"},
  {n:"Clermont-Ferrand",p:"France",lat:45.7772,lon:3.087,tz:"Europe/Paris"},
  {n:"Villeurbanne",p:"France",lat:45.7667,lon:4.8793,tz:"Europe/Paris"},
  {n:"Chambéry",p:"France",lat:45.5646,lon:5.9178,tz:"Europe/Paris"},
  {n:"Annecy",p:"France",lat:45.8992,lon:6.1294,tz:"Europe/Paris"},
  {n:"Bourg-en-Bresse",p:"France",lat:46.2053,lon:5.2258,tz:"Europe/Paris"},
  {n:"Thonon-les-Bains",p:"France",lat:46.3701,lon:6.4788,tz:"Europe/Paris"},
  {n:"Annemasse",p:"France",lat:46.1942,lon:6.2378,tz:"Europe/Paris"},
  {n:"Roanne",p:"France",lat:46.0376,lon:4.0693,tz:"Europe/Paris"},
  {n:"Valence",p:"France",lat:44.9334,lon:4.8924,tz:"Europe/Paris"},
  {n:"Aubenas",p:"France",lat:44.6261,lon:4.3894,tz:"Europe/Paris"},
  {n:"Privas",p:"France",lat:44.7351,lon:4.5981,tz:"Europe/Paris"},
  {n:"Montélimar",p:"France",lat:44.5583,lon:4.75,tz:"Europe/Paris"},
  {n:"Romans-sur-Isère",p:"France",lat:45.046,lon:5.0531,tz:"Europe/Paris"},
  {n:"Bourgoin-Jallieu",p:"France",lat:45.5901,lon:5.2814,tz:"Europe/Paris"},
  {n:"Vienne",p:"France",lat:45.5249,lon:4.8734,tz:"Europe/Paris"},
  {n:"Villefranche-sur-Saône",p:"France",lat:45.9886,lon:4.7195,tz:"Europe/Paris"},
  {n:"Décines-Charpieu",p:"France",lat:45.7671,lon:5.0426,tz:"Europe/Paris"},
  {n:"Vaulx-en-Velin",p:"France",lat:45.7779,lon:4.9195,tz:"Europe/Paris"},
  {n:"Bron",p:"France",lat:45.7426,lon:4.9117,tz:"Europe/Paris"},
  {n:"Vénissieux",p:"France",lat:45.6975,lon:4.8867,tz:"Europe/Paris"},
  {n:"Saint-Priest",p:"France",lat:45.6958,lon:4.9448,tz:"Europe/Paris"},
  {n:"Meylan",p:"France",lat:45.2114,lon:5.7742,tz:"Europe/Paris"},
  {n:"Échirolles",p:"France",lat:45.1396,lon:5.7168,tz:"Europe/Paris"},
  {n:"Fontaine",p:"France",lat:45.1914,lon:5.6834,tz:"Europe/Paris"},
  {n:"Chabeuil",p:"France",lat:44.9002,lon:5.021,tz:"Europe/Paris"},
  {n:"Crest",p:"France",lat:44.7266,lon:5.022,tz:"Europe/Paris"},
  {n:"Nyons",p:"France",lat:44.3624,lon:5.1394,tz:"Europe/Paris"},
  {n:"Annonay",p:"France",lat:45.2404,lon:4.6713,tz:"Europe/Paris"},
  {n:"Tournon-sur-Rhône",p:"France",lat:45.0654,lon:4.8312,tz:"Europe/Paris"},
  {n:"Yssingeaux",p:"France",lat:45.1431,lon:4.125,tz:"Europe/Paris"},
  {n:"Brioude",p:"France",lat:45.2949,lon:3.3841,tz:"Europe/Paris"},
  {n:"Issoire",p:"France",lat:45.544,lon:3.2498,tz:"Europe/Paris"},
  {n:"Riom",p:"France",lat:45.8944,lon:3.1118,tz:"Europe/Paris"},
  {n:"Thiers",p:"France",lat:45.8529,lon:3.5456,tz:"Europe/Paris"},
  {n:"Ambert",p:"France",lat:45.5465,lon:3.7414,tz:"Europe/Paris"},
  {n:"Chamalières",p:"France",lat:45.7753,lon:3.065,tz:"Europe/Paris"},
  {n:"Gerzat",p:"France",lat:45.8222,lon:3.1392,tz:"Europe/Paris"},
  {n:"Cournon-d\'Auvergne",p:"France",lat:45.7273,lon:3.2059,tz:"Europe/Paris"},
  {n:"Albertville",p:"France",lat:45.6757,lon:6.3928,tz:"Europe/Paris"},
  {n:"Moûtiers",p:"France",lat:45.4838,lon:6.5264,tz:"Europe/Paris"},
  {n:"Bourg-Saint-Maurice",p:"France",lat:45.6191,lon:6.7698,tz:"Europe/Paris"},
  {n:"Cluses",p:"France",lat:46.0621,lon:6.5812,tz:"Europe/Paris"},
  {n:"Sallanches",p:"France",lat:45.9395,lon:6.6314,tz:"Europe/Paris"},
  {n:"Bonneville",p:"France",lat:46.079,lon:6.4092,tz:"Europe/Paris"},
  {n:"La Roche-sur-Foron",p:"France",lat:46.0676,lon:6.3133,tz:"Europe/Paris"},
  {n:"Rumilly",p:"France",lat:45.8657,lon:5.9488,tz:"Europe/Paris"},
  {n:"Aix-les-Bains",p:"France",lat:45.6883,lon:5.9148,tz:"Europe/Paris"},
  {n:"Albertville",p:"France",lat:45.6757,lon:6.3928,tz:"Europe/Paris"},
  {n:"Oyonnax",p:"France",lat:46.2558,lon:5.6556,tz:"Europe/Paris"},
  {n:"Ambérieu-en-Bugey",p:"France",lat:45.957,lon:5.3464,tz:"Europe/Paris"},
  {n:"Bellegarde-sur-Valserine",p:"France",lat:46.1059,lon:5.8221,tz:"Europe/Paris"},
  {n:"Ferney-Voltaire",p:"France",lat:46.2582,lon:6.1071,tz:"Europe/Paris"},
  {n:"Gex",p:"France",lat:46.3337,lon:6.0571,tz:"Europe/Paris"},
  {n:"Bordeaux",p:"France",lat:44.8378,lon:-0.5792,tz:"Europe/Paris"},
  {n:"Limoges",p:"France",lat:45.8336,lon:1.2611,tz:"Europe/Paris"},
  {n:"Poitiers",p:"France",lat:46.5802,lon:0.3404,tz:"Europe/Paris"},
  {n:"Pau",p:"France",lat:43.2951,lon:-0.3708,tz:"Europe/Paris"},
  {n:"Bayonne",p:"France",lat:43.4933,lon:-1.4733,tz:"Europe/Paris"},
  {n:"Angoulême",p:"France",lat:45.6489,lon:0.156,tz:"Europe/Paris"},
  {n:"La Rochelle",p:"France",lat:46.1591,lon:-1.1522,tz:"Europe/Paris"},
  {n:"Biarritz",p:"France",lat:43.4832,lon:-1.5586,tz:"Europe/Paris"},
  {n:"Périgueux",p:"France",lat:45.1844,lon:0.7218,tz:"Europe/Paris"},
  {n:"Agen",p:"France",lat:44.2049,lon:0.6168,tz:"Europe/Paris"},
  {n:"Mont-de-Marsan",p:"France",lat:43.8928,lon:-0.4988,tz:"Europe/Paris"},
  {n:"Dax",p:"France",lat:43.7095,lon:-1.0518,tz:"Europe/Paris"},
  {n:"Mérignac",p:"France",lat:44.8384,lon:-0.6434,tz:"Europe/Paris"},
  {n:"Pessac",p:"France",lat:44.8063,lon:-0.6359,tz:"Europe/Paris"},
  {n:"Talence",p:"France",lat:44.8052,lon:-0.5887,tz:"Europe/Paris"},
  {n:"Bruges",p:"France",lat:44.8781,lon:-0.6267,tz:"Europe/Paris"},
  {n:"Mérignac",p:"France",lat:44.8384,lon:-0.6434,tz:"Europe/Paris"},
  {n:"Saintes",p:"France",lat:45.7471,lon:-0.6323,tz:"Europe/Paris"},
  {n:"Rochefort",p:"France",lat:45.942,lon:-0.9606,tz:"Europe/Paris"},
  {n:"Royan",p:"France",lat:45.6259,lon:-1.0201,tz:"Europe/Paris"},
  {n:"Cognac",p:"France",lat:45.6971,lon:-0.3288,tz:"Europe/Paris"},
  {n:"Jonzac",p:"France",lat:45.4437,lon:-0.4337,tz:"Europe/Paris"},
  {n:"Niort",p:"France",lat:46.324,lon:-0.4609,tz:"Europe/Paris"},
  {n:"Parthenay",p:"France",lat:46.6487,lon:-0.2451,tz:"Europe/Paris"},
  {n:"Bressuire",p:"France",lat:46.8404,lon:-0.4914,tz:"Europe/Paris"},
  {n:"Châtellerault",p:"France",lat:46.8179,lon:0.5422,tz:"Europe/Paris"},
  {n:"Montmorillon",p:"France",lat:46.4261,lon:0.8695,tz:"Europe/Paris"},
  {n:"Tulle",p:"France",lat:45.268,lon:1.7707,tz:"Europe/Paris"},
  {n:"Brive-la-Gaillarde",p:"France",lat:45.1597,lon:1.5329,tz:"Europe/Paris"},
  {n:"Ussel",p:"France",lat:45.5495,lon:2.3104,tz:"Europe/Paris"},
  {n:"Guéret",p:"France",lat:46.1715,lon:1.8705,tz:"Europe/Paris"},
  {n:"La Souterraine",p:"France",lat:46.2322,lon:1.4907,tz:"Europe/Paris"},
  {n:"Bergerac",p:"France",lat:44.8571,lon:0.4821,tz:"Europe/Paris"},
  {n:"Sarlat-la-Canéda",p:"France",lat:44.8907,lon:1.2167,tz:"Europe/Paris"},
  {n:"Ribérac",p:"France",lat:45.2457,lon:0.3397,tz:"Europe/Paris"},
  {n:"Marmande",p:"France",lat:44.4993,lon:0.1621,tz:"Europe/Paris"},
  {n:"Villeneuve-sur-Lot",p:"France",lat:44.4083,lon:0.7051,tz:"Europe/Paris"},
  {n:"Mézin",p:"France",lat:44.0578,lon:0.2601,tz:"Europe/Paris"},
  {n:"Nérac",p:"France",lat:44.1367,lon:0.339,tz:"Europe/Paris"},
  {n:"Aire-sur-l\'Adour",p:"France",lat:43.7021,lon:-0.2663,tz:"Europe/Paris"},
  {n:"Tarbes",p:"France",lat:43.2328,lon:0.0781,tz:"Europe/Paris"},
  {n:"Lourdes",p:"France",lat:43.0971,lon:-0.0494,tz:"Europe/Paris"},
  {n:"Bagnères-de-Bigorre",p:"France",lat:43.0621,lon:0.1499,tz:"Europe/Paris"},
  {n:"Oloron-Sainte-Marie",p:"France",lat:43.1942,lon:-0.6078,tz:"Europe/Paris"},
  {n:"Orthez",p:"France",lat:43.4869,lon:-0.7724,tz:"Europe/Paris"},
  {n:"Hendaye",p:"France",lat:43.3583,lon:-1.7682,tz:"Europe/Paris"},
  {n:"Saint-Jean-de-Luz",p:"France",lat:43.3868,lon:-1.6605,tz:"Europe/Paris"},
  {n:"Anglet",p:"France",lat:43.486,lon:-1.516,tz:"Europe/Paris"},
  {n:"Cambo-les-Bains",p:"France",lat:43.3634,lon:-1.396,tz:"Europe/Paris"},
  {n:"Toulouse",p:"France",lat:43.6047,lon:1.4442,tz:"Europe/Paris"},
  {n:"Montpellier",p:"France",lat:43.6109,lon:3.8772,tz:"Europe/Paris"},
  {n:"Nîmes",p:"France",lat:43.8367,lon:4.3601,tz:"Europe/Paris"},
  {n:"Perpignan",p:"France",lat:42.6887,lon:2.8948,tz:"Europe/Paris"},
  {n:"Narbonne",p:"France",lat:43.1833,lon:3.0,tz:"Europe/Paris"},
  {n:"Carcassonne",p:"France",lat:43.213,lon:2.3491,tz:"Europe/Paris"},
  {n:"Béziers",p:"France",lat:43.3441,lon:3.2154,tz:"Europe/Paris"},
  {n:"Albi",p:"France",lat:43.9293,lon:2.1471,tz:"Europe/Paris"},
  {n:"Castres",p:"France",lat:43.607,lon:2.2434,tz:"Europe/Paris"},
  {n:"Montauban",p:"France",lat:44.0182,lon:1.3534,tz:"Europe/Paris"},
  {n:"Rodez",p:"France",lat:44.3506,lon:2.5751,tz:"Europe/Paris"},
  {n:"Millau",p:"France",lat:44.0978,lon:3.077,tz:"Europe/Paris"},
  {n:"Auch",p:"France",lat:43.6456,lon:0.5859,tz:"Europe/Paris"},
  {n:"Cahors",p:"France",lat:44.4494,lon:1.4403,tz:"Europe/Paris"},
  {n:"Figeac",p:"France",lat:44.6064,lon:2.0327,tz:"Europe/Paris"},
  {n:"Mende",p:"France",lat:44.5188,lon:3.5005,tz:"Europe/Paris"},
  {n:"Foix",p:"France",lat:42.9647,lon:1.605,tz:"Europe/Paris"},
  {n:"Pamiers",p:"France",lat:43.1181,lon:1.6084,tz:"Europe/Paris"},
  {n:"Lavelanet",p:"France",lat:42.9275,lon:1.845,tz:"Europe/Paris"},
  {n:"Muret",p:"France",lat:43.4637,lon:1.3271,tz:"Europe/Paris"},
  {n:"Ramonville-Saint-Agne",p:"France",lat:43.5531,lon:1.4744,tz:"Europe/Paris"},
  {n:"Blagnac",p:"France",lat:43.6369,lon:1.3912,tz:"Europe/Paris"},
  {n:"Colomiers",p:"France",lat:43.6115,lon:1.3363,tz:"Europe/Paris"},
  {n:"Tournefeuille",p:"France",lat:43.5861,lon:1.3439,tz:"Europe/Paris"},
  {n:"L\'Union",p:"France",lat:43.65,lon:1.5033,tz:"Europe/Paris"},
  {n:"Balma",p:"France",lat:43.6165,lon:1.5,tz:"Europe/Paris"},
  {n:"Saint-Orens-de-Gameville",p:"France",lat:43.5503,lon:1.5343,tz:"Europe/Paris"},
  {n:"Quint-Fonsegrives",p:"France",lat:43.5836,lon:1.5396,tz:"Europe/Paris"},
  {n:"Cugnaux",p:"France",lat:43.5369,lon:1.3486,tz:"Europe/Paris"},
  {n:"Portet-sur-Garonne",p:"France",lat:43.5299,lon:1.4071,tz:"Europe/Paris"},
  {n:"Castanet-Tolosan",p:"France",lat:43.5131,lon:1.4987,tz:"Europe/Paris"},
  {n:"Labège",p:"France",lat:43.5476,lon:1.5325,tz:"Europe/Paris"},
  {n:"Escalquens",p:"France",lat:43.5184,lon:1.5481,tz:"Europe/Paris"},
  {n:"Launaguet",p:"France",lat:43.6735,lon:1.4477,tz:"Europe/Paris"},
  {n:"Fenouillet",p:"France",lat:43.6836,lon:1.3944,tz:"Europe/Paris"},
  {n:"Aucamville",p:"France",lat:43.6597,lon:1.4033,tz:"Europe/Paris"},
  {n:"Cornebarrieu",p:"France",lat:43.6454,lon:1.3218,tz:"Europe/Paris"},
  {n:"Villeneuve-Tolosane",p:"France",lat:43.5199,lon:1.3503,tz:"Europe/Paris"},
  {n:"Roques",p:"France",lat:43.5197,lon:1.3668,tz:"Europe/Paris"},
  {n:"Sète",p:"France",lat:43.4053,lon:3.6977,tz:"Europe/Paris"},
  {n:"Lunel",p:"France",lat:43.6745,lon:4.1356,tz:"Europe/Paris"},
  {n:"Palavas-les-Flots",p:"France",lat:43.5323,lon:3.927,tz:"Europe/Paris"},
  {n:"Frontignan",p:"France",lat:43.4468,lon:3.7536,tz:"Europe/Paris"},
  {n:"Mauguio",p:"France",lat:43.6149,lon:4.0,tz:"Europe/Paris"},
  {n:"Castelnau-le-Lez",p:"France",lat:43.6414,lon:3.9031,tz:"Europe/Paris"},
  {n:"Lattes",p:"France",lat:43.5694,lon:3.9017,tz:"Europe/Paris"},
  {n:"Vendargues",p:"France",lat:43.6539,lon:3.9642,tz:"Europe/Paris"},
  {n:"Montferrier-sur-Lez",p:"France",lat:43.6665,lon:3.87,tz:"Europe/Paris"},
  {n:"Grabels",p:"France",lat:43.6424,lon:3.8165,tz:"Europe/Paris"},
  {n:"Juvignac",p:"France",lat:43.6174,lon:3.8162,tz:"Europe/Paris"},
  {n:"Murviel-lès-Montpellier",p:"France",lat:43.5841,lon:3.7703,tz:"Europe/Paris"},
  {n:"Pézenas",p:"France",lat:43.4619,lon:3.4234,tz:"Europe/Paris"},
  {n:"Lodève",p:"France",lat:43.7312,lon:3.3217,tz:"Europe/Paris"},
  {n:"Ganges",p:"France",lat:43.9337,lon:3.7065,tz:"Europe/Paris"},
  {n:"Le Grau-du-Roi",p:"France",lat:43.5337,lon:4.1311,tz:"Europe/Paris"},
  {n:"Aigues-Mortes",p:"France",lat:43.5659,lon:4.1936,tz:"Europe/Paris"},
  {n:"Vauvert",p:"France",lat:43.6946,lon:4.2733,tz:"Europe/Paris"},
  {n:"Alès",p:"France",lat:44.1265,lon:4.0826,tz:"Europe/Paris"},
  {n:"Uzès",p:"France",lat:44.012,lon:4.4199,tz:"Europe/Paris"},
  {n:"Pont-Saint-Esprit",p:"France",lat:44.2564,lon:4.6498,tz:"Europe/Paris"},
  {n:"Bagnols-sur-Cèze",p:"France",lat:44.1618,lon:4.6183,tz:"Europe/Paris"},
  {n:"Remoulins",p:"France",lat:43.9303,lon:4.5578,tz:"Europe/Paris"},
  {n:"Beaucaire",p:"France",lat:43.8065,lon:4.6434,tz:"Europe/Paris"},
  {n:"Arles",p:"France",lat:43.6768,lon:4.6278,tz:"Europe/Paris"},
  {n:"Marseille",p:"France",lat:43.2965,lon:5.3698,tz:"Europe/Paris"},
  {n:"Nice",p:"France",lat:43.7102,lon:7.262,tz:"Europe/Paris"},
  {n:"Toulon",p:"France",lat:43.1242,lon:5.928,tz:"Europe/Paris"},
  {n:"Aix-en-Provence",p:"France",lat:43.5297,lon:5.4474,tz:"Europe/Paris"},
  {n:"Avignon",p:"France",lat:43.9493,lon:4.8055,tz:"Europe/Paris"},
  {n:"Antibes",p:"France",lat:43.5808,lon:7.1239,tz:"Europe/Paris"},
  {n:"Cannes",p:"France",lat:43.5528,lon:7.0174,tz:"Europe/Paris"},
  {n:"Gap",p:"France",lat:44.5589,lon:6.0796,tz:"Europe/Paris"},
  {n:"Fréjus",p:"France",lat:43.4328,lon:6.7369,tz:"Europe/Paris"},
  {n:"La Seyne-sur-Mer",p:"France",lat:43.1012,lon:5.8816,tz:"Europe/Paris"},
  {n:"Ollioules",p:"France",lat:43.139,lon:5.8502,tz:"Europe/Paris"},
  {n:"Six-Fours-les-Plages",p:"France",lat:43.0967,lon:5.8198,tz:"Europe/Paris"},
  {n:"Hyères",p:"France",lat:43.12,lon:6.1282,tz:"Europe/Paris"},
  {n:"Vitrolles",p:"France",lat:43.4607,lon:5.2488,tz:"Europe/Paris"},
  {n:"Martigues",p:"France",lat:43.4076,lon:5.0524,tz:"Europe/Paris"},
  {n:"Istres",p:"France",lat:43.5148,lon:4.9876,tz:"Europe/Paris"},
  {n:"Salon-de-Provence",p:"France",lat:43.6397,lon:5.0969,tz:"Europe/Paris"},
  {n:"Aubagne",p:"France",lat:43.2939,lon:5.5702,tz:"Europe/Paris"},
  {n:"La Ciotat",p:"France",lat:43.1749,lon:5.6085,tz:"Europe/Paris"},
  {n:"Cassis",p:"France",lat:43.2143,lon:5.5377,tz:"Europe/Paris"},
  {n:"Gardanne",p:"France",lat:43.4552,lon:5.4668,tz:"Europe/Paris"},
  {n:"Pertuis",p:"France",lat:43.6932,lon:5.5029,tz:"Europe/Paris"},
  {n:"Gréasque",p:"France",lat:43.4378,lon:5.5254,tz:"Europe/Paris"},
  {n:"Bouc-Bel-Air",p:"France",lat:43.4563,lon:5.4094,tz:"Europe/Paris"},
  {n:"Rousset",p:"France",lat:43.4847,lon:5.5555,tz:"Europe/Paris"},
  {n:"Peynier",p:"France",lat:43.461,lon:5.5851,tz:"Europe/Paris"},
  {n:"Trets",p:"France",lat:43.4452,lon:5.6817,tz:"Europe/Paris"},
  {n:"Brignoles",p:"France",lat:43.4053,lon:6.0628,tz:"Europe/Paris"},
  {n:"Draguignan",p:"France",lat:43.538,lon:6.4651,tz:"Europe/Paris"},
  {n:"Var-Sainte-Maxime",p:"France",lat:43.3089,lon:6.6389,tz:"Europe/Paris"},
  {n:"Saint-Tropez",p:"France",lat:43.2677,lon:6.6404,tz:"Europe/Paris"},
  {n:"Grasse",p:"France",lat:43.6569,lon:6.9228,tz:"Europe/Paris"},
  {n:"Vence",p:"France",lat:43.7234,lon:7.113,tz:"Europe/Paris"},
  {n:"Cagnes-sur-Mer",p:"France",lat:43.6636,lon:7.1483,tz:"Europe/Paris"},
  {n:"Saint-Laurent-du-Var",p:"France",lat:43.6788,lon:7.1866,tz:"Europe/Paris"},
  {n:"Villeneuve-Loubet",p:"France",lat:43.6625,lon:7.1214,tz:"Europe/Paris"},
  {n:"Mougins",p:"France",lat:43.5988,lon:7.0,tz:"Europe/Paris"},
  {n:"Vallauris",p:"France",lat:43.5793,lon:7.0551,tz:"Europe/Paris"},
  {n:"Biot",p:"France",lat:43.6285,lon:7.0906,tz:"Europe/Paris"},
  {n:"Sophia Antipolis",p:"France",lat:43.6164,lon:6.9637,tz:"Europe/Paris"},
  {n:"Menton",p:"France",lat:43.7747,lon:7.5014,tz:"Europe/Paris"},
  {n:"Roquebrune-Cap-Martin",p:"France",lat:43.7666,lon:7.4715,tz:"Europe/Paris"},
  {n:"Monaco",p:"Monaco",lat:43.7384,lon:7.4246,tz:"Europe/Paris"},
  {n:"Mandelieu-la-Napoule",p:"France",lat:43.5452,lon:6.9282,tz:"Europe/Paris"},
  {n:"Théoule-sur-Mer",p:"France",lat:43.5092,lon:6.9418,tz:"Europe/Paris"},
  {n:"Digne-les-Bains",p:"France",lat:44.0924,lon:6.236,tz:"Europe/Paris"},
  {n:"Manosque",p:"France",lat:43.8323,lon:5.7873,tz:"Europe/Paris"},
  {n:"Apt",p:"France",lat:43.8756,lon:5.3952,tz:"Europe/Paris"},
  {n:"Carpentras",p:"France",lat:44.0558,lon:5.0482,tz:"Europe/Paris"},
  {n:"Orange",p:"France",lat:44.1367,lon:4.8078,tz:"Europe/Paris"},
  {n:"Cavaillon",p:"France",lat:43.8378,lon:5.0406,tz:"Europe/Paris"},
  {n:"L\'Isle-sur-la-Sorgue",p:"France",lat:43.9191,lon:5.0477,tz:"Europe/Paris"},
  {n:"Châteaurenard",p:"France",lat:43.8832,lon:4.952,tz:"Europe/Paris"},
  {n:"Tarascon",p:"France",lat:43.8063,lon:4.66,tz:"Europe/Paris"},
  {n:"Miramas",p:"France",lat:43.5827,lon:4.9987,tz:"Europe/Paris"},
  {n:"Port-de-Bouc",p:"France",lat:43.4045,lon:4.9877,tz:"Europe/Paris"},
  {n:"Fos-sur-Mer",p:"France",lat:43.437,lon:4.9459,tz:"Europe/Paris"},
  {n:"Strasbourg",p:"France",lat:48.5734,lon:7.7521,tz:"Europe/Paris"},
  {n:"Metz",p:"France",lat:49.1193,lon:6.1757,tz:"Europe/Paris"},
  {n:"Reims",p:"France",lat:49.2583,lon:4.0317,tz:"Europe/Paris"},
  {n:"Mulhouse",p:"France",lat:47.7508,lon:7.3359,tz:"Europe/Paris"},
  {n:"Nancy",p:"France",lat:48.6921,lon:6.1844,tz:"Europe/Paris"},
  {n:"Colmar",p:"France",lat:48.0793,lon:7.3585,tz:"Europe/Paris"},
  {n:"Charleville-Mézières",p:"France",lat:49.7698,lon:4.7213,tz:"Europe/Paris"},
  {n:"Épinal",p:"France",lat:48.1736,lon:6.451,tz:"Europe/Paris"},
  {n:"Troyes",p:"France",lat:48.2973,lon:4.0744,tz:"Europe/Paris"},
  {n:"Châlons-en-Champagne",p:"France",lat:48.958,lon:4.3619,tz:"Europe/Paris"},
  {n:"Thionville",p:"France",lat:49.3603,lon:6.1682,tz:"Europe/Paris"},
  {n:"Forbach",p:"France",lat:49.1883,lon:6.8993,tz:"Europe/Paris"},
  {n:"Saint-Avold",p:"France",lat:49.1031,lon:6.7067,tz:"Europe/Paris"},
  {n:"Sarreguemines",p:"France",lat:49.1136,lon:7.068,tz:"Europe/Paris"},
  {n:"Sarrebourg",p:"France",lat:48.7349,lon:7.0464,tz:"Europe/Paris"},
  {n:"Saverne",p:"France",lat:48.7413,lon:7.3643,tz:"Europe/Paris"},
  {n:"Haguenau",p:"France",lat:48.8164,lon:7.7896,tz:"Europe/Paris"},
  {n:"Wissembourg",p:"France",lat:49.0364,lon:7.9422,tz:"Europe/Paris"},
  {n:"Sélestat",p:"France",lat:48.2597,lon:7.4526,tz:"Europe/Paris"},
  {n:"Molsheim",p:"France",lat:48.5388,lon:7.4916,tz:"Europe/Paris"},
  {n:"Obernai",p:"France",lat:48.4616,lon:7.4831,tz:"Europe/Paris"},
  {n:"Illkirch-Graffenstaden",p:"France",lat:48.5249,lon:7.719,tz:"Europe/Paris"},
  {n:"Schiltigheim",p:"France",lat:48.6023,lon:7.7492,tz:"Europe/Paris"},
  {n:"Lingolsheim",p:"France",lat:48.56,lon:7.697,tz:"Europe/Paris"},
  {n:"Ostwald",p:"France",lat:48.5448,lon:7.7141,tz:"Europe/Paris"},
  {n:"Hœnheim",p:"France",lat:48.6263,lon:7.7657,tz:"Europe/Paris"},
  {n:"Bischheim",p:"France",lat:48.6169,lon:7.7538,tz:"Europe/Paris"},
  {n:"Blaesheim",p:"France",lat:48.5029,lon:7.6475,tz:"Europe/Paris"},
  {n:"Verdun",p:"France",lat:49.16,lon:5.384,tz:"Europe/Paris"},
  {n:"Bar-le-Duc",p:"France",lat:48.7736,lon:5.1633,tz:"Europe/Paris"},
  {n:"Saint-Dié-des-Vosges",p:"France",lat:48.2831,lon:6.9503,tz:"Europe/Paris"},
  {n:"Remiremont",p:"France",lat:48.015,lon:6.5864,tz:"Europe/Paris"},
  {n:"Vittel",p:"France",lat:48.2027,lon:5.9523,tz:"Europe/Paris"},
  {n:"Lunéville",p:"France",lat:48.5921,lon:6.4948,tz:"Europe/Paris"},
  {n:"Pont-à-Mousson",p:"France",lat:48.9077,lon:6.0515,tz:"Europe/Paris"},
  {n:"Toul",p:"France",lat:48.6777,lon:5.8919,tz:"Europe/Paris"},
  {n:"Sézanne",p:"France",lat:48.7231,lon:3.7237,tz:"Europe/Paris"},
  {n:"Romilly-sur-Seine",p:"France",lat:48.5127,lon:3.7258,tz:"Europe/Paris"},
  {n:"Bar-sur-Aube",p:"France",lat:48.2357,lon:4.7096,tz:"Europe/Paris"},
  {n:"Chaumont",p:"France",lat:48.1118,lon:5.137,tz:"Europe/Paris"},
  {n:"Langres",p:"France",lat:47.8618,lon:5.3317,tz:"Europe/Paris"},
  {n:"Saint-Dizier",p:"France",lat:48.6393,lon:4.9527,tz:"Europe/Paris"},
  {n:"Vitry-le-François",p:"France",lat:48.7262,lon:4.5818,tz:"Europe/Paris"},
  {n:"Épernay",p:"France",lat:49.0424,lon:3.9594,tz:"Europe/Paris"},
  {n:"Sedan",p:"France",lat:49.7014,lon:4.9402,tz:"Europe/Paris"},
  {n:"Rethel",p:"France",lat:49.5163,lon:4.368,tz:"Europe/Paris"},
  {n:"Ajaccio",p:"France",lat:41.9267,lon:8.7369,tz:"Europe/Paris"},
  {n:"Bastia",p:"France",lat:42.7005,lon:9.4503,tz:"Europe/Paris"},
  {n:"Porto-Vecchio",p:"France",lat:41.5908,lon:9.28,tz:"Europe/Paris"},
  {n:"Corte",p:"France",lat:42.3062,lon:9.149,tz:"Europe/Paris"},
  {n:"Calvi",p:"France",lat:42.5673,lon:8.7574,tz:"Europe/Paris"},
  {n:"Bonifacio",p:"France",lat:41.388,lon:9.1596,tz:"Europe/Paris"},
  {n:"Propriano",p:"France",lat:41.676,lon:8.898,tz:"Europe/Paris"},
  {n:"Sartène",p:"France",lat:41.6229,lon:8.972,tz:"Europe/Paris"},
  {n:"Fort-de-France",p:"Martinique",lat:14.6037,lon:-61.0711,tz:"Europe/Paris"},
  {n:"Pointe-à-Pitre",p:"Guadeloupe",lat:16.2441,lon:-61.5301,tz:"Europe/Paris"},
  {n:"Cayenne",p:"Guyane",lat:4.9224,lon:-52.3135,tz:"Europe/Paris"},
  {n:"Saint-Denis",p:"Réunion",lat:-20.8823,lon:55.4504,tz:"Europe/Paris"},
  {n:"Mamoudzou",p:"Mayotte",lat:-12.7806,lon:45.2278,tz:"Europe/Paris"},
  {n:"Nouméa",p:"Nouvelle-Calédonie",lat:-22.2758,lon:166.458,tz:"Europe/Paris"},
  {n:"Papeete",p:"Polynésie française",lat:-17.5334,lon:-149.5667,tz:"Europe/Paris"},
  {n:"Saint-Pierre",p:"Saint-Pierre-et-Miquelon",lat:46.7792,lon:-56.1753,tz:"Europe/Paris"},
  {n:"Bruxelles",p:"Belgique",lat:50.8503,lon:4.3517,tz:"Europe/Brussels"},
  {n:"Liège",p:"Belgique",lat:50.6326,lon:5.5797,tz:"Europe/Brussels"},
  {n:"Genève",p:"Suisse",lat:46.2044,lon:6.1432,tz:"Europe/Zurich"},
  {n:"Zurich",p:"Suisse",lat:47.3769,lon:8.5417,tz:"Europe/Zurich"},
  {n:"Berne",p:"Suisse",lat:46.9481,lon:7.4474,tz:"Europe/Zurich"},
  {n:"Lausanne",p:"Suisse",lat:46.5197,lon:6.6323,tz:"Europe/Zurich"},
  {n:"Luxembourg",p:"Luxembourg",lat:49.6116,lon:6.1319,tz:"Europe/Luxembourg"},
  {n:"Monaco",p:"Monaco",lat:43.7384,lon:7.4246,tz:"Europe/Monaco"},
  {n:"Andorre-la-Vieille",p:"Andorre",lat:42.5078,lon:1.5211,tz:"Europe/Andorra"},
  {n:"Madrid",p:"Espagne",lat:40.4168,lon:-3.7038,tz:"Europe/Madrid"},
  {n:"Barcelone",p:"Espagne",lat:41.3851,lon:2.1734,tz:"Europe/Madrid"},
  {n:"Séville",p:"Espagne",lat:37.3891,lon:-5.9845,tz:"Europe/Madrid"},
  {n:"Rome",p:"Italie",lat:41.9028,lon:12.4964,tz:"Europe/Rome"},
  {n:"Milan",p:"Italie",lat:45.4654,lon:9.1866,tz:"Europe/Rome"},
  {n:"Berlin",p:"Allemagne",lat:52.52,lon:13.405,tz:"Europe/Berlin"},
  {n:"Munich",p:"Allemagne",lat:48.1351,lon:11.582,tz:"Europe/Berlin"},
  {n:"Hambourg",p:"Allemagne",lat:53.5753,lon:10.0153,tz:"Europe/Berlin"},
  {n:"Londres",p:"Royaume-Uni",lat:51.5074,lon:-0.1278,tz:"Europe/London"},
  {n:"Amsterdam",p:"Pays-Bas",lat:52.3676,lon:4.9041,tz:"Europe/Amsterdam"},
  {n:"Lisbonne",p:"Portugal",lat:38.7223,lon:-9.1393,tz:"Europe/Lisbon"},
  {n:"Moscou",p:"Russie",lat:55.7558,lon:37.6173,tz:"Europe/Moscow"},
  {n:"New York",p:"États-Unis",lat:40.7128,lon:-74.006,tz:"America/New_York"},
  {n:"Los Angeles",p:"États-Unis",lat:34.0522,lon:-118.2437,tz:"America/Los_Angeles"},
  {n:"Chicago",p:"États-Unis",lat:41.8781,lon:-87.6298,tz:"America/Chicago"},
  {n:"Montréal",p:"Canada",lat:45.5017,lon:-73.5673,tz:"America/Toronto"},
  {n:"Toronto",p:"Canada",lat:43.6511,lon:-79.347,tz:"America/Toronto"},
  {n:"São Paulo",p:"Brésil",lat:-23.5505,lon:-46.6333,tz:"America/Sao_Paulo"},
  {n:"Buenos Aires",p:"Argentine",lat:-34.6037,lon:-58.3816,tz:"America/Argentina/Buenos_Aires"},
  {n:"Mexico",p:"Mexique",lat:19.4326,lon:-99.1332,tz:"America/Mexico_City"},
  {n:"Casablanca",p:"Maroc",lat:33.5731,lon:-7.5898,tz:"Africa/Casablanca"},
  {n:"Tunis",p:"Tunisie",lat:36.819,lon:10.1658,tz:"Africa/Tunis"},
  {n:"Alger",p:"Algérie",lat:36.7538,lon:3.0588,tz:"Africa/Algiers"},
  {n:"Dakar",p:"Sénégal",lat:14.7167,lon:-17.4677,tz:"Africa/Dakar"},
  {n:"Tokyo",p:"Japon",lat:35.6762,lon:139.6503,tz:"Asia/Tokyo"},
  {n:"Pékin",p:"Chine",lat:39.9042,lon:116.4074,tz:"Asia/Shanghai"},
  {n:"Mumbai",p:"Inde",lat:19.076,lon:72.8777,tz:"Asia/Kolkata"},
  {n:"New Delhi",p:"Inde",lat:28.6139,lon:77.209,tz:"Asia/Kolkata"},
  {n:"Dubaï",p:"Émirats Arabes Unis",lat:25.2048,lon:55.2708,tz:"Asia/Dubai"},
  {n:"Beyrouth",p:"Liban",lat:33.8938,lon:35.5018,tz:"Asia/Beirut"},
  {n:"Sydney",p:"Australie",lat:-33.8688,lon:151.2093,tz:"Australia/Sydney"},
  // Algérie
  {n:"Oran",p:"Algérie",lat:35.6969,lon:-0.6331,tz:"Africa/Algiers"},
  {n:"Constantine",p:"Algérie",lat:36.365,lon:6.6147,tz:"Africa/Algiers"},
  {n:"Annaba",p:"Algérie",lat:36.9,lon:7.7667,tz:"Africa/Algiers"},
  {n:"Blida",p:"Algérie",lat:36.4703,lon:2.8277,tz:"Africa/Algiers"},
  {n:"Batna",p:"Algérie",lat:35.5559,lon:6.1742,tz:"Africa/Algiers"},
  {n:"Sétif",p:"Algérie",lat:36.1911,lon:5.4137,tz:"Africa/Algiers"},
  {n:"Tlemcen",p:"Algérie",lat:34.8828,lon:-1.315,tz:"Africa/Algiers"},
  {n:"Béjaïa",p:"Algérie",lat:36.75,lon:5.0667,tz:"Africa/Algiers"},
  {n:"Tizi Ouzou",p:"Algérie",lat:36.7169,lon:4.0497,tz:"Africa/Algiers"},
  {n:"Skikda",p:"Algérie",lat:36.8794,lon:6.9,tz:"Africa/Algiers"},
  {n:"Mostaganem",p:"Algérie",lat:35.9315,lon:0.0892,tz:"Africa/Algiers"},
  {n:"Biskra",p:"Algérie",lat:34.85,lon:5.7333,tz:"Africa/Algiers"},
  // Maroc
  {n:"Rabat",p:"Maroc",lat:34.0209,lon:-6.8417,tz:"Africa/Casablanca"},
  {n:"Marrakech",p:"Maroc",lat:31.6295,lon:-7.9811,tz:"Africa/Casablanca"},
  {n:"Fès",p:"Maroc",lat:34.0331,lon:-5.0003,tz:"Africa/Casablanca"},
  {n:"Tanger",p:"Maroc",lat:35.7595,lon:-5.834,tz:"Africa/Casablanca"},
  {n:"Agadir",p:"Maroc",lat:30.4278,lon:-9.5981,tz:"Africa/Casablanca"},
  {n:"Meknès",p:"Maroc",lat:33.8935,lon:-5.5473,tz:"Africa/Casablanca"},
  {n:"Oujda",p:"Maroc",lat:34.6867,lon:-1.9114,tz:"Africa/Casablanca"},
  {n:"Kénitra",p:"Maroc",lat:34.261,lon:-6.5802,tz:"Africa/Casablanca"},
  // Tunisie
  {n:"Sfax",p:"Tunisie",lat:34.7406,lon:10.7603,tz:"Africa/Tunis"},
  {n:"Sousse",p:"Tunisie",lat:35.8256,lon:10.636,tz:"Africa/Tunis"},
  {n:"Bizerte",p:"Tunisie",lat:37.2744,lon:9.8739,tz:"Africa/Tunis"},
  {n:"Gabès",p:"Tunisie",lat:33.8815,lon:10.0982,tz:"Africa/Tunis"},
  {n:"Kairouan",p:"Tunisie",lat:35.6781,lon:10.0963,tz:"Africa/Tunis"},
  // Afrique subsaharienne
  {n:"Abidjan",p:"Côte d'Ivoire",lat:5.3599,lon:-4.0083,tz:"Africa/Abidjan"},
  {n:"Bamako",p:"Mali",lat:12.6392,lon:-8.0029,tz:"Africa/Bamako"},
  {n:"Cotonou",p:"Bénin",lat:6.3703,lon:2.3912,tz:"Africa/Porto-Novo"},
  {n:"Douala",p:"Cameroun",lat:4.0511,lon:9.7679,tz:"Africa/Douala"},
  {n:"Yaoundé",p:"Cameroun",lat:3.848,lon:11.5021,tz:"Africa/Douala"},
  {n:"Kinshasa",p:"RD Congo",lat:-4.4419,lon:15.2663,tz:"Africa/Kinshasa"},
  {n:"Brazzaville",p:"Congo",lat:-4.2634,lon:15.2429,tz:"Africa/Brazzaville"},
  {n:"Libreville",p:"Gabon",lat:0.4162,lon:9.4673,tz:"Africa/Libreville"},
  {n:"Lomé",p:"Togo",lat:6.1319,lon:1.2228,tz:"Africa/Lome"},
  {n:"Conakry",p:"Guinée",lat:9.6412,lon:-13.5784,tz:"Africa/Conakry"},
  {n:"Niamey",p:"Niger",lat:13.5137,lon:2.1098,tz:"Africa/Niamey"},
  {n:"N'Djamena",p:"Tchad",lat:12.1348,lon:15.0557,tz:"Africa/Ndjamena"},
  {n:"Ouagadougou",p:"Burkina Faso",lat:12.3714,lon:-1.5197,tz:"Africa/Ouagadougou"},
  {n:"Nouakchott",p:"Mauritanie",lat:18.0858,lon:-15.9785,tz:"Africa/Nouakchott"},
  {n:"Antananarivo",p:"Madagascar",lat:-18.8792,lon:47.5079,tz:"Indian/Antananarivo"},
  // Moyen-Orient
  {n:"Le Caire",p:"Égypte",lat:30.0444,lon:31.2357,tz:"Africa/Cairo"},
  {n:"Amman",p:"Jordanie",lat:31.9454,lon:35.9284,tz:"Asia/Amman"},
  {n:"Riyad",p:"Arabie Saoudite",lat:24.7136,lon:46.6753,tz:"Asia/Riyadh"},
  {n:"Doha",p:"Qatar",lat:25.2854,lon:51.531,tz:"Asia/Qatar"},
  {n:"Bagdad",p:"Irak",lat:33.3152,lon:44.3661,tz:"Asia/Baghdad"},
  {n:"Damas",p:"Syrie",lat:33.5138,lon:36.2765,tz:"Asia/Damascus"},
  {n:"Istanbul",p:"Turquie",lat:41.0082,lon:28.9784,tz:"Europe/Istanbul"},
  // Europe
  {n:"Londres",p:"Royaume-Uni",lat:51.5072,lon:-0.1276,tz:"Europe/London"},
  {n:"Berlin",p:"Allemagne",lat:52.52,lon:13.405,tz:"Europe/Berlin"},
  {n:"Madrid",p:"Espagne",lat:40.4168,lon:-3.7038,tz:"Europe/Madrid"},
  {n:"Rome",p:"Italie",lat:41.9028,lon:12.4964,tz:"Europe/Rome"},
  {n:"Lisbonne",p:"Portugal",lat:38.7223,lon:-9.1393,tz:"Europe/Lisbon"},
  {n:"Amsterdam",p:"Pays-Bas",lat:52.3676,lon:4.9041,tz:"Europe/Amsterdam"},
  {n:"Genève",p:"Suisse",lat:46.2044,lon:6.1432,tz:"Europe/Zurich"},
  {n:"Bruxelles",p:"Belgique",lat:50.8503,lon:4.3517,tz:"Europe/Brussels"},
  // Amériques
  {n:"New York",p:"États-Unis",lat:40.7128,lon:-74.006,tz:"America/New_York"},
  {n:"Los Angeles",p:"États-Unis",lat:34.0522,lon:-118.2437,tz:"America/Los_Angeles"}
];

function initVille(iId,sId,latId,lonId,tzId,infoId){
  const inp=document.getElementById(iId), sug=document.getElementById(sId);
  let timer=null;

  // Fuseau horaire par pays (approximatif pour villes étrangères)
  function guessTz(countryCode) {
    const map = {
      'FR':'Europe/Paris','BE':'Europe/Brussels','CH':'Europe/Zurich',
      'LU':'Europe/Luxembourg','MC':'Europe/Monaco','AD':'Europe/Andorra',
      'ES':'Europe/Madrid','IT':'Europe/Rome','DE':'Europe/Berlin',
      'GB':'Europe/London','NL':'Europe/Amsterdam','PT':'Europe/Lisbon',
      'RU':'Europe/Moscow','US':'America/New_York','CA':'America/Toronto',
      'BR':'America/Sao_Paulo','MX':'America/Mexico_City',
      'MA':'Africa/Casablanca','TN':'Africa/Tunis','DZ':'Africa/Algiers',
      'SN':'Africa/Dakar','JP':'Asia/Tokyo','CN':'Asia/Shanghai',
      'IN':'Asia/Kolkata','AE':'Asia/Dubai','LB':'Asia/Beirut',
      'AU':'Australia/Sydney','AR':'America/Argentina/Buenos_Aires',
    };
    return map[countryCode] || 'Europe/Paris';
  }

  async function rechercherVille(q) {
    sug.innerHTML=''; sug.style.display='none';
    if(q.length < 2) return;

    // Afficher indicateur de chargement
    sug.innerHTML='<div class="sugg-item" style="color:var(--texte-doux);font-style:italic">Recherche…</div>';
    sug.style.display='block';

    try {
      // API gouvernementale France (toutes les communes)
      const urlFR = `https://geo.api.gouv.fr/communes?nom=${encodeURIComponent(q)}&fields=nom,centre,codesPostaux,codeDepartement,codeRegion&boost=population&limit=6`;
      const respFR = await fetch(urlFR);
      const dataFR = await respFR.json();

      sug.innerHTML='';
      let resultats = [];

      // Résultats France
      if(dataFR && dataFR.length) {
        dataFR.forEach(c => {
          if(c.centre && c.centre.coordinates) {
            resultats.push({
              label: `${c.nom} (${(c.codesPostaux && c.codesPostaux[0] ? c.codesPostaux[0] : '')} — France)`,
              nom: c.nom,
              pays: 'France',
              lat: c.centre.coordinates[1],
              lon: c.centre.coordinates[0],
              tz: 'Europe/Paris'
            });
          }
        });
      }

      // Si peu de résultats France, chercher aussi dans la liste locale (villes étrangères)
      if(resultats.length < 3) {
        const qN = q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
        const locaux = VILLES.filter(v =>
          v.p !== 'France' &&
          v.n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').startsWith(qN)
        ).slice(0, 4);
        locaux.forEach(v => resultats.push({
          label: `${v.n} — ${v.p}`,
          nom: v.n, pays: v.p,
          lat: v.lat, lon: v.lon, tz: v.tz
        }));
      }

      if(!resultats.length) {
        sug.innerHTML='<div class="sugg-item" style="color:var(--texte-doux);font-style:italic">Aucune ville trouvée</div>';
        sug.style.display='block';
        return;
      }

      resultats.forEach(r => {
        const d = document.createElement('div');
        d.className = 'sugg-item';
        d.textContent = r.label;
        d.onclick = () => {
          inp.value = `${r.nom} (${r.pays})`;
          document.getElementById(latId).value = r.lat;
          document.getElementById(lonId).value = r.lon;
          document.getElementById(tzId).value = r.tz;
          sug.style.display='none';
          if(infoId){
            const i=document.getElementById(infoId);
            i.textContent=`Lat ${r.lat.toFixed(4)} · Lon ${r.lon.toFixed(4)} · Fuseau : ${r.tz}`;
            i.style.display='block';
          }
        };
        sug.appendChild(d);
      });
      sug.style.display='block';

    } catch(err) {
      // Fallback : liste locale si pas de connexion
      sug.innerHTML='';
      const qN = q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
      const res = VILLES.filter(v =>
        v.n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(qN) ||
        v.p.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(qN)
      ).slice(0,7);
      if(!res.length){sug.style.display='none';return;}
      res.forEach(v=>{
        const d=document.createElement('div');
        d.className='sugg-item';
        d.textContent=`${v.n} — ${v.p}`;
        d.onclick=()=>{
          inp.value=`${v.n} (${v.p})`;
          document.getElementById(latId).value=v.lat;
          document.getElementById(lonId).value=v.lon;
          document.getElementById(tzId).value=v.tz;
          sug.style.display='none';
          if(infoId){const i=document.getElementById(infoId);i.textContent=`Lat ${v.lat} · Lon ${v.lon} · Fuseau : ${v.tz}`;i.style.display='block';}
        };
        sug.appendChild(d);
      });
      sug.style.display='block';
    }
  }

  inp.addEventListener('input', () => {
    const q = inp.value.trim();
    clearTimeout(timer);
    if(q.length < 2){sug.innerHTML='';sug.style.display='none';return;}
    // Debounce 350ms pour ne pas spammer l'API
    timer = setTimeout(() => rechercherVille(q), 350);
  });

  document.addEventListener('click', e => {
    if(!inp.contains(e.target) && !sug.contains(e.target)) sug.style.display='none';
  });
}

// Animation rotation SVG
const styleEl = document.createElement('style');
if(styleEl) styleEl.textContent = '@keyframes rot { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }';
document.head.appendChild(styleEl);

window.onload = () => {
  initVille('s-ville','s-sugg','s-lat','s-lon','s-tz','s-coords');
  initVille('y-ville','y-sugg','y-lat','y-lon','y-tz','y-coords');
  initDateAuto('s-date');
  initDateAuto('y-date');
  const yDateCible = document.getElementById('y-date-cible');
  if (yDateCible) initDateAuto('y-date-cible');
  const yHeureInput = document.getElementById('y-heure');
  if (yHeureInput) yHeureInput.addEventListener('input', (e) => {
    let v = e.target.value.replace(/\D/g, '');
    if (v.length >= 3) v = v.slice(0,2) + ':' + v.slice(2,4);
    e.target.value = v;
  });
  majDateCibleSynastrie();
  majInfoPeriodeSynastrie();
  const pDateJour = document.getElementById('p-date-jour');
  if (pDateJour) initDateAuto('p-date-jour');

  // Format auto HH:MM pour l'heure
  const heureInput = document.getElementById('s-heure');
  if (heureInput) heureInput.addEventListener('input', (e) => {
    let v = e.target.value.replace(/\D/g, '');
    if (v.length >= 3) v = v.slice(0,2) + ':' + v.slice(2,4);
    e.target.value = v;
  });

  // Init profils
  rafraichirSelectProfils();
};

/* ===== TABLEAU POSITIONS PLANÉTAIRES ===== */
function dessinerRoueNatale() {
  if (!USER) return;
  const cont = document.getElementById('n-roue');
  if (!cont) return;

  const SIGNES_SYM = ['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'];
  const PL = [
    { cle:'Soleil',  sym:'☉', coul:'#e8c97a' },
    { cle:'Lune',    sym:'☽', coul:'#c084fc' },
    { cle:'Mercure', sym:'☿', coul:'#a78bfa' },
    { cle:'Venus',   sym:'♀', coul:'#f0abfc' },
    { cle:'Mars',    sym:'♂', coul:'#f87171' },
    { cle:'Jupiter', sym:'♃', coul:'#4ade80' },
    { cle:'Saturne', sym:'♄', coul:'#93c5fd' },
    { cle:'Uranus',  sym:'♅', coul:'#67e8f9' },
    { cle:'Neptune', sym:'♆', coul:'#818cf8' },
    { cle:'Pluton',  sym:'♇', coul:'#fb923c' },
  ];

  const taille = 280, cx = taille/2, cy = taille/2;
  const rExt = 130, rSigne = 112, rPlanete = 88, rInt = 68;
  const AS = USER.AS, MC = USER.MC;

  // Longitude -> point sur le cercle (Ascendant fixé à gauche, 9h, sens antihoraire)
  function pt(lon, r) {
    const angle = (180 - (lon - AS)) * Math.PI / 180;
    return { x: cx + r * Math.cos(angle), y: cy - r * Math.sin(angle) };
  }

  let svg = `<svg width="${taille}" height="${taille}" viewBox="0 0 ${taille} ${taille}" xmlns="http://www.w3.org/2000/svg">`;
  svg += `<circle cx="${cx}" cy="${cy}" r="${rExt}" fill="none" stroke="rgba(180,120,255,0.35)" stroke-width="1"/>`;
  svg += `<circle cx="${cx}" cy="${cy}" r="${rInt}" fill="none" stroke="rgba(180,120,255,0.25)" stroke-width="1"/>`;

  // 12 divisions du zodiaque + glyphes de signe
  for (let i = 0; i < 12; i++) {
    const a1 = pt(i * 30, rExt), a2 = pt(i * 30, rInt);
    svg += `<line x1="${a1.x.toFixed(1)}" y1="${a1.y.toFixed(1)}" x2="${a2.x.toFixed(1)}" y2="${a2.y.toFixed(1)}" stroke="rgba(180,120,255,0.2)" stroke-width="1"/>`;
    const s = pt(i * 30 + 15, rSigne);
    svg += `<text x="${s.x.toFixed(1)}" y="${s.y.toFixed(1)}" fill="#c084fc" font-size="12" text-anchor="middle" dominant-baseline="middle">${SIGNES_SYM[i]}</text>`;
  }

  // Axe Ascendant (ligne horizontale gauche-droite en pointillés, marque AS)
  const asG = pt(AS, rExt), asD = pt(AS + 180, rExt);
  svg += `<line x1="${asG.x.toFixed(1)}" y1="${asG.y.toFixed(1)}" x2="${asD.x.toFixed(1)}" y2="${asD.y.toFixed(1)}" stroke="#e8c97a" stroke-width="1.4" stroke-dasharray="3,2"/>`;
  svg += `<text x="${asG.x.toFixed(1)}" y="${asG.y.toFixed(1)}" fill="#e8c97a" font-size="10" font-weight="700" text-anchor="end" dx="-4">AS</text>`;

  // Axe Milieu du Ciel
  const mc = pt(MC, rExt), fc = pt(MC + 180, rExt);
  svg += `<line x1="${mc.x.toFixed(1)}" y1="${mc.y.toFixed(1)}" x2="${fc.x.toFixed(1)}" y2="${fc.y.toFixed(1)}" stroke="#7c3aed" stroke-width="1" stroke-dasharray="2,2"/>`;
  svg += `<text x="${mc.x.toFixed(1)}" y="${mc.y.toFixed(1)}" fill="#a855f7" font-size="10" font-weight="700" text-anchor="middle" dy="-4">MC</text>`;

  // Planètes
  PL.forEach(p => {
    const lon = USER.pos[p.cle];
    if (lon === undefined) return;
    const pos = pt(lon, rPlanete);
    svg += `<circle cx="${pos.x.toFixed(1)}" cy="${pos.y.toFixed(1)}" r="10" fill="rgba(15,12,41,0.85)" stroke="${p.coul}" stroke-width="1"/>`;
    svg += `<text x="${pos.x.toFixed(1)}" y="${pos.y.toFixed(1)}" fill="${p.coul}" font-size="12" text-anchor="middle" dominant-baseline="central">${p.sym}</text>`;
  });

  svg += `</svg>`;
  cont.innerHTML = svg;
}

function afficherTableauPlanetes() {
  if (!USER) return;
  dessinerRoueNatale();

  const SIGNES = ['Bélier','Taureau','Gémeaux','Cancer','Lion','Vierge','Balance','Scorpion','Sagittaire','Capricorne','Verseau','Poissons'];
  const SIGNES_SYM = ['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'];

  const PLANETES = [
    { cle:'Soleil',   nom:'Soleil',   sym:'☉' },
    { cle:'Lune',     nom:'Lune',     sym:'☽' },
    { cle:'Mercure',  nom:'Mercure',  sym:'☿' },
    { cle:'Venus',    nom:'Vénus',    sym:'♀' },
    { cle:'Mars',     nom:'Mars',     sym:'♂' },
    { cle:'Jupiter',  nom:'Jupiter',  sym:'♃' },
    { cle:'Saturne',  nom:'Saturne',  sym:'♄' },
    { cle:'Uranus',   nom:'Uranus',   sym:'♅' },
    { cle:'Neptune',  nom:'Neptune',  sym:'♆' },
    { cle:'Pluton',   nom:'Pluton',   sym:'♇' },
    { cle:'Noeud',    nom:'Nœud ☊',   sym:'☊' },
  ];

  function fmt(d) {
    d = ((d % 360) + 360) % 360;
    const si = Math.floor(d / 30);
    const r  = d % 30;
    const deg = Math.floor(r);
    const min = Math.floor((r - deg) * 60);
    return { deg: `${deg}°${String(min).padStart(2,'0')}`, signe: SIGNES[si], signeSym: SIGNES_SYM[si] };
  }

  function ligne(sym, nom, valDeg) {
    const { deg, signe, signeSym } = fmt(valDeg);
    return `<div class="planete-ligne">
      <span class="planete-sym">${sym}</span>
      <span class="planete-nom">${nom}</span>
      <span class="planete-pos">${deg} ${signe}<span class="planete-signe-sym">${signeSym}</span></span>
    </div>`;
  }

  // Planètes
  const grille = document.getElementById('n-planetes-grille');
  grille.innerHTML = PLANETES.map(p => ligne(p.sym, p.nom, USER.pos[p.cle])).join('');

  // Axes AS / MC
  const axes = document.getElementById('n-planetes-axes');
  axes.innerHTML =
    ligne('AC', 'Ascendant', USER.AS) +
    ligne('MC', 'Milieu du Ciel', USER.MC);
}

/* ===== MODULE FENÊTRE IDÉALE ===== */
let intentionF = null;
let PREMIUM = false; // mis à jour par chargerStatutCompte() depuis le backend, plus un simple bouton de test
let domaineGratuitFenetre = null; // le domaine choisi par un profil gratuit (verrouillé ensuite)

const INTENTIONS = {
  argent:    { label:'Argent',                icone:'💰', desc:'Périodes favorables à un apport d’argent hors revenus habituels ou à une amélioration financière nette' },
  travail:   { label:'Trouver un emploi',    icone:'💼', desc:'Jupiter sur le MC, Soleil et Mercure favorables' },
  investir:  { label:'Investir / Signer',    icone:'📈', desc:'Jupiter, Mercure direct et Saturne stable' },
  amour:     { label:'Rencontre amoureuse',  icone:'💑', desc:'Vénus, Mars et Lune en harmonie' },
  demenager: { label:'Déménager',            icone:'🏠', desc:'Lune, Jupiter et 4e maison favorisés' },
  voyage:    { label:'Grand voyage',         icone:'✈️', desc:'Jupiter, Mercure direct et Sagittaire actif' },
  sante:     { label:'Bien-être / récupération', icone:'🌿', desc:'Périodes de rythme plus soutenant pour le repos, la récupération et les soins déjà décidés avec un professionnel' },
  creation:  { label:'Création / Projet',    icone:'🎨', desc:'Soleil, Vénus et Mercure en soutien' },
  examen:    { label:'Examen / Concours',    icone:'🎓', desc:'Mercure, Jupiter et Soleil en force' },
  enfant:    { label:'Conception / Naissance',icone:'👶', desc:'Vénus, Lune et Jupiter bienveillants' },
};

function selIntent(val, el) {
  if (!PREMIUM) {
    afficherLimiteFenetre();
    ouvrirCompte();
    return;
  }
  intentionF = val;
  document.querySelectorAll('.f-btn').forEach(b => b.classList.remove('actif'));
  el.classList.add('actif');
  masquerLimiteFenetre();
  rafraichirVerrousFenetre();
}

function afficherLimiteFenetre() {
  const m = document.getElementById('f-limite-msg');
  if (m) { m.style.display = 'block'; }
}

function masquerLimiteFenetre() {
  const m = document.getElementById('f-limite-msg');
  if (m) { m.style.display = 'none'; }
}

function rafraichirVerrousFenetre() {
  document.querySelectorAll('#f-intentions .f-btn').forEach(b => {
    b.classList.toggle('f-verrouille', !PREMIUM);
  });
}

// V88 — l'ancien moteur scoreJourFenetre a été retiré.
// Il cumulait des règles fixes (signes lunaires, exclusions, « chance », orbes larges,
// pseudo-Lune progressée) incompatibles avec la règle centrale du site.
// Fenêtre idéale et Comparateur utilisent désormais directement V51/V82 via
// apReconcileIntentScoreV75(), exactement comme les autres modules prévisionnels.


function apIntentDomainsV75(intent){
  // V76 — une intention ne récupère plus des domaines voisins pour « remplir ».
  return ({argent:['money'],travail:['work'],investir:['money'],amour:['couple'],demenager:['home'],voyage:['travel'],sante:['daily'],creation:['projects'],examen:['studies'],enfant:['children']})[intent]||[];
}
function apReconcileIntentScoreV75(jd,intent,baseScore){
  let row=null;
  try{
    const rows=analyserExceptionnelsTousDomainesV51(jd,USER.pos,USER.AS,USER.MC,USER.jd,'general')||[];
    const ds=apIntentDomainsV75(intent);
    row=rows.filter(x=>ds.includes(x.domain)&&Number(x.anchorCount||0)>0).sort((a,b)=>b.force-a.force)[0]||null;
  }catch(e){}
  if(!row)return {score:0,v51:null,eligible:false,signed:0};

  const signed=apSignedDomainScoreV76(row);
  // V80 — le classement d'une fenêtre spécialisée dépend EXCLUSIVEMENT du domaine
  // réellement prouvé. Un excellent score général ou professionnel ne peut plus
  // améliorer artificiellement une fenêtre Argent, Amour, Famille, etc.
  const score=Math.max(0,Math.min(100,50+signed*6));
  const eligible=Number(row.anchorCount||0)>0 && Number(row.force||0)>=2.0;
  return {score,v51:row,eligible,signed};
}

function apDomainTagsV80(row){
  if(!row)return [];
  const tags=[];
  for(const s of (row.signatures||[])){
    if(!s||!s.texte)continue;
    const txt=String(s.texte).replace(/\s+/g,' ').trim();
    if(txt && !tags.includes(txt))tags.push(txt);
    if(tags.length>=6)break;
  }
  return tags;
}

async function lancerFenetre() {
  if (!USER) return;
  if (!intentionF) { affErr('f-err','Choisissez une intention.'); return; }
  if (!intentionCompatibleAge(intentionF,new Date())) {
    affErr('f-err',"Cette intention n'est pas adaptée à l'âge réel de ce profil. Choisissez une intention correspondant à son étape de vie.");
    return;
  }

  document.getElementById('f-err').style.display = 'none';
  document.getElementById('f-btn').disabled = true;
  const pw = document.getElementById('f-pw'), pb = document.getElementById('f-pb'), pl = document.getElementById('f-pl');
  pw.style.display = 'block'; pb.style.width = '0%';

  const intent = INTENTIONS[intentionF];
  const today = new Date();
  const jdAujourdhui = julianDay(today.getFullYear(), today.getMonth()+1, today.getDate(), 12);
  const nbJours = 365 * 10;

  const resultats = [];
  const CHUNK = 30;
  for (let j = 0; j < nbJours; j += CHUNK) {
    for (let k = j; k < Math.min(j + CHUNK, nbJours); k++) {
      const jdJ = jdAujourdhui + k;
      try {
        // V88 — Fenêtre idéale utilise directement le moteur sectoriel unifié.
        // L'ancien score « électionnel » contenait des interdictions arbitraires,
        // une fausse Lune progressée et des orbes très larges ; il n'entre plus dans le classement.
        const coh=apReconcileIntentScoreV75(jdJ,intentionF,0);
        if (coh.eligible && coh.signed > 0) {
          const date = jdVersDate(jdJ);
          const fam=[...new Set([...(coh.v51?.anchorFamilies||[]),...(coh.v51?.coreFamilies||[])])];
          resultats.push({ jd: jdJ, date, score: coh.score, scoreArgent:coh.score, raw: coh.signed, moneyStrength:0, moneyFamilies:intentionF==='argent'?fam:[], tags: apDomainTagsV80(coh.v51), v51:coh.v51 });
        }
      } catch(e) {}
    }
    const pct = Math.round((j / nbJours) * 88);
    pb.style.width = pct + '%';
    pl.textContent = 'Scan ' + pct + '% — ' + Math.round(j/365*12) + ' mois analysés';
    await new Promise(r => setTimeout(r, 0));
  }

  pb.style.width = '92%'; pl.textContent = intentionF==='argent' ? 'Sélection des meilleures périodes financières…' : 'Sélection des fenêtres les plus favorables…';
  await new Promise(r => setTimeout(r, 0));

  const triés = [...resultats].sort((a,b) => b.score - a.score);
  const top = [];

  // V80 — « Argent » utilise exactement le même moteur sectoriel que les autres
  // domaines. Une activation H2/H8 ou du maître de II/VIII peut donc être retenue même
  // si l'ancien score de tags financiers n'avait rien détecté. À l'inverse, un signal
  // pro ou patrimonial non financier ne peut pas entrer dans ce classement.
  if (intentionF === 'argent') {
    const argentTries = [...resultats]
      .filter(r => r.v51 && r.v51.domain==='money' && Number(r.v51.anchorCount||0)>0)
      .sort((a,b) => {
        const fa=Number(a.v51.force||0), fb=Number(b.v51.force||0);
        if(Math.abs(fb-fa)>.05)return fb-fa;
        return (b.scoreArgent||b.score||0)-(a.scoreArgent||a.score||0);
      });

    // D'abord les convergences fortes, puis les périodes marquées réellement financières.
    const forts = argentTries.filter(r => ['fort','exceptionnel'].includes(r.v51.niveau) || Number(r.v51.force||0)>=4.2);
    for (const r of forts) {
      if (top.length >= 5) break;
      if (!top.some(t => Math.abs(t.jd - r.jd) < 45)) top.push(r);
    }
    if (top.length < 5) {
      const marques = argentTries.filter(r => Number(r.v51.force||0)>=2.2);
      for (const r of marques) {
        if (top.length >= 5) break;
        if (!top.some(t => Math.abs(t.jd - r.jd) < 45)) top.push(r);
      }
    }
  } else {
    for (const r of triés) {
      if (top.length >= 5) break;
      if (!top.some(t => Math.abs(t.jd - r.jd) < 45)) top.push(r);
    }
  }

  try {
    window.AP_LAST_WINDOWS = top.map(r => {
      const domIntent=({argent:'finances',travail:'travail',amour:'amour',demenager:'famille',voyage:'voyage',sante:'sante',creation:'general',examen:'general',enfant:'famille',investir:'finances'})[intentionF]||'general';
      const sig=apConvergenceFromRowV76(r.v51,domIntent,r.date);
      const fam=sig&&sig.familles?sig.familles.length:0;
      const rel=fam>=3||(sig&&sig.poids>=7)?'very_convergent':fam>=2||(sig&&sig.poids>=4)?'confirmed':'light';
      return {date:(r.date instanceof Date?r.date:new Date(r.date)).toISOString().slice(0,10), intent:intentionF, score:Math.round(intentionF==='argent'?(r.scoreArgent||r.score):r.score), reliability:rel};
    });
  } catch(e) { window.AP_LAST_WINDOWS=[]; }

  pb.style.width = '96%'; pl.textContent = 'Analyse astrologique en cours…';
  await new Promise(r => setTimeout(r, 0));

  const niveau = s => {
    if (intentionF==='argent') {
      if (s >= 76) return { label:'Très forte', couleur:'#f5e6c0' };
      if (s >= 62) return { label:'Forte', couleur:'#c9a84c' };
      if (s >= 48) return { label:'Favorable', couleur:'#8ac96a' };
      if (s >= 34) return { label:'Intéressante', couleur:'#6a9ac9' };
      return { label:'Modérée', couleur:'#8080a0' };
    }
    if (s >= 91) return { label:'Rarissime', couleur:'#f5e6c0' };
    if (s >= 76) return { label:'Exceptionnel', couleur:'#c9a84c' };
    if (s >= 61) return { label:'Très favorable', couleur:'#8ac96a' };
    if (s >= 41) return { label:'Favorable', couleur:'#6a9ac9' };
    return { label:'Neutre', couleur:'#8080a0' };
  };

  const fmtDate = d => d.toLocaleDateString((typeof apLocale==='function'?apLocale():'fr-FR'), { weekday:'long', day:'numeric', month:'long', year:'numeric' });
  const fmtCourt = d => d.toLocaleDateString((typeof apLocale==='function'?apLocale():'fr-FR'), { day:'numeric', month:'long', year:'numeric' });
  const rangs = ['Pic Absolu','N°2','N°3','N°4','N°5'];

  const container = document.getElementById('f-fenetres');
  container.innerHTML = '';
  if (top.length===0) {
    if(intentionF==='argent'){
      container.innerHTML = '<div class="fenetre-card"><div class="fenetre-rang">Argent</div><div class="fenetre-date">Aucune fenêtre financière nette détectée</div><div class="fenetre-periode">Le scan ne trouve pas de période financière suffisamment confirmée. Le moteur ne remplace pas ce manque de signal par un événement d’un autre domaine.</div></div>';
    }else{
      container.innerHTML = '<div class="fenetre-card"><div class="fenetre-rang">Pertinence du domaine</div><div class="fenetre-date">Aucune fenêtre suffisamment confirmée</div><div class="fenetre-periode">Aucune date ne réunit assez de preuves astrologiques propres à cette intention. Les bons scores d’autres domaines sont volontairement ignorés.</div></div>';
    }
  }

  top.forEach((r, i) => {
    const scoreAffiche = intentionF==='argent' ? (r.scoreArgent||r.score) : r.score;
    const niv = niveau(scoreAffiche);
    const debut = new Date(r.date); debut.setDate(debut.getDate() - 4);
    const fin   = new Date(r.date); fin.setDate(fin.getDate() + 8);
    const tagsHtml = r.tags.map(t => '<span class="fenetre-tag">' + t + '</span>').join('');
    container.innerHTML += '<div class="fenetre-card">'
      + '<div class="fenetre-rang">' + rangs[i] + '</div>'
      + '<div class="fenetre-date">' + fmtDate(r.date) + '</div>'
      + '<div class="fenetre-periode">Fenêtre : du ' + fmtCourt(debut) + ' au ' + fmtCourt(fin) + '</div>'
      + '<div style="margin:0.6rem 0 0.4rem">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.3rem">'
      + '<span style="font-size:0.82rem;text-transform:uppercase;letter-spacing:0.15em;color:' + niv.couleur + '">' + niv.label + '</span>'
      + '<span style="font-family:\'Cormorant Garamond\',serif;font-size:1.15rem;color:' + niv.couleur + ';font-weight:600">' + scoreAffiche + '<span style="font-size:0.9rem;opacity:0.6">/100</span></span>'
      + '</div>'
      + '<div style="background:rgba(0,0,0,0.3);border-radius:2px;height:4px">'
      + '<div style="width:' + scoreAffiche + '%;height:4px;border-radius:2px;background:' + niv.couleur + '"></div>'
      + '</div></div>'
      + '<div class="fenetre-planetes">' + tagsHtml + '</div>'
      + '</div>';
  });

  if(top.length===0){
    document.getElementById('f-rapport').innerHTML = '<div class="ap-notice">Aucune analyse détaillée n\'est générée : aucune fenêtre propre à cette intention ne dépasse le seuil de pertinence. Le moteur refuse de remplacer ce manque de signal par une période forte provenant d\'un autre domaine.</div>';
    pb.style.width='100%';
    setTimeout(() => pw.style.display='none',800);
    document.getElementById('f-res-icone').textContent=intent.icone;
    document.getElementById('f-res-titre').textContent=intent.label+' — '+USER.prenom;
    document.getElementById('f-res-sous').textContent='Aucune fenêtre spécifique suffisamment confirmée · Scan 10 ans';
    document.getElementById('f-form').style.display='none';
    document.getElementById('f-res').style.display='block';
    document.getElementById('f-btn').disabled=false;
    return;
  }

  const topResume = top.map((r,i) => {
    const sc = intentionF==='argent' ? (r.scoreArgent||r.score) : r.score;
    const fam = intentionF==='argent' && (r.moneyFamilies||[]).length ? ' — confirmations financières : ' + r.moneyFamilies.join(', ') : '';
    return (i+1) + '. ' + fmtDate(r.date) + ' — âge ' + (ageAuMoment(r.date)===null?'non déterminé':ageAuMoment(r.date)+' ans') + ' — Score ' + sc + '/100 (' + niveau(sc).label + ')' + fam + ' — ' + r.tags.join(', ');
  }).join('\n');

  const genreLabel = USER.genre==='F'?', femme':USER.genre==='H'?', homme':'';
  const contexteFenetre = contexteAnalyseUniversel(new Date(), true);
  const consigneArgent = intentionF==='argent'
    ? '\n\nRÈGLE SPÉCIALE ARGENT : repère les périodes où un apport financier NON ROUTINIER ou une amélioration financière concrète est plus plausible. EXCLUS le simple versement normal d’un salaire, d’une pension/retraite, d’une allocation habituelle ou d’un revenu récurrent attendu. En revanche, ne sois pas excessivement restrictif : une prime, un bonus, un rappel, une régularisation, un remboursement, une indemnité, un paiement attendu, une vente, une mission ponctuelle, une aide, une hausse réelle de rémunération, un accord financier ou une opération patrimoniale favorable peuvent constituer une fenêtre intéressante même si la somme n’est pas exceptionnelle. Les fenêtres sont classées par force : modérée, intéressante, favorable, forte ou très forte. N’invente jamais la provenance de l’argent si les calculs ne la distinguent pas et ne garantis aucun versement. Ne parle pas de loto, casino ou jeux de hasard sauf demande explicite. ' : '';
  const prompt = USER.prenom + ' (' + USER.dateRaw + ', ' + USER.heure + ', ' + USER.ville + genreLabel + ') cherche la meilleure fenêtre pour : ' + intent.label + '.\n\n' + contexteFenetre + '\n\nCalcul sur 10 ans — meilleures fenêtres identifiées :\n' + (topResume||'Aucune fenêtre suffisamment marquée') + consigneArgent + '\n\nRédige une analyse en 3 paragraphes :\n1. Pourquoi la fenêtre n°1 est particulièrement forte pour CETTE intention, sans dériver vers la famille, le couple ou le travail si ce n’est pas le sujet\n2. Ce que ' + USER.prenom + ' devrait concrètement préparer AVANT cette date\n3. Une mise en garde ou nuance importante\n\nRÈGLES : respecte strictement l’âge à chacune des dates citées ; n’invente aucun scénario adulte pour un enfant ; pour un senior, ne suppose jamais un emploi salarié. Le positif doit être soutenu par les calculs : ne qualifie pas une fenêtre d’exceptionnelle uniquement pour être encourageant.\n\nTon : confiant, direct, chaleureux. Parle à ' + USER.prenom + ' en "tu".';

  try {
    const data = await appelerClaude({ feature:'window', featureContext:{intent:intentionF,label:intent.label,horizon:'10 ans'}, model:'claude-sonnet-4-6', max_tokens:1000,
        system:'Tu es un astrologue expert en timing. Règle absolue : l’intention choisie ne crée jamais une fenêtre. Tu expliques uniquement les dates déjà confirmées par les ancres astrologiques propres à cette intention ; tu ignores les bons scores d’autres domaines et tu ne les adaptes jamais. Tu respectes l’âge et l’étape de vie et tu n’inventes pas d’événement. Aucun domaine n’est prioritaire par défaut.',
        messages:[{role:'user',content:prompt}]});
    document.getElementById('f-rapport').innerHTML = formatRapport(texteClaude(data) || '');
  } catch(e) { document.getElementById('f-rapport').innerHTML = '<p>Analyse IA indisponible.</p>'; }

  pb.style.width = '100%';
  setTimeout(() => pw.style.display = 'none', 1000);

  const scoreMax5 = top[0] ? (intentionF==='argent' ? (top[0].scoreArgent||top[0].score||0) : (top[0].score||0)) : 0;
  const niv0 = niveau(scoreMax5);
  document.getElementById('f-res-icone').textContent = intent.icone;
  document.getElementById('f-res-titre').textContent = intent.label + ' — ' + USER.prenom;
  document.getElementById('f-res-sous').textContent = intentionF==='argent'
    ? (top.length ? 'Période Argent la plus marquée : ' + scoreMax5 + '/100 · ' + niv0.label + ' · Scan 10 ans' : 'Aucune fenêtre financière nette détectée · Scan 10 ans')
    : 'Meilleure fenetre : ' + scoreMax5 + '/100 · ' + niv0.label + ' · Scan 10 ans';
  document.getElementById('f-form').style.display = 'none';
  document.getElementById('f-res').style.display = 'block';
  document.getElementById('f-btn').disabled = false;
}

function resetFenetre() {
  document.getElementById('f-res').style.display = 'none';
  document.getElementById('f-form').style.display = 'block';
  intentionF = null;
  document.querySelectorAll('.f-btn').forEach(b => b.classList.remove('actif'));
  document.getElementById('f-pw').style.display = 'none';
  document.getElementById('f-pb').style.width = '0%';
  document.getElementById('f-fenetres').innerHTML = '';
  document.getElementById('f-rapport').innerHTML = '';
}


/* ===== MODULE ÉVÉNEMENTS ===== */

function resetEvenements() {
  document.getElementById('ev-res').style.display = 'none';
  document.getElementById('ev-form').style.display = 'block';
  document.getElementById('ev-alertes').innerHTML = '';
  const evCycles=document.getElementById('ev-cycles'); if(evCycles) evCycles.innerHTML='';
  const evCal=document.getElementById('ev-calendrier'); if(evCal) evCal.innerHTML='';
  document.getElementById('ev-rapport').innerHTML = '';
}


// ============================================================
// SYNASTRIE — v24 : mode professionnel réellement séparé
// ============================================================
function rafraichirLockSynastrie() {
  const lock = document.getElementById('y-lock');
  const form = document.getElementById('y-form');
  const res = document.getElementById('y-res');
  if (!lock || !form || !res) return;
  if (PREMIUM) {
    lock.style.display = 'none';
    if (res.style.display !== 'block') form.style.display = 'block';
  } else {
    lock.style.display = 'block';
    form.style.display = 'none';
    res.style.display = 'none';
  }
}

function resetSynastrie() {
  window.ASTRO_SYNASTRIE_FORCE_PRO = false;
  if (document.documentElement) document.documentElement.removeAttribute('data-synastrie-mode');
  document.getElementById('y-res').style.display = 'none';
  document.getElementById('y-form').style.display = 'block';
  document.getElementById('y-rapport').innerHTML = '';
  const yf = document.getElementById('y-fenetres'); if (yf) yf.innerHTML = '';
  const yt = document.getElementById('y-rapport-titre'); if (yt) yt.textContent = 'Votre synastrie';
  document.getElementById('y-err').style.display = 'none';
  yActualiserLibellesSynastrie();
}

function yTypeRelationActuelLegacyV25() {
  const sel = document.getElementById('y-type-relation');
  return sel ? String(sel.value || '').toLowerCase() : '';
}

function yModeProStrictLegacyV25() {
  const sel = document.getElementById('y-type-relation');
  if (!sel) return window.ASTRO_SYNASTRIE_FORCE_PRO === true || window.ASTRO_SYNASTRIE_LAST_MODE === 'pro';
  const val = String(sel.value || '').toLowerCase().trim();
  const txt = String(sel.options && sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex].textContent : '').toLowerCase();
  return val === 'pro' || val === 'professionnel' || txt.indexOf('profession') >= 0 || window.ASTRO_SYNASTRIE_FORCE_PRO === true || window.ASTRO_SYNASTRIE_LAST_MODE === 'pro';
}

function yEstRelationProLegacyV25(relationLabel) {
  const lib = String(relationLabel || '').toLowerCase();
  return yModeProStrict() || lib === 'pro' || lib.indexOf('profession') >= 0 || lib.indexOf('travail') >= 0 || lib.indexOf('collaboration') >= 0;
}

function yActualiserLibellesSynastrieLegacyV25() {
  const pro = yTypeRelationActuel() === 'pro';
  const btnCompat = document.getElementById('y-btn');
  const btnPrev = document.getElementById('y-prev-btn');
  const info = document.getElementById('y-periode-info');
  const titreRapport = document.getElementById('y-rapport-titre');
  const diag = document.getElementById('y-mode-pro-diagnostic');
  if (diag) diag.style.display = pro ? 'block' : 'none';
  if (btnCompat) btnCompat.innerHTML = pro ? '☽ Analyser la relation professionnelle' : '♥ Analyser la synastrie';
  if (btnPrev) btnPrev.innerHTML = pro ? '☽ Prévisions relationnelles' : '☽ Prévisions relationnelles';
  if (titreRapport && titreRapport.textContent === 'Votre synastrie') titreRapport.textContent = pro ? 'Synastrie professionnelle' : 'Votre synastrie';
  if (info) majInfoPeriodeSynastrie();
}

function yEsc(v) {
  return String(v == null ? '' : v).replace(/[&<>\"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c] || c));
}
function yNorm(d) { return ((d % 360) + 360) % 360; }
function yEcart(a,b) { let d = Math.abs(yNorm(a)-yNorm(b)); return d > 180 ? 360-d : d; }
function yDateFr(date) { return date.toLocaleDateString((typeof apLocale==='function'?apLocale():'fr-FR'), {weekday:'long', day:'numeric', month:'long', year:'numeric'}); }
function yDateCourte(date) { return date.toLocaleDateString((typeof apLocale==='function'?apLocale():'fr-FR'), {day:'numeric', month:'short', year:'numeric'}); }
function yMoisFr(date) { return date.toLocaleDateString((typeof apLocale==='function'?apLocale():'fr-FR'), {month:'long', year:'numeric'}); }
function yParseDateFr(raw) {
  const iso = parseDate(raw || '');
  if (!iso) return null;
  const [y,m,d] = iso.split('-').map(Number);
  const dt = new Date(y, m-1, d);
  return isNaN(dt.getTime()) ? null : dt;
}

function majDateCibleSynastrie() {
  const sel = document.getElementById('y-periode');
  const wrap = document.getElementById('y-date-cible-wrap');
  if (!sel || !wrap) return;
  wrap.style.display = sel.value === 'date' ? 'block' : 'none';
}

// V88 : ancienne définition majInfoPeriodeSynastrie supprimée (doublon legacy).


function yAspect(lonTransit, lonNatal, orbMax) {
  const aspects = [
    {a:0, nature:'fusion'}, {a:60, nature:'facile'}, {a:90, nature:'tension'},
    {a:120, nature:'facile'}, {a:180, nature:'face-a-face'}
  ];
  let best = null;
  for (const asp of aspects) {
    const orb = Math.abs(yEcart(lonTransit, lonNatal) - asp.a);
    if (orb <= orbMax && (!best || orb < best.orb)) best = {...asp, orb};
  }
  return best;
}

function yLirePartenaireSynastrie() {
  const prenom2  = document.getElementById('y-prenom').value.trim();
  const dateRaw2 = document.getElementById('y-date').value.trim();
  const heureRaw2= document.getElementById('y-heure').value.trim();
  const genre2El=document.getElementById('y-genre');
  const genre2=genre2El?genre2El.value:'N';
  const lat2 = parseFloat(document.getElementById('y-lat').value);
  const lon2 = parseFloat(document.getElementById('y-lon').value);
  const tz2  = document.getElementById('y-tz').value;
  const ville2 = document.getElementById('y-ville').value.trim();
  if (!USER) { affErr('y-err','Génère d’abord ton propre portrait natal (onglet Portrait) avant d’analyser la relation.'); return null; }
  if (!PREMIUM) { rafraichirLockSynastrie(); return null; }
  if (!prenom2) { affErr('y-err','Indiquez le prénom.'); return null; }
  const dateISO2 = parseDate(dateRaw2);
  if (!dateISO2) { affErr('y-err','Format de date invalide. Ex : 12/05/1980'); return null; }
  const heureMatch2 = heureRaw2.match(/^(\d{1,2}):(\d{2})$/);
  if (!heureMatch2) { affErr('y-err','Format d\'heure invalide. Ex : 14:20'); return null; }
  if (isNaN(lat2) || isNaN(lon2)) { affErr('y-err','Choisissez la ville dans la liste.'); return null; }
  const heure2 = `${heureMatch2[1].padStart(2,'0')}:${heureMatch2[2]}`;
  const u2 = convUTC(dateISO2, heure2, tz2);
  const jd2 = julianDay(u2.y, u2.m, u2.d, u2.h);
  const pos2 = calcPos(jd2);
  const axes2 = calcASMC(jd2, lat2, lon2);
  return { prenom2, dateRaw2, dateISO2, heure2, ville2, tz2, genre2, lat2, lon2, jd2, pos2, AS2:axes2.AS, MC2:axes2.MC };
}


async function analyserSynastrie() {
  document.getElementById('y-err').style.display = 'none';
  if (!USER) { affErr('y-err','Génère d’abord ton propre portrait natal (onglet Portrait) avant de faire une synastrie.'); return; }
  if (!PREMIUM) { rafraichirLockSynastrie(); return; }
  const part = yLirePartenaireSynastrie();
  if (!part) return;
  const mode = yModeRelationV26();
  const cfg = yCfgRelationV26(mode);
  if(!relationCompatibleAge(mode,USER.dateISO,part.dateISO2,new Date())){
    affErr('y-err',"Ce type de relation n'est pas adapté à l'âge réel d'au moins un des deux profils. Pour un enfant, utilisez plutôt Famille ou Amitié.");
    return;
  }
  window.ASTRO_SYNASTRIE_LAST_MODE = mode;
  window.ASTRO_SYNASTRIE_FORCE_PRO = mode === 'pro';
  if (document.documentElement) document.documentElement.setAttribute('data-synastrie-mode', mode);

  const btn = document.getElementById('y-btn');
  if (btn) btn.disabled = true;
  const pw=document.getElementById('y-pw'),pb=document.getElementById('y-pb'),pl=document.getElementById('y-pl');
  pw.style.display='block'; pb.style.width='30%'; pl.textContent='Calcul de la '+cfg.compatTitle.toLowerCase()+'…';

  const SIGNES=['Bélier','Taureau','Gémeaux','Cancer','Lion','Vierge','Balance','Scorpion','Sagittaire','Capricorne','Verseau','Poissons'];
  const fmt=d=>{d=((d%360)+360)%360;const s=Math.floor(d/30),r=d%30,deg=Math.floor(r),min=Math.floor((r-deg)*60);return`${deg}°${String(min).padStart(2,'0')} ${SIGNES[s]}`;};
  const listeA = Object.entries(USER.pos).map(([n,d])=>`${n} : ${fmt(d)}`).join('\n');
  const listeB = Object.entries(part.pos2).map(([n,d])=>`${n} : ${fmt(d)}`).join('\n');
  pb.style.width='60%'; pl.textContent='Paquita consulte les astres…';

  const contexteParMode = {
    couple: `Il s'agit d'une relation amoureuse ou de couple existante. Tu peux parler de lien affectif, dynamique de couple, rapprochement, tensions et stabilité.`,
    rencontre: `Il s'agit d'une rencontre ou d'un début de relation. Analyse l'attirance, le rythme, les signaux d'ouverture, les risques de projection trop rapide et la façon d'approcher l'autre sans forcer.`,
    ex: `Il s'agit d'une relation passée. N'écris pas comme si les personnes étaient encore en couple. Analyse le lien ancien, la mémoire émotionnelle, les frontières, les risques de réactivation, la possibilité de clarification et le recul nécessaire.`,
    compliquee: `Il s'agit d'une relation compliquée. Analyse les zones d'ambiguïté, les non-dits, les tensions, les besoins de cadre, les points d'apaisement et les limites à poser.`,
    amitie: `Il s'agit d'une amitié. Interdiction de vocabulaire amoureux ou sexuel. Analyse la complicité, la disponibilité, la confiance amicale, les malentendus, la loyauté et le respect du rythme de chacun.`,
    famille: `Il s'agit d'une relation familiale. Interdiction de vocabulaire amoureux, sexuel ET amical. N'utilise jamais les mots amitié, ami, amie, amical ou amicale. Analyse exclusivement le lien familial : rôles familiaux, responsabilités, place de chacun, schémas anciens, loyautés familiales, apaisement, soutien et limites.`,
    pro: `Il s'agit d'une relation professionnelle. Interdiction absolue d'utiliser : amour, désir, attirance, affectif, amoureux, couple, séduction, passion, tendresse, jalousie, rupture sentimentale. Analyse uniquement la collaboration, la communication professionnelle, la hiérarchie éventuelle, les responsabilités, les délais, les consignes, la stratégie, les rapports de force professionnels et les opportunités de travail.`
  };
  const titresParMode = {
    couple:['DYNAMIQUE DU COUPLE','CE QUI RAPPROCHE','CE QUI DEMANDE DE L’ATTENTION','CONSEIL RELATIONNEL'],
    rencontre:['DYNAMIQUE DE RENCONTRE','CE QUI ATTIRE OU OUVRE','CE QUI PEUT FREINER','CONSEIL POUR APPROCHER'],
    ex:['DYNAMIQUE DU LIEN PASSÉ','CE QUI PEUT S’APAISER','CE QUI PEUT SE RÉACTIVER','CONSEIL DE CADRE'],
    compliquee:['DYNAMIQUE DE LA RELATION COMPLIQUÉE','POINTS D’APAISEMENT','ZONES À CADRER','CONSEIL DE CLARIFICATION'],
    amitie:['DYNAMIQUE AMICALE','POINTS DE COMPLICITÉ','RISQUES DE MALENTENDU','CONSEIL AMICAL'],
    famille:['DYNAMIQUE FAMILIALE','POINTS D’APAISEMENT','RESPONSABILITÉS ET SENSIBILITÉS','CONSEIL FAMILIAL'],
    pro:['DYNAMIQUE PROFESSIONNELLE','POINTS D’APPUI POUR COLLABORER','RISQUES PROFESSIONNELS À CADRER','COMMUNICATION, HIÉRARCHIE ET RESPONSABILITÉS','CONSEIL OPÉRATIONNEL']
  };
  const titres = titresParMode[mode] || titresParMode.couple;
  const sections = titres.map((t,i)=>`${i+1}. ${t}`).join('\n');

  const ageA=ageDepuisISO(USER.dateISO,new Date()), ageB=ageDepuisISO(part.dateISO2,new Date());
  const genreSynA=contexteGenrePour(ageA,USER.genre||'N',USER.prenom);
  const genreSynB=contexteGenrePour(ageB,part.genre2||'N',part.prenom2);
  const prompt = `Compare les thèmes astrologiques de ${USER.prenom} et ${part.prenom2} pour une synastrie de type : ${cfg.label}.\n\nÂges actuels : ${USER.prenom} ${ageA===null?'non déterminé':ageA+' ans'} ; ${part.prenom2} ${ageB===null?'non déterminé':ageB+' ans'}. Respecte strictement ces âges : aucun vocabulaire amoureux, sexuel, professionnel ou de responsabilité adulte incompatible avec l'âge.\n${genreSynA}\n${genreSynB}\n\n${contexteParMode[mode] || contexteParMode.couple}\n\nThème de ${USER.prenom} :\nAscendant : ${fmt(USER.AS)} · MC : ${fmt(USER.MC)}\n${listeA}\n\nThème de ${part.prenom2} :\nAscendant : ${fmt(part.AS2)} · MC : ${fmt(part.MC2)}\n${listeB}\n\nRédige une analyse en sections :\n${sections}\n\nRÈGLES ABSOLUES :\n- Le type choisi est un FILTRE DE PERTINENCE, pas un prétexte pour réécrire tous les aspects.\n- Ne retiens que les configurations réellement pertinentes pour ${cfg.label}. Si une configuration concerne surtout un autre contexte, omets-la au lieu de l'adapter.\n- Le vocabulaire doit correspondre au type choisi : ${cfg.label}.\n- Ne parle pas comme un couple amoureux si le type choisi n'est pas couple ou rencontre.\n- Aucun jargon technique lourd : explique concrètement.\n- Parle directement à ${USER.prenom}.\n- Ton honnête, utile, nuancé, concret.\n- 3 à 5 phrases par section.`;

  try {
    const data = await appelerClaude({
      feature: 'synastry',
      featureContext: { relation: mode, label: cfg.label },
      model: 'claude-sonnet-4-6', max_tokens: mode === 'pro' ? 2200 : 1800,
      system: `Tu es un astrologue expérimenté. Règle centrale : tu identifies d'abord ce que les configurations soutiennent réellement, puis tu filtres selon le type ${cfg.label}. Tu ne transformes jamais une configuration d'un autre contexte pour la faire entrer dans le contexte choisi. Tu ne mélanges jamais relation professionnelle, amicale, familiale et couple amoureux. Tu n’attribues jamais à un enfant une dynamique de couple, de sexualité ou de travail adulte. Le sexe/genre sert aux pronoms et uniquement à contextualiser un sujet déjà pertinent ; il ne change pas les calculs astrologiques et ne justifie jamais un stéréotype.`,
      messages: [{role:'user', content: prompt}]
    });
    let html = yBadgeModeV26(mode) + formatRapport(texteClaude(data) || 'Erreur');
    html = yForcerTexteSelonModeV26(html, mode);
    document.getElementById('y-fenetres').innerHTML = '';
    document.getElementById('y-rapport').innerHTML = html;
    document.getElementById('y-rapport-titre').textContent = cfg.compatTitle;
    document.getElementById('y-res-titre').textContent = `${USER.prenom} & ${part.prenom2} — ${cfg.label}`;
    document.getElementById('y-res-sous').textContent = `${cfg.label} · ${part.dateRaw2} · ${part.heure2} · ${part.ville2}`;
    document.getElementById('y-form').style.display = 'none';
    document.getElementById('y-res').style.display = 'block';
  } catch(e) { affErr('y-err','Erreur API : ' + messageErreurApiIOS(e)); }

  pb.style.width='100%'; setTimeout(()=>pw.style.display='none',800);
  if (btn) btn.disabled = false;
}


function yPointsRelationLegacyV25(part, modePro=false) {
  const a = USER;
  const b = part;
  const labels = modePro ? {
    Soleil:'rôle / place professionnelle', Lune:'climat humain / disponibilité', Venus:'qualité de coopération', Mars:'initiative / réactivité opérationnelle', Ascendant:'positionnement professionnel', Descendant:'mode de collaboration'
  } : {
    Soleil:'identité', Lune:'émotionnel', Venus:'affectif', Mars:'désir / réaction', Ascendant:'présence', Descendant:'lien à l’autre'
  };
  return [
    {qui:a.prenom, cle:'Soleil', label:labels.Soleil, lon:a.pos.Soleil},
    {qui:a.prenom, cle:'Lune', label:labels.Lune, lon:a.pos.Lune},
    {qui:a.prenom, cle:'Venus', label:labels.Venus, lon:a.pos.Venus},
    {qui:a.prenom, cle:'Mars', label:labels.Mars, lon:a.pos.Mars},
    {qui:a.prenom, cle:'Ascendant', label:labels.Ascendant, lon:a.AS},
    {qui:a.prenom, cle:'Descendant', label:labels.Descendant, lon:yNorm(a.AS+180)},
    {qui:b.prenom2, cle:'Soleil', label:labels.Soleil, lon:b.pos2.Soleil},
    {qui:b.prenom2, cle:'Lune', label:labels.Lune, lon:b.pos2.Lune},
    {qui:b.prenom2, cle:'Venus', label:labels.Venus, lon:b.pos2.Venus},
    {qui:b.prenom2, cle:'Mars', label:labels.Mars, lon:b.pos2.Mars},
    {qui:b.prenom2, cle:'Ascendant', label:labels.Ascendant, lon:b.AS2},
    {qui:b.prenom2, cle:'Descendant', label:labels.Descendant, lon:yNorm(b.AS2+180)}
  ];
}

function yThemeTransit(trCle, aspNature, delta, modePro) {
  if (modePro) {
    if (trCle === 'Venus') return 'coopération professionnelle';
    if (trCle === 'Jupiter') return 'opportunité et appui professionnel';
    if (trCle === 'Soleil') return 'place, rôle et reconnaissance';
    if (trCle === 'Mercure') return aspNature === 'tension' ? 'consignes à clarifier' : 'communication professionnelle';
    if (trCle === 'Mars') return delta < 0 ? 'tension opérationnelle' : 'initiative et exécution';
    if (trCle === 'Saturne') return delta < 0 ? 'cadre lourd ou distance hiérarchique' : 'cadre, responsabilités et délais';
    if (trCle === 'Uranus') return delta < 0 ? 'instabilité organisationnelle' : 'changement et autonomie';
    if (trCle === 'Neptune') return delta < 0 ? 'flou à clarifier' : 'écoute et coopération souple';
    if (trCle === 'Pluton') return delta < 0 ? 'rapport de force professionnel' : 'réorganisation stratégique';
    if (trCle === 'Lune') return delta < 0 ? 'climat humain sensible' : 'disponibilité professionnelle';
    return 'dynamique professionnelle';
  }
  if (['Venus','Jupiter'].includes(trCle)) return trCle === 'Venus' ? 'rapprochement affectif' : 'ouverture et confiance';
  if (trCle === 'Soleil') return 'mise en lumière';
  if (trCle === 'Mercure') return aspNature === 'tension' ? 'malentendus à clarifier' : 'dialogue facilité';
  if (trCle === 'Mars') return delta < 0 ? 'réactivité / friction' : 'désir et élan';
  if (trCle === 'Saturne') return delta < 0 ? 'pression ou distance' : 'consolidation';
  if (trCle === 'Uranus') return delta < 0 ? 'instabilité / besoin d’air' : 'nouveauté stimulante';
  if (trCle === 'Neptune') return delta < 0 ? 'flou émotionnel' : 'douceur et inspiration';
  if (trCle === 'Pluton') return delta < 0 ? 'intensité / rapport de force' : 'transformation profonde';
  if (trCle === 'Lune') return delta < 0 ? 'sensibilité accrue' : 'réceptivité émotionnelle';
  return 'climat relationnel';
}

function yScoreTransitRelationLegacyV25(posT, points, modePro=false) {
  const transits = [
    {cle:'Soleil', nom:'Soleil', poids:1.1}, {cle:'Lune', nom:'Lune', poids:0.7}, {cle:'Mercure', nom:'Mercure', poids:0.9},
    {cle:'Venus', nom:'Vénus', poids:2.3}, {cle:'Mars', nom:'Mars', poids:1.8}, {cle:'Jupiter', nom:'Jupiter', poids:2.1},
    {cle:'Saturne', nom:'Saturne', poids:2.5}, {cle:'Uranus', nom:'Uranus', poids:2.0}, {cle:'Neptune', nom:'Neptune', poids:1.8}, {cle:'Pluton', nom:'Pluton', poids:2.1}
  ];
  let score = 0;
  const themes = [];
  const touches = [];
  for (const tr of transits) {
    const lonT = posT[tr.cle];
    if (lonT === undefined) continue;
    for (const pt of points) {
      const asp = yAspect(lonT, pt.lon, tr.cle === 'Lune' ? 2.5 : 1.5);
      if (!asp) continue;
      let delta = 0;
      const cibleRelation = ['Lune','Venus','Mars','Descendant','Ascendant'].includes(pt.cle);
      const cibleNoyau = ['Soleil','Lune','Ascendant','Descendant'].includes(pt.cle);
      if (['Venus','Jupiter'].includes(tr.cle)) delta = (asp.nature === 'tension' ? 0.8 : 2.0) * tr.poids * (cibleRelation ? 1.15 : 1);
      else if (tr.cle === 'Soleil') delta = (asp.nature === 'tension' ? 0.4 : 1.0) * tr.poids;
      else if (tr.cle === 'Mercure') delta = (asp.nature === 'tension' ? -0.4 : 1.0) * tr.poids;
      else if (tr.cle === 'Mars') delta = (asp.nature === 'tension' ? -1.5 : 1.4) * tr.poids * (cibleRelation ? 1.2 : 1);
      else if (tr.cle === 'Saturne') delta = (asp.nature === 'tension' || asp.nature === 'face-a-face' ? -2.0 : 0.8) * tr.poids * (cibleNoyau ? 1.2 : 1);
      else if (tr.cle === 'Uranus') delta = (asp.nature === 'tension' || asp.nature === 'face-a-face' ? -1.6 : 0.9) * tr.poids;
      else if (tr.cle === 'Neptune') delta = (asp.nature === 'tension' || asp.nature === 'face-a-face' ? -1.4 : 0.8) * tr.poids * (cibleRelation ? 1.2 : 1);
      else if (tr.cle === 'Pluton') delta = (asp.nature === 'tension' || asp.nature === 'face-a-face' ? -1.8 : 0.9) * tr.poids * (cibleRelation ? 1.25 : 1);
      else if (tr.cle === 'Lune') delta = (asp.nature === 'tension' ? -0.7 : 0.8) * tr.poids;
      const precision = Math.max(0.35, 1.6 - asp.orb) / 1.6;
      delta *= precision;
      const theme = yThemeTransit(tr.cle, asp.nature, delta, modePro);
      score += delta;
      touches.push({tr:tr.nom, qui:pt.qui, point:pt.label, delta, theme});
      if (theme) themes.push(theme);
    }
  }
  const byTheme = {};
  touches.forEach(t => {
    if (!byTheme[t.theme]) byTheme[t.theme] = new Set();
    byTheme[t.theme].add(t.qui);
  });
  Object.entries(byTheme).forEach(([theme,set]) => {
    const sensible = theme.includes('friction') || theme.includes('tension') || theme.includes('distance') || theme.includes('flou') || theme.includes('instabilité') || theme.includes('rapport de force') || theme.includes('cadre lourd');
    if (set.size >= 2) score += sensible ? -1.4 : 1.8;
  });
  const themeScore = {};
  touches.forEach(t => { if (t.theme) themeScore[t.theme] = (themeScore[t.theme] || 0) + Math.abs(t.delta || 0); });
  const uniques = Object.keys(themeScore).sort((a,b) => themeScore[b] - themeScore[a]).slice(0,5);
  return { score, themes: uniques, touches };
}

function yForcerResultatPro(r) {
  if (!r) return r;
  const mapTheme = t => yLibThemePro(t);
  r.themes = (r.themes || []).map(mapTheme);
  r.touches = (r.touches || []).map(t => ({...t, theme:mapTheme(t.theme), point:yPointPro(t.point)}));
  return r;
}

async function yScannerRelationLegacyV25(part, debut, jours, onProg, relationLabel='') {
  const modePro = yEstRelationPro(relationLabel);
  const points = yPointsRelation(part, modePro);
  const res = [];
  const jd0 = julianDay(debut.getFullYear(), debut.getMonth()+1, debut.getDate(), 12);
  for (let j=0; j<jours; j++) {
    const jd = jd0 + j;
    const date = jdVersDate(jd);
    const posT = calcPos(jd);
    let sc = yScoreTransitRelation(posT, points, modePro);
    if (modePro) sc = yForcerResultatPro(sc);
    res.push({date, jd, score:sc.score, themes:sc.themes, touches:sc.touches});
    if (j % 10 === 0 && onProg) { onProg(j / jours); await new Promise(r=>setTimeout(r,0)); }
  }
  if (onProg) onProg(1);
  return res;
}

// V77 — Déduplication réelle des prévisions Relations.
// On ne sélectionne plus plusieurs journées appartenant au même transit :
// on regroupe d'abord les journées en CYCLES astrologiques distincts.
function yJoursEcartRelation(a,b){ return Math.abs((a-b)/86400000); }
function yGapCycleRelation(transit){
  const t=String(transit||'').toLowerCase();
  if(t.includes('lune')) return 3;
  if(t.includes('soleil')) return 15;
  if(t.includes('mercure')) return 45;
  if(t.includes('vénus') || t.includes('venus')) return 70;
  if(t.includes('mars')) return 120;
  if(t.includes('jupiter')) return 260;
  if(t.includes('saturne')) return 450;
  return 650; // Uranus, Neptune, Pluton : un même cycle peut couvrir plusieurs passages rétrogrades sur plus d'un an.
}
function yGapPassageRelation(transit){
  const t=String(transit||'').toLowerCase();
  if(t.includes('lune')) return 1;
  if(t.includes('soleil')) return 3;
  if(t.includes('mercure')) return 7;
  if(t.includes('vénus') || t.includes('venus')) return 10;
  if(t.includes('mars')) return 20;
  if(t.includes('jupiter')) return 30;
  return 45;
}
function yCleCycleRelation(r){
  const t=yTouchePrincipale(r);
  if(!t) return null;
  const cleTheme=yCleThemeModeV26(t.theme||'');
  const tr=t.trCle||t.tr||'Transit';
  const asp=(t.aspect===0 || t.aspect) ? t.aspect : 'x';
  const d=Number(t.delta||0);
  const sens=d>.05?'pos':d<-.05?'neg':'mix';
  // Pas de nom de personne dans la clé : un même transit qui active le même axe chez
  // les deux thèmes appartient au même phénomène relationnel, pas à deux prévisions.
  return `${tr}|${t.clePoint||t.point||'point'}|${asp}|${cleTheme}|${sens}`;
}
function yAspectTexteRelation(a){
  const n=Number(a);
  if(n===0) return 'conjonction';
  if(n===60) return 'sextile';
  if(n===90) return 'carré';
  if(n===120) return 'trigone';
  if(n===180) return 'opposition';
  return 'aspect';
}
function yConstruireCyclesRelation(liste){
  const groupes=new Map();
  (liste||[]).forEach(r=>{
    if(!r || !r.relevant || !r.touches || !r.touches.length) return;
    const cle=yCleCycleRelation(r);
    if(!cle) return;
    const top=yTouchePrincipale(r);
    if(!groupes.has(cle)) groupes.set(cle,{cle,topBase:top,rows:[]});
    groupes.get(cle).rows.push(r);
  });

  const cycles=[];
  groupes.forEach(g=>{
    const rows=g.rows.slice().sort((a,b)=>a.date-b.date);
    const gapMax=yGapCycleRelation(g.topBase && g.topBase.tr);
    let paquet=[];
    const fermer=()=>{
      if(!paquet.length) return;
      // Le pic est le jour où le signal relationnel global est le plus fort.
      const peak=paquet.slice().sort((a,b)=>Math.abs(b.score||0)-Math.abs(a.score||0))[0];
      const top=yTouchePrincipale(peak) || g.topBase;
      const topDelta=Number(top&&top.delta||0);
      const cyclePolarity=topDelta>.05?'positive':topDelta<-.05?'difficile':'mixte';
      const positif=cyclePolarity==='positive';
      const force=Math.max(...paquet.map(r=>Math.abs(r.score||0)),0);
      if(force<1.2){ paquet=[]; return; }

      const themeMap={};
      paquet.forEach(r=>yAjouterThemes(themeMap,r.themes,Math.max(1,Math.abs(r.score||0))));
      const themes=yThemesDominants(themeMap,3);

      // Passages exacts : on garde seulement les maxima réellement séparés,
      // jamais une carte par jour pour un transit lent.
      const passageGap=yGapPassageRelation(top && top.tr);
      const passages=[];
      paquet.slice().sort((a,b)=>Math.abs(b.score||0)-Math.abs(a.score||0)).forEach(r=>{
        if(passages.length>=4) return;
        if(passages.every(x=>yJoursEcartRelation(x.date,r.date)>=passageGap)) passages.push(r);
      });
      passages.sort((a,b)=>a.date-b.date);

      // Activations astrologiques distinctes du cycle (maximum 3), pour expliquer sans répéter.
      const touchMap=new Map();
      paquet.forEach(r=>(r.touches||[]).forEach(t=>{
        const k=`${t.trCle||t.tr}|${t.qui}|${t.clePoint||t.point}|${(t.aspect===0||t.aspect)?t.aspect:'x'}`;
        const prev=touchMap.get(k);
        if(!prev || Math.abs(t.delta||0)>Math.abs(prev.delta||0)) touchMap.set(k,t);
      }));
      const touches=[...touchMap.values()].sort((a,b)=>{
        const aa=a.anchor?1:0, bb=b.anchor?1:0;
        if(bb!==aa) return bb-aa;
        return Math.abs(b.delta||0)-Math.abs(a.delta||0);
      }).slice(0,3);

      const debut=paquet[0].date, fin=paquet[paquet.length-1].date;
      cycles.push({
        ...peak,
        score:cyclePolarity==='positive'?force:cyclePolarity==='difficile'?-force:0,
        themes,
        touches:touches.length?touches:peak.touches,
        cycleKey:g.cle,
        cyclePolarity,
        cyclePositive:cyclePolarity==='positive'?true:cyclePolarity==='difficile'?false:null,
        cycleStrength:force,
        cycleStart:debut,
        cycleEnd:fin,
        cycleSpanDays:Math.round(yJoursEcartRelation(fin,debut))+1,
        passages:passages.map(x=>x.date),
        cycleTransit:top?top.tr:'Transit',
        cyclePoint:top?top.point:'axe relationnel',
        cyclePointKey:top?(top.clePoint||''):'',
        cycleAspect:top?top.aspect:null,
        cycleThemeKey:yCleThemeModeV26(top&&top.theme?top.theme:(themes[0]||''))
      });
      paquet=[];
    };

    rows.forEach(r=>{
      if(!paquet.length){ paquet=[r]; return; }
      const prev=paquet[paquet.length-1];
      if(yJoursEcartRelation(prev.date,r.date)<=gapMax) paquet.push(r);
      else { fermer(); paquet=[r]; }
    });
    fermer();
  });
  return cycles.sort((a,b)=>a.cycleStart-b.cycleStart);
}
function ySelectionnerCyclesRelation(cycles, positif=true, nb=4){
  const wanted=positif?'positive':'difficile';
  const source=(cycles||[])
    .filter(c=>c.cyclePolarity===wanted && (c.cycleStrength||0)>=1.2)
    .sort((a,b)=>(b.cycleStrength||0)-(a.cycleStrength||0));
  const out=[];
  const themeCount={}, transitCount={};
  const maxTheme=nb<=4?1:2;
  const maxTransit=nb<=5?1:2;

  // 1er passage : diversité maximale des phénomènes astrologiques.
  for(const c of source){
    const th=c.cycleThemeKey||'general', tr=String(c.cycleTransit||'');
    if((themeCount[th]||0)>=maxTheme || (transitCount[tr]||0)>=maxTransit) continue;
    out.push(c); themeCount[th]=(themeCount[th]||0)+1; transitCount[tr]=(transitCount[tr]||0)+1;
    if(out.length>=nb) break;
  }
  // 2e passage : on complète uniquement avec un cycle réellement différent.
  if(out.length<nb){
    for(const c of source){
      if(out.includes(c)) continue;
      const th=c.cycleThemeKey||'general', tr=String(c.cycleTransit||'');
      const duplicate=out.some(o=>o.cycleKey===c.cycleKey ||
        (o.cycleThemeKey===th && String(o.cycleTransit||'')===tr && yJoursEcartRelation(o.date,c.date)<90));
      if(duplicate || (themeCount[th]||0)>=2 || (transitCount[tr]||0)>=2) continue;
      out.push(c); themeCount[th]=(themeCount[th]||0)+1; transitCount[tr]=(transitCount[tr]||0)+1;
      if(out.length>=nb) break;
    }
  }
  return out.sort((a,b)=>a.cycleStart-b.cycleStart);
}
// Compatibilité avec l'ancien appel : si une liste journalière arrive encore ici,
// elle est d'abord transformée en cycles. L'écartMin n'est plus le critère principal.
function ySelectionnerPics(liste, positif=true, nb=4, ecartMin=7) {
  const cycles=(liste||[]).some(x=>x&&x.cycleKey)?liste:yConstruireCyclesRelation(liste);
  return ySelectionnerCyclesRelation(cycles,positif,nb);
}
function yClimatLegacyV25(scoreMoyen) {
  if (scoreMoyen >= 2.5) return {label:'très favorable', icone:'💜'};
  if (scoreMoyen >= 0.8) return {label:'favorable', icone:'✨'};
  if (scoreMoyen >= -0.8) return {label:'neutre / évolutif', icone:'☽'};
  if (scoreMoyen >= -2.5) return {label:'à manier avec tact', icone:'⚠️'};
  return {label:'sensible', icone:'⚡'};
}
function yClimatProLegacyV25(scoreMoyen) {
  if (scoreMoyen >= 2.5) return {label:'très favorable pour coopérer', icone:'✅'};
  if (scoreMoyen >= 0.8) return {label:'favorable professionnellement', icone:'🟢'};
  if (scoreMoyen >= -0.8) return {label:'neutre / à structurer', icone:'☽'};
  if (scoreMoyen >= -2.5) return {label:'à cadrer avec méthode', icone:'⚠️'};
  return {label:'sensible professionnellement', icone:'🔴'};
}
function yRegrouperMois(liste) {
  const map = new Map();
  liste.forEach(r => {
    if(!r || (!r.relevant && (!r.themes || !r.themes.length) && Math.abs(r.score||0)<0.1)) return;
    const key = `${r.date.getFullYear()}-${String(r.date.getMonth()+1).padStart(2,'0')}`;
    if (!map.has(key)) map.set(key, {date:new Date(r.date.getFullYear(), r.date.getMonth(), 1), total:0, nb:0});
    const m = map.get(key); m.total += r.score; m.nb += 1;
  });
  return [...map.values()].filter(m=>m.nb>0).map(m => ({date:m.date, score:m.total/m.nb, climat:yClimat(m.total/m.nb), climatPro:yClimatPro(m.total/m.nb)}));
}
function yParametresLongueur(jours, per) {
  // V90 : aucun biais d'affichage. Le nombre MAXIMAL de fenêtres favorables et de
  // vigilances est identique ; le moteur peut bien sûr en afficher moins s'il n'en trouve pas.
  if (per === 'date' || jours <= 31) return {pos:2, neg:2, ecart:4, mode:'court'};
  if (jours <= 90) return {pos:3, neg:3, ecart:10, mode:'court'};
  if (jours <= 180) return {pos:3, neg:3, ecart:15, mode:'moyen'};
  if (jours <= 365) return {pos:4, neg:4, ecart:20, mode:'annee'};
  if (jours <= 730) return {pos:4, neg:4, ecart:30, mode:'long'};
  if (jours <= 1095) return {pos:5, neg:5, ecart:45, mode:'long'};
  return {pos:5, neg:5, ecart:60, mode:'long'};
}

function yCleThemeLegacyV25(theme) {
  const t = String(theme || '').toLowerCase();
  if (t.indexOf('coop')>=0 || t.indexOf('qualité')>=0 || t.indexOf('cordial')>=0 || t.indexOf('rapprochement')>=0 || t.indexOf('affectif')>=0) return 'venus';
  if (t.indexOf('initiative')>=0 || t.indexOf('exécution')>=0 || t.indexOf('opération')>=0 || t.indexOf('friction')>=0 || t.indexOf('réactivité')>=0 || t.indexOf('désir')>=0) return 'mars';
  if (t.indexOf('communication')>=0 || t.indexOf('consigne')>=0 || t.indexOf('dialogue')>=0 || t.indexOf('malentendu')>=0 || t.indexOf('clarifier')>=0) return 'mercure';
  if (t.indexOf('cadre')>=0 || t.indexOf('responsabil')>=0 || t.indexOf('délai')>=0 || t.indexOf('hiérarch')>=0 || t.indexOf('distance')>=0 || t.indexOf('pression')>=0 || t.indexOf('consolidation')>=0) return 'saturne';
  if (t.indexOf('flou')>=0 || t.indexOf('écoute')>=0 || t.indexOf('inspiration')>=0 || t.indexOf('douceur')>=0) return 'neptune';
  if (t.indexOf('rapport de force')>=0 || t.indexOf('stratég')>=0 || t.indexOf('réorganisation')>=0 || t.indexOf('transformation')>=0 || t.indexOf('intensité')>=0) return 'pluton';
  if (t.indexOf('autonomie')>=0 || t.indexOf('changement')>=0 || t.indexOf('instabilité')>=0 || t.indexOf('nouveauté')>=0) return 'uranus';
  if (t.indexOf('opportunité')>=0 || t.indexOf('appui')>=0 || t.indexOf('confiance')>=0 || t.indexOf('ouverture')>=0) return 'jupiter';
  if (t.indexOf('climat humain')>=0 || t.indexOf('disponibilité')>=0 || t.indexOf('sensibilité')>=0 || t.indexOf('émotion')>=0) return 'lune';
  if (t.indexOf('place')>=0 || t.indexOf('rôle')>=0 || t.indexOf('reconnaissance')>=0 || t.indexOf('lumière')>=0) return 'soleil';
  return 'general';
}

function yLibThemePro(theme) {
  const cle = yCleTheme(theme);
  const map = {
    venus:'coopération professionnelle', mars:'initiative et exécution', mercure:'communication professionnelle', saturne:'cadre, responsabilités et délais', neptune:'flou à clarifier', pluton:'rapport de force professionnel', uranus:'changement et autonomie', jupiter:'opportunité et appui professionnel', lune:'climat humain et disponibilité', soleil:'place, rôle et reconnaissance', general:'dynamique professionnelle'
  };
  if (String(theme || '').toLowerCase().indexOf('tension') >= 0 && cle === 'mars') return 'tension opérationnelle';
  if (String(theme || '').toLowerCase().indexOf('distance') >= 0 && cle === 'saturne') return 'cadre lourd ou distance hiérarchique';
  return map[cle] || map.general;
}

function yPointPro(point) {
  const p = String(point || '').toLowerCase();
  if (p.indexOf('désir')>=0 || p.indexOf('réaction')>=0) return 'initiative / réactivité opérationnelle';
  if (p.indexOf('affectif')>=0) return 'qualité de coopération';
  if (p.indexOf('émotion')>=0) return 'climat humain / disponibilité';
  if (p.indexOf('lien')>=0) return 'mode de collaboration';
  if (p.indexOf('présence')>=0) return 'positionnement professionnel';
  if (p.indexOf('identité')>=0) return 'rôle / place professionnelle';
  return point || 'axe professionnel';
}

function yTexteThemeProLegacyV25(theme, positif) {
  const cle = yCleTheme(theme);
  const textes = {
    venus:{pos:'Cette fenêtre favorise la coopération : échange plus cordial, écoute plus simple, diplomatie et possibilité de rétablir une confiance de travail.', neg:'La recherche d’accord peut masquer un désaccord réel. Il faut rester factuel et formuler clairement la demande professionnelle.'},
    mars:{pos:'La période soutient l’action : décision rapide, avancée sur un dossier, relance opérationnelle ou clarification d’une tâche.', neg:'Le risque est opérationnel : impatience, ton trop direct, réponse à chaud ou conflit dans l’exécution. Il faut canaliser l’échange.'},
    mercure:{pos:'Moment utile pour transmettre une consigne, négocier, corriger un malentendu, préparer un mail ou valider un accord écrit.', neg:'Les messages peuvent être mal interprétés. Il faut reformuler, confirmer par écrit et éviter les conclusions hâtives.'},
    saturne:{pos:'La période aide à poser un cadre : responsabilités, délais, méthode, engagement et fiabilité dans la collaboration.', neg:'La collaboration peut paraître lourde : distance hiérarchique, blocage, retard, charge ou impression d’évaluation. Il faut sécuriser les faits.'},
    neptune:{pos:'L’écoute peut être meilleure, mais elle doit rester reliée à des objectifs précis. Bon moment pour apaiser sans perdre le cadre.', neg:'Le flou domine : consignes imprécises, promesses vagues, manque de traçabilité ou responsabilités mal définies.'},
    pluton:{pos:'La période peut aider à clarifier une stratégie, un rapport d’influence, une méthode ou une réorganisation nécessaire.', neg:'Le risque porte sur le rapport de force : contrôle, non-dits, pression, influence ou lutte de position. Il faut documenter et rester factuel.'},
    uranus:{pos:'La période favorise une nouvelle méthode, un ajustement d’organisation, plus d’autonomie ou une solution inattendue.', neg:'Le climat peut devenir instable : imprévu, réaction brusque, besoin d’autonomie ou changement de cap. Il faut éviter l’improvisation totale.'},
    jupiter:{pos:'La fenêtre ouvre une possibilité : appui, visibilité, proposition, développement d’un projet ou soutien plus large.', neg:'Attention aux engagements trop larges, promesses excessives ou objectifs mal calibrés. Il faut garder une limite réaliste.'},
    lune:{pos:'La disponibilité humaine est meilleure. Bon moment pour prendre la température, apaiser une crispation ou comprendre les besoins concrets.', neg:'La susceptibilité ou la fatigue peut peser sur le travail. Il faut éviter les réactions personnelles et revenir aux faits.'},
    soleil:{pos:'La période met en avant la place de chacun : rôle, reconnaissance, visibilité et positionnement professionnel.', neg:'Les ego ou la question de reconnaissance peuvent devenir trop visibles. Il faut revenir au rôle et à l’objectif commun.'},
    general:{pos:'La période est utile pour faire avancer la collaboration avec méthode et clarté.', neg:'La période demande de ralentir, cadrer les échanges et éviter les décisions impulsives.'}
  };
  const item = textes[cle] || textes.general;
  return positif ? item.pos : item.neg;
}

function yConseilThemeProLegacyV25(theme, positif) {
  const cle = yCleTheme(theme);
  const conseils = {
    venus: positif ? 'À utiliser pour un échange cordial, une demande de coopération, un retour positif ou une reprise de contact professionnelle.' : 'Clarifier la demande sans sous-entendu ; rester sur les faits, les objectifs et le cadre de travail.',
    mars: positif ? 'Faire avancer un point concret : décision, tâche courte, dossier à débloquer ou prochaine étape opérationnelle.' : 'Éviter les échanges à chaud ; revenir au planning, aux responsabilités et aux faits vérifiables.',
    mercure: positif ? 'Mettre par écrit les points décidés : consigne, accord, validation ou prochaine étape.' : 'Reformuler, demander confirmation et éviter de conclure sur une impression.',
    saturne: positif ? 'Parler cadre, planning, méthode et responsabilités mesurables.' : 'Ne pas forcer une réponse immédiate ; sécuriser le dossier avec des traces et un calendrier.',
    neptune: positif ? 'Garder l’écoute, mais vérifier que les objectifs et les rôles sont compris par tous.' : 'Demander des faits, des dates, des responsabilités et une validation écrite.',
    pluton: positif ? 'Aborder le sujet stratégique avec calme, sans chercher à dominer l’échange.' : 'Éviter les bras de fer ; documenter les décisions et limiter les échanges ambigus.',
    uranus: positif ? 'Proposer une nouveauté avec un cadre clair et une étape test.' : 'Laisser de l’autonomie sans accepter la désorganisation.',
    jupiter: positif ? 'Utiliser l’ouverture pour présenter un dossier, demander un appui ou élargir un projet.' : 'Limiter l’engagement à ce qui peut réellement être tenu.',
    lune: positif ? 'Écouter, clarifier le besoin et décider ensuite.' : 'Ralentir et revenir aux faits observables avant de répondre.',
    soleil: positif ? 'Clarifier les rôles, la place de chacun et le niveau de responsabilité.' : 'Éviter le duel d’ego ; revenir à la mission, au rôle et à l’objectif commun.'
  };
  return conseils[cle] || (positif ? 'Avancer sur une étape professionnelle claire.' : 'Ralentir, cadrer et documenter avant de décider.');
}

function yTexteThemeLegacyV25(theme, positif, relationLabel='') {
  if (yEstRelationPro(relationLabel)) return yTexteThemePro(theme, positif);
  const cle = yCleTheme(theme);
  const textes = {
    venus:{pos:'La tonalité est affective : souplesse relationnelle, envie de plaire, gestes doux, réconciliation ou plaisir de se retrouver. C’est une fenêtre utile pour créer du lien sans forcer.', neg:'La recherche d’amour ou de validation peut prendre trop de place. Il faut éviter les sous-entendus et les attentes non formulées.'},
    mars:{pos:'L’énergie est plus physique et directe : motivation, initiative, mouvement, envie de faire quelque chose ensemble. Bonne période pour relancer la dynamique, à condition de ne pas transformer l’élan en pression.', neg:'La tension monte vite : impatience, irritation, messages trop directs ou réaction impulsive. Mieux vaut éviter les sujets explosifs.'},
    mercure:{pos:'Le dialogue est favorisé. Les mots passent mieux, les malentendus peuvent se corriger, et une conversation simple peut débloquer plus que prévu.', neg:'Les échanges peuvent être confus ou mal reçus. Relis les messages, demande confirmation, et évite d’interpréter trop vite.'},
    saturne:{pos:'La période peut stabiliser le lien : fiabilité, cadre, promesses tenues, preuve par les actes plus que par les déclarations.', neg:'Le climat peut sembler froid ou lourd. Distance, peur du rejet ou impression de blocage peuvent dominer : il faut chercher les faits plutôt que les déclarations.'},
    neptune:{pos:'Le climat est doux, sensible, presque intuitif. C’est favorable aux gestes délicats, à la compassion et aux moments où l’on se comprend sans trop expliquer.', neg:'Le flou domine : idéalisation, confusion, non-dits ou attente irréaliste. Il faut éviter les promesses vagues et demander des faits, pas seulement des ressentis.'},
    pluton:{pos:'La période peut transformer le lien en profondeur. Elle révèle ce qui compte vraiment, ce qui attache, ce qui doit évoluer pour que la relation ne reste pas superficielle.', neg:'L’intensité monte : jalousie, contrôle, peur de perdre, besoin de tout savoir. Il faut éviter les ultimatums et sortir des rapports de force.'},
    uranus:{pos:'Une nouveauté peut réveiller la relation : changement de rythme, surprise, liberté retrouvée, envie de sortir des habitudes. C’est stimulant si chacun garde de l’espace.', neg:'Le climat est instable : besoin d’air, réactions imprévisibles, envie de rupture avec la routine. Il ne faut pas confondre besoin de liberté et désintérêt.'},
    jupiter:{pos:'La période ouvre le champ : confiance, optimisme, envie de se projeter, générosité. C’est favorable pour reprendre de l’élan ou donner une chance plus large au lien.', neg:'Attention aux excès : promesses trop grandes, attentes trop hautes ou tendance à minimiser un vrai problème. Il faut garder l’enthousiasme, mais rester précis.'},
    lune:{pos:'La disponibilité émotionnelle est meilleure. Le lien passe par la présence, l’écoute, les habitudes partagées et les gestes qui rassurent.', neg:'La sensibilité est forte. Une petite blessure peut prendre beaucoup de place : mieux vaut ralentir, sécuriser et éviter les réactions à chaud.'},
    soleil:{pos:'La relation est mise en lumière. C’est une période où chacun peut mieux voir la place qu’il prend et ce qu’il veut vraiment montrer à l’autre.', neg:'Les ego peuvent être plus visibles. Il faut éviter de vouloir avoir raison à tout prix et revenir à la question centrale : qu’est-ce qui sert vraiment le lien ?'},
    general:{pos:'La période est globalement constructive. Elle peut servir à avancer, clarifier, reprendre contact ou stabiliser une dynamique commune.', neg:'La période demande de la prudence. Le plus important est d’éviter les décisions impulsives et de ne pas transformer une tension ponctuelle en conclusion définitive.'}
  };
  const item = textes[cle] || textes.general;
  return positif ? item.pos : item.neg;
}

function yConseilThemeLegacyV25(theme, positif, relationLabel='') {
  if (yEstRelationPro(relationLabel)) return yConseilThemePro(theme, positif);
  const cle = yCleTheme(theme);
  const conseils = {
    venus: positif ? 'À utiliser pour une invitation, une attention, une parole affective ou une reprise de contact douce.' : 'Ne pas chercher à être rassuré par des sous-entendus : poser la demande clairement.',
    mars: positif ? 'Faire quelque chose de concret ensemble : sortie, projet court, action, mouvement.' : 'Reporter les discussions explosives ; éviter les messages envoyés sous colère.',
    mercure: positif ? 'Prévoir une vraie conversation, courte mais claire, avec une question précise.' : 'Relire les messages avant envoi ; demander confirmation avant de conclure.',
    saturne: positif ? 'Parler d’organisation, de fiabilité, d’engagement ou de cadre commun.' : 'Ne pas dramatiser la froideur ; chercher des preuves concrètes plutôt que des déclarations.',
    neptune: positif ? 'Garder la douceur, mais vérifier que les deux personnes parlent bien de la même chose.' : 'Demander des faits, des dates, des actes ; éviter les promesses floues.',
    pluton: positif ? 'Aller au fond d’un sujet important, sans manipulation ni test affectif.' : 'Éviter ultimatums, surveillance, jalousie et besoin de contrôle.',
    uranus: positif ? 'Introduire de la nouveauté sans imposer une révolution.' : 'Laisser de l’espace ; ne pas exiger une réponse immédiate.',
    jupiter: positif ? 'Profiter de l’ouverture pour proposer, élargir, voyager, se projeter.' : 'Ne pas promettre plus que ce qui peut être réellement tenu.',
    lune: positif ? 'Miser sur présence, écoute, quotidien et réassurance.' : 'Ralentir ; ne pas répondre à une émotion par une autre émotion.',
    soleil: positif ? 'Dire clairement ce que chacun veut et quelle place la relation prend.' : 'Ne pas transformer la discussion en duel d’ego.'
  };
  return conseils[cle] || (positif ? 'Avancer simplement, sans surcharger la période.' : 'Ralentir et clarifier avant de décider.');
}

function yThemePrincipal(r) {
  if (r && r.themes && r.themes.length) return r.themes[0];
  if (r && r.touches && r.touches.length) {
    const t = r.touches.slice().sort((a,b) => Math.abs(b.delta || 0) - Math.abs(a.delta || 0))[0];
    return t && t.theme ? t.theme : 'climat relationnel';
  }
  return 'climat relationnel';
}
function yTouchePrincipale(r) {
  if (!r || !r.touches || !r.touches.length) return null;
  return r.touches.slice().sort((a,b) => {
    const aa=a.anchor?1:0, bb=b.anchor?1:0;
    if(bb!==aa) return bb-aa;
    return Math.abs(b.delta || 0) - Math.abs(a.delta || 0);
  })[0];
}
function yAjouterThemes(mapObj, themes, poids) { (themes || []).forEach(t => { if (t) mapObj[t] = (mapObj[t] || 0) + poids; }); }
function yThemesDominants(mapObj, max) { return Object.keys(mapObj || {}).sort((a,b) => mapObj[b] - mapObj[a]).slice(0, max || 3); }

function yRegrouperGrandesPeriodes(liste, jours, cyclesInput) {
  // V77 — Une tendance de fond n'est affichée que si plusieurs CYCLES DISTINCTS
  // convergent dans la même grande période. Un cycle isolé est déjà expliqué dans sa carte.
  if(jours<=365) return [];
  const cycles=(cyclesInput&&cyclesInput.length)?cyclesInput:yConstruireCyclesRelation(liste);
  const map=new Map();
  cycles.forEach(c=>{
    if(!c || !c.date) return;
    const an=c.date.getFullYear(), mois=c.date.getMonth();
    let key,date,label;
    if(jours>730){
      const semestre=mois<6?1:2;
      key=`${an}-S${semestre}`; date=new Date(an,semestre===1?0:6,1);
      label=semestre===1?`1er semestre ${an}`:`2e semestre ${an}`;
    } else {
      const trim=Math.floor(mois/3)+1;
      key=`${an}-T${trim}`; date=new Date(an,(trim-1)*3,1);
      label=(trim===1?'1er':trim+'e')+` trimestre ${an}`;
    }
    if(!map.has(key)) map.set(key,{date,label,total:0,nb:0,themes:{},transits:new Set()});
    const m=map.get(key);
    m.total+=c.score||0; m.nb+=1;
    yAjouterThemes(m.themes,c.themes,Math.max(1,c.cycleStrength||Math.abs(c.score||0)));
    if(c.cycleTransit) m.transits.add(c.cycleTransit);
  });
  return [...map.values()]
    .filter(m=>m.nb>=2) // convergence réelle : au moins deux cycles distincts
    .map(m=>({date:m.date,label:m.label,score:m.total/m.nb,themes:yThemesDominants(m.themes,3),cycleCount:m.nb,transitCount:m.transits.size}));
}

function yHtmlGrandesPeriodesLegacyV25(periodes, jours, relationLabel='') {
  if (!periodes || !periodes.length || jours <= 90) return '';
  const pro = yEstRelationPro(relationLabel);
  const titre = jours > 730 ? (pro ? '☽ Tendances professionnelles par semestre' : '☽ Tendances par semestre') : (jours > 365 ? (pro ? '☽ Tendances professionnelles par trimestre' : '☽ Tendances par trimestre') : (pro ? '☽ Tendances professionnelles par mois' : '☽ Tendances par mois'));
  return `<div class="ev-section-titre">${titre}</div>` + periodes.map(p => {
    const cl = pro ? yClimatPro(p.score) : yClimat(p.score);
    const rawTheme = p.themes && p.themes.length ? p.themes[0] : (pro ? 'dynamique professionnelle' : 'climat relationnel');
    const theme = pro ? yLibThemePro(rawTheme) : rawTheme;
    const positif = p.score >= 0;
    const tags = (p.themes || []).slice(0,3).map(t => `<span class="fenetre-tag">${yEsc(pro ? yLibThemePro(t) : t)}</span>`).join('');
    const top = p.top ? `<p style="margin-top:0.35rem"><strong>Activation repérée :</strong> ${yEsc(p.top.tr)} sur le plan ${yEsc(pro ? yPointPro(p.top.point) : p.top.point)} de ${yEsc(p.top.qui)}.</p>` : '';
    return `<div class="ev-cycle">
      <div class="ev-cycle-titre">${yEsc(p.label)} — ${yEsc(cl.icone)} ${yEsc(cl.label)}</div>
      <div class="ev-cycle-barre-bg"><div class="ev-cycle-barre" style="width:${Math.max(8, Math.min(100, 50 + p.score*8))}%"></div></div>
      <div class="ev-cycle-desc">
        <p><strong>${pro ? 'Axe professionnel dominant' : 'Axe dominant'} :</strong> ${yEsc(theme)}. Score moyen ${pro ? 'professionnel' : 'relationnel'} : ${p.score.toFixed(1)}</p>
        <p>${yEsc(pro ? yTexteThemePro(theme, positif) : yTexteTheme(theme, positif, relationLabel))}</p>
        ${top}
        <div class="fenetre-planetes">${tags}</div>
      </div>
    </div>`;
  }).join('');
}

function yHtmlPicsLegacyV25(titre, liste, positif=true, relationLabel='') {
  if (!liste.length) return '';
  const pro = yEstRelationPro(relationLabel);
  return `<div class="ev-section-titre">${titre}</div>` + liste.map((r,idx) => {
    const rawTheme = yThemePrincipal(r);
    const theme = pro ? yLibThemePro(rawTheme) : rawTheme;
    const tags = (r.themes || []).slice(0,4).map(t => `<span class="fenetre-tag">${yEsc(pro ? yLibThemePro(t) : t)}</span>`).join('');
    const label = positif ? (pro ? 'Fenêtre professionnelle utile' : 'Fenêtre favorable') : (pro ? 'Vigilance professionnelle' : 'Vigilance');
    const detail = pro ? yTexteThemePro(theme, positif) : yTexteTheme(theme, positif, relationLabel);
    const conseil = pro ? yConseilThemePro(theme, positif) : yConseilTheme(theme, positif, relationLabel);
    const touch = yTouchePrincipale(r);
    const activation = touch ? `<p style="margin-top:0.35rem"><strong>Pourquoi cette date ressort :</strong> ${yEsc(touch.tr)} active le plan ${yEsc(pro ? yPointPro(touch.point) : touch.point)} de ${yEsc(touch.qui)}.</p>` : '';
    return `<div class="fenetre-card">
      <div class="fenetre-rang">${idx+1} · ${label}</div>
      <div class="fenetre-date">${yDateFr(r.date)}</div>
      <div class="fenetre-periode">${pro ? 'Axe professionnel' : 'Axe dominant'} : ${yEsc(theme)} · score ${r.score.toFixed(1)}</div>
      <div class="ev-card-desc">
        <p>${yEsc(detail)}</p>
        ${activation}
        <p style="margin-top:0.35rem"><strong>Conseil :</strong> ${yEsc(conseil)}</p>
      </div>
      <div class="fenetre-planetes">${tags}</div>
    </div>`;
  }).join('');
}

function ySyntheseAxes(liste, max) {
  const map = {};
  (liste || []).forEach(r => yAjouterThemes(map, r.themes, Math.max(1, Math.abs(r.score || 0))));
  return yThemesDominants(map, max || 4);
}

function yRapportLocalLegacyV25(part, relationLabel, debut, fin, moyenne, picsPos, picsNeg, mois, jours, grandesPeriodes) {
  const pro = yEstRelationPro(relationLabel);
  const climat = pro ? yClimatPro(moyenne) : yClimat(moyenne);
  const meilleur = picsPos[0] ? yDateFr(picsPos[0].date) : 'aucune date vraiment dominante';
  const sensible = picsNeg[0] ? yDateFr(picsNeg[0].date) : 'aucune alerte forte';
  const moisFort = mois.slice().sort((a,b)=>b.score-a.score)[0];
  const moisDur = mois.slice().sort((a,b)=>a.score-b.score)[0];
  const nomA = USER.prenom;
  const nomB = part.prenom2;
  const axesFavorables = ySyntheseAxes(picsPos, 3).map(t => pro ? yLibThemePro(t) : t);
  const axesSensibles = ySyntheseAxes(picsNeg, 3).map(t => pro ? yLibThemePro(t) : t);
  const axeLong = grandesPeriodes && grandesPeriodes.length ? (pro ? yLibThemePro(yThemePrincipal({themes:ySyntheseAxes(grandesPeriodes, 2)})) : yThemePrincipal({themes:ySyntheseAxes(grandesPeriodes, 2)})) : '';
  const mode = jours > 730 ? 'par semestre' : (jours > 365 ? 'par trimestre' : (jours > 90 ? 'par mois' : 'par dates clés'));
  const axesTxt = axesFavorables.length ? axesFavorables.join(', ') : (pro ? 'aucun axe professionnel favorable unique' : 'aucun axe positif dominant unique');
  const alertesTxt = axesSensibles.length ? axesSensibles.join(', ') : (pro ? 'aucun axe professionnel sensible dominant' : 'aucun axe sensible dominant unique');
  if (pro) {
    return `1. CLIMAT PROFESSIONNEL GÉNÉRAL
Entre ${nomA} et ${nomB}, la période du ${yDateCourte(debut)} au ${yDateCourte(fin)} ressort comme ${climat.label}. Il s’agit d’une lecture de collaboration : coopération, communication, cadre, responsabilités, rôle de chacun et risques opérationnels. L’analyse est structurée ${mode}. Les ouvertures principales sont : ${axesTxt}. Les points à cadrer sont : ${alertesTxt}.

2. FENÊTRES PROFESSIONNELLES UTILES
La meilleure fenêtre repérée est ${meilleur}. ${moisFort ? `La période la plus porteuse commence autour de ${yMoisFr(moisFort.date)}, avec un climat ${moisFort.climatPro.label}.` : ''} Ces dates servent à choisir le bon moment pour un échange, une validation, un recadrage, une proposition, une négociation ou une décision.

3. POINTS DE VIGILANCE PROFESSIONNELS
La période la plus sensible repérée est ${sensible}. ${moisDur ? `La période la plus délicate commence autour de ${yMoisFr(moisDur.date)}, avec un climat ${moisDur.climatPro.label}.` : ''} Il ne faut pas lire cela comme un drame, mais comme un signal de méthode : cadrer les consignes, confirmer par écrit, clarifier les responsabilités et éviter les échanges à chaud.

4. LECTURE DES CYCLES DE COLLABORATION
${jours > 365 ? `Sur les cycles longs, l’axe de fond le plus visible est ${axeLong || 'variable selon les périodes'}. Les trimestres ou semestres servent à repérer les phases de coopération, de cadrage, de flou, de rapport de force ou de réorganisation.` : `Sur cette durée, les dates clés sont plus importantes que les grands cycles. Il faut surtout regarder les fenêtres utiles et les points de vigilance.`}

5. CONSEIL OPÉRATIONNEL
Pour travailler au mieux avec ${nomB}, utilise chaque fenêtre selon son axe : communication pour expliquer ou écrire, cadre pour fixer les responsabilités, initiative pour agir, coopération pour apaiser, Pluton pour gérer les rapports de force, Neptune pour lever le flou. Ne choisis pas seulement une date favorable : choisis la date dont le sujet correspond au dossier professionnel à traiter.`;
  }
  const lectureLongue = jours > 365 ? ' Sur une durée longue, il faut lire ces résultats comme des tendances de fond : les trimestres ou semestres comptent davantage que la précision d’un seul jour.' : '';
  return `1. CLIMAT GÉNÉRAL
Entre ${nomA} et ${nomB}, la période du ${yDateCourte(debut)} au ${yDateCourte(fin)} ressort comme ${climat.label}. Pour une relation de type « ${relationLabel} », cela indique ${moyenne >= 0 ? 'une marge réelle pour avancer, dialoguer ou remettre de la chaleur dans le lien' : 'une période qui demande plus de maîtrise émotionnelle et moins de réactions à chaud'}. L’analyse est structurée ${mode}, avec des axes différents selon les activations dominantes : ${axesTxt} côté ouvertures, ${alertesTxt} côté vigilance.${lectureLongue}

2. AXES FAVORABLES
La meilleure fenêtre repérée est ${meilleur}. ${moisFort ? `La période la plus porteuse semble commencer autour de ${yMoisFr(moisFort.date)}, avec un climat ${moisFort.climat.label}.` : ''} Les ouvertures ne se ressemblent pas toutes : certaines favorisent le dialogue, d’autres le désir, la douceur, la projection ou la consolidation. Axe dominant favorable : ${axesTxt}.

3. AXES DE VIGILANCE
La période la plus sensible repérée est ${sensible}. ${moisDur ? `La période la plus délicate semble commencer autour de ${yMoisFr(moisDur.date)}, avec un climat ${moisDur.climat.label}.` : ''} Ce ne sont pas forcément des dates de rupture ou de conflit, mais des moments où un thème précis peut prendre trop de place : ${alertesTxt}.

4. LECTURE DES CYCLES
${jours > 365 ? `Sur les cycles longs, l’axe de fond le plus visible est ${axeLong || 'variable selon les périodes'}. Les semestres ou trimestres affichés servent à distinguer les phases de rapprochement, les phases de test, les périodes de flou et les moments de stabilisation.` : `Sur cette durée, les dates clés sont plus importantes que les grands cycles. Il faut surtout regarder les pics favorables et les pics sensibles.`}

5. CONSEIL CONCRET
Le meilleur usage de cette prévision est simple : utiliser chaque fenêtre selon son thème. Une fenêtre Vénus sert au rapprochement ; une fenêtre Mercure sert au dialogue ; une fenêtre Mars demande de canaliser l’impulsion ; une fenêtre Saturne demande de prouver par les actes ; une fenêtre Neptune demande de vérifier les faits ; une fenêtre Pluton demande d’éviter les rapports de force.`;
}

function yForcerTextePro(texte) {
  let out = String(texte || '');
  const regles = [
    [/rapprochement affectif/gi,'coopération professionnelle'],
    [/désir et élan/gi,'initiative et exécution'],
    [/tonalité est affective/gi,'tonalité professionnelle'],
    [/tonalité affective/gi,'tonalité professionnelle'],
    [/la tonalité est affective\s*:/gi,'la tonalité professionnelle est :'],
    [/parole affective/gi,'échange professionnel'],
    [/prise de contact douce/gi,'prise de contact professionnelle cadrée'],
    [/reprise de contact douce/gi,'reprise d’échange professionnelle cadrée'],
    [/invitation/gi,'point de travail'],
    [/plaisir de se retrouver/gi,'possibilité de retravailler ensemble'],
    [/se retrouver/gi,'retravailler ensemble'],
    [/créer du lien/gi,'améliorer la coopération'],
    [/gestes doux/gi,'échanges cordiaux'],
    [/envie de plaire/gi,'volonté de coopérer'],
    [/réconciliation/gi,'apaisement professionnel'],
    [/désir\s*\/\s*réaction/gi,'initiative / réactivité opérationnelle'],
    [/désir/gi,'initiative'],
    [/affectif/gi,'professionnel'],
    [/affective/gi,'professionnelle'],
    [/émotionnel/gi,'climat humain'],
    [/émotionnelle/gi,'professionnelle'],
    [/amour/gi,'cadre professionnel'],
    [/amoureux/gi,'professionnel'],
    [/amoureuse/gi,'professionnelle'],
    [/couple/gi,'relation professionnelle'],
    [/jalousie/gi,'rivalité professionnelle'],
    [/tendresse/gi,'cordialité'],
    [/sortie/gi,'point de travail'],
    [/voyager/gi,'déplacer ou ouvrir le projet'],
    [/se projeter/gi,'planifier'],
    [/générosité/gi,'marge de soutien'],
    [/donner une chance plus large au lien/gi,'donner plus de marge à la collaboration'],
    [/reprendre de l’élan/gi,'relancer la dynamique de travail'],
    [/faire quelque chose ensemble/gi,'faire avancer une tâche ensemble'],
    [/projet court, action, mouvement/gi,'tâche courte, décision, action opérationnelle'],
    [/relationnel/gi,'professionnel']
  ];
  regles.forEach(([re, val]) => { out = out.replace(re, val); });
  return out;
}

function yBadgeModeProV25() {
  return '<div class="mode-cycle-badge" style="border-color:#4ade80;color:#4ade80;background:rgba(74,222,128,0.08);font-weight:700">MODE PROFESSIONNEL ACTIF v25 · prévisions pro forcées AVANT affichage</div>';
}

function yNettoyerBlocProStrictLegacyV25(html) {
  return yForcerTextePro(html);
}




/* ═══════════════════════════════════════════════════
   V26 — Synastrie réellement adaptée au type de relation
   Le type sélectionné pilote :
   - le bouton de synastrie classique,
   - les prévisions relationnelles,
   - les cartes dates/fenêtres,
   - les conseils,
   - les prompts Claude.
═══════════════════════════════════════════════════ */
const Y_RELATION_V26 = {
  couple: {
    label:'Couple / relation existante', short:'couple', badge:'TYPE D’ANALYSE ACTIF v26 · couple', icon:'💜',
    compatTitle:'Synastrie de couple', prevTitle:'Prévisions du couple',
    fav:'Fenêtre favorable au couple', vig:'Vigilance relationnelle',
    scoreLabel:'Climat du couple',
    progress:'Analyse du climat du couple…',
    motsInterdits:[]
  },
  rencontre: {
    label:'Rencontre / début de relation', short:'rencontre', badge:'TYPE D’ANALYSE ACTIF v26 · rencontre', icon:'✨',
    compatTitle:'Synastrie de rencontre', prevTitle:'Prévisions de rencontre',
    fav:'Fenêtre favorable à la rencontre', vig:'Vigilance début de lien',
    scoreLabel:'Climat de rencontre',
    progress:'Analyse du début de lien…',
    motsInterdits:[]
  },
  ex: {
    label:'Ex / relation passée', short:'ex', badge:'TYPE D’ANALYSE ACTIF v26 · ex / lien passé', icon:'☽',
    compatTitle:'Synastrie du lien passé', prevTitle:'Prévisions du lien passé',
    fav:'Fenêtre de clarification', vig:'Vigilance lien passé',
    scoreLabel:'Climat du lien passé',
    progress:'Analyse du lien passé…',
    motsInterdits:['désir','séduction','couple amoureux']
  },
  compliquee: {
    label:'Relation compliquée', short:'relation compliquée', badge:'TYPE D’ANALYSE ACTIF v26 · relation compliquée', icon:'⚖️',
    compatTitle:'Synastrie de relation compliquée', prevTitle:'Prévisions relation compliquée',
    fav:'Fenêtre de clarification', vig:'Point sensible à cadrer',
    scoreLabel:'Climat relationnel',
    progress:'Analyse des zones à clarifier…',
    motsInterdits:[]
  },
  amitie: {
    label:'Amitié', short:'amitié', badge:'TYPE D’ANALYSE ACTIF v26 · amitié', icon:'🤝',
    compatTitle:'Synastrie amicale', prevTitle:'Prévisions amicales',
    fav:'Fenêtre amicale favorable', vig:'Vigilance amicale',
    scoreLabel:'Climat amical',
    progress:'Analyse de la dynamique amicale…',
    motsInterdits:['désir','attirance','amoureux','amoureuse','séduction','couple']
  },
  famille: {
    label:'Famille', short:'famille', badge:'TYPE D’ANALYSE ACTIF v26 · famille', icon:'🏠',
    compatTitle:'Synastrie familiale', prevTitle:'Prévisions familiales',
    fav:'Fenêtre familiale favorable', vig:'Vigilance familiale',
    scoreLabel:'Climat familial',
    progress:'Analyse de la dynamique familiale…',
    motsInterdits:['désir','attirance','amoureux','amoureuse','séduction','couple']
  },
  pro: {
    label:'Relation professionnelle', short:'professionnel', badge:'TYPE D’ANALYSE ACTIF v26 · PROFESSIONNEL — moteur distinct', icon:'🟢',
    compatTitle:'Synastrie professionnelle', prevTitle:'Prévisions professionnelles',
    fav:'Fenêtre professionnelle utile', vig:'Vigilance professionnelle',
    scoreLabel:'Climat professionnel',
    progress:'Analyse de la relation professionnelle…',
    motsInterdits:['désir','affectif','affective','amour','amoureux','amoureuse','attirance','séduction','tendresse','couple','rapprochement affectif','plaisir de se retrouver','invitation romantique']
  }
};

function yModeRelationV26(input) {
  let raw = '';
  if (typeof input === 'boolean') return input ? 'pro' : yModeRelationV26();
  if (input != null && input !== '') raw = String(input);
  if (!raw) {
    const sel = document.getElementById('y-type-relation');
    raw = sel ? String(sel.value || '') : 'couple';
  }
  const n = raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();

  // V76 : reconnaissance par type explicite. Jamais de test "ami" dans "famille".
  if (n.includes('profession') || n.includes('travail') || n === 'pro' || n.startsWith('force_pro')) return 'pro';
  if (n.includes('famille') || n.includes('famil')) return 'famille';
  if (n.includes('amitie') || n === 'ami' || n === 'amie' || n.startsWith('amical')) return 'amitie';
  if (n.includes('compli')) return 'compliquee';
  if (n.includes('rencontre') || n.includes('debut')) return 'rencontre';
  if (n === 'ex' || n.startsWith('ex-') || n.includes('passe')) return 'ex';
  return 'couple';
}
function yCfgRelationV26(mode) { return Y_RELATION_V26[yModeRelationV26(mode)] || Y_RELATION_V26.couple; }
function yEstRelationPro(relationLabel) { return yModeRelationV26(relationLabel) === 'pro'; }
function yModeProStrict() { return yModeRelationV26() === 'pro'; }
function yTypeRelationActuel() { return yModeRelationV26(); }

function yBadgeModeV26(mode) {
  const cfg = yCfgRelationV26(mode);
  const pro = yModeRelationV26(mode) === 'pro';
  return '<div class="mode-cycle-badge" style="border-color:'+(pro ? '#4ade80' : '#c084fc')+';color:'+(pro ? '#4ade80' : '#c084fc')+';background:rgba('+(pro ? '74,222,128' : '192,132,252')+',0.08);font-weight:700">'+yEsc(cfg.badge)+'</div>';
}

function yActualiserTypeSynastrieV26() {
  const mode = yModeRelationV26();
  const cfg = yCfgRelationV26(mode);
  if(!relationCompatibleAge(mode,USER.dateISO,part.dateISO2,new Date())){
    affErr('y-err',"Ce type de relation n'est pas adapté à l'âge réel d'au moins un des deux profils. Pour un enfant, utilisez plutôt Famille ou Amitié.");
    return;
  }
  window.ASTRO_SYNASTRIE_LAST_MODE = mode;
  window.ASTRO_SYNASTRIE_FORCE_PRO = mode === 'pro';
  if (document.documentElement) document.documentElement.setAttribute('data-synastrie-mode', mode);
  const btnCompat = document.getElementById('y-btn');
  const btnPrev = document.getElementById('y-prev-btn');
  const diag = document.getElementById('y-mode-pro-diagnostic');
  const titre = document.getElementById('y-rapport-titre');
  if (btnCompat) btnCompat.innerHTML = (mode === 'pro' ? '☽ ' : '♥ ') + 'Analyser la ' + cfg.compatTitle.toLowerCase();
  if (btnPrev) btnPrev.innerHTML = '☽ ' + cfg.prevTitle;
  if (diag) {
    diag.style.display = 'block';
    diag.style.color = mode === 'pro' ? '#4ade80' : 'var(--violet-cl)';
    diag.textContent = cfg.badge;
  }
  if (titre && titre.textContent === 'Votre synastrie') titre.textContent = cfg.compatTitle;
}
function yActualiserLibellesSynastrie() { return yActualiserTypeSynastrieV26(); }

function majInfoPeriodeSynastrie() {
  const per = document.getElementById('y-periode');
  const info = document.getElementById('y-periode-info');
  if (!per || !info) return;
  const cfg = yCfgRelationV26();
  const mode = yModeRelationV26();
  const sujet = mode === 'pro' ? 'professionnelles' : (mode === 'amitie' ? 'amicales' : (mode === 'famille' ? 'familiales' : 'relationnelles'));
  const v = per.value;
  if (v === 'date') info.innerHTML = 'Date précise : analyse centrée sur 31 jours, avec les fenêtres '+sujet+' utiles et les points de vigilance autour de la date choisie.';
  else if (Number(v) >= 1095) info.innerHTML = 'Cycles longs : analyse sur plusieurs années, avec <strong>tendances par semestre</strong>, fenêtres '+sujet+' et points sensibles.';
  else if (Number(v) >= 730) info.innerHTML = 'Cycles longs : analyse sur 2 ans, avec <strong>tendances par trimestre</strong>, fenêtres '+sujet+' et points sensibles.';
  else if (Number(v) >= 365) info.innerHTML = 'Vision annuelle : analyse par mois, avec les périodes les plus utiles selon le type « '+yEsc(cfg.label)+' ».';
  else info.innerHTML = 'Mode court : dates utiles et sensibles adaptées au type « '+yEsc(cfg.label)+' ».';
}

function yPointRelationModeV26(point, mode) {
  const m = yModeRelationV26(mode);
  const p = String(point || '').toLowerCase();
  if (m === 'pro') {
    if (p.indexOf('désir')>=0 || p.indexOf('réaction')>=0) return 'initiative / réactivité opérationnelle';
    if (p.indexOf('affectif')>=0) return 'qualité de coopération';
    if (p.indexOf('émotion')>=0) return 'climat humain / disponibilité';
    if (p.indexOf('lien')>=0) return 'mode de collaboration';
    if (p.indexOf('présence')>=0) return 'positionnement professionnel';
    if (p.indexOf('identité')>=0) return 'rôle / place professionnelle';
    return point || 'axe professionnel';
  }
  if (m === 'amitie') {
    if (p.indexOf('désir')>=0) return 'élan partagé';
    if (p.indexOf('affectif')>=0) return 'attachement amical';
    if (p.indexOf('émotion')>=0) return 'sensibilité amicale';
    if (p.indexOf('lien')>=0) return 'mode de relation amicale';
  }
  if (m === 'famille') {
    if (p.indexOf('désir')>=0) return 'réactivité familiale';
    if (p.indexOf('affectif')>=0) return 'attachement familial';
    if (p.indexOf('émotion')>=0) return 'climat familial';
    if (p.indexOf('lien')>=0) return 'place dans le système familial';
  }
  if (m === 'ex') {
    if (p.indexOf('désir')>=0) return 'réactivité du lien passé';
    if (p.indexOf('affectif')>=0) return 'mémoire du lien';
    if (p.indexOf('lien')>=0) return 'frontière relationnelle';
  }
  return point || 'axe relationnel';
}

function yPointsRelation(part, mode) {
  const m = yModeRelationV26(mode);
  const a = USER, b = part;

  // V76 — Le type de relation change les ANCRES réellement observées.
  // On ne prend plus les mêmes points pour Pro, Famille, Amitié et Couple avant
  // de simplement changer les mots. Les maisons intermédiaires utilisent désormais
  // les cuspides Placidus natales réelles de chaque personne (V87).
  const specs = {
    couple: [
      ['Descendant','lien de couple',1.45,true], ['R7','maître du lien de couple',1.20,true], ['H5','vie affective / expression du lien',1.15,true],
      ['R5','maître du secteur affectif',.95,true], ['H8','intimité / engagement profond',1.00,true], ['R8','maître de l’engagement profond',.85,true], ['Venus','attachement affectif',1.00,false],
      ['Lune','sécurité émotionnelle',0.90,false], ['Mars','initiative / désir',0.80,false], ['Mercure','dialogue',0.60,false]
    ],
    rencontre: [
      ['Descendant','ouverture relationnelle',1.35,true], ['R7','maître de l’ouverture relationnelle',1.10,true], ['H5','rencontre / élan affectif',1.30,true], ['R5','maître du secteur de rencontre',1.00,true],
      ['Venus','attirance / agrément',1.10,false], ['Mars','initiative',0.95,false],
      ['Mercure','conversation',0.85,false], ['Lune','réceptivité',0.65,false]
    ],
    ex: [
      ['Descendant','ancien lien relationnel',1.30,true], ['R7','maître du lien relationnel',1.05,true], ['H8','attache / séparation profonde',1.15,true], ['R8','maître des enjeux de séparation',.95,true],
      ['Lune','mémoire émotionnelle',1.00,false], ['Saturne','frontières / passé',1.00,false],
      ['Pluton','emprise / transformation',0.90,false], ['Mercure','clarification',0.80,false], ['Venus','apaisement',0.50,false]
    ],
    compliquee: [
      ['Descendant','lien à clarifier',1.35,true], ['R7','maître du lien à clarifier',1.05,true], ['H8','enjeux profonds / ambiguïtés',1.10,true], ['R8','maître des enjeux profonds',.95,true],
      ['Saturne','cadre / limites',1.10,false], ['Pluton','rapport de force',1.00,false],
      ['Mercure','mise au point',0.90,false], ['Lune','réactivité émotionnelle',0.85,false], ['Mars','tension / initiative',0.75,false]
    ],
    amitie: [
      ['H11','amitié / réseau choisi',1.55,true], ['R11','maître du secteur amical',1.25,true], ['Mercure','échange amical',1.00,false],
      ['Jupiter','soutien / ouverture',0.95,false], ['Uranus','liberté / évolution du lien',0.80,false],
      ['Lune','disponibilité humaine',0.70,false], ['Saturne','fiabilité / distance',0.65,false]
    ],
    famille: [
      ['IC','foyer / racines familiales',1.55,true], ['R4','maître du secteur familial',1.30,true],
      ['Lune','sécurité / lien familial',1.15,false], ['Saturne','responsabilités familiales',1.05,false],
      ['Mercure','échanges familiaux',0.80,false], ['Jupiter','soutien / expansion familiale',0.70,false],
      ['Soleil','rôle dans la famille',0.60,false]
    ],
    pro: [
      ['MC','statut / direction professionnelle',1.60,true], ['R10','maître du secteur professionnel',1.35,true],
      ['H6','travail quotidien / organisation',1.25,true], ['R6','maître du travail quotidien',1.05,true],
      ['Saturne','responsabilités / hiérarchie',1.15,false], ['Mercure','communication professionnelle',1.05,false],
      ['Jupiter','opportunité / développement',0.85,false], ['Mars','exécution / décision',0.75,false],
      ['Soleil','rôle / reconnaissance',0.60,false]
    ]
  };
  const use = specs[m] || specs.couple;
  const out = [];

  function lonFor(person, cle){
    const pos = person.pos;
    const AS = person.AS, MC = person.MC;
    const cusps=prevHouseCuspsV80(AS,MC,person.jd,person.lat,person.lon);
    if(cle==='Ascendant') return AS;
    if(cle==='Descendant') return cusps.H7;
    if(cle==='MC') return MC;
    if(cle==='IC') return cusps.H4;
    if(/^H(?:[1-9]|1[0-2])$/.test(cle)) return cusps[cle];
    if(/^R(?:[1-9]|1[0-2])$/.test(cle)){
      const h=Number(cle.slice(1));
      const ruler=prevTraditionalRulerV80(cusps['H'+h]);
      return ruler && pos && pos[ruler] !== undefined ? pos[ruler] : undefined;
    }
    return pos && pos[cle] !== undefined ? pos[cle] : undefined;
  }
  function pushPerson(name,pos,AS,MC,jd,lat,lon){
    const person={pos,AS,MC,jd,lat,lon};
    for(const [cle,label,poids,anchor] of use){
      const lonPoint=lonFor(person,cle);
      if(lonPoint===undefined || lonPoint===null || !Number.isFinite(Number(lonPoint))) continue;
      out.push({qui:name,cle,label,lon:Number(lonPoint),sensible:anchor?3:2,poids,anchor:!!anchor});
    }
  }
  pushPerson(a.prenom,a.pos,a.AS,a.MC,a.jd,a.lat,a.lon);
  pushPerson(b.prenom2,b.pos2,b.AS2,b.MC2,b.jd2,b.lat2,b.lon2);
  return out;
}

function yThemeTransitRelationV26(trCle, aspNature, delta, mode) {
  const m = yModeRelationV26(mode);
  const neg = delta < 0 || aspNature === 'tension' || aspNature === 'face-a-face';
  const maps = {
    couple: {
      Venus:['rapprochement affectif','tension affective'], Mars:['désir et élan','réactivité / friction'], Mercure:['dialogue facilité','malentendus à clarifier'], Saturne:['consolidation','pression ou distance'], Jupiter:['ouverture et confiance','excès d’attente'], Uranus:['nouveauté stimulante','instabilité / besoin d’air'], Neptune:['douceur et inspiration','flou émotionnel'], Pluton:['transformation profonde','intensité / rapport de force'], Lune:['réceptivité émotionnelle','sensibilité accrue'], Soleil:['mise en lumière','ego à cadrer']
    },
    rencontre: {
      Venus:['attirance et ouverture','attentes trop rapides'], Mars:['initiative pour se voir','précipitation'], Mercure:['conversation facilitée','malentendu de départ'], Saturne:['rythme à respecter','frein ou distance'], Jupiter:['envie de se découvrir','projection excessive'], Uranus:['surprise stimulante','instabilité du début'], Neptune:['charme et idéalisation','flou ou illusion'], Pluton:['intensité magnétique','jeu de pouvoir'], Lune:['sécurité émotionnelle','susceptibilité'], Soleil:['mise en valeur','ego à doser']
    },
    ex: {
      Venus:['apaisement du lien passé','nostalgie à clarifier'], Mars:['initiative de clarification','réaction à chaud'], Mercure:['conversation de mise au point','malentendu ancien'], Saturne:['frontière saine','poids du passé'], Jupiter:['recul constructif','fausse réouverture'], Uranus:['prise de distance libératrice','retour imprévisible'], Neptune:['pardon possible','flou nostalgique'], Pluton:['transformation du lien','emprise ancienne'], Lune:['mémoire émotionnelle','sensibilité du passé'], Soleil:['clarification des places','ego blessé']
    },
    compliquee: {
      Venus:['apaisement relationnel','attente affective floue'], Mars:['initiative de clarification','tension à cadrer'], Mercure:['mise au point utile','communication sensible'], Saturne:['cadre nécessaire','blocage ou froideur'], Jupiter:['ouverture prudente','promesse excessive'], Uranus:['changement libérateur','instabilité'], Neptune:['écoute intuitive','confusion'], Pluton:['vérité profonde','rapport de force'], Lune:['besoin de sécurité','réactivité émotionnelle'], Soleil:['positionnement clair','ego à maîtriser']
    },
    amitie: {
      Venus:['complicité amicale','attente d’attention'], Mars:['activité partagée','agacement passager'], Mercure:['échange amical fluide','malentendu amical'], Saturne:['fiabilité amicale','distance ou disponibilité réduite'], Jupiter:['joie partagée','excès ou promesse trop large'], Uranus:['nouveauté dans l’amitié','besoin d’air'], Neptune:['écoute et soutien','flou dans les attentes'], Pluton:['amitié qui évolue','tension de contrôle'], Lune:['présence amicale','susceptibilité'], Soleil:['place de chacun','ego amical']
    },
    famille: {
      Venus:['apaisement familial','attente de reconnaissance'], Mars:['action familiale concrète','tension familiale'], Mercure:['dialogue familial','malentendu familial'], Saturne:['cadre familial','poids des responsabilités'], Jupiter:['soutien familial','excès d’attente'], Uranus:['changement familial','imprévu familial'], Neptune:['écoute et compassion','flou familial'], Pluton:['sujet familial profond','rapport de force familial'], Lune:['sécurité familiale','sensibilité familiale'], Soleil:['rôle familial','ego familial']
    },
    pro: {
      Venus:['coopération professionnelle','désaccord à formuler'], Mars:['initiative et exécution','tension opérationnelle'], Mercure:['communication professionnelle','consignes à clarifier'], Saturne:['cadre, responsabilités et délais','cadre lourd ou distance hiérarchique'], Jupiter:['opportunité et appui professionnel','engagement excessif'], Uranus:['changement et autonomie','instabilité organisationnelle'], Neptune:['écoute et coopération souple','flou à clarifier'], Pluton:['réorganisation stratégique','rapport de force professionnel'], Lune:['climat humain et disponibilité','climat humain sensible'], Soleil:['place, rôle et reconnaissance','ego professionnel à cadrer']
    }
  };
  const map = maps[m] || maps.couple;
  const pair = map[trCle] || ['climat relationnel','point sensible'];
  return neg ? pair[1] : pair[0];
}

function yRelationPolarityV90(source,aspect){
  // En relation, la géométrie de l'aspect fixe la direction et la planète décrit le sujet.
  // La conjonction est une activation/fusion : elle n'est ni favorable ni difficile par défaut.
  if(aspect===60||aspect===120)return 'positive';
  if(aspect===90||aspect===180)return 'difficile';
  return 'mixte';
}
function yRelationNeutralThemeV90(source,mode){
  const m=yModeRelationV26(mode);
  const names={Soleil:'place / rôle',Lune:'sensibilité',Mercure:'communication',Venus:'attachement / accord',Mars:'initiative / réactivité',Jupiter:'ouverture / développement',Saturne:'cadre / responsabilités',Uranus:'changement / autonomie',Neptune:'écoute / flou possible',Pluton:'intensité / transformation'};
  const ctx=m==='pro'?'professionnel':m==='famille'?'familial':m==='amitie'?'amical':m==='ex'?'du lien passé':m==='rencontre'?'de la rencontre':'relationnel';
  return `activation ${ctx} autour de ${names[source]||String(source||'un axe du lien')}`;
}

function yScoreTransitRelation(posT, points, mode) {
  const m = yModeRelationV26(mode);
  const transits = [
    {cle:'Soleil', nom:'Soleil', poids:1.1}, {cle:'Lune', nom:'Lune', poids:0.7}, {cle:'Mercure', nom:'Mercure', poids:0.9},
    {cle:'Venus', nom:'Vénus', poids:2.3}, {cle:'Mars', nom:'Mars', poids:1.8}, {cle:'Jupiter', nom:'Jupiter', poids:2.1},
    {cle:'Saturne', nom:'Saturne', poids:2.5}, {cle:'Uranus', nom:'Uranus', poids:2.0}, {cle:'Neptune', nom:'Neptune', poids:1.8}, {cle:'Pluton', nom:'Pluton', poids:2.1}
  ];

  // Importance de la planète SELON le contexte réellement analysé.
  // Ce coefficient ne change pas le domaine d'un transit : il ne s'applique qu'après
  // qu'un point/une maison propre à ce contexte a été touché.
  const mult = {
    couple:    {Soleil:.70,Lune:1.05,Mercure:.90,Venus:1.25,Mars:1.05,Jupiter:.95,Saturne:1.05,Uranus:1.00,Neptune:.95,Pluton:1.05},
    rencontre: {Soleil:.65,Lune:.85,Mercure:1.05,Venus:1.30,Mars:1.15,Jupiter:1.00,Saturne:.80,Uranus:1.05,Neptune:.80,Pluton:.85},
    ex:        {Soleil:.55,Lune:1.05,Mercure:1.10,Venus:.65,Mars:.75,Jupiter:.65,Saturne:1.20,Uranus:1.00,Neptune:.90,Pluton:1.20},
    compliquee:{Soleil:.55,Lune:1.00,Mercure:1.10,Venus:.70,Mars:1.00,Jupiter:.65,Saturne:1.20,Uranus:1.05,Neptune:1.05,Pluton:1.25},
    amitie:    {Soleil:.55,Lune:.80,Mercure:1.30,Venus:.65,Mars:.50,Jupiter:1.20,Saturne:.80,Uranus:1.10,Neptune:.65,Pluton:.60},
    famille:   {Soleil:.65,Lune:1.35,Mercure:1.00,Venus:.35,Mars:.70,Jupiter:.95,Saturne:1.25,Uranus:1.05,Neptune:.80,Pluton:1.05},
    pro:       {Soleil:.75,Lune:.35,Mercure:1.35,Venus:.25,Mars:1.10,Jupiter:1.05,Saturne:1.30,Uranus:1.10,Neptune:.70,Pluton:1.10}
  };
  const modeMult = mult[m] || mult.couple;
  let score = 0;
  const themes = [];
  const touches = [];

  for (const tr of transits) {
    const lonT = posT[tr.cle];
    if (lonT === undefined) continue;
    const poidsTransit = tr.poids * (modeMult[tr.cle] ?? 0.5);
    if(poidsTransit < 0.2) continue;

    for (const pt of points) {
      const orbRelV88={Soleil:.85,Lune:1.45,Mercure:.65,Venus:.75,Mars:.78,Jupiter:1.05,Saturne:.95,Uranus:.90,Neptune:.82,Pluton:.82}[tr.cle]||.8;
      const asp = yAspect(lonT, pt.lon, orbRelV88);
      if (!asp) continue;
      const ancre = !!pt.anchor;
      const relPol=yRelationPolarityV90(tr.cle,asp.a);
      const sign=relPol==='positive'?1:relPol==='difficile'?-1:0;
      // V90 — amplitude symétrique : un trigone/sextile ne reçoit pas artificiellement
      // plus de poids qu'un carré/opposition comparable. La planète et le contexte restent
      // dans `poidsTransit`; l'aspect décide seulement du sens et de l'intensité géométrique.
      const aspectFactor={0:.72,60:.82,90:.88,120:.88,180:.92}[asp.a]||.8;
      const precision = Math.max(0.20, orbRelV88 - asp.orb) / Math.max(.25,orbRelV88);
      let delta=sign*aspectFactor*poidsTransit*precision*(pt.poids||1)*(ancre?1.12:1);
      if(sign!==0&&Math.abs(delta)<0.08) continue;
      if(sign===0)delta=0;

      const theme = relPol==='mixte'?yRelationNeutralThemeV90(tr.cle,m):yThemeTransitRelationV26(tr.cle, asp.nature, delta, m);
      score += delta;
      touches.push({tr:tr.nom, trCle:tr.cle, qui:pt.qui, point:pt.label, clePoint:pt.cle, anchor:ancre, delta, pol:relPol, theme, aspect:asp.a, aspectNature:asp.nature, orb:asp.orb});
      if (theme) themes.push(theme);
    }
  }

  // V76 — Une prévision de relation doit avoir une PREUVE DU CONTEXTE choisi.
  // Sans contact à une ancre sectorielle (MC/H6/R10/R6 pro, IC/R4 famille, H11/R11 amitié, DS/H5/H8 et leurs maîtres pour l'amoureux),
  // le jour reste neutre. Et pour parler du lien entre deux personnes, les deux thèmes
  // doivent être impliqués le même jour ; sinon on ne transforme pas l'événement individuel
  // de l'un en événement de la relation.
  const anchorTouches = touches.filter(t=>t.anchor);
  const people = new Set(touches.map(t=>t.qui));
  if(!anchorTouches.length || people.size < 2){
    return {score:0,themes:[],touches:[],relevant:false,reason:'aucune preuve suffisante du contexte relationnel choisi'};
  }

  const anchorPeople = new Set(anchorTouches.map(t=>t.qui));
  if(anchorPeople.size>=2) score *= 1.12;
  else score *= 0.88;

  // Convergence indépendante : même axe thématique activé chez les deux personnes.
  const byTheme = {};
  touches.forEach(t=>{
    if(!t.theme)return;
    if(!byTheme[t.theme])byTheme[t.theme]={pos:new Set(),neg:new Set(),mix:new Set()};
    const bucket=Number(t.delta||0)>.05?'pos':Number(t.delta||0)<-.05?'neg':'mix';
    byTheme[t.theme][bucket].add(t.qui);
  });
  Object.values(byTheme).forEach(b=>{
    // Même bonus absolu dans les deux sens : aucune préférence optimiste/pessimiste.
    if(b.pos.size>=2)score+=1.25;
    if(b.neg.size>=2)score-=1.25;
  });

  const themeScore = {};
  touches.forEach(t => { if (t.theme) themeScore[t.theme] = (themeScore[t.theme] || 0) + Math.abs(t.delta || 0); });
  const uniques = Object.keys(themeScore).sort((a,b) => themeScore[b] - themeScore[a]).slice(0,4);
  return {score,themes:uniques,touches,relevant:true,anchorCount:anchorTouches.length,peopleCount:people.size};
}

// V81 — techniques complémentaires de relation.
// Les progressions et arcs sont croisés avec les ANCRES du contexte choisi de l'autre personne.
// Les retours planétaires/lunaires restent de simples supports et ne créent jamais une prévision relationnelle à eux seuls.
function yComplementRelationV81(jd, part, points, mode, baseRelevant=false) {
  const m=yModeRelationV26(mode), t=calcPos(jd);
  const charts=[
    {name:USER.prenom,jdNatal:USER.jd,pos:USER.pos,AS:USER.AS,MC:USER.MC,lat:USER.lat,lon:USER.lon},
    {name:part.prenom2,jdNatal:part.jd2,pos:part.pos2,AS:part.AS2,MC:part.MC2,lat:part.lat2,lon:part.lon2}
  ];
  const calcProg=(ch,age)=>{
    const jdProg=ch.jdNatal+age, pos=calcPos(jdProg);
    const ax=(Number.isFinite(Number(ch.lat))&&Number.isFinite(Number(ch.lon)))?calcASMC(jdProg,Number(ch.lat),Number(ch.lon)):{AS:ch.AS,MC:ch.MC};
    return {...pos,AS:ax.AS,MC:ax.MC};
  };
  const touches=[]; const crossDirs=new Set(); let score=0;
  const addTouch=(tech,src,sourceName,pt,asp,delta)=>{
    const theme=yThemeTransitRelationV26(src,asp.nature,delta,m);
    touches.push({tr:tech+' '+src,trCle:tech+'-'+src,sourceQui:sourceName,qui:pt.qui,point:pt.label,clePoint:pt.cle,anchor:true,delta,theme,aspect:asp.a,aspectNature:asp.nature,orb:asp.orb,technique:tech});
    score+=delta; crossDirs.add(sourceName);
  };
  for(const ch of charts){
    if(!ch.jdNatal||!ch.pos)continue;
    const otherAnchors=points.filter(pt=>pt.anchor && pt.qui!==ch.name);
    const age=calcAnneeVieExacte(ch.jdNatal,jd);
    if(age>=0){
      try{
        const prog=calcProg(ch,age);
        for(const src of ['Soleil','Lune','Venus','Mercure','Mars','AS','MC']){
          if(prog[src]===undefined)continue;
          for(const pt of otherAnchors){
            const asp=yAspect(prog[src],pt.lon,src==='Lune'?.70:.48); if(!asp)continue;
            const pol=yRelationPolarityV90(src,asp.a),sign=pol==='positive'?1:pol==='difficile'?-1:0;
            if(sign===0)continue;
            const base={Soleil:.55,Lune:.70,Venus:.80,Mercure:.60,Mars:.70,AS:.55,MC:.60}[src]||.5;
            addTouch('Progression',src,ch.name,pt,asp,sign*base*(pt.poids||1));
          }
        }
      }catch(e){}
      try{
        const arc=calcArcSoleil(ch.jdNatal,age);
        const natal={...ch.pos,AS:ch.AS,MC:ch.MC};
        for(const src of ['Soleil','Lune','Venus','Mars','Jupiter','Saturne','AS','MC']){
          if(natal[src]===undefined)continue;
          const dirige=(natal[src]+arc)%360;
          for(const pt of otherAnchors){
            const asp=yAspect(dirige,pt.lon,.36); if(!asp)continue;
            const pol=yRelationPolarityV90(src,asp.a),sign=pol==='positive'?1:pol==='difficile'?-1:0;
            if(sign===0)continue;
            const base={Soleil:.65,Lune:.70,Venus:.85,Mars:.75,Jupiter:.70,Saturne:.75,AS:.65,MC:.70}[src]||.6;
            addTouch('ArcSolaire',src,ch.name,pt,asp,sign*base*(pt.poids||1));
          }
        }
      }catch(e){}
    }
  }

  // Les techniques croisées peuvent devenir une preuve relationnelle seulement si les deux thèmes
  // sont impliqués ; sinon elles ne font que confirmer une prévision déjà prouvée par les transits.
  const crossRelevant=crossDirs.size>=2 && touches.length>=2;
  const relevant=!!baseRelevant || crossRelevant;
  if(!relevant) return {score:0,touches:[],themes:[],relevant:false};

  // Retours planétaires : contexte de cycle seulement.
  for(const ch of charts){
    for(const pl of ['Jupiter','Saturne','Uranus','Neptune','Pluton']){
      if(t[pl]===undefined||!ch.pos||ch.pos[pl]===undefined)continue;
      let d=Math.abs(t[pl]-ch.pos[pl]); if(d>180)d=360-d;
      const orb={Jupiter:1.0,Saturne:.9,Uranus:.65,Neptune:.60,Pluton:.55}[pl];
      if(d<=orb){
        const theme=yThemeTransitRelationV26(pl,'conjonction',.18,m);
        touches.push({tr:'Retour '+pl,trCle:'Retour-'+pl,sourceQui:ch.name,qui:ch.name,point:'cycle personnel',clePoint:pl,anchor:false,delta:.18,theme,aspect:0,aspectNature:'conjonction',orb:d,technique:'RetourPlanetaire'});
        score+=.18;
      }
    }
    // Retour lunaire : timing mensuel, poids très faible.
    if(t.Lune!==undefined&&ch.pos&&ch.pos.Lune!==undefined){
      let d=Math.abs(t.Lune-ch.pos.Lune); if(d>180)d=360-d;
      if(d<=1.5){
        const theme=yThemeTransitRelationV26('Lune','conjonction',.10,m);
        touches.push({tr:'Retour lunaire',trCle:'Retour-Lune',sourceQui:ch.name,qui:ch.name,point:'cycle mensuel',clePoint:'Lune',anchor:false,delta:.10,theme,aspect:0,aspectNature:'conjonction',orb:d,technique:'RetourLunaire'});
        score+=.10;
      }
    }
  }

  const themeScore={};
  for(const x of touches){if(x.theme)themeScore[x.theme]=(themeScore[x.theme]||0)+Math.abs(x.delta||0);}
  const themes=Object.keys(themeScore).sort((a,b)=>themeScore[b]-themeScore[a]).slice(0,4);
  return {score,touches,themes,relevant:true,crossRelevant};
}


// V82 — les mêmes 20 familles complémentaires peuvent confirmer une période relationnelle.
// Elles ne sont calculées que lorsqu'un lien relationnel est déjà prouvé, afin d'éviter le remplissage.
function yComplementRelationV82(jd,part,points,mode,alreadyRelevant=false){
  if(!alreadyRelevant)return {score:0,touches:[],themes:[],relevant:false};
  const m=yModeRelationV26(mode),t=calcPos(jd),touches=[];let score=0;
  const charts=[
    {name:USER.prenom,jdNatal:USER.jd,pos:USER.pos,AS:USER.AS,MC:USER.MC,lat:USER.lat,lon:USER.lon},
    {name:part.prenom2,jdNatal:part.jd2,pos:part.pos2,AS:part.AS2,MC:part.MC2,lat:part.lat2,lon:part.lon2}
  ];
  const add=(tech,src,ch,pt,asp,w)=>{
    const nature=yRelationPolarityV90(src,asp);
    const sign=nature==='positive'?1:nature==='difficile'?-1:0;
    if(sign===0)return; // support neutre : contexte, mais aucun biais de score ni de texte.
    const delta=sign*w;
    const aspNature=sign<0?'tension':'harmonie';
    const theme=yThemeTransitRelationV26(src,aspNature,delta,m);
    touches.push({tr:tech+' '+src,trCle:tech+'-'+src,sourceQui:ch.name,qui:pt?pt.qui:ch.name,point:pt?pt.label:'cycle',clePoint:pt?pt.cle:src,anchor:false,delta,theme,aspect:asp,aspectNature:aspNature,orb:0,technique:tech});score+=delta;
  };
  for(const ch of charts){
    if(!ch.jdNatal||!ch.pos)continue;const age=calcAnneeVieExacte(ch.jdNatal,jd),anchors=points.filter(p=>p.anchor&&p.qui!==ch.name);
    let p=null,pc=null;try{const jdp=ch.jdNatal+age,pp=calcPos(jdp),ax=calcASMC(jdp,ch.lat,ch.lon);p={...pp,AS:ax.AS,MC:ax.MC};}catch(e){}try{pc=calcConverseProgressionsV82(ch.jdNatal,age,ch.lat,ch.lon);}catch(e){}
    // 01 converse progressions + 02 converse arc
    if(pc)for(const src of ['Soleil','Lune','Venus','Mercure','Mars','AS','MC'])for(const pt of anchors){const a=prevAspectV82(pc[src],pt.lon,[0,60,90,120,180],.34);if(a)add('ProgressionConverse',src,ch,pt,a.aspect,.14*(pt.poids||1));}
    try{const arc=calcConverseArcV82(ch.jdNatal,age),nat={...ch.pos,AS:ch.AS,MC:ch.MC};for(const src of ['Soleil','Lune','Venus','Mars','Jupiter','Saturne','AS','MC'])for(const pt of anchors){const a=prevAspectV82(prevNormV82(nat[src]-arc),pt.lon,[0,60,90,120,180],.30);if(a)add('ArcConverse',src,ch,pt,a.aspect,.15*(pt.poids||1));}}catch(e){}
    // 03/04 transits vers progressés directs/converses
    for(const pl of ['Jupiter','Saturne','Uranus','Neptune','Pluton'])for(const pp of [p,pc])if(pp)for(const key of ['Soleil','Lune','Venus','Mars','AS','MC']){const a=prevAspectV82(t[pl],pp[key],[0,60,90,120,180],.38);if(a){const pt=anchors.find(x=>x.cle===key)||anchors[0];if(pt)add(pp===p?'TransitProgresse':'TransitProgresseConverse',pl,ch,pt,a.aspect,.08);}}
    // 05 progression interne aux angles + 06 phase progressée + 07 ingressions angles progressés
    if(p){for(const src of ['Soleil','Lune','Venus','Mars'])for(const key of ['AS','MC']){const a=prevAspectV82(p[src],p[key],[0,90,180],.25);if(a){const pt=anchors.find(x=>x.cle===key)||anchors[0];if(pt)add('ProgressionInterne',src,ch,pt,a.aspect,.07);}}const ph=prevAspectV82(p.Lune,p.Soleil,[0,90,180],1.1);if(ph&&anchors[0])add('PhaseProgresse','Lune',ch,anchors[0],ph.aspect,.05);for(const key of ['AS','MC'])if(prevSignEdgeV82(p[key])<=.30){const pt=anchors.find(x=>x.cle===key)||anchors[0];if(pt)add('IngressAngleProgresse',key,ch,pt,0,.05);}}
    // 08 stations + 09 cuspides/ancres exactes + 10/11 lunaisons
    for(const pl of ['Jupiter','Saturne','Uranus','Neptune','Pluton'])if(prevStationSpeedV82(jd,pl)<({Jupiter:.05,Saturne:.035,Uranus:.018,Neptune:.012,Pluton:.010}[pl]))for(const pt of anchors){const a=prevAspectV82(t[pl],pt.lon,[0,90,180],.65);if(a)add('Station',pl,ch,pt,a.aspect,.08);}
    for(const pl of ['Jupiter','Saturne','Uranus','Neptune','Pluton'])for(const pt of anchors){const a=prevAspectV82(t[pl],pt.lon,[0],.25);if(a)add('FranchissementAncre',pl,ch,pt,0,.08);}
    const phase=prevDistV82(t.Soleil,t.Lune);if(phase<=5||Math.abs(phase-180)<=5)for(const pt of anchors){const d=Math.min(prevDistV82(t.Soleil,pt.lon),prevDistV82(t.Lune,pt.lon));if(d<=1.1)add(phase<=5?'NouvelleLune':'PleineLune','Lune',ch,pt,phase<=5?0:180,.05);}
    // 12/13 nœuds
    for(const pt of anchors){const a=prevAspectV82(t.Noeud,pt.lon,[90],.55);if(a)add('NoeudCarre','Noeud',ch,pt,90,.05);}const nr=prevAspectV82(t.Noeud,ch.pos.Noeud,[0,180],.75);if(nr&&anchors[0])add('CycleNodal','Noeud',ch,anchors[0],nr.aspect,.04);
    // 14/15 antiscia + contra-antiscia
    for(const pl of ['Jupiter','Saturne','Uranus','Neptune','Pluton'])for(const pt of anchors){if(prevDistV82(calcAntiscia(t[pl]),pt.lon)<=.36)add('Antiscia',pl,ch,pt,0,.04);if(prevDistV82(prevNormV82(calcAntiscia(t[pl])+180),pt.lon)<=.34)add('ContraAntiscia',pl,ch,pt,180,.04);}
    // 16/17 midpoints personnels utilisés uniquement comme confirmations du lien déjà actif.
    const mids=[];if(ch.pos.Soleil!==undefined&&ch.pos.Lune!==undefined)mids.push(['MidpointSoleilLune',prevMidpointV82(ch.pos.Soleil,ch.pos.Lune)]);if(ch.pos.Venus!==undefined&&ch.pos.Mars!==undefined)mids.push(['MidpointVenusMars',prevMidpointV82(ch.pos.Venus,ch.pos.Mars)]);for(const [tech,mid] of mids)for(const pl of ['Jupiter','Saturne','Uranus','Neptune','Pluton']){const a=prevAspectV82(t[pl],mid,[0,90,180],.48);if(a&&anchors[0])add(tech,pl,ch,anchors[0],a.aspect,.04);}
    // 18 Parts arabes
    try{const nuit=prevChartIsNightV88(ch.jdNatal,ch.lat,ch.lon,ch.pos.Soleil,ch.AS,ch.MC),pf=calcPartFortune(ch.AS,ch.pos.Soleil,ch.pos.Lune,nuit),pe=calcPartEsprit(ch.AS,ch.pos.Soleil,ch.pos.Lune,nuit);for(const pt0 of [pf,pe])for(const pl of ['Jupiter','Saturne','Uranus','Neptune','Pluton','Venus']){const a=prevAspectV82(t[pl],pt0,[0,90,180],.48);if(a&&anchors[0])add('PartArabe',pl,ch,anchors[0],a.aspect,.04);}}catch(e){}
    // 19 maître de l'année
    try{const prof=prevProfectionLordV82(ch.jdNatal,jd,ch.AS),lord=prof.lord;if(lord&&t[lord]!==undefined)for(const pt of anchors){const a=prevAspectV82(t[lord],pt.lon,[0,60,90,120,180],.5);if(a)add('MaitreAnnee',lord,ch,pt,a.aspect,.05);}}catch(e){}
    // 20 révolution solaire détaillée
    try{const yr=Math.max(0,Math.floor(calcAnneeVieExacte(ch.jdNatal,jd))),jrs=calcRevolutionSolaire(ch.jdNatal,yr),rs=calcPos(jrs),ax=calcASMC(jrs,ch.lat,ch.lon);for(const val of [ax.AS,ax.MC])for(const pt of anchors){const a=prevAspectV82(val,pt.lon,[0,90,180],.55);if(a)add('AngleRS','RS',ch,pt,a.aspect,.05);}for(const pl of ['Jupiter','Saturne','Uranus','Neptune','Pluton','Venus','Mars'])for(const pt of anchors){const a=prevAspectV82(rs[pl],pt.lon,[0,60,90,120,180],.45);if(a)add('PlaneteRS',pl,ch,pt,a.aspect,.04);}}catch(e){}
  }
  // Cap strict : les techniques complémentaires ne doivent jamais écraser le moteur relationnel principal.
  if(Math.abs(score)>1.15)score=Math.sign(score)*1.15;
  const themeScore={};for(const x of touches){if(x.theme)themeScore[x.theme]=(themeScore[x.theme]||0)+Math.abs(x.delta||0);}const themes=Object.keys(themeScore).sort((a,b)=>themeScore[b]-themeScore[a]).slice(0,4);
  return {score,touches:touches.slice(0,18),themes,relevant:true};
}

async function yScannerRelation(part, debut, jours, onProg, relationMode) {
  const mode = yModeRelationV26(relationMode);
  const points = yPointsRelation(part, mode);
  const res = [];
  const jd0 = julianDay(debut.getFullYear(), debut.getMonth()+1, debut.getDate(), 12);
  for (let j=0; j<jours; j++) {
    const jd = jd0 + j;
    const date = jdVersDate(jd);
    const posT = calcPos(jd);
    const sc = yScoreTransitRelation(posT, points, mode);
    const comp = yComplementRelationV81(jd, part, points, mode, !!sc.relevant);
    const baseRelevant=!!sc.relevant||!!comp.relevant;
    const comp82 = yComplementRelationV82(jd, part, points, mode, baseRelevant);
    const relevant=baseRelevant||!!comp82.relevant;
    const touches=relevant?[...(sc.touches||[]),...(comp.touches||[]),...(comp82.touches||[])]:[];
    const themeScore={};
    for(const x of touches){if(x.theme)themeScore[x.theme]=(themeScore[x.theme]||0)+Math.abs(x.delta||0);}
    const themes=Object.keys(themeScore).sort((a,b)=>themeScore[b]-themeScore[a]).slice(0,4);
    res.push({date, jd, score:relevant?(sc.score+comp.score+(comp82.score||0)):0, themes, touches, relevant, anchorCount:(sc.anchorCount||0)+(comp.crossRelevant?2:0)});
    if (j % 10 === 0 && onProg) { onProg(j / jours); await new Promise(r=>setTimeout(r,0)); }
  }
  if (onProg) onProg(1);
  return res;
}

function yCleThemeModeV26(theme) {
  const t = String(theme || '').toLowerCase();
  if (t.indexOf('coop')>=0 || t.indexOf('apais')>=0 || t.indexOf('complic')>=0 || t.indexOf('attirance')>=0 || t.indexOf('rapprochement')>=0 || t.indexOf('ven')>=0 || t.indexOf('attention')>=0) return 'venus';
  if (t.indexOf('initiative')>=0 || t.indexOf('exécution')>=0 || t.indexOf('tension')>=0 || t.indexOf('réactivité')>=0 || t.indexOf('désir')>=0 || t.indexOf('précipitation')>=0 || t.indexOf('action')>=0) return 'mars';
  if (t.indexOf('communication')>=0 || t.indexOf('conversation')>=0 || t.indexOf('dialogue')>=0 || t.indexOf('malentendu')>=0 || t.indexOf('consigne')>=0 || t.indexOf('mise au point')>=0) return 'mercure';
  if (t.indexOf('cadre')>=0 || t.indexOf('frontière')>=0 || t.indexOf('responsabil')>=0 || t.indexOf('délai')>=0 || t.indexOf('distance')>=0 || t.indexOf('frein')>=0 || t.indexOf('poids')>=0 || t.indexOf('consolidation')>=0) return 'saturne';
  if (t.indexOf('flou')>=0 || t.indexOf('illusion')>=0 || t.indexOf('écoute')>=0 || t.indexOf('pardon')>=0 || t.indexOf('neptune')>=0 || t.indexOf('confusion')>=0) return 'neptune';
  if (t.indexOf('rapport de force')>=0 || t.indexOf('emprise')>=0 || t.indexOf('stratég')>=0 || t.indexOf('vérité')>=0 || t.indexOf('transformation')>=0 || t.indexOf('contrôle')>=0) return 'pluton';
  if (t.indexOf('instabilité')>=0 || t.indexOf('imprévu')>=0 || t.indexOf('nouveauté')>=0 || t.indexOf('autonomie')>=0 || t.indexOf('changement')>=0 || t.indexOf('air')>=0) return 'uranus';
  if (t.indexOf('ouverture')>=0 || t.indexOf('opportunité')>=0 || t.indexOf('appui')>=0 || t.indexOf('soutien')>=0 || t.indexOf('joie')>=0 || t.indexOf('jupiter')>=0) return 'jupiter';
  if (t.indexOf('sensibilité')>=0 || t.indexOf('climat humain')>=0 || t.indexOf('familial')>=0 || t.indexOf('sécurité')>=0 || t.indexOf('mémoire')>=0 || t.indexOf('disponibilité')>=0) return 'lune';
  if (t.indexOf('place')>=0 || t.indexOf('rôle')>=0 || t.indexOf('reconnaissance')>=0 || t.indexOf('ego')>=0 || t.indexOf('visibilité')>=0 || t.indexOf('soleil')>=0) return 'soleil';
  return 'general';
}
function yCleTheme(theme) { return yCleThemeModeV26(theme); }

function yTexteThemeModeV26(theme, positif, mode) {
  const m = yModeRelationV26(mode);
  const cle = yCleThemeModeV26(theme);
  const T = {
    pro: {
      venus:{pos:'Cette fenêtre favorise la coopération professionnelle : échange plus cordial, diplomatie, écoute et possibilité de rétablir une confiance de travail.', neg:'Un désaccord peut être masqué par une façade cordiale. Il faut formuler clairement la demande professionnelle et rester factuel.'},
      mars:{pos:'La période soutient l’action : décision rapide, avancée sur un dossier, relance opérationnelle ou clarification d’une tâche.', neg:'Le risque est opérationnel : impatience, ton trop direct, réponse à chaud ou conflit dans l’exécution. Il faut canaliser l’échange.'},
      mercure:{pos:'Moment utile pour transmettre une consigne, négocier, corriger un malentendu, préparer un mail ou valider un accord écrit.', neg:'Les messages peuvent être mal interprétés. Il faut reformuler, confirmer par écrit et éviter les conclusions hâtives.'},
      saturne:{pos:'La période aide à poser un cadre : responsabilités, délais, méthode, engagement et fiabilité dans la collaboration.', neg:'La collaboration peut paraître lourde : distance hiérarchique, blocage, retard, charge ou impression d’évaluation. Il faut sécuriser les faits.'},
      neptune:{pos:'L’écoute peut être meilleure, mais elle doit rester reliée à des objectifs précis. Bon moment pour apaiser sans perdre le cadre.', neg:'Le flou domine : consignes imprécises, promesses vagues, manque de traçabilité ou responsabilités mal définies.'},
      pluton:{pos:'La période peut aider à clarifier une stratégie, un rapport d’influence, une méthode ou une réorganisation nécessaire.', neg:'Le risque porte sur le rapport de force : contrôle, non-dits, pression, influence ou lutte de position. Il faut documenter et rester factuel.'},
      uranus:{pos:'La période favorise une nouvelle méthode, un ajustement d’organisation, plus d’autonomie ou une solution inattendue.', neg:'Le climat peut devenir instable : imprévu, réaction brusque, besoin d’autonomie ou changement de cap. Il faut éviter l’improvisation totale.'},
      jupiter:{pos:'La fenêtre ouvre une possibilité : appui, visibilité, proposition, développement d’un projet ou soutien plus large.', neg:'Attention aux engagements trop larges, promesses excessives ou objectifs mal calibrés. Il faut garder une limite réaliste.'},
      lune:{pos:'La disponibilité humaine est meilleure. Bon moment pour prendre la température, apaiser une crispation ou comprendre les besoins concrets.', neg:'La susceptibilité ou la fatigue peut peser sur le travail. Il faut éviter les réactions personnelles et revenir aux faits.'},
      soleil:{pos:'La période met en avant la place de chacun : rôle, reconnaissance, visibilité et positionnement professionnel.', neg:'Les ego ou la question de reconnaissance peuvent devenir trop visibles. Il faut revenir au rôle et à l’objectif commun.'},
      general:{pos:'La période est utile pour faire avancer la collaboration avec méthode et clarté.', neg:'La période demande davantage de cadre, de faits et de traces écrites.'}
    },
    amitie: {
      venus:{pos:'La complicité amicale est plus simple : échange agréable, soutien, envie de partager un moment ou de renouer sans pression.', neg:'Une attente d’attention peut créer une susceptibilité. Mieux vaut dire simplement ce qui manque à l’amitié.'},
      mars:{pos:'Bonne période pour proposer une activité, reprendre une dynamique ou faire quelque chose de concret ensemble.', neg:'L’agacement peut monter vite. Il faut éviter les reproches impulsifs et laisser retomber la tension.'},
      mercure:{pos:'La discussion amicale passe mieux : explications, messages, mise au point ou humour peuvent aider.', neg:'Un malentendu amical peut grossir. Il faut reformuler au lieu d’interpréter.'},
      saturne:{pos:'L’amitié se prouve par la fiabilité : présence, régularité, aide concrète.', neg:'La distance ou le manque de disponibilité peut être mal vécu. Il faut respecter le rythme de chacun.'},
      neptune:{pos:'L’écoute et l’empathie sont favorisées, à condition de ne pas tout porter à la place de l’autre.', neg:'Le flou dans les attentes peut créer de la déception. Il faut clarifier ce que chacun peut donner.'},
      pluton:{pos:'L’amitié peut évoluer en profondeur si un sujet vrai est abordé sans pression.', neg:'Attention aux non-dits, au contrôle ou à la possessivité amicale.'},
      uranus:{pos:'Une nouveauté peut faire du bien à l’amitié : changement de rythme, sortie différente, espace retrouvé.', neg:'Le besoin de liberté peut être mal interprété. Il faut éviter de forcer la disponibilité.'},
      jupiter:{pos:'Joie partagée, soutien et envie d’élargir les projets communs.', neg:'Promettre trop ou attendre trop peut déséquilibrer l’amitié.'},
      lune:{pos:'Présence, écoute et petits gestes du quotidien renforcent le lien amical.', neg:'La sensibilité peut être plus forte : éviter de répondre à chaud.'},
      soleil:{pos:'Chacun peut trouver sa place dans l’amitié.', neg:'Un ego blessé ou un besoin de reconnaissance peut créer une crispation.'},
      general:{pos:'Période favorable à un échange amical simple.', neg:'Période à aborder avec tact dans l’amitié.'}
    },
    famille: {
      venus:{pos:'Fenêtre favorable pour apaiser le climat familial, renouer un dialogue doux ou faire un geste de réconciliation.', neg:'Une attente de reconnaissance familiale peut être sensible. Mieux vaut formuler les choses calmement.'},
      mars:{pos:'Bonne période pour régler une action concrète en famille : démarche, organisation, aide pratique.', neg:'La tension familiale peut monter vite. Éviter les discussions à chaud.'},
      mercure:{pos:'Le dialogue familial est plus accessible : explication, mise au point, organisation.', neg:'Malentendus ou phrases mal reçues : il faut reformuler et éviter les sous-entendus.'},
      saturne:{pos:'La période aide à poser un cadre familial : responsabilités, limites, organisation.', neg:'Les responsabilités peuvent peser. Il faut éviter de tout porter seul.'},
      neptune:{pos:'Écoute et compassion sont favorisées, mais sans se noyer dans le flou.', neg:'Flou familial, non-dits ou culpabilité possible : demander des faits concrets.'},
      pluton:{pos:'Un sujet familial profond peut être abordé avec plus de vérité.', neg:'Risque de rapport de force familial ou de vieux schéma qui remonte.'},
      uranus:{pos:'Un changement familial peut ouvrir une respiration.', neg:'Imprévu familial ou besoin de distance : ne pas réagir trop vite.'},
      jupiter:{pos:'Soutien familial, générosité et ouverture sont favorisés.', neg:'Attention aux attentes excessives ou promesses trop larges.'},
      lune:{pos:'Le besoin de sécurité familiale est plus facile à entendre.', neg:'Sensibilité familiale élevée : privilégier le calme.'},
      soleil:{pos:'La place de chacun dans la famille peut être mieux reconnue.', neg:'Les questions d’ego ou de rôle familial peuvent ressortir.'},
      general:{pos:'Période favorable à une amélioration familiale concrète.', neg:'Période familiale sensible à aborder avec tact.'}
    },
    ex: {
      venus:{pos:'Fenêtre utile pour apaiser le lien passé ou échanger avec plus de douceur, sans forcément relancer quoi que ce soit.', neg:'La nostalgie peut brouiller le jugement. Il faut distinguer souvenir, manque et réalité actuelle.'},
      mars:{pos:'Une initiative de clarification est possible si elle reste simple et maîtrisée.', neg:'Réaction à chaud, colère ou impulsion de contact : attendre avant d’écrire.'},
      mercure:{pos:'Bonne période pour une mise au point claire, un message sobre ou une explication utile.', neg:'Un ancien malentendu peut revenir. Il faut éviter les accusations.'},
      saturne:{pos:'La période aide à poser une frontière saine et à respecter la réalité du lien passé.', neg:'Le poids du passé peut alourdir les échanges. Ne pas chercher une réparation immédiate.'},
      neptune:{pos:'Pardon ou recul possible, mais sans idéaliser.', neg:'Le flou nostalgique peut faire confondre regret et décision.'},
      pluton:{pos:'Le lien passé peut être transformé en compréhension plus mature.', neg:'Attention à l’emprise ancienne, au besoin de contrôle ou aux vieux schémas.'},
      uranus:{pos:'Une prise de distance peut libérer.', neg:'Retour imprévisible ou réaction inattendue : garder une marge.'},
      jupiter:{pos:'Du recul constructif peut permettre de voir l’histoire plus largement.', neg:'Ne pas rouvrir plus que ce qui est réellement souhaité.'},
      lune:{pos:'La mémoire émotionnelle peut être entendue sans tout réactiver.', neg:'Sensibilité du passé : éviter de répondre sous l’émotion.'},
      soleil:{pos:'Clarifier la place actuelle de chacun aide à sortir de l’ambiguïté.', neg:'Un ego blessé peut reprendre le dessus.'},
      general:{pos:'Période utile pour clarifier le lien passé.', neg:'Période à aborder sans impulsivité.'}
    },
    rencontre: {
      venus:{pos:'Fenêtre favorable à l’attirance, à une approche douce, à un premier échange agréable ou à un rendez-vous simple.', neg:'L’envie de plaire peut créer trop d’attente. Garder un rythme naturel.'},
      mars:{pos:'L’élan est présent : proposer, bouger, provoquer une occasion peut fonctionner.', neg:'Attention à la précipitation ou au ton trop direct.'},
      mercure:{pos:'La conversation démarre plus facilement. Bon moment pour écrire, appeler ou clarifier une intention.', neg:'Malentendu de départ possible : rester simple et explicite.'},
      saturne:{pos:'Le rythme peut être posé et sérieux, utile pour vérifier la fiabilité.', neg:'Un frein, une distance ou une réserve peut ralentir le début du lien.'},
      neptune:{pos:'Le charme et l’imaginaire sont présents, à condition de rester lucide.', neg:'Idéalisation ou projection trop rapide : vérifier les faits.'},
      pluton:{pos:'Intensité possible, mais à vivre sans stratégie.', neg:'Jeu de pouvoir ou fascination excessive : garder du recul.'},
      uranus:{pos:'Rencontre inattendue, surprise ou envie de sortir du cadre.', neg:'Instabilité du début : ne pas exiger trop vite une réponse claire.'},
      jupiter:{pos:'Ouverture, confiance et envie de découvrir l’autre.', neg:'Projection excessive ou promesse trop rapide.'},
      lune:{pos:'Sentiment de sécurité ou de familiarité possible.', neg:'Susceptibilité au démarrage : ne pas surinterpréter.'},
      soleil:{pos:'Chacun peut se montrer plus clairement.', neg:'Besoin de briller ou ego à doser.'},
      general:{pos:'Période favorable à un début de lien.', neg:'Période de rencontre à aborder avec prudence.'}
    },
    compliquee: {
      venus:{pos:'Fenêtre d’apaisement : gestes simples, mots plus doux, possibilité de détendre le climat.', neg:'Une attente affective floue peut compliquer la situation. Il faut dire clairement ce qui est attendu.'},
      mars:{pos:'Période utile pour agir ou clarifier, mais sans brusquer.', neg:'La tension peut monter rapidement : éviter les ultimatums et les réactions à chaud.'},
      mercure:{pos:'Moment favorable à une mise au point, une vraie conversation ou une reformulation.', neg:'Communication sensible : un mot mal choisi peut relancer la confusion.'},
      saturne:{pos:'Le cadre aide : limites, rythme, responsabilités, décisions concrètes.', neg:'Blocage, froideur ou impression d’impasse possible. Avancer par étapes.'},
      neptune:{pos:'Écoute possible, mais il faut garder les pieds sur terre.', neg:'Confusion, promesses floues ou non-dits : demander du concret.'},
      pluton:{pos:'Une vérité profonde peut émerger si personne ne cherche à contrôler.', neg:'Rapport de force, jalousie ou manipulation possible : ne pas entrer dans le jeu.'},
      uranus:{pos:'Un changement peut libérer une situation figée.', neg:'Instabilité ou besoin d’air : éviter de forcer.'},
      jupiter:{pos:'Ouverture prudente, marge de dialogue, possibilité de prendre du recul.', neg:'Ne pas croire qu’un moment favorable règle tout.'},
      lune:{pos:'La sécurité émotionnelle peut être rétablie par une présence simple.', neg:'Réactivité émotionnelle forte : ralentir.'},
      soleil:{pos:'Le positionnement de chacun peut devenir plus clair.', neg:'Ego et besoin d’avoir raison peuvent prendre trop de place.'},
      general:{pos:'Période utile pour clarifier la situation.', neg:'Période sensible à cadrer.'}
    }
  };
  const modeTexts = T[m] || T.couple || T.rencontre;
  const obj = modeTexts[cle] || modeTexts.general;
  return positif ? obj.pos : obj.neg;
}
function yTexteTheme(theme, positif, relationLabel) { return yTexteThemeModeV26(theme, positif, relationLabel); }
function yTexteThemePro(theme, positif) { return yTexteThemeModeV26(theme, positif, 'pro'); }

function yConseilThemeModeV26(theme, positif, mode) {
  const m = yModeRelationV26(mode);
  const cle = yCleThemeModeV26(theme);
  const pro = {
    venus:['Utiliser ce créneau pour un échange cordial, une demande de coopération ou un retour constructif.','Rester factuel et explicite : pas de sous-entendu, pas de demande floue.'],
    mars:['Faire avancer une tâche concrète : décision, dossier, prochaine étape.','Éviter les échanges à chaud ; revenir au planning et aux faits.'],
    mercure:['Mettre par écrit consigne, accord, validation ou prochaine étape.','Reformuler et demander confirmation avant de conclure.'],
    saturne:['Parler cadre, responsabilités, délais et méthode.','Sécuriser le dossier avec traces écrites et calendrier.'],
    neptune:['Écouter, mais vérifier objectifs, rôles et faits.','Demander des dates, responsabilités et validations écrites.'],
    pluton:['Aborder le sujet stratégique calmement, sans bras de fer.','Documenter, limiter les ambiguïtés et éviter le rapport de force.'],
    uranus:['Proposer une nouveauté avec cadre et étape test.','Accepter l’autonomie sans accepter la désorganisation.'],
    jupiter:['Présenter un dossier, demander un appui ou élargir un projet.','Limiter l’engagement à ce qui peut réellement être tenu.'],
    lune:['Prendre la température humaine, puis décider sur des faits.','Ralentir et revenir aux faits observables avant de répondre.'],
    soleil:['Clarifier les rôles et le niveau de responsabilité.','Éviter le duel d’ego ; revenir à la mission commune.'],
    general:['Avancer sur une étape professionnelle claire.','Ralentir, cadrer et documenter avant de décider.']
  };
  if (m === 'pro') { const a = pro[cle] || pro.general; return positif ? a[0] : a[1]; }
  const base = {
    venus:['Créer du lien de façon simple et adaptée au type de relation choisi.','Formuler clairement le besoin au lieu d’attendre que l’autre devine.'],
    mars:['Faire une action concrète, courte et claire.','Éviter la réaction immédiate ; attendre que la tension baisse.'],
    mercure:['Prévoir une conversation claire avec une question précise.','Reformuler et vérifier avant de conclure.'],
    saturne:['Parler cadre, limites, rythme ou engagement concret.','Ne pas dramatiser la distance ; chercher des actes observables.'],
    neptune:['Garder l’écoute, mais vérifier que tout le monde parle de la même chose.','Demander des faits et éviter les promesses floues.'],
    pluton:['Aller au fond du sujet sans manipulation ni test.','Éviter le contrôle, les ultimatums et les rapports de force.'],
    uranus:['Introduire de la nouveauté sans imposer une rupture de rythme.','Laisser de l’espace et éviter d’exiger une réponse immédiate.'],
    jupiter:['Profiter de l’ouverture pour proposer ou élargir prudemment.','Ne pas promettre plus que ce qui peut être tenu.'],
    lune:['Miser sur présence, écoute et sécurité.','Ralentir et ne pas répondre à une émotion par une autre émotion.'],
    soleil:['Dire clairement la place de chacun.','Ne pas transformer l’échange en duel d’ego.'],
    general:['Avancer simplement, sans surcharger la période.','Ralentir et clarifier avant de décider.']
  };
  const a = base[cle] || base.general;
  return positif ? a[0] : a[1];
}
function yConseilTheme(theme, positif, relationLabel) { return yConseilThemeModeV26(theme, positif, relationLabel); }
function yConseilThemePro(theme, positif) { return yConseilThemeModeV26(theme, positif, 'pro'); }

function yClimatModeV26(score, mode) {
  const m = yModeRelationV26(mode);
  if (m === 'pro') {
    if (score >= 2.5) return {label:'très favorable pour coopérer', icone:'✅'};
    if (score >= 0.8) return {label:'favorable professionnellement', icone:'🟢'};
    if (score >= -0.8) return {label:'neutre / à structurer', icone:'☽'};
    if (score >= -2.5) return {label:'à cadrer avec méthode', icone:'⚠️'};
    return {label:'sensible professionnellement', icone:'🔴'};
  }
  if (score >= 2.5) return {label:'très favorable', icone:'💜'};
  if (score >= 0.8) return {label:'favorable', icone:'✨'};
  if (score >= -0.8) return {label:'neutre / évolutif', icone:'☽'};
  if (score >= -2.5) return {label:'à manier avec tact', icone:'⚠️'};
  return {label:'sensible', icone:'⚡'};
}
function yClimat(scoreMoyen) { return yClimatModeV26(scoreMoyen, yModeRelationV26()); }
function yClimatPro(scoreMoyen) { return yClimatModeV26(scoreMoyen, 'pro'); }

function yHtmlGrandesPeriodes(periodes, jours, relationMode) {
  const mode=yModeRelationV26(relationMode);
  if(!periodes || !periodes.length || jours<=365) return '';
  const titre=jours>730?'☽ Convergences de fond par semestre':'☽ Convergences de fond par trimestre';
  return '<div class="ev-section-titre">'+titre+'</div>'+periodes.map(p=>{
    const cl=yClimatModeV26(p.score,mode);
    const axes=(p.themes||[]).slice(0,3).join(', ')||'plusieurs axes du lien';
    return '<div class="ev-cycle"><div class="ev-cycle-titre">'+yEsc(p.label)+' — '+yEsc(cl.icone)+' '+yEsc(cl.label)+'</div><div class="ev-cycle-barre-bg"><div class="ev-cycle-barre" style="width:'+Math.max(8,Math.min(100,50+p.score*8))+'%"></div></div><div class="ev-cycle-desc"><p><strong>Convergence :</strong> '+p.cycleCount+' cycles astrologiques distincts se concentrent sur cette période.</p><p><strong>Axes concernés :</strong> '+yEsc(axes)+'.</p><p style="opacity:.78">Les événements précis ne sont pas répétés ici : ils sont détaillés une seule fois dans les cartes ci-dessous.</p></div></div>';
  }).join('');
}

function yHtmlPics(titre, liste, positif, relationMode) {
  const mode=yModeRelationV26(relationMode);
  const cfg=yCfgRelationV26(mode);
  if(!liste || !liste.length) return '';
  const section=titre||(positif?cfg.fav:cfg.vig);
  const cards=[];
  let lastConseil='';
  (liste||[]).forEach((r,idx)=>{
    const theme=yThemePrincipal(r);
    const label=positif?cfg.fav:cfg.vig;
    const detail=yTexteThemeModeV26(theme,positif,mode);
    let conseil=yConseilThemeModeV26(theme,positif,mode);
    if(conseil===lastConseil) conseil=''; else lastConseil=conseil;
    const touch=yTouchePrincipale(r);
    const debut=r.cycleStart||r.date, fin=r.cycleEnd||r.date;
    const span=r.cycleSpanDays||1;
    const dateTxt=span>=3 ? ('Du '+yDateFr(debut)+' au '+yDateFr(fin)) : yDateFr(r.date);
    const asp=touch ? yAspectTexteRelation(touch.aspect) : 'aspect';
    const activation=touch ? '<p style="margin-top:0.35rem"><strong>Cause astrologique :</strong> '+yEsc(touch.tr)+' en '+yEsc(asp)+' avec '+yEsc(touch.point)+' de '+yEsc(touch.qui)+'.</p>' : '';
    const passages=(r.passages||[]).length>1 ? '<p style="margin-top:0.35rem"><strong>Passages clés :</strong> '+(r.passages||[]).map(d=>yDateCourte(d)).join(' · ')+'.</p>' : '';
    const autres=(r.themes||[]).slice(1,3);
    const convergence=autres.length ? '<p style="margin-top:0.35rem"><strong>Convergences secondaires :</strong> '+yEsc(autres.join(', '))+'.</p>' : '';
    const conseilHtml=conseil ? '<p style="margin-top:0.35rem"><strong>Repère pratique :</strong> '+yEsc(conseil)+'</p>' : '';
    cards.push('<div class="fenetre-card"><div class="fenetre-rang">'+(idx+1)+' · '+yEsc(label)+'</div><div class="fenetre-date">'+dateTxt+'</div><div class="fenetre-periode">Cycle distinct · axe '+(mode==='pro'?'professionnel':'dominant')+' : '+yEsc(theme)+' · intensité '+Number(r.cycleStrength||Math.abs(r.score||0)).toFixed(1)+'</div><div class="ev-card-desc"><p>'+yEsc(detail)+'</p>'+activation+passages+convergence+conseilHtml+'</div></div>');
  });
  return '<div class="ev-section-titre">'+yEsc(section)+'</div>'+cards.join('');
}

function yRapportLocal(part, relationMode, debut, fin, moyenne, picsPos, picsNeg, mois, jours, grandesPeriodes, cycles) {
  const mode=yModeRelationV26(relationMode);
  const nomA=USER.prenom, nomB=part.prenom2;
  const nbPos=(picsPos||[]).length, nbNeg=(picsNeg||[]).length;
  const nbCycles=(cycles||[]).length;
  const labels={
    couple:{titre:'LECTURE D’ENSEMBLE DU COUPLE',nature:'le couple'},
    rencontre:{titre:'LECTURE D’ENSEMBLE DE LA RENCONTRE',nature:'ce début de lien'},
    ex:{titre:'LECTURE D’ENSEMBLE DU LIEN PASSÉ',nature:'ce lien passé'},
    compliquee:{titre:'LECTURE D’ENSEMBLE DE LA RELATION',nature:'cette relation compliquée'},
    amitie:{titre:'LECTURE D’ENSEMBLE DE L’AMITIÉ',nature:'cette amitié'},
    famille:{titre:'LECTURE D’ENSEMBLE DU LIEN FAMILIAL',nature:'ce lien familial'},
    pro:{titre:'LECTURE D’ENSEMBLE DE LA COLLABORATION',nature:'cette relation professionnelle'}
  };
  const cfg=labels[mode]||labels.couple;
  if(!nbPos && !nbNeg){
    return `1. ${cfg.titre}\nDu ${yDateCourte(debut)} au ${yDateCourte(fin)}, aucun cycle suffisamment net ne ressort spécifiquement pour ${cfg.nature}. Les événements appartenant à d’autres domaines ne sont pas recyclés pour remplir cette analyse.\n\n2. INTERPRÉTATION\nUne période peu marquée astrologiquement n’est ni positive ni négative : elle signifie simplement qu’aucun mouvement relationnel majeur n’atteint le seuil retenu.`;
  }
  let dynamique='contrastée';
  if(nbPos && !nbNeg) dynamique='principalement porteuse';
  else if(nbNeg && !nbPos) dynamique='principalement exigeante';
  else if(nbPos>=nbNeg+2) dynamique='plutôt porteuse avec quelques points de vigilance';
  else if(nbNeg>=nbPos+2) dynamique='plutôt exigeante avec quelques ouvertures';
  const convergence=(grandesPeriodes||[]).length
    ? `Sur les périodes longues, ${(grandesPeriodes||[]).length} convergence${(grandesPeriodes||[]).length>1?'s':''} de plusieurs cycles est signalée séparément, sans répéter leurs détails.`
    : `Aucune convergence longue supplémentaire n’est affichée : les cycles individuels donnent ici l’information la plus précise.`;
  return `1. ${cfg.titre}\nEntre ${nomA} et ${nomB}, la période est ${dynamique}. Le moteur a retenu ${nbPos} cycle${nbPos>1?'s':''} favorable${nbPos>1?'s':''} et ${nbNeg} cycle${nbNeg>1?'s':''} de vigilance parmi ${nbCycles||nbPos+nbNeg} cycle${(nbCycles||nbPos+nbNeg)>1?'s':''} astrologique${(nbCycles||nbPos+nbNeg)>1?'s':''} distinct${(nbCycles||nbPos+nbNeg)>1?'s':''}.\n\n2. COMMENT LIRE LES CARTES\nChaque phénomène astrologique n’est expliqué qu’une seule fois. Lorsqu’un transit comporte plusieurs passages, ils sont regroupés dans la même carte avec leurs dates clés au lieu de produire plusieurs prévisions identiques.\n\n3. TENDANCE DE FOND\n${convergence}`;
}

function yForcerTexteSelonModeV26(html, mode) {
  // V76 — garde-fou de sortie, PAS un moteur de traduction de domaine.
  // Si un texte hors contexte apparaît malgré le calcul/prompt, on le retire :
  // on ne transforme jamais « amour » en « travail » ou « amitié » en « famille ».
  const out=String(html||'');
  const m=yModeRelationV26(mode);
  const forbidden={
    pro:/\b(amour|amoureux|amoureuse|attirance|séduction|passion|tendresse|jalousie|désir sexuel|couple amoureux|rupture sentimentale)\b/i,
    famille:/\b(amitié|amitiés|amical|amicale|amicaux|amicales|séduction|attirance|amoureux|amoureuse|couple amoureux)\b/i,
    amitie:/\b(séduction|attirance sexuelle|amoureux|amoureuse|couple amoureux|passion romantique)\b/i
  };
  const re=forbidden[m];
  if(!re || typeof document==='undefined') return out;
  try{
    const box=document.createElement('div');
    box.innerHTML=out;
    box.querySelectorAll('p,li').forEach(el=>{
      if(re.test(String(el.textContent||''))) el.remove();
    });
    return box.innerHTML;
  }catch(e){return out;}
}

function yNettoyerBlocProStrict(html) { return yForcerTexteSelonModeV26(html, 'pro'); }


async function analyserPrevisionsSynastrie() {
  const err = document.getElementById('y-err');
  if (err) err.style.display = 'none';
  const part = yLirePartenaireSynastrie();
  if (!part) return;
  const mode = yModeRelationV26();
  const cfg = yCfgRelationV26(mode);
  window.ASTRO_SYNASTRIE_LAST_MODE = mode;
  window.ASTRO_SYNASTRIE_FORCE_PRO = mode === 'pro';
  if (document.documentElement) document.documentElement.setAttribute('data-synastrie-mode', mode);

  const per = document.getElementById('y-periode').value;
  let debut = new Date(); debut.setHours(12,0,0,0);
  let jours = parseInt(per,10) || 30;
  if (per === 'date') {
    const cible = yParseDateFr(document.getElementById('y-date-cible').value.trim());
    if (!cible) { affErr('y-err','Indiquez une date précise valide. Ex : 14/02/2027'); return; }
    debut = new Date(cible.getFullYear(), cible.getMonth(), cible.getDate()-15, 12);
    jours = 31;
  }
  const fin = new Date(debut.getFullYear(), debut.getMonth(), debut.getDate()+jours-1, 12);
  const btn1 = document.getElementById('y-btn');
  const btn2 = document.getElementById('y-prev-btn');
  if (btn1) btn1.disabled = true;
  if (btn2) btn2.disabled = true;
  const pw=document.getElementById('y-pw'),pb=document.getElementById('y-pb'),pl=document.getElementById('y-pl');
  pw.style.display='block'; pb.style.width='10%'; pl.textContent = cfg.progress;

  const liste = await yScannerRelation(part, debut, jours, p => {
    pb.style.width = `${10 + Math.round(p*70)}%`;
    pl.textContent = jours > 365 ? `Analyse ${cfg.short} : tendances par trimestre/semestre…` : cfg.progress;
  }, mode);
  const moyenne = liste.reduce((s,r)=>s+r.score,0) / Math.max(1,liste.length);
  const paramsLongueur = yParametresLongueur(jours, per);
  const cyclesRelation = yConstruireCyclesRelation(liste);
  const picsPos = ySelectionnerCyclesRelation(cyclesRelation, true, paramsLongueur.pos);
  const picsNeg = ySelectionnerCyclesRelation(cyclesRelation, false, paramsLongueur.neg);
  const mois = yRegrouperMois(liste);
  const grandesPeriodes = yRegrouperGrandesPeriodes(liste, jours, cyclesRelation);

  pb.style.width='88%'; pl.textContent = 'Paquita consulte les astres…';
  const rapport = yRapportLocal(part, mode, debut, fin, moyenne, picsPos, picsNeg, mois, jours, grandesPeriodes, cyclesRelation);
  const climat = yClimatModeV26(moyenne, mode);
  const cycleBadge = jours > 730 ? 'Cycles longs regroupés · convergences par semestre' : (jours > 365 ? 'Cycles regroupés · convergences par trimestre' : 'Cycles astrologiques distincts · sans répétitions');
  const entete = `<div class="rapport-bloc" style="margin-bottom:1rem">
    <div class="rapport-bloc-titre">Synthèse rapide</div>
    <div class="rapport-texte">
      <p><strong>${yEsc(cfg.scoreLabel)} :</strong> ${yEsc(climat.icone)} ${yEsc(climat.label)} — score moyen ${moyenne.toFixed(1)}</p>
      <p><strong>Période analysée :</strong> du ${yDateCourte(debut)} au ${yDateCourte(fin)}</p>
      <p><strong>Type de relation :</strong> ${yEsc(cfg.label)}</p>
      ${yBadgeModeV26(mode)}
      <div class="mode-cycle-badge">${yEsc(cycleBadge)}</div>
    </div>
  </div>`;
  let htmlFenetres = entete + yHtmlGrandesPeriodes(grandesPeriodes, jours, mode) + yHtmlPics(cfg.fav, picsPos, true, mode) + yHtmlPics(cfg.vig, picsNeg, false, mode);
  let htmlRapport = formatRapport(rapport);
  htmlFenetres = yForcerTexteSelonModeV26(htmlFenetres, mode);
  htmlRapport = yForcerTexteSelonModeV26(htmlRapport, mode);

  document.getElementById('y-fenetres').innerHTML = htmlFenetres;
  document.getElementById('y-rapport').innerHTML = htmlRapport;
  document.getElementById('y-rapport-titre').textContent = cfg.prevTitle;
  document.getElementById('y-res-titre').textContent = `${USER.prenom} & ${part.prenom2} — ${cfg.label}`;
  document.getElementById('y-res-sous').textContent = `${cfg.label} · ${yDateCourte(debut)} → ${yDateCourte(fin)}`;
  document.getElementById('y-form').style.display = 'none';
  document.getElementById('y-res').style.display = 'block';
  pb.style.width='100%'; setTimeout(()=>pw.style.display='none',800);
  if (btn1) btn1.disabled = false;
  if (btn2) btn2.disabled = false;
}


function evTendance(e) {
  if (e.type === 'positif') return {classe:'favorable', icone:'🟢', label:'Favorable'};
  if (e.type === 'negatif' || e.type === 'critique') return {classe:'difficile', icone:'🔴', label:'Difficile / vigilance'};
  return {classe:'mixte', icone:'🟠', label:'Mixte / transformation'};
}
function evIntensite(force) {
  return force >= 9 ? 'Majeure' : force >= 7 ? 'Forte' : 'Modérée';
}

async function genererEvenements() {
  if (!USER) return;
  if (!PREMIUM) { ouvrirCompte(); return; }

  const btn=document.getElementById('ev-btn');
  if(btn) btn.disabled=true;
  const err=document.getElementById('ev-err'); if(err) err.style.display='none';
  const pw=document.getElementById('ev-pw'),pb=document.getElementById('ev-pb'),pl=document.getElementById('ev-pl');
  if(pw) pw.style.display='block';
  if(pb) pb.style.width='5%';

  const today=new Date(); today.setHours(12,0,0,0);
  const jdNow=julianDay(today.getFullYear(),today.getMonth()+1,today.getDate(),12);
  const fmtDate=d=>d.toLocaleDateString((typeof apLocale==='function'?apLocale():'fr-FR'),{day:'numeric',month:'long',year:'numeric'});
  const MS_JOUR=86400000;

  // V74 : Grands événements et Timeline utilisent désormais le MÊME moteur de polarité.
  // On scanne les 24 mois avec analyserExceptionnelsTousDomainesV51, qui traite de façon
  // symétrique les configurations favorables, difficiles et mixtes.
  if(pl) pl.textContent='Analyse équilibrée des 24 prochains mois…';

  const scan=[];
  const HORIZON=730, PAS=2;
  let idx=0;
  for(let k=0;k<=HORIZON;k+=PAS){
    const jd=jdNow+k;
    const date=jdVersDate(jd);
    let rows=[];
    try{
      rows=(analyserExceptionnelsTousDomainesV51(jd,USER.pos,USER.AS,USER.MC,USER.jd,'general')||[])
        .filter(r=>r.niveau==='fort'||r.niveau==='exceptionnel');
    }catch(e){}
    scan.push({date,exceptionnelsDomaines:rows});
    idx++;
    if(idx%15===0){
      if(pb) pb.style.width=(8+Math.round((k/HORIZON)*65))+'%';
      if(pl) pl.textContent=`Analyse équilibrée… mois ${Math.min(24,Math.max(1,Math.ceil(k/30)))}/24`;
      await new Promise(r=>setTimeout(r,0));
    }
  }

  let groups=regrouperExceptionnelsDomainesV51(scan) || [];

  // Raffine le pic de chaque groupe au jour près, autour du meilleur point trouvé.
  function refinePeak(g){
    let best=g.peak||null;
    const center=best?.date || g.debut || today;
    const baseJD=julianDay(center.getFullYear(),center.getMonth()+1,center.getDate(),12);
    for(let d=-5;d<=5;d++){
      try{
        const rows=analyserExceptionnelsTousDomainesV51(baseJD+d,USER.pos,USER.AS,USER.MC,USER.jd,'general')||[];
        const r=rows.find(x=>x.domain===g.domain&&x.polarite===g.polarite&&(x.niveau==='fort'||x.niveau==='exceptionnel'));
        if(r && (!best || r.force>best.force)) best={date:jdVersDate(baseJD+d),...r};
      }catch(e){}
    }
    return best||g.peak;
  }

  groups=groups.map(g=>{
    const peak=refinePeak(g);
    return {...g,peak,force:peak?.force||g.force,niveau:peak?.niveau||g.niveau,
      scenarios:peak?.scenarios||g.scenarios||[]};
  });

  // Si le même domaine porte simultanément un signal favorable ET difficile,
  // on le présente comme "mixte / transformation" au lieu de créer deux cartes contradictoires.
  const reconciled=[];
  const sorted=[...groups].sort((a,b)=>a.debut-b.debut||b.force-a.force);
  for(const g of sorted){
    const near=reconciled.find(x=>x.domain===g.domain &&
      Math.abs(((x.peak?.date||x.debut)-(g.peak?.date||g.debut))/MS_JOUR)<=24 &&
      x.polarite!==g.polarite);
    if(near){
      near.polarite='mixte';
      near.debut=new Date(Math.min(near.debut.getTime(),g.debut.getTime()));
      near.fin=new Date(Math.max(near.fin.getTime(),g.fin.getTime()));
      near.force=Math.max(near.force,g.force);
      near.niveau=(near.niveau==='exceptionnel'||g.niveau==='exceptionnel')?'exceptionnel':'fort';
      const fs=new Set([...(near.familles||[]),...(g.familles||[])]);
      near.familles=fs;
      near.scenarios=[
        ...(prevScenarioV51(near.domain,'positive',near.peak?.date||near.debut)||[]).slice(0,2),
        ...(prevScenarioV51(near.domain,'difficile',near.peak?.date||near.debut)||[]).slice(0,2)
      ];
    }else reconciled.push({...g});
  }

  function typeFromPol(p){return p==='positive'?'positif':p==='difficile'?'critique':'mixte';}
  function displayForce(g){
    const base=g.niveau==='exceptionnel'?8.9:7.25;
    return Math.min(10,base+Math.max(0,(Number(g.force)||5.5)-5.5)*.45);
  }
  function titleFor(e){
    const label=prevLabelDomaineAgeV51(e.domain,e.peak?.date||e.debut||today);
    return `Un tournant important touche ${String(label||'la direction de vie').toLowerCase()}`;
  }
  function scenariosFor(e){
    const date=e.peak?.date||e.debut||today;
    let texts=[];
    if(e.polarite==='mixte'){
      const pos=prevScenarioV51(e.domain,'positive',date)||[];
      const neg=prevScenarioV51(e.domain,'difficile',date)||[];
      texts=[pos[0],neg[0],pos[1]||neg[1]].filter(Boolean);
    }else{
      texts=prevScenarioV51(e.domain,e.polarite==='positive'?'positive':'difficile',date)||[];
    }
    const force=displayForce(e);
    const base=Math.max(56,Math.min(84,Math.round(56+(force-7)*9+Math.min(3,Math.max(0,((e.familles&&e.familles.size)||2)-2))*3)));
    return texts.slice(0,3).map((texte,i)=>({texte,pct:Math.max(36,base-[0,9,17][i])}));
  }

  // Même seuil pour le favorable et le difficile : aucune polarité n'est privilégiée.
  const alertes=reconciled
    .filter(g=>g.niveau==='fort'||g.niveau==='exceptionnel')
    .sort((a,b)=>b.force-a.force||a.debut-b.debut)
    .slice(0,6)
    .sort((a,b)=>a.debut-b.debut)
    .map(g=>({
      ...g,
      type:typeFromPol(g.polarite),
      dateDebut:g.debut,
      dateFin:g.fin,
      date:g.peak?.date||g.debut,
      pics:[g.peak?.date||g.debut],
      domainKeys:[g.domain],
      signatures:(g.familles&&g.familles.size)||1,
      force:displayForce(g)
    }));

  const box=document.getElementById('ev-alertes');
  if(box) box.innerHTML='';

  if(!alertes.length){
    if(box) box.innerHTML='<div class="ev-card neutre"><div class="ev-card-titre">Aucun tournant de vie exceptionnel ne ressort sur les 24 prochains mois</div><div class="ev-card-desc">Cela ne signifie pas qu’il ne se passera rien. Simplement, aucune période ne franchit le seuil élevé retenu ici pour parler d’un changement susceptible de marquer durablement la trajectoire de vie.</div></div>';
  }else{
    for(const e of alertes){
      const domainTags=`<span class="ev-domain-tag">${prevLabelDomaineAgeV51(e.domain,e.date)}</span>`;
      const scenarios=scenariosFor(e);
      const tendance=evTendance(e),intensite=evIntensite(e.force);
      const reliability=e.polarite==='mixte'?'Convergence contrastée':(e.polarite==='positive'?'Convergence favorable':'Convergence exigeante');
      box.innerHTML+=`<div class="ev-card ${e.type}">
        <div class="ev-card-header"><div class="ev-card-titre">${titleFor(e)}</div><span class="ev-trend ${tendance.classe}">${tendance.icone} ${tendance.label}</span></div>
        <div class="ev-domain-tags">${domainTags}</div>
        <div class="ev-period-line"><strong>Période :</strong> ${fmtDate(e.dateDebut)} → ${fmtDate(e.dateFin)}</div>
        <div class="ev-period-line"><strong>Point fort :</strong> ${fmtDate(e.date)}</div>
        <div class="ev-period-line"><strong>Importance :</strong> ${intensite} · ${e.signatures} familles de techniques · ${reliability}</div>
        <div class="ev-concrete-title">Ce qui est le plus susceptible de se produire</div>
        ${scenarios.map((sc,i)=>`<div class="ev-scenario"><div class="ev-proba">${i===0?'Scénario principal':'Autre possibilité'}</div><div class="ev-scenario-text">${sc.texte}</div></div>`).join('')}
        <div class="ev-proba-note">Ces scénarios sont des possibilités astrologiques relatives, jamais des probabilités statistiques ni des certitudes.</div>
      </div>`;
    }
  }

  const globalWrap=document.getElementById('ev-global-wrap'), report=document.getElementById('ev-rapport');
  if(!alertes.length){
    if(globalWrap) globalWrap.style.display='none';
    if(report) report.innerHTML='';
  }else{
    if(globalWrap) globalWrap.style.display='block';
    const resume=alertes.map(e=>{
      const sc=scenariosFor(e).slice(0,2).map(x=>x.texte).join(' OU ');
      return `Domaine : ${prevLabelDomaineAgeV51(e.domain,e.date)}. Polarité calculée : ${e.polarite}. Période : ${fmtDate(e.dateDebut)} à ${fmtDate(e.dateFin)}. Point fort : ${fmtDate(e.date)}. Scénarios : ${sc}.`;
    }).join('\n');
    const prompt=`Voici les tournants majeurs retenus pour ${USER.prenom} sur les 24 prochains mois par le même moteur de polarité que la Timeline :
${resume}

${contexteAnalyseUniversel(today,false)}

Rédige uniquement une synthèse de 3 à 4 phrases maximum. Respecte strictement la polarité calculée de chaque période : favorable, difficile ou mixte. N'assombris pas une période favorable et n'embellis pas une période difficile. Si une période est mixte, explique clairement qu'elle contient à la fois ouverture et ajustement. Ne donne aucune priorité automatique à la famille, au couple ou au travail. Parle de vie concrète adaptée à l'âge réel. Aucun jargon astrologique. N'invente aucun événement précis et ne présente jamais une grossesse, un décès, une rupture, un licenciement ou un problème médical comme une certitude.`;
    try{
      const data=await appelerClaude({feature:'events',featureContext:{horizon:'24 mois',label:'Grands événements',engine:'V89-sector-proof'},model:'claude-sonnet-4-6',max_tokens:350,system:'Tu rédiges une synthèse concrète à partir d’un calcul déjà classé en favorable, difficile ou mixte. Tu respectes ce classement et tu ne modifies jamais la polarité pour dramatiser. Aucun jargon astrologique.',messages:[{role:'user',content:prompt}]});
      if(report) report.innerHTML=formatRapport(texteClaude(data)||'');
    }catch(e){
      if(globalWrap) globalWrap.style.display='none';
    }
  }

  if(pb) pb.style.width='100%';
  if(pl) pl.textContent='Analyse terminée';
  setTimeout(()=>{if(pw)pw.style.display='none';},700);
  const form=document.getElementById('ev-form'),res=document.getElementById('ev-res');
  if(form) form.style.display='none';
  if(res) res.style.display='block';
  if(btn) btn.disabled=false;
}
/* ===== MODULE MA QUESTION ===== */
let domQ = null;

function selDomQ(val, el) {
  domQ = val;
  document.querySelectorAll('#q-domaines .dom-btn').forEach(b => b.classList.remove('actif'));
  el.classList.add('actif');
}


// V80 — « Ma question » analyse toute la décennie avec le moteur sectoriel central (cuspides + maîtres de maisons).
// Sur mobile, on évite un calcul quotidien de 3 650+ jours : un balayage régulier
// détecte les cycles lents, puis les meilleures zones sont raffinées autour des pics.
function apQuestionTierV93(row){
  if(!row)return 'aucun';
  if(row.niveau==='exceptionnel'||row.niveau==='fort')return 'majeur';
  if(row.niveau==='marque')return 'notable';
  if(Number(row.anchorCount||0)>0&&Number(row.force||0)>=1.0)return 'tendance';
  return 'faible';
}

function apQuestionRowsJourV78(jdJ, domaine, analyseGeneraleQ) {
  let rows=[];
  try { rows=analyserExceptionnelsTousDomainesV51(jdJ,USER.pos,USER.AS,USER.MC,USER.jd,'general')||[]; }
  catch(e) { rows=[]; }
  // V93 — « Ma question » n'est PAS « Grands événements ».
  // On garde toutes les activations sectorielles réelles à partir d'un seuil de
  // tendance modérée. Les niveaux faible/notable/majeur restent séparés afin que
  // l'IA ne transforme jamais une petite activation en grand tournant.
  return (analyseGeneraleQ
    ? rows.filter(x=>Number(x.anchorCount||0)>0)
    : rows.filter(x=>apDomainKeysForSelectionV76(domaine).includes(x.domain)&&Number(x.anchorCount||0)>0)
  ).filter(x=>Number(x.force||0)>=1.0);
}

// V93 — couche « vie concrète » du proche terme pour Ma question.
// Elle utilise les mêmes vraies ancres sectorielles que l'horoscope quotidien,
// mais un seul calcul à midi local par jour : elle sert à repérer des occasions,
// démarches, échanges, décisions ou tensions ordinaires sur 90 jours. Elle ne
// peut jamais créer un événement majeur à elle seule.
function apQuestionMicroJourV93(jdJour,domaine,analyseGeneraleQ){
  const allSelections=['travail','finances','amour','famille','voyage','sante','spirituel'];
  const keys=analyseGeneraleQ
    ? [...new Set(allSelections.flatMap(apDomainKeysForSelectionV76))]
    : apDomainKeysForSelectionV76(domaine);
  if(!keys.length)return [];
  const houses=prevHouseCuspsV80(USER.AS,USER.MC,USER.jd,USER.lat,USER.lon);
  const rulers=prevHouseRulerTargetsV80(USER.pos,USER.AS,USER.MC,USER.jd,USER.lat,USER.lon);
  const natal={...USER.pos,AS:USER.AS,MC:USER.MC,IC:houses.H4,DS:houses.H7,H2:houses.H2,H3:houses.H3,H5:houses.H5,H6:houses.H6,H8:houses.H8,H9:houses.H9,H11:houses.H11,H12:houses.H12,...rulers};
  const possible=['MC','IC','DS','H2','H3','H5','H6','H8','H9','H11','H12',...Object.keys(rulers)];
  let targets=[];
  for(const target of possible){
    let best=null;
    for(const [domain,factor] of prevDomainsForTargetV51(target)){
      if(keys.includes(domain)&&(!best||factor>best.factor))best={domain,factor};
    }
    if(best&&Number.isFinite(Number(natal[target])))targets.push({target,deg:Number(natal[target]),domain:best.domain,factor:best.factor,personal:false});
  }
  targets.push(...apDailyPersonalTargetsV91(USER.pos,houses,keys));
  targets=apDailyDedupeTargetsV91(targets);
  if(!targets.length)return [];
  let t={};
  try{t=calcPos(apJDForLocalHourV86(jdJour,12));}catch(e){return [];}
  const sources=['Lune','Mercure','Venus','Mars','Soleil'];
  const orb={Lune:1.35,Mercure:.70,Venus:.75,Mars:.72,Soleil:.78};
  const base={Lune:.70,Mercure:1.00,Venus:1.10,Mars:1.15,Soleil:.90};
  const aspW={0:1,60:.82,90:.95,120:.88,180:1};
  const raw=[];
  for(const source of sources){
    if(t[source]===undefined)continue;
    for(const tg of targets){
      const a=ecartAspectExact(t[source],tg.deg,[0,60,90,120,180]);
      if(!a||a.ecart>orb[source])continue;
      const pol=apDailyPolarityV84(source,a.aspect);
      const closeness=Math.max(.25,1-(a.ecart/orb[source])*.72);
      const importance=base[source]*tg.factor*(aspW[a.aspect]||.8)*closeness;
      raw.push({date:jdVersDate(jdJour),source,target:tg.target,domain:tg.domain,aspect:a.aspect,ecart:a.ecart,pol,importance,hint:apDailyHintV84(tg.domain,source,pol),personal:!!tg.personal});
    }
  }
  const uniq=new Map();
  for(const s of raw){
    const k=[s.source,s.target,s.domain,s.aspect].join('|');
    const old=uniq.get(k);if(!old||s.ecart<old.ecart)uniq.set(k,s);
  }
  return [...uniq.values()].filter(s=>s.importance>=.42).sort((a,b)=>b.importance-a.importance||a.ecart-b.ecart).slice(0,8);
}

async function apQuestionMicro90V93(jdD,domaine,analyseGeneraleQ,onProg){
  const all=[];
  for(let j=0;j<90;j++){
    const sigs=apQuestionMicroJourV93(jdD+j,domaine,analyseGeneraleQ);
    for(const s of sigs)all.push({...s,offset:j});
    if(onProg&&j%10===0)onProg(j/90);
    if(j%18===17)await new Promise(r=>setTimeout(r,0));
  }
  const ord=all.sort((a,b)=>a.offset-b.offset||b.importance-a.importance);
  const groups=[];
  for(const x of ord){
    const key=[x.domain,x.source,x.target,x.aspect].join('|');
    let g=groups.find(q=>q.key===key&&x.offset-q.finOffset<=5);
    if(!g){g={key,debutOffset:x.offset,finOffset:x.offset,debut:x.date,fin:x.date,peak:x};groups.push(g);}
    else{g.finOffset=x.offset;g.fin=x.date;if(x.importance>g.peak.importance)g.peak=x;}
  }
  return groups
    .filter(g=>g.peak.source!=='Lune'||g.peak.importance>=.60)
    .sort((a,b)=>b.peak.importance-a.peak.importance)
    .slice(0,12)
    .sort((a,b)=>a.debutOffset-b.debutOffset);
}

function apQuestionCycleKeyV78(row) {
  const anchors=(row&&row.signatures||[])
    .filter(x=>x&&x.anchor)
    .map(x=>`${x.famille||'technique'}:${x.target||'cible'}`)
    .sort()
    .slice(0,4);
  const base=anchors.length?anchors:(row&&row.anchorFamilies||[]).slice().sort();
  return `${row&&row.domain||'general'}|${row&&row.polarite||'mixte'}|${base.join('|')||'ancrage'}`;
}

// V79 — si l'utilisateur n'a pas choisi de domaine, la question elle-même peut
// fournir un domaine explicite. Le choix manuel reste toujours prioritaire.
function apInferDomaineQuestionV79(question){
  const q=String(question||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,' ');
  const tests=[
    ['argent',/\b(argent|finance|finances|financier|financiere|revenu|revenus|salaire|salaires|prime|primes|epargne|economies|budget|dette|dettes|credit|credits|placement|placements|investissement|investissements|patrimoine|heritage|succession)\b/],
    ['travail',/\b(travail|emploi|carriere|profession|professionnel|professionnelle|poste|entreprise|licenciement|embauche|contrat|promotion|reconversion|activite professionnelle)\b/],
    ['amour',/\b(amour|amoureux|amoureuse|couple|relation sentimentale|sentiments|rencontre amoureuse|mariage|separation|rupture|conjoint|conjointe)\b/],
    ['famille',/\b(famille|familial|familiale|parent|parents|mere|pere|enfant|enfants|frere|soeur|proche|proches)\b/],
    ['sante',/\b(bien etre|bien-etre|recuperation|energie|fatigue|repos|forme|rythme de vie)\b/]
  ];
  for(const [dom,re] of tests) if(re.test(q)) return dom;
  return 'general';
}

async function apScannerQuestion10AnsV78(jdD, domaine, onProg) {
  const analyseGeneraleQ=domaine==='general'||domaine==='tous';
  const debut=jdVersDate(jdD);
  const fin=new Date(debut.getFullYear()+10,debut.getMonth(),debut.getDate());
  const horizon=Math.max(1,Math.ceil((fin-debut)/86400000));
  const cache=new Map();
  const points=[];

  const evalOffset=(j)=>{
    j=Math.max(0,Math.min(horizon-1,Math.round(j)));
    if(cache.has(j))return cache.get(j);
    const rows=apQuestionRowsJourV78(jdD+j,domaine,analyseGeneraleQ);
    cache.set(j,rows);
    for(const row of rows) points.push({offset:j,date:jdVersDate(jdD+j),row,key:apQuestionCycleKeyV78(row)});
    return rows;
  };

  // V79 — balayage réellement réparti sur toute la décennie.
  // 10 jours est assez fin pour les cycles lents utilisés par ce moteur et évite
  // qu'une seule séquence proche monopolise les résultats transmis à l'IA.
  let n=0;
  for(let j=0;j<horizon;j+=10){
    evalOffset(j);
    n++;
    if(onProg&&n%15===0)onProg(Math.min(.56,j/horizon*.56));
    if(n%24===0)await new Promise(r=>setTimeout(r,0));
  }
  evalOffset(horizon-1);
  // V88 — les éclipses sont des pics brefs : un pas de 10 jours peut les manquer.
  // On injecte donc explicitement chaque date d'éclipse comprise dans l'horizon,
  // puis le raffinement de +/-30 jours s'appliquera si un domaine réel est touché.
  try{
    for(const ecl of prevEclipseRangeV89(debut,fin)){
      const d=ecl.date,off=Math.round((d-debut)/86400000);
      if(off>=0&&off<horizon)evalOffset(off);
    }
  }catch(e){}
  // Les 6 premiers mois restent examinés plus finement pour les questions immédiates.
  for(let j=0;j<180;j+=3)evalOffset(j);

  // Raffinement : au lieu de prendre uniquement les meilleurs points globaux,
  // on prend les meilleurs points DE CHAQUE ANNÉE puis quelques pics globaux.
  const coarse=[...points].sort((a,b)=>Number(b.row.force||0)-Number(a.row.force||0));
  const seedMap=new Map();
  const years=[];
  for(let y=debut.getFullYear();y<=fin.getFullYear();y++)years.push(y);
  for(const y of years){
    const byYear=coarse.filter(x=>x.date.getFullYear()===y);
    const local=[];
    for(const x of byYear){
      if(local.some(s=>s.key===x.key&&Math.abs(s.offset-x.offset)<=120))continue;
      local.push(x);
      seedMap.set(`${x.offset}|${x.key}`,x);
      if(local.length>=2)break;
    }
  }
  for(const x of coarse){
    if([...seedMap.values()].some(s=>s.key===x.key&&Math.abs(s.offset-x.offset)<=180))continue;
    seedMap.set(`${x.offset}|${x.key}`,x);
    if(seedMap.size>=30)break;
  }
  const seeds=[...seedMap.values()];

  // Raffinement autour de chaque zone repérée, tous les 2 jours sur +/- 30 jours.
  for(let si=0;si<seeds.length;si++){
    const s=seeds[si];
    for(let d=-30;d<=30;d+=2)evalOffset(s.offset+d);
    if(onProg)onProg(.56+((si+1)/Math.max(1,seeds.length))*.34);
    if(si%4===3)await new Promise(r=>setTimeout(r,0));
  }

  // Regroupement en cycles : même preuve astrologique et passages proches = un seul événement.
  const groupes=[];
  const uniques=new Map();
  for(const x of points){
    const id=`${x.offset}|${x.key}|${x.row.domain}|${Number(x.row.force||0).toFixed(3)}`;
    if(!uniques.has(id))uniques.set(id,x);
  }
  const ord=[...uniques.values()].sort((a,b)=>a.offset-b.offset||Number(b.row.force||0)-Number(a.row.force||0));
  for(const x of ord){
    let g=null;
    for(let i=groupes.length-1;i>=0;i--){
      const cand=groupes[i];
      if(x.offset-cand.finOffset>220)break;
      if(cand.key===x.key){g=cand;break;}
    }
    if(!g){
      g={key:x.key,debutOffset:x.offset,finOffset:x.offset,debut:x.date,fin:x.date,peak:x};
      groupes.push(g);
    }else{
      g.finOffset=x.offset;g.fin=x.date;
      if(Number(x.row.force||0)>Number(g.peak.row.force||0))g.peak=x;
    }
  }

  // V93 — couverture annuelle à plusieurs niveaux. Une année peut ne contenir
  // aucun grand tournant tout en présentant une tendance ou une évolution notable.
  // On conserve donc séparément : majeur, notable et tendance modérée.
  const yearSummaries=[];
  for(const y of years){
    const gs=groupes.filter(g=>g.peak.date.getFullYear()===y)
      .sort((a,b)=>Number(b.peak.row.force||0)-Number(a.peak.row.force||0));
    const distinct=[];
    const caps={majeur:1,notable:1,tendance:1};
    const used={majeur:0,notable:0,tendance:0};
    for(const g of gs){
      const tier=apQuestionTierV93(g.peak.row);
      if(!caps[tier]||used[tier]>=caps[tier])continue;
      if(distinct.some(d=>d.key===g.key))continue;
      distinct.push(g);used[tier]++;
      if(distinct.length>=3)break;
    }
    yearSummaries.push({year:y,cycles:distinct});
  }

  // Détails transmis à l'IA : couverture décennale équilibrée, sans laisser les
  // seules périodes majeures monopoliser la réponse. Les cycles les plus forts
  // restent prioritaires mais des tendances réelles peuvent aussi être citées.
  const retainedMap=new Map();
  for(const ys of yearSummaries){
    for(const g of ys.cycles)retainedMap.set(`${g.peak.offset}|${g.key}`,g);
  }
  for(const g of [...groupes].sort((a,b)=>Number(b.peak.row.force||0)-Number(a.peak.row.force||0))){
    if(apQuestionTierV93(g.peak.row)==='faible')continue;
    retainedMap.set(`${g.peak.offset}|${g.key}`,g);
    if(retainedMap.size>=30)break;
  }
  const retenus=[...retainedMap.values()]
    .sort((a,b)=>a.peak.offset-b.peak.offset)
    .slice(0,30);

  let meilleur=null;
  for(const g of groupes){
    const p=g.peak;
    if(p.row.polarite==='positive'&&(!meilleur||Number(p.row.force||0)>Number(meilleur.row.force||0)))meilleur=p;
  }
  if(onProg)onProg(.96);
  return {debut,fin,horizon,cycles:retenus,allCycles:groupes,yearSummaries,meilleur,sampledDays:cache.size};
}

async function poserQuestion() {
  if (!USER) return;
  if (!TOKEN) { ouvrirCompte(); return; }
  // Le rôle peut avoir été changé depuis la page Administration pendant que ce
  // navigateur gardait encore l'ancien profil en mémoire. On resynchronise le
  // compte avec le backend AVANT d'appliquer un blocage de crédits.
  let adminQuestionsIllimitees = compteAdminActif();
  if (USER_CONNECTE && !adminQuestionsIllimitees && Number(USER_CONNECTE.question_credits || 0) <= 0) {
    await chargerStatutCompte();
    adminQuestionsIllimitees = compteAdminActif();
  }
  if (USER_CONNECTE && !adminQuestionsIllimitees && Number(USER_CONNECTE.question_credits || 0) <= 0) {
    affErr('q-err','Ta question offerte a déjà été utilisée. Achète un pack de 5 questions pour continuer.');
    majCreditsQuestionsUI();
    return;
  }
  const question = document.getElementById('q-texte').value.trim();
  if (!question) { affErr('q-err','Formule ta question avant de continuer.'); return; }
  if (question.length < 10) { affErr('q-err','Ta question est trop courte — précise-la un peu.'); return; }
  const etapeQ=etapeVie(new Date());
  if((etapeQ.code==='bebe'||etapeQ.code==='enfant')&&['amour','travail','argent'].includes(domQ)){
    affErr('q-err',"Ce domaine n'est pas adapté à l'âge réel de ce profil. Choisissez Général, Famille ou Bien-être / récupération selon la question.");
    return;
  }

  document.getElementById('q-err').style.display = 'none';
  document.getElementById('q-btn').disabled = true;
  const pw = document.getElementById('q-pw'), pb = document.getElementById('q-pb'), pl = document.getElementById('q-pl');
  pw.style.display = 'block'; pb.style.width = '0%';

  // Calcul des transits actuels
  pl.textContent = 'Calcul des positions planétaires…';
  pb.style.width = '20%';
  await new Promise(r => setTimeout(r, 0));

  const today = new Date();
  const jdAujourd = julianDay(today.getFullYear(), today.getMonth()+1, today.getDate(), 12);
  const posT = calcPos(jdAujourd);
  const SIGNES = ['Bélier','Taureau','Gémeaux','Cancer','Lion','Vierge','Balance','Scorpion','Sagittaire','Capricorne','Verseau','Poissons'];
  const fmt = d => { d=((d%360)+360)%360; const si=Math.floor(d/30),r=d%30,deg=Math.floor(r),min=Math.floor((r-deg)*60); return `${deg}°${String(min).padStart(2,'0')} ${SIGNES[si]}`; };

  pb.style.width = '40%';
  pl.textContent = 'Analyse des transits…';
  await new Promise(r => setTimeout(r, 0));

  // V78 — domaine d'abord, puis balayage réel sur les DIX prochaines années.
  // Aucun événement d'un autre domaine n'est réécrit pour répondre à la question.
  const domaine = domQ || apInferDomaineQuestionV79(question);
  const jdD = jdAujourd;
  const analyseGeneraleQ=domaine==='general'||domaine==='tous';
  pl.textContent = 'Recherche des périodes marquantes sur 10 ans…';
  const scanQ=await apScannerQuestion10AnsV78(jdD,domaine,p=>{
    pb.style.width=(40+Math.round(p*24))+'%';
  });
  // V93 — proche terme concret : ce bloc évite que « Ma question » se comporte
  // comme le module « Grands événements ». Il repère aussi les petites fenêtres
  // utiles des 90 prochains jours, sans les présenter comme des certitudes.
  pl.textContent='Analyse du proche terme concret…';
  const microQ=await apQuestionMicro90V93(jdD,domaine,analyseGeneraleQ,p=>{
    pb.style.width=(64+Math.round(p*6))+'%';
  });
  const meilleurJour=scanQ.meilleur?scanQ.meilleur.date:null;
  const signauxQuestionDistincts=scanQ.cycles.map(g=>({
    date:g.peak.date,
    debut:g.debut,
    fin:g.fin,
    row:g.peak.row
  }));

  pb.style.width = '70%';
  pl.textContent = 'Formulation de la réponse…';
  await new Promise(r => setTimeout(r, 0));

  const transitResume = [
    `Soleil : ${fmt(posT.Soleil)}`,
    `Lune : ${fmt(posT.Lune)}`,
    `Mercure : ${fmt(posT.Mercure)}`,
    `Vénus : ${fmt(posT.Venus)}`,
    `Mars : ${fmt(posT.Mars)}`,
    `Jupiter : ${fmt(posT.Jupiter)}`,
    `Saturne : ${fmt(posT.Saturne)}`,
  ].join(' · ');

  const meilleurStr = meilleurJour
    ? meilleurJour.toLocaleDateString((typeof apLocale==='function'?apLocale():'fr-FR'), {weekday:'long', day:'numeric', month:'long', year:'numeric'})
    : (analyseGeneraleQ?'aucune ouverture dominante nettement confirmée':'aucune fenêtre propre à ce domaine suffisamment confirmée');

  const domLabel = DOM_LABELS[domaine] || '';
  const dateFmtQ=d=>d.toLocaleDateString((typeof apLocale==='function'?apLocale():'fr-FR'),{day:'numeric',month:'long',year:'numeric'});
  const signauxQuestionTxt=signauxQuestionDistincts.length
    ? signauxQuestionDistincts.map(x=>{
        const periode=(Math.abs((x.fin-x.debut)/86400000)>=10)
          ? `${dateFmtQ(x.debut)} → ${dateFmtQ(x.fin)}`
          : dateFmtQ(x.date);
        const tier=apQuestionTierV93(x.row);
        return `${periode} — point culminant ${dateFmtQ(x.date)} — niveau ${tier} — ${x.row.label} — ${x.row.polarite} — force ${Number(x.row.force||0).toFixed(1)} — preuves de domaine : ${(x.row.anchorFamilies||[]).join(', ')||'ancrage sectoriel réel'}`;
      }).join('\n')
    : (analyseGeneraleQ?'Aucune activation sectorielle suffisamment nette n’a été retenue dans le balayage décennal.':`Aucune activation sectorielle nette propre à ${domLabel||domaine} n'a été retenue dans le balayage décennal.`);

  const couvertureAnnuelleTxt=(scanQ.yearSummaries||[]).map(y=>{
    if(!y.cycles||!y.cycles.length)return `${y.year} — pas de période sectorielle nette retenue ; cela n'implique pas une année sans évolution ordinaire`;
    return `${y.year} — `+y.cycles.map(g=>`${g.peak.row.label} [${apQuestionTierV93(g.peak.row)}] (${g.peak.row.polarite}, force ${Number(g.peak.row.force||0).toFixed(1)}, pic ${dateFmtQ(g.peak.date)})`).join(' ; ');
  }).join('\n');

  const microQuestionTxt=(microQ&&microQ.length)?microQ.map(g=>{
    const duree=Math.round((g.fin-g.debut)/86400000);
    const periode=duree>=2?`${dateFmtQ(g.debut)} → ${dateFmtQ(g.fin)}`:dateFmtQ(g.peak.date);
    return `${periode} — ${g.peak.hint||'activation concrète du quotidien'} — domaine ${apDomainLabelV51(g.peak.domain)||g.peak.domain} — intensité ${Number(g.peak.importance||0).toFixed(2)} — niveau : activation ponctuelle, PAS grand événement`;
  }).join('\n'):'Aucune micro-activation suffisamment nette sur les 90 prochains jours ; ne pas en déduire qu’il ne se passera rien.';

  const contexteQuestion=contexteAnalyseUniversel(today, !(domaine==='general'||domaine==='tous'));
  const prompt = `${USER.prenom} pose cette question astrologique : "${question}"
${domLabel ? `Domaine concerné : ${domLabel}` : ''}

${contexteQuestion}

HORIZON MAXIMAL DE LA QUESTION : du ${dateFmtQ(scanQ.debut)} au ${dateFmtQ(scanQ.fin)} — soit les 10 prochaines années. ATTENTION : ce module n'est pas « Grands événements ». Les 10 ans servent de profondeur maximale, pas de filtre qui obligerait à ne parler que des tournants majeurs. Si la question mentionne une échéance plus courte, réponds d'abord et précisément à cette échéance ; sinon, donne d'abord le proche terme puis élargis progressivement.

Données natales de ${USER.prenom} :
Ascendant : ${fmt(USER.AS)} · MC : ${fmt(USER.MC)}
Soleil natal : ${fmt(USER.pos.Soleil)} · Lune natale : ${fmt(USER.pos.Lune)}
Jupiter natal : ${fmt(USER.pos.Jupiter)} · Saturne natal : ${fmt(USER.pos.Saturne)}

COUVERTURE DU BALAYAGE SUR LES 10 ANNÉES (${scanQ.sampledDays||0} dates calculées, avec raffinement autour des zones actives) :
${couvertureAnnuelleTxt}

PROCHE TERME CONCRET — 90 JOURS : petites activations sectorielles exactes qui peuvent correspondre à des démarches, échanges, décisions, dépenses, rendez-vous, ajustements ou tensions ordinaires ; elles ne sont PAS des grands événements :
${microQuestionTxt}

CYCLES ET TENDANCES DU DOMAINE SUR 10 ANS — les niveaux sont explicitement séparés : tendance / notable / majeur :
${signauxQuestionTxt}

Meilleure fenêtre favorable parmi les cycles réellement confirmés : ${meilleurStr}

Réponds à la question de ${USER.prenom} en 3 parties :
1. LA RÉPONSE — réponds d'abord à la question elle-même, pas à la question « y a-t-il un grand événement ? ». Appuie-toi sur le proche terme concret, les tendances progressives, les périodes notables ET les grands cycles. Une absence de grand tournant ne permet jamais de conclure « il ne se passera rien ».
2. COMMENT CELA PEUT ÉVOLUER — construis une chronologie proportionnée : proche terme concret, évolution progressive, puis périodes réellement marquées si elles existent. Distingue explicitement activation ponctuelle, tendance, période notable et grand tournant. Ne répète pas un même cycle.
3. LES PÉRIODES / ACTIONS UTILES — indique les fenêtres les plus utiles pour agir, observer, négocier, décider ou patienter selon la question. N'utilise une date précise que lorsqu'elle est présente dans les données ; sinon parle de période.

RÈGLES ABSOLUES :
- Parle directement à ${USER.prenom} en "tu"
- Aucun jargon astrologique (pas de "carré", "trigone", "maison", "aspect")
- Sois honnête : si la réponse est négative, dis-le clairement mais avec bienveillance
- Donne toujours une piste d'action concrète
- Si la question est générale, examine les domaines réellement confirmés sans donner priorité à la famille, au couple ou au travail.
- Si la question est spécialisée, n'utilise QUE les signaux propres au domaine demandé. Un signal d'un autre domaine ne doit jamais être adapté ou renommé pour répondre à la question.
- La section COUVERTURE DU BALAYAGE prouve quelles années ont été examinées. Ne dis jamais que les calculs ne couvrent que quelques semaines si cette couverture liste bien les 10 années.
- « Ma question » n'est pas le module « Grands événements ». Tu DOIS exploiter les activations ordinaires et les tendances modérées lorsqu'elles répondent à la question. Un grand événement n'est qu'un niveau parmi quatre.
- Une année sans cycle notable/majeur signifie seulement qu'aucun grand tournant n'est retenu. Elle peut quand même comporter une évolution progressive ou des événements ordinaires ; ne prononce jamais « rien pendant X années » sur cette seule base.
- Ne transforme jamais une micro-activation ou une tendance légère en événement certain. Utilise des formulations proportionnées : « fenêtre utile », « tendance », « période plus active », « possibilité », selon le niveau.
- Sur 10 ans, une date précise de cycle doit venir des CYCLES ET TENDANCES ci-dessus. Pour les 90 premiers jours, tu peux utiliser les dates du PROCHETERME CONCRET comme fenêtres pratiques, jamais comme certitudes événementielles.
- Une date de point culminant est un repère astrologique, pas la garantie qu'un événement se produira exactement ce jour-là. Pour les cycles longs, parle de période et utilise le point culminant comme repère.
- Si la question suppose une situation incompatible avec l'âge réel du profil, dis clairement que ce scénario n'est pas applicable et reformule vers ce qui peut réellement concerner cette personne.
- Ne fabrique jamais une grossesse, un décès, une maladie, un licenciement, une séparation ou un gain financier certain.
- Longueur : 5-8 phrases par section, pas plus`;

  try {
    const data = await appelerClaude({
      feature: 'question',
      featureContext: { domain: domaine, label: domLabel || 'Général', horizon: 'jusqu’à 10 ans', engine: 'V93-question-multilevel-90d-10y' },
      model: 'claude-sonnet-4-6', max_tokens: 2200,
      system: 'Tu es un astrologue expérimenté. Le module Ma question analyse jusqu’à 10 ans mais ce n’est PAS un détecteur de grands événements. Tu réponds à la question avec quatre niveaux distincts : activations concrètes du proche terme, tendances progressives, périodes notables, grands tournants. L’absence de grand événement ne signifie jamais absence d’évolution. Règle absolue : le domaine demandé ne crée jamais un événement. Pour une question spécialisée, tu n’utilises que les signaux déjà classés dans ce domaine et tu ignores les autres. Tu ne transformes jamais un événement professionnel en événement familial, amoureux, financier ou inversement. Tu adaptes la force de tes formulations au niveau des preuves : micro-activation = possibilité pratique, tendance = évolution graduelle, notable = période importante, majeur = grand cycle. Tu regroupes les répétitions d’un même cycle. Pour une question générale, tu compares tous les domaines objectivement. Tu respectes strictement l’âge et l’étape de vie. Tu n’inventes aucun événement, tu ne rassures pas faussement et tu ne dramatises pas. Ton direct, chaleureux, sans détour.',
      messages: [{role: 'user', content: prompt}]
    });
    document.getElementById('q-rapport').innerHTML = formatRapport(texteClaude(data) || 'Erreur');
    document.getElementById('q-res-titre').textContent = question.length > 50 ? question.slice(0,50)+'…' : question;
    document.getElementById('q-res-sous').textContent = `${USER.prenom} · ${today.toLocaleDateString((typeof apLocale==='function'?apLocale():'fr-FR'))}${domLabel ? ' · ' + domLabel : ''}`;
    document.getElementById('q-form').style.display = 'none';
    document.getElementById('q-res').style.display = 'block';
    sauvegarderHistorique(question, domLabel, texteClaude(data) || 'Erreur', today);
  } catch(e) { affErr('q-err', 'Erreur API : ' + messageErreurApiIOS(e)); }

  pb.style.width = '100%';
  setTimeout(() => pw.style.display = 'none', 800);
  document.getElementById('q-btn').disabled = false;
}

// ============================================================
// HISTORIQUE DES QUESTIONS
// ============================================================
function getHistoriqueKey() {
  if (!USER) return null;
  return 'astra_hist_' + USER.prenom + '_' + USER.dateISO;
}

function sauvegarderHistorique(question, domLabel, reponseTexte, dateQ) {
  const cle = getHistoriqueKey();
  if (!cle) return;
  let liste = [];
  try { liste = JSON.parse(localStorage.getItem(cle)) || []; } catch(e) { liste = []; }
  liste.unshift({
    id: Date.now(),
    question, domaine: domLabel || '',
    reponse: reponseTexte,
    date: dateQ.toLocaleDateString((typeof apLocale==='function'?apLocale():'fr-FR'))
  });
  if (liste.length > 30) liste = liste.slice(0, 30);
  localStorage.setItem(cle, JSON.stringify(liste));
  chargerHistorique();
}

function chargerHistorique() {
  const bloc = document.getElementById('q-historique-bloc');
  const cont = document.getElementById('q-historique');
  if (!bloc || !cont) return;
  const cle = getHistoriqueKey();
  let liste = [];
  if (cle) { try { liste = JSON.parse(localStorage.getItem(cle)) || []; } catch(e) { liste = []; } }

  if (liste.length === 0) { bloc.style.display = 'none'; cont.innerHTML = ''; return; }

  bloc.style.display = 'block';
  cont.innerHTML = liste.map(item => `
    <div class="hist-item" onclick="voirHistorique(${item.id})">
      <button class="hist-delete" type="button" title="Supprimer cette question" aria-label="Supprimer cette question" onclick="supprimerHistorique(${item.id}, event)">🗑️</button>
      <div class="hist-item-question">${(item.question.length > 90 ? item.question.slice(0,90)+'…' : item.question)}</div>
      <div class="hist-item-meta">${item.date}${item.domaine ? ' · ' + item.domaine : ''}</div>
    </div>
  `).join('');
}

function supprimerHistorique(id, event) {
  if (event) { event.preventDefault(); event.stopPropagation(); }
  const cle = getHistoriqueKey();
  if (!cle) return;
  let liste = [];
  try { liste = JSON.parse(localStorage.getItem(cle)) || []; } catch(e) { liste = []; }
  const item = liste.find(i => i.id === id);
  if (!item) return;
  if (!confirm('Supprimer cette question de l\'historique ?')) return;
  liste = liste.filter(i => i.id !== id);
  localStorage.setItem(cle, JSON.stringify(liste));
  chargerHistorique();
}

function voirHistorique(id) {
  const cle = getHistoriqueKey();
  if (!cle) return;
  let liste = [];
  try { liste = JSON.parse(localStorage.getItem(cle)) || []; } catch(e) { liste = []; }
  const item = liste.find(i => i.id === id);
  if (!item) return;
  document.getElementById('q-rapport').innerHTML = formatRapport(item.reponse);
  document.getElementById('q-res-titre').textContent = item.question.length > 50 ? item.question.slice(0,50)+'…' : item.question;
  document.getElementById('q-res-sous').textContent = `${USER.prenom} · ${item.date}${item.domaine ? ' · ' + item.domaine : ''}`;
  document.getElementById('q-form').style.display = 'none';
  document.getElementById('q-res').style.display = 'block';
}

function nouvelleQuestion() {
  document.getElementById('q-res').style.display = 'none';
  document.getElementById('q-form').style.display = 'block';
  document.getElementById('q-texte').value = '';
  document.getElementById('q-rapport').innerHTML = '';
  domQ = null;
  document.querySelectorAll('#q-domaines .dom-btn').forEach(b => b.classList.remove('actif'));
  document.getElementById('q-pw').style.display = 'none';
  document.getElementById('q-pb').style.width = '0%';
}

/* ===== GESTION PROFILS localStorage ===== */
const PROFILS_KEY = 'astra_profils';

function getProfils() {
  try { return JSON.parse(localStorage.getItem(PROFILS_KEY)) || {}; }
  catch(e) { return {}; }
}

function setProfils(obj) {
  localStorage.setItem(PROFILS_KEY, JSON.stringify(obj));
}

function rafraichirSelectProfilsSynastrie() {
  const sel = document.getElementById('y-profils-select');
  const bloc = document.getElementById('y-profils-bloc');
  if (!sel || !bloc) return;
  if (!window.USER_CONNECTE || !window.USER_CONNECTE.email) {
    sel.innerHTML = '<option value="">— Sélectionner un profil —</option>';
    bloc.style.display = 'none';
    return;
  }
  const profils = getProfils();
  const noms = Object.keys(profils).sort();
  sel.innerHTML = '<option value="">— Sélectionner un profil —</option>';
  noms.forEach(nom => {
    const o = document.createElement('option');
    o.value = nom;
    o.textContent = nom;
    sel.appendChild(o);
  });
  bloc.style.display = noms.length > 0 ? 'block' : 'none';
}

function chargerProfilSynastrie() {
  const sel = document.getElementById('y-profils-select');
  const cle = sel.value;
  const msg = document.getElementById('y-profils-msg');
  if (!cle) {
    msg.textContent = 'Sélectionnez un profil à charger.';
    msg.style.color = '#e05a5a'; msg.classList.add('vis');
    setTimeout(() => msg.classList.remove('vis'), 2500);
    return;
  }
  const profils = getProfils();
  const p = profils[cle];
  if (!p) return;

  document.getElementById('y-prenom').value = p.prenom || '';
  document.getElementById('y-date').value   = p.date   || '';
  document.getElementById('y-heure').value  = p.heure  || '';
  const yg=document.getElementById('y-genre'); if(yg) yg.value = p.genre || 'N';
  document.getElementById('y-ville').value  = p.ville  || '';
  document.getElementById('y-lat').value    = p.lat    || '';
  document.getElementById('y-lon').value    = p.lon    || '';
  document.getElementById('y-tz').value     = p.tz     || 'Europe/Paris';

  if (p.lat && p.lon) {
    const info = document.getElementById('y-coords');
    info.textContent = 'Lat ' + p.lat + ' · Lon ' + p.lon + ' · Fuseau : ' + (p.tz || 'Europe/Paris');
    info.style.display = 'block';
  }

  msg.textContent = 'Profil "' + cle + '" chargé.';
  msg.style.color = 'var(--or)'; msg.style.fontStyle = 'italic';
  msg.classList.add('vis');
  setTimeout(() => msg.classList.remove('vis'), 2500);
}

function rafraichirSelectProfils() {
  const sel = document.getElementById('profils-select');
  if (!window.USER_CONNECTE || !window.USER_CONNECTE.email) {
    if (sel) sel.innerHTML = '<option value="">— Sélectionner un profil —</option>';
    const bloc=document.getElementById('profils-bloc'); if(bloc)bloc.style.display='none';
    return;
  }
  const profils = getProfils();
  const noms = Object.keys(profils).sort();
  sel.innerHTML = '<option value="">— Sélectionner un profil —</option>';
  noms.forEach(nom => {
    const o = document.createElement('option');
    o.value = nom;
    o.textContent = nom;
    sel.appendChild(o);
  });
  document.getElementById('profils-bloc').style.display = noms.length > 0 ? 'block' : 'none';
}

function msgProfil(txt, ok) {
  const m = document.getElementById('profils-msg');
  m.innerHTML = txt;
  m.style.color = ok ? 'var(--or)' : '#e05a5a';
  m.style.fontStyle = 'italic';
  m.classList.add('vis');
  setTimeout(() => m.classList.remove('vis'), 2500);
}

function supprimerProfil() {
  const sel = document.getElementById('profils-select');
  const cle = sel.value;
  if (!cle) { msgProfil('Sélectionnez un profil à supprimer.', false); return; }
  const m = document.getElementById('profils-msg');
  m.style.fontStyle = 'normal';
  m.style.color = 'var(--texte-doux)';
  m.innerHTML = 'Supprimer <strong style="color:var(--texte)">' + cle + '</strong> ?'
    + ' <span onclick="confirmerSuppression()" style="color:#e05a5a;cursor:pointer;text-decoration:underline;margin-left:0.4rem">Oui</span>'
    + ' <span onclick="annulerSuppression()" style="color:var(--texte-doux);cursor:pointer;text-decoration:underline;margin-left:0.4rem">Non</span>';
  m.classList.add('vis');
}

function sauvegarderProfil() {
  const prenom = document.getElementById('s-prenom').value.trim();
  const date   = document.getElementById('s-date').value.trim();
  const heure  = document.getElementById('s-heure').value.trim();
  const ville  = document.getElementById('s-ville').value.trim();
  const lat    = document.getElementById('s-lat').value;
  const lon    = document.getElementById('s-lon').value;
  const tz     = document.getElementById('s-tz').value;

  if (!prenom || !date || !ville || !lat) {
    msgProfil('Remplissez au moins le prénom, la date et la ville avant de sauvegarder.', false);
    return;
  }

  const profils = getProfils();
  // Clé = prénom + date pour éviter les doublons
  const cle = prenom + ' (' + date + ')';
  const genre = document.getElementById('s-genre').value || '';
  profils[cle] = { prenom, date, heure, ville, lat, lon, tz, genre };
  setProfils(profils);
  rafraichirSelectProfils();
  rafraichirSelectProfilsSynastrie();
  // Sélectionner le profil qu'on vient de sauvegarder
  document.getElementById('profils-select').value = cle;
  msgProfil('Profil "' + cle + '" sauvegardé.', true);
}

function chargerProfil() {
  const sel = document.getElementById('profils-select');
  const cle = sel.value;
  if (!cle) { msgProfil('Sélectionnez un profil à charger.', false); return; }
  const profils = getProfils();
  const p = profils[cle];
  if (!p) return;

  document.getElementById('s-prenom').value = p.prenom || '';
  document.getElementById('s-date').value   = p.date   || '';
  document.getElementById('s-heure').value  = p.heure  || '';
  document.getElementById('s-ville').value  = p.ville  || '';
  document.getElementById('s-lat').value    = p.lat    || '';
  document.getElementById('s-lon').value    = p.lon    || '';
  document.getElementById('s-tz').value     = p.tz     || 'Europe/Paris';
  document.getElementById('s-genre').value  = p.genre  || '';
  document.querySelectorAll('.genre-btn').forEach(b => b.classList.remove('actif'));
  if (p.genre==='F') document.getElementById('g-femme').classList.add('actif');
  else if (p.genre==='H') document.getElementById('g-homme').classList.add('actif');
  else if (p.genre==='N') document.getElementById('g-autre').classList.add('actif');

  if (p.lat && p.lon) {
    const info = document.getElementById('s-coords');
    info.textContent = 'Lat ' + p.lat + ' · Lon ' + p.lon + ' · Fuseau : ' + (p.tz || 'Europe/Paris');
    info.style.display = 'block';
  }

  // Réinitialiser tous les résultats
  USER = null;
  resetRes('n');
  resetRes('p');
  resetFenetre();
  domaineGratuitFenetre = null;
  resetEvenements();
  nouvelleQuestion();

  msgProfil('Profil "' + cle + '" chargé.', true);
}

function confirmerSuppression() {
  const sel = document.getElementById('profils-select');
  const cle = sel.value;
  if (!cle) return;
  const profils = getProfils();
  delete profils[cle];
  setProfils(profils);
  rafraichirSelectProfils();
  msgProfil('Profil supprimé.', true);
}

function annulerSuppression() {
  const m = document.getElementById('profils-msg');
  m.classList.remove('vis');
}



/* ===== V38 — PROFIL DIRECT + VALIDATION FIABLE ===== */
const V37_ACTIVE_PROFILE_KEY = 'astro_paquita_profil_actif_v38';

function v37CalculerUserDepuisDonnees(p) {
  if (!p) return false;
  const prenom = String(p.prenom || '').trim();
  const dateRaw = String(p.date || '').trim();
  const heureRaw = String(p.heure || '').trim();
  const lat = parseFloat(p.lat);
  const lon = parseFloat(p.lon);
  const tz = p.tz || 'Europe/Paris';
  const ville = p.ville || '';
  const hm = heureRaw.match(/^(\d{1,2}):(\d{2})$/);
  const dateISO = parseDate(dateRaw);
  if (!prenom || !dateISO || !hm || isNaN(lat) || isNaN(lon)) return false;
  const heure = `${hm[1].padStart(2,'0')}:${hm[2]}`;
  const u = convUTC(dateISO, heure, tz);
  const jd = julianDay(u.y, u.m, u.d, u.h);
  const pos = calcPos(jd);
  const {AS, MC} = calcASMC(jd, lat, lon);
  USER = { prenom, dateISO, dateRaw, heure, lat, lon, tz, ville, jd, pos, AS, MC, genre:p.genre || 'N' };
  domaineGratuitFenetre = null;
  try{adapterInterfaceAge(new Date());}catch(e){}
  const mNom = document.getElementById('m-nom'); if (mNom) mNom.textContent = prenom;
  const mInfo = document.getElementById('m-info'); if (mInfo) mInfo.textContent = `${dateRaw} · ${heure} · ${ville}`;
  try { if (typeof majMobileAccueil === 'function') majMobileAccueil(); } catch(e) {}
  try { if (typeof v30RefreshProfile === 'function') v30RefreshProfile(); } catch(e) {}
  return true;
}

function v37RemplirChampsProfil(p) {
  if (!p) return;
  const set = (id,v) => { const el=document.getElementById(id); if(el) el.value=v ?? ''; };
  set('s-prenom',p.prenom); set('s-date',p.date); set('s-heure',p.heure); set('s-ville',p.ville);
  set('s-lat',p.lat); set('s-lon',p.lon); set('s-tz',p.tz || 'Europe/Paris'); set('s-genre',p.genre || '');
  document.querySelectorAll('.genre-btn').forEach(b=>b.classList.remove('actif'));
  const gid = p.genre==='F'?'g-femme':p.genre==='H'?'g-homme':p.genre==='N'?'g-autre':null;
  if(gid){const g=document.getElementById(gid);if(g)g.classList.add('actif');}
  const info=document.getElementById('s-coords');
  if(info && p.lat && p.lon){info.textContent='Lat '+p.lat+' · Lon '+p.lon+' · Fuseau : '+(p.tz||'Europe/Paris');info.style.display='block';}
}

function v37RafraichirSelectProfil(selectedKey) {
  const sel = document.getElementById('v37-profile-select');
  if (!sel || typeof getProfils !== 'function') return;
  const profils = getProfils();
  const keys = Object.keys(profils).sort((a,b)=>a.localeCompare(b,'fr'));
  const previous = sel.value || '';
  const active = localStorage.getItem(V37_ACTIVE_PROFILE_KEY) || '';
  const wanted = (selectedKey && profils[selectedKey]) ? selectedKey : (previous && profils[previous]) ? previous : (active && profils[active]) ? active : '';
  sel.innerHTML = '<option value="">Choisir un profil</option>';
  keys.forEach(k=>{const o=document.createElement('option');o.value=k;o.textContent=profils[k].prenom || k;sel.appendChild(o);});
  if (wanted && profils[wanted]) sel.value = wanted;
  else if (keys.length===1) { sel.value = keys[0]; localStorage.setItem(V37_ACTIVE_PROFILE_KEY, keys[0]); }
}

function v37ChangerProfil(cle) {
  if (!cle) return false;
  const profils = getProfils();
  const p = profils[cle];
  if (!p) return false;
  // V99 : mémoriser immédiatement le choix. Même un ancien profil incomplet reste visible dans le sélecteur.
  localStorage.setItem(V37_ACTIVE_PROFILE_KEY, cle);
  const sel=document.getElementById('profils-select'); if(sel) sel.value=cle;
  const top=document.getElementById('v37-profile-select'); if(top) top.value=cle;
  v37RemplirChampsProfil(p);
  const ok=v37CalculerUserDepuisDonnees(p);
  if(typeof apScheduleProfileSyncV94==='function')apScheduleProfileSyncV94();
  try{ if(typeof v98RefreshProfileCard==='function') v98RefreshProfileCard(); }catch(e){}
  // Réaffirmer le nom après les rafraîchissements asynchrones de l'interface.
  setTimeout(()=>{const t=document.getElementById('v37-profile-select');if(t&&getProfils()[cle])t.value=cle;},0);
  setTimeout(()=>{const t=document.getElementById('v37-profile-select');if(t&&getProfils()[cle])t.value=cle;},150);
  return ok;
}

function v37LireProfilDepuisChamps() {
  const get=(id)=>{const el=document.getElementById(id);return el?String(el.value||''):''};
  const p={
    prenom:get('s-prenom').trim(), date:get('s-date').trim(), heure:get('s-heure').trim(),
    ville:get('s-ville').trim(), lat:get('s-lat').trim(), lon:get('s-lon').trim(),
    tz:get('s-tz').trim()||'Europe/Paris', genre:get('s-genre').trim()||'N'
  };

  // Si la ville est affichée mais que les champs cachés de coordonnées ont été perdus,
  // on les reconstitue automatiquement à partir de la ville ou du texte des coordonnées.
  let lat=parseFloat(p.lat), lon=parseFloat(p.lon);
  if (isNaN(lat) || isNaN(lon)) {
    const coords=document.getElementById('s-coords');
    const txt=coords ? String(coords.textContent||'') : '';
    const m=txt.match(/Lat\s*(-?\d+(?:\.\d+)?)\s*[·|,]\s*Lon\s*(-?\d+(?:\.\d+)?)(?:\s*[·|,]\s*Fuseau\s*:\s*([^\s]+))?/i);
    if(m){ lat=parseFloat(m[1]); lon=parseFloat(m[2]); if(m[3]) p.tz=m[3]; }
  }
  if ((isNaN(lat) || isNaN(lon)) && typeof VILLES!=='undefined') {
    const nettoie=x=>String(x||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s*\([^)]*\)\s*$/,'').trim();
    const cible=nettoie(p.ville);
    const v=VILLES.find(x=>nettoie(x.n)===cible);
    if(v){lat=Number(v.lat);lon=Number(v.lon);p.tz=v.tz||p.tz;}
  }
  if(!isNaN(lat) && !isNaN(lon)){
    p.lat=String(lat); p.lon=String(lon);
    const latEl=document.getElementById('s-lat'), lonEl=document.getElementById('s-lon'), tzEl=document.getElementById('s-tz');
    if(latEl) latEl.value=p.lat; if(lonEl) lonEl.value=p.lon; if(tzEl) tzEl.value=p.tz;
  }
  return p;
}

function v37VerifierProfil(p) {
  if (!p.prenom) return 'Le prénom est manquant.';
  if (!parseDate(p.date)) return 'La date de naissance doit être au format JJ/MM/AAAA.';
  if (!/^(\d{1,2}):(\d{2})$/.test(p.heure)) return 'L’heure de naissance doit être au format HH:MM.';
  if (!p.ville) return 'La ville de naissance est manquante.';
  if (isNaN(parseFloat(p.lat)) || isNaN(parseFloat(p.lon))) return 'Les coordonnées de la ville ne sont pas reconnues. Sélectionnez de nouveau la ville dans la liste.';
  return '';
}

function v37UserDepuisChamps() {
  const p=v37LireProfilDepuisChamps();
  const erreur=v37VerifierProfil(p);
  if(erreur) return {ok:false,erreur};
  return {ok:v37CalculerUserDepuisDonnees(p),erreur:'Impossible d’initialiser le profil.'};
}

function v37AfficherAccueilPersonnel() {
  afficherVitrine();
  const modules=document.getElementById('section-modules'); if(modules) modules.classList.remove('visible');
  const saisie=document.getElementById('section-saisie'); if(saisie) saisie.classList.remove('visible');
  if (window.matchMedia('(max-width:700px)').matches && typeof v30ShowScreen==='function') {
    try { v30ShowScreen('home'); } catch(e) {}
  }
  window.scrollTo({top:0,behavior:'smooth'});
}

function v37OuvrirMonEspace() {
  if (!USER) {
    const active=localStorage.getItem(V37_ACTIVE_PROFILE_KEY);
    if(active && getProfils()[active]) v37ChangerProfil(active);
  }
  if (!USER) { scrollVersSaisie(); return; }
  v37AfficherAccueilPersonnel();
}

function v37OuvrirEspaceDepuisSaisie() {
  const validation=v37UserDepuisChamps();
  if (!validation.ok) {
    const err=document.getElementById('s-erreur');
    if(err){err.textContent=validation.erreur;err.style.display='block';}
    return;
  }
  const err=document.getElementById('s-erreur'); if(err) err.style.display='none';
  v37AfficherAccueilPersonnel();
}

function v37NouveauProfil() {
  const ids=['s-prenom','s-date','s-heure','s-ville','s-lat','s-lon']; ids.forEach(id=>{const e=document.getElementById(id);if(e)e.value='';});
  const sel=document.getElementById('v37-profile-select');if(sel)sel.value='';
  document.querySelectorAll('.genre-btn').forEach(b=>b.classList.remove('actif'));
  USER=null;
  scrollVersSaisie();
  setTimeout(()=>{const e=document.getElementById('s-prenom');if(e)e.focus();},250);
}

window.addEventListener('DOMContentLoaded',()=>{
  setTimeout(()=>{
    if (window.USER_CONNECTE && window.USER_CONNECTE.email) apChargerProfilActifPrive();
    else apEffacerDonneesPriveesAffichees();
  },50);
});

// V94 — contexte du profil actif + synchronisation serveur pour l'administration.
// Les profils restent utilisables localement comme avant. La synchronisation permet
// seulement de compter les profils, d'en afficher le détail côté Admin et d'associer
// chaque consultation/question au bon profil.
function apProfileContextV94(includeSecondary=false){
  try{
    const profils=typeof getProfils==='function'?getProfils():{};
    let key=localStorage.getItem(V37_ACTIVE_PROFILE_KEY)||'';
    if(!key||!profils[key]){
      const keys=Object.keys(profils);
      key=keys.find(k=>USER&&profils[k]&&String(profils[k].prenom||'')===String(USER.prenom||'')&&String(profils[k].date||'')===String(USER.dateRaw||''))||'';
    }
    const p=key&&profils[key]?profils[key]:null;
    const ctx={};
    if(p){ctx.profile_key=String(key).slice(0,180);ctx.profile_name=String(p.prenom||key).slice(0,100);}
    if(includeSecondary){
      const sel=document.getElementById('y-profils-select');
      const k2=sel&&sel.value&&profils[sel.value]?sel.value:'';
      if(k2&&k2!==key){ctx.secondary_profile_key=String(k2).slice(0,180);ctx.secondary_profile_name=String(profils[k2].prenom||k2).slice(0,100);}
    }
    return ctx;
  }catch(e){return {};}
}

let _apProfileSyncTimerV94=null;
async function apSyncProfilesV94(){
  if(typeof TOKEN==='undefined'||!TOKEN||typeof getProfils!=='function')return false;
  try{
    const profils=getProfils();
    const rows=Object.entries(profils).slice(0,60).map(([key,p])=>({
      key,prenom:p&&p.prenom||'',date:p&&p.date||'',heure:p&&p.heure||'',ville:p&&p.ville||'',
      lat:p&&p.lat,lon:p&&p.lon,tz:p&&p.tz||'',genre:p&&p.genre||''
    }));
    const r=await fetch(BACKEND_URL+'/api/me/profiles/sync',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+TOKEN},body:JSON.stringify({profiles:rows,active_key:localStorage.getItem(V37_ACTIVE_PROFILE_KEY)||''})});
    return r.ok;
  }catch(e){return false;}
}
function apScheduleProfileSyncV94(){
  clearTimeout(_apProfileSyncTimerV94);
  _apProfileSyncTimerV94=setTimeout(()=>{apSyncProfilesV94();},350);
}

// Synchroniser automatiquement le nouveau sélecteur après sauvegarde/suppression
const _v37SetProfilsOriginal = setProfils;
setProfils = function(obj){_v37SetProfilsOriginal(obj);setTimeout(()=>v37RafraichirSelectProfil(),0);apScheduleProfileSyncV94();};


chargerStatutCompte().then(() => gererRetourPackQuestions()).catch(() => {});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' });
      await reg.update();
    } catch (err) {
      console.warn('Service worker non enregistré :', err);
    }
  });
}

// ── Installation PWA (Android/Chrome/Edge) ──
let evenementInstallDiffere = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  evenementInstallDiffere = e;
  const btn = document.getElementById('btn-install-pwa');
  if (btn) btn.style.display = 'inline-block';
});

function installerAppPWA() {
  const btn = document.getElementById('btn-install-pwa');
  if (!evenementInstallDiffere) return;
  evenementInstallDiffere.prompt();
  evenementInstallDiffere.userChoice.then(() => {
    evenementInstallDiffere = null;
    if (btn) btn.style.display = 'none';
  });
}

window.addEventListener('appinstalled', () => {
  const btn = document.getElementById('btn-install-pwa');
  if (btn) btn.style.display = 'none';
});

try {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function(){ try { yActualiserTypeSynastrieV26(); majInfoPeriodeSynastrie(); } catch(e){} });
  } else {
    setTimeout(function(){ try { yActualiserTypeSynastrieV26(); majInfoPeriodeSynastrie(); } catch(e){} }, 0);
  }
} catch(e) {}



window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => { majMobileAccueil(); majMobileNav('home'); }, 250);
});
