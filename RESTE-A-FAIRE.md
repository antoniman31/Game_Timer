# Reste à faire

## Par quoi reprendre

1. **Mise en service** (T10) : tout le code est fusionné ; il manque tes secrets et tes essais sur appareil réel (points 2 à 5).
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

- **Webhook révoqué** : le plan prévoyait de le signaler dans l'app au prochain dépôt de liste ; ce n'est pas fait (le refus de
  Discord est journalisé, URL masquée, et l'état n'avance pas, mais l'app ne le dit pas).
- **Ordre état / envoi** : le plan écrivait l'état avant l'envoi ; j'écris l'état après un envoi réussi, pour qu'un refus de
  Discord soit réessayé le tour suivant. Contrepartie : si l'écriture KV échoue juste après un envoi réussi, le message peut
  repartir une fois.

## Critères de réussite de la spec

- Recherche < 1 s sur le S26 : à mesurer. Trois dates à comparer à la page IGDB : à faire (réponses jamais vues en vrai).
- Date vague sans compte à rebours ; aucune seconde au-delà de 24 h : testés en local, à revoir sur l'appareil.
- Cron : TEST, un jalon une seule fois, un report simulé, à 5 h 30 : testés contre un Discord simulé, jamais en réel.
- Lint, tests verts ; zones de 48 px et contraste mesurés à la main ; **`verif:ui` absent** (accord Playwright demandé).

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
