// Table des consoles : nom stocké, couleur de pastille, et comment les reconnaître dans IGDB.
//
// La doc IGDB ne donne AUCUN identifiant de plateforme pour Switch 2, Xbox Series X|S ni PC (relu le 09/12/2026, seul
// « 48 = PlayStation 4 » y apparaît en exemple). On reconnaît donc une plateforme à son nom et son « slug » renvoyés par
// IGDB, pas à un numéro. Les motifs ci-dessous sont des hypothèses à confirmer sur une vraie réponse (RESTE-A-FAIRE) ;
// une plateforme non reconnue garde son nom IGDB et prend la couleur neutre, elle ne casse rien.

// Couleurs de console de game-library (aplat plein, texte blanc ; contrastes mesurés dans tasks/spec.md), sauf le PC : jaune d'or à texte noir (Antoni,
// 26/12/2026). Un jaune ne tient ni le blanc ni un trait sur fond clair : `texte` et `lisereClair` (or plus foncé) lui sont propres.
export const PLATEFORMES = [
  { cle: 'PS5', famille: 'PlayStation', couleur: '#0b3d91', lisereSombre: '#7aa8f7', motif: /^playstation 5$|^ps5$/i, slugs: ['ps5'] },
  { cle: 'PS4', famille: 'PlayStation', couleur: '#082c6b', lisereSombre: '#4e7dd5', motif: /^playstation 4$|^ps4$/i, slugs: ['ps4--1', 'ps4'] },
  { cle: 'Xbox Series', famille: 'Xbox', couleur: '#107C10', lisereSombre: '#4fcb4f', motif: /xbox series/i, slugs: ['xbox-series-x-s'] },
  { cle: 'Xbox One', famille: 'Xbox', couleur: '#0a5c0a', lisereSombre: '#3a9d3a', motif: /^xbox one$/i, slugs: ['xboxone'] },
  { cle: 'Switch 2', famille: 'Nintendo', couleur: '#e4000f', lisereSombre: '#e9333f', motif: /switch 2/i, slugs: ['nintendo-switch-2'] },
  { cle: 'Switch', famille: 'Nintendo', couleur: '#b3000c', lisereSombre: '#d1666d', motif: /^nintendo switch$/i, slugs: ['switch'] },
  { cle: 'PC', famille: 'PC', couleur: '#f5c400', texte: '#000000', lisereSombre: '#f5c400', lisereClair: '#a17c00', motif: /^pc( \(microsoft windows\))?$|^windows$/i, slugs: ['win'] },
];

export const COULEUR_INCONNUE = '#4b5563';
export const MACHINES_DEFAUT = ['Switch 2', 'Xbox Series', 'PC'];
export const CLES = PLATEFORMES.map((p) => p.cle);

// Les machines proposées dans les réglages : les sept connues.
export const parCle = (cle) => PLATEFORMES.find((p) => p.cle === cle) || null;
export const couleurDe = (cle) => parCle(cle)?.couleur ?? COULEUR_INCONNUE;

// Les couleurs d'aplat (pastilles) sont trop sombres pour un simple trait sur fond sombre : PS5, PS4, Xbox One et Switch
// y font moins de 3:1 (WCAG 1.4.11, mesuré dans plateformes.test.mjs). Le liseré prend donc une variante plus claire en thème sombre seulement.
export const COULEUR_INCONNUE_LISERE_SOMBRE = '#8a94a3';
export const lisereSombreDe = (cle) => parCle(cle)?.lisereSombre ?? COULEUR_INCONNUE_LISERE_SOMBRE;
// En thème clair l'aplat fait le liseré, sauf s'il est trop clair pour le fond (`lisereClair`).
export const lisereClairDe = (cle) => parCle(cle)?.lisereClair ?? couleurDe(cle);
// Texte posé sur l'aplat.
export const texteDe = (cle) => parCle(cle)?.texte ?? '#ffffff';
// Variables CSS d'une console : l'aplat (--console), ses deux variantes de liseré et le texte posé dessus. Le texte est toujours écrit, pour qu'aucun
// élément n'hérite celui d'une autre console.
export const styleConsole = (cle) => ({ '--console': couleurDe(cle), '--console-lisere-sombre': lisereSombreDe(cle), '--console-lisere-clair': lisereClairDe(cle), '--sur-console': texteDe(cle) });
export const familleDe = (cle) => parCle(cle)?.famille ?? '';

// Reconnaît une plateforme IGDB ({ name, slug }) ; renvoie la clé canonique, ou le nom IGDB tel quel si inconnue.
export function cleDepuisIgdb(plateforme) {
  const nom = typeof plateforme?.name === 'string' ? plateforme.name.trim() : '';
  const slug = typeof plateforme?.slug === 'string' ? plateforme.slug : '';
  const trouvee = PLATEFORMES.find((p) => p.slugs.includes(slug)) || PLATEFORMES.find((p) => p.motif.test(nom));
  return trouvee ? trouvee.cle : nom;
}

// Entrée non fiable (stockage) : une liste de machines ne garde que des clés connues, sans doublon ; vide → défaut.
export function machinesValides(liste) {
  const gardees = Array.isArray(liste) ? [...new Set(liste.filter((c) => CLES.includes(c)))] : [];
  return gardees.length ? gardees : [...MACHINES_DEFAUT];
}

// Console d'achat prévue d'un jeu (choisie sur la fiche) : retenue seulement si elle fait encore partie des consoles `cles` du jeu
// (sorties de la liste, machines cochées). Sinon on l'ignore au lieu de cacher le jeu : une machine décochée ou une sortie retirée
// ne doit jamais faire disparaître un jeu de l'écran.
export const consoleRetenue = (jeu, cles) => (typeof jeu.consolePrevue === 'string' && cles.includes(jeu.consolePrevue) ? jeu.consolePrevue : '');
