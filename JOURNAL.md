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

### La recherche, PR 2 (T1 à T3) — 09/12/2026

PR 1 fusionnée sur ton go, la PR 2 repart de `main`. Doc IGDB relue en entier (une première lecture par l'agent de lecture était
tronquée avant Release Date ; relue à la main) : `date_format` 0 à 7, régions 1 à 10, URL de jaquette `t_cover_big`, 4 requêtes par
seconde et 8 ouvertes en même temps ; pas de date d'annonce ; aucun identifiant de plateforme (seul « 48 = PS4 » en exemple). Les
plateformes sont donc reconnues par leur nom, à confirmer sur une vraie réponse. Les jours viennent de `y`, `m`, `d`, pas de
l'horodatage à minuit UTC. Le Worker construit lui-même le corps IGDB (texte borné à 80 caractères, guillemets, antislash,
point-virgule et caractères de contrôle retirés ; 1 à 50 identifiants entiers), refuse toute origine hors GitHub Pages et
localhost, garde le jeton Twitch en KV et le renouvelle une seule fois sur un 401. Le KV se crée au premier déploiement (Wrangler,
« Automatic provisioning »). `worker.yml` lance `wrangler@4.172.1` par npx, sans dépendance ajoutée, et saute le déploiement
tant que `CLOUDFLARE_API_TOKEN` manque. L'adresse du relais se règle dans Réglages (`gt_relais`), pas dans le code. Les tests ont
été vus échouer sur des versions cassées (origine, antislash, doublon, hors machines, annulation, adresse du relais, paliers du
compteur). Les réponses IGDB des tests sont fabriquées d'après la doc, pas enregistrées. Essai local avec un relais simulé, 412 px,
deux thèmes : zones de 48 px, pire contraste 4,88:1 (pastille Switch 2), aucun débordement. Erreur de mon côté en route : un
SHA d'action écrit de mémoire, remplacé avant tout commit par celui de game-library ; et un premier push sur une branche
`socle-pr1` que la session n'impose pas (sa suppression distante a été refusée, à retirer à la main).

### La liste détaillée, PR 3 (T4 à T6) — 09/12/2026

PR 2 fusionnée sur ton go, la PR 3 repart de `main`. Lignes d'un jeu groupées par date (deux consoles le même jour partagent la
ligne), tri « sortie proche » (exacte à venir, puis vague, puis TBD, puis sorti), filtre par console, région prioritaire, retrait
avec annulation de 5 s qui remet le jeu à sa place. L'unicité d'un jeu se juge sur la source ET l'identifiant (un jeu RAWG et un jeu
IGDB peuvent avoir le même numéro). Une seule horloge, recalculée à chaque tic : elle passe à la seconde dès qu'une sortie entre
sous 24 h, et s'arrête onglet caché. Palier en clair : les couleurs de la spec (#8488e7, #be82cf, #f87db7) ne tenaient pas 4,5:1 sur
blanc, j'ai assombri ces trois couleurs plutôt que de mesurer un trait de contour que l'outil ne sait pas évaluer ; en sombre, les
couleurs de la spec sont gardées (5,4:1 au pire). La clé RAWG se saisit dans l'appli (`gt_keys`), n'est jamais écrite dans le dépôt,
et l'appel part directement du navigateur comme dans game-library. Les tuiles débordaient de la colonne de texte à 412 px : elles
prennent maintenant toute la largeur de la carte. Essai local, 412 px, deux thèmes, horloge truquée : aucune seconde ne défile au-delà
de 24 h, zones de 48 px, pire contraste 4,64:1, aucun débordement. Tests vus échouer sur des versions cassées (tri, groupement,
annulation, TBD RAWG, clé RAWG, décomposition des tuiles).

### Grille, fiche et onglet « Sortis », PR 4 (T5b à T5d) — 09/12/2026

PR 3 fusionnée sur ton go, la PR 4 repart de `main`. La grille est un bouton par carte (zone entière tactile) ; la fiche est un
`<dialog>` natif, donc le focus y reste et Échap la ferme ; elle porte aussi « Retirer de ma liste », la grille n'ayant pas de bouton
de retrait. La barre de progression part de la date d'annonce si elle existe et précède la sortie, sinon de 30 jours civils avant :
c'est le cas courant puisqu'IGDB n'en donne pas. Un jeu passe en « Sortis » dès minuit Paris le lendemain de sa sortie, et seulement
si TOUTES ses consoles affichées ont une date exacte passée (une date vague ou TBD le garde à venir) ; un jeu suivi hors de tes
machines compte toutes ses consoles. Les jours de la frise s'ajoutent en jours civils, pas en millisecondes. Essai local, 412 px,
deux thèmes, horloge truquée : grille mémorisée après rechargement, barres à 98 % et 38 % pour 12 h et 18 jours, frise de 14 cases
avec le jour cerclé, texte seul au-delà de 14 jours, Échap, retrait depuis la fiche, zones de 48 px, pire contraste 4,88:1, aucun
débordement. Tests vus échouer sur des versions cassées (lendemain de sortie, date vague, annonce invalide, ajout de jours).


### Discord : liste en KV, message, cron, PR 5 (T7 à T9) — 09/12/2026

PR 4 fusionnée sur ton go. Le Worker reçoit ta liste (`PUT /liste`, code dans l'en-tête `X-Code-Liste`, jamais dans l'URL) et la
garde sous l'empreinte SHA-256 du code ; elle est revalidée à l'arrivée (entrées invalides écartées, 500 jeux et 400 ko au plus).
Les messages sont construits par des fonctions pures (`worker/discord.js`, l'heure toujours passée en argument) : un jalon n'est
annoncé qu'une fois, un report ou une avance seulement si l'ancienne date était exacte (vague → exacte n'est pas un changement), les
événements d'un même jeu, type et jour sont groupés, tout tient dans un message de 10 embeds au plus avec une carte « … et N autres »,
`allowed_mentions` vide. Le cron tourne à 03:30 et 04:30 UTC et n'agit que si l'heure de Paris est 5 ou 6 et que rien n'est parti
ce jour-là : l'été et l'hiver tombent donc tous deux sur 5 h 30 ou 6 h 30. L'état n'est écrit qu'après un envoi réussi (un refus de
Discord se réessaie au tour suivant) ; l'URL du webhook n'est jamais journalisée ni renvoyée. Côté appli, le code se génère (26
caractères de Crockford via `crypto.getRandomValues`) et reste dans `gt_code` ; la liste est déposée 2 s après le dernier
changement, un échec s'affiche dans Réglages. « Message TEST » (une fois par minute) est déclenché par toi seul. Essai local, 412 px,
deux thèmes, relais simulé : dépôt envoyé avec l'en-tête, aucune zone sous 48 px, aucun débordement. Contrôles cassés exprès : jalon
J-1 retiré, heure 6 retirée, garde « une fois par jour » retirée, couleur changée, mentions autorisées : chacun fait échouer un test
(deux d'entre eux n'en avaient aucun, tests ajoutés). Rien n'a tourné contre le vrai Discord ni le vrai IGDB.

### Mise en service, PR 6 (T10) — 09/12/2026

PR 5 fusionnée sur ton go. Cette PR ne touche que de la documentation : les tâches T0 à T9 sont cochées dans le plan (les points
d'étape et T10 restent ouverts), README et RESTE-A-FAIRE disent l'état exact, avec les critères de réussite de la spec un par un et
ce qui n'a tourné que contre un relais simulé. T10 lui-même (cron en réel, report simulé dans le KV) ne peut pas être fait d'ici :
il faut ton application Twitch, tes secrets Cloudflare et le webhook Discord. Deux écarts au plan sont notés : le webhook révoqué
n'est pas signalé dans l'app, et l'état du cron s'écrit après l'envoi, pas avant.

### Navigation en trois vues — 09/12/2026

Les Réglages étaient empilés sous la liste, dans le même défilement : trop long dès qu'on y met le relais et le code Discord. Sur le
modèle de `Bricks_List` (navigation) et `game-library` (Réglages en cartes), une barre de navigation en bas sur téléphone et un rail
à gauche dès 600 px donne trois vues : À venir (recherche, filtres, liste ou grille), Sortis, Réglages (sept cartes, toutes ouvertes).
Les trois boutons font 64 px (barre) ou 72 px (rail) de haut, `aria-current` marque la vue ; les icônes sont des Material Symbols
arrondis (schedule, check_circle, settings) copiés dans `Icone.jsx`, sans requête réseau. Le message d'erreur est passé au niveau de
l'appli : une écriture qui échoue depuis la liste ne restait visible que dans Réglages. La barre d'annulation d'un retrait remonte
au-dessus de la barre de navigation. Essai local, 412 px (sombre, clair) et 900 px : contraste des libellés 5,51:1 au pire en sombre
et 5,53:1 en clair, pastille active 5,27:1 et 5,68:1, aucune zone sous 48 px, aucun débordement, aucune erreur console.

### Webhook Discord révoqué signalé dans l'appli — 09/12/2026

Le plan prévoyait de signaler un webhook révoqué au prochain dépôt de liste ; la PR 5 ne le faisait pas. Quand Discord répond 401,
403 ou 404 au cron ou au message TEST, le Worker note `webhook:<empreinte>` = `revoque` (une panne 500 ne compte pas) ; un envoi
réussi l'efface. `PUT /liste` répond maintenant avec `webhook`, et Réglages dit de recréer le webhook et de remplacer le secret
`DISCORD_WEBHOOK_URL`. Aucune route ajoutée. Contrôles cassés exprès : note du cron retirée, 500 compté comme révocation, effacement
retiré, note du message TEST retirée : chacun fait échouer un test.

### Étapes de mise en service précisées — 09/12/2026

GitHub Pages est activé et le déploiement du site passe. `RESTE-A-FAIRE.md` donne maintenant l'ordre exact pour le Worker : le
déploiement ne part seul que si `worker/` change, donc après avoir saisi `CLOUDFLARE_API_TOKEN` il faut le lancer à la main, et les
secrets du Worker se saisissent une fois qu'il existe.

### Esthétique alignée sur les autres dépôts — 09/12/2026

Comparaison avec `Bricks_List`, `game-library`, `gta6-backend` et `Chrono-MCU`. Cinq écarts repris : contour des contrôles dans un jeton
à part (`--bordure-champ`, 4,0:1 sur le fond d'un bouton en sombre, 3,6:1 en clair, seuil 3:1) au lieu du filet décoratif à 1,3:1 ;
sélection tonale (`--accent-conteneur`, texte dessus 10,0:1 en sombre et 10,1:1 en clair) à la place de l'aplat plein, y compris la
pastille de la vue active ; couches d'état au survol (souris seulement) et à l'appui ; en-tête collant à fond plein avec l'icône de
l'appli et la zone sûre du haut ; boutons en pilule. Le texte courant passe à la police du système (rien à embarquer) ; JetBrains
Mono reste pour le titre, les titres de section et les chiffres des compteurs, comme dans gta6-backend. La couleur d'une console
active reste pleine : c'est son identité. Essai local, 412 px, deux thèmes : pire contraste de texte de bouton 10,04:1 et 10,13:1,
pire contour 4,30:1 et 4,02:1 sur le fond du bloc, aucune zone sous 48 px, aucun débordement, en-tête collé en haut après défilement.

### Écran « À venir » : héros, agenda, console, feuilles — 09/12/2026

Maquette validée par Antoni (trois versions), puis codée en une PR. Un héros en haut : la prochaine sortie à date exacte, avec tuiles
(jours, heures, minutes au-delà de 24 h ; heures, minutes, secondes en dessous, ce qui respecte la règle de l'horloge unique), barre
de progression et « Prochain message Discord : J-7, le 14/12 à 5 h 30 » ; on glisse de côté pour les deux suivantes si elles tombent
dans les 30 jours ; le jour J il dit « Sort aujourd'hui » ; sans date exacte il disparaît. Quand il quitte l'écran, une barre fine
« Titre · compteur » se pose sous l'en-tête, en position absolue pour ne pas déplacer la page (sinon l'observateur oscillerait).
Quatre affichages mémorisés : Liste, Grille, Agenda (groupes par jours civils de Paris : 0 à 7, 8 à 30, au-delà, puis date vague et à
annoncer, sans compte à rebours pour ces deux-là ; « Plus tard » replié) et Console (un bouton par machine cochée, « Aussi sur… »
sous un jeu qui sort ailleurs). Dans « Sortis », seuls Liste et Grille existent. La recherche (« + » de l'en-tête) et le tri et filtre
(bouton « Filtres » avec pastille) passent en feuilles du bas ; la fiche montre aussi le prochain message Discord. Logique dans
`src/lib/agenda.js` (15 tests, dont les bornes 7/8 et 30/31, les nuits de changement d'heure et la frontière de 5 h 30 ; quatre
versions cassées exprès ont fait échouer un test, et la limite de trois sorties du héros, que rien ne couvrait, a reçu le sien).
Les tuiles ne vont plus sur la première carte de la liste : le héros les porte. Icônes « + » et « Filtres » : tracés officiels
Material Symbols (arrondi), copiés comme ceux de la navigation. Essai local, 360 / 412 / 900 px, deux thèmes : sélecteur sur une
ligne de 48 px dès 320 px, aucune zone sous 48 px, aucun débordement, pire contraste de texte 4,64:1 en sombre et 4,88:1 en clair,
aucune erreur de console. Rien vu sur un appareil réel.

### Ajout à la main et modification d'une fiche — 09/12/2026

Demande d'Antoni : pouvoir ajouter un jeu sans être connecté au Worker, et modifier ou supprimer une fiche à tout moment, comme dans
`game-library`. Rien n'y était copiable tel quel (styles intégrés, autre modèle) : j'en ai repris les mécanismes (brouillon local,
validation avant écriture, garde-fou « Abandonner les modifications ? », champs déclarés au niveau du module pour que le clavier du
téléphone ne se ferme pas à chaque lettre). Nouvelle source `manuel` (identifiant = heure d'ajout en millisecondes, jaquette en https
facultative) et drapeau `modifie` pour un jeu IGDB dont les dates ont été corrigées. Choix d'Antoni : les jeux manuels reçoivent les
jalons Discord ; corriger les dates d'un jeu IGDB le fige. Worker : le cron ne relit plus un jeu figé chez IGDB, annonce ses jalons
d'après les dates gardées, et ne dit jamais « report » pour lui (une correction d'Antoni n'en est pas un) ; le message TEST les montre
aussi. Appli : `src/lib/edition.js` (brouillon, validation d'une phrase par erreur, jour impossible refusé, année entre 1990 et 2100,
doublon console + région refusé) et `modifierJeu` (garde la place, l'identité et la date d'ajout) ; feuille « À la main » (aussi
proposée quand la recherche échoue), bouton « Modifier » et « Supprimer » dans la fiche, étiquettes « Ajouté à la main » et « Dates
modifiées à la main ». Tests : 14 nouveaux dans `liste`, `edition`, `igdb`, `discord` et le Worker ; vingt et une versions cassées exprès ont
chacune fait échouer un test. Essai local, 360 et 412 px, deux thèmes : aucune zone sous 48 px, aucun débordement, pire contraste 5,51:1,
aucune erreur de console. Rien vu sur un appareil réel ; le Worker n'a pas été redéployé hors CI.

### Compléter la fiche : Wikipédia, Wikidata, RAWG — 09/12/2026

Réemploi des sources de game-library, sans nouvelle dépendance ni route du Worker. `src/lib/fiche.js` (logique pure : fiche bornée à 2000
caractères de description et dix éléments par liste, meilleur article, lecture de Wikipédia, de Wikidata P178/P123/P404/P179 et du détail RAWG),
`src/lib/url.js` (le contrôle d'adresse https, sorti de `liste.js` pour éviter un import circulaire) et trois appels dans `api.js`
(`chercherWikipedia`, `lireWikipedia`, `lireRawg`, avec `origin=*` pour le navigateur et une phrase par erreur, dont la limite de débit).
Un jeu peut avoir `fiche` et `jaquetteUrl` (image choisie, https) ; `pourRelais` les retire avant le dépôt de la liste et le Worker
les retire aussi s'ils arrivent, pour ne pas dépasser les 400 000 caractères de la copie. Le formulaire gagne la section « Compléter la
fiche » et cinq champs (description, développeur, éditeur, modes, série), l'adresse de jaquette existe pour tous les jeux ; la fiche
affiche description et infos avec leur source. Seuls les champs que la source renseigne remplacent la saisie. Tests : 170 au lieu de 151 ;
douze versions cassées exprès ont chacune fait échouer un test. Essai local dans Chromium (360, 412 et 900 px, deux thèmes, faux serveurs
Wikipédia, Wikidata et RAWG) : aucune zone sous 48 px, aucun débordement, pire contraste 4,96:1 (le lien de source), aucune erreur de
console. Les réponses réelles de Wikipédia et de Wikidata n'ont pas été vues (limite de débit côté bac à sable) ; rien vu sur un appareil réel.

### Jaquettes SteamGridDB — 09/12/2026

Deux routes ajoutées au Worker, avec l'accord d'Antoni (« PR A puis B ») : `/sgdb/recherche` (un nom borné, encodé dans le chemin, avec au
moins une lettre ou un chiffre) et `/sgdb/grilles` (un identifiant entier positif), toutes deux en POST, sur des chemins fixes de
`www.steamgriddb.com/api/v2` : aucune adresse du client n'est transmise. La clé est le secret `SGDB_API_KEY`, envoyée en `Authorization`
pour cet appel seulement ; aucune réponse ni message d'erreur ne la contient. `src/lib/sgdb.js` réduit la réponse à `{ id, name }` et
`{ thumb, url }` (https seulement, dix jeux et douze jaquettes au plus), côté Worker puis encore côté appli. Appli : `chercherJaquettes` et
`lireJaquettes` dans `api.js`, bouton « Chercher une jaquette » dans « Compléter la fiche » (visible avec un relais), miniatures en boutons.
Tests : 179 au lieu de 170 ; onze versions cassées exprès (sans Bearer, chemin non encodé, terme sans lettre, identifiant non vérifié, clé dans
un message, http permis, doublons, clé absente, réponse brute, limite de débit…) ont chacune fait échouer un test. Essai local dans Chromium
(360, 412 et 900 px, deux thèmes, relais simulé) : miniatures d'au moins 82 × 122 px, aucun débordement, choix au clavier, aucune erreur de
console. Rien vu chez le vrai SteamGridDB ni sur un appareil réel ; le Worker n'a pas été redéployé hors CI.

### Textes plus courts — 09/12/2026

Audit demandé par Antoni : les textes de l'appli, du Worker et du message Discord de 40 caractères ou plus étaient trop longs. 57 textes
resserrés (37 dans l'appli, 20 dans le Worker et le message TEST), tous en « ce qui s'est passé : le geste » en une phrase. Sur les 37 de
l'appli, de 3 386 à 2 200 caractères (−35 %) ; sur les 20 du Worker, de 1 523 à 1 098 (−28 %). Les textes courts (boutons, libellés, titres de
jalon Discord) n'ont pas été touchés. Dix tests qui vérifient ces phrases ont échoué sur l'ancien texte et passent sur le nouveau ; les autres
textes changés n'ont pas de test dédié. Essai local dans Chromium (360 et 412 px, deux thèmes) : liste vide et recherche sans relais
affichent les nouveaux textes, sans débordement ni erreur de console ; le message de relais invalide n'a pas été vu à l'écran (couvert par son
test). Rien vu sur un appareil réel ; le Worker n'a pas été redéployé hors CI.

### Contrôle d'interface `verif:ui` — 09/12/2026

Playwright ajouté en dépendance de développement (accord d'Antoni), `scripts/verif-ui.mjs` repris de game-library et complété de ce qu'elle n'a pas : contraste de texte à 4,5:1, focus clavier visible sur une tabulation de 30 arrêts dans deux vues, aucune animation en cours quand le système demande de réduire le mouvement. Le script sert lui-même `dist/` sous `/Game_Timer/`, horloge fixée, liste d'exemple à toutes les précisions de date, relais et services simulés ; il parcourt les quatre affichages de « À venir », Sortis, Réglages, les feuilles, la fiche, « Modifier » et « Compléter la fiche », à 360, 412 et 900 px dans les deux thèmes (108 constats au premier passage, trois défauts distincts). Corrigés dans la même PR : libellés des tuiles du compteur à 11 px (passés à 12 px), segments Liste/Grille/Agenda/Console et Chercher/À la main à 4 px l'un de l'autre (8 px), lien de source de la fiche de 19 px de haut (48 px). Chaque contrôle a été vu échouer sur un défaut volontaire dans la feuille de style : contraste, focus, animation malgré le mouvement réduit, cible de 40 px, débordement. Le premier essai du contraste ne voyait rien, car le quadrillage du `<body>` (une image de fond) faisait ignorer tous les textes : corrigé, puis revu échouer. Le job CI « Interface » est sauté sur une PR qui ne touche que des `.md`, tourne toujours sur `main` et bloque le déploiement. Rien vu sur un appareil réel.

### Job Interface sur Ubuntu 24.04 — 09/12/2026

Après la fusion de `verif:ui`, le job « Interface » a échoué sur `main` : `ubuntu-latest` était passé à Ubuntu 26.04, où `playwright install --with-deps` ne trouve plus les paquets de polices (`fonts-unifont`, `fonts-freefont-ttf`…). Ce n'était pas un test instable : la PR avait tourné sur l'ancienne image. Le job est fixé sur `ubuntu-24.04` ; le déploiement, bloqué par ce job, repart avec cette correction.

### Icônes sur les boutons utiles — 09/12/2026

Neuf Material Symbols arrondis ajoutés à `Icone.jsx` (modifier, supprimer, fermer, enregistrer, liste, grille, agenda, console, chercher), copiés de game-library (même source, `@material-symbols/svg-400` 0.49.0) : aucune dépendance, aucune requête. Posés sur les quatre affichages de « À venir » (icône au-dessus du libellé, sinon quatre boutons ne tiennent pas à 360 px), « Chercher » et « À la main » de la feuille d'ajout, « Fermer », « Modifier », « Supprimer » et « Enregistrer ». Les boutons dont le libellé suffit n'ont pas d'icône. Icônes décoratives : le nom accessible reste le libellé. Premier rendu à 360 px : « Agenda » et « Console » touchaient le contour des boutons, libellé ramené à 14 px dans ces segments. `verif:ui` propre aux trois largeurs dans les deux thèmes. Pas de test unitaire (aucune logique) ; un nom d'icône inconnu afficherait un trou sans erreur, noté comme risque. Rien vu sur un appareil réel.

### Bloc « Affichage » repliable — 10/12/2026

Antoni a entouré, sur une capture du S26, la zone Liste / Grille / Agenda / Console / Filtres (deux lignes avant la première carte) et demandé de la mettre « dans un chevron ». Cinq maquettes comparées, retenue : la A. Une ligne « Affichage : Liste » avec un chevron, **repliée par défaut**, et « Filtres » en icône seule sur la même ligne avec sa pastille de compte ; dépliée, elle montre les quatre affichages comme avant. L'état replié ou déplié est mémorisé (`gt_affichage_ouvert`, seule la valeur `1` l'ouvre). Chevron : Material Symbols arrondi `keyboard_arrow_down` (`@material-symbols/svg-400` 0.49.0), pivoté en CSS, immobile quand le système demande de réduire le mouvement. `verif:ui` ouvre le bloc avant de choisir un affichage et capture aussi l'état replié ; propre aux trois largeurs dans les deux thèmes. Deux mutations de la lecture et de l'écriture de la clé ont fait échouer le test ajouté. Rien vu sur un appareil réel.

### Service worker : pages revalidées à chaque ouverture — 10/12/2026

Antoni ne voyait pas la dernière version du site après une actualisation. Le site publié avait bien le dernier commit ; GitHub Pages sert `index.html` avec `cache-control: max-age=600`, et le service worker demandait les pages par un simple `fetch(req)`, que le cache HTTP du navigateur satisfait pendant 10 minutes sans interroger le serveur. Reproduit en local (Chromium, serveur imitant `max-age=600` et ETag, page modifiée entre deux ouvertures) : l'ouverture normale servait l'ancienne page avec 0 requête au serveur ; l'actualisation, elle, récupérait la nouvelle. Correctif : `fetch(req, { cache: 'no-cache' })` pour les pages (revalidation à chaque ouverture, un 304 quasi vide si rien n'a changé). Après correction : l'ouverture sert la nouvelle page avec 1 requête, et le démarrage hors ligne fonctionne toujours (page rendue depuis le cache). Pas de test automatisé : le service worker n'en avait pas, l'essai ci-dessus a été fait à la main. Le correctif atteint le téléphone à la première ouverture qui récupère le nouveau `sw.js`, la suivante en profite. Rien vu sur un appareil réel.

### Sauvegarde de la liste : export et restauration — 10/12/2026

Antoni a demandé un système de sauvegarde. Aujourd'hui la liste n'existe que dans le navigateur de l'appareil ; le relais n'en garde qu'une copie réduite (titres et dates). Choix : un fichier JSON exporté et restauré, sans nouveau service ni route ni changement du Worker ; restauration par fusion ; rappel discret. `src/lib/sauvegarde.js` (logique pure, `sauvegarde.test.mjs`) construit le fichier (format et version, jour de Paris, liste avec fiches, réglages en liste blanche : jamais la clé RAWG, le code ni le relais), le relit comme une entrée non fiable (chaque jeu repasse par `validerEntree`), fusionne (la liste actuelle l'emporte sur un doublon ; `horsMachines` recalculé avec les machines en vigueur) et dit où en est la dernière sauvegarde. Correction par rapport à ce que j'avais annoncé : aucun jeu ne porte de date de modification, « le plus récent l'emporte » n'était donc pas faisable ; c'est la liste actuelle qui gagne. La carte `Sauvegarde.jsx` de Réglages exporte, lit le fichier, montre un aperçu (à ajouter, déjà présents, ignorés) avec un bouton pour sauvegarder l'état actuel d'abord, et n'écrit qu'au clic sur « Appliquer » ; l'écran sans jeu propose « Restaurer une sauvegarde ». Rappel : `gt_derniere_sauvegarde` (jour civil de Paris), avertissement au-delà de 30 jours, choix par défaut. Taille maximale de lecture 10 Mo : le pire cas mesuré (500 jeux dont tous les champs sont au maximum) fait 4,79 Mo. Dix-huit tests, dont neuf défauts volontaires qui ont chacun fait échouer un test ; un test de plus pour la clé mémorisée. `verif:ui` ajoute quatre étapes (aperçu, liste vide, restauration depuis la liste vide, restaurée) ; son premier passage a signalé le champ fichier masqué (13,3 px, sous le plancher de 16 px), réglé par `input[type='file'] { font-size: 1rem }` plutôt qu'en assouplissant le contrôle. Deux icônes Material Symbols (`download`, `upload`) copiées de `@material-symbols/svg-400` 0.49.0. Rien n'a tourné sur un appareil réel : le téléchargement depuis la PWA installée et le sélecteur de fichiers Android restent à vérifier.

### Message de liste abîmée corrigé — 10/12/2026

Le message de `lireListe` pour un `gt_v1` abîmé disait « exporte-la ou vide-la dans Réglages » : l'export part de la liste affichée (vide dans ce cas) et « vider » n'existe pas. Le texte abîmé reste en place tant que rien n'est écrit, et le premier ajout l'écrase. Nouveau texte : « Liste abîmée, non chargée : ajouter un jeu l'écrasera, restaure d'abord une sauvegarde dans Réglages. » Le test exige maintenant « écrasera » et la restauration, et refuse les anciens verbes (vu échouer sur l'ancien texte). Pas fait, à décider à part : garder une copie du texte abîmé avant la première écriture, ou un bouton pour l'exporter tel quel.

### Copie du texte abîmé — 10/12/2026

Suite du message de liste abîmée (PR 35), à la demande d'Antoni qui a choisi la copie avec export du texte et la conservation de la première copie. Quand `gt_v1` est illisible, `lireListe` rend aussi le texte brut ; l'appli le copie tel quel dans `gt_v1_abimee` (`{ jour, texte }`, jour civil de Paris) avant toute écriture, sans toucher à `gt_v1`. Une seule copie : relancer l'appli sur le même texte ne change rien, un autre texte ne remplace pas la première copie (le message le dit). Si le stockage est plein, l'alerte le dit et indique quoi faire. Réglages › Sauvegarde montre alors la copie (date, taille) avec « Exporter le texte » (`.txt`) et « Supprimer la copie » (confirmation dans la page, pas de `window.confirm`). Elle n'est pas restaurable par « Restaurer » : c'est du texte abîmé, pas une sauvegarde au bon format ; la récupération automatique des jeux lisibles n'est pas faite, faute de cas réel pour la tester. Fonctions dans `src/lib/sauvegarde.js` (`conserverAbimee`, `lireAbimee`, `oublierAbimee`, `alerteAbimee`, `tailleLisible`), sept tests ajoutés et un adapté ; huit défauts volontaires ont chacun fait échouer un test. `verif:ui` ajoute trois étapes (copie gardée, suppression à confirmer, liste remise). Je n'ai aucun cas mesuré de liste abîmée : le lot protège un cas rare.

### Retour système et titre par vue — 10/12/2026

Premier lot de l'audit UI/UX, choisi par Antoni (points 1 et 4). Le geste Retour d'une PWA installée remonte l'historique du navigateur ; l'appli n'y écrivait jamais, donc depuis Réglages ou Sortis il fermait l'appli au lieu de revenir à « À venir » (déduit du code, pas vu sur le S26). `src/lib/navigation.js` décide de l'action d'historique à chaque changement de vue : sortir de « À venir » ajoute une entrée, y revenir remonte l'historique (`history.back()`), passer d'une vue secondaire à l'autre remplace l'entrée courante, si bien que l'historique ne dépasse jamais deux entrées. `App.jsx` écoute `popstate` et range la vue dans l'état de l'entrée : un rechargement sur Réglages y reste, et le Retour qui suit ramène à « À venir ». Une valeur inattendue dans l'état retombe sur « À venir ». Le titre de la page devient « Réglages · Game Timer » (et de même pour les deux autres vues) : le focus reste sur le bouton de navigation, un lecteur d'écran n'entendait rien du changement. 7 tests, chacun vu échouer sur une version cassée (4 mutations de `navigation.js`), et un bloc « historique » dans `verif:ui` (titre à chaque vue, Retour, rechargement) qui plante ou signale quand on retire `pushState` ou l'écoute de `popstate`. Une étape de `verif:ui` qui rechargeait la page pour vider la liste revient maintenant d'abord sur « À venir », puisqu'un rechargement garde la vue. Rien n'a été essayé sur un appareil réel : ni TalkBack, ni le vrai geste Retour, ni la fermeture d'une fiche ou d'une feuille par ce geste.

### Texte à 200 %, contraste élevé et zone sûre du rail — 11/12/2026

Deuxième lot de l'audit UI/UX (points 2, 3 et 6), choisi par Antoni. Mesuré avant de corriger : à 206 px (un écran de 412 px zoomé à 200 %) la page défilait de 93 px en largeur, à 412 px avec le texte à 200 % de 4 px. Cause : `.barre-vue` et `.jeux` sont des grilles à colonne automatique, qui prend la largeur de son contenu au lieu de celle de l'écran ; les deux ont maintenant `minmax(0, 1fr)`. Dans la carte de jeu, la colonne de texte rétrécissait sous son compteur ; elle a une base de 6 rem et passe sous la jaquette quand elle ne tient plus. Le bouton « Filtres » passe sous celui de l'affichage au lieu de pousser la page ; le libellé « Affichage : Liste » retourne à la ligne au lieu d'afficher « Affichage : … » (le mode courant était justement ce qui était coupé), et sous 9 rem de large seul « Liste » reste. La barre réduite du héros montrait « A · 11 h 59 min » à 206 px : sous 18 rem de large elle ne garde que le compteur. Ces deux règles sont des requêtes de conteneur et non de média, parce que le rem d'une requête de média ignore la taille de texte posée sur la page. Contraste élevé de Windows : l'état sélectionné (thème, machines, région, onglet actif, point du héros) ne tenait qu'à un fond teinté que le système écrase ; il a maintenant un trait de couleur système `Highlight`. Rail en paysage : il absorbe `safe-area-inset-left` et `-top` (largeur du rail et marge du corps comprises). `verif:ui` gagne deux passages complets (206 px, et 412 px avec la taille racine à 200 %) et un bloc en contraste élevé émulé. Sans les corrections, les deux passages signalaient 29 constats (débordement de la page à presque chaque étape, et le titre du héros réduit à « A ») et le bloc en contraste élevé 4 écarts, puis 2 quand seul le trait des boutons était retiré. Deux repères de `verif:ui` ont changé : le bouton d'affichage se trouve par `aria-controls` (son nom ne commence plus par « Affichage » à 206 px) et les boutons de mode par leur groupe (« Liste » existe désormais deux fois). La première CI de la PR a échoué là où le poste local passait : `system-ui` y donne Inter, et DejaVu Sans dans la CI (plus large), si bien que la signature « Fait par AntoniMan31/Claude Code », les trois onglets du bas et le bouton « Restaurer une sauvegarde » débordaient de quelques pixels à 206 px. `verif:ui` liste maintenant les éléments qui dépassent, et les deux passages extrêmes forcent DejaVu Sans (plus large que Roboto ou Samsung One : ce qui tient avec elle tient sur le S26). Corrections : `max-width: 100%` et retour à la ligne des mots longs sur les boutons et la signature, onglets du bas qui peuvent rétrécir, icône du bouton de l'écran vide au-dessus du texte sous 11 rem. À 206 px avec cette police, « Restaurer une sauvegarde » se coupe encore au milieu des mots (la carte n'y laisse que 90 px) : rien n'est perdu, mais ce n'est pas joli. Non mesuré : la zone sûre du rail (Chromium sans encoche), et tout ce qui se passe sur un appareil réel.

### Orientation libre et rechargement par glissement — 11/12/2026

Dernier point de l'audit UI/UX retenu pour le manifeste (point 5, que j'ai découpé des deux autres lots : une PR, un sujet). Le manifeste verrouillait `orientation: portrait` alors que l'appli a un rail latéral dès 600 px, que `verif:ui` mesure à 900 px, et que verrouiller l'orientation prive de paysage ceux qui en ont besoin (WCAG 1.3.4) ; MDN dit qu'une `orientation` absente laisse l'appareil et ses réglages décider, il est donc retiré. `html` a `overscroll-behavior-y: contain`, que MDN présente comme le moyen de retirer le « pull to refresh » (la page ne dit pas quelle valeur le fait dans Chrome : à essayer sur le S26). Je n'ai pas touché aux couleurs : MDN ne documente aucun moyen de donner deux couleurs au manifeste, `background_color` (splash) reste donc sombre en thème clair, et la barre d'état suit déjà le thème par la balise `theme-color` de `index.html`. `src/lib/manifeste.test.mjs` vérifie l'absence d'`orientation` (vu échouer en la remettant) et que le manifeste reste celui d'une PWA installable. Non vérifié sur un appareil réel : ni la rotation, ni le glissement vers le bas, ni le moment où Chrome relit le manifeste.

### Dates IGDB sans champ `d` — 12/12/2026

Premier essai réel sur le S26 : « Tomb Raider: Legacy of Atlantis » affichait « Aucune sortie annoncée sur tes machines » alors qu'IGDB
donne quatre sorties au 12/02/2027. Cause, relevée en appelant le Worker déployé avec les vrais secrets Twitch : IGDB ne renvoie
jamais le jour `d` (seulement `y`, `m` et `date`, à minuit UTC). `normaliserSortie` exigeait `d` pour une date au jour et écartait donc
toute sortie exacte. Mes tests passaient parce que j'y avais fabriqué ce champ d'après la doc. Le cron de 5 h 30 relit IGDB avec le
même code : aucun message de jalon n'aurait pu partir.

Correction : sans `d`, le jour est lu dans `date` en jour civil UTC, et seulement si l'année et le mois de l'horodatage confirment `y` et
`m` ; sinon la sortie reste écartée. La carte dit maintenant « N sorties écartées : date illisible » quand IGDB en a renvoyé dont la date
est inutilisable. Le champ `release_dates.d` est encore demandé par `worker/requete.js` : inoffensif, laissé tel quel pour ne pas
toucher au Worker dans cette PR. Deux tests, dont une vraie réponse enregistrée, vus échouer sur l'ancien code.

### Boutons d'action en trois niveaux (A1) — 12/12/2026

Les maquettes de Réglages ont fait choisir à Antoni un style d'action unique pour tous les écrans : une action principale
pleine, les autres tonales, les risquées en contour, en rectangle de 12 px (`--r-l`) au lieu de la pastille. La pastille
reste pour les choix (`aria-pressed`), qui changeront dans la PR Réglages. Trois classes (`bouton--plein`, `--tonal`,
`--risque`) remplacent `bouton--principal` ; 31 boutons sont classés (Enregistrer, Appliquer, Modifier, « Continuer la
saisie » et « Suivre quand même » en plein ; Supprimer, Retirer et Abandonner en contour). Un jeton `--sur-accent-plein`
donne le texte sur l'accent plein (5,0:1 en sombre, 5,7:1 en clair, calculés). Rien d'autre ne change : ni structure, ni
logique. Un texte volontairement trop clair sur le bouton plein fait échouer `verif:ui` (1,14:1), le contrôle mesure donc bien ce texte.

### Réglages en groupes repliables (R2, S1, M1) — 12/12/2026

Maquettes validées par Antoni : six groupes repliables (Apparence, Mes machines, Discord et relais, Sources de données,
Sauvegarde, À propos), thème et région en contrôle segmenté (`role="radiogroup"`, flèches du clavier), machines en
interrupteurs (`role="switch"`, la dernière reste activée). Chaque en-tête est un vrai bouton avec un point d'état décoratif
et un résumé qui dit lui-même le problème, plus « Alerte : » pour les lecteurs d'écran. `groupes-reglages.js` calcule résumés,
états et ouverture d'office (une alerte, ou « Discord et relais » tant qu'il n'est pas configuré) ; cinq tests. « Restaurer une
sauvegarde » de l'écran vide déplie le groupe Sauvegarde (sinon le bouton aurait été caché). `verif:ui` ouvre les groupes avant
de mesurer, ajoute l'étape « tout déplié », compte radios et interrupteurs dans le contrôle du contraste élevé de Windows et
ignore le texte réservé aux lecteurs d'écran dans le contrôle « libellé tronqué ». Pas de changement de logique des réglages.

### Fiche en onglets et jaquette en grand (F3) — 12/12/2026

Maquette F3 validée par Antoni : en-tête fixe (la jaquette est un vrai bouton « Agrandir la jaquette », titre, compte à rebours de la
sortie la plus proche, croix de 48 px) et trois onglets Sorties, À propos et Gérer (`role="tablist"`, flèches, Début et Fin ; la
fiche s'ouvre toujours sur Sorties). Seule la zone de l'onglet défile. Jaquette en grand : second `<dialog>` natif par-dessus la
fiche (Échap ou Retour ne ferme que lui), image IGDB à la taille « 1080p » de la doc (« Images » : 1920 × 1080, ajustée) ; sans
image (jeu à la main, hors source), pas de bouton. Description coupée à trois lignes avec « Lire la suite » au-delà de 140
caractères (estimation, pas une mesure). `verif:ui` ouvre chaque onglet et l'image en grand, et compte les onglets dans le contrôle du
contraste élevé. Aucune logique changée : les lignes de sorties, la frise et les actions sont celles d'avant.


### Direction D de « À venir » et « Sortis » — 12/12/2026

Maquette D validée par Antoni (« les deux écrans sont jumeaux de design ») : le héros devient un bandeau (jaquette de 48 px,
pastilles de console, titre, date et compte à rebours sur une ligne, barre fine, prochain message Discord) ; les tuiles « jours,
heures, minutes » disparaissent de l'interface (`decomposer` reste dans `src/lib/dates.js` avec son test, sans usage pour l'instant).
Le jour J, le bandeau dit « Sort aujourd'hui » sans barre. Les lignes (liste, agenda, console, Sortis) ont une jaquette de 40 px et la
carte de la liste montre la barre de progression de la sortie la plus proche ; la grille passe à deux colonnes, trois dès 600 px.
`verif:ui` a trouvé deux débordements, corrigés : la jaquette mange la largeur à 206 px (masquée sous 20 rem dans les lignes) et le
titre de « Sortis » débordait de 6,5 px à 360 px (le compte à rebours de la ligne peut maintenant passer à la ligne). Aucune logique
changée.

### Lignes à deux étages, héros H1, agenda ouvert, plus de barre de progression — 12/12/2026

Sur le S26, l'écran « À venir » était trop haut. Cause mesurée : le titre d'un jeu était un bouton de 48 px de haut
(`.lien-fiche { min-height: var(--tap) }`), d'où un vide sous le titre du héros et environ 24 px de trop par ligne. Remplacé par un
lien étiré (`.lien-etire` + `.etire`) : le titre garde sa hauteur de texte et `::after` donne à toute la carte la zone tactile.
Choix d'Antoni sur maquette : héros H1 (titre, puis pastilles, date et compte à rebours sur une ligne), lignes R3 partout (liste,
agenda, par console, Sortis) : titre et compte à rebours, puis pastilles et date, « +N dates » pour un jeu à plusieurs dates, plus de
bouton « Retirer » (il reste dans la fiche, onglet Gérer, avec 5 s pour annuler), plus de notes « prochain message Discord » ni
« aussi sur » sur les lignes. Agenda : « Plus tard » n'a plus de chevron, et le bloc « Affichage » reste déplié dans cette vue
(son chevron ne bascule plus, `aria-disabled`). Sur demande d'Antoni, le « prochain message Discord » est retiré du héros (il reste dans la fiche) et la barre de
progression disparaît partout (héros, lignes, grille) : `progression()` et ses deux tests sont supprimés avec elle. `decomposer`
(tuiles), sans usage depuis la direction D, reste en place. Le carrousel du héros prend la hauteur de la carte affichée (et plus de la plus haute), pour ne plus laisser de blanc sous le contenu quand une carte voisine a un long titre ; il montre trois sorties au plus : la plus proche, plus celles des 30 jours qui suivent. `verif:ui` mesure la zone tactile d'un lien étiré sur toute sa carte, en
testant qu'un point de la jaquette retombe bien sur le lien (vu échouer sans `::after`). Nouveau `resumerLignes` (ligne montrée sur une
carte et nombre d'autres dates) avec son test, vu échouer sur deux versions cassées.

### Héros en carte, compteur « 1/3 » à la place des points — 12/12/2026

Sur demande d'Antoni (maquette C du héros + compteurs) : le héros ressemblait trop à une carte de fiche et les points du carrousel prenaient une rangée de 48 px. La carte garde la jaquette, plus grande (66 px) avec une ombre, qui dépasse de 18 px par le haut ; un trait de 3 px en bas reprend la couleur de la console (gris-bleu neutre quand la sortie vise plusieurs consoles, choix d'Antoni). Les points disparaissent : un bouton « 1/3 » (zone de 48 × 48 px, nom accessible « Sortie suivante : 1/3 ») passe à la sortie suivante et boucle après la dernière ; le glissement et les flèches du clavier restent. La piste du carrousel a désormais une marge haute de 18 px, que le calage de hauteur de la carte affichée additionne. Piège trouvé par `verif:ui` à 412 px et texte 200 % : le titre (un bouton dans une grille) ne passait pas à la ligne et touchait le compteur à 1,4 px ; la colonne de texte est maintenant `minmax(0, 1fr)` avec `max-width: 100%` sur le titre. Le test `heroBlanc` retire la marge haute avant de comparer. Rien n'a été essayé sur le S26.

### Bouton « Vérifier les mises à jour » (Réglages › À propos) — 12/12/2026

Une PWA installée reste en mémoire et ne se recharge jamais d'elle-même : Antoni devait la fermer puis la rouvrir à chaque version. Le service worker servait déjà la page « réseau d'abord » avec revalidation, il manquait un moyen de déclencher le rechargement. Le bouton télécharge `index.html` de son propre site (`?verif=<horodatage>`, `cache: 'no-store'`) et compare les fichiers hachés cités (`index-XXXX.js`, `.css`) à ceux du document qui tourne : Vite change le nom dès que le contenu change, donc aucun fichier de version, aucun changement du build ni de la CI, aucune dépendance. Quatre messages : à jour, nouvelle version (avec « Recharger », qui appelle `registration.update()` puis recharge), réponse illisible (portail Wi-Fi ou page d'erreur, jamais « à jour » par défaut), impossible de vérifier (hors ligne). Logique pure dans `src/lib/miseajour.js` avec son test ; un test a révélé que ma première regex ignorait les fichiers suivis d'une requête (`?v=2`), et un autre que, sans comparaison des longueurs, une page déployée citant un fichier de plus passait pour « à jour » : les deux sont vus échouer avant correction. `public/sw.js` laisse désormais passer au réseau toute requête portant `verif` : sans cela, le service worker aurait servi la page gardée en cache, donc toujours « à jour ». `verif:ui` ouvre À propos et exerce les trois états (identique, fichier différent, réseau coupé) ; un comparateur forcé sur « à jour » fait échouer ce passage. Limite connue : un déploiement qui ne modifie que `sw.js` ne change aucun nom de fichier. Rien n'a été essayé sur le S26.

### Formes en rectangle de 12 px, barres à segments — 12/12/2026

Dernier lot de la refonte « boutons » demandé par Antoni. La base `.bouton` passe de la pilule au rectangle de 12 px (une seule ligne de CSS) : bascule « Affichage : », bouton Filtres, filtre par console, onglets de « Par console », « Afficher le code » et « Reprendre aussi mes réglages » suivent. Les choix exclusifs deviennent des barres à segments, avec le composant `Segments` de Réglages : l'affichage (Liste, Grille, Agenda, Console, icône au-dessus du libellé), « Chercher / À la main » et le tri. Ce sont maintenant des boutons radio (une seule étape de tabulation, flèches pour changer), donc `verif:ui` les cherche par `radio`. Le filtre par console et les onglets de « Par console » restent des boutons séparés : la couleur pleine de la console doit rester visible. Restent arrondis : l'indicateur de la navigation, les badges, le « 1/3 » du héros, les points d'état et l'interrupteur. À 206 px ou à texte 200 %, les quatre segments passent en colonne (grille `auto-fit`). Les segments se touchent (une seule commande découpée) : un filet d'1 px entre eux faisait signaler « cibles à moins de 8 px » par `verif:ui`, la bordure est donc portée par chaque segment, décalée de 1 px sous le bord que la barre rogne. Défaut repéré en passant, non corrigé ici (une PR, un sujet) : à 206 px le compte à rebours du héros est coupé à droite. Rien n'a été essayé sur le S26.

### Compte à rebours coupé à 206 px — 12/12/2026

Défaut repéré après la PR 48 : à 206 px de large (zoom 200 %), le compte à rebours avec ses secondes (« 11 h 59 min 58 s ») dépassait sa carte, que son `overflow` rogne, et `verif:ui` ne le disait pas : le contrôle de libellé tronqué compare un texte à son propre cadre, or le compte à rebours est aussi large que son texte. Nouveau contrôle « texte coupé par sa carte » : le bord droit d'un compte à rebours est comparé à celui de sa carte (héros, ligne, grille), vu échouer avant le correctif (31 px sur le héros, 17 px sur une ligne). Correctif : dans le héros, les lignes et la grille, le compte à rebours peut passer à la ligne entre deux unités (`white-space: normal`) et ne se réduit que s'il est déjà seul sur sa ligne. À 206 px il se lit donc sur deux lignes (« 11 h 59 / min 58 s »). Rien n'a été essayé sur le S26.

### Le héros garde toujours les trois prochaines sorties — 12/12/2026

Demande d'Antoni : « les trois prochains jeux à sortir en permanence » dans le héros. Avant, il montrait la prochaine sortie à date exacte, plus au plus deux autres si elles tombaient dans les 30 jours. `sortiesHeros` prend maintenant les trois prochaines sorties à date exacte, même lointaines ; avec moins de trois jeux il montre ceux qu'il y a, sans case vide ; sans aucun jeu à date exacte, le héros disparaît comme avant. Le carrousel, le bouton « 1/3 » et le glissement sont inchangés (choix d'Antoni : trois cartes en carrousel, pas trois cartes côte à côte). Une seule ligne de logique ; le test d'avant (« la plus proche seule : les autres sont à plus de 30 jours ») est réécrit pour le nouveau comportement et vu échouer sur l'ancien code. Les cartes lointaines auront un compte à rebours en mois (« 8 mois 4 j »), moins parlant qu'une sortie proche : c'est le comportement des lignes de liste, laissé tel quel. Rien n'a été essayé sur le S26.

### Clé SteamGridDB saisie dans Réglages — 12/12/2026

Dernier point reporté de la refonte, accord d'Antoni pour modifier les deux routes `/sgdb` existantes (aucune route ajoutée). Réglages › Sources de données reçoit un champ « Clé SteamGridDB » avec « Enregistrer » et « Tester » (une vraie recherche « Zelda » chez SteamGridDB, la phrase d'erreur vient du relais). La clé reste dans le navigateur, dans le même enregistrement que la clé RAWG, désormais `{ rawg, sgdb }` : écrire l'une garde l'autre, un ancien enregistrement avec RAWG seul reste lisible (test), et aucune des deux n'entre dans l'export de sauvegarde (test étendu). Elle part au relais dans l'en-tête `X-Cle-Sgdb`, jamais dans l'URL ni le corps. Le Worker la préfère à son secret `SGDB_API_KEY`, qui reste le repli ; une valeur qui n'a pas la forme d'une clé (8 à 100 caractères, lettres, chiffres, tiret, soulignement) est ignorée, jamais transmise ; `X-Cle-Sgdb` est ajouté à `Access-Control-Allow-Headers`. Les messages du Worker renvoient à Réglages. Tests du Worker : la clé de l'appli passe avant le secret et suffit sans secret, un en-tête mal formé est ignoré, aucune réponse ni en-tête ne contient la clé, le CORS autorise l'en-tête. Vus échouer avant le code, puis sur trois versions cassées (priorité inversée, écrasement de l'autre clé, en-tête retiré du CORS). Le Worker est redéployé par la CI à la fusion. Rien n'a été essayé avec une vraie clé.

### Actualisation des dates des jeux IGDB — 12/12/2026

Question d'Antoni : « Comment actualiser les dates des jeux ? On a juste 2027 dans l'app, et même les dates figées en cas de report. » Constat en lisant le code : l'appli ne relisait jamais IGDB (`chargerJeux` existait dans `api.js`, aucun écran ne l'appelait). Chaque jeu gardait les dates du jour de l'ajout ; seul le cron de 5 h 30 relisait IGDB, et il n'écrivait que sa copie et Discord, jamais la liste d'Antoni. Un jeu ajouté avec « 2027 » seul y restait même si IGDB avait donné le jour depuis, et un report était invisible dans l'appli. Les jeux dont Antoni avait corrigé les dates sont figés exprès, sans issue visible.

Ce qui est fait (choix d'Antoni, plan validé) : `src/lib/actualiser.js` (fusion pure, testée) relit les jeux IGDB par lots de 50 par la route existante `/igdb/jeux` (`chargerJeuxParLots`, tout ou rien) et ne change que les dates. Une réponse IGDB est une entrée non fiable : sans aucune sortie, ou avec une sortie invalide, le jeu n'est pas touché. L'actualisation est automatique à l'ouverture et quand l'appli redevient visible (une PWA reste en mémoire des jours), au plus toutes les 6 h, et un bouton rond à côté de « Filtres » la force. Le bilan dit « Dates mises à jour : 1 report » avec le détail des trois premiers ; en automatique, seul un changement se dit. Chaque jeu garde son dernier changement (`report`, validé, jamais envoyé au relais) et la fiche affiche « Reporté du … au … » tant qu'il décrit la date actuelle. Un jeu figé n'est jamais écrasé ; sa fiche relit IGDB, montre « IGDB annonce : … » et « Reprendre les dates d'IGDB » (qui lève le verrou). Un jeu ajouté à la main ou venu de RAWG n'est pas relu. Ni route ni Worker modifié : le cron compare ses propres dates à IGDB, l'actualisation de l'appli ne change donc rien à Discord.

Contrôles : 253 tests passent (16 nouveaux pour la fusion, 2 pour les lots, 1 pour le `report`) ; sept mutations du module (figé écrasé, réponse vide acceptée, sortie invalide écartée en silence, horloge du futur, report périmé affiché, date précisée prise pour un report, verrou jamais conservé) font chacune échouer au moins un test ; `verif:ui` a quatre étapes nouvelles (report, fiche reportée, jeu figé, dates reprises) et en signale deux constats quand `texteReport` est cassé. Rien n'a été essayé sur le vrai IGDB avec la liste d'Antoni ni sur le S26.

### Le déploiement du Worker garde les variables du tableau de bord — 12/12/2026

Constat d'Antoni sur son S26 : le bouton d'actualisation affichait « Identifiants Twitch absents ». Le relais répondait bien cette erreur : la PR 51 avait modifié le Worker, la CI l'avait redéployé à 18 h 51 UTC, et le déploiement avait effacé `TWITCH_CLIENT_ID` et `TWITCH_CLIENT_SECRET`, saisis (très probablement) en type « Texte » dans le tableau de bord, que Wrangler supprime à chaque déploiement faute de `keep_vars` (doc Wrangler, « Configuration » : « If you change your environment variables in the Cloudflare dashboard, Wrangler will override them the next time you deploy »). Antoni les a ressaisis en type « Secret » : le relais répond de nouveau (un appel `/igdb/jeux` rend un jeu). Sur son accord, `keep_vars = true` s'ajoute à `worker/wrangler.toml` (clé de premier niveau, avant `[triggers]`) pour qu'un oubli de type ne coûte plus les identifiants. Le test lit le fichier et exige la clé avant le premier tableau TOML ; vu échouer avant l'ajout. Le type exact saisi par Antoni n'a pas pu être vérifié (je ne vois pas son tableau de bord).

### Un affichage par écran, l'Agenda supprimé — 12/12/2026

Demande d'Antoni : l'Agenda était identique à la liste, donc il part, et l'affichage se règle séparément dans « À venir » et dans « Sortis » (par exemple liste dans l'un, grille dans l'autre). Réponses aux questions : « Sortis » s'ouvre en grille par défaut, la console reste réservée à « À venir ».

Ce qui est fait : `AFFICHAGES` devient `{ avenir: [liste, grille, console], sortis: [liste, grille] }` avec un défaut par écran (`reglages.js`), `lireAffichage` et `ecrireAffichage` prennent l'écran en premier argument, le choix de « Sortis » vit dans sa propre clé `gt_affichage_sortis` et le défaut d'un écran n'est jamais écrit. Un ancien réglage « agenda » ou une valeur d'un autre écran retombe sur le défaut de l'écran. La sauvegarde exporte les deux choix (`affichage` et `affichageSortis`) et relit un ancien fichier : `agenda` devient `liste`, une valeur refusée pour « Sortis » n'est pas reprise. Supprimés : `Agenda.jsx`, `GROUPES`, `groupeDe`, `grouperAgenda` et leurs quatre tests (bornes de groupes, nuits de changement d'heure, dates vagues, tri), l'icône `agenda`, les règles `.agenda__*`, le bloc « Affichage » forcé ouvert dans l'agenda. Dans `verif:ui`, l'étape Agenda est retirée, deux étapes « Sortis » (grille puis liste) vérifient que seuls Liste et Grille sont proposés, et l'étape console vérifie les trois boutons de « À venir ».

Contrôles : cinq versions cassées (clé de « Sortis » confondue avec celle d'« À venir », console permise dans « Sortis », défaut de « Sortis » en liste, « agenda » refusé à la lecture, choix de « Sortis » oublié à l'export) font échouer les tests, qui passent avec le code ; lint propre, 252 tests passent. Pas essayé sur le S26.

### Billet, languette et bandeau pour le compte à rebours — 12/12/2026

Choix d'Antoni sur les maquettes : billet pour le héros (H3c), languette « J-xx » pour les lignes (L1d), bandeau plein de couleur pour la grille (G4a), et le compte à rebours exact retiré des lignes (« ne pas surcharger »). Les maquettes ont montré deux défauts corrigés avant de coder : un texte coloré sur une teinte de sa propre couleur passait sous 4,5:1 (4,0 à 4,4:1 calculés à la main), donc le billet a un fond et un texte neutres ; et la languette prend environ 56 px de largeur, donc une ligne qui garde son compteur devient plus haute (jusqu'à 30 px à 360 px dans la maquette), d'où le retrait du compteur des lignes.

Ce qui est fait : `jalon(iso, maintenant)` (J-N en jours civils de Paris, « JOUR J », rien si la date est passée ou invalide), `partiesDate(iso)` et `dateCourte(iso, maintenant)` dans `dates.js`, avec tests aux bornes (0, 1, 30 jours, nuits de changement d'heure de mars et d'octobre 2027, dates invalides, passage à la nouvelle année à Paris pendant qu'il est encore l'ancienne année en UTC). Le héros passe la date et le compte à rebours dans un billet sous la jaquette, sur toute la largeur de la carte (la date complète reste lue en texte masqué) ; les lignes d'une sortie à venir portent la languette à la place du chevron et du compteur ; la grille porte le bandeau et perd la ligne de date sous le titre. « Sortis » et les dates vagues sont inchangés. Dans `verif:ui`, un jeu dont la sortie est le jour même est ajouté, et des étapes vérifient le contenu des repères (languettes, bandeaux, absence du compteur dans les lignes « À venir », absence de repère dans « Sortis »).

Deux points de `verif:ui` à connaître. Ajouter un jeu dont la sortie est le jour même a révélé un faux positif de la mesure des zones tactiles : à 900 px, la jaquette de la 2e carte du héros tombe dans la fenêtre mais hors de la piste défilante qui la coupe, donc le point d'essai ne touche pas le lien étiré et le titre était signalé à tort (reproduit sur `main` avec ce seul jeu ajouté). Le point d'essai est maintenant ignoré quand la piste coupe la carte ; une carte visible dont le lien ne couvre pas la carte est toujours signalée. Et la languette a une largeur fixe de 4,5 rem (sinon « JOUR J » est plus large que « J-1 » et les bords droits des lignes ne s'alignent pas), réduite sous 20 rem pour ne pas prendre la moitié d'une ligne à 206 px.

Au passage : la maquette annonçait « J-46 » pour le 28 janvier 2027 depuis le 12 décembre 2026, c'est J-47 (1 mois et 16 jours).

### Repères pour les jeux sortis, à date vague et à annoncer — 12/12/2026

Choisis par Antoni sur maquette (S1, V1, et le style hachuré de V2 avec « TBD » écrit) : une languette (lignes) ou un bandeau (grille) pour chacun des trois cas qui n'ont pas de compte à rebours, au même gabarit que « J-47 ».
- **Sortis** : « SORTI » en vert, plus « 10 mai · il y a 22 j » sous le titre ; le compte à rebours « Sorti le … » disparaît des lignes et de la grille. L'ancienneté est une fonction pure, `ilYa` (`src/lib/dates.js`) : jours civils de Paris jusqu'à un mois civil plein (même découpage que le compteur, `ajouterMois`), puis mois, puis années ; rien le jour même, pour une date à venir ou une entrée invalide.
- **Date vague** : languette pointillée « MARS / 2027 », « T2 / 2027 » ou « 2028 », bandeau pointillé avec le texte de la date ; le mot « estimée » de la maquette est retiré (Antoni). `repereVague` fait le découpage ; une date impossible ou une précision inconnue retombe sur TBD au lieu d'écrire « NaN ».
- **À annoncer** : languette et bandeau hachurés « TBD ».
- Les languettes sont décoratives (`aria-hidden`) : la date reste lisible pour un lecteur d'écran, par le texte de la ligne (« Sorti le … ») ou par un texte masqué `.cache` pour une date vague.
- Vérifié : tests de `ilYa` et `repereVague` vus échouer avant le code, puis quatre versions cassées (division en millisecondes, seuil du mois, absence de validation, « il y a 0 j ») qui les font échouer ; les nouveaux contrôles de contenu de `verif:ui` vus échouer sur l'ancien code (douze constats), puis « Rien à signaler » sur le nouveau, après avoir remonté l'année de la languette pointillée de 11 à 12 px (seuil de lisibilité du dépôt). Aucun essai sur l'appareil réel.

### Dates en chiffres sans zéro de tête — 12/12/2026

Demandé par Antoni, ajouté à la même PR que les repères « SORTI », date vague et TBD (il l'a voulu ainsi ; une PR par sujet reste la règle, c'est signalé ici).
- Nouvelle fonction pure `dateNumerique` (`src/lib/dates.js`) : « 4/12 », « 28/1/27 » ; l'année (deux chiffres) seulement si ce n'est pas l'année en cours à Paris, lue avec `partiesParis` et non en UTC (minuit du nouvel an testé). `libelleDate` choisit : chiffres pour un jour exact, `texteDate` pour une date vague ou TBD. `dateCourte` et `partiesDate` disparaissent (plus aucun appel).
- Remplacé dans : lignes, bandeau de la grille, ligne « Sortis », billet du héros (« 16/12 » en gros, sur une ligne, au lieu de mois / jour / année empilés), fiche (dates par console, « Prochaine sortie », dates IGDB d'un jeu figé, « Reporté du … au … »), « Sorti le 4/12 » du compteur, « Dernière sauvegarde » (`etatSauvegarde`, qui écrivait `03/12/2026`), « dernière actualisation » et le bilan d'actualisation. `jourCourt` (`actualiser.js`) est supprimé, `jourCourtParis`, `resumeMaj` et `texteReport` prennent l'horloge en paramètre.
- Laissés tels quels, voulu : les messages Discord (le Worker garde `texteDate`, aucun déploiement), la mention de version de Réglages › À propos (`12/12/2026`, format commun aux dépôts, test du dépôt), la frise (numéros de jour seulement) et les dates vagues.
- Vérifié : tests mis à jour vus échouer avant le code ; quatre versions cassées de `dateNumerique` (zéros de tête, année toujours écrite, année courante lue en UTC, année sur quatre chiffres) les font échouer ; `verif:ui` mis à jour vu échouer sur l'ancien code (4 constats), puis « Rien à signaler ». Les tests du Worker, inchangés, prouvent que Discord garde ses dates en lettres. Aucun essai sur l'appareil réel.

### Héros : feuille d'éphéméride, tuiles et palette chaude — 12/12/2026

Demandé par Antoni (maquettes D3, K2, S4 puis éphéméride, vieux papier, coin coupé), une seule PR.
- **Feuille d'éphéméride** (`src/components/Ephemeride.jsx`) remplace la date en gros chiffres du billet : bandeau du mois (couleur de la console, gris sombre `--feuille-neutre` si plusieurs consoles), jour de la semaine, jour du mois, année seulement si ce n'est pas l'année en cours à Paris. Papier jauni, contour noir, coin du bas à droite déchiré, bord irrégulier dessiné en SVG, trois tracés différents choisis par la position de la carte dans le carrousel, donc stables d'un affichage à l'autre (Antoni a d'abord demandé un coin corné avec ombre, puis une coupe droite, puis « un peu plus naturel »). Tout le texte est centré ; textes de 12 px au moins (seuil de l'outil), donc plus grande que la maquette.
- **Tuiles** (`Tuiles` dans `Compteur.jsx`) : un nombre et son unité sur la même ligne, mêmes unités que le texte du compteur (mois et jours ; jours et heures ; jours, heures, minutes ; heures, minutes, secondes ; minutes, secondes), donc au plus trois ; secondes seulement sous 24 h, comme l'horloge de la page. Le compte à rebours en texte reste lu par les lecteurs d'écran (`.cache`), les tuiles sont décoratives.
- **Palette K2** : les six jetons `--p-*` passent du bleu au rose à l'ardoise, l'ambre, l'orange, le rouge-orangé et le rouge. Elle touche aussi les languettes, bandeaux de grille, la fiche et le jour de sortie de la frise. Contrastes calculés avant le code : 4,67:1 au moins en sombre sur le fond des cartes, 4,95:1 au moins en clair.
- Nouvelles fonctions pures `feuille` et `unites` (`src/lib/dates.js`). Le jour de la semaine d'un jour civil se lit à midi UTC : il ne dépend d'aucun fuseau, testé sur les deux dimanches de changement d'heure de 2027 et sur le 29/02/2028.
- Incident évité : ma classe `.feuille` existait déjà (le panneau du bas des dialogues) et cassait la recherche ; la mienne s'appelle `.eph`. Le composant `Feuille.jsx` avait été écrasé par erreur, restauré avant le commit.
- Vérifié : tests de `feuille` et `unites` vus échouer avant le code, puis trois versions cassées (année lue en UTC, pluriel à partir de 0, jour de la semaine décalé d'un jour) qui les font échouer ; `verif:ui` contrôle le contenu du héros (mois, jour de la semaine, jour, absence d'année, trois tuiles au plus, unités). Rien vu sur le S26 ni le PC.

### Feuille d'éphéméride réduite, sans coupure — 13/12/2026

- Demande d'Antoni : la version la plus harmonieuse de la feuille, plus petite, et plus aucune coupure. La déchirure du coin (SVG, trois tracés selon la carte du carrousel) est supprimée partout : composant, prop `variante`/`indice`, règles CSS.
- Feuille réduite par ses marges et ses interlignes, pas par la taille des lettres : le texte reste à 12 px au moins, seuil de l'outil `verif:ui`. Largeur minimale 76 → 64 px, jour du mois 1,6 → 1,35 rem, interlignes resserrés d'un cran, un peu d'air au-dessus de l'année.
- Vérifié : lint, 269 tests, `verif:ui` complet. Rien n'a été regardé sur le S26 ni le PC.

### Console d'achat prévue et ordre des onglets de la fiche — 13/12/2026

- Demande d'Antoni : choisir sur la fiche la console où il achètera le jeu ; les cartes ne montrent alors que la date de cette console (les autres ne se voient que dans la fiche), le héros prend sa couleur, et l'ordre des onglets devient À propos, Sorties, Gérer.
- Donnée : `consolePrevue` sur le jeu (absente par défaut, « Aucune » l'efface), validée à chaque lecture : elle n'existe que si le jeu sort sur cette console. `lignesJeu` fait tout le travail (une seule ligne quand elle est retenue) : liste, grille, Sortis, héros, tri et vue par console suivent sans cas particulier. La fiche passe `toutes: true` et garde toutes les dates.
- Une console prévue qui n'est plus cochée ou n'a plus de sortie est ignorée (`consoleRetenue`, partagée avec le Worker) : le jeu ne disparaît jamais. Une console prévue en TBD ou à date vague montre sa vraie situation, le jeu quitte alors le compte à rebours et le héros.
- Worker : `lignesCourantes` (message de 5 h 30) ne suit que la console prévue. Aucune route ajoutée ; la copie de liste garde le champ (`pourRelais` ne le retire pas). Un client plus ancien qui réécrit la copie sans le champ le fait simplement disparaître côté Discord.
- Fiche : à l'ouverture sur À propos quand le jeu a une description, sur Sorties sinon (un message d'aide avant la date serait un clic perdu). Segments passe à la grille au-delà de quatre options.
- Vérifié : tests écrits avant le code et vus échouer (lignes, liste, Sortis, héros, Discord) ; `verif:ui` complet avec trois étapes de plus. Rien n'a été regardé sur le S26 ni le PC.

### Fiche : frise des 14 jours retirée — 13/12/2026

- Demande d'Antoni (capture S26, zone entourée) : la grille des 14 prochains jours de la fiche, avec son titre « Prochaine sortie : … », ne sert à rien. Il a ensuite précisé de garder la ligne « Prochain message Discord : … » : elle reste dans l'onglet Sorties, sous les lignes de dates.
- Retirés faute d'appelant : le composant `Frise`, `frise14` (`dates.js`), les règles CSS de la grille et son test. `prochainMessage` et `texteMessage` restent.
- Vérifié : lint, tests (278 : celui de `frise14` en moins), `verif:ui`. Rien n'a été regardé sur le S26 ni le PC.

### Fiche : la phrase de report passe dans l'en-tête — 13/12/2026

- Constat : depuis l'ordre À propos, Sorties, Gérer, la fiche s'ouvre sur À propos, et la phrase « Reporté du 2/6 au 15/7 » (dans Sorties) n'était plus visible à l'ouverture. Antoni a choisi de la remonter sous le titre.
- Elle s'affiche maintenant dans l'en-tête fixe, quel que soit l'onglet. Le bloc « Dates figées » et son bouton « Reprendre les dates d'IGDB » restent dans Sorties ; l'en-tête garde sa note « Dates figées : IGDB ne les écrase plus ».
- `verif:ui` vérifie que la phrase est visible à l'ouverture (et non plus seulement présente dans la page).
- Défaut révélé à 206 px (zoom 200 %) en vérifiant cette visibilité : la colonne du titre tombait à 0 px de large entre la jaquette et la croix (une lettre par ligne, texte coupé par le bord de la fiche). Sous 20 rem, le titre passe maintenant sous la jaquette et la croix, sur toute la largeur. Ce défaut existait déjà pour le titre et la date, la phrase de report l'a rendu visible.
- Vérifié : lint, tests, `verif:ui`. Rien n'a été regardé sur le S26 ni le PC.

### Titres « À venir » et « Sortis » retirés des deux écrans — 13/12/2026

- Demande d'Antoni (capture S26, texte entouré) : le titre de section « À venir » ne sert à rien, l'onglet du bas dit déjà où l'on est. Retiré aussi sur « Sortis », pour que les deux écrans restent jumeaux.
- Plus de `<h2>` : la section garde son nom pour les lecteurs d'écran par `aria-label` (« À venir » ou « Sortis »). Le blanc que le titre occupait disparaît avec lui, le bloc d'affichage remonte en haut de la carte.
- Vérifié : lint, 278 tests, `verif:ui` complet, captures des deux écrans. Rien n'a été regardé sur le S26 ni le PC.

### Actualiser dans l'en-tête, « Game Timer » remonte la page — 13/12/2026

- Demande d'Antoni : le bouton « Actualiser » passe dans l'en-tête, à gauche de « Ajouter un jeu » ; toucher « Game Timer » remonte la page.
- « Actualiser » est dans l'en-tête de « À venir » et de « Sortis » quand la liste n'est pas vide (comme avant, il n'est plus dans la barre « Affichage »). Sur « Sortis », il est seul à droite, sans « + ».
- Le titre est un vrai bouton (`<h1><button>`), logo compris, de 48 px de haut : « Game Timer, remonter en haut de la page ». Le défilement est doux, sauf si le système demande de réduire les animations.
- Place : logo, titre et deux boutons demandent 318 px, l'en-tête en offre 328 à 360 px d'écran et 308 à 340 px (mesuré). Sous 20 rem le logo s'efface ; à 200 % de zoom ou de texte, les boutons passent sous le titre. L'essai à 206 px avait écrasé le titre lettre par lettre avant que l'en-tête passe à la ligne.
- Vérifié : les contrôles de `verif:ui` (bouton dans l'en-tête et pas dans la barre, à gauche de « Ajouter », titre qui remonte, bouton sur « Sortis ») vus échouer sur le code d'avant, puis lint, 278 tests et `verif:ui` complet. Rien n'a été regardé sur le S26 ni le PC.

### Onglets de la fiche empilés quand l'écran est étroit — 13/12/2026

- Demande d'Antoni : le libellé « À propos » se coupait en « pro-po-s » à 206 px. Mesuré : à 206 px, chaque onglet faisait 93 px de haut (plusieurs lignes), et à 412 px avec le texte à 200 %, 138 px.
- Quand la fiche mesure moins de 16 rem de large, les trois onglets s'empilent, un par ligne de 48 px, le trait de couleur de l'onglet actif passe à gauche. Au-dessus, rien ne change. Une requête de conteneur remplace la requête de média : en rem, celle-ci ignore le texte agrandi du système (essai vu échouer à 412 px ×2). Mesuré : « À propos » tient sur 4,14 rem, la fiche mesure 20,25 rem à 360 px et 10,63 rem à 206 px.
- Vérifié : le contrôle de `verif:ui` (un onglet tient sur une ligne, moins de 64 px) vu échouer sur le code d'avant à 206 px et à 412 px ×2, puis lint, 278 tests et `verif:ui` complet. Rien n'a été regardé sur le S26 ni le PC.

### Essais sur le S26 déclarés bons, suivi allégé — 13/12/2026

- Antoni dit avoir essayé l'appli sur son S26 et que tout est bon (déclaré, je n'ai rien vu moi-même) ; Twitch, le Worker déployé, GitHub Pages et la clé SteamGridDB sont en place. Il n'a pas encore créé le webhook Discord : il le fera plus tard, avec mon aide pas à pas.
- Les listes d'essais de `RESTE-A-FAIRE.md` sont retirées, leur contenu étant déjà dans les lots du journal. Points déclarés bons : première recherche et actualisation des dates, icônes, ajout et modification à la main, compléter la fiche (Wikipédia, Wikidata, RAWG), jaquettes SteamGridDB, sauvegarde, retour système, texte à 200 % et contraste élevé, orientation libre, boutons d'action, Réglages en groupes, fiche en onglets, version à jour à l'ouverture, écran « À venir » et « Sortis » (héros, feuille d'éphéméride, lignes, grille), console prévue, onglets empilés, compte à rebours à 206 px.
- Reste, dans `RESTE-A-FAIRE.md` : le webhook Discord et « Message TEST », le cron de 5 h 30 (sonnerie en mode Ne pas déranger comprise), la suppression de la branche `socle-pr1`, et les écarts connus du code (slugs de plateformes, réponses fabriquées des tests, données de `verif:ui`).

### Fiche : jaquette en affiche sur fond flou — 13/12/2026

- Demande d'Antoni : agrandir la jaquette dans la fiche ouverte. Cinq maquettes à 412 px sur la vraie fiche (jaquette de 64, 112, 148 et 168 px, ou grande seulement dans « À propos »), choix : **A3**, l'affiche centrée de 168 px sur un fond flou.
- Écart avec la maquette, signalé à Antoni : celle-ci n'avait pas de flou réel (un dégradé sur une copie agrandie de l'image, qui répétait le texte de la jaquette derrière le titre). Le code applique un vrai `filter: blur(22px)` et un fondu vers la couleur du panneau. Le premier essai avait mis le fondu sous l'image (titre peu lisible en thème clair) : corrigé par un ordre d'empilement explicite, vu sur capture.
- Image : `cover_big_2x` au lieu de `cover_big` pour l'en-tête. Mesuré sur la jaquette `co4jni` : `cover_big` 264 × 352 px et 16 Ko, `cover_big_2x` 528 × 704 px et 51 Ko, `1080p` 810 × 1080 px et 105 Ko (utilisée pour le zoom).
- Place : l'affiche mesure 340 px, les onglets 49 px ; elle ne s'applique que si la fiche mesure au moins 16 rem de large (requête de conteneur) et l'écran au moins 650 px de haut (429 px d'en-tête et d'onglets, plus 200 px de contenu minimum, mon choix, plus 16 px de marge). Au-dessous, l'en-tête compact d'avant. Sans cela, mesurée à 700 px d'écran, l'affiche rétrécissait à 311 px et rognait son titre : elle ne rétrécit plus (`flex: none`).
- Sécurité : le fond est une seconde `<img>` masquée aux lecteurs d'écran, jamais une adresse recopiée dans du CSS (l'adresse vient du stockage ou du réseau).
- Vérifié : contrôle `verif:ui` (jaquette de 168 px et fond flou sur une fiche large, 64 px sans fond sur une fiche étroite, 200 px de contenu au moins), lint, 278 tests, `verif:ui` complet. Rien n'a été regardé sur le S26 ni le PC.

### Jaquette de la liste agrandie à 56 px — 13/12/2026

- Demande d'Antoni : agrandir légèrement la jaquette de la liste. Cinq niveaux en maquette sur la vraie liste à 412 px (40, 48, 56, 64, 72 px), choix : **N2, 56 px**, dans « À venir » (liste et par console) et dans « Sortis » (même composant ; la grille et le héros ne changent pas).
- Mesuré à 412 px : la ligne passe de 75 à 86, 97, 109 ou 120 px selon le niveau, et le titre de 197 à 189, 181, 173 ou 165 px de large. Le choix de 56 px donne une ligne de 97 px (+22 px).
- Image : `cover_big` (264 px) déjà utilisée, suffisante jusqu'à environ 88 px CSS à trois pixels par pixel : rien de plus à télécharger.
- Piège évité : à 200 % de texte, le titre ne mesure déjà que 125 px à 412 px, et 56 px de jaquette l'auraient ramené à 109 px. La taille de 56 px ne s'applique donc que si la liste mesure au moins 16 rem de large (requête de conteneur, qui suit le texte agrandi, contrairement à une requête de média en rem) ; sinon 40 px, comme avant. La règle qui retire la jaquette sous 20 rem d'écran est inchangée.
- Vérifié : contrôle `verif:ui` (56 px pour une liste d'au moins 16 rem, 40 px sinon, dans « À venir » et « Sortis »), vu échouer sur le code d'avant, puis lint, 278 tests et `verif:ui` complet. Rien n'a été regardé sur le S26 ni le PC.

### Jaquette du héros agrandie à 96 px — 13/12/2026
- Demande d'Antoni : une jaquette de héros plus grande que celle de la liste (56 px, elle en faisait déjà 66). Cinq niveaux en maquette sur la vraie appli à 412 px (66, 80, 96, 112, 128 px), choix : **96 px**, image `cover_big_2x`.
- Mesuré à 412 px : le héros passe de 234 à 254, 277, 299 ou 322 px de haut selon le niveau, et le titre long de 222 à 208, 192, 176 ou 160 px de large (à 360 px : 170, 156, 140, 124, 108 px). Le choix de 96 px donne un héros de 277 px (+43 px).
- Image : la `cover_big` (264 px, 16 Ko) serait floue au-delà d'environ 88 px CSS sur un écran dense ; le héros charge la `cover_big_2x` (528 px, 51 Ko), trois jaquettes au plus.
- Taille par requête de conteneur (96 px si le héros mesure au moins 20 rem de large, 66 px sinon) : une `@media` en rem ignore le texte agrandi du système. Le dépassement garde le rapport de la jaquette (26 px pour 96 px, comme 18 pour 66). Sous 20 rem d'écran, la jaquette reste masquée.
- Vérifié : contrôle `verif:ui` (96 px et `cover_big_2x` pour un héros d'au moins 20 rem), vu échouer sur le code d'avant (« 66 px pour un héros de 23.8 rem (attendu : 96 px) » et « cover_big (attendu : cover_big_2x) »), puis lint, 278 tests et `verif:ui` complet sans constat. Rien regardé sur le S26 ni le PC.

### Nouvelle icône : chronomètre et manette — 13/12/2026
- Demande d'Antoni : une icône fournie par lui, un chronomètre avec une manette d'arcade, en deux versions (boîtier noir sur fond blanc, boîtier blanc sur fond noir). Sa première image (JPEG, coins arrondis et ombre) a été remplacée par un PNG des deux chronomètres sur fond gris.
- Choix d'Antoni : version noire pour l'installation, une image par thème dans l'en-tête, fusion après son accord sur le rendu.
- Fabrication : chaque chronomètre est détouré du fond gris (propagation du fond depuis les bords, contour lissé puis rogné de 9 px pour la version blanche et 13 px pour la noire, pour éliminer la frange grise de la source), puis posé sur un fond uni. Icônes d'installation : fond `#0a0d0f` (celui de l'appli), chronomètre à 46 % du rayon pour l'icône normale et 40 % pour la maskable, dont tout point reste dans le cercle de la zone sûre. Les quatre PNG sont opaques (RVB). En-tête : deux PNG de 144 px détourés sur transparent (`entete-sombre.png`, `entete-clair.png`). `favicon.svg` est supprimé, le favicon est l'icône de 192 px.
- Limite de la source : le détourage laisse un très léger flou de contour sur la version au boîtier noir, visible seulement en zoom. Un SVG ou un PNG sur fond transparent de la part d'Antoni l'éviterait.
- Piège évité : les fichiers sont servis par le cache d'abord (service worker). Une icône changée sous le même nom aurait donc été ignorée ; le cache passe de `v1` à `v2`.
- Vérifié : trois tests ajoutés (icônes de la bonne taille et opaques, en-tête à une image par thème avec transparence, cache différent de `v1`), vus échouer sur le code d'avant ; contrôle `verif:ui` du logo d'en-tête (une seule image visible, celle du thème, chargée, 36 px), vu échouer sur le code d'avant (« aucune image visible ») ; puis lint, 281 tests et `verif:ui` complet sans constat. Rien regardé sur le S26.

### Titre de l'en-tête : « Game_Timer » en Pixelify Sans — 13/12/2026
- Demande d'Antoni : écrire « Game_Timer » et proposer des polices de jeu rétro. Six maquettes à 412 px en sombre et en clair (JetBrains Mono actuel, Press Start 2P, Silkscreen, VT323, Pixelify Sans, Jersey 10, Orbitron). Choix : **Pixelify Sans** (variante D). Antoni voulait d'abord l'ajouter à la PR de l'icône, déjà fusionnée : c'est donc une PR à part.
- La police est embarquée comme JetBrains Mono (fichier woff2 de 7,9 Ko, graisse 700, jeu « latin », copié du paquet Fontsource 5.3.1 sans l'ajouter aux dépendances), sa licence OFL est ajoutée à `public/fonts/OFL.txt`. Aucune requête vers un serveur tiers.
- Le titre n'est plus forcé en capitales (« Game_Timer » tel quel), à 1,625 rem au lieu de 1,5 rem pour garder une taille de lettre comparable ; le « _ » prend la couleur d'accent. Le nom lu par un lecteur d'écran reste « Game Timer, remonter en haut de la page ».
- Non changé : le nom de l'appli installée (manifeste), le titre de l'onglet et le texte des messages Discord restent « Game Timer ». À décider avec Antoni.
- Vérifié : deux tests (police valide avec sa licence ; feuille de style qui charge la police depuis le dépôt), vus échouer sur le code d'avant, et un contrôle `verif:ui` du titre (texte, famille de police, police chargée), vu échouer sur le code d'avant (« GAME TIMER » au lieu de « Game_Timer »), puis lint, 283 tests et `verif:ui` complet sans constat. Rien regardé sur le S26.

### Signe des changements de date sur les cartes — 13/12/2026
- Demande d'Antoni : afficher quelque chose sur la carte d'un jeu reporté et sur la fiche ouverte. Maquettes puis choix : pastille « REPORTÉ +N j » sous le titre dans la liste, pastille « +N j » sur la jaquette dans la grille, pastille et ancienne date barrée dans le héros, bandeau et ancienne date barrée dans la fiche. Trois variantes de la même pastille : report (violet), sortie avancée (vert), date redevenue vague (gris pointillé).
- Règles : la pastille n'apparaît que si la carte montre la console qui a changé (une Switch 2 non reportée ne dit pas « reporté » parce que la version PC l'est), pendant 30 jours après le constat ; la fiche la garde tant que le changement décrit la date actuelle. Discord et Worker inchangés.
- Code : `signeReport` et `detailReport` dans `actualiser.js` (le texte de la fiche remplace `texteReport`), `joursEntre` dans `dates.js`, trois jetons de couleur par thème dans `index.css`.
- Vérifié : tests unitaires vus échouer avant le code (dont les nuits de changement d'heure), contrôles `verif:ui` vus échouer sur l'ancien code, puis passage complet « Rien à signaler ». Une première passe avait échoué parce que mon jeu de test était sur une console non cochée : corrigé dans le script. Pas regardé sur le S26.

### Lien « Voir le trailer » dans la fiche — 14/12/2026
- Demande d'Antoni : un lien automatique vers le trailer YouTube dans chaque fiche. Deux méthodes proposées (recherche YouTube, ou vidéo donnée par IGDB avec repli sur la recherche) ; choix : la recherche, bouton tonal avec icône de lecture, dans l'onglet À propos sous la description.
- `urlTrailer(titre)` (`src/lib/trailer.js`) construit `youtube.com/results?search_query=<titre> official game trailer`, titre encodé, espaces réduits, coupé à 200 caractères. Le bouton est un vrai lien (`<a>`, `target="_blank"`, `rel="noopener noreferrer"`, texte masqué pour lecteur d'écran « s'ouvre sur YouTube, dans un nouvel onglet »), visible même sans description. Icône `lecture` Material Symbols arrondie (play_arrow, paquet `@material-symbols/svg-400` 0.51.0, tracé copié, rien chargé à l'exécution).
- Non fait : lien direct vers la vidéo (une route du Worker et des jeux sans vidéo chez IGDB) et lecteur intégré (traceurs de YouTube). Le bouton fonctionne aussi pour les jeux ajoutés à la main.
- Vérifié : 3 tests (adresse, encodage, longueur) vus échouer avant le code ; contrôle `verif:ui` du lien (adresse, nouvel onglet, `noopener noreferrer`, 48 px de haut) vu échouer sur l'ancien code, puis passage complet « Rien à signaler » ; capture regardée à 412 px (sombre et clair), 206 px et 412 px à texte 200 %. Une première passe avait échoué par erreur de mon contrôle (il attendait « Alpha Quest » alors que la fiche ouverte était « Kilo Jour J »). Pas regardé sur le S26.

### Textes plus courts, deuxième passe — 14/12/2026
- Demande d'Antoni : vérifier si les textes du site sont trop longs, avec un tableau avant/après. 22 textes resserrés après son accord (sauvegarde, fiche, réglages, messages d'actualisation, de mise à jour et d'erreur, libellés pour lecteur d'écran), environ 27 % de caractères en moins sur ces textes (mesuré sur les chaînes du tableau). Les erreurs gardent toutes leur geste de correction ; le Worker et les messages Discord ne changent pas.
- Écart avec le tableau : dans Réglages, les deux lignes des machines ne sont pas fusionnées. « Consoles suivies (au moins une). » reste affiché et « La dernière reste activée. » reste une annonce pour lecteur d'écran (role=status) quand il ne reste qu'une machine : fusionner aurait retiré cette annonce.
- Vérifié : le test du résumé d'actualisation et trois contrôles `verif:ui` (fiche, console d'achat, message de mise à jour) mis à jour d'abord et vus échouer sur l'ancien code ; puis lint propre, 289 tests, `verif:ui` complet « Rien à signaler ». Pas regardé sur le S26.

### Délai maximum sur l'actualisation et la vérification de version — 14/12/2026
- Audit de robustesse demandé par Antoni (lecture ciblée du code : stockage, écritures, dates, réseau, Worker). Écart principal : `chargerJeuxParLots` et la vérification de version n'avaient aucun délai maximum ; une requête avalée par le réseau laissait `majRef` vrai, le bouton « en cours » sans fin et plus aucune actualisation avant un rechargement. Antoni a validé un délai de 20 s (choix, pas une mesure).
- `signalAvecDelai` et `DELAI_RESEAU_MS` dans `api.js` (`AbortSignal.timeout`, `TimeoutError`, disponible dans tous les navigateurs depuis avril 2024 d'après la doc MDN lue le 14/12/2026 ; compté en temps actif) ; un signal donné par l'appelant garde la main. Chaque lot a son propre délai. Si le délai tombe pendant la lecture du corps, l'erreur « Relais injoignable » est levée au lieu d'une liste vide prise pour un succès. `lireSiteDeploye` (`miseajour.js`) porte le même délai pour la vérification de version.
- Non fait : les autres appels de `api.js` (recherche, copie de la liste, fiches Wikipédia et RAWG) n'ont pas encore de délai ; les appels du Worker vers IGDB, Twitch, SteamGridDB et Discord non plus (Cloudflare coupe à sa limite).
- Audit, accepté par Antoni : le Worker ne vérifie que l'en-tête `Origin` (falsifiable avec `curl`), les routes IGDB et SteamGridDB peuvent donc consommer le quota ; appli à un seul utilisateur, pas de correctif gratuit simple. Date `ajouteLe` illisible rangée à 1970 : écart très faible, non corrigé.
- Vérifié : 4 tests vus échouer sur l'ancien code (délai sur le réseau avalé, sur le corps avalé, sur la vérification de version, signal de l'appelant), puis lint propre, 295 tests, `verif:ui` complet « Rien à signaler ». Le délai lui-même n'a pas été éprouvé sur un vrai portail Wi-Fi ni sur le S26. Le minuteur de `AbortSignal.timeout` ne garde pas Node en vie : les tests ajoutent un minuteur de garde.

### Nom « Game_Timer » partout — 14/12/2026
- Question restée ouverte depuis la police de l'en-tête (13/12/2026) : Antoni choisit « Game_Timer » partout. Changés : manifeste (`name` et `short_name`), `<title>` de `index.html`, titre de chaque vue (« À venir · Game_Timer »), messages Discord du Worker (pied du message et « Ouvre Game_Timer pour tout voir. »), textes de l'appli qui nomment l'appli (refus d'un fichier de sauvegarde).
- Exception : le nom accessible du bouton de l'en-tête reste « Game Timer, remonter en haut de la page » : un lecteur d'écran lirait le tiret bas à voix haute (« Game underscore Timer »). Non changés : l'historique (`JOURNAL.md`), `README.md` hors de cette mention, `CLAUDE.md`, le nom du paquet et le dépôt.
- Discord : un seul tiret bas dans chaque chaîne, donc pas de mise en italique du Markdown. Le Worker se redéploie par la CI après la fusion ; aucun message réel n'a été envoyé.
- Vérifié : quatre tests (manifeste, titres de vue, refus de sauvegarde, message Discord) et le contrôle `verif:ui` des titres vus échouer sur l'ancien code, puis lint propre, 296 tests, `verif:ui` complet « Rien à signaler ». Pas regardé sur le S26.

### Fiche : barre d'onglets à segments et trois panneaux redessinés — 14/12/2026
- Antoni a choisi les variantes sur maquettes : barre « T1 » (segments, sans icône, comme les choix d'affichage), À propos « A2 » (infos en cartes), Sorties « S1 » (la carte de chaque console est aussi le choix « ma console »), Gérer « G2 » (« Supprimer ce jeu » seul dans un cadre « Zone dangereuse »).
- `Fiche.jsx` : `Segments` n'est plus utilisé dans la fiche (le choix de la console prévue passe dans `CartesSortie.jsx`, un groupe de boutons radio : une carte par console, puis « Aucune », flèches du clavier comme `Segments`) ; `LigneSortie.jsx` exporte `ContenuSortie`, partagé avec les cartes. Le trailer passe dans `FicheInfos` (enfant), entre les cartes d'infos et la source ; sa règle `.fiche__infos a` ne vise plus que le lien de la source (le bouton gardait sinon la couleur d'accent sur son fond tonal : 3,47:1 mesuré en sombre).
- Retirés : le titre « Console prévue », la ligne « Autres sorties : … » (toutes les dates sont dans les cartes) et la note « Supprimer garde 5 secondes pour annuler. », devenue « 5 secondes pour annuler. ».
- La carte choisie garde le fond de la fiche (contour d'accent, rond plein, « Ma console ») : les couleurs du compteur sont mesurées sur ce fond, pas sur le fond d'accent de la maquette.
- À 206 px la première version rognait les cartes et coupait « Supprimer » (la fiche rogne ce qui dépasse, sans défilement, donc `verif:ui` ne le voyait pas). Corrigé : colonne `minmax(0, 1fr)`, compteur qui retourne à la ligne, icône du bouton Supprimer au-dessus du libellé sous 16 rem.
- Vérifié : 7 contrôles `verif:ui` vus échouer sur l'ancien code (barre non segmentée, infos en cartes, trailer pleine largeur après les cartes et source en dernier, zone dangereuse, cartes de choix, états cochés), puis 2 autres vus échouer sur la première version à 206 px (débordement du panneau, mot « Supprimer » coupé) ; lint propre, 296 tests, `verif:ui` complet « Rien à signaler » (deux thèmes, 360, 412, 900, 206, texte 200 %). Pas regardé sur le S26 ni le PC.

### Fiche : fond presque net et titre en blocs tonals — 14/12/2026
- Antoni voulait mieux voir la jaquette floutée du fond de l'en-tête. Maquette à 4 niveaux : il retient « N3 » (flou 4 px au lieu de 22, zoom 1,06 au lieu de 1,3, voile 10 % au lieu de 35 %, fondu jusqu'à la couleur de la fiche à 100 % au lieu de 75 %), puis demande que le titre et le compte à rebours soient dans un bloc tonal et choisit la variante « V3 » (deux blocs).
- `index.css` : dans l'en-tête à affiche, le titre (`h2`) est un bloc `--accent-conteneur` pleine largeur, le compte à rebours et les notes (`p`) des puces `--elevated` à filet, centrées ; le bandeau de report est étiré à la largeur du bloc. « Tout dans le bloc » : aucune ligne de l'en-tête ne reste posée sur l'image. Le mode compact (téléphone couché, 206 px) est inchangé.
- Vérifié : contrôle `verif:ui` (chaque texte de l'en-tête a un fond plein) vu échouer sur l'ancien code (« Kilo Jour J » et « 1/6 · Sorti le 1/6 » sans fond), puis lint propre, 296 tests, `verif:ui` complet « Rien à signaler » (contraste général compris). Les jaquettes de la vérification sont des aplats gris : l'effet du flou n'a pas été vu sur une vraie jaquette, ni sur le S26.

### Barre du héros : mini-héros — 14/12/2026
- Capture d'Antoni (S26) : la barre collée sous l'en-tête était une bande unie « Titre · compteur » dont le compteur était rogné à droite quand le titre était long. Maquette à 4 variantes (et l'actuelle) : il choisit « B1 · Mini-héros » et, pour un titre long, « compteur seul sous 22 rem ».
- `Hero.jsx` (`BarreHeros`) : fond de jaquette (`<img>` floutée à 4 px, voile 10 %, fondu vers le panneau, comme l'en-tête de la fiche), petite jaquette de 36 px, titre dans un bloc tonal bleu qui se coupe par « … », compte à rebours dans une puce neutre qui ne se coupe pas ; le « · » décoratif disparaît. Barre de 64 px (48 px avant). `index.css` : le titre se masque sous 22 rem de contenu (requête de conteneur ; 18 rem avant).
- Seuil : 22 rem de contenu = environ 384 px d'écran avec les marges de 16 px, donc à 360 px la barre ne montre que la jaquette et le compteur, et sur un S26 en 412 px le titre est visible. Demandé tel quel par Antoni ; à regarder sur l'appareil.
- Vérifié : la barre n'avait aucun contrôle `verif:ui`. Nouveau contrôle (barre de 60 px au moins, fond et petite jaquette présents, titre visible dès 22 rem de contenu et masqué en dessous, titre en bloc plein de 12 px de rayon, puce pleine, compteur jamais rogné) vu échouer sur le code d'avant (30 constats), puis lint propre, 296 tests, `verif:ui` complet « Rien à signaler ». Pas regardé sur le S26 ni avec de vraies jaquettes (celles de la vérification sont des aplats gris).

### Haut du héros : fond de jaquette, jaquette +14 px, sans trait du bas — 14/12/2026
- Demande d'Antoni : refaire le haut du héros (pas le billet) dans l'esprit de la fiche et de la barre ; variante V1 choisie, jaquette qui dépasse « un petit peu », trait de couleur du bas retiré pour tous les cas.
- `Hero.jsx` : un `.hero__haut` (image floutée à 4 px, voile 10 %, fondu vers le panneau) derrière le haut de la carte ; titre en bloc tonal bleu, signe de changement de date en puce neutre ; la jaquette dépasse de 14 px (10 px quand le héros mesure moins de 20 rem). Le dégradé `::after` de 3 px en bas de la carte est supprimé.
- Vérifié : contrôle `verif:ui` « haut du héros » (dépassement, fond, trait absent, textes sur fond plein, rayon du titre), vu échouer sur l'ancien code ; sous 20 rem la jaquette est masquée, le dépassement n'y est donc pas mesuré. Lint propre, 296 tests, `verif:ui` complet « Rien à signaler ». Rien regardé sur le S26 ni avec de vraies jaquettes.
- Corrigé avant fusion : la CI a trouvé le bouton « 3/3 » à 0,5 px du titre à 412 px et texte 200 % (le local ne signalait rien, le contrôle ignore les chevauchements). Deux causes : la colonne de la tête s'élargissait au contenu le plus large (bandeau de report) et sortait de son `padding-right` (`grid-template-columns: minmax(0, 1fr)`), et la pastille « 3/3 » dépassait de son bouton de 48 px (bouton `min-width`, place réservée `max(48 px, 2,4 rem)`). Limite connue du contrôle des cibles proches : il ne voit pas deux cibles qui se chevauchent.

### Réglages en accordéon, Apparence à l'entrée — 14/12/2026
- Demande d'Antoni : le chevron Apparence toujours ouvert ; en ouvrir un ferme le précédent, un seul ouvert à la fois ; à chaque retour dans Réglages, seul Apparence ouvert. Choix : l'alerte reste visible dans le résumé et le point d'état du groupe replié, sans le rouvrir de force.
- `groupes-reglages.js` : `ouverturesInitiales` (plusieurs groupes ouverts d'office) remplacé par `groupeInitial` et `basculerGroupe` (un seul identifiant ouvert ; un nom inconnu retombe sur Apparence). `Reglages.jsx` porte un seul identifiant au lieu d'une table.
- Vérifié : nouveaux contrôles `verif:ui` (à l'entrée seul Apparence ouvert ; un seul groupe ouvert après avoir ouvert chacun des cinq autres), 9 constats vus sur l'ancien code ; la mesure « tout déplié » (impossible en accordéon) est remplacée par une étape par groupe. Cette mesure par groupe a révélé un défaut jusque-là caché : les lignes de machines étaient à 4 px l'une de l'autre (sous les 8 px exigés), écart porté à 8 px. Lint propre, 297 tests, `verif:ui` complet « Rien à signaler ». Rien regardé sur le S26.

### Billet du héros : feuille C3b — 14/12/2026
- Demande d'Antoni : le billet (feuille d'agenda et compte à rebours) du héros était trop haut. Maquettes (A à D, puis C, puis C3) : choix **C3b**, le billet garde son cadre.
- `Ephemeride.jsx` : le mois passe dans un bandeau vertical sur le bord, le jour est gros, la semaine et l'année (hors année en cours) sont sur une seule ligne sous le jour ; `.eph` et `.billet` (marge de 8 px au lieu de 12) refaits dans `index.css`. Les textes restent à 12 px au moins (seuil de l'outil).
- Vérifié : nouveau contrôle `verif:ui` « billet du héros » (mois vertical, semaine et année sur une ligne, billet de moins de 92 px, la hauteur d'avant mesurée) vu échouer sur l'ancien code, 3 constats ; l'année est absente des données de test, elle est greffée sur une copie de la feuille. Lint propre, 297 tests, `verif:ui` complet « Rien à signaler ». Rien regardé sur le S26.

### Consoles dans l'en-tête de la fiche — 14/12/2026
- Demande d'Antoni (capture S26 de la fiche, onglet À propos) : voir les consoles où le jeu sort, ou celle qu'il a choisie, sans passer par « Sorties », même en doublon. Maquette à 3 variantes, choix : **une date par console**, retour à la ligne quand il y en a beaucoup, fusion jusqu'au bout.
- `Fiche.jsx` : sous le titre, une liste `fiche__consoles` d'une pastille par console (`nom` en `nowrap`, date en `libelleDate`), la console prévue en `pastille--prevue` avec un texte masqué « (console prévue) » ; placée après le bouton Fermer pour qu'il reste à côté du titre. CSS : rangée pleine largeur, `order: 4` (le titre est à 0, ou à 3 quand la fiche est étroite).
- Retour d'Antoni : en thème clair l'anneau de la maquette (blanc) ne se voyait pas. Anneau en couleur du texte (sombre en clair, clair en sombre) ; nouveau contrôle `verif:ui` : anneau à 3:1 au moins contre le fond (WCAG 1.4.11).
- Défauts trouvés en vérifiant : à texte 200 % la rangée poussait le bouton Fermer sur une troisième ligne et rognait l'onglet (le contrôle « Reprendre les dates d'IGDB » ne pouvait plus cliquer), et à 206 px les pastilles passaient avant le titre : corrigés (rangée à part, `order`). Vérifié : contrôle « consoles de l'en-tête » (texte des pastilles, aucune entourée au départ, Switch 2 seule après le choix, anneau ≥ 3:1) vu échouer sur l'ancien code ; lint propre, 297 tests, `verif:ui` complet « Rien à signaler ». Rien regardé sur le S26.

### Barre d'affichage compacte — 14/12/2026
- Demande d'Antoni (idée 1 des maquettes « autres idées de design ») : la ligne « Affichage : Liste ⌄ » + le filtre, puis les segments sur une 2e ligne quand la barre est ouverte, coûtaient 56 px avant la première ligne de la liste. Il a gardé le repli (« Garder le repli, barre compacte quand ouvert »).
- `App.jsx` : les segments entrent dans la ligne de la barre (même parent que le bouton de repli et le filtre), la barre porte `barre-vue--ouverte` quand elle est ouverte. Le bouton de repli prend le nom « Affichage : <mode>, replier » quand elle est ouverte (le nom contient le texte visible, même quand il est caché).
- `index.css` : requête de conteneur à `calc(13.5rem + 112px)` (trois segments de 4,5 rem, deux boutons de 48 px, deux écarts de 8 px : la requête n'accepte pas `var()`). Au-dessus : segments, filtre puis chevron seul sur une ligne. En dessous (360 px : 294 px de large, texte à 200 %) : la mise en page empilée d'avant, sans régression.
- Mesuré : à 412 px la barre ouverte passe de 105 à 49 px de haut ; à 360 px elle reste à 105 px (elle ne tient pas sur une ligne).
- Nouveau contrôle `verif:ui` « barre d'affichage » (vu échouer sur l'ancien code : 3 constats) : segments, filtre et repli sur la même ligne à 412 px et plus, nom du bouton de repli.

### Grille à 2 ou 3 colonnes, choix en icônes — 14/12/2026
- Demande d'Antoni (idée 3 des maquettes) : garder la grille à 2 colonnes et ajouter celle à 3 colonnes, choisies par un 4e segment. Mesuré avec des libellés écrits : à 412 px les 4 segments passaient en 2 rangées (barre ouverte à 96 px au lieu de 49), ce qui annulait le gain de la barre compacte sur « À venir ». Il a choisi « 4 segments en icônes seules, sans libellé ».
- `reglages.js` : `AFFICHAGES` = liste, grille, grille3, console (« À venir »), liste, grille, grille3 (« Sortis »). `grille` reste la grille à 2 colonnes (clé déjà stockée) : aucun réglage ni sauvegarde existants ne change. Tests de lecture, d'écriture et de restauration d'une sauvegarde, vus échouer d'abord.
- `Icone.jsx` : icône `grille3` = `view_module` de Material Symbols (variante arrondie, graisse 400, dépôt officiel de Google, Apache-2.0), embarquée comme les autres.
- `Segments.jsx` : option `iconeSeule` : le libellé devient `aria-label`, le segment garde 48 px ; `App.jsx` : libellés « Liste », « Grille 2 », « Grille 3 », « Console » (nom lu par TalkBack et affiché dans le bouton fermé).
- `index.css` : `.grille--3` en 3 colonnes si la liste mesure au moins 16,5 rem + 16 px (trois cartes de 5,5 rem), 4 colonnes quand le rail est là (600 px), sinon 2 colonnes comme l'autre grille ; seuil de la barre compacte repassé à 304 px (4 icônes de 48 px + deux boutons + deux écarts), donc 412 px tient sur une ligne, 360 px (294 px de large) reste empilé.
- `verif:ui` : noms lus par `aria-label`, « Grille 2 » et « Grille 3 » (nombre de colonnes mesuré : 3 à 360 et 412 px, 4 à 900 px, 2 à 206 px et à texte 200 %).

### Repères de période dans la liste « À venir » — 14/12/2026
- Demande d'Antoni (idée 2 des maquettes), lecture validée : « Aujourd'hui, Cette semaine, puis un repère par mois civil » ; les dates vagues et sans date vont à la fin sous « Date à préciser ».
- `periodes.js` (nouveau, pur) : `periodeDe(rang, aujourdhui)` et `grouperParPeriode(jeux, machines, maintenantMs, options)`. Le rang vient de `rangProche`, celui qui trie déjà la liste : les groupes se suivent, l'ordre des jeux ne change jamais. Aujourd'hui = 0 jour, Cette semaine = 1 à 7 jours, mois civil au-delà ; jours comptés en jours civils de Paris (`joursEntre` sur des dates ISO). `moisAnnee` ajouté à `dates.js`.
- `App.jsx` : repères seulement en mode Liste, onglet « À venir », tri par date ; un `li.periode` avec un `h3` (titre pour les lecteurs d'écran) et le nombre de jeux. Ni grille, ni Sortis, ni autre tri.
- `index.css` : `.periode` reprend le style h3 existant (capitales, atténué), un filet derrière, le nombre à droite ; aucune zone tactile.
- Tests (vus échouer d'abord) : groupes, ordre conservé, liste vide, passages à l'heure d'été (28/3/2027) et d'hiver (31/10/2027) à 23 h 30 la veille ; contrôle `verif:ui` (repères attendus sur les données de test, absents en grille et dans Sortis, vu échouer sans le rendu).

### Barre d'affichage permanente, sans repli — 15/12/2026
- Demande d'Antoni (captures du S26) : supprimer le chevron et le bouton « Affichage : Liste », ne garder que les quatre boutons d'affichage en permanence plus le filtre. Cela annule son choix du 14/12 (« garder le repli »), il le sait : le plan et la contrepartie lui ont été donnés avant le code.
- `App.jsx` : la barre est les quatre segments puis le bouton Filtres, sans état de repli. `index.css` : barre en `flex-wrap` (une ligne dès 360 px : quatre icônes de 48 px + le filtre + un écart de 8 px = 248 px pour 294 px de liste ; à 206 px le filtre passe sous les icônes), règles de la barre ouverte, du bouton et du chevron supprimées.
- `reglages.js` : `lireAffichageOuvert`, `ecrireAffichageOuvert` et la clé `gt_affichage_ouvert` supprimées, avec leur test. Une clé déjà écrite dans un navigateur reste, inerte : rien ne la relit.
- Contrepartie : le nom du mode courant n'est plus écrit, seule l'icône colorée le montre ; TalkBack lit toujours le nom (aria-label).
- `verif:ui` : le contrôle « barre d'affichage » devient « icônes visibles sans rien toucher, aucun bouton de repli, icônes et filtre sur la même ligne dès 360 px » (vu échouer sur l'ancien code) ; l'étape « replié » et l'aide `regler` disparaissent.

### « Modifier la fiche » en onglets, barre d'actions fixe, aperçu de la jaquette — 15/12/2026

Demande d'Antoni : refaire l'esthétique du formulaire, variante V2 (onglets) avec aperçu de la jaquette, après maquettes (le formulaire faisait 1 759 px de haut, « Enregistrer » au bout du défilement).
- `EditionJeu.jsx` : onglets Infos / Fiche / Sorties (mêmes rôles ARIA et touches fléchées que la fiche, panneaux gardés montés donc rien ne se perd en changeant d'onglet) ; Description sur toute la largeur, développeur/éditeur et modes/série par deux (un par ligne sous 9 rem chacun) ; une carte par sortie (console et précision côte à côte, bouton icône « Retirer la sortie N » en Material Symbols `supprimer`, au lieu du texte « Retirer cette console »).
- `Feuille.jsx` : nouvelle prop `pied` : barre d'actions en bas de la feuille, le contenu défile au-dessus.
- `edition.js` : `ONGLETS_EDITION`, `ongletDeErreur`, `ongletsEnErreur`, `premierOngletEnErreur` (test vu échouer d'abord). À l'enregistrement avec erreurs, la feuille ouvre le premier onglet fautif, sauf si l'onglet ouvert en porte déjà une ; l'onglet en erreur porte « ! » et un texte masqué « (erreur) » pour TalkBack.
- Aperçu de la jaquette (`Apercu`) : adresse saisie dès qu'elle est valide, après 500 ms (choix de ma part, pas une mesure), sinon la jaquette actuelle du jeu passée par `App.jsx` (`jaquetteDe(edition, 'cover_big')`) ; un chargement raté montre le cadre vide. Aucune requête de plus tant que l'adresse n'est pas changée.
- `verif:ui` : cinq étapes (barre d'actions visible sans défiler, aperçu chargé, onglets Fiche et Sorties, erreur de titre dans un autre onglet qui renvoie sur Infos), vues échouer sur l'ancien formulaire (TimeoutError : pas d'onglet « Infos »).
- Ni Worker ni CI touchés ; aucune dépendance nouvelle.
- Demande d'Antoni en cours de lot (même PR, à sa demande) : les trois boutons « Compléter la fiche » sur une ligne, et la sélection des jaquettes dans une petite fenêtre. `CompleterFiche.jsx` : libellés courts « Wikipédia », « RAWG », « Jaquette » en trois colonnes égales (les longs mesuraient environ 187, 164 et 180 px sur 348 px disponibles ; le nom complet reste l'`aria-label`), empilés sous 16 rem ; « Jaquette » ouvre une `Feuille` par-dessus le formulaire (résultats puis grille à trois colonnes, deux sous 16 rem), un tap choisit, remplit l'adresse et referme. L'icône prévue sur les boutons est abandonnée : elle n'aurait pas tenu à 360 px.
- Défaut trouvé en route : React fait remonter `cancel` et `close` d'une feuille jusqu'à celle qui la contient ; Échap sur la petite feuille déclenchait la demande d'abandon du formulaire et celle-ci restait ouverte. `Feuille.jsx` arrête maintenant la propagation de ces deux événements. Contrôle `verif:ui` « Échap ferme la feuille seule » vu échouer avant le correctif (2 feuilles ouvertes au lieu d'1).
- `verif:ui` : trois nouvelles étapes (trois boutons sur une ligne dès 16 rem, grille dans la feuille du dessus, jaquette choisie qui referme la feuille et remplit l'adresse) et l'étape Échap ; toutes vues échouer d'abord.

### Page figée derrière une fenêtre ouverte — 15/12/2026

Signalé par Antoni : avec une fenêtre au premier plan, la page en arrière-plan monte ou descend quand on glisse. Cause : rien ne verrouillait son défilement (seul `overscroll-behavior-y: contain` sur `html`, qui ne concerne que le rechargement par tirage).
- `index.css` : `html:has(dialog[open]) { overflow: hidden }` et `overscroll-behavior: contain` sur toute fenêtre ouverte et son contenu.
- `verif:ui` : étape « Fenêtre ouverte · page figée » (`overflow` de `<html>` à `hidden`, et une molette sur la fenêtre ne déplace pas la page quand elle peut défiler) et « Fenêtre fermée · page libre ». Vues échouer d'abord sur l'ancien CSS : `overflow-y visible` et page déplacée de 400 px sous la molette.
- `scrollbar-gutter: stable` essayé puis retiré : il réservait la place de la barre même masquée et rétrécissait la barre du bas, ce que le contrôle des éléments fixes a signalé. Sur PC (barre classique) la page derrière s'élargit de la barre à l'ouverture, sous le fond grisé : non regardé sur le PC.

### Réglages : bandeau de statut, icônes de groupe, thème en vignettes — 15/12/2026

Demande d'Antoni après maquettes (A, B et C ensemble ; j'avais recommandé A et B seulement : trois changements pour un réglage qu'on touche rarement, son choix).
- Bandeau de statut (A) : `alertesReglages` (`groupes-reglages.js`, test vu échouer d'abord) ne garde que les groupes en alerte, dans l'ordre des groupes, jamais un « neutre ». Le bandeau n'apparaît que s'il y en a ; une ligne ouvre son groupe (sans bascule) et y met le focus.
- Icônes (B) : une par groupe (Material Symbols, sept tracés de plus dans `Icone.jsx`), le point d'état devient un badge sur l'icône. `Groupe.jsx` : `id` sur le bouton pour le focus.
- Thème en vignettes (C) : nouveau `Vignettes.jsx` (vraies cases radio, flèches comme `Segments`), aperçu aux couleurs de chaque thème par des jetons à part. Empilées sous 16 rem, aperçu de 40 px.
- `verif:ui` : étape « bandeau, icônes, vignettes » (bandeau seulement avec alerte, une ligne par alerte, une icône par groupe, trois cases radio de 48 px au moins, libellé qui ne déborde pas) et « Liste abîmée · bandeau » ; vues échouer d'abord. Le contrôle de débordement a trouvé « Système » qui dépassait sa vignette à 206 px (aperçu de 56 px) : ramené à 40 px.
- Aucune logique métier touchée, ni Worker, ni CI, aucune dépendance.

### Réglages › Mes machines en cartes à cocher, sur deux colonnes — 15/12/2026

Demande d'Antoni, variante M1c choisie parmi cinq (liseré de couleur).
- `Reglages.jsx` : chaque console est une carte `role="switch"` (même logique : la dernière reste activée, `aria-disabled`, nom accessible = la console) avec son nom écrit, un liseré de 6 px de la couleur de la console (`couleurDe`) et une coche seulement quand elle est suivie. Plus de pastille ni d'interrupteur glissant : les classes `.interrupteur*` sont supprimées, elles ne servaient qu'ici.
- `index.css` : deux colonnes, une seule sous 16 rem (requête de conteneur sur `.reglages`, comme les vignettes).
- `verif:ui` : étape « machines en cartes » (7 cartes, 2 colonnes dès 16 rem et 1 en dessous, 48 px au moins, liseré, coche = état, nom non coupé), vue échouer d'abord (22 constats sur l'ancien code).
- Pas touché : la logique d'activation des machines, ni Worker, ni CI, aucune dépendance. Le contraste du nom sur chaque carte est mesuré par l'outil du dépôt (texte du thème sur fond du thème, pas sur la couleur de la console).

### Logo AM.31 neutre selon le thème — 15/12/2026

Demande d'Antoni : le logo gris en clair, blanc en sombre, en gardant l'easter egg. Variante A choisie (même formule que l'ancien logo teinté, sur un neutre).
- `--logo-neutre` (blanc en sombre, `#566b7e` en clair, le gris de `--dim`) remplace `--accent-fond` dans la formule de `.am31` ; le double appui alterne toujours avec le bleu d'origine (`--logo-contour`, `--logo-remplissage`).
- Exception aux règles communes (« logo teinté à l'accent de l'appli »), décidée par Antoni et notée dans `CLAUDE.md` ; le bloc commun n'est pas modifié.
- `verif:ui` : étape « logo AM.31 neutre » (couleur calculée par thème, double appui puis retour), vue échouer d'abord sur l'ancien CSS. Le contraste du logo n'est pas mesuré par l'outil (graphique, pas du texte).

### Billet du héros : mois horizontal — 15/12/2026

Antoni a signalé sur son S26 (capture) que le mois à la verticale se coupait sur le bord de la feuille (« NV » au lieu de « JAN »). Variante A choisie sur maquette : le mois devient un bandeau horizontal de la couleur de la console, au-dessus du jour.
- `index.css` : `.eph` passe en colonne (plus de `writing-mode`, plus de rotation), bandeau `.eph__mois` pleine largeur, filet dessous.
- `verif:ui` : le contrôle « billet du héros » exige désormais un bandeau horizontal au-dessus du jour, sur toute la largeur de la feuille et sans rognage ; vu échouer d'abord sur l'ancien CSS (2 constats). La limite de hauteur du billet (moins de 92 px) est inchangée et passe.
- Je n'ai pas reproduit la coupure telle que ton S26 la rend (Chromium rend la police autrement) : le contrôle ne prouve donc que le nouveau dessin ; à constater sur le S26.

### Liseré de console visible en thème sombre — 15/12/2026

Audit de design du 15/12/2026, point 1 : sur fond sombre, le liseré de PS5, PS4, Xbox One, Switch et PC se voyait à peine (1,3:1 à 2,4:1 mesurés contre `--elevated`, PS4 le pire).
- `plateformes.js` : chaque console a un `lisereSombre` plus clair (et un gris pour une console inconnue) ; `styleConsole(cle)` donne `--console` (l'aplat, inchangé pour les pastilles : texte blanc dessus) et `--console-lisere-sombre`.
- `index.css` : en thème sombre seulement, le liseré des lignes de liste et des cartes de machines prend cette variante. Thème clair inchangé.
- Tests : `plateformes.test.mjs` exige 3:1 au moins (WCAG 1.4.11, graphique) du liseré contre `--elevated` et `--accent-conteneur` dans chaque thème, fonds lus dans `index.css` ; `verif:ui` mesure le même contraste sur les cartes réelles. Les deux sont vus échouer d'abord (PS5 1,7:1 ; 7 cartes sous 3:1 en sombre).
- Teintes choisies par calcul, pas à l'œil : à regarder sur le S26.

### « Ajouter un jeu » : titre avant les onglets — 15/12/2026

Audit de design du 15/12/2026, point 2 : dans la feuille « Ajouter un jeu », les onglets « Chercher / À la main » étaient au-dessus du titre, à l'inverse des autres feuilles.
- `Recherche.jsx` reçoit les onglets en prop `entete` et les rend sous le titre ; `App.jsx` les lui passe (même composant, mêmes options, même comportement).
- `verif:ui` : l'étape « Recherche » exige le titre au-dessus des onglets ; vue échouer d'abord (1 constat sur l'ancien code).

### Titres de jeu dans la même police — 15/12/2026

Audit de design du 15/12/2026, point 4 : un titre de jeu était en JetBrains Mono dans le héros, la barre du héros et la fiche, et en police de texte dans la liste. Antoni a choisi le sans partout.
- `index.css` : `.hero__titre` et `.barre-heros__titre` n'ont plus de `font-family` (ils prennent celle du texte, `--police`, la police système) ; `.fiche__titre h2` la redéclare (les `h2` sont en mono par défaut, pour les en-têtes de section, qui ne changent pas).
- `verif:ui` : l'étape « Titres de jeu · même police » compare la police calculée du héros, de la barre et de la fiche à celle de la liste ; vue échouer d'abord (3 constats).
- Note : la police « sans » de l'appli est la police système (`system-ui`), pas Inter comme je l'avais écrit en proposant ce point.

### Grille à 3 colonnes plus aérée — 15/12/2026

Audit de design du 15/12/2026, point 7 : dans la grille à 3 colonnes, « 11 h 59 min 56 s » se coupait sur deux lignes et un titre long prenait trois lignes ou plus.
- `compteur()` accepte `{ sansSecondes }` : mêmes paliers, sans la fin « 56 s » (sous une minute : « < 1 min »). `Compteur` et `CarteGrille` le relaient (`dense`), App le passe seulement en grille 3.
- `index.css` : dans la grille 3, le titre se limite à deux lignes (`line-clamp`) ; le nom complet reste dans le nom accessible du bouton.
- Tests : un test unitaire de `compteur` sans secondes (vu échouer) et un contrôle `verif:ui` (aucune seconde dans la grille 3 ; un titre long greffé sur la première carte ne dépasse pas deux lignes, 7 lignes avant). L'horloge de la page bat toujours à la seconde quand une carte est à moins de 24 h : pas touchée.

### Fiche : jaquette de l'en-tête à 128 px — 15/12/2026

Audit de design du 15/12/2026, point 3 : l'en-tête de la fiche prenait la moitié de l'écran avant le contenu. Variante B1 choisie sur maquette : même mise en page (affiche centrée, fond presque net), jaquette de 168 px ramenée à 128 px.
- `index.css` : `.fiche__tete--affiche .jaquette { width: 128px }` ; le compact (64 px) et le seuil de 650 px de haut ne changent pas.
- `verif:ui` : l'étape « affiche » attend 128 px (vue échouer sur l'ancien CSS : 168 px). L'image reste `cover_big_2x` : 528 px pour 128 px CSS, soit assez pour un écran à 4 pixels par pixel CSS.

### « Actualiser » dans l'en-tête de Réglages — 15/12/2026

Audit de design du 15/12/2026, point 6 : l'en-tête changeait d'un écran à l'autre (À venir : Actualiser et « + » ; Sortis : Actualiser ; Réglages : rien). Option B choisie : Actualiser sur les trois écrans, « + » seulement sur À venir.
- `App.jsx` : le bloc d'actions s'affiche sur « À venir » ou dès que la liste n'est pas vide ; Actualiser s'affiche quand la liste n'est pas vide (comme avant), « Ajouter un jeu » seulement sur « À venir ».
- `verif:ui` : l'étape « Réglages · en-tête » (un Actualiser, pas de « + ») est vue échouer d'abord ; un contrôle « liste vide » exige que « Ajouter un jeu » reste dans l'en-tête quand la liste est vide (c'est le seul moyen d'ajouter le premier jeu) et qu'Actualiser n'y soit pas : vu échouer sur une première version du changement qui retirait le « + » d'une liste vide.

### Rampe des paliers identique dans les deux thèmes — 15/12/2026

Audit de design du 15/12/2026, point 5 : en clair, la languette « J-1 » et les bandeaux de la grille prenaient des fonds assombris (orange devenu rouille) avec du texte blanc, si bien qu'un palier ne se reconnaissait plus d'un thème à l'autre. Choix d'Antoni : mêmes fonds vifs dans les deux thèmes, texte noir dessus.
- `index.css` : nouveaux jetons `--p-fond-*` (valeurs du thème sombre, définis une fois, donc partagés) et `--sur-palier` (#05080a) ; `.palier--*` pose `--c` depuis ces jetons ; `.ligne-jeu__jalon` et `.grille__bandeau` prennent `--sur-palier`. Les jetons `--p-*` restent la couleur du texte des compteurs, des tuiles et du jour du héros (assombris en clair).
- `verif:ui` : `fondsPaliers` compare le fond calculé de chaque languette et bandeau aux teintes attendues et exige 4,5:1 pour le texte ; vu échouer d'abord en clair (sorti, heures, semaine, mois) sur l'ancien CSS.

### Relais : plafond de listes, pagination du KV, titres échappés — 21/12/2026

Audit du 21/12/2026, point 1 : l'en-tête `Origin` se falsifie, donc n'importe qui connaissant l'adresse du relais pouvait créer des listes, épuiser le quota KV et faire poster le cron dans le salon.
- `worker/index.js` : au plus 20 listes (`LISTES_MAX`), compté seulement à la création ; une liste connue se met toujours à jour. `clesKv` suit toutes les pages de `list()` (1 000 clés par page).
- `worker/discord.js` : `echapper` neutralise la mise en forme Discord dans les titres, qui viennent d'une liste reçue par le réseau.
- 3 tests, vus échouer sans les correctifs. La clé d'accès au relais fait l'objet d'une PR à part.

### Clé d'accès au relais — 21/12/2026

Audit du 21/12/2026, point 1 (suite) : l'en-tête `Origin` ne protège rien, un `curl` le falsifie.
- Worker : dès que le secret `CLE_RELAIS` existe, toute route refuse (403) une requête sans la bonne clé dans `X-Cle-Relais`. Sans le secret, rien ne change : la mise en service ne coupe pas l'appli.
- Appli : champ « Clé du relais » à côté de l'adresse, rangée avec les autres clés (`gt_keys`), donc jamais exportée ; `api.js` la joint à chaque appel.
- 2 tests, vus échouer sans le contrôle.

### Référent des images, carrousel et couleurs en jetons — 21/12/2026

Audit du 21/12/2026, points 3 à 5.
- `index.html` : `no-referrer` pour toute la page ; les sites d'images ne reçoivent plus l'adresse de l'appli. IGDB, Wikimédia et RAWG répondent 200 sans référent ; SteamGridDB n'a pas été essayé sur une vraie image.
- `Hero.jsx` : le bouton « Sortie suivante » ne fait plus glisser le carrousel quand le système demande de réduire les animations.
- `index.css` : blanc sur console, voiles et ombres passent en jetons, mêmes valeurs qu'avant.
- `src/lib/couleurs.test.mjs` : 3 tests, vus échouer sur l'ancien code ; le premier refuse toute couleur littérale hors d'un jeton.

### Liste « À faire par Antoni » — 21/12/2026

Demandée par Antoni : ses actions étaient éparpillées dans `RESTE-A-FAIRE.md`. Elles sont en tête du fichier, les plus utiles d'abord.

### Précommandé — 23/12/2026

Demandé par Antoni : dire sur la fiche qu'on a précommandé un jeu, et que ça se voie sur la carte et sur le héros. Variantes choisies sur maquettes : carte à cocher dans l'onglet Sorties (fiche), icône ronde après le titre (liste), icône ronde en bas à droite de la jaquette (grille 2 et 3 colonnes), puce « Précommandé » près des consoles (héros) et dans l'en-tête de la fiche.

- `src/lib/liste.js` : champ `precommande` (présent seulement s'il vaut vrai, comme `modifie`) et `basculerPrecommande` ; le relais le garde (`pourRelais` ne retire que fiche, image choisie et report), donc le Worker le reçoit par `validerEntree` sans route ajoutée ni changement du message Discord.
- Un réglage par jeu, pas par console. La sauvegarde exportée le contient et le relit par `validerEntree` (une valeur autre que vrai est écartée).
- Grille : l'icône était d'abord en haut à droite et recouvrait les pastilles de console (mesuré à 360 px et en grille 3) ; elle est en bas, au-dessus du bandeau de date, et disparaît sous 80 px de jaquette (zoom 200 %). Son nom est dit dans le nom accessible de la carte.
- `scripts/verif-ui.mjs` : marques présentes sur les jeux précommandés et seulement eux, nom accessible, tailles, contraste du glyphe (3:1), pas de recouvrement, puce du héros dans sa carte, carte de la fiche (48 px, coche, enregistrement). Étapes vues échouer d'abord, y compris le recouvrement de la première version de la grille.
- Tests : `liste.test.mjs` (3), `sauvegarde.test.mjs` (1), `worker/test.mjs` (1), vus échouer sur l'ancien code.

### Zéros de tête dans les dates — 23/12/2026

Demandé par Antoni : « Rajouter les zéros aux dates ». `dateNumerique` écrit jour et mois sur deux chiffres (« 02/06 », « 28/01/27 ») partout où elle sert : lignes, grille, fiche, bandeau de report, « Dernière sauvegarde le 03/12 ». Les messages Discord et la feuille d'éphéméride ne changent pas.

Le zéro élargit les textes, et trois endroits qui tenaient de justesse ont cédé à la mesure (`verif:ui`) :
- barre du héros à 206 px : « Sorti le 01/06 » dépassait ; la puce peut maintenant rétrécir et passer à la ligne.
- grille à texte 200 % : l'icône « précommandé » recouvrait les pastilles (17 px libres pour 28) ; elle disparaît sous 6 rem de jaquette (le seuil suit le zoom, avant 80 px fixes) ; son nom reste dans celui de la carte.
- fiche à texte 200 % sur un téléphone : en-tête d'un jeu figé et précommandé plus haut que l'écran, panneau inatteignable (« Reprendre les dates » sous les onglets) ; le panneau garde au moins 10 rem (40 % de l'écran au plus) et c'est tout le contenu qui défile quand l'en-tête en laisse moins. Ce dernier cas tenait déjà de justesse avant ce lot ; le contrôle de la carte « Précommandé » vérifie qu'elle n'est pas recouverte.
- Tests : `dates.test.mjs`, `actualiser.test.mjs`, `sauvegarde.test.mjs` adaptés et vus échouer sur l'ancien code.

### Précommandé : puce courte dans le héros — 24/12/2026

Constat d'Antoni sur son S26 : dans le héros, « PRÉCOMMANDÉ » passait sous la pastille « Xbox Series » (120 px de puce contre environ 190 px de tête de carte à 412 px, pastille de 80 px). Choix d'Antoni : puce courte « PRÉCO. » sur tous les héros, icône ronde dans l'en-tête de la fiche. Le nom entier « Précommandé » reste dit au lecteur d'écran (texte masqué).

- `Hero.jsx` : puce « PRÉCO. » (icône + texte abrégé en `aria-hidden`, nom entier en `.cache`). `Fiche.jsx` : le rond de la liste, `role="img"` nommé « Précommandé ».
- `scripts/verif-ui.mjs` : la puce du héros mesure 100 px au plus (120 avant : contrôle vu échouer), son texte visible est « préco. » et son nom « Précommandé » ; avec une seule console, à 412 px et plus, elle est sur la même ligne que la pastille ; « Bravo Racing » est ajouté aux jeux précommandés de la vérification (une seule console, dans le héros). Limite connue : à 360 px, « Switch 2 » plus la puce ne tiennent pas côte à côte (mesuré), la puce passe dessous.

### Précommandé : icône de nouveau visible en grille 3 — 24/12/2026

Constat d'Antoni sur son S26 : pas d'icône « précommandé » en grille 3 colonnes. Cause (la mienne) : le seuil de masquage de l'icône, passé à 6 rem le 23/12 pour le texte à 200 %, cachait aussi la grille 3 à 100 % (jaquette mesurée : 92 px à 412 px, 74,7 px à 360 px, 119,5 px à 900 px ; 6 rem = 96 px), et le contrôle de `verif:ui` utilisait le même seuil, donc ne pouvait pas le voir. Seuil ramené à 5 rem (80 px à 100 %, 160 px à texte 200 %, où la jaquette de 149 px ne laisse plus la place) ; le contrôle exige maintenant l'icône au-dessus de 5 rem et a été vu échouer d'abord (3 cartes à 92 px). Limite connue : à 360 px la jaquette de la grille 3 fait 74,7 px, sous le seuil, donc pas d'icône sur un écran aussi étroit (le nom reste dit dans la carte).

### Sortis : tri et filtre de console à part — 26/12/2026

Constat d'Antoni sur son S26 : les jeux de « Sortis » sont mal triés (GTA VI 19/11, Halo 23/07, Rayman 03/12, Zelda…, dans l'ordre des titres). Cause : « Sortie proche » rangeait tous les jeux déjà sortis dans le même groupe, sans date, donc à égalité, et la suite se départageait par titre. L'onglet partageait en plus son tri et son filtre de console avec « À venir ».
- `src/lib/tri.js` : `TRIS_SORTIS` (`recents`, `anciens`, `titre`, `ajout`), défaut `recents`, `triSortisValide` ; `trier` range par la sortie la plus récente des consoles affichées (la console filtrée si un filtre est actif), à date égale par titre, un jeu sans date lisible toujours en dernier.
- `src/lib/reglages.js` : `lireTriSortis`/`ecrireTriSortis` et `lireFiltreSortis`/`ecrireFiltreSortis` (clés `gt_tri_sortis`, `gt_filtre_sortis`, défaut non écrit). `src/lib/sauvegarde.js` : champ `triSortis` exporté, relu, écarté s'il est invalide ; un fichier d'avant n'y touche pas.
- `App.jsx` : chaque onglet sépare « à venir » et « sortis » avec son propre filtre ; `Filtres.jsx` propose Récents, Anciens, Titre, Ajout dans « Sortis ».
- Tests : `tri.test.mjs`, `reglages.test.mjs`, `sauvegarde.test.mjs`, vus échouer d'abord. `scripts/verif-ui.mjs` : « Lima Récent » (sorti le 25/05, après « Hotel » dans l'ordre des titres) et l'étape « Sortis · tri » (ordre par défaut, quatre choix, Anciens, Titre, retour ; « À venir » garde ses trois choix), vue échouer sur l'ancien code.

### À venir : les dates vagues à la fin de leur période — 26/12/2026

Constat d'Antoni (« les dates vagues sont mal placées ») : toutes les dates vagues (mois, trimestre, année) tombaient après toutes les dates exactes, dans « Date à préciser », même « mars 2027 » quand une date exacte tombait en 2028. Arbitrage : à la fin de leur période, parce que « quelque part en mars » ne promet pas de sortir avant le 5 mars.
- `src/lib/dates.js` : `finDePeriode` (31/07 pour « juillet 2027 », 30/06 pour « T2 2027 », 31/12 pour une année ; février bissextile compris ; null pour un jour exact, TBD ou date illisible).
- `src/lib/tri.js` : `rangProche` devient `[groupe, clé, précision, date]` ; une date vague à venir se range avec les dates exactes (clé `AAAA-MM-JJ|n`, n = 0 jour, 1 mois, 2 trimestre, 3 année, le plus précis d'abord à fin égale) ; une période finie passe dans le groupe 1 avec les dates à préciser ; un jeu avec une date exacte à venir garde sa date exacte.
- `src/lib/periodes.js` : un mois vague va dans son mois, un trimestre (« T4 2027 ») et une année (« 2028 ») ont leur repère propre.
- Tests vus échouer d'abord (`dates`, `tri`, `periodes`). `scripts/verif-ui.mjs` : les repères de « À venir » attendent Septembre 2027, T4 2027, 2028 puis Date à préciser (Golf Unknown seul), vus échouer sur l'ancien code.

### Segments sans coche, tri de Sortis sur deux lignes quand c'est étroit — 26/12/2026

Constat d'Antoni sur son S26 : « Récents » se coupait en « Récent / s » dans la feuille Filtres de Sortis (quatre segments d'environ 94 px, coche de 20 px comprise). Antoni a choisi de retirer la coche des segments (« Supprime les coches partout ») : je l'avais signalé comme un recul sur le repère non coloré ; le choix reste marqué par le fond d'accent, le gras et `aria-checked`.
- `Segments.jsx` : plus de coche (thème, région, tri) ; un groupe de quatre libellés en toutes lettres prend la classe `segments--quatre`.
- `index.css` : `.filtres` devient un conteneur ; sous 22 rem de large (360 px, 206 px, texte à 200 % ; 19 rem coupait encore « Récents » à 360 px sur la police de la CI), `segments--quatre` passe en deux lignes de deux, pour qu'un mot ne se coupe jamais.
- `scripts/verif-ui.mjs` : aucun mot du tri de Sortis ne tient sur deux lignes, à toutes les tailles ; vu échouer d'abord (412 et 360 px), puis encore à 206 px et texte 200 % avant la grille de repli.
- Pas touché : les coches des cartes à cocher (« Mes machines », « Précommandé »), qui sont l'état d'un interrupteur, pas un choix exclusif.

### Liseré sous le segment choisi — 26/12/2026

Audit du reste de l'appli (26/12/2026) : depuis le retrait des coches des segments (PR #110), le segment choisi ne se distingue plus que par son fond : 1,34:1 contre la barre en sombre, 1,15:1 en clair (mesuré sur `--accent-conteneur` et `--elevated`), sous les 3:1 de WCAG 1.4.11 ; le gras est un repère faible. Je ne l'avais pas mesuré en proposant l'option sans coche.
- `index.css` : `.segment[aria-checked='true']` porte un liseré d'accent de 3 px en bas (`inset 0 -3px 0 var(--accent)`), 4,6:1 sur la barre en sombre et 5,1:1 en clair (mesurés). Vaut pour tous les segments (thème, région, tri, affichage).
- `scripts/verif-ui.mjs` : tout choix visible porte un liseré d'au moins 3 px à 3:1 au moins du fond de la barre ; vu échouer d'abord (« Trier par » et « Affichage », en sombre et en clair).

### Mises à jour mineures des outils — 26/12/2026

Audit du 26/12/2026 : quatre outils de développement avaient des versions plus récentes, sans correctif de sécurité en jeu (`npm audit` : aucune vulnérabilité avant comme après). Versions vérifiées auprès du registre npm (dates de publication : vite 8.4.6 le 24/12, plugin-react 6.4.0 le 22/12, oxlint 1.99.0 le 21/12, playwright 1.66.1 le 17/12).
- `package.json` et `package-lock.json` : vite 8.4.2 → 8.4.6, `@vitejs/plugin-react` 6.3.1 → 6.4.0, oxlint 1.97.0 → 1.99.0, playwright 1.65.2 → 1.66.1. Aucune dépendance ajoutée.
- Vérifié en local : lint, 335 tests, construction et `verif:ui` complet passent (Chromium du bac à sable, hors Playwright installé).

### Mode « Console » retiré de « À venir » — 26/12/2026

Demande d'Antoni (capture du S26, 4e icône entourée) : l'affichage par console fait doublon avec le filtre de console de la feuille Filtres, on le retire. Ce qui se perd : ce mode montrait un jeu une fois par console avec la date de cette console, le filtre garde un jeu par ligne.
- `App.jsx` : trois affichages (Liste, Grille 2, Grille 3) dans « À venir » comme dans « Sortis » ; le bouton Filtres est toujours là, le tri et le filtre aussi (plus de cas sans l'un ni l'autre). `Filtres.jsx` : les deux réglages sont toujours proposés.
- Retirés : `ParConsole.jsx`, `Rangee.jsx` (qui ne servait qu'à lui), `entreesParConsole` et `ligneProche` dans `agenda.js` avec leurs tests, la règle `.par-console`.
- `reglages.js` : `AFFICHAGES.avenir` n'a plus « console » ; un réglage stocké « console » se relit comme Liste (défaut de l'écran). `sauvegarde.js` : un fichier qui porte « console » se restaure en liste, comme l'ancien « agenda ».
- Tests vus échouer d'abord (réglages, sauvegarde) ; `scripts/verif-ui.mjs` : « À venir · affichages » attend exactement Liste, Grille 2, Grille 3 et aucun `.par-console`, vu échouer sur l'ancien code.

### Filtre de console et achat prévu ailleurs — 26/12/2026

Constat d'Antoni (capture du S26) : sous le filtre Switch 2, des jeux dont l'achat est prévu sur une autre console s'affichaient « Aucune sortie annoncée sur tes machines » dans « Date à préciser ». Cause : `lignesJeu` ne gardait que la ligne de la console d'achat prévue, puis le filtre la coupait ; il ne restait rien alors que le jeu sort bien sur Switch 2.
- `lignes.js` : le filtre prime sur la console prévue (`prevue` ignorée quand un filtre est actif) ; nouvelle fonction `achatAilleurs(jeu, machines, filtre)` : la console prévue seulement sous un filtre qui en désigne une autre. Le tri, les repères de période et le héros passent par `lignesJeu` : ils suivent.
- Repère d'achat prévu (variante V2 choisie par Antoni : un panier teinté, sans fond propre) : `Achat.jsx`, dans le coin bas droit de la jaquette (liste et grille), sur un disque sombre. D'abord posé dans la ligne des pastilles, la mesure a montré +10 px à 360 px (la date passait à la ligne) et +28 px à texte 200 % : il est dans la jaquette, sans effet sur la hauteur. Sous 20 rem la jaquette de la liste est masquée, le repère avec elle.
- Grille : une rangée de marques en bas de la jaquette (achat prévu à gauche, précommandé à droite), au lieu de les empiler.
- Quand les deux dates diffèrent, la carte montre celle du filtre ; l'autre est dans la fiche (décision d'Antoni, option D1).
- Tests vus échouer d'abord (`lignes.test.mjs`) ; `verif:ui` : étape « Filtre Switch 2 · achat prévu ailleurs » (jeu 13), vue échouer sur l'ancien code (« Aucune sortie annoncée »), hauteur identique avec et sans repère, nom accessible, contraste ≥ 3:1.

### Le PC passe en jaune d'or — 26/12/2026

Demande d'Antoni, maquette validée (jaune J1). Un jaune ne tient ni le texte blanc (1,6:1) ni un trait contre un fond clair.
- `plateformes.js` : PC `#f5c400`, texte noir, liseré sombre jaune, liseré clair `#a17c00`. `styleConsole` écrit maintenant `--sur-console` et `--console-lisere-clair` ; pastilles, filtre, fiche et bandeau du mois du héros (quand la sortie est PC seule) en profitent. Le bandeau à plusieurs consoles reste gris neutre.
- L'or clair validé en maquette (`#a68000`) donnait 2,9:1 sur une carte cochée : assombri d'un cran à `#a17c00` (3,04:1), test à l'appui.
- Tests vus échouer (contraste du liseré clair et du texte des pastilles) ; `verif:ui` sans constat. `CLAUDE.md` et `tasks/spec.md` à jour : le PC diverge de game-library.

### Vignette « précommandé » à la couleur de la console d'achat — 26/12/2026

Demande d'Antoni, maquette validée.
- `lignes.js` : `consoleAchat` (console prévue, sinon la seule du jeu, sinon aucune → gris neutre).
- Rond (liste, grille, fiche) et puce (héros) : contour, fond et texte dérivés de la couleur de la console (`color-mix` en CSS), teinte claire en sombre, liseré foncé en clair.
- Sous un filtre, un jeu précommandé n'a plus le panier « achat prévu » (doublon).
- Tests vus échouer d'abord (`lignes.test.mjs`, `verif:ui` : contour attendu par console, vu bleu sur l'ancien code) ; `verif:ui` complet sans constat.

### Interrupteur « Précommandé » à la couleur de la console d'achat — 26/12/2026

Choix d'Antoni (les coches restent).
- Allumée, la carte « Précommandé » de la fiche a contour, fond et icône à la couleur de la console d'achat (gris sans choix) au lieu de l'accent.
- `verif:ui` : contour attendu gris puis rouge (Switch 2 choisie), vu échouer d'abord (bleu). La mesure de contraste lisait mal `color(srgb …)` (le résultat d'un `color-mix`) et voyait un fond presque noir : elle met maintenant les composantes à l'échelle. Aucun seuil baissé.

### Validation sur le S26 : PC jaune, teintes « précommandé », panier d'achat prévu — 26/12/2026

Réponses d'Antoni : pastille PC jaune bien distincte de l'orange du J-1 ; vignettes et interrupteur « Précommandé » teintés bons ; panier d'achat prévu clair sous le filtre. Les quatre essais S26 correspondants sont cochés. Les questions portaient sur ces points, pas sur chaque détail des listes. Le PC n'est pas vérifié. Aucun code touché.

### Règles communes mises à jour — 27/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit ee8accc), par la propagation automatique.

### Plus de dessins en caractères dans les documents — 27/12/2026

Demande d'Antoni (règle commune : jamais d'ASCII). Les schémas sont en Mermaid, que GitHub affiche en image, les arborescences en listes. Les anciennes entrées de ce journal restent telles quelles.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 8e29dc6), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 6b69281), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit f2010d7), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 38eb022), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit a8da7ca), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit aa58eae), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 53cb549), par la propagation automatique.

### Règles communes mises à jour — 01/01/2027

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 34a7f45), par la propagation automatique.
