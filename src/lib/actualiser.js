// Actualisation des dates : l'appli relit IGDB pour les jeux de la liste et met leurs dates à jour (report, avance, jour précisé).
// Avant, une liste gardait les dates du jour de l'ajout : seul le cron de 5 h 30 voyait un report, et il n'écrivait rien dans la liste.
// Logique pure (le réseau passe par api.js) : une réponse d'IGDB est une entrée non fiable, chaque jeu mis à jour est revalidé.
import { dateNumerique, libelleDate, aujourdhuiParis, joursEntre } from './dates.js';
import { horsMachines, validerEntree } from './liste.js';

export const CLE_ACTUALISE = 'gt_actualise';
// 6 h : assez court pour qu'un report se voie dans la journée, assez long pour ne pas relire IGDB à chaque retour dans l'appli.
export const DELAI_AUTO_MS = 6 * 60 * 60 * 1000;

const MESSAGE_ECRITURE = "Date d'actualisation non enregistrée : stockage du navigateur plein ou bloqué. L'appli relira IGDB à la prochaine ouverture.";

export function lireActualisation(stockage = globalThis.localStorage) {
  try {
    const brut = stockage.getItem(CLE_ACTUALISE);
    const n = typeof brut === 'string' && /^\d{1,16}$/.test(brut) ? Number(brut) : 0;
    return Number.isSafeInteger(n) ? n : 0;
  } catch { return 0; }
}

export function ecrireActualisation(ms, stockage = globalThis.localStorage) {
  try { stockage.setItem(CLE_ACTUALISE, String(ms)); return { ok: true }; } catch { return { ok: false, raison: MESSAGE_ECRITURE }; }
}

// Une valeur du futur (horloge déréglée un jour) ne doit pas bloquer l'actualisation pour toujours.
export const doitActualiser = (derniere, maintenantMs) => !derniere || derniere > maintenantMs || maintenantMs - derniere >= DELAI_AUTO_MS;

// Jour de Paris d'un instant, pour dire « dernière actualisation le 12/12 » sans décalage la nuit du changement d'heure ; l'année
// (deux chiffres) seulement si ce n'est pas l'année en cours à `maintenantMs`.
export const jourCourtParis = (ms, maintenantMs = Date.now()) => dateNumerique(aujourdhuiParis(ms), maintenantMs) ?? '';

const cleSortie = (s) => `${s.plateforme}|${s.region}`;
const etat = (s) => `${s.date ?? ''}|${s.precision}`;
const signature = (sorties) => sorties.map((s) => `${cleSortie(s)}|${etat(s)}`).sort().join('\n');

// Ce qui a changé sortie par sortie (même console et même région). Une sortie ajoutée ou retirée n'a pas d'avant ou d'après : elle
// se compte à part, sous « autre ».
function changements(avant, apres) {
  const anciennes = new Map(avant.map((s) => [cleSortie(s), s]));
  const liste = [];
  for (const s of apres) {
    const a = anciennes.get(cleSortie(s));
    if (a && etat(a) !== etat(s)) liste.push({ plateforme: s.plateforme, region: s.region, de: { date: a.date, precision: a.precision }, vers: { date: s.date, precision: s.precision } });
  }
  return liste;
}

// 'report' et 'avance' : un jour exact devenu un autre jour exact ; 'vague' : un jour exact redevenu mois, trimestre, année ou TBD ;
// 'precisee' : une date vague devenue exacte (rien de reporté) ; 'autre' : le reste.
function typeChangement({ de, vers }) {
  if (de.precision === 'jour') return vers.precision !== 'jour' ? 'vague' : vers.date > de.date ? 'report' : 'avance';
  return vers.precision === 'jour' ? 'precisee' : 'autre';
}
const MARQUANTS = ['report', 'avance', 'vague'];

function appliquer(jeu, f, { machines, jour, degeler = false }) {
  // Une réponse sans aucune sortie est suspecte (panne d'IGDB, jeu retiré) : on garde les dates connues plutôt que de les effacer.
  if (!f?.sorties?.length) return null;
  const cs = signature(jeu.sorties) === signature(f.sorties) ? [] : changements(jeu.sorties, f.sorties).map((c) => ({ ...c, type: typeChangement(c) }));
  const marquant = cs.filter((c) => MARQUANTS.includes(c.type)).sort((a, b) => (a.vers.date ?? a.de.date).localeCompare(b.vers.date ?? b.de.date))[0];
  const { modifie, ...base } = jeu;
  const brouillon = {
    ...base,
    sorties: f.sorties,
    ...(marquant ? { report: { plateforme: marquant.plateforme, region: marquant.region, de: marquant.de, vers: marquant.vers, le: jour } } : {}),
    ...(modifie && !degeler ? { modifie: true } : {}),
  };
  const nouveau = validerEntree({ ...brouillon, horsMachines: horsMachines(brouillon, machines) });
  // validerEntree écarte en silence une sortie invalide : si une seule a disparu, la réponse d'IGDB est douteuse et on ne touche à rien.
  if (!nouveau || nouveau.sorties.length !== f.sorties.length) return null;
  return { jeu: nouveau, changements: cs, autres: cs.length === 0 && signature(jeu.sorties) !== signature(f.sorties) };
}

// Met la liste à jour avec ce que rend IGDB (`frais` : Map igdbId → jeu normalisé). Seuls les jeux IGDB sont relus, et seulement
// leurs dates ; un jeu dont les dates ont été corrigées à la main (`modifie`) n'est jamais écrasé, mais son écart est compté.
export function fusionnerDates(jeux, frais, { machines, jour }) {
  const compte = { report: 0, avance: 0, vague: 0, precisee: 0, autre: 0 };
  const details = [];
  let relus = 0;
  let verrouilles = 0;
  let change = false;
  const suite = jeux.map((jeu) => {
    if (jeu.source !== 'igdb') return jeu;
    const f = frais.get(jeu.igdbId);
    if (!f) return jeu;
    relus += 1;
    if (jeu.modifie) {
      if (f.sorties?.length && signature(jeu.sorties) !== signature(f.sorties)) verrouilles += 1;
      return jeu;
    }
    if (signature(jeu.sorties) === signature(f.sorties)) return jeu;
    const r = appliquer(jeu, f, { machines, jour });
    if (!r) return jeu;
    change = true;
    for (const c of r.changements) {
      compte[c.type] += 1;
      if (MARQUANTS.includes(c.type)) details.push({ titre: jeu.titre, type: c.type, de: c.de, vers: c.vers });
    }
    if (r.autres) compte.autre += 1;
    return r.jeu;
  });
  return { jeux: change ? suite : jeux, change, compte, details, relus, verrouilles };
}

// « Reprendre les dates d'IGDB » (fiche d'un jeu figé) : les dates d'IGDB remplacent les siennes et le jeu est de nouveau relu.
export function reprendreIgdb(jeu, f, { machines, jour }) {
  const r = appliquer(jeu, f, { machines, jour, degeler: true });
  return r ? { ok: true, jeu: r.jeu } : { ok: false, raison: "Les dates d'IGDB sont absentes ou illisibles : réessaie plus tard." };
}

const pluriel = (n, un, plusieurs = `${un}s`) => `${n} ${n > 1 ? plusieurs : un}`;
const FORMES = { report: ['report'], avance: ['avance'], vague: ['date redevenue vague', 'dates redevenues vagues'], precisee: ['date précisée', 'dates précisées'], autre: ['autre changement', 'autres changements'] };

// Les lignes du message affiché après une actualisation : le bilan, le détail des trois premiers reports, puis les jeux figés.
export function resumeMaj({ compte, details, verrouilles, relus }, maintenantMs = Date.now()) {
  const parties = Object.keys(FORMES).filter((t) => compte[t] > 0).map((t) => pluriel(compte[t], ...FORMES[t]));
  const lignes = parties.length ? [`Dates mises à jour : ${parties.join(', ')}.`] : [`Dates à jour : ${pluriel(relus, 'jeu relu', 'jeux relus')}.`];
  for (const d of details.slice(0, 3)) lignes.push(`${d.titre} : ${libelleDate(d.de, maintenantMs)} → ${libelleDate(d.vers, maintenantMs)}`);
  if (details.length > 3) lignes.push(`… et ${details.length - 3} de plus : ouvre les fiches.`);
  if (verrouilles > 0) lignes.push(`${pluriel(verrouilles, 'jeu figé a', 'jeux figés ont')} une autre date chez IGDB : ouvre ${verrouilles > 1 ? 'leurs fiches' : 'sa fiche'}.`);
  return lignes;
}

// Le dernier changement de date constaté (report, avance, date redevenue vague), tant qu'il décrit la date actuelle de sa sortie.
// Si Antoni a corrigé les dates depuis, ou si IGDB les a encore changées, il disparaît plutôt que de mentir.
function reportEnCours(jeu) {
  const r = jeu.report;
  if (!r) return null;
  const actuelle = jeu.sorties.find((s) => cleSortie(s) === `${r.plateforme}|${r.region}`);
  return actuelle && etat(actuelle) === etat(r.vers) ? r : null;
}
const sorteDe = (r) => (r.vers.precision !== 'jour' ? 'vague' : r.vers.date > r.de.date ? 'report' : 'avance');

// Bandeau de la fiche : titre et détail du dernier changement de date. null s'il ne décrit plus la date actuelle.
export function detailReport(jeu, maintenantMs = Date.now()) {
  const r = reportEnCours(jeu);
  if (!r) return null;
  const sorte = sorteDe(r);
  const constate = `constaté le ${dateNumerique(r.le, maintenantMs) ?? ''}`;
  if (sorte === 'vague') return { sorte, titre: 'Date redevenue vague', detail: `${libelleDate(r.vers, maintenantMs)} · elle était le ${libelleDate(r.de, maintenantMs)} (${r.plateforme}), ${constate}` };
  const n = Math.abs(joursEntre(r.de.date, r.vers.date));
  return { sorte, titre: `${sorte === 'report' ? 'Reporté' : 'Avancé'} de ${n} jour${n > 1 ? 's' : ''}`, detail: `${libelleDate(r.de, maintenantMs)} → ${libelleDate(r.vers, maintenantMs)} (${r.plateforme}), ${constate}` };
}

// Combien de jours après le constat une carte porte encore le signe (choix d'Antoni, 13/12/2026) ; la fiche, elle, le garde.
export const JOURS_SIGNE_SUR_LES_CARTES = 30;

// Signe à poser sur une carte (ligne, grille, héros) ou sur la ligne d'une console dans la fiche : « REPORTÉ +43 j », « AVANCÉ −12 j »
// ou « DATE VAGUE ». Seulement si la ligne montre la console et la date qui ont changé : une Switch 2 non reportée ne dit pas « reporté »
// parce que la version PC l'est. null sinon.
export function signeReport(jeu, ligne, maintenantMs = Date.now(), { duree = JOURS_SIGNE_SUR_LES_CARTES } = {}) {
  const r = reportEnCours(jeu);
  if (!r || !ligne || !ligne.cles.includes(r.plateforme) || ligne.date !== r.vers.date || ligne.precision !== r.vers.precision) return null;
  if (joursEntre(r.le, aujourdhuiParis(maintenantMs)) > duree) return null;
  const sorte = sorteDe(r);
  if (sorte === 'vague') return { sorte, jours: null, libelle: 'DATE VAGUE', court: 'vague', de: r.de };
  const jours = Math.abs(joursEntre(r.de.date, r.vers.date));
  const signe = sorte === 'report' ? '+' : '−';
  return { sorte, jours, libelle: `${sorte === 'report' ? 'REPORTÉ' : 'AVANCÉ'} ${signe}${jours} j`, court: `${signe}${jours} j`, de: r.de };
}
