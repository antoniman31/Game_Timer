# Journal

L'histoire du dépôt : chaque lot s'ajoute en fin de fichier, sous `### Titre — jj/mm/aaaa`.

### Spec et plan — 21/11/2026

Spec (`tasks/spec.md`) et plan (`tasks/plan.md`) écrits avec Antoni, chaque point tranché par questions ; rien n'est codé
avant son « ok » sur les deux.

### Règles et fichiers de suivi — 21/11/2026

`CLAUDE.md` créé avec le bloc commun à tous les dépôts d'Antoni, recopié mot pour mot, et des règles propres tirées de la
spec. `README.md`, `JOURNAL.md` et `RESTE-A-FAIRE.md` créés. C'est la partie « règles et suivi » de la tâche T0 du plan ;
le reste de T0 (code du socle, CI, `LICENSE`) n'est pas commencé.

### Règles communes : « Proposer d'abord » reformulée — 21/11/2026

Formulation d'Antoni : un plan détaillé (étapes, fichiers touchés, approche) et des suggestions d'amélioration avant tout changement, puis l'« ok » ; pour une fonctionnalité ou un design, proposer sans coder, avec questions et visuel (maquette HTML sans canvas ou schéma ASCII). Le bloc est identique dans tous les dépôts et dans le skill `regles-communes-depots`.

### Spec et plan validés — 21/11/2026

Antoni a validé la spec et le plan. Conséquence de la règle « Versions et API » du bloc commun : le plan impose de relever
dans la doc officielle les versions des outils (T0) et les API de Cloudflare KV (T7), de Discord (T8) et des cron triggers
(T9), en plus de celle d'IGDB (T2) ; aucun numéro de version écrit de mémoire. `main` créée à partir de la branche de
session ; Antoni la met en branche par défaut.

### Règles communes mises à jour — 21/11/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 98885d3), par la propagation automatique.

### Règles communes mises à jour — 21/11/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 400626b), par la propagation automatique.

### Règles communes mises à jour — 21/11/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 2005adb), par la propagation automatique.

### Règles communes mises à jour — 25/11/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 864f26d), par la propagation automatique.

### Règles communes mises à jour — 25/11/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 8e4cde6), par la propagation automatique.

### Règles communes mises à jour — 03/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 456a10f), par la propagation automatique.

### Règles communes mises à jour — 03/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 563dd74), par la propagation automatique.

### Règles communes mises à jour — 03/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 3b64bd5), par la propagation automatique.

### Règles communes mises à jour — 03/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 654227d), par la propagation automatique.

### Le socle, PR 1 (T0) — 09/12/2026

Premier code du dépôt, sur le modèle de game-library. Choisis avec Antoni : cinq dépendances seulement (react, react-dom,
vite, @vitejs/plugin-react, oxlint), service worker écrit à la main plutôt que vite-plugin-pwa, signature AM.31 reprise de
game-library. JetBrains Mono est embarquée depuis gta6-backend (aucun appel à un serveur tiers). Le blanc sur l'accent
sombre ne donnait que 3,7:1 : le texte des boutons actifs est donc sombre dans le thème sombre. Mesuré en local sur un
écran de 412 px : zones tactiles de 48 px, pire contraste 4,96:1 (sombre) et 5,53:1 (clair), aucun débordement, aucune
erreur console, page rechargée hors ligne. Le test de `theme.js` a été vu échouer sur une version cassée. Pas de `verif:ui`
ni de job « Interface » : Playwright est une dépendance de plus, à demander. Erreur corrigée en route : j'avais annoncé
oxlint 2.0.0 à Antoni, la version courante est 1.97.0 (2.0.0 est celle de vite-plugin-pwa).

