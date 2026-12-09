# Reste à faire

## Par quoi reprendre

1. **Antoni relit la PR 1** (le socle, T0), la passe de brouillon à prête et donne son « go » pour la fusion.
2. **Activer GitHub Pages** (Settings > Pages > Source : GitHub Actions), sinon le déploiement échoue après la fusion.
   Puis vérifier sur le S26 et le PC : installation de la PWA, thème qui suit l'appareil, démarrage hors ligne, bouton
   AM.31 (double appui).
3. **Le contrôle d'interface** (`verif:ui` : tactile, contraste, focus, deux thèmes) et son job CI « Interface » : il demande
   Playwright comme dépendance, donc l'accord d'Antoni. En attendant, les mesures de la PR 1 ont été faites à la main.
4. Puis les PR 2 à 6 du plan, dans l'ordre : recherche, liste, grille et fiche, Discord, mise en service.

## Questions ouvertes (spec)

- IGDB expose-t-il une date d'annonce fiable ? À vérifier dans la doc avant T2 ; sinon, la barre de la grille se cale sur
  les 30 derniers jours avant la sortie.
- Les identifiants IGDB exacts de Switch 2, Xbox Series X|S et PC, et ce que l'API renvoie pour Steam et Epic.

## À faire par Antoni

- Avant la PR 2 : une application Twitch (dev.twitch.tv), ses secrets dans le Worker, `CLOUDFLARE_API_TOKEN` dans les
  secrets GitHub du dépôt.
- Avant la PR 5 : un webhook Discord dans un salon à part, en secret du Worker.

## Plus tard (hors V1)

- Flux calendrier `.ics` des sorties suivies.
- Import de la liste de souhaits Steam.
