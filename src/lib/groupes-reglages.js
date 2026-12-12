// Réglages en cartes repliables : le résumé et l'état de chaque groupe, et ceux qui s'ouvrent d'office. Logique pure.
// Un état n'est jamais porté par la couleur seule : le texte du résumé dit lui-même le problème (« Webhook refusé »).
export const GROUPES = ['apparence', 'machines', 'discord', 'donnees', 'sauvegarde', 'apropos'];
export const NOMS = { apparence: 'Apparence', machines: 'Mes machines', discord: 'Discord et relais', donnees: 'Sources de données', sauvegarde: 'Sauvegarde', apropos: 'À propos' };

const jourFr = (jour) => jour.split('-').reverse().join('/');
const JOUR = /^\d{4}-\d{2}-\d{2}$/;

// `etat` : 'ok' (rien à faire), 'neutre' (pas encore configuré) ou 'alerte' (à traiter).
// Les clés sont facultatives : jamais une alerte, le résumé dit seulement lesquelles sont là.
function texteCles(rawg, sgdb) {
  if (rawg && sgdb) return { etat: 'ok', texte: 'Clés RAWG et SteamGridDB enregistrées' };
  if (rawg) return { etat: 'ok', texte: 'Clé RAWG enregistrée' };
  if (sgdb) return { etat: 'ok', texte: 'Clé SteamGridDB enregistrée' };
  return { etat: 'neutre', texte: 'Aucune clé (facultatif)' };
}

export function resumerGroupes({ libelleTheme, region, machines, relais, code, synchro, cleRawg, cleSgdb, nbJeux, derniere, avertirSauvegarde, abimee, version }) {
  let discord;
  if (!relais) discord = { etat: 'neutre', texte: 'Relais non configuré' };
  else if (synchro === 'webhook') discord = { etat: 'alerte', texte: 'Webhook Discord refusé' };
  else if (synchro === 'echec') discord = { etat: 'alerte', texte: 'Dernier dépôt de la liste en échec' };
  else if (!code) discord = { etat: 'neutre', texte: 'Pas de code de liste' };
  else discord = { etat: 'ok', texte: 'Relais et code configurés' };

  let sauvegarde;
  if (abimee) sauvegarde = { etat: 'alerte', texte: 'Liste abîmée mise de côté' };
  else if (nbJeux === 0) sauvegarde = { etat: 'neutre', texte: 'Rien à sauvegarder' };
  else if (!JOUR.test(derniere || '')) sauvegarde = { etat: 'alerte', texte: 'Jamais sauvegardé' };
  else sauvegarde = { etat: avertirSauvegarde ? 'alerte' : 'ok', texte: `Dernière : ${jourFr(derniere)}` };

  return {
    apparence: { etat: 'ok', texte: `${libelleTheme} · ${region === 'monde' ? 'Monde' : 'Europe'}` },
    machines: { etat: 'ok', texte: machines.join(', ') },
    discord,
    donnees: texteCles(cleRawg, cleSgdb),
    sauvegarde,
    apropos: { etat: 'ok', texte: version || 'Version inconnue' },
  };
}

// S'ouvrent d'office : une alerte (elle se voit sans rien toucher) et « Discord et relais » tant qu'il reste à le configurer
// (c'est le premier réglage dont on a besoin). Les autres groupes en « neutre » (clé RAWG facultative, liste vide) restent repliés.
export function ouverturesInitiales(resumes) {
  const ouverts = {};
  for (const g of GROUPES) ouverts[g] = resumes[g].etat === 'alerte' || (g === 'discord' && resumes[g].etat === 'neutre');
  return ouverts;
}
