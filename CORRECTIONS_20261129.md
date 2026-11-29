# Corrections du 29/11/2026

## Supprimé (inutilisé ou à ne pas exposer)
- server.js, db.js : copie du code serveur, n'a rien à faire dans le site public (le vrai backend est dans astro-paquita-backend)
- accueil.png, avenir.png, avenir-raconte.png, portrait.png, previsions.png, profil.png : captures non utilisées (~12,6 Mo)
- ASTRO_PAQUITA_FRONTEND_24_MOIS.zip, refonte-v100.css, sw-v161-preview.js : non référencés

## Ajouté
- sw.js de production : réseau d'abord pour les pages, cache pour les ressources, API jamais en cache, page hors ligne
- offline.html : écran hors connexion
- confidentialite.html : politique de confidentialité (obligatoire Play Store)
- suppression-compte.html : demande de suppression de compte (obligatoire Play Store)
- .well-known/assetlinks.json : liaison app Android (empreinte SHA-256 à remplacer)
- .gitignore
- manifest.json : ajout de "id" et "categories"

## À faire côté backend (dépôt privé)
- Vérifier sur Render que JWT_SECRET et ADMIN_KEY sont définis (sinon valeurs par défaut publiques)
- Livrer le contenu Premium uniquement si le compte est Premium (vérification serveur)
- Ajouter une route de suppression de compte self-service
