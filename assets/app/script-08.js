
/* ASTRO PAQUITA V100 — refonte officielle */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const V100={page:'home',baseClaude:null,activeModule:null};

const I18N={
 fr:{home:'Accueil',natal:'Portrait natal',future:'Mon avenir',relations:'Relations',profile:'Profil',hello:'Votre ciel, aujourd’hui',discover:'Découvrir votre portrait',next:'Prochain temps fort',explore:'Explorer votre univers',futureTitle:'Votre avenir, éclairé avec précision',futureSub:'Trois lectures complémentaires, construites sur le même moteur astrologique afin de rester cohérentes entre elles.',forecast:'Prévisions',forecastD:'Comprendre le climat d’une journée, d’une semaine, d’un mois ou d’une période choisie.',events:'Grands événements',eventsD:'Repérer les périodes réellement marquantes des 24 prochains mois sans dramatiser les périodes ordinaires.',window:'Meilleur moment',windowD:'Chercher les fenêtres les plus adaptées à une intention et, si besoin, comparer plusieurs dates.',saved:'Mes dates enregistrées',profileTitle:'Mon profil',situation:'Ma situation actuelle',save:'Enregistrer',editBirth:'Modifier mes données de naissance',account:'Mon compte',premium:'Expérience Premium',premiumSub:'Accès aux prévisions futures, grands événements, meilleur moment et relations.',today:'Voir ma prévision du jour',open:'Ouvrir',notSet:'Non renseigné'},
 en:{home:'Home',natal:'Birth portrait',future:'My future',relations:'Relationships',profile:'Profile',hello:'Your sky, today',discover:'Discover your portrait',next:'Next key period',explore:'Explore your universe',futureTitle:'Your future, made clearer',futureSub:'Three complementary readings built on the same astrology engine so they stay consistent.',forecast:'Forecasts',forecastD:'Understand the tone of a day, week, month or chosen period.',events:'Major periods',eventsD:'Spot the truly significant periods of the next 24 months without dramatizing ordinary phases.',window:'Best timing',windowD:'Find the most suitable windows for an intention and compare dates when needed.',saved:'Saved dates',profileTitle:'My profile',situation:'My current situation',save:'Save',editBirth:'Edit birth data',account:'My account',premium:'Premium experience',premiumSub:'Future forecasts, major periods, best timing and relationships.',today:'See today’s forecast',open:'Open',notSet:'Not set'},
 es:{home:'Inicio',natal:'Retrato natal',future:'Mi futuro',relations:'Relaciones',profile:'Perfil',hello:'Tu cielo, hoy',discover:'Descubrir tu retrato',next:'Próximo período clave',explore:'Explorar tu universo',futureTitle:'Tu futuro, con más claridad',futureSub:'Tres lecturas complementarias construidas sobre el mismo motor astrológico para mantener la coherencia.',forecast:'Previsiones',forecastD:'Comprender el clima de un día, una semana, un mes o un período elegido.',events:'Grandes períodos',eventsD:'Detectar los períodos realmente importantes de los próximos 24 meses sin dramatizar las fases ordinarias.',window:'Mejor momento',windowD:'Buscar las ventanas más adecuadas para una intención y comparar fechas cuando sea necesario.',saved:'Fechas guardadas',profileTitle:'Mi perfil',situation:'Mi situación actual',save:'Guardar',editBirth:'Modificar datos de nacimiento',account:'Mi cuenta',premium:'Experiencia Premium',premiumSub:'Previsiones futuras, grandes períodos, mejor momento y relaciones.',today:'Ver la previsión de hoy',open:'Abrir',notSet:'Sin datos'},
 ar:{home:'الرئيسية',natal:'الخريطة الميلادية',future:'مستقبلي',relations:'العلاقات',profile:'الملف',hello:'سماء اليوم',discover:'اكتشف صورتك الفلكية',next:'الفترة المهمة القادمة',explore:'استكشف عالمك',futureTitle:'مستقبلك بوضوح أكبر',futureSub:'ثلاث قراءات متكاملة مبنية على نفس المحرك الفلكي للحفاظ على الاتساق.',forecast:'التوقعات',forecastD:'فهم أجواء يوم أو أسبوع أو شهر أو فترة تختارها.',events:'الفترات الكبرى',eventsD:'رصد الفترات المهمة فعلاً خلال 24 شهراً المقبلة دون تضخيم الفترات العادية.',window:'أفضل توقيت',windowD:'البحث عن أنسب الفترات لهدف معين ومقارنة التواريخ عند الحاجة.',saved:'التواريخ المحفوظة',profileTitle:'ملفي',situation:'وضعي الحالي',save:'حفظ',editBirth:'تعديل بيانات الميلاد',account:'حسابي',premium:'تجربة بريميوم',premiumSub:'توقعات مستقبلية وفترات كبرى وأفضل توقيت وعلاقات.',today:'توقعات اليوم',open:'فتح',notSet:'غير محدد'}
};
function lang(){try{return (window.AP_LANG&&I18N[window.AP_LANG])?window.AP_LANG:(localStorage.getItem('astro-lang')||'fr')}catch(e){return 'fr'}}
function t(k){return (I18N[lang()]||I18N.fr)[k]||I18N.fr[k]||k}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

function accountReady(){return !!(window.USER_CONNECTE&&window.USER_CONNECTE.email&&localStorage.getItem('astro-token'))}
function activeProfileKey(){
 if(!accountReady())return '';
 try{const all=typeof getProfils==='function'?getProfils():{};const k=localStorage.getItem('astro_paquita_profil_actif_v38')||'';if(k&&all[k])return k;const keys=Object.keys(all);return keys.length===1?keys[0]:'';}catch(e){return ''}
}
function activeProfile(){if(!accountReady())return null;try{const all=getProfils();return all[activeProfileKey()]||null}catch(e){return null}}
function userName(){if(!accountReady())return '';return window.USER?.prenom||activeProfile()?.prenom||window.USER_CONNECTE?.prenom||''}
function zodiacSign(deg){const n=['Bélier','Taureau','Gémeaux','Cancer','Lion','Vierge','Balance','Scorpion','Sagittaire','Capricorne','Verseau','Poissons'];return n[Math.floor((((Number(deg)||0)%360)+360)%360/30)]}
function signSymbol(name){return ({Bélier:'♈',Taureau:'♉',Gémeaux:'♊',Cancer:'♋',Lion:'♌',Vierge:'♍',Balance:'♎',Scorpion:'♏',Sagittaire:'♐',Capricorne:'♑',Verseau:'♒',Poissons:'♓'})[name]||'✦'}

function shellHtml(){return `
<div id="ap100-shell">
 <aside class="ap100-sidebar">
  <div class="ap100-brand"><div class="ap100-brand-mark">☽</div><strong>ASTRO PAQUITA</strong><small>L’astrologie qui vous ressemble</small></div>
  <div class="ap100-profile-switch"><label>Profil de naissance</label><div class="ap100-profile-select-wrap"><select id="ap100-profile-select" class="ap100-profile-select"></select><button class="ap100-add-profile" onclick="v100AddProfile()" aria-label="Ajouter un profil">+</button></div></div>
  <nav class="ap100-nav">
   <button data-v100="home" onclick="v100Navigate('home')"><span>⌂</span><b data-v100-t="home">Accueil</b></button>
   <button data-v100="natal" onclick="v100Navigate('natal')"><span>☉</span><b data-v100-t="natal">Portrait natal</b></button>
   <button data-v100="future" onclick="v100Navigate('future')"><span>☾</span><b data-v100-t="future">Mon avenir</b></button>
   <button data-v100="relations" onclick="v100Navigate('relations')"><span>♡</span><b data-v100-t="relations">Relations</b></button>
   <button data-v100="profile" onclick="v100Navigate('profile')"><span>♙</span><b data-v100-t="profile">Profil</b></button>
  </nav>
  <div class="ap100-side-foot"><div class="ap100-premium"><strong>♛ <span data-v100-t="premium">Expérience Premium</span></strong><span data-v100-t="premiumSub">Accès aux prévisions futures, grands événements, meilleur moment et relations.</span></div><div class="ap100-side-actions"><button onclick="ouvrirCompte()">♙ <span data-v100-t="account">Mon compte</span></button></div></div>
 </aside>
 <main class="ap100-main">
  <header class="ap100-topbar"><div style="display:flex;align-items:center;gap:10px"><button class="ap100-mobile-menu" onclick="v100Navigate('home')">✦</button><div class="ap100-topbar-title">Astro Paquita <small>Une lecture personnelle, précise et cohérente</small></div></div><div class="ap100-top-actions"><select id="ap100-lang" class="ap100-lang" onchange="v100SetLang(this.value)"><option value="fr">FR</option><option value="en">EN</option><option value="es">ES</option><option value="ar">AR</option></select><button class="ap100-account" onclick="ouvrirCompte()">♙</button></div></header>
  <div class="ap100-mobile-profilebar"><div class="ap100-mobile-profile-select-wrap"><button id="ap100-mobile-profile-button" class="ap100-mobile-profile-button" type="button" onclick="v100OpenProfileMenu()"><span id="ap100-mobile-profile-name">Profil</span><span class="ap100-mobile-profile-chevron">⌄</span></button><button class="ap100-mobile-add" onclick="v100AddProfile()" aria-label="Ajouter un profil">+</button></div></div>
  <div id="ap100-profile-menu-overlay" class="ap100-profile-menu-overlay" onclick="v100CloseProfileMenu()"><div class="ap100-profile-menu-sheet" onclick="event.stopPropagation()"><div class="ap100-profile-menu-head"><div><small>Profil de naissance</small><strong>Choisir un profil</strong></div><button type="button" onclick="v100CloseProfileMenu()">×</button></div><div id="ap100-profile-menu-list" class="ap100-profile-menu-list"></div><button class="ap100-profile-menu-add" type="button" onclick="v100CloseProfileMenu();v100AddProfile()">＋ Ajouter un profil</button></div></div>
  <section id="ap100-page-home" class="ap100-page active"></section>
  <section id="ap100-page-future" class="ap100-page"></section>
  <section id="ap100-page-profile" class="ap100-page"></section>
 </main>
 <nav class="ap100-mobile-nav">
  <button data-v100="home" onclick="v100Navigate('home')"><span>⌂</span><b data-v100-t="home">Accueil</b></button>
  <button data-v100="natal" onclick="v100Navigate('natal')"><span>☉</span><b data-v100-t="natal">Portrait</b></button>
  <button data-v100="future" onclick="v100Navigate('future')"><span>☾</span><b data-v100-t="future">Avenir</b></button>
  <button data-v100="relations" onclick="v100Navigate('relations')"><span>♡</span><b data-v100-t="relations">Relations</b></button>
  <button data-v100="profile" onclick="v100Navigate('profile')"><span>♙</span><b data-v100-t="profile">Profil</b></button>
 </nav>
</div>`}

function ensureActiveUser(){
 if(!accountReady())return false;
 try{
  if(window.USER)return true;
  const k=activeProfileKey(),all=typeof getProfils==='function'?getProfils():{},p=k&&all[k]?all[k]:null;
  if(!p)return false;
  localStorage.setItem('astro_paquita_profil_actif_v38',k);
  if(typeof v37CalculerUserDepuisDonnees==='function'&&v37CalculerUserDepuisDonnees(p))return true;
  if(typeof v37ChangerProfil==='function'&&v37ChangerProfil(k))return true;
 }catch(e){}
 return !!window.USER;
}
function refreshProfiles(){
 const sel=$('#ap100-profile-select');if(!sel)return;
 if(!accountReady()){
   sel.innerHTML='<option value="">Créer mon profil</option>';
   const mobileName=$('#ap100-mobile-profile-name');if(mobileName)mobileName.textContent='Créer mon profil';
   const list=$('#ap100-profile-menu-list');if(list)list.innerHTML='<div class="ap100-profile-menu-empty">Connectez-vous pour retrouver vos profils enregistrés.</div>';
   return;
 }
 let all={};try{all=getProfils()}catch(e){}
 const keys=Object.keys(all).sort((a,b)=>String(all[a]?.prenom||a).localeCompare(String(all[b]?.prenom||b),'fr'));
 const active=activeProfileKey();
 sel.innerHTML=keys.length?keys.map(k=>`<option value="${esc(k)}">${esc(all[k]?.prenom||k)}</option>`).join(''):`<option value="">Créer un profil</option>`;
 if(active&&all[active])sel.value=active;
 sel.onchange=()=>{if(sel.value){localStorage.setItem('astro_paquita_profil_actif_v38',sel.value);if(typeof v37ChangerProfil==='function')v37ChangerProfil(sel.value);setTimeout(()=>{ensureActiveUser();renderAll();},100)}};
 const mobileName=$('#ap100-mobile-profile-name');
 if(mobileName)mobileName.textContent=(active&&all[active])?(all[active]?.prenom||active):(keys.length?(all[keys[0]]?.prenom||keys[0]):'Créer un profil');
 const list=$('#ap100-profile-menu-list');
 if(list){
   list.innerHTML=keys.length?keys.map(k=>`<button type="button" class="ap100-profile-menu-item ${k===active?'active':''}" data-profile-key="${esc(k)}"><span class="ap100-profile-avatar">✦</span><span><strong>${esc(all[k]?.prenom||k)}</strong><small>${esc(all[k]?.date||'')}${all[k]?.ville?' · '+esc(all[k].ville):''}</small></span><i>${k===active?'✓':''}</i></button>`).join(''):`<div class="ap100-profile-menu-empty">Aucun profil enregistré.</div>`;
   $$('.ap100-profile-menu-item',list).forEach((b,i)=>b.onclick=()=>v100SelectProfile(keys[i]));
 }
}
window.v100OpenProfileMenu=function(){if(!accountReady()){if(typeof ouvrirCompte==='function')ouvrirCompte();return;}refreshProfiles();const o=$('#ap100-profile-menu-overlay');if(o)o.classList.add('open')};
window.v100CloseProfileMenu=function(){const o=$('#ap100-profile-menu-overlay');if(o)o.classList.remove('open')};
window.v100SelectProfile=function(k){try{localStorage.setItem('astro_paquita_profil_actif_v38',k);if(typeof v37ChangerProfil==='function')v37ChangerProfil(k);ensureActiveUser();}catch(e){}v100CloseProfileMenu();setTimeout(()=>{renderAll();if(V100.page==='profile')showPage('profile');else showPage('home')},100)};

function homeHighlight(){
 if(!accountReady()||!window.USER)return null;
 try{
  const start=new Date(),c=[];
  for(let d=0;d<=180;d+=7){const dt=new Date(start);dt.setDate(dt.getDate()+d);const a=typeof apV51Signals==='function'?apV51Signals(dt,'marque'):[];for(const x of a||[])if(x&&x.niveau!=='faible')c.push(x)}
  c.sort((a,b)=>(Number(b.strength||b.force||0)-Number(a.strength||a.force||0)));
  return c[0]||null;
 }catch(e){return null}
}
function formatDate(d){try{return new Date(d).toLocaleDateString(lang()==='fr'?'fr-FR':lang()==='es'?'es-ES':lang()==='ar'?'ar':'en-GB',{day:'numeric',month:'long',year:'numeric'})}catch(e){return ''}}
function renderHome(){
 const host=$('#ap100-page-home');if(!host)return;const p=activeProfile();const hasProfile=!!p;ensureActiveUser();const hasCalculated=!!window.USER;const name=esc(userName());const h=homeHighlight();
 let nextTitle='Une période à explorer',nextDate='';
 if(h){nextTitle=typeof apEventTitle==='function'?apEventTitle(h):(h.label||'Période importante');nextDate=formatDate(h.date)}
 host.innerHTML=`
 <div class="ap100-kicker">Astro Paquita</div><h1 class="ap100-title">${t('hello')}${name?`<br><em>${name}</em>`:''}</h1><div class="ap100-ornament">✦</div>
 <div class="ap100-hero-grid">
  <article class="ap100-celestial-card"><div class="ap100-hero-copy"><div class="ap100-kicker">Votre signature céleste</div><h2>${hasProfile?'Un portrait qui relie tous les fils de votre thème':'Créez votre profil'}<em>${hasProfile?'sans raccourci.':'pour commencer.'}</em></h2><p>${hasProfile?(hasCalculated?'Un dossier natal complet, structuré et nuancé : dominantes, planètes, maisons, aspects et synthèse croisée.':'Votre profil est bien enregistré. Vérifiez simplement les données de naissance si un calcul manque.'):'Date, heure et lieu de naissance suffisent pour calculer votre carte du ciel.'}</p><button class="ap100-hero-btn" onclick="${hasCalculated?"v100Navigate('natal')":hasProfile?"v100EditBirth()":"v100AddProfile()"}">${hasCalculated?t('discover'):hasProfile?'Vérifier mon profil':'Créer mon profil'} →</button></div></article>
  <article class="ap100-moon-card"><div><div class="ap100-kicker">${t('next')}</div><h3>${esc(nextTitle)}</h3><div class="ap100-highlight-date">${esc(nextDate||'À calculer')}</div><span class="ap100-highlight-pill">✦ Lecture basée sur vos calculs</span></div><p>${hasCalculated?'Ce repère vient du même moteur que vos prévisions et vos grands événements, pour éviter les contradictions.':hasProfile?'Votre profil est enregistré ; complétez-le seulement si une donnée de naissance manque.':'Chargez un profil pour afficher vos prochains repères.'}</p><button class="ap100-text-link" onclick="v100Navigate('future')">${t('open')}</button></article>
 </div>
 <div class="ap100-section-head"><h3>${t('explore')}</h3><span>✦ Une seule logique astrologique, plusieurs angles de lecture</span></div>
 <div class="ap100-feature-grid">
  <article class="ap100-feature-card" data-scene="natal" onclick="v100Navigate('natal')"><div class="ap100-feature-image"></div><h4>${t('natal')}</h4><p>Votre personnalité, vos besoins, vos contradictions et vos ressources, interprétés à partir de l’ensemble du thème.</p></article>
  <article class="ap100-feature-card" data-scene="future" onclick="v100Navigate('future')"><div class="ap100-feature-image"></div><h4>${t('future')}</h4><p>Prévisions, périodes majeures et meilleur moment réunis dans un espace cohérent.</p></article>
  <article class="ap100-feature-card" data-scene="relations" onclick="v100Navigate('relations')"><div class="ap100-feature-image"></div><h4>${t('relations')}</h4><p>Comprendre la dynamique d’un lien puis observer comment elle évolue dans le temps.</p></article>
 </div>`;
}
function renderFuture(){const host=$('#ap100-page-future');if(!host)return;host.innerHTML=`
 <div class="ap100-future-hero"><div><div class="ap100-kicker">Astro Paquita · ${t('future')}</div><h1 class="ap100-title">${t('futureTitle')}</h1><div class="ap100-ornament">✦</div><p class="ap100-sub">${t('futureSub')}</p></div><div class="ap100-zodiac-illustration"></div></div>
 <div class="ap100-future-grid">
  <article class="ap100-future-card" onclick="v100OpenModule('prev')"><div class="icon">☾</div><h3>${t('forecast')}</h3><p>${t('forecastD')}</p><div class="meta">Aujourd’hui · semaine · mois · période</div></article>
  <article class="ap100-future-card" onclick="v100OpenModule('evenements')"><div class="icon">✦</div><h3>${t('events')}</h3><p>${t('eventsD')}</p><div class="meta">24 mois · périodes majeures</div></article>
  <article class="ap100-future-card" onclick="v100OpenModule('fenetre')"><div class="icon">◎</div><h3>${t('window')}</h3><p>${t('windowD')}</p><div class="meta">Jusqu’à 10 ans · comparaison de dates</div></article>
 </div>
 <div class="ap100-saved"><span>☆ <b>${t('saved')}</b> — retrouvez ici les fenêtres que vous avez choisi de garder.</span><button onclick="v100OpenSavedDates()">${t('open')} →</button></div>`}
function renderProfile(){
 const host=$('#ap100-page-profile');if(!host)return;
 if(!accountReady()){
   host.innerHTML=`<div class="ap100-kicker">Astro Paquita</div><h1 class="ap100-title">${t('profileTitle')}</h1><div class="ap100-ornament">✦</div><div class="ap100-panel" style="max-width:680px"><h3>Vos données restent privées</h3><p class="ap100-sub">Connectez-vous pour retrouver vos profils enregistrés. Aucune donnée de naissance sauvegardée sur cet appareil n’est affichée tant que le compte n’est pas authentifié.</p><div class="ap100-actions"><button class="ap100-btn" onclick="ouvrirCompte()">Se connecter</button><button class="ap100-btn secondary" onclick="v100AddProfile()">Créer un nouveau profil</button></div></div>`;
   return;
 }
 const p=activeProfile();const ctx=typeof apGetLifeContext==='function'?apGetLifeContext():{};const u=window.USER_CONNECTE||{};
 host.innerHTML=`<div class="ap100-kicker">Astro Paquita</div><h1 class="ap100-title">${t('profileTitle')}</h1><div class="ap100-ornament">✦</div>
 <div class="ap100-profile-grid">
  <div class="ap100-panel"><span class="ap100-profile-badge">${u.role==='admin'?'Administrateur':u.premium?'Premium':'Profil astrologique'}</span><div class="ap100-profile-name">${esc(p?.prenom||userName())}</div><div class="ap100-profile-info">
   <div class="ap100-info-cell"><span>Naissance</span><strong>${esc(p?.date||window.USER?.dateRaw||t('notSet'))}</strong></div><div class="ap100-info-cell"><span>Heure</span><strong>${esc(p?.heure||window.USER?.heure||t('notSet'))}</strong></div><div class="ap100-info-cell"><span>Lieu</span><strong>${esc(p?.ville||window.USER?.ville||t('notSet'))}</strong></div><div class="ap100-info-cell"><span>Ascendant</span><strong>${window.USER?signSymbol(zodiacSign(USER.AS))+' '+zodiacSign(USER.AS):t('notSet')}</strong></div>
  </div><div class="ap100-actions"><button class="ap100-btn" onclick="v100Navigate('natal')">☉ ${t('natal')}</button><button class="ap100-btn secondary" onclick="v100EditBirth()">${t('editBirth')}</button><button class="ap100-btn secondary" onclick="ouvrirCompte()">${t('account')}</button></div></div>
  <div class="ap100-panel"><h3>${t('situation')}</h3><p class="ap100-sub" style="margin:0 0 14px">Ces informations servent à éviter les scénarios incompatibles avec votre vie réelle. Elles ne modifient jamais les calculs astrologiques.</p><div class="ap100-form-grid">
   ${lifeField('relationship','Situation relationnelle',[['','Non renseigné'],['single','Célibataire'],['couple','En couple'],['complicated','Situation compliquée']],ctx.relationship)}
   ${lifeField('activity','Activité',[['','Non renseigné'],['student','Études / formation'],['employee','Salarié(e)'],['self_employed','Indépendant(e)'],['unemployed','Sans emploi'],['retired','Retraité(e)'],['other','Autre']],ctx.activity)}
   ${lifeField('children','Enfants',[['','Non renseigné'],['none','Aucun'],['yes','Oui']],ctx.children)}
   ${lifeField('housing','Logement',[['','Non renseigné'],['owner','Propriétaire'],['tenant','Locataire'],['hosted','Hébergé(e)'],['other','Autre']],ctx.housing)}
  </div><div class="ap100-actions"><button class="ap100-btn" onclick="v100SaveLifeContext()">${t('save')}</button></div></div>
 </div>`;
}
function lifeField(key,label,opts,val){return `<div class="ap100-field"><label>${esc(label)}</label><select id="ap100-life-${key}">${opts.map(([v,l])=>`<option value="${esc(v)}" ${String(val||'')===v?'selected':''}>${esc(l)}</option>`).join('')}</select></div>`}
function renderAll(){refreshProfiles();renderHome();renderFuture();renderProfile();translateShell();const l=$('#ap100-lang');if(l)l.value=lang();}
window.v100PrivacyRefresh=function(){renderAll();};
function translateShell(){$$('[data-v100-t]').forEach(el=>{el.textContent=t(el.dataset.v100T)});document.documentElement.dir=lang()==='ar'?'rtl':'ltr'}
function setActiveNav(key){$$('[data-v100]').forEach(b=>b.classList.toggle('active',b.dataset.v100===key))}
function hideCustomPages(){$$('.ap100-page').forEach(x=>x.classList.remove('active'))}
function hideLegacyScreens(){const m=$('#section-modules'),s=$('#section-saisie');if(m)m.classList.remove('visible');if(s)s.classList.remove('visible')}
function showPage(name){hideLegacyScreens();hideCustomPages();const page=$('#ap100-page-'+name);if(page)page.classList.add('active');V100.page=name;setActiveNav(name);window.scrollTo({top:0,behavior:'auto'})}

window.v100Navigate=function(name){
 if(name==='home'){showPage('home');renderHome();return}
 if(name==='future'){showPage('future');return}
 if(name==='profile'){showPage('profile');renderProfile();return}
 if(name==='natal'){window.v100OpenModule('natal');return}
 if(name==='relations'){window.v100OpenModule('synastrie');return}
};
window.v100OpenModule=function(id){
 hideCustomPages();V100.activeModule=id;setActiveNav(id==='natal'?'natal':id==='synastrie'?'relations':'future');
 if(typeof window.__ap100_oldIrVersModule==='function')window.__ap100_oldIrVersModule(id);else if(typeof irVersModule==='function')irVersModule(id);
 setTimeout(()=>window.scrollTo({top:0,behavior:'auto'}),30);
};
window.v100AddProfile=function(){hideCustomPages();setActiveNav('profile');if(typeof scrollVersSaisie==='function')scrollVersSaisie();else {const s=$('#section-saisie');if(s)s.classList.add('visible')}};
window.v100EditBirth=function(){if(typeof v98EditBirthProfile==='function')v98EditBirthProfile();else v100AddProfile()};
window.v100SaveLifeContext=function(){const ctx={relationship:$('#ap100-life-relationship')?.value||'',activity:$('#ap100-life-activity')?.value||'',children:$('#ap100-life-children')?.value||'',housing:$('#ap100-life-housing')?.value||''};if(typeof apSetLifeContext==='function')apSetLifeContext(ctx);if(typeof apSyncPreferences==='function')try{apSyncPreferences()}catch(e){};renderProfile();};
window.v100OpenSavedDates=function(){v100OpenModule('fenetre');};
window.v100CompareDates=function(){hideCustomPages();setActiveNav('future');if(typeof window.__ap100_oldIrVersModule==='function')window.__ap100_oldIrVersModule('compare');else if(typeof irVersModule==='function')irVersModule('compare');};
function enhanceFutureTools(){
 const f=$('#mod-fenetre');if(f&&!$('#ap100-compare-date-btn',f)){const b=document.createElement('button');b.id='ap100-compare-date-btn';b.className='ap100-btn secondary';b.textContent='⇄ Comparer plusieurs dates';b.onclick=v100CompareDates;const form=$('#f-form',f)||f;b.style.margin='12px 0';form.insertBefore(b,form.firstChild);}
}
window.v100SetLang=function(l){if(typeof apSetLang==='function')apSetLang(l,true);else localStorage.setItem('astro-lang',l);setTimeout(renderAll,20)};

/* ---------- Portrait natal complet ---------- */
const V100_PLANETS=[['Soleil','Soleil','☉'],['Lune','Lune','☽'],['Mercure','Mercure','☿'],['Venus','Vénus','♀'],['Mars','Mars','♂'],['Jupiter','Jupiter','♃'],['Saturne','Saturne','♄'],['Uranus','Uranus','♅'],['Neptune','Neptune','♆'],['Pluton','Pluton','♇']];
const V100_ASPECTS=[{a:0,n:'Conjonction',nature:'neutre'},{a:60,n:'Sextile',nature:'harmonieux'},{a:90,n:'Carré',nature:'tension'},{a:120,n:'Trigone',nature:'harmonieux'},{a:180,n:'Opposition',nature:'tension'}];
function norm(d){return ((Number(d)%360)+360)%360}
function dist(a,b){let d=Math.abs(norm(a)-norm(b));return d>180?360-d:d}
function fmtPos(d){const signs=['Bélier','Taureau','Gémeaux','Cancer','Lion','Vierge','Balance','Scorpion','Sagittaire','Capricorne','Verseau','Poissons'];d=norm(d);const s=Math.floor(d/30),r=d%30,deg=Math.floor(r),min=Math.floor((r-deg)*60);return `${deg}°${String(min).padStart(2,'0')} ${signs[s]}`}
function natalTechnical(){
 if(!window.USER)return null;const u=USER;let cusps={};try{cusps=prevHouseCuspsV80(u.AS,u.MC,u.jd,u.lat,u.lon)}catch(e){}
 const houseOf=d=>{try{return prevHouseNumberFromCuspsV88(d,cusps)||null}catch(e){return null}};
 const positions=V100_PLANETS.map(([k,n,s])=>({key:k,name:n,sym:s,lon:u.pos[k],sign:zodiacSign(u.pos[k]),house:houseOf(u.pos[k])}));
 const points=[...positions.map(x=>({key:x.key,name:x.name,lon:x.lon,type:'planet'})),{key:'AS',name:'Ascendant',lon:u.AS,type:'axis'},{key:'MC',name:'Milieu du Ciel',lon:u.MC,type:'axis'}];
 const aspects=[];for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
  const p1=points[i],p2=points[j],d=dist(p1.lon,p2.lon);let best=null;for(const a of V100_ASPECTS){const e=Math.abs(d-a.a);if(!best||e<best.orb)best={...a,orb:e}}
  const lum=['Soleil','Lune'].includes(p1.key)||['Soleil','Lune'].includes(p2.key),axis=p1.type==='axis'||p2.type==='axis';const maxOrb=axis?4.5:lum?7:5.2;
  if(best.orb<=maxOrb){const exact=Math.max(0,1-best.orb/maxOrb);const importance=Math.min(10,(exact*6)+(lum?1.7:0)+(axis?1.2:0)+((['Soleil','Lune','Mercure','Venus','Mars'].includes(p1.key)&&['Soleil','Lune','Mercure','Venus','Mars'].includes(p2.key))?1:0));aspects.push({...best,p1:p1.name,p2:p2.name,p1key:p1.key,p2key:p2.key,importance})}
 }
 aspects.sort((a,b)=>b.importance-a.importance);
 const signScore={},houseScore={},planetScore={};for(const p of positions){const w=['Soleil','Lune'].includes(p.key)?3:['Mercure','Venus','Mars'].includes(p.key)?2:1;signScore[p.sign]=(signScore[p.sign]||0)+w;if(p.house)houseScore[p.house]=(houseScore[p.house]||0)+w;planetScore[p.key]=(planetScore[p.key]||0)+(p.key==='Soleil'?2:p.key==='Lune'?1.7:0)}
 signScore[zodiacSign(u.AS)]=(signScore[zodiacSign(u.AS)]||0)+3;
 aspects.slice(0,18).forEach(a=>{if(planetScore[a.p1key]!==undefined)planetScore[a.p1key]+=a.importance/3;if(planetScore[a.p2key]!==undefined)planetScore[a.p2key]+=a.importance/3});
 const top=(o)=>Object.entries(o).sort((a,b)=>b[1]-a[1])[0]?.[0]||'—';
 return {positions,cusps,aspects,dominantSign:top(signScore),dominantHouse:top(houseScore),dominantPlanet:({Soleil:'Soleil',Lune:'Lune',Mercure:'Mercure',Venus:'Vénus',Mars:'Mars',Jupiter:'Jupiter',Saturne:'Saturne',Uranus:'Uranus',Neptune:'Neptune',Pluton:'Pluton'})[top(planetScore)]||'—'};
}
function natalFingerprint(){if(!USER)return '';return [USER.prenom,USER.dateISO,USER.heure,USER.lat,USER.lon,USER.tz,'v100-long'].join('|')}
function hashString(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)}
function natalCacheKey(){return 'astro_paquita_natal_v100_'+hashString(natalFingerprint())}
function getNatalCache(){try{const x=JSON.parse(localStorage.getItem(natalCacheKey())||'null');return x&&x.fingerprint===natalFingerprint()?x:null}catch(e){return null}}
function setNatalCache(text,meta){try{localStorage.setItem(natalCacheKey(),JSON.stringify({fingerprint:natalFingerprint(),text,meta,createdAt:new Date().toISOString()}))}catch(e){}}
function mdInline(s){return esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>')}
function longReportHtml(text){
 const lines=String(text||'').replace(/\r/g,'').split('\n');let html='',inList=false;
 const close=()=>{if(inList){html+='</ul>';inList=false}};
 for(const raw of lines){const l=raw.trim();if(!l){close();continue}if(/^###\s+/.test(l)){close();html+=`<h3 class="ap100-report-h3">${mdInline(l.replace(/^###\s+/,''))}</h3>`;continue}if(/^##\s+/.test(l)){close();html+=`<h2 class="ap100-report-h2">${mdInline(l.replace(/^##\s+/,''))}</h2>`;continue}if(/^#\s+/.test(l)){close();html+=`<h2 class="ap100-report-h2">${mdInline(l.replace(/^#\s+/,''))}</h2>`;continue}if(/^[-•]\s+/.test(l)){if(!inList){html+='<ul class="ap100-report-list">';inList=true}html+=`<li>${mdInline(l.replace(/^[-•]\s+/,''))}</li>`;continue}close();html+=`<p>${mdInline(l)}</p>`}close();return html;
}
function decorateNatal(meta){
 const report=$('#n-rapport');if(!report||!meta)return;let box=$('#ap100-natal-summary');if(box)box.remove();box=document.createElement('div');box.id='ap100-natal-summary';box.className='ap100-natal-summary';box.innerHTML=`<div><span>Planète dominante</span><strong>${esc(meta.dominantPlanet)}</strong></div><div><span>Signe dominant</span><strong>${signSymbol(meta.dominantSign)} ${esc(meta.dominantSign)}</strong></div><div><span>Maison dominante</span><strong>Maison ${esc(meta.dominantHouse)}</strong></div>`;report.parentNode.insertBefore(box,report);
 let actions=$('#ap100-natal-actions');if(actions)actions.remove();actions=document.createElement('div');actions.id='ap100-natal-actions';actions.className='ap100-natal-actions';actions.innerHTML=`<button onclick="genererNatal(true)">↻ Régénérer l’analyse</button><button onclick="exporterPDF('n-res','Portrait natal')">↓ Télécharger en PDF</button>`;report.parentNode.appendChild(actions);
}
function displayNatal(text,meta){const clean=String(text||'').replace(/\[PORTRAIT_COMPLET\]/g,'').trim();$('#n-rapport').innerHTML=longReportHtml(clean);if(typeof afficherTableauPlanetes==='function')afficherTableauPlanetes();$('#n-res-titre').textContent=`Portrait natal de ${USER.prenom}`;$('#n-res-sous').textContent=`${USER.dateRaw} · ${USER.heure} · ${USER.ville} · Domification Placidus`;$('#n-res').style.display='block';decorateNatal(meta);const res=$('#n-res');if(res){res.querySelectorAll(':scope > .btn-retour').forEach(b=>b.style.display='none')}}
function natalPrompt(meta){
 const pos=meta.positions.map(p=>`${p.name} : ${fmtPos(p.lon)} · Maison ${p.house||'non déterminée'}`).join('\n');
 const aspects=meta.aspects.slice(0,28).map((a,i)=>`${i+1}. ${a.p1} ${a.n} ${a.p2} · orbe ${a.orb.toFixed(2)}° · importance indicative ${a.importance.toFixed(1)}/10 · ${a.nature}`).join('\n');
 const ctx=typeof contexteAnalyseUniversel==='function'?contexteAnalyseUniversel(new Date(),false):'';
 return `Données natales calculées de ${USER.prenom}.\nDate : ${USER.dateRaw} · heure : ${USER.heure} · lieu : ${USER.ville}.\nDomification : Placidus.\nAscendant : ${fmtPos(USER.AS)} · Milieu du Ciel : ${fmtPos(USER.MC)}.\nDominantes indicatives calculées par le moteur Astro Paquita : planète ${meta.dominantPlanet}, signe ${meta.dominantSign}, maison ${meta.dominantHouse}.\n\nPOSITIONS PLANÉTAIRES ET MAISONS\n${pos}\n\nASPECTS NATAUX CLASSÉS PAR IMPORTANCE INDICATIVE\n${aspects}\n\n${ctx}\n\nRédige un PORTRAIT NATAL COMPLET, original et profondément personnalisé. La longueur et la richesse doivent correspondre à un véritable dossier astrologique détaillé, pas à une synthèse courte. Tu ne recopies jamais un texte générique de catalogue : tu interprètes les placements puis tu les CROISES entre eux. Lorsqu'une indication en contredit une autre, explique la tension et la façon dont les deux peuvent coexister chez la même personne.\n\nSTRUCTURE OBLIGATOIRE EN MARKDOWN :\n## Votre signature astrologique\nSynthèse d'ouverture de 6 à 10 paragraphes courts. Explique les dominantes sans les présenter comme une vérité scientifique.\n## Votre façon d'aborder la vie et l'image que vous renvoyez\n### Ascendant ${zodiacSign(USER.AS)}\nInterprète l'Ascendant, sa maison symbolique et surtout ses aspects principaux.\n## Votre personnalité profonde et ce qui vous anime\n### Soleil en ${zodiacSign(USER.pos.Soleil)} · Maison ${meta.positions.find(x=>x.key==='Soleil')?.house||'—'}\nInterprète signe + maison + aspects du Soleil, puis synthèse.\n## Votre sensibilité et votre monde émotionnel\n### Lune en ${zodiacSign(USER.pos.Lune)} · Maison ${meta.positions.find(x=>x.key==='Lune')?.house||'—'}\nInterprète signe + maison + aspects de la Lune et croise avec Soleil/Ascendant.\n## Votre façon de penser et de communiquer\n### Mercure en ${zodiacSign(USER.pos.Mercure)} · Maison ${meta.positions.find(x=>x.key==='Mercure')?.house||'—'}\n## Votre vie affective et votre manière d'aimer\n### Vénus en ${zodiacSign(USER.pos.Venus)} · Maison ${meta.positions.find(x=>x.key==='Venus')?.house||'—'}\n## Votre manière d'agir, de désirer et de défendre vos choix\n### Mars en ${zodiacSign(USER.pos.Mars)} · Maison ${meta.positions.find(x=>x.key==='Mars')?.house||'—'}\n## Vos secteurs d'expansion et vos excès possibles\n### Jupiter en ${zodiacSign(USER.pos.Jupiter)} · Maison ${meta.positions.find(x=>x.key==='Jupiter')?.house||'—'}\n## Vos ambitions, vos exigences et vos freins\n### Saturne en ${zodiacSign(USER.pos.Saturne)} · Maison ${meta.positions.find(x=>x.key==='Saturne')?.house||'—'}\n## Votre besoin d'autonomie et d'originalité\n### Uranus en ${zodiacSign(USER.pos.Uranus)} · Maison ${meta.positions.find(x=>x.key==='Uranus')?.house||'—'}\n## Votre imaginaire, vos idéaux et votre sensibilité subtile\n### Neptune en ${zodiacSign(USER.pos.Neptune)} · Maison ${meta.positions.find(x=>x.key==='Neptune')?.house||'—'}\n## Vos ressorts de transformation et d'intensité\n### Pluton en ${zodiacSign(USER.pos.Pluton)} · Maison ${meta.positions.find(x=>x.key==='Pluton')?.house||'—'}\n## Les influences générationnelles\nReste plus bref ici : explique pourquoi Uranus, Neptune et Pluton en signe sont générationnels et ne les surinterprète pas.\n## Les aspects les plus structurants de votre thème\nPrésente 10 à 18 aspects réellement importants, du plus structurant au plus secondaire. Pour chacun : dynamique, manifestation possible, ressource, point de vigilance. Ne répète pas mot pour mot les sections précédentes.\n## Votre synthèse personnelle\nFais une synthèse croisée et nuancée : forces, tensions internes, besoins, manière de progresser, contradictions fécondes. Termine sur ce qui rend ce thème singulier, sans fatalisme.\n\nRÈGLES ABSOLUES :\n- Écris en français naturel, élégant, chaleureux et précis, en tutoyant ${USER.prenom}.\n- Tu PEUX et DOIS nommer signes, planètes, maisons et aspects : c'est un dossier natal complet.\n- N'invente jamais une position, une maison ou un aspect absent des données.\n- Aucun déterminisme : évite « tu seras », « tu es forcément », « cela provoquera ». Parle de tendances, besoins, tensions, possibilités et modes de fonctionnement.\n- Ne transforme jamais un aspect en diagnostic psychologique, médical ou moral.\n- Évite les phrases insultantes ou catégoriques (« égoïste », « infidèle », « manipulateur », etc.). Décris la dynamique concrète et ses deux versants.\n- Adapte les exemples à l'âge et à la situation actuelle sans réduire le thème à la famille, au couple ou au travail.\n- Ne remplis pas avec des généralités. Chaque section doit citer les éléments du thème qui justifient l'analyse.\n- Longueur cible : environ 4 500 à 6 500 mots. Chaque grande section doit être substantielle mais lisible, avec des paragraphes courts.
- À la toute fin, après la synthèse personnelle, écris exactement sur une ligne : [PORTRAIT_COMPLET].`;
}
function natalIsComplete(text){
 const t=String(text||'').toLowerCase().replace(/[’‘]/g,"'");
 if(t.includes('[portrait_complet]'))return true;
 const required=[
  'vos ambitions, vos exigences et vos freins',
  "votre besoin d'autonomie et d'originalité",
  'votre imaginaire, vos idéaux et votre sensibilité subtile',
  "vos ressorts de transformation et d'intensité",
  'les aspects les plus structurants de votre thème',
  'votre synthèse personnelle'
 ];
 return required.every(x=>t.includes(x));
}
async function natalContinueUntilComplete(text,meta,pb,pl){
 let full=String(text||'').trim();
 for(let part=1;part<=4&&!natalIsComplete(full);part++){
  if(pb)pb.style.width=(55+part*9)+'%';
  if(pl)pl.textContent=`Le portrait est long : finalisation automatique ${part}/4…`;
  const cont=`Le portrait natal ci-dessous a été interrompu avant sa fin. Continue exactement là où il s'arrête. Ne recommence aucune section déjà rédigée et ne résume pas ce qui précède. Termine TOUTES les sections encore manquantes de la structure demandée, notamment Saturne, Uranus, Neptune, Pluton, influences générationnelles, aspects structurants et synthèse personnelle si elles ne sont pas encore présentes. Garde le même niveau de détail et le même ton. À la toute fin, écris exactement [PORTRAIT_COMPLET].`;
  const data=await window.appelerClaude({
   feature:'portrait',
   featureContext:{label:'Portrait natal complet — continuation',engine:'V110.1-completion-guard',profile_key:activeProfileKey(),continuation:true,part},
   model:'claude-sonnet-4-6',max_tokens:8000,
   system:'Tu complètes un dossier natal déjà commencé. Tu respectes strictement les données natales calculées et la structure imposée. Tu ne répètes pas les sections déjà écrites.',
   messages:[{role:'user',content:natalPrompt(meta)},{role:'assistant',content:full},{role:'user',content:cont}]
  });
  const more=(typeof texteClaude==='function'?texteClaude(data):data?.content?.[0]?.text||'').trim();
  if(!more)break;
  full=(full+'\n\n'+more).trim();
 }
 return full;
}
window.genererNatal=async function(force=false){
 if(!window.USER)return;
 const err=$('#n-err');if(err)err.style.display='none';
 const btn=$('#n-btn');if(btn)btn.disabled=true;
 const pw=$('#n-pw'),pb=$('#n-pb'),pl=$('#n-pl');
 if(pw)pw.style.display='block';if(pb)pb.style.width='20%';if(pl)pl.textContent='Calcul complet du thème natal…';
 const meta=natalTechnical();
 const cached=!force?getNatalCache():null;
 try{
  let text=cached?.text||'';
  if(cached&&natalIsComplete(text)){
   displayNatal(text,cached.meta||meta);if(pb)pb.style.width='100%';if(pl)pl.textContent='Portrait complet chargé';setTimeout(()=>{if(pw)pw.style.display='none'},450);if(btn)btn.disabled=false;return;
  }
  if(!text){
   if(pb)pb.style.width='45%';if(pl)pl.textContent='Paquita croise vos placements, maisons et aspects…';
   const data=await window.appelerClaude({feature:'portrait',featureContext:{label:'Portrait natal complet',engine:'V110.1-completion-guard',profile_key:activeProfileKey()},model:'claude-sonnet-4-6',max_tokens:8000,system:'Tu es un astrologue expérimenté chargé de produire un dossier natal complet. Tu interprètes uniquement les données calculées fournies, tu les croises entre elles, tu expliques les contradictions internes avec nuance et tu refuses le fatalisme. Tu n’utilises aucun texte préfabriqué ni catalogue générique. Le rapport doit être riche, structuré et original.',messages:[{role:'user',content:natalPrompt(meta)}]});
   text=(typeof texteClaude==='function'?texteClaude(data):data?.content?.[0]?.text||'').trim();
   if(!text)throw new Error('Réponse vide');
  }else{
   if(pl)pl.textContent='Le portrait enregistré est incomplet : reprise automatique…';
   if(pb)pb.style.width='52%';
  }
  if(!natalIsComplete(text))text=await natalContinueUntilComplete(text,meta,pb,pl);
  if(!natalIsComplete(text))throw new Error('Le portrait est encore incomplet après les reprises automatiques. Réessayez dans quelques instants.');
  setNatalCache(text,meta);displayNatal(text,meta);
 }catch(e){if(typeof affErr==='function')affErr('n-err','Erreur API : '+(typeof messageErreurApiIOS==='function'?messageErreurApiIOS(e):e.message));}
 if(pb)pb.style.width='100%';if(pl)pl.textContent='Portrait complet terminé';setTimeout(()=>{if(pw)pw.style.display='none'},700);if(btn)btn.disabled=false;
};

/* ---------- Réponses IA complètes : aucune coupure silencieuse ---------- */
function installClaudeWrapper(){
 if(V100.baseClaude||typeof window.appelerClaude!=='function')return;V100.baseClaude=window.appelerClaude;
 window.appelerClaude=async function(opts){
  const o={...(opts||{})};const f=String(o.feature||'');
  if(f==='portrait')o.max_tokens=Math.max(Number(o.max_tokens)||0,8000);
  if(f==='forecast_today')o.max_tokens=Math.max(Number(o.max_tokens)||0,2400);
  if(f==='forecast_future'){
   const days=Number(o.featureContext?.days)||30;o.max_tokens=Math.max(Number(o.max_tokens)||0,days>=365?4300:days>=90?3600:days>=30?3200:2800);
  }
  let data=await V100.baseClaude(o);
  const mayContinue=['portrait','forecast_today','forecast_future','synastry','relationship_forecast'].includes(f);
  if(mayContinue&&data&&data.stop_reason==='max_tokens'){
   const first=typeof texteClaude==='function'?texteClaude(data):data?.content?.[0]?.text||'';
   const messages=[...(o.messages||[]),{role:'assistant',content:first},{role:'user',content:'La réponse précédente a été interrompue par la limite de longueur. Continue exactement là où elle s’est arrêtée, sans recommencer, sans résumer ce qui précède, et termine proprement toutes les sections prévues.'}];
   const second=await V100.baseClaude({...o,max_tokens:f==='portrait'?3500:1800,messages,featureContext:{...(o.featureContext||{}),continuation:true}});
   const more=typeof texteClaude==='function'?texteClaude(second):second?.content?.[0]?.text||'';
   if(more){data={...data,content:[{type:'text',text:(first+'\n'+more).trim()}],stop_reason:second?.stop_reason||'end_turn',astro_continued:true}}
  }
  return data;
 };
}

/* ---------- Legacy hooks ---------- */
function installHooks(){
 if(typeof window.irVersModule==='function'&&!window.__ap100_oldIrVersModule){window.__ap100_oldIrVersModule=window.irVersModule;window.irVersModule=function(id){if(['question','timeline','journal'].includes(id))return v100Navigate('future');hideCustomPages();setActiveNav(id==='natal'?'natal':id==='synastrie'?'relations':'future');return window.__ap100_oldIrVersModule(id)}}
 if(typeof window.retourAccueil==='function'&&!window.__ap100_oldRetourAccueil){window.__ap100_oldRetourAccueil=window.retourAccueil;window.retourAccueil=function(){try{window.__ap100_oldRetourAccueil()}catch(e){}showPage('home');renderHome()}}
 if(typeof window.v37ChangerProfil==='function'&&!window.__ap100_oldChangeProfile){window.__ap100_oldChangeProfile=window.v37ChangerProfil;window.v37ChangerProfil=function(k){const r=window.__ap100_oldChangeProfile(k);setTimeout(renderAll,60);return r}}
}
function removeLegacy(){['mod-question','mod-timeline','mod-journal','ap-v30-tools','ap-notification-badge','ap-dashboard'].forEach(id=>{const e=document.getElementById(id);if(e)e.remove()});$$('.ap-premium-showcase,.ap-extra-tabs,.ap-lang-fixed,.ap-version-chip').forEach(e=>e.remove());$$('button').forEach(b=>{const oc=String(b.getAttribute('onclick')||'');if(/question|timeline|journal/.test(oc)&&!/v100/.test(oc))b.style.display='none'})}

function init(){
 if($('#ap100-shell'))return;document.body.insertAdjacentHTML('afterbegin',shellHtml());
 const main=$('.ap100-main');const saisie=$('#section-saisie'),modules=$('#section-modules');if(main){if(saisie)main.appendChild(saisie);if(modules)main.appendChild(modules);}
 installClaudeWrapper();installHooks();removeLegacy();enhanceFutureTools();ensureActiveUser();renderAll();showPage('home');
 const langEl=$('#ap100-lang');if(langEl)langEl.value=lang();
 // Revalider après les installations historiques asynchrones.
 setTimeout(()=>{removeLegacy();installClaudeWrapper();installHooks();enhanceFutureTools();ensureActiveUser();renderAll()},450);
 setTimeout(()=>{removeLegacy();ensureActiveUser();renderAll()},1600);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

