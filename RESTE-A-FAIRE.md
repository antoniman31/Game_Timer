# Reste à faire

## Par quoi reprendre

1. **Antoni relit la PR 3** (liste détaillée, tri et filtre, réglages et repli RAWG : T4, T5, T6).
2. **Avant d'essayer pour de vrai** : créer l'application Twitch, saisir `TWITCH_CLIENT_ID` et `TWITCH_CLIENT_SECRET` dans les
   secrets du Worker (`wrangler secret put`), `CLOUDFLARE_API_TOKEN` dans les secrets GitHub (sinon `worker.yml` saute le
   déploiement avec un avertissement), puis coller l'adresse du Worker dans Réglages › Relais. Activer GitHub Pages.
3. **Première vraie recherche** : relever les noms et slugs de plateformes renvoyés (Switch 2, Xbox Series X|S, PC) et corriger
   `plateformes.js` si besoin ; remplacer les réponses fabriquées de `igdb.test.mjs` par des réponses enregistrées ; vérifier
   trois jeux à la main contre leur page IGDB.
4. **Le contrôle d'interface** (`verif:ui`) et son job CI « Interface » : demandent Playwright, donc l'accord d'Antoni. Les
   mesures de la PR 2 ont été faites à la main (zones de 48 px, contraste, débordement, deux thèmes).
5. **Icônes Material Symbols** (règle « Design ») : aucune icône pour l'instant, les boutons sont en texte. À embarquer quand
   un bouton en aura besoin.
6. Puis les PR 3 à 6 du plan : liste détaillée et compteurs, grille et fiche, Discord, mise en service.

- **Contraste des compteurs en clair** : la spec prévoit un trait de contour de 1,5 px sur les chiffres colorés ; il ne se mesure pas
  avec l'outil du dépôt, donc le thème clair utilise des couleurs de palier assombries (4,5:1 mesuré à la main). À valider par
  Antoni sur le S26.
- **Horloge** : « carte visible » est approché par « carte de la liste » (pas d'IntersectionObserver).
- **Champs RAWG** (`platforms`, `tba`, `background_image`) : seul `released` est connu par game-library en production ; la doc RAWG
  est illisible ici. À confirmer sur une vraie réponse, comme les réponses fabriquées de `rawg.test.mjs`.

## Questions ouvertes (spec)

- Tranchées par la doc IGDB (09/12/2026) : pas de date d'annonce, donc barre sur les 30 derniers jours ; pas d'identifiants
  de plateformes dans la doc, reconnaissance par le nom (à confirmer, voir plus haut).
- La sonnerie du S26 à 5 h 30 en mode Ne pas déranger (avant la PR 5).

## À faire par Antoni

- Avant la PR 2 : une application Twitch (dev.twitch.tv), ses secrets dans le Worker, `CLOUDFLARE_API_TOKEN` dans les
  secrets GitHub du dépôt.
- Avant la PR 5 : un webhook Discord dans un salon à part, en secret du Worker.

## Plus tard (hors V1)

- Flux calendrier `.ics` des sorties suivies.
- Import de la liste de souhaits Steam.
