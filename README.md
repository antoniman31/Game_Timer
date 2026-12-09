# Game Timer

Compte à rebours des sorties de jeux vidéo, console par console, sur les seules machines d'Antoni (par défaut Switch 2,
Xbox Series X|S et PC), avec un message Discord à 5 h 30, heure de Paris, quand une sortie approche ou change de date.

## État actuel

**Socle, recherche et liste détaillée en ligne (PR 1 à 3) ; la grille, la fiche et l'onglet « Sortis » (PR 4) sont écrits, pas encore
fusionnés.** Bascule liste / grille mémorisée : la grille montre jaquette, pastilles de console, sortie la plus proche avec « +N
consoles » et une barre de progression (30 derniers jours avant la sortie, IGDB ne donnant pas de date d'annonce). Un appui ouvre la
fiche (une ligne par console avec son compteur, frise des 14 prochains jours, du texte au-delà). Un jeu passe dans « Sortis » le
lendemain de sa sortie sur sa dernière machine. Essayé en local avec un relais simulé et une horloge truquée ; **jamais contre le vrai
IGDB** (pas de secrets, Worker non déployé). Pas encore de Discord.

Prévu par la spec : une PWA sur GitHub Pages (`antoniman31.github.io/Game_Timer/`, React 19 et Vite), un Worker Cloudflare
`game-timer-proxy` qui interroge IGDB (RAWG en repli) et envoie les messages Discord par son cron.

## Où lire la suite

- `tasks/spec.md` : ce que l'app fera, et ce qu'elle ne fera pas.
- `tasks/plan.md` : les tâches T0 à T10 et leur découpage en six PR.
- `RESTE-A-FAIRE.md` : par quoi reprendre.
- `JOURNAL.md` : l'histoire du dépôt.
- `CLAUDE.md` : les règles de travail.
