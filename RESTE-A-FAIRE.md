# Reste à faire

## Par quoi reprendre

1. **Mise en service** (T10) : tout le code est fusionné ; il manque tes secrets et tes essais sur appareil réel (points 2 à 5).
2. **Déployer le Worker** (dans cet ordre) : créer l'application Twitch (dev.twitch.tv, double authentification activée) ;
   créer un jeton Cloudflare (modèle « Edit Cloudflare Workers », avec droit d'écriture sur Workers KV) et le saisir en
   `CLOUDFLARE_API_TOKEN` dans les secrets GitHub du dépôt ; lancer « Déployer le Worker » à la main (Actions > Run workflow : le
   déploiement ne part tout seul que si `worker/` change) ; puis `wrangler secret put TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET` et
   `DISCORD_WEBHOOK_URL` (et, pour les jaquettes, une clé créée sur steamgriddb.com, profil > Préférences > API : à saisir dans Réglages › Sources de données, ou en secret `SGDB_API_KEY` du Worker) (ou dans le tableau de bord Cloudflare : Workers > game-timer-proxy > Settings > Variables and Secrets, **en type « Secret », pas « Texte »** : un déploiement a effacé tes identifiants Twitch saisis en texte le 12/12/2026, `keep_vars` protège maintenant les variables mais le secret reste la règle) ;
   coller l'adresse `….workers.dev` du Worker dans Réglages › Relais. GitHub Pages est activé (09/12/2026). Supprimer la branche
   `socle-pr1`.
3. **Discord** : créer un webhook dans un salon à part (c'est son URL qu'on met dans `DISCORD_WEBHOOK_URL`), générer ton code
   dans Réglages, puis appuyer toi-même sur « Message TEST » (je n'envoie rien dans le salon sans ton accord).
4. **Première vraie recherche** (faite le 12/12/2026 : le Worker répond, les trois noms de plateformes sont reconnus, mais IGDB ne
   renvoie pas `d` ; corrigé, voir JOURNAL). Reste : les slugs de `plateformes.js` pour Switch 2 et Xbox Series sont faux
   (`switch-2` et `series-x-s` en vrai, `nintendo-switch-2` et `xbox-series-x-s` dans le code), sans effet puisque le nom est
   reconnu ; remplacer les autres réponses fabriquées de `igdb.test.mjs` par des réponses enregistrées ; vérifier trois jeux à
   la main contre leur page IGDB.
4bis. **Actualisation des dates** (12/12/2026) : à essayer sur le S26 avec ton relais. Rouvre l'appli au bout de 6 h ou appuie sur le bouton rond à côté de « Filtres » : le message dit « Dates à jour » ou liste les reports. Pour un jeu dont ta liste garde une vieille date (« 2027 » seul par exemple), la date doit passer à celle d'IGDB. Pour un jeu figé (dates corrigées à la main), sa fiche montre « IGDB annonce : … » et « Reprendre les dates d'IGDB ». **Rien n'a été essayé sur le vrai IGDB avec ta liste** : la relecture suit la route `/igdb/jeux` déjà utilisée, testée sur des réponses simulées. Un jeu ajouté à la main ou venu de RAWG n'est jamais relu (RAWG n'a pas de date par console). Le cron de 5 h 30 compare toujours ses propres dates à IGDB : l'actualisation de l'appli ne change rien aux messages Discord.
5. **Vérifier le cron** : le lendemain d'un déploiement, le message part-il à 5 h 30 ? Simuler un report en changeant une date
   dans la liste copiée. Vérifier la sonnerie du S26 à 5 h 30 en mode Ne pas déranger.
7. **Icônes Material Symbols** : la navigation, « + », « Filtres », les quatre affichages, « Chercher » / « À la main », « Fermer », « Modifier », « Supprimer » et « Enregistrer » en ont (`Icone.jsx`, 17 tracés) ; les autres boutons (Abandonner, Ignorer, Générer mon code, Message TEST, Monde / Europe, Toutes, les « Chercher sur… » de la fiche) restent en texte, leur libellé suffit. Sur le S26 : les quatre affichages tiennent sur une ligne à 360 px, icône au-dessus du libellé.
9. **Ajout et modification à la main** : sur le S26, ouvrir « + » > « À la main », taper un titre (le clavier ne doit pas se fermer
   à chaque lettre), choisir les quatre précisions de date, enregistrer, puis modifier la fiche d'un jeu IGDB (changer la date doit afficher
   « Dates modifiées à la main ») et vérifier qu'Échap ou un tap hors de la feuille demande confirmation quand une saisie est en cours.
   Le Worker doit être redéployé (CI) pour que les jeux manuels reçoivent leurs jalons : à vérifier avec « Message TEST ».
10. **Compléter la fiche (Wikipédia, Wikidata, RAWG)** : sur le S26, ouvrir « Modifier » d'un jeu, « Chercher sur Wikipédia » (puis, avec
   ta clé RAWG de Réglages, « Chercher sur RAWG »), choisir un résultat, relire la description et les infos, « Utiliser l'image comme
   jaquette », enregistrer ; la fiche doit montrer le texte, les infos et « Source : Wikipédia, « titre » (CC BY-SA 4.0) » avec son lien.
   **Les réponses réelles de Wikipédia et de Wikidata n'ont pas été vues** (leur API a répondu « trop de requêtes » depuis le bac à sable
   de développement, quelle que soit l'attente) : les lecteurs suivent l'API et le code de game-library, testés sur des réponses
   simulées. Si une fiche sort vide ou mal remplie, dis-moi le jeu.
11. **Jaquettes SteamGridDB** : après avoir saisi la clé dans Réglages (ou le secret `SGDB_API_KEY`), « Tester » doit dire « SteamGridDB accepte cette clé » ; puis sur le S26 « Modifier » > « Chercher une jaquette » (le bouton n'existe
   qu'avec un relais) : résultats, jusqu'à douze miniatures, un tap en choisit une, « Enregistrer » la garde. **Rien n'a été vu en
   vrai chez SteamGridDB** : les deux routes du Worker (`/sgdb/recherche`, `/sgdb/grilles`) et leurs champs (`id`, `name`, `thumb`, `url`,
   `?dimensions=600x900`) suivent le code de game-library, testés sur des réponses simulées ; la doc de l'API n'a pas été relue ici.
   Si aucune jaquette n'apparaît, dis-le-moi.
8ter. **Sauvegarde** : sur le S26 et le PC, Réglages › Sauvegarde : « Exporter » doit déposer `game-timer-AAAA-MM-JJ.json` dans les Téléchargements (l'appli annonce que le téléchargement est lancé, elle ne peut pas savoir s'il a abouti) ; « Restaurer… » doit ouvrir le sélecteur de fichiers et trouver ce `.json` ; sur un navigateur vide, « Restaurer une sauvegarde » (écran sans jeu) doit ramener la liste, les fiches et, en reprenant les réglages, machines, région, tri, affichage et thème. Copie du texte abîmé : jamais vue sur un appareil ; sur le PC, corrompre `gt_v1` dans les outils de développement (Application › Stockage local, mettre `{pas du json`), recharger : l'alerte doit dire qu'une copie est gardée, Réglages › Sauvegarde doit proposer « Exporter le texte » et « Supprimer la copie ». Le seuil d'avertissement (30 jours) est mon choix par défaut : à changer si tu préfères 7 ou 14 jours (`RAPPEL_JOURS` dans `src/lib/sauvegarde.js`).
8quater. **Retour système et titre par vue** : sur le S26 (PWA installée), ouvrir Réglages puis faire le geste Retour : l'appli doit revenir à « À venir » et ne se fermer qu'au Retour suivant. Passer de Sortis à Réglages puis Retour : « À venir », pas Sortis. Ouvrir une fiche ou une feuille puis Retour : elle doit se fermer sans changer de vue (non vérifié, c'est le comportement de Chrome sur les `<dialog>`). Avec TalkBack, un changement de vue doit annoncer le nouveau titre.
8quinquies. **Texte à 200 %, contraste élevé, rail** : sur le S26, mettre la taille de texte du système au maximum puis ouvrir « À venir » (la ligne « Affichage / Filtres » ne doit pas faire défiler la page en largeur, le libellé garde « Liste ») ; zoomer le navigateur à 200 % (la carte d'un jeu passe sous sa jaquette, la barre réduite du héros ne garde que le compteur). Sur le PC, activer un thème de contraste élevé de Windows : thème, machines, région et onglet actif doivent rester repérables par un trait. En paysage sur un téléphone à encoche (navigateur, pas la PWA verrouillée en portrait), le rail ne doit pas passer sous l'encoche.
8sexies. **Orientation libre et rechargement par glissement** : sur le S26, après la mise à jour de la PWA (Chrome relit le manifeste de temps en temps ; au besoin, la désinstaller puis la réinstaller), tourner le téléphone : l'appli doit passer en paysage avec le rail à gauche, sans rien couper. Tirer vers le bas en haut de « À venir » ne doit pas recharger l'appli. Le splash de démarrage reste sombre en thème clair : le manifeste ne peut pas donner deux couleurs (MDN), seule la barre d'état suit le thème, par la balise `theme-color`.
8septies. **Boutons d'action** : sur le S26, vérifier que le bouton principal de chaque feuille (Enregistrer, Appliquer, Modifier) se distingue du reste, que « Supprimer » est bien en contour rouge et lisibles en plein soleil, et que le texte reste lisible à la taille maximale du système.
8octies. **Réglages en groupes** : sur le S26, vérifier que « Discord et relais » s'ouvre seul tant que le relais n'est pas configuré, que le résumé d'un groupe replié reste lisible, que thème et région se changent d'un tap sur la barre à segments, et que la dernière machine reste activée. Depuis un écran vide, « Restaurer une sauvegarde » doit déplier la Sauvegarde.
8nonies. **Fiche en onglets** : sur le S26, la fiche s'ouvre sur À propos (sur Sorties sans description), l'ordre des onglets est À propos, Sorties, Gérer, les flèches changent d'onglet au clavier, toucher la jaquette l'ouvre en grand (nette sur IGDB) et le geste Retour ferme l'image seule, la fiche reste dessous. Supprimer garde bien 5 secondes pour annuler.
8decies. **À faire à la fin de la refonte, demandé par Antoni (12/12/2026)** : (a) fait le 12/12/2026 (voir le journal) : `.bouton` passe en rectangle de 12 px, et l'affichage, « Chercher / À la main » et le tri sont des barres à segments ; à regarder sur le S26. (b) fait le 12/12/2026 (champ « Clé SteamGridDB » dans Réglages, voir le journal) : reste à l'essayer sur le S26 avec ta clé, après le déploiement du Worker par la CI. (c) fait le 12/12/2026 (bouton « Vérifier les mises à jour », voir le journal) : reste à l'essayer sur le S26, en déployant deux fois puis en appuyant sur le bouton sans fermer l'appli ; une modification de `public/sw.js` seule ne change aucun fichier haché, donc le bouton dirait « à jour ».
8bis. **Version à jour à l'ouverture** : sur le S26, après un déploiement, ouvrir l'appli deux fois (la première récupère le nouveau service worker) : Réglages › À propos doit montrer le commit du dernier déploiement, sans attendre 10 minutes.
8. **Écran « À venir » (héros, console, feuilles)** : à essayer sur le S26 et le PC : glisser le héros, la barre réduite
   qui apparaît puis disparaît au défilement, le bloc « Affichage : Liste » (replié au premier lancement, chevron qui pivote, état retenu après un rechargement, « Filtres » sur la même ligne avec sa pastille), les trois boutons d'affichage de « À venir » (Liste, Grille, Console) et les deux de « Sortis » (Liste, Grille) sur une ligne une fois dépliés, et chaque écran qui retient son propre choix (grille d'office dans « Sortis »), les deux
   feuilles, le clavier sur le héros (flèches).
   Direction D, puis lignes à deux étages (héros avec pastilles, date et compte à rebours sur une ligne ; lignes sans « Retirer », sans barre de progression ; grille à 3 colonnes dès 600 px ; le héros n'a plus de blanc sous son contenu, y compris en glissant vers une carte plus haute ou plus basse) : à regarder sur le S26 pour « À venir » et « Sortis » ; la lisibilité du compte à rebours sur une ligne et la taille des jaquettes de 40 px sont à juger sur l'appareil. Billet du héros, languette « J-xx » des lignes et bandeau de la grille (12/12/2026 ; écart repéré, pas corrigé ici : dans les données de `scripts/verif-ui.mjs`, « Bravo Racing » porte la plateforme `Xbox Series X|S` qui n'est pas une clé valide (`Xbox Series`), donc il n'apparaît jamais dans les mesures) : à regarder sur le S26, en particulier la hauteur du héros, un titre long à côté de la languette, et la couleur des languettes en thème clair. Repères « SORTI » (verts), date vague (pointillés) et « TBD » (hachures), lignes et grille (12/12/2026) : à regarder sur le S26 en thème clair et sombre, en particulier la languette « SEPT. / 2027 » à côté d'un titre long, le contraste des hachures sous « TBD » et le bandeau pointillé de la grille sur une jaquette claire ; à juger aussi : la ligne « 4/12 · il y a 8 j » sur 360 px. Dates en chiffres (12/12/2026) : le billet « 16/12 » du héros à regarder sur le S26, et « 28/1/27 » à côté d'un titre long ; dire si la mention de version doit aussi passer en `12/12/26` (elle garde `12/12/2026`, format commun aux dépôts).

- **Contraste des compteurs en clair** : la spec prévoit un trait de contour de 1,5 px sur les chiffres colorés ; il ne se mesure pas
  avec l'outil du dépôt, donc le thème clair utilise des couleurs de palier assombries (4,5:1 mesuré à la main). À valider par
  Antoni sur le S26.
- **Esthétique** : à regarder sur le S26 (sélection tonale, boutons en pilule, en-tête collant, police du système) ; une valeur
  de jeton qui déplaît se change dans `index.css`, un seul endroit par thème.
- **Horloge** : « carte visible » est approché par « carte de la liste » (la page n'a qu'une horloge ; l'IntersectionObserver ne sert qu'à la barre réduite du héros).
- **Jeux modifiés** : un jeu IGDB dont les dates ont été corrigées garde ses dates pour toujours (le cron ne le relit plus) ; il n'y a pas
  encore de bouton « Revenir aux dates d'IGDB » (il faudrait le relais pour relire le jeu). Pour revenir en arrière : supprimer le jeu
  et le rechercher à nouveau. Un changement de titre seul ne fige rien : le message Discord garde alors le titre d'IGDB.
- **Console et filtre** : les boutons de l'affichage Console écrivent le même réglage que le filtre par console ; en revenant à Liste, la console choisie reste filtrée (la pastille de « Filtres » le montre).
- **RAWG, description et conditions** : `description_raw`, `developers`, `publishers`, `tags` ne sont pas confirmés dans la doc RAWG
  (page illisible ici, comme les champs de recherche) ; l'attribution « Source : RAWG » est affichée sans lien, à vérifier dans leurs
  conditions d'usage (un lien vers RAWG est peut-être exigé).
- **Image de la fiche** : l'image de Wikipédia peut être un logo, celle de RAWG est une capture d'écran large (`background_image`), pas
  une jaquette verticale : elle n'est utilisée que si tu cliques « Utiliser l'image… ». Elle se charge depuis le serveur de la source :
  celui-ci voit ton adresse IP (permis par les règles, à savoir).
- **Fiche sur l'appareil seulement** : la description et les infos ne partent pas chez le relais (la copie en KV est limitée à
  400 000 caractères et le cron n'en a pas besoin) ; un autre navigateur n'a pas ta fiche. Pas de synchro entre appareils.
- **Champs RAWG** (`platforms`, `tba`, `background_image`) : seul `released` est connu par game-library en production ; la doc RAWG
  est illisible ici. À confirmer sur une vraie réponse, comme les réponses fabriquées de `rawg.test.mjs`.

- **Ordre état / envoi** : le plan écrivait l'état avant l'envoi ; j'écris l'état après un envoi réussi, pour qu'un refus de
  Discord soit réessayé le tour suivant. Contrepartie : si l'écriture KV échoue juste après un envoi réussi, le message peut
  repartir une fois.

## Critères de réussite de la spec

- Recherche < 1 s sur le S26 : à mesurer. Trois dates à comparer à la page IGDB : à faire (réponses jamais vues en vrai).
- Date vague sans compte à rebours ; aucune seconde au-delà de 24 h : testés en local, à revoir sur l'appareil.
- Cron : TEST, un jalon une seule fois, un report simulé, à 5 h 30 : testés contre un Discord simulé, jamais en réel.
- Lint, tests verts ; zones de 48 px, contraste, focus, mouvement réduit et débordements mesurés par `verif:ui` (en local et dans le job CI « Interface »), jamais sur un appareil réel.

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

8duodecies. **Héros : feuille d'éphéméride et tuiles** (12/12/2026) : à regarder sur le S26 et le PC, en sombre et en clair, avec le texte au maximum : la feuille et les tuiles passent-elles sous le titre sans déborder (360 et 206 px) ? La feuille réduite reste-t-elle lisible, avec et sans l'année ? Les couleurs chaudes (ardoise, ambre, orange, rouge-orangé, rouge) se distinguent-elles ? Palette mesurée (4,5:1 au moins) mais jamais vue sur l'appareil réel. Le bandeau neutre (plusieurs consoles) est un gris sombre `--feuille-neutre`.
8terdecies. **Console prévue et ordre des onglets** (13/12/2026) : à essayer sur le S26 et le PC. Ouvre la fiche d'un jeu sur plusieurs de tes machines, onglet Sorties, choisis une console : la carte, le héros (couleur de la console) et Sortis ne montrent plus que sa date, « Autres sorties » reste lisible dans la fiche, « Aucune » remet tout. Vérifie aussi l'ordre des onglets (À propos, Sorties, Gérer) et que la fiche s'ouvre sur Sorties quand le jeu n'a pas de description. Côté Discord (Worker redéployé par la CI) : le message n'annonce que la console choisie ; à constater au prochain message de 5 h 30, rien n'a tourné pour de vrai.
8undecies. **Fait le 12/12/2026** (voir le journal) : le compte à rebours coupé à 206 px dans le héros et les lignes passe maintenant à la ligne ; reste à le regarder sur le S26 avec le texte au maximum.
