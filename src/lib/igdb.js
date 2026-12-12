// Normalise une réponse IGDB (jeux avec release_dates) vers le modèle de la spec. Tout ce qui vient d'IGDB est une entrée non
// fiable : champ absent, date impossible ou plateforme inconnue sont écartés ou corrigés, jamais propagés.
import { jourValide, versISO } from './dates.js';
import { cleDepuisIgdb } from './plateformes.js';
import { urlHttps } from './url.js';

// Doc IGDB, « Release Date Enums » (relue le 09/12/2026) : date_format 0 = jour, 1 = mois, 2 = année, 3 à 6 = trimestres 1 à 4,
// 7 = TBD. Régions : 1 europe, 2 north_america, 3 australia, 4 new_zealand, 5 japan, 6 china, 7 asia, 8 worldwide, 9 korea, 10 brazil.
const FORMAT = { 0: 'jour', 1: 'mois', 2: 'annee', 3: 'trimestre', 4: 'trimestre', 5: 'trimestre', 6: 'trimestre', 7: 'tbd' };
const TRIMESTRE_MOIS = { 3: 1, 4: 4, 5: 7, 6: 10 };
const REGIONS = { 1: 'europe', 2: 'amerique-du-nord', 3: 'australie', 4: 'nouvelle-zelande', 5: 'japon', 6: 'chine', 7: 'asie', 8: 'monde', 9: 'coree', 10: 'bresil' };

// Un champ IGDB référencé peut arriver en identifiant seul ou en objet développé.
const idDe = (v) => (v && typeof v === 'object' ? v.id : v);
const entier = (v) => (Number.isInteger(v) ? v : null);

// Jaquette : https://images.igdb.com/igdb/image/upload/t_{taille}/{image_id}.jpg (doc IGDB, « Images »). On ne stocke que l'id.
const IMAGE_ID = /^[a-z0-9]{6,40}$/i;
export const urlJaquette = (imageId, taille = 'cover_big') => (typeof imageId === 'string' && IMAGE_ID.test(imageId) ? `https://images.igdb.com/igdb/image/upload/t_${taille}/${imageId}.jpg` : '');

// Une release_date IGDB → une sortie du modèle, ou null si elle est inutilisable.
export function normaliserSortie(rd) {
  if (!rd || typeof rd !== 'object') return null;
  const format = FORMAT[idDe(rd.date_format) ?? rd.category] ?? null;
  const plateforme = cleDepuisIgdb(rd.platform);
  if (!format || !plateforme) return null;
  const region = REGIONS[idDe(rd.release_region)] ?? REGIONS[rd.region] ?? 'monde';
  const base = { plateforme, region };
  if (format === 'tbd') return { ...base, date: null, precision: 'tbd' };
  // y, m, d valent mieux que l'horodatage : celui-ci est à minuit UTC et glisserait d'un jour selon le fuseau.
  let a = entier(rd.y), m = entier(rd.m), j = entier(rd.d);
  if (!a && Number.isFinite(rd.date)) { const d = new Date(rd.date * 1000); a = d.getUTCFullYear(); m = d.getUTCMonth() + 1; j = d.getUTCDate(); }
  if (!a) return null;
  if (format === 'annee') return { ...base, date: versISO(a, 1, 1), precision: 'annee' };
  if (format === 'trimestre') return { ...base, date: versISO(a, TRIMESTRE_MOIS[idDe(rd.date_format) ?? rd.category], 1), precision: 'trimestre' };
  if (!m) return null;
  if (format === 'mois') return { ...base, date: versISO(a, m, 1), precision: 'mois' };
  // IGDB ne renvoie jamais `d` (vu sur une vraie réponse le 12/12/2026) : seuls y, m et `date` (minuit UTC) arrivent. Le jour se
  // lit donc dans l'horodatage, en jour civil UTC, et seulement s'il confirme y et m : sinon la sortie est écartée, pas devinée.
  if (!j && Number.isFinite(rd.date)) {
    const d = new Date(rd.date * 1000);
    if (d.getUTCFullYear() === a && d.getUTCMonth() + 1 === m) j = d.getUTCDate();
  }
  const iso = j ? versISO(a, m, j) : '';
  return jourValide(iso) ? { ...base, date: iso, precision: 'jour' } : null;
}

// Un jeu IGDB → une entrée du modèle, avec le nombre de sorties écartées (annoncé à l'écran).
export function normaliserJeu(brut) {
  if (!brut || typeof brut !== 'object' || !Number.isInteger(brut.id) || brut.id <= 0) return null;
  const titre = typeof brut.name === 'string' ? brut.name.trim().slice(0, 200) : '';
  if (!titre) return null;
  const rds = Array.isArray(brut.release_dates) ? brut.release_dates : [];
  const sorties = rds.map(normaliserSortie).filter(Boolean);
  const jaquette = IMAGE_ID.test(brut.cover?.image_id ?? '') ? brut.cover.image_id : '';
  return { igdbId: brut.id, titre, jaquette, source: 'igdb', sorties, ecartees: rds.length - sorties.length };
}

export const normaliserReponse = (reponse) => (Array.isArray(reponse) ? reponse.map(normaliserJeu).filter(Boolean) : []);

// Jaquette d'un jeu de la liste, selon sa source : IGDB (identifiant à habiller) ou RAWG (URL https déjà complète).
// L'image choisie à la main (`jaquetteUrl`, https) passe avant celle d'IGDB ou de RAWG.
export const jaquetteDe = (jeu, taille = 'cover_big') => (urlHttps(jeu.jaquetteUrl) ? jeu.jaquetteUrl : jeu.source === 'rawg' || jeu.source === 'manuel' ? (typeof jeu.jaquette === 'string' && jeu.jaquette.startsWith('https://') ? jeu.jaquette : '') : urlJaquette(jeu.jaquette, taille));
