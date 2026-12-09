# Game Timer

Compte à rebours des sorties de jeux vidéo, console par console, sur les seules machines d'Antoni (par défaut Switch 2,
Xbox Series X|S et PC), avec un message Discord à 5 h 30, heure de Paris, quand une sortie approche ou change de date.

## État actuel

**Socle, recherche, liste détaillée, grille, fiche et onglet « Sortis » en ligne (PR 1 à 4) ; le message Discord (PR 5) est écrit,
pas encore fusionné.** Le Worker garde une copie de ta liste en KV (clé : l'empreinte de ton code de 26 caractères, généré dans
Réglages), et son cron `30 3` / `30 4 * * *` UTC n'agit qu'à 5 h ou 6 h heure de Paris, une fois par jour : jalons J-30, J-7, J-1 et
Jour J, reports et avances, « Cette semaine » le dimanche, le tout dans un seul message à embeds. Un bouton « Message TEST »
(Réglages) envoie un message marqué TEST. Essayé avec un relais et un Discord simulés ; **jamais contre le vrai IGDB ni le vrai
Discord** (pas de secrets, Worker non déployé).

Prévu par la spec : une PWA sur GitHub Pages (`antoniman31.github.io/Game_Timer/`, React 19 et Vite), un Worker Cloudflare
`game-timer-proxy` qui interroge IGDB (RAWG en repli) et envoie les messages Discord par son cron.

## Où lire la suite

- `tasks/spec.md` : ce que l'app fera, et ce qu'elle ne fera pas.
- `tasks/plan.md` : les tâches T0 à T10 et leur découpage en six PR.
- `RESTE-A-FAIRE.md` : par quoi reprendre.
- `JOURNAL.md` : l'histoire du dépôt.
- `CLAUDE.md` : les règles de travail.
