# Reste à faire

Mis à jour le 13/12/2026 : Antoni a déclaré avoir essayé l'appli sur son S26 et que tout est bon ; Twitch, le Worker, GitHub Pages
et la clé SteamGridDB sont en place. Les listes d'essais sur appareil sont parties : leur contenu est dans `JOURNAL.md`, lot par lot.

## À faire par Antoni (liste du 21/12/2026)

L'essentiel d'abord ; le détail et les points plus anciens restent dans les sections suivantes. Dis à Claude ce qui est vu : la ligne part.

- [ ] **Fermer le relais** : même clé d'au moins 20 caractères dans Réglages sur le S26 et sur le PC, puis en secret `CLE_RELAIS`
      chez Cloudflare (point 0 ci-dessous). Jamais dans une conversation.
- [ ] **Discord** : webhook, code, « Message TEST », puis vérifier le message de 5 h 30 le lendemain (points 1 et 2).
- [ ] **S26** : les jaquettes SteamGridDB s'affichent toujours (référent masqué, #102).
- [ ] **Dire oui ou non** à la suppression de la branche `socle-pr1` (point 3).

## Par quoi reprendre

0. **Fermer le relais** (2 minutes) : invente une clé d'au moins 20 lettres et chiffres, saisis-la dans Réglages (« Clé du relais ») sur ton
   S26 **et** ton PC, puis ajoute-la en secret `CLE_RELAIS` au Worker (même écran Cloudflare que ci-dessous, type « Secret »). Tant que le
   secret manque, le relais répond à quiconque connaît son adresse.
1. **Discord** (à ton rythme ; je te guide pas à pas quand tu me le demandes) : créer un webhook dans un salon à part, saisir son URL
   en `DISCORD_WEBHOOK_URL` dans les secrets du Worker (tableau de bord Cloudflare : Workers > game-timer-proxy > Settings > Variables and
   Secrets, **en type « Secret », pas « Texte »** : un déploiement a effacé tes identifiants Twitch saisis en texte le 12/12/2026),
   générer ton code dans Réglages, puis appuyer toi-même sur « Message TEST ». Je n'envoie rien dans le salon sans ton accord.
2. **Vérifier le cron** une fois Discord en service : le lendemain, le message part-il à 5 h 30 ? Simuler un report en changeant une
   date dans la liste copiée. Vérifier la sonnerie du S26 à 5 h 30 en mode Ne pas déranger.
3. **Supprimer la branche `socle-pr1`** du dépôt (elle existe toujours, je ne la supprime pas sans ton accord).

## À constater quand Discord sera en service

Rien de ceci n'a tourné pour de vrai, seulement contre un Discord simulé :

- un jeu ajouté à la main reçoit ses jalons (J-30, J-7, J-1, jour J) ; à vérifier avec « Message TEST » ;
- le message n'annonce que la console prévue d'un jeu quand tu en as choisi une ;
- un report simulé est annoncé une seule fois, un jalon une seule fois.

## Écarts et limites connus

- **Slugs de plateformes** : dans `plateformes.js`, ceux de Switch 2 et Xbox Series sont faux (`switch-2` et `series-x-s` en vrai,
  `nintendo-switch-2` et `xbox-series-x-s` dans le code), sans effet puisque la reconnaissance se fait par le nom.
- **Réponses fabriquées** : celles de `igdb.test.mjs` et de `rawg.test.mjs` ne sont pas des réponses enregistrées ; à remplacer.
  Seules les réponses d'IGDB (recherche du 12/12/2026) ont été vues en vrai par moi : celles de Wikipédia, Wikidata, RAWG et
  SteamGridDB ne l'ont pas été depuis mon bac à sable (leur API répondait « trop de requêtes » ou sa doc était illisible).
  Tu as essayé ces fonctions sur ton S26 ; si une fiche sort vide ou mal remplie un jour, dis-moi le jeu.
- **Données de `verif:ui`** : « Bravo Racing » porte la plateforme `Xbox Series X|S`, qui n'est pas une clé valide (`Xbox Series`) ;
  il n'apparaît donc jamais dans les mesures. Écart repéré le 12/12/2026, pas corrigé (une PR, un sujet).
- **Contraste des compteurs en clair** : la spec prévoit un trait de contour de 1,5 px sur les chiffres colorés ; il ne se mesure pas
  avec l'outil du dépôt, donc le thème clair utilise des couleurs de palier assombries (4,5:1 mesuré à la main) pour le texte coloré des
  compteurs ; les fonds des languettes et bandeaux, eux, sont les mêmes qu'en sombre depuis le 15/12/2026.
- **Horloge** : « carte visible » est approché par « carte de la liste » (la page n'a qu'une horloge ; l'IntersectionObserver ne sert
  qu'à la barre réduite du héros).
- **Jeux modifiés** : un jeu IGDB dont les dates ont été corrigées à la main garde ses dates (le cron ne le relit plus) ; sa fiche
  propose « Reprendre les dates d'IGDB » (demande le relais). Un changement de titre seul ne fige rien : le message Discord garde
  alors le titre d'IGDB.
- **RAWG, conditions d'usage** : l'attribution « Source : RAWG » est affichée sans lien ; un lien est peut-être exigé par leurs
  conditions (page illisible ici). `description_raw`, `developers`, `publishers`, `tags`, `platforms`, `tba` et `background_image` ne
  sont pas confirmés par leur doc.
- **Image de la fiche** : l'image de Wikipédia peut être un logo, celle de RAWG est une capture large (`background_image`), pas une
  jaquette verticale : elle n'est utilisée que si tu cliques « Utiliser l'image… ». Elle se charge depuis le serveur de la source,
  qui voit ton adresse IP (permis par les règles).
- **Fiche sur l'appareil seulement** : la description et les infos ne partent pas chez le relais (la copie en KV est limitée à
  400 000 caractères et le cron n'en a pas besoin) ; un autre navigateur n'a pas ta fiche. Pas de synchro entre appareils.
- **Ordre état / envoi** : j'écris l'état après un envoi réussi, pour qu'un refus de Discord soit réessayé le tour suivant.
  Contrepartie : si l'écriture KV échoue juste après un envoi réussi, le message peut repartir une fois.
- **Écritures KV** : le plan gratuit en autorise 1 000 par jour. La liste n'est déposée qu'après 2 s sans changement, et le cron
  écrit un état par liste et par jour ; à surveiller si l'usage grossit.
- **Mention de version** : elle garde `12/12/2026` (format commun aux dépôts) alors que les dates de jeux sont en `12/12/26` ; à
  changer si tu veux l'harmoniser, mais c'est le bloc commun à tous tes dépôts.

## Critères de réussite de la spec

- Recherche < 1 s sur le S26 : jamais mesuré. Trois dates à comparer à la page IGDB : à faire à la main.
- Cron : TEST, un jalon une seule fois, un report simulé, à 5 h 30 : testés contre un Discord simulé, jamais en réel.
- Lint, tests verts ; zones de 48 px, contraste, focus, mouvement réduit et débordements mesurés par `verif:ui` (en local et dans le
  job CI « Interface »).

## Plus tard (hors V1)

- Flux calendrier `.ics` des sorties suivies.
- Import de la liste de souhaits Steam.

**Affiche de la fiche** (13/12/2026) : à regarder sur le S26 et le PC, en sombre et en clair : la jaquette de 168 px est-elle nette (image `cover_big_2x`) ? Le titre et le compte à rebours se lisent-ils sur le fond flou ? Téléphone couché : l'en-tête redevient-il compact (jaquette de 64 px, seuil de 650 px de haut) ? Jeu sans jaquette : l'en-tête reste compact. Le flou est un `filter: blur` sur une image : à juger sur un téléphone modeste si l'ouverture de la fiche saccade.

**Jaquette de la liste à 56 px** (13/12/2026) : à regarder sur le S26 et le PC, dans « À venir » (liste) et dans « Sortis » : la jaquette est-elle assez grande pour reconnaître le jeu, et la ligne (97 px au lieu de 75 à 412 px) reste-t-elle assez dense ? Texte au maximum : la jaquette reste à 40 px.

**Titre « Game_Timer »** (13/12/2026) : à regarder sur le S26 : le titre en police pixel est-il lisible à taille normale et à texte agrandi, et le « _ » bleu se voit-il bien en thème clair comme en sombre ? Le nom de l'appli installée et le titre de l'onglet restent « Game Timer » (non changés).

**Nouvelle icône** (13/12/2026) : à regarder sur le S26. Après la mise à jour, l'ancienne icône reste peut-être sur l'écran d'accueil : Android ne la rafraîchit pas toujours pour une appli déjà installée ; si c'est le cas, désinstalle l'appli puis réinstalle-la depuis Chrome. Dans l'appli : chronomètre blanc en thème sombre, noir en thème clair, dans l'en-tête.

**Jaquette du héros à 96 px** (13/12/2026) : à regarder sur le S26 et le PC, dans « À venir » : la jaquette (plus grande que celle des lignes) est-elle nette sur l'écran du S26, le titre long reste-t-il lisible à 360 px, et le héros (277 px au lieu de 234 à 412 px) ne pousse-t-il pas trop la liste vers le bas ? Texte au maximum : la jaquette reste à 66 px.

**Signe des changements de date** (13/12/2026) : à regarder sur le S26 et le PC, en sombre et en clair : après une actualisation qui trouve un report, la pastille violette est-elle lisible sur la liste, la grille, le héros ? La fiche affiche-t-elle le bandeau et l'ancienne date barrée dans Sorties ? La pastille disparaît-elle des cartes 30 jours après, sans quitter la fiche ?

**Lien « Voir le trailer »** (14/12/2026) : à essayer sur le S26 : le bouton s'ouvre-t-il dans le navigateur ou dans l'appli YouTube, et la recherche ramène-t-elle bien le trailer du jeu ? Si un titre ambigu ramène autre chose, dis-moi le jeu : le lien direct d'IGDB serait alors à reprendre (demande d'accord pour le Worker).

**Textes plus courts, deuxième passe** (14/12/2026) : à relire sur le S26 : un message te paraît-il maintenant trop sec ou ambigu (sauvegarde, fiche sans description, actualisation, mise à jour) ? Dis-moi lequel et je le rallonge.

**Délai de 20 s** (14/12/2026) : à essayer sur le S26 sur un réseau qui avale la requête (portail Wi-Fi sans connexion, par exemple) : l'actualisation affiche-t-elle l'erreur au bout de 20 s environ et le bouton redevient-il utilisable ? Les autres appels (recherche, copie de la liste) n'ont pas de délai : à ajouter si un blocage s'y produit.

**Audit de robustesse, écarts acceptés** (14/12/2026) : le Worker ne contrôle que l'en-tête `Origin` ; une date `ajouteLe` illisible est rangée à 1970.

**Nom « Game_Timer »** (14/12/2026) : à regarder sur le S26 : le nom sous l'icône de l'écran d'accueil ne change qu'après désinstallation et réinstallation de la PWA (limite d'Android, à vérifier). Le titre de l'onglet et l'en-tête changent tout de suite. Le prochain vrai message Discord (« Message TEST ») portera « Game_Timer » : regarde si le tiret bas s'affiche bien.

**Fiche à segments** (14/12/2026) : à regarder sur le S26 et le PC, en sombre et en clair : la barre d'onglets en segments se lit-elle comme celle de l'affichage ? Sur un jeu qui sort sur plusieurs consoles, choisir « ma console » sur une carte te paraît-il évident (rond, contour, « Ma console »), et « Aucune » se trouve-t-il ? « Zone dangereuse » fait-il assez peur pour « Supprimer ce jeu » sans être lourd ? Texte agrandi : rien n'est rogné dans la fiche.

**Fond presque net de la fiche** (14/12/2026) : à regarder sur le S26 avec de vraies jaquettes, en sombre et en clair : le fond (flou 4 px) gêne-t-il la jaquette nette devant ? Le bloc bleu du titre et la puce du compte à rebours se lisent-ils sur une jaquette très claire et sur une très sombre ? L'en-tête, un peu plus haut qu'avant, laisse-t-il assez de place au contenu ?

**Barre du héros en mini-héros** (14/12/2026) : à regarder sur le S26 avec de vraies jaquettes, en sombre et en clair : le fond de jaquette gêne-t-il les blocs ? Avec un titre long, le titre coupé par « … » te suffit-il ? Le compteur reste-t-il toujours entier ? La barre, un peu plus haute (64 px), mange-t-elle trop de liste ? À 360 px elle ne montre que la jaquette et le compteur : est-ce acceptable ?

**Haut du héros** (14/12/2026) : à regarder sur le S26 et le PC, en sombre et en clair, avec de vraies jaquettes : le fond presque net se lit-il sans gêner le titre (bloc tonal) et les pastilles de console ? La jaquette qui dépasse de 14 px te plaît-elle ? Le trait de couleur du bas manque-t-il ? Les trois cartes du carrousel restent-elles cohérentes ?

**Réglages en accordéon** (14/12/2026) : à regarder sur le S26 : à chaque retour dans Réglages, seul Apparence est ouvert ; ouvrir un groupe ferme l'autre ; une alerte (webhook, liste abîmée) se voit-elle assez dans le résumé du groupe replié, ou veux-tu qu'elle rouvre son groupe ?

**Billet du héros** (14/12/2026) : à regarder sur le S26 et le PC, en sombre et en clair, avec une sortie de l'année prochaine (l'année doit s'afficher à côté du jour de la semaine) : le mois à la verticale se lit-il bien sur le bandeau coloré ? Le billet est-il assez bas ?

**Consoles dans l'en-tête de la fiche** (14/12/2026) : à regarder sur le S26, en sombre et en clair, avec un jeu sur 3 consoles ou plus : les pastilles tiennent-elles sur une ligne ou passent-elles proprement à la suivante ? L'anneau de la console choisie se voit-il bien dans les deux thèmes ? La hauteur de l'en-tête te gêne-t-elle ?

**Barre d'affichage compacte** (14/12/2026) : à regarder sur le S26 (412 px) : barre ouverte, les segments, le filtre et le chevron tiennent-ils sur une ligne ? Le chevron seul (sans texte) se comprend-il comme « replier » ? Fermée, rien ne change.

**Grille à 3 colonnes** (14/12/2026) : à regarder sur le S26 (412 px), en sombre et en clair, avec une vraie liste : les titres et le bandeau de date des cartes de 3 colonnes se lisent-ils ? Les deux icônes de grille (2×2 et 3×2) se distinguent-elles sans libellé ? La barre ouverte tient-elle sur une ligne (4 icônes, filtre, chevron) ?

**Repères de période** (14/12/2026) : à regarder sur le S26 avec ta vraie liste : « Aujourd'hui / Cette semaine / mois » aident-ils à lire, ou la liste est-elle trop hachée ? Le seuil « Cette semaine » (1 à 7 jours) te convient-il ? Les dates vagues sous « Date à préciser » en fin de liste.

**Barre d'affichage permanente** (15/12/2026) : à regarder sur le S26 (412 px et, si tu as un petit écran, 360 px) : les quatre icônes et le filtre tiennent-ils sur une ligne ? Sans le nom écrit du mode, reconnais-tu Liste, Grille 2, Grille 3 et Console au premier coup d'œil ?

**Formulaire « Modifier la fiche » en onglets** (15/12/2026) : à regarder sur le S26, en sombre et en clair : la barre « Annuler / Enregistrer » reste-t-elle collée en bas quand le clavier est ouvert ? Les trois onglets et les champs par deux se lisent-ils sans se couper à texte agrandi ? L'aperçu de la jaquette suit-il l'adresse collée ? Une erreur de titre saisie depuis l'onglet Sorties te ramène-t-elle sur Infos ? Les boutons Wikipédia / RAWG / Jaquette tiennent-ils sur une ligne ? La feuille des jaquettes se ferme-t-elle d'un tap sur une jaquette, et Échap ne ferme-t-il qu'elle ?

**Page figée derrière une fenêtre** (15/12/2026) : à regarder sur le S26 : ouvre la fiche, un formulaire, les filtres, la petite feuille des jaquettes, glisse dans la fenêtre et sur le fond grisé : la liste derrière ne doit plus bouger, et elle doit retrouver sa position à la fermeture. Sur le PC : la page derrière saute-t-elle de la largeur de la barre de défilement à l'ouverture ?

**Réglages : bandeau, icônes, vignettes** (15/12/2026) : à regarder sur le S26, en sombre et en clair : les icônes de groupe et leur badge se lisent-ils ? Un tap sur une ligne du bandeau ouvre-t-il le bon groupe et le fait-il défiler jusqu'à lui ? Les trois vignettes de thème se touchent-elles bien et montrent-elles bien le choix en cours ?

**Mes machines en cartes** (15/12/2026) : à regarder sur le S26, en sombre et en clair : les deux colonnes se touchent-elles bien ? Le liseré de couleur se voit-il assez sur le fond sombre (il prend une variante plus claire depuis le 15/12/2026) ? Désactiver la dernière console suivie est-il toujours refusé avec le message « La dernière reste activée » ?

**Logo AM.31 neutre** (15/12/2026) : à regarder sur le S26, en sombre et en clair : le logo (blanc ou gris) se voit-il assez sur le fond, contour compris ? Le double appui bascule-t-il bien vers le bleu d'origine puis revient ? Si le contour manque de relief, il reste la variante B (contour contrasté).

**Mois du billet horizontal** (15/12/2026) : à regarder sur le S26, en sombre et en clair : « JAN. » se lit-il en entier dans le bandeau coloré ? Le billet te paraît-il assez bas ? À texte agrandi, rien n'est coupé ?

**Titres de jeu en police système** (15/12/2026) : à regarder sur le S26 : le titre du héros, de la barre du héros et de la fiche, désormais comme la liste, se lit-il bien ? Un titre long tient-il mieux (la police système est moins large que le mono) ?

**Grille 3 sans secondes** (15/12/2026) : à regarder sur le S26 (412 px) : les compteurs de la grille à 3 colonnes (« 11 h 59 min ») tiennent-ils sur une ligne ? Un titre long coupé par « … » reste-t-il reconnaissable ? Les secondes restent visibles en Liste, Grille 2 et dans le héros.

**Jaquette de la fiche à 128 px** (15/12/2026) : à regarder sur le S26, en sombre et en clair : l'affiche reste-t-elle assez grande pour reconnaître le jeu ? Le contenu de l'onglet remonte-t-il assez ? Le fond presque net et le bloc tonal du titre sont inchangés.

**Actualiser dans Réglages** (15/12/2026) : à regarder sur le S26 : le bouton est-il à la même place sur À venir, Sortis et Réglages ? Un tap dans Réglages relit-il bien les dates (par exemple après avoir saisi une clé) ?

- [ ] **S26 (Précommandé)** : coche « Précommandé » dans Sorties d'une fiche ; l'icône ronde apparaît dans l'en-tête de la fiche, en liste et en grille 2 et 3 colonnes, la puce « PRÉCO. » sur le héros, à côté de la pastille de console (Xbox Series comprise) ; sombre et clair, texte agrandi.

- [ ] **S26 (tri de Sortis)** : dans « Sortis », la dernière sortie est en haut (Récents) ; Filtres propose Récents, Anciens, Titre, Ajout ; régler le filtre de console dans « Sortis » ne change pas celui d'« À venir », et inversement ; le point sur « Filtres » compte bien l'écart au défaut de l'écran affiché.

- [ ] **S26 (dates vagues)** : dans « À venir » en liste, un jeu à date vague (par exemple « Mars 2027 ») est en bas de son mois, un trimestre (« T2 2027 ») et une année (« 2028 ») ont leur propre repère après la fin de leur période ; « Date à préciser » ne garde que les jeux sans date.

- [ ] **S26 (segments sans coche)** : dans Filtres de « Sortis », « Récents » tient sur une ligne ; le choix du thème, de la région et du tri se lit sans coche (fond d'accent et gras) ; assez lisible ?

- [ ] **S26 (liseré des segments)** : le choix en cours dans Filtres, Réglages (thème, région) et la barre d'affichage se repère-t-il d'un coup d'œil, en sombre et en clair ? Le liseré bleu de 3 px sous le segment choisi est-il assez net ?

- [ ] **S26 (mode Console retiré)** : la barre d'affichage de « À venir » montre trois icônes puis Filtres ; si ton appli était sur l'ancien mode Console, elle s'ouvre en liste ; le filtre de console de la feuille Filtres suffit-il ?

- [x] **S26 (achat prévu ailleurs)** : filtre Switch 2 dans « À venir » sur un jeu dont l'achat est prévu sur une autre console : la date Switch 2 s'affiche (plus « Aucune sortie annoncée »), un petit panier de la console d'achat est dans le coin bas droit de la jaquette (liste, grille 2, grille 3), la carte n'a pas changé de hauteur ; sans filtre, la ligne montre la console d'achat et aucun panier.

- [x] **S26 (PC en jaune)** : pastille PC jaune à texte noir, liseré des jeux PC seuls, filtre PC allumé, « Mes machines », bandeau du mois du héros, en sombre et en clair (liseré plus foncé) : lisibilité et ressemblance avec l'orange du J-1 ?

- [x] **S26 (vignette précommandé teintée)** : rond et puce à la couleur de la console d'achat (jaune PC, rouge Switch 2, vert Xbox, gris sans choix), en sombre et en clair ; un jeu précommandé sous filtre n'a qu'un panier.

- [x] **S26 (interrupteur « Précommandé »)** : allumé, il a la couleur de la console d'achat (gris sans choix), en sombre et en clair.
