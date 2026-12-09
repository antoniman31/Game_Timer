// Fiche d'un jeu : description, développeur, éditeur, modes de jeu, série. Tout ce qui arrive ici vient du réseau (Wikipédia, Wikidata,
// RAWG) ou d'une saisie : c'est une entrée non fiable, `validerFiche` borne et nettoie. Logique pure (réponses déjà décodées), les
// appels réseau sont dans api.js. Reprise des fonctions de game-library (`pickBestWikiTitle`, `wikidataInfobox`, `modesDepuisNoms`).
import { urlHttps } from './url.js';

export const FICHE_LIMITES = { description: 2000, liste: 10, element: 80, serie: 80, titreSource: 200 };
export const SOURCES_FICHE = ['wikipedia', 'rawg'];

const ligne = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
// La description garde ses sauts de ligne (paragraphes), mais pas les lignes vides en série.
const paragraphes = (v, max) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max) : '');
const liste = (v) => {
  const vus = new Set();
  for (const x of Array.isArray(v) ? v : []) {
    const t = ligne(x, FICHE_LIMITES.element);
    if (t) vus.add(t);
  }
  return [...vus].slice(0, FICHE_LIMITES.liste);
};

// Fiche propre, ou null si elle est vide. Toutes les clés existent toujours (forme stable pour l'affichage et le formulaire).
export function validerFiche(f) {
  if (!f || typeof f !== 'object') return null;
  const fiche = {
    description: paragraphes(f.description, FICHE_LIMITES.description),
    developpeurs: liste(f.developpeurs),
    editeurs: liste(f.editeurs),
    modes: liste(f.modes),
    serie: ligne(f.serie, FICHE_LIMITES.serie),
  };
  if (!fiche.description && !fiche.developpeurs.length && !fiche.editeurs.length && !fiche.modes.length && !fiche.serie) return null;
  if (SOURCES_FICHE.includes(f.source?.nom)) {
    const titre = ligne(f.source.titre, FICHE_LIMITES.titreSource);
    fiche.source = titre ? { nom: f.source.nom, titre } : { nom: f.source.nom };
  }
  return fiche;
}

// Saisie : « Capcom, Nintendo » ↔ ['Capcom', 'Nintendo'] (virgule, point-virgule ou saut de ligne).
export const listeDepuisTexte = (t) => (typeof t === 'string' ? t.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean) : []);
export const texteDepuisListe = (l) => (Array.isArray(l) ? l.join(', ') : '');

// --- Wikipédia -------------------------------------------------------------------------------------------------------------
export const normTitre = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// Résultats de la recherche plein texte (list=search) → [{ titre }].
export const titresWikipedia = (reponse) => (Array.isArray(reponse?.query?.search) ? reponse.query.search.map((r) => ({ titre: ligne(r?.title, FICHE_LIMITES.titreSource) })).filter((r) => r.titre) : []);

// Le meilleur candidat pour un titre de jeu : correspondance exacte, sinon préfixe, sinon le premier (pertinence). Évite la page de la
// série quand celle du jeu existe (leçon de game-library avec « Assassin's Creed Unity »).
export function meilleurTitre(requete, resultats) {
  if (!resultats.length) return null;
  const q = normTitre(requete);
  return resultats.find((r) => normTitre(r.titre) === q) ?? resultats.find((r) => { const t = normTitre(r.titre); return t.startsWith(q) || q.startsWith(t); }) ?? resultats[0];
}

// Réponse de prop=extracts|pageimages → { titre, extrait, image } ; null si la page n'existe pas. L'image préférée est la miniature de 500 px
// (l'originale peut peser plusieurs mégaoctets) ; https seulement.
export function articleWikipedia(reponse) {
  const page = Object.values(reponse?.query?.pages ?? {})[0];
  if (!page || page.missing !== undefined) return null;
  const image = [page.thumbnail?.source, page.original?.source].find(urlHttps) ?? '';
  return { titre: ligne(page.title, FICHE_LIMITES.titreSource), extrait: typeof page.extract === 'string' ? page.extract : '', image };
}

// --- Wikidata --------------------------------------------------------------------------------------------------------------
// Propriétés : P178 développeur, P123 éditeur, P404 mode de jeu, P179 série.
export const PROPRIETES = { developpeurs: 'P178', editeurs: 'P123', modes: 'P404', serie: 'P179' };

export const qidWikidata = (reponse) => {
  const q = Object.values(reponse?.query?.pages ?? {})[0]?.pageprops?.wikibase_item;
  return typeof q === 'string' && /^Q\d+$/.test(q) ? q : '';
};

// Identifiants déclarés pour chaque propriété, à résoudre en libellés par une seconde requête.
export function idsWikidata(reponse, qid) {
  const claims = reponse?.entities?.[qid]?.claims ?? {};
  const ids = (p) => (Array.isArray(claims[p]) ? claims[p] : []).map((c) => c?.mainsnak?.datavalue?.value?.id).filter((x) => typeof x === 'string' && /^Q\d+$/.test(x));
  return Object.fromEntries(Object.entries(PROPRIETES).map(([cle, p]) => [cle, ids(p)]));
}

// Libellé : français, sinon anglais, sinon « mul » (valable pour toutes les langues), sinon rien (un identifiant « Q123 » n'est pas un nom).
export function infosWikidata(ids, reponseLibelles) {
  const entites = reponseLibelles?.entities ?? {};
  const libelle = (id) => { const l = entites[id]?.labels; return l?.fr?.value || l?.en?.value || l?.mul?.value || ''; };
  const noms = (cle) => liste(ids[cle].map(libelle));
  return { developpeurs: noms('developpeurs'), editeurs: noms('editeurs'), modes: noms('modes'), serie: noms('serie')[0] ?? '' };
}

export const ficheDepuisWikipedia = (article, infos = {}) => validerFiche({ description: article.extrait, ...infos, source: { nom: 'wikipedia', titre: article.titre } });

// --- RAWG ------------------------------------------------------------------------------------------------------------------
// Les « tags » de RAWG sont en anglais ; trois modes seulement, comme dans game-library.
const MODES_RAWG = [[/^single[- ]?player$/i, 'solo'], [/^multi[- ]?player/i, 'multijoueur'], [/co[- ]?op/i, 'coopératif']];
export function modesDepuisTags(noms) {
  const modes = [];
  for (const nom of Array.isArray(noms) ? noms : []) for (const [regle, libelle] of MODES_RAWG) if (regle.test(String(nom ?? '').trim()) && !modes.includes(libelle)) modes.push(libelle);
  return modes;
}

// Détail d'un jeu RAWG → { fiche, image }. `description_raw` est le texte sans HTML (en anglais le plus souvent) ; l'image est une capture
// d'écran large (`background_image`), pas une jaquette : l'utilisateur choisit s'il la prend.
export function ficheDepuisRawg(detail, titre = '') {
  if (!detail || typeof detail !== 'object') return { fiche: null, image: '' };
  const noms = (l) => (Array.isArray(l) ? l.map((x) => x?.name) : []);
  const fiche = validerFiche({ description: detail.description_raw, developpeurs: noms(detail.developers), editeurs: noms(detail.publishers), modes: modesDepuisTags(noms(detail.tags)), source: { nom: 'rawg', titre: titre || detail.name } });
  return { fiche, image: urlHttps(detail.background_image) ? detail.background_image : '' };
}
