# Game Timer

Compte à rebours des sorties de jeux vidéo, console par console, sur les seules machines d'Antoni (par défaut Switch 2,
Xbox Series X|S et PC), avec un message Discord à 5 h 30, heure de Paris, quand une sortie approche ou change de date.

## État actuel

**Socle en ligne (PR 1) ; la recherche (PR 2) est écrite, pas encore fusionnée.** Le champ de recherche interroge le Worker
`game-timer-proxy` (relais IGDB), les suggestions s'ajoutent à la liste (gt_v1), un jeu hors de tes machines demande un choix
avant d'être ajouté, les machines et l'adresse du relais se règlent dans Réglages. Le Worker, la normalisation IGDB, les dates
et le compteur, la liste et les réglages ont leurs tests ; la page a été essayée en local avec un relais simulé. **Jamais
essayé contre le vrai IGDB** : les secrets Twitch n'existent pas encore, et le Worker n'est pas déployé. Pas encore de
compteurs à l'écran, de grille, de fiche ni de Discord.

Prévu par la spec : une PWA sur GitHub Pages (`antoniman31.github.io/Game_Timer/`, React 19 et Vite), un Worker Cloudflare
`game-timer-proxy` qui interroge IGDB (RAWG en repli) et envoie les messages Discord par son cron.

## Où lire la suite

- `tasks/spec.md` : ce que l'app fera, et ce qu'elle ne fera pas.
- `tasks/plan.md` : les tâches T0 à T10 et leur découpage en six PR.
- `RESTE-A-FAIRE.md` : par quoi reprendre.
- `JOURNAL.md` : l'histoire du dépôt.
- `CLAUDE.md` : les règles de travail.
