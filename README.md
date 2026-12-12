# Game Timer

Compte à rebours des sorties de jeux vidéo, console par console, sur les seules machines d'Antoni (par défaut Switch 2,
Xbox Series X|S et PC), avec un message Discord à 5 h 30, heure de Paris, quand une sortie approche ou change de date.

## État actuel

**Tout le code du plan est fusionné (PR 1 à 5) : recherche IGDB avec repli RAWG, liste, grille, fiche, onglet « Sortis »,
copie de la liste en KV, message Discord quotidien (jalons, reports, « Cette semaine »), cron 5 h 30 heure de Paris, « Message
TEST ».** Le Worker est déployé avec les secrets Twitch : la recherche IGDB a répondu pour de vrai le 12/12/2026
(un défaut de lecture des dates, révélé par cet essai, est corrigé). Rien d'autre n'a tourné pour de vrai : pas de webhook Discord,
pas de message de 5 h 30 ; le reste a été essayé avec un relais et un Discord simulés. L'appli a trois vues (À venir, Sortis, Réglages) dans une barre de navigation basse, ou un rail à gauche dès 600 px (sortir de « À venir » ajoute une entrée d'historique : le geste Retour d'Android y revient au lieu de fermer l'appli, et le titre de la page dit la vue courante). « À venir » montre en haut un héros (la prochaine sortie à date exacte, en bandeau (jaquette de 48 px, pastilles, compte à rebours sur une ligne, « Sort aujourd'hui » le jour J, barre de progression et prochain message Discord ; les lignes de la liste, de l'agenda, de « Par console » et de « Sortis » ont une jaquette de 40 px et une barre de progression, la grille passe à trois colonnes dès 600 px) ; on glisse de côté pour les deux suivantes des 30 jours), qui se réduit en barre fine sous l'en-tête quand on défile. Dessous, une ligne « Affichage : Liste » avec un chevron (bloc **replié par défaut**, état mémorisé) et « Filtres » en icône avec sa pastille ; dépliée, elle montre quatre affichages : Liste, Grille, Agenda (cette semaine, ce mois-ci, plus tard, date vague, à annoncer) et Console (un bouton par machine cochée). La recherche (bouton « + » de l'en-tête) et les filtres s'ouvrent en feuilles du bas. Un jeu s'ajoute aussi **à la main** (onglet « À la main » de la recherche, ou bouton proposé quand la recherche échoue, sans relais par exemple) : titre, jaquette facultative en https, une ou plusieurs consoles avec jour, mois, trimestre, année ou « à annoncer ». La fiche d'**un jeu quelconque** se modifie à tout moment (« Modifier ») et se supprime (« Supprimer », avec 5 s pour annuler). Un jeu manuel, ou un jeu IGDB dont tu as corrigé les dates, n'est plus relu chez IGDB par le cron ; il garde ses messages Discord de jalons (J-30, J-7, J-1, jour J), jamais de « report ». Le formulaire propose aussi « **Compléter la fiche** » : recherche sur Wikipédia FR (sans clé, avec les infos de Wikidata : développeur,
éditeur, modes de jeu, série) ou sur RAWG (avec ta clé de Réglages), puis description, infos et image proposées à relire avant d'enregistrer ;
la fiche les affiche avec leur source (texte de Wikipédia sous CC BY-SA 4.0). Description et infos restent sur l'appareil : elles ne sont pas
envoyées au relais. Avec un relais, « **Chercher une jaquette** » propose aussi des jaquettes verticales de SteamGridDB (le Worker garde la clé, secret `SGDB_API_KEY`). La mise en service attend tes secrets (voir `RESTE-A-FAIRE.md`).

Les icônes sont des Material Symbols arrondis de Google, embarqués dans `src/components/Icone.jsx` (17 tracés, aucune requête réseau) : navigation, ajout, filtres, affichages, fermer, modifier, supprimer, enregistrer, chercher, exporter et restaurer.

La fiche d'un jeu a un en-tête fixe (jaquette, titre, compte à rebours de la sortie la plus proche, croix) et trois onglets : Sorties (une ligne par console, frise des 14 jours, prochain message Discord), À propos (description coupée à trois lignes avec « Lire la suite », infos, source) et Gérer (Modifier, Supprimer avec ses 5 secondes pour annuler). Toucher la jaquette l'ouvre en grand (IGDB : taille « 1080p » de la doc), Échap ou un appui la referme.
Réglages est rangé en six groupes repliables (Apparence, Mes machines, Discord et relais, Sources de données, Sauvegarde, À propos), chacun avec un résumé et un point d'état ; une alerte (webhook refusé, liste abîmée, jamais sauvegardé) ou un relais à configurer déplie son groupe d'office. Thème et région se choisissent par une barre à segments, les machines par des interrupteurs (la dernière reste activée).
Réglages › **Sauvegarde** : « Exporter » télécharge `game-timer-AAAA-MM-JJ.json` (jour de Paris) avec ta liste, tes fiches et tes réglages (machines, région, tri, affichage, thème), jamais ta clé RAWG, ton code de liste ni l'adresse du relais. « Restaurer… » lit un fichier, le valide jeu par jeu, montre un aperçu (jeux à ajouter, déjà présents, ignorés) et ne fait la fusion qu'au clic sur « Appliquer » : ta liste actuelle l'emporte sur un doublon, rien n'est jamais remplacé. Les réglages du fichier ne sont repris que si tu le demandes dans l'aperçu (proposé d'office quand ta liste est vide). Une ligne rappelle la date du dernier export et passe en avertissement après 30 jours. Un fichier venu d'ailleurs est une entrée non fiable : mauvais format, mauvaise version ou fichier trop gros sont refusés avec une phrase qui dit quoi faire. Si le stockage de la liste (`gt_v1`) est illisible, l'appli copie le texte tel quel dans `gt_v1_abimee` avant toute écriture (une seule copie, la première) ; Réglages › Sauvegarde propose alors « Exporter le texte » (fichier `.txt`) et « Supprimer la copie » (avec confirmation). « Restaurer » ne lit pas cette copie : elle sert à réparer à la main.

`npm run verif:ui` construit le site puis le mesure dans Chromium (360, 412 et 900 px dans les deux thèmes, plus 206 px et 412 px avec texte à 200 % en sombre) : cibles de 48 px, contraste de 4,5:1, focus visible, mouvement réduit, contraste élevé de Windows, historique de navigation, débordements, erreurs JavaScript. Il tourne dans le job « Interface » de la CI (sauté sur une PR qui ne touche que des `.md`) et garde une capture par étape en artefact.

Prévu par la spec : une PWA sur GitHub Pages (`antoniman31.github.io/Game_Timer/`, React 19 et Vite), un Worker Cloudflare
`game-timer-proxy` qui interroge IGDB (RAWG en repli) et envoie les messages Discord par son cron.

## Où lire la suite

- `tasks/spec.md` : ce que l'app fera, et ce qu'elle ne fera pas.
- `tasks/plan.md` : les tâches T0 à T10 et leur découpage en six PR.
- `RESTE-A-FAIRE.md` : par quoi reprendre.
- `JOURNAL.md` : l'histoire du dépôt.
- `CLAUDE.md` : les règles de travail.
