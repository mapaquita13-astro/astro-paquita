# Publier Astro Paquita sur Google Play

L'app Android est une « Trusted Web Activity » : elle ouvre le site en plein écran,
sans barre d'adresse. Le site reste la seule version à maintenir.

## Avant de commencer (décisions)
1. **Nom de domaine** (conseillé) : si vous en prenez un, remplacez `host`,
   `iconUrl`, `maskableIconUrl` et `webManifestUrl` dans `twa-manifest.json`.
   L'app est liée au domaine : en changer plus tard oblige à republier.
2. **Paiement** : pour vendre du contenu numérique dans l'app, Google impose en
   principe Google Play Billing. Décider avant la publication.
3. **Compte développeur Google Play** : 25 $ une fois, vérification d'identité.
   Compte personnel récent : test fermé obligatoire (12 testeurs, 14 jours).

## Construire l'app (sur un ordinateur)
Prérequis : Node.js 18+ et Java 17.

    npm install -g @bubblewrap/cli
    cd android
    bubblewrap init --manifest=https://astro-paquita.onrender.com/manifest.json
    # répondre aux questions en reprenant les valeurs de twa-manifest.json
    bubblewrap build

Bubblewrap crée la clé de signature `astro-paquita-upload.keystore`.
**Gardez-la précieusement, hors de GitHub (elle est ignorée par .gitignore) :
sans elle, impossible de publier une mise à jour.**

Fichier à déposer dans la Play Console : `app-release-bundle.aab`.

## Relier l'app au site (sinon la barre d'adresse reste visible)
1. Play Console → votre app → Configuration → Intégrité de l'application →
   copier l'empreinte **SHA-256** du certificat de signature d'application.
2. La coller dans `.well-known/assetlinks.json` à la place de
   `A_REMPLACER_PAR_L_EMPREINTE_SHA256_DONNEE_PAR_LA_PLAY_CONSOLE`.
3. Vérifier : https://astro-paquita.onrender.com/.well-known/assetlinks.json

## Pages déjà prêtes pour la fiche Play Store
- Politique de confidentialité : https://astro-paquita.onrender.com/confidentialite.html
- Suppression de compte : https://astro-paquita.onrender.com/suppression-compte.html

## Fiche Play Store
- Catégorie : Style de vie (ou Divertissement)
- Déclarer : collecte d'e-mail, de données de naissance, achats, analyse d'usage.
- Mentionner que l'astrologie est un divertissement (pas d'avis médical ni financier).
