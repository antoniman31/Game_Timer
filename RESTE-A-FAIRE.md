# Reste à faire

## Par quoi reprendre

1. **Antoni relit la PR 5** (Discord : T7, T8, T9), puis la PR 6 (mise en service).
2. **Avant d'essayer pour de vrai** : créer l'application Twitch, saisir `TWITCH_CLIENT_ID` et `TWITCH_CLIENT_SECRET` dans les
   secrets du Worker (`wrangler secret put`), `CLOUDFLARE_API_TOKEN` dans les secrets GitHub (sinon `worker.yml` saute le
   déploiement avec un avertissement), puis coller l'adresse du Worker dans Réglages › Relais. Activer GitHub Pages
   (Settings > Pages > Source : GitHub Actions). Supprimer la branche `socle-pr1`.
3. **Discord** : créer un webhook dans un salon à part, `DISCORD_WEBHOOK_URL` en secret du Worker, générer ton code dans
   Réglages, puis appuyer toi-même sur « Message TEST » (je n'envoie rien dans le salon sans ton accord).
4. **Première vraie recherche** : relever les noms et slugs de plateformes renvoyés (Switch 2, Xbox Series X|S, PC) et corriger
   `plateformes.js` si besoin ; remplacer les réponses fabriquées de `igdb.test.mjs` par des réponses enregistrées ; vérifier
   trois jeux à la main contre leur page IGDB.
5. **Vérifier le cron** : le lendemain d'un déploiement, le message part-il à 5 h 30 ? Simuler un report en changeant une date
   dans la liste copiée. Vérifier la sonnerie du S26 à 5 h 30 en mode Ne pas déranger.
6. **Le contrôle d'interface** (`verif:ui`) et son job CI « Interface » : demandent Playwright, donc l'accord d'Antoni. Les
   mesures ont été faites à la main (zones de 48 px, contraste, débordement, deux thèmes).
7. **Icônes Material Symbols** (règle « Design ») : aucune icône pour l'instant, les boutons sont en texte. À embarquer quand
   un bouton en aura besoin.

- **Contraste des compteurs en clair** : la spec prévoit un trait de contour de 1,5 px sur les chiffres colorés ; il ne se mesure pas
  avec l'outil du dépôt, donc le thème clair utilise des couleurs de palier assombries (4,5:1 mesuré à la main). À valider par
  Antoni sur le S26.
- **Horloge** : « carte visible » est approché par « carte de la liste » (pas d'IntersectionObserver).
- **Champs RAWG** (`platforms`, `tba`, `background_image`) : seul `released` est connu par game-library en production ; la doc RAWG
  est illisible ici. À confirmer sur une vraie réponse, comme les réponses fabriquées de `rawg.test.mjs`.

## Questions ouvertes (spec)

- Tranchées par la doc IGDB (09/12/2026) : pas de date d'annonce, donc barre sur les 30 derniers jours ; pas d'identifiants
  de plateformes dans la doc, reconnaissance par le nom (à confirmer, voir plus haut).
- La sonnerie du S26 à 5 h 30 en mode Ne pas déranger (à vérifier à la mise en service).
- **Écritures KV** : le plan gratuit en autorise 1 000 par jour. La liste n'est déposée qu'après 2 s sans changement, et le cron
  écrit un état par liste et par jour ; à surveiller si l'usage grossit.

## À faire par Antoni

- Voir « Par quoi reprendre », points 2 et 3 (Twitch, Cloudflare, webhook Discord, GitHub Pages).

## Plus tard (hors V1)

- Flux calendrier `.ics` des sorties suivies.
- Import de la liste de souhaits Steam.
