// Réglages en cartes repliables : le résumé et l'état de chaque groupe, et ceux qui s'ouvrent d'office. Logique pure.
// Un état n'est jamais porté par la couleur seule : le texte du résumé dit lui-même le problème (« Webhook refusé »).
export const GROUPES = ['apparence', 'machines', 'discord', 'donnees', 'sauvegarde', 'apropos'];
// Une icône Material Symbols par groupe (voir Icone.jsx) : un repère, jamais le seul porteur du sens (le nom du groupe est écrit).
export const ICONES = { apparence: 'palette', machines: 'console', discord: 'notification', donnees: 'donnees', sauvegarde: 'sauvegarde', apropos: 'info' };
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

// Bandeau de statut : une ligne par groupe EN ALERTE, dans l'ordre des groupes. « neutre » (pas encore configuré, facultatif) n'en est
// jamais une : le bandeau ne dit que ce qui est cassé ou en retard, et n'existe pas quand tout va bien.
export const alertesReglages = (resumes) => GROUPES.filter((g) => resumes[g]?.etat === 'alerte').map((id) => ({ id, nom: NOMS[id], texte: resumes[id].texte }));

// Réglages est un accordéon : un seul groupe ouvert à la fois, et à chaque arrivée dans l'écran seul « Apparence » l'est (demande d'Antoni,
// 14/12/2026). Une alerte ne rouvre donc plus son groupe de force : le point d'état et le résumé de la carte repliée la montrent.
// Un autre écran peut quand même envoyer vers un groupe précis (« Restaurer » ouvre Sauvegarde) ; un nom inconnu retombe sur Apparence.
export const GROUPE_PAR_DEFAUT = 'apparence';
export const groupeInitial = (demande) => (GROUPES.includes(demande) ? demande : GROUPE_PAR_DEFAUT);
export const basculerGroupe = (ouvert, g) => (ouvert === g ? '' : g);
