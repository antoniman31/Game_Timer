// Repères de période de la liste « À venir » triée par date : Aujourd'hui, Cette semaine, un repère par mois civil, puis « Date à préciser ».
// Le rang vient de `rangProche` : c'est exactement celui qui trie la liste, donc les groupes se suivent sans jamais réordonner les jeux.
// Les jours se comptent en jours civils de Paris (`joursEntre` sur des dates ISO) : un passage à l'heure d'été ou d'hiver ne décale jamais un repère.
import { rangProche } from './tri.js';
import { aujourdhuiParis, joursEntre, moisAnnee } from './dates.js';

const capitale = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// Période d'un rang [groupe, clé, précision, date] : 0 = date à venir. Une date exacte a son repère (Aujourd'hui, Cette semaine, un mois) ; une date
// vague de mois va dans son mois, un trimestre et une année ont leur repère propre (« T2 2027 », « 2028 »), placés après la fin de leur période par le tri.
// Les groupes 1 (période vague finie) et 2 (sans date) vont ensemble en fin de liste. Le groupe 3 (déjà sorti) n'entre jamais dans « À venir » :
// s'il arrivait, il tomberait lui aussi dans « Date à préciser » plutôt que de disparaître.
export function periodeDe(rang, aujourdhui) {
  const [groupe, , precision, date] = rang;
  if (groupe !== 0) return { cle: 'a-preciser', libelle: 'Date à préciser' };
  const an = date.slice(0, 4);
  if (precision === 'mois') return { cle: date.slice(0, 7), libelle: capitale(moisAnnee(date)) };
  if (precision === 'trimestre') { const t = Math.ceil(Number(date.slice(5, 7)) / 3); return { cle: `T${t}-${an}`, libelle: `T${t} ${an}` }; }
  if (precision === 'annee') return { cle: `annee-${an}`, libelle: an };
  const n = joursEntre(aujourdhui, date);
  if (n <= 0) return { cle: 'aujourdhui', libelle: "Aujourd'hui" };
  if (n <= 7) return { cle: 'semaine', libelle: 'Cette semaine' };
  return { cle: date.slice(0, 7), libelle: capitale(moisAnnee(date)) };
}

// Découpe la liste déjà triée en suites de jeux de même période : [{ cle, libelle, jeux }]. Une suite par changement de période.
export function grouperParPeriode(jeux, machines, maintenantMs, options = {}) {
  const aujourdhui = aujourdhuiParis(maintenantMs);
  const groupes = [];
  for (const jeu of jeux) {
    const p = periodeDe(rangProche(jeu, machines, maintenantMs, options), aujourdhui);
    const dernier = groupes[groupes.length - 1];
    if (dernier && dernier.cle === p.cle) dernier.jeux.push(jeu);
    else groupes.push({ ...p, jeux: [jeu] });
  }
  return groupes;
}
