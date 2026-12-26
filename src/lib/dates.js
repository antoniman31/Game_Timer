// Dates et compte à rebours. Règle de fond (spec, « Dates en jours civils ») : une date de sortie est un jour civil de Paris,
// jamais un instant UTC ; le compte à rebours vise 00:00 heure de Paris ce jour-là. J-N et les mois se comptent en jours et
// mois civils, jamais en divisant par 24 h, sinon les nuits de changement d'heure (28/03/2027, 31/10/2027) décalent d'un jour.

const FUSEAU = 'Europe/Paris';
const MS_H = 3600000;
const MS_J = 24 * MS_H;

const PARTIES = new Intl.DateTimeFormat('en-GB', {
  timeZone: FUSEAU, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
});

// Les parties de date lues à Paris pour un instant donné.
export function partiesParis(ms) {
  const p = {};
  for (const { type, value } of PARTIES.formatToParts(new Date(ms))) p[type] = Number(value);
  return { an: p.year, mois: p.month, jour: p.day, h: p.hour, min: p.minute, s: p.second };
}

const deux = (n) => String(n).padStart(2, '0');
export const versISO = (an, mois, jour) => `${an}-${deux(mois)}-${deux(jour)}`;

// Entrée non fiable : seule la forme AAAA-MM-JJ d'un jour qui existe est acceptée (pas de 2027-02-30).
export function jourValide(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [a, m, j] = iso.split('-').map(Number);
  const d = new Date(Date.UTC(a, m - 1, j));
  return d.getUTCFullYear() === a && d.getUTCMonth() === m - 1 && d.getUTCDate() === j;
}

const civil = (iso) => { const [a, m, j] = iso.split('-').map(Number); return { a, m, j }; };
const numeroJour = (iso) => { const { a, m, j } = civil(iso); return Date.UTC(a, m - 1, j) / MS_J; };

export const aujourdhuiParis = (ms) => { const p = partiesParis(ms); return versISO(p.an, p.mois, p.jour); };

// Instant de 00:00 Paris pour un jour civil. On part de minuit UTC, on retranche le décalage de Paris à cet instant, puis on
// revérifie : le décalage peut différer entre minuit UTC et minuit Paris les nuits de changement d'heure.
export function minuitParis(iso) {
  const { a, m, j } = civil(iso);
  const utc = Date.UTC(a, m - 1, j);
  const decalage = (instant) => { const p = partiesParis(instant); return Date.UTC(p.an, p.mois - 1, p.jour, p.h, p.min, p.s) - Math.floor(instant / 1000) * 1000; };
  let candidat = utc - decalage(utc);
  candidat = utc - decalage(candidat);
  return candidat;
}

// J-N en jours civils de Paris : 0 le jour même, négatif une fois passé.
export const joursRestants = (iso, maintenantMs) => numeroJour(iso) - numeroJour(aujourdhuiParis(maintenantMs));

// Jours civils entre deux dates (négatif si `vers` est avant `de`) : « reporté de 43 jours ». Jamais des millisecondes divisées par 24 h.
export const joursEntre = (de, vers) => numeroJour(vers) - numeroJour(de);

// Ajoute des jours civils (sans passer par des millisecondes, donc sans glisser d'un jour les nuits de changement d'heure).
export function ajouterJours(iso, n) {
  const { a, m, j } = civil(iso);
  const d = new Date(Date.UTC(a, m - 1, j + n));
  return versISO(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

// Ajoute des mois civils en bornant le jour (31/01 + 1 mois = 28/02 ou 29/02), comme un calendrier.
export function ajouterMois(iso, n) {
  const { a, m, j } = civil(iso);
  const total = a * 12 + (m - 1) + n;
  const an = Math.floor(total / 12);
  const mois = (total % 12) + 1;
  const dernier = new Date(Date.UTC(an, mois, 0)).getUTCDate();
  return versISO(an, mois, Math.min(j, dernier));
}

// Mois civils pleins puis jours restants entre deux jours civils (depuis <= vers).
export function moisEtJours(depuis, vers) {
  let mois = (civil(vers).a - civil(depuis).a) * 12 + (civil(vers).m - civil(depuis).m);
  if (ajouterMois(depuis, mois) > vers) mois -= 1;
  return { mois, jours: numeroJour(vers) - numeroJour(ajouterMois(depuis, mois)) };
}

// --- Précision et texte d'une date ---
export const PRECISIONS = ['jour', 'mois', 'trimestre', 'annee', 'tbd'];
const MOIS_LONG = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
// « juin 2027 » pour un jour ISO : le repère de mois de la liste (le texte est mis en capitale par l'appelant).
export const moisAnnee = (iso) => { const [a, m] = String(iso).split('-').map(Number); return `${MOIS_LONG[m - 1]} ${a}`; };
const MOIS_COURT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

// Texte lisible de la date d'une sortie. Une date vague n'affiche jamais de jour inventé.
export function texteDate(sortie) {
  if (!sortie || !sortie.date || sortie.precision === 'tbd') return 'TBD';
  const { a, m, j } = civil(sortie.date);
  switch (sortie.precision) {
    case 'jour': return `${j === 1 ? '1er' : j} ${MOIS_LONG[m - 1]} ${a}`;
    case 'mois': return `${MOIS_LONG[m - 1][0].toUpperCase()}${MOIS_LONG[m - 1].slice(1)} ${a}`;
    case 'trimestre': return `T${Math.ceil(m / 3)} ${a}`;
    case 'annee': return String(a);
    default: return 'TBD';
  }
}

// Date écrite en chiffres sur tout le site, jour et mois sur deux chiffres (même largeur d'une ligne à l'autre, dates alignées) : « 04/12 », « 28/01/27 ». L'année (deux chiffres) n'apparaît que si ce
// n'est pas l'année en cours à Paris. Les parties se lisent dans la chaîne ISO, jamais via un instant UTC. null pour une entrée
// invalide. Les messages Discord n'utilisent pas cette fonction : ils gardent `texteDate`, dates écrites en toutes lettres.
export function dateNumerique(iso, maintenantMs = Date.now()) {
  if (!jourValide(iso)) return null;
  const { a, m, j } = civil(iso);
  const annee = a === partiesParis(maintenantMs).an ? '' : `/${String(a % 100).padStart(2, '0')}`;
  return `${String(j).padStart(2, '0')}/${String(m).padStart(2, '0')}${annee}`;
}

const JOURS_COURT = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];

// Feuille d'éphéméride d'une date exacte : mois, jour de la semaine, jour du mois, et l'année seulement si ce n'est pas l'année en cours
// à Paris. Le jour de la semaine d'un jour civil ne dépend d'aucun fuseau : on le lit à midi UTC, loin des nuits de changement d'heure.
// null pour une date illisible (elle vient du réseau ou du stockage).
export function feuille(iso, maintenantMs = Date.now()) {
  if (!jourValide(iso)) return null;
  const { a, m, j } = civil(iso);
  return {
    mois: MOIS_COURT[m - 1].toUpperCase(),
    semaine: JOURS_COURT[new Date(Date.UTC(a, m - 1, j, 12)).getUTCDay()].toUpperCase(),
    jour: j,
    an: a === partiesParis(maintenantMs).an ? '' : String(a),
  };
}

// Libellé d'une sortie pour l'écran : chiffres pour un jour exact, texte pour une date vague (« Mars 2027 », « T2 2027 ») ou TBD,
// qui n'ont pas de jour à écrire.
export function libelleDate(sortie, maintenantMs = Date.now()) {
  return (aCompteARebours(sortie) && dateNumerique(sortie.date, maintenantMs)) || texteDate(sortie);
}

// Repère « J-46 » : jours civils de Paris avant la sortie, même vocabulaire que les messages Discord (J-30, J-7, J-1, jour J). null si
// la date est invalide ou déjà passée : la languette et le bandeau n'existent alors pas. Se calcule en jours civils (`joursRestants`),
// jamais en divisant des millisecondes par 24 h, sinon les nuits de changement d'heure le décalent d'un jour.
export function jalon(iso, maintenantMs) {
  if (!jourValide(iso)) return null;
  const n = joursRestants(iso, maintenantMs);
  return n < 0 ? null : n === 0 ? 'JOUR J' : `J-${n}`;
}

// Ancienneté d'une sortie passée : « il y a 8 j », puis « il y a 2 mois », puis « il y a 1 an ». Jours civils de Paris jusqu'à un mois
// civil plein (le même découpage que le compteur, via `ajouterMois`), jamais des millisecondes divisées par 24 h : les nuits de
// changement d'heure feraient glisser d'un jour. null le jour même, pour une date à venir ou une entrée invalide.
export function ilYa(iso, maintenantMs) {
  if (!jourValide(iso)) return null;
  const aujourdhui = aujourdhuiParis(maintenantMs);
  const n = -joursRestants(iso, maintenantMs);
  if (n < 1) return null;
  if (ajouterMois(iso, 1) > aujourdhui) return `il y a ${n} j`;
  const { mois } = moisEtJours(iso, aujourdhui);
  if (mois < 12) return `il y a ${mois} mois`;
  const ans = Math.floor(mois / 12);
  return `il y a ${ans} an${ans > 1 ? 's' : ''}`;
}

// Repère d'une sortie sans jour précis, pour la languette et le bandeau : { gros: 'MARS', an: '2027' } pour un mois, 'T2' pour un
// trimestre, { gros: '2028', an: '' } pour une année, et TBD sans date. Une entrée abîmée (date impossible, précision inconnue) retombe sur
// TBD plutôt que d'écrire « NaN » : la date vient du réseau ou du stockage, donc elle n'est pas fiable.
export function repereVague(sortie) {
  const tbd = { gros: 'TBD', an: '', tbd: true };
  if (!sortie || !jourValide(sortie.date)) return tbd;
  const { a, m } = civil(sortie.date);
  switch (sortie.precision) {
    case 'mois': return { gros: MOIS_COURT[m - 1].toUpperCase(), an: String(a), tbd: false };
    case 'trimestre': return { gros: `T${Math.ceil(m / 3)}`, an: String(a), tbd: false };
    case 'annee': return { gros: String(a), an: '', tbd: false };
    default: return tbd;
  }
}

// Seule une date exacte au jour a un compte à rebours (convention du dépôt).
// Dernier jour de la période d'une date vague (mois, trimestre, année) : « juillet 2027 » finit le 31/07/2027, « T2 2027 » le 30/06/2027.
// Sert à ranger une date vague parmi les dates exactes sans promettre qu'elle sort avant elles. null pour un jour exact, TBD ou une date illisible.
export function finDePeriode(sortie) {
  if (!sortie || !jourValide(sortie.date)) return null;
  const { a, m } = civil(sortie.date);
  const dernierDuMois = (mois) => versISO(a, mois, new Date(Date.UTC(a, mois, 0)).getUTCDate());
  switch (sortie.precision) {
    case 'mois': return dernierDuMois(m);
    case 'trimestre': return dernierDuMois(Math.ceil(m / 3) * 3);
    case 'annee': return versISO(a, 12, 31);
    default: return null;
  }
}

export const aCompteARebours = (sortie) => !!sortie && sortie.precision === 'jour' && jourValide(sortie.date);

// --- Date retenue pour une console ---
const NOM_REGION = { europe: 'Europe', monde: 'Monde', 'amerique-du-nord': 'Amérique du Nord', australie: 'Australie', 'nouvelle-zelande': 'Nouvelle-Zélande', japon: 'Japon', chine: 'Chine', asie: 'Asie', coree: 'Corée', bresil: 'Brésil' };
export const nomRegion = (r) => NOM_REGION[r] || (typeof r === 'string' && r ? r : '');

// Entre les sorties d'une même console : Europe, sinon Monde, sinon la plus précoce des autres (spec 11). Avec
// `preferMonde`, Monde passe avant Europe. La région n'est écrite que si ce n'est pas l'Europe.
export function dateRetenue(sorties, { preferMonde = false } = {}) {
  if (!Array.isArray(sorties) || sorties.length === 0) return null;
  const ordre = preferMonde ? ['monde', 'europe'] : ['europe', 'monde'];
  const plusTot = (liste) => [...liste].sort((x, y) => {
    if (!x.date !== !y.date) return x.date ? -1 : 1; // une date vague sans jour passe après une date connue
    return String(x.date).localeCompare(String(y.date));
  })[0];
  for (const region of ordre) {
    const dans = sorties.filter((s) => s.region === region);
    if (dans.length) return { ...plusTot(dans), regionEcrite: region === 'europe' ? '' : nomRegion(region) };
  }
  const choix = plusTot(sorties);
  return { ...choix, regionEcrite: nomRegion(choix.region) };
}

// --- Compteur à unités progressives (spec 5) ---
// Paliers : mois ≥ 1 mois civil ; semaine 7 j à 1 mois ; jours 24 h à 7 j ; heures 1 h à 24 h ; minutes < 1 h ; sorti.
export const PALIERS = ['mois', 'semaine', 'jours', 'heures', 'minutes', 'sorti'];

// `sansSecondes` (grille à 3 colonnes, où le texte se coupait) : mêmes paliers, sans la fin « 56 s » ; sous une minute, « < 1 min ».
export function compteur(iso, maintenantMs, { sansSecondes = false } = {}) {
  const cible = minuitParis(iso);
  const reste = cible - maintenantMs;
  const aujourdhui = aujourdhuiParis(maintenantMs);
  if (reste <= 0) {
    return { palier: 'sorti', texte: `Sorti le ${dateNumerique(iso, maintenantMs)}`, secondes: false };
  }
  if (ajouterMois(aujourdhui, 1) <= iso) {
    const { mois, jours } = moisEtJours(aujourdhui, iso);
    return { palier: 'mois', texte: `${mois} mois ${jours} j`, secondes: false };
  }
  const j = Math.floor(reste / MS_J);
  const h = Math.floor((reste % MS_J) / MS_H);
  const min = Math.floor((reste % MS_H) / 60000);
  const s = Math.floor((reste % 60000) / 1000);
  if (reste >= 7 * MS_J) return { palier: 'semaine', texte: `${j} j ${h} h`, secondes: false };
  if (reste >= MS_J) return { palier: 'jours', texte: `${j} j ${h} h ${deux(min)} min`, secondes: false };
  if (sansSecondes) return reste >= MS_H ? { palier: 'heures', texte: `${h} h ${deux(min)} min`, secondes: false } : { palier: 'minutes', texte: min > 0 ? `${min} min` : '< 1 min', secondes: false };
  if (reste >= MS_H) return { palier: 'heures', texte: `${h} h ${deux(min)} min ${deux(s)} s`, secondes: true };
  return { palier: 'minutes', texte: `${min} min ${deux(s)} s`, secondes: true };
}

// Tuiles du compte à rebours du héros : les mêmes unités que `compteur()` (plus d'un mois : mois et jours ; jusqu'à sept jours : jours,
// heures, minutes ; sous 24 h : heures, minutes, secondes ; sous une heure : minutes, secondes), donc jamais plus de trois, et des
// secondes seulement quand l'horloge de la page bat à la seconde. null une fois la sortie passée ou pour une date illisible.
export function unites(iso, maintenantMs) {
  if (!jourValide(iso)) return null;
  const reste = minuitParis(iso) - maintenantMs;
  if (reste <= 0) return null;
  const { palier } = compteur(iso, maintenantMs);
  const t = (n, un, plusieurs = un) => ({ n: deux(n), u: n > 1 ? plusieurs : un });
  const j = Math.floor(reste / MS_J), h = Math.floor((reste % MS_J) / MS_H), min = Math.floor((reste % MS_H) / 60000), s = Math.floor((reste % 60000) / 1000);
  if (palier === 'mois') { const r = moisEtJours(aujourdhuiParis(maintenantMs), iso); return { palier, tuiles: [t(r.mois, 'mois'), t(r.jours, 'jour', 'jours')] }; }
  if (palier === 'semaine') return { palier, tuiles: [t(j, 'jour', 'jours'), t(h, 'heure', 'heures')] };
  if (palier === 'jours') return { palier, tuiles: [t(j, 'jour', 'jours'), t(h, 'heure', 'heures'), t(min, 'min')] };
  if (palier === 'heures') return { palier, tuiles: [t(h, 'heure', 'heures'), t(min, 'min'), t(s, 'sec')] };
  return { palier, tuiles: [t(min, 'min'), t(s, 'sec')] };
}

// Tuiles de la sortie la plus proche : jours, heures, minutes, secondes restants (temps réel, comme le compteur). null une fois passé.
export function decomposer(iso, maintenantMs) {
  const reste = minuitParis(iso) - maintenantMs;
  if (reste <= 0) return null;
  return { j: Math.floor(reste / MS_J), h: Math.floor((reste % MS_J) / MS_H), min: Math.floor((reste % MS_H) / 60000), s: Math.floor((reste % 60000) / 1000) };
}

// Fréquence de l'horloge unique de la page : une seconde seulement si une carte visible est à moins de 24 h.
export function periodeHorloge(isos, maintenantMs) {
  return isos.some((iso) => { const r = minuitParis(iso) - maintenantMs; return r > 0 && r < MS_J; }) ? 1000 : 60000;
}
