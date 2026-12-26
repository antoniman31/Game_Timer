import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLE_ABIMEE, lireAbimee, conserverAbimee, oublierAbimee, alerteAbimee, tailleLisible, construireSauvegarde, reglagesPourFichier, nomFichier, lireSauvegarde, fusionner, etatSauvegarde, FORMAT, VERSION, LIMITE_OCTETS, RAPPEL_JOURS } from './sauvegarde.js';
import { validerEntree, cleJeu } from './liste.js';
import { FICHE_LIMITES } from './fiche.js';

const MACHINES = ['Switch 2', 'Xbox Series', 'PC'];
const jeu = (id, plateformes = ['PC'], extra = {}) => ({ igdbId: id, titre: `Jeu ${id}`, jaquette: 'co4jni', source: 'igdb', ajouteLe: '2026-12-01T10:00:00.000Z', horsMachines: false, sorties: plateformes.map((p) => ({ plateforme: p, date: '2027-03-01', precision: 'jour', region: 'Europe' })), ...extra });
const REGLAGES = { machines: MACHINES, region: 'monde', tri: 'titre', triSortis: 'anciens', affichage: 'grille3', affichageSortis: 'liste', theme: 'sombre' };
const MS = Date.parse('2026-12-10T08:00:00Z');
const fichier = (jeux, reglages = REGLAGES) => JSON.stringify(construireSauvegarde({ jeux, reglages, maintenantMs: MS }));

test('export : format, version, jour de Paris et liste complète avec la fiche', () => {
  const fiche = { description: 'Texte', developpeurs: ['Studio'], editeurs: [], modes: [], serie: '', source: { nom: 'wikipedia', titre: 'Jeu 1', url: 'https://fr.wikipedia.org/wiki/Jeu_1' } };
  const s = construireSauvegarde({ jeux: [jeu(1, ['PC'], { fiche })], reglages: REGLAGES, maintenantMs: MS });
  assert.equal(s.format, FORMAT); assert.equal(s.version, VERSION); assert.equal(s.exporteLe, '2026-12-10');
  assert.deepEqual(s.jeux[0].fiche, fiche);
});

test('export : ni clé RAWG ni SteamGridDB, ni code de liste, ni adresse du relais, même si on les passe par erreur', () => {
  const texte = fichier([jeu(1)], { ...REGLAGES, cleRawg: 'CLE-SECRETE-RAWG', cleSgdb: 'CLE-SECRETE-SGDB', code: '0123456789ABCDEFGHJKMNPQRS', relais: 'https://relais.exemple', gt_keys: 'x' });
  for (const interdit of ['CLE-SECRETE-RAWG', 'CLE-SECRETE-SGDB', '0123456789ABCDEFGHJKMNPQRS', 'relais.exemple', 'gt_keys']) assert.ok(!texte.includes(interdit), interdit);
  assert.deepEqual(Object.keys(JSON.parse(texte).reglages).sort(), ['affichage', 'affichageSortis', 'machines', 'region', 'theme', 'tri', 'triSortis']);
});

test('réglages exportés : une valeur inconnue retombe sur le défaut au lieu de partir telle quelle', () => {
  assert.deepEqual(reglagesPourFichier({ machines: ['Atari'], region: 'mars', tri: 'zzz', affichage: 'cube', affichageSortis: 'console', theme: 'rose' }),
    { machines: reglagesPourFichier({}).machines, region: 'europe', tri: 'proche', triSortis: 'recents', affichage: 'liste', affichageSortis: 'grille', theme: 'systeme' });
});

test('nom de fichier : jour de Paris, y compris autour de minuit et des changements d\'heure', () => {
  assert.equal(nomFichier(Date.parse('2026-12-09T23:30:00Z')), 'game-timer-2026-12-10.json', 'hiver : 00 h 30 le 10');
  assert.equal(nomFichier(Date.parse('2027-06-30T22:30:00Z')), 'game-timer-2027-07-01.json', 'été : 00 h 30 le 1er');
  assert.equal(nomFichier(Date.parse('2027-03-27T23:30:00Z')), 'game-timer-2027-03-28.json', 'nuit du passage à l\'heure d\'été');
});

test('aller-retour : exporter puis relire redonne exactement la liste et les réglages', () => {
  const jeux = [jeu(1), jeu(2, ['Switch 2'], { modifie: true }), { ...jeu(3, [], { source: 'manuel', jaquette: 'https://exemple.org/a.jpg' }), sorties: [{ plateforme: 'PC', date: null, precision: 'tbd', region: '' }] }];
  const r = lireSauvegarde(fichier(jeux));
  assert.equal(r.ok, true); assert.deepEqual(r.jeux, jeux.map((j) => validerEntree(j))); assert.equal(r.ignores, 0);
  assert.deepEqual(r.reglages, { ...REGLAGES, machines: MACHINES });
});

test('lecture : un fichier qui n\'est pas du JSON ou pas une sauvegarde est refusé avec le geste à faire', () => {
  for (const texte of ['{pas du json', '[]', '"texte"', 'null', JSON.stringify({ format: 'autre', version: 1, jeux: [] }), JSON.stringify({ format: FORMAT, version: 1 })]) {
    const r = lireSauvegarde(texte);
    assert.equal(r.ok, false, texte); assert.match(r.raison, /choisis/, texte);
  }
  assert.equal(lireSauvegarde(undefined).ok, false);
});

test('lecture : les refus nomment l\'appli « Game_Timer », comme l\'en-tête (choix d\'Antoni, 14/12/2026)', () => {
  for (const texte of ['{pas du json', 'null', undefined]) assert.match(lireSauvegarde(texte).raison, /Game_Timer/, String(texte));
});

test('lecture : une autre version est refusée en le disant', () => {
  const r = lireSauvegarde(JSON.stringify({ format: FORMAT, version: 2, jeux: [jeu(1)] }));
  assert.equal(r.ok, false); assert.match(r.raison, /autre version/); assert.match(r.raison, /mets l'appli à jour/);
});

test('lecture : un jeu invalide ou en double est ignoré et compté, les autres passent', () => {
  const brut = JSON.stringify({ format: FORMAT, version: VERSION, jeux: [jeu(1), { igdbId: 'x', titre: 'Cassé' }, null, jeu(1), jeu(2)] });
  const r = lireSauvegarde(brut);
  assert.deepEqual(r.jeux.map(cleJeu), ['igdb:1', 'igdb:2']); assert.equal(r.ignores, 3);
});

test('lecture : aucun jeu lisible = refus', () => {
  const r = lireSauvegarde(JSON.stringify({ format: FORMAT, version: VERSION, jeux: [{ titre: 'x' }] }));
  assert.equal(r.ok, false); assert.match(r.raison, /Aucun jeu lisible/);
});

test('lecture : les réglages du fichier sont validés champ par champ, un champ invalide n\'est pas repris', () => {
  const brut = JSON.stringify({ format: FORMAT, version: VERSION, jeux: [jeu(1)], reglages: { machines: ['PC', 'Atari'], region: 'mars', tri: 'titre', affichage: 'cube', theme: 'clair' } });
  assert.deepEqual(lireSauvegarde(brut).reglages, { machines: ['PC'], tri: 'titre', theme: 'clair' });
  assert.equal(lireSauvegarde(JSON.stringify({ format: FORMAT, version: VERSION, jeux: [jeu(1)], reglages: 'x' })).reglages, null);
});

test('lecture : une fiche ou une jaquette piégée est nettoyée comme à chaque lecture de la liste', () => {
  const brut = JSON.stringify({ format: FORMAT, version: VERSION, jeux: [jeu(1, ['PC'], { source: 'manuel', jaquette: 'javascript:alert(1)', jaquetteUrl: 'http://pas-https.example/x.png' })] });
  const j = lireSauvegarde(brut).jeux[0];
  assert.equal(j.jaquette, ''); assert.equal(j.jaquetteUrl, undefined);
});

test('fusion : la liste actuelle garde ses jeux et son ordre, les jeux du fichier qui manquent s\'ajoutent à la fin', () => {
  const actuels = [jeu(2, ['PC'], { titre: 'Version actuelle' }), jeu(9)];
  const r = fusionner(actuels, [jeu(1), jeu(2, ['PC'], { titre: 'Version du fichier' }), jeu(3)], MACHINES);
  assert.deepEqual(r.jeux.map(cleJeu), ['igdb:2', 'igdb:9', 'igdb:1', 'igdb:3']);
  assert.equal(r.jeux[0].titre, 'Version actuelle', 'un doublon ne remplace jamais la version actuelle');
  assert.equal(r.ajoutes, 2); assert.equal(r.presents, 1);
});

test('fusion : même numéro mais source différente = deux jeux, pas un doublon', () => {
  const r = fusionner([jeu(5)], [jeu(5, ['PC'], { source: 'rawg', jaquette: '' })], MACHINES);
  assert.equal(r.jeux.length, 2); assert.equal(r.ajoutes, 1);
});

test('fusion : « hors machines » est recalculé avec les machines en vigueur, pas celles du fichier', () => {
  const r = fusionner([], [jeu(1, ['Switch 2'], { horsMachines: false })], ['PC']);
  assert.equal(r.jeux[0].horsMachines, true);
  assert.equal(fusionner([], [jeu(1, ['PC'], { horsMachines: true })], ['PC']).jeux[0].horsMachines, false);
});

test('fusion : restaurer deux fois le même fichier ne change plus rien', () => {
  const une = fusionner([jeu(9)], [jeu(1), jeu(2)], MACHINES);
  const deux = fusionner(une.jeux, [jeu(1), jeu(2)], MACHINES);
  assert.deepEqual(deux.jeux, une.jeux); assert.equal(deux.ajoutes, 0); assert.equal(deux.presents, 2);
});

test('rappel : jamais sauvegardé, récent, trop ancien, liste vide', () => {
  const maintenant = Date.parse('2026-12-10T08:00:00Z');
  assert.deepEqual(etatSauvegarde({ derniere: '', nbJeux: 3, maintenantMs: maintenant }).avertir, true);
  assert.match(etatSauvegarde({ derniere: '', nbJeux: 3, maintenantMs: maintenant }).texte, /Jamais sauvegardé/);
  assert.deepEqual(etatSauvegarde({ derniere: '2026-12-03', nbJeux: 3, maintenantMs: maintenant }), { texte: 'Dernière sauvegarde le 03/12.', avertir: false });
  assert.equal(etatSauvegarde({ derniere: '2025-12-30', nbJeux: 3, maintenantMs: maintenant }).texte.startsWith('Dernière sauvegarde le 30/12/25, il y a '), true, 'une autre année garde son année sur deux chiffres');
  assert.equal(etatSauvegarde({ derniere: '2026-11-10', nbJeux: 3, maintenantMs: maintenant }).avertir, false, `exactement ${RAPPEL_JOURS} jours : pas encore d'avertissement`);
  const vieux = etatSauvegarde({ derniere: '2026-11-09', nbJeux: 3, maintenantMs: maintenant });
  assert.equal(vieux.avertir, true); assert.match(vieux.texte, /il y a 31 jours/);
  assert.deepEqual(etatSauvegarde({ derniere: '', nbJeux: 0, maintenantMs: maintenant }), { texte: 'Rien à sauvegarder : ta liste est vide.', avertir: false });
});

test('rappel : le décompte se fait en jours civils de Paris, sans décalage au changement d\'heure', () => {
  // Passage à l'heure d'été le 28/03/2027 (la journée n'a que 23 h). Du 26/02 au 28/03 : 30 jours civils, au 29/03 : 31.
  const derniere = '2027-02-26';
  const avant = etatSauvegarde({ derniere, nbJeux: 1, maintenantMs: Date.parse('2027-03-28T21:30:00Z') }); // 23 h 30 à Paris le 28/03
  assert.equal(avant.avertir, false); assert.equal(avant.texte, 'Dernière sauvegarde le 26/02.');
  const apres = etatSauvegarde({ derniere, nbJeux: 1, maintenantMs: Date.parse('2027-03-28T22:30:00Z') }); // 0 h 30 à Paris le 29/03
  assert.equal(apres.avertir, true); assert.match(apres.texte, /il y a 31 jours/);
});

test('limite de lecture : large devant le pire cas mesuré (500 jeux complets, tous champs au maximum)', () => {
  const max = (n) => 'é'.repeat(n);
  const fiche = { description: max(FICHE_LIMITES.description), developpeurs: Array.from({ length: FICHE_LIMITES.liste }, (_, i) => `${i}${max(FICHE_LIMITES.element - 2)}`), editeurs: Array.from({ length: FICHE_LIMITES.liste }, (_, i) => `${i}${max(FICHE_LIMITES.element - 2)}`), modes: Array.from({ length: FICHE_LIMITES.liste }, (_, i) => `${i}${max(FICHE_LIMITES.element - 2)}`), serie: max(FICHE_LIMITES.serie), source: { nom: 'wikipedia', titre: max(FICHE_LIMITES.titreSource), url: `https://fr.wikipedia.org/wiki/${'a'.repeat(1900)}` } };
  const gros = jeu(1, ['Switch 2', 'Xbox Series', 'PC'], { titre: 'T'.repeat(200), fiche, jaquetteUrl: `https://exemple.org/${'a'.repeat(1900)}` });
  const valide = validerEntree(gros);
  assert.ok(valide.fiche, 'le cas le plus lourd garde bien sa fiche (sinon la mesure ne mesure rien)');
  const octets = Buffer.byteLength(JSON.stringify(valide)) * 500;
  console.log(`# pire cas mesuré : ${(octets / 1024 / 1024).toFixed(2)} Mo pour 500 jeux`);
  assert.ok(octets < LIMITE_OCTETS, `${octets} octets doivent rester sous la limite ${LIMITE_OCTETS}`);
});

// --- Copie du texte abîmé ---
const stockage = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k), m }; };
const PLEIN = { getItem: () => null, setItem() { throw new Error('quota'); }, removeItem() { throw new Error('bloqué'); } };

test('copie abîmée : le texte est gardé tel quel à côté, gt_v1 n\'est pas touché', () => {
  const s = stockage({ gt_v1: '{pas du json' });
  assert.deepEqual(conserverAbimee('{pas du json', '2026-12-10', s), { ok: true, statut: 'creee' });
  assert.equal(s.getItem('gt_v1'), '{pas du json');
  assert.deepEqual(lireAbimee(s), { jour: '2026-12-10', texte: '{pas du json', octets: 12 });
});

test('copie abîmée : relancer l\'appli sur le même texte ne change rien, un autre texte ne remplace pas la première copie', () => {
  const s = stockage();
  conserverAbimee('premier', '2026-12-10', s);
  assert.equal(conserverAbimee('premier', '2026-12-11', s).statut, 'creee');
  assert.equal(lireAbimee(s).jour, '2026-12-10', 'le même texte ne réécrit pas la copie');
  assert.equal(conserverAbimee('second', '2026-12-12', s).statut, 'ancienne');
  assert.deepEqual(lireAbimee(s), { jour: '2026-12-10', texte: 'premier', octets: 7 }, 'la première copie reste');
});

test('copie abîmée : stockage plein = échec annoncé avec le geste, jamais silencieux', () => {
  const r = conserverAbimee('x', '2026-12-10', PLEIN);
  assert.equal(r.ok, false); assert.match(r.raison, /Libère de la place/);
  assert.match(alerteAbimee(r), /copie n'a pas pu être gardée : libère de la place/);
});

test('copie abîmée : une valeur illisible dans le stockage compte pour « pas de copie »', () => {
  for (const v of ['pas du json', '{"jour":"2026-12-10"}', '{"texte":"x","jour":"hier"}', '{"texte":3,"jour":"2026-12-10"}', 'null', '[]']) {
    assert.equal(lireAbimee(stockage({ [CLE_ABIMEE]: v })), null, v);
  }
  assert.equal(lireAbimee(stockage()), null);
  // une copie illisible ne bloque pas la suivante
  const s = stockage({ [CLE_ABIMEE]: 'pas du json' });
  assert.equal(conserverAbimee('nouveau', '2026-12-10', s).statut, 'creee'); assert.equal(lireAbimee(s).texte, 'nouveau');
});

test('copie abîmée : supprimer la copie, et un échec de suppression se dit', () => {
  const s = stockage(); conserverAbimee('x', '2026-12-10', s);
  assert.deepEqual(oublierAbimee(s), { ok: true }); assert.equal(lireAbimee(s), null);
  const r = oublierAbimee(PLEIN); assert.equal(r.ok, false); assert.match(r.raison, /réessaie/);
});

test('copie abîmée : le message d\'alerte dit ce qui s\'est passé selon le résultat', () => {
  assert.match(alerteAbimee({ ok: true, statut: 'creee' }), /une copie est gardée dans Réglages › Sauvegarde/);
  assert.match(alerteAbimee({ ok: true, statut: 'ancienne' }), /copie plus ancienne est déjà gardée.*pas celle-ci/);
});

test('taille lisible : octets sous 1 Ko, sinon Ko arrondis au-dessus', () => {
  assert.equal(tailleLisible(1), '1 octet'); assert.equal(tailleLisible(12), '12 octets'); assert.equal(tailleLisible(1023), '1023 octets');
  assert.equal(tailleLisible(1024), '1 Ko'); assert.equal(tailleLisible(1025), '2 Ko'); assert.equal(tailleLisible(4096), '4 Ko');
});

test('affichage : un fichier d\'avant la séparation des écrans se restaure sans erreur, « agenda » devient « liste »', () => {
  const brut = (reglages) => JSON.stringify({ format: FORMAT, version: VERSION, jeux: [jeu(1)], reglages });
  assert.deepEqual(lireSauvegarde(brut({ affichage: 'agenda', tri: 'titre' })).reglages, { affichage: 'liste', tri: 'titre' });
  // La console a disparu (26/12/2026) : un fichier qui la porte se restaure en liste, sans erreur.
  assert.deepEqual(lireSauvegarde(brut({ affichage: 'console', affichageSortis: 'liste' })).reglages, { affichage: 'liste', affichageSortis: 'liste' });
  // « Sortis » n'a ni console ni agenda : une valeur refusée n'est pas reprise.
  assert.equal(lireSauvegarde(brut({ affichageSortis: 'console', tri: 'titre' })).reglages.affichageSortis, undefined);
  assert.equal(lireSauvegarde(brut({ affichageSortis: 'agenda', tri: 'titre' })).reglages.affichageSortis, undefined);
  // La grille à 3 colonnes se restaure dans les deux écrans.
  assert.deepEqual(lireSauvegarde(brut({ affichage: 'grille3', affichageSortis: 'grille3' })).reglages, { affichage: 'grille3', affichageSortis: 'grille3' });
});

test("précommandé : exporté, relu, et écarté s'il n'est pas vrai (fichier non fiable)", () => {
  const r = lireSauvegarde(fichier([jeu(1, ['PC'], { precommande: true }), jeu(2, ['PC'], { precommande: 'oui' }), jeu(3)]));
  assert.equal(r.ok, true);
  assert.equal(r.jeux[0].precommande, true);
  assert.equal('precommande' in r.jeux[1], false);
  assert.equal('precommande' in r.jeux[2], false);
});

test('tri de Sortis : exporté, relu, et écarté s\'il est invalide ; un ancien fichier sans lui n\'y touche pas', () => {
  const brut = (reglages) => JSON.stringify({ format: FORMAT, version: VERSION, jeux: [jeu(1)], reglages });
  assert.equal(JSON.parse(fichier([jeu(1)], { ...REGLAGES, triSortis: 'anciens' })).reglages.triSortis, 'anciens');
  assert.equal(lireSauvegarde(brut({ triSortis: 'anciens', tri: 'titre' })).reglages.triSortis, 'anciens');
  assert.equal(lireSauvegarde(brut({ triSortis: 'proche', tri: 'titre' })).reglages.triSortis, undefined, 'une valeur d\'À venir n\'est pas reprise');
  assert.equal(lireSauvegarde(brut({ triSortis: 'hasard', tri: 'titre' })).reglages.triSortis, undefined);
  assert.equal(lireSauvegarde(brut({ tri: 'titre' })).reglages.triSortis, undefined, 'fichier d\'avant : rien n\'est écrasé');
});
