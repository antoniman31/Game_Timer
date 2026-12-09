# Game Timer

Compte à rebours des sorties de jeux vidéo, console par console, sur les seules machines d'Antoni (par défaut Switch 2,
Xbox Series X|S et PC), avec un message Discord à 5 h 30, heure de Paris, quand une sortie approche ou change de date.

## État actuel

**Socle et recherche en ligne (PR 1 et 2) ; la liste détaillée (PR 3) est écrite, pas encore fusionnée.** La liste montre une
carte par jeu : jaquette, une ligne par date avec les consoles qui sortent le même jour, compteur à unités progressives (une seule
horloge : une seconde sous 24 h, une minute sinon, arrêtée onglet caché), tuiles sur la sortie la plus proche, liseré de console,
retrait avec annulation de 5 s. Tri (sortie proche, titre, ajout), filtre par console, région prioritaire, clé RAWG avec « Tester »
et repli RAWG (date globale marquée « source RAWG ») se règlent dans l'appli. Le tout a ses tests et a été essayé en local avec un
relais et un RAWG simulés et une horloge truquée. **Jamais essayé contre le vrai IGDB ni le vrai RAWG** : pas de secrets, Worker non
déployé. Pas encore de grille, de fiche, d'onglet « Sortis » ni de Discord.

Prévu par la spec : une PWA sur GitHub Pages (`antoniman31.github.io/Game_Timer/`, React 19 et Vite), un Worker Cloudflare
`game-timer-proxy` qui interroge IGDB (RAWG en repli) et envoie les messages Discord par son cron.

## Où lire la suite

- `tasks/spec.md` : ce que l'app fera, et ce qu'elle ne fera pas.
- `tasks/plan.md` : les tâches T0 à T10 et leur découpage en six PR.
- `RESTE-A-FAIRE.md` : par quoi reprendre.
- `JOURNAL.md` : l'histoire du dépôt.
- `CLAUDE.md` : les règles de travail.
