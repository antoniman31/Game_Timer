# Game Timer

Compte à rebours des sorties de jeux vidéo, console par console, sur les seules machines d'Antoni (par défaut Switch 2,
Xbox Series X|S et PC), avec un message Discord à 5 h 30, heure de Paris, quand une sortie approche ou change de date.

## État actuel

**Le socle (PR 1) est écrit, pas encore fusionné ni en ligne.** Une page vide avec les Réglages : choix du thème
(Système, Clair, Sombre, qui suit l'appareil), signature AM.31 avec version et date du build, JetBrains Mono embarquée,
manifeste PWA et service worker écrit à la main pour démarrer hors ligne. Lint, tests unitaires (`theme.js`, `mention.js`)
et build passent en local. Rien n'a été vu sur un appareil réel. Pas de recherche, pas de Worker, pas de Discord.

Prévu par la spec : une PWA sur GitHub Pages (`antoniman31.github.io/Game_Timer/`, React 19 et Vite), un Worker Cloudflare
`game-timer-proxy` qui interroge IGDB (RAWG en repli) et envoie les messages Discord par son cron.

## Où lire la suite

- `tasks/spec.md` : ce que l'app fera, et ce qu'elle ne fera pas.
- `tasks/plan.md` : les tâches T0 à T10 et leur découpage en six PR.
- `RESTE-A-FAIRE.md` : par quoi reprendre.
- `JOURNAL.md` : l'histoire du dépôt.
- `CLAUDE.md` : les règles de travail.
