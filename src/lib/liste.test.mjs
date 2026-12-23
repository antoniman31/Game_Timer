import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lireListe, ecrireListe, ajouter, retirer, reinserer, cleJeu, horsMachines, validerEntree, modifierJeu, pourRelais, urlHttps, choisirConsolePrevue, basculerPrecommande, CLE } from './liste.js';

const faux = (init) => { const m = new Map(init ? [[CLE, init]] : []); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
const jeu = (id, plateformes = ['PC']) => ({ igdbId: id, titre: `Jeu ${id}`, jaquette: 'co4jni', source: 'igdb', ecartees: 0, sorties: plateformes.map((p) => ({ plateforme: p, date: '2027-03-12', precision: 'jour', region: 'europe' })) });
const MACHINES = ['Switch 2', 'Xbox Series', 'PC'];

test('liste absente ou saine : pas de texte brut à garder', () => {
  assert.deepEqual(lireListe(faux()), { jeux: [], ecartees: 0, alerte: '' });
  assert.equal(lireListe(faux('[]')).brut, undefined);
});

test('stockage corrompu : liste vide et alerte qui dit quoi faire, sans rien écraser', () => {
  for (const brut of ['{pas du json', '{"a":1}', '"texte"']) {
    const r = lireListe(faux(brut));
    assert.deepEqual(r.jeux, []);
    assert.match(r.alerte, /abîmée/);
    // Le texte abîmé est rendu tel quel : l'appli en garde une copie avant la première écriture.
    assert.equal(r.brut, brut);
    assert.match(r.alerte, /copie est gardée dans Réglages › Sauvegarde/);
    assert.doesNotMatch(r.alerte, /vide-la|exporte-la|écrasera/);
  }
  const casse = { getItem() { throw new Error('x'); } };
  assert.match(lireListe(casse).alerte, /illisible/);
});

test('entrées invalides, champs manquants, dates impossibles et doublons sont écartés et comptés', () => {
  const bonne = { igdbId: 1, titre: 'Un', jaquette: 'co4jni', source: 'igdb', ajouteLe: '2026-12-09T10:00:00.000Z', horsMachines: false, sorties: [{ plateforme: 'PC', date: '2027-03-12', precision: 'jour', region: 'europe' }] };
  const brut = JSON.stringify([bonne, { ...bonne }, { ...bonne, igdbId: -3 }, { ...bonne, igdbId: 2, titre: '' }, { ...bonne, igdbId: 3, sorties: [{ plateforme: 'PC', date: '2027-02-30', precision: 'jour' }, { plateforme: 'PC', date: null, precision: 'tbd' }] }, null, 'x']);
  const r = lireListe(faux(brut));
  assert.deepEqual(r.jeux.map((j) => j.igdbId), [1, 3]);
  assert.equal(r.ecartees, 5);
  assert.equal(r.jeux[1].sorties.length, 1, 'la sortie au 30 février est retirée, le TBD gardé');
});

test('un doublon (même id IGDB) est refusé avec une raison', () => {
  const r = ajouter([{ ...validerEntree({ ...jeu(1), ajouteLe: '2026-12-09T10:00:00Z' }) }], jeu(1), { machines: MACHINES });
  assert.equal(r.ok, false);
  assert.match(r.raison, /déjà dans ta liste/);
});

test('un jeu hors machines demande un choix ; « quand même » l\'ajoute en le marquant', () => {
  assert.equal(horsMachines(jeu(2, ['PS5']), MACHINES), true);
  assert.equal(horsMachines(jeu(2, ['PS5', 'PC']), MACHINES), false);
  const refus = ajouter([], jeu(2, ['PS5']), { machines: MACHINES });
  assert.equal(refus.ok, false);
  assert.equal(refus.horsMachines, true);
  const ok = ajouter([], jeu(2, ['PS5']), { machines: MACHINES, quandMeme: true, maintenant: new Date('2026-12-09T10:00:00Z') });
  assert.equal(ok.ok, true);
  assert.equal(ok.jeux[0].horsMachines, true);
  assert.equal(ok.jeux[0].ajouteLe, '2026-12-09T10:00:00.000Z');
  assert.equal('ecartees' in ok.jeux[0], false);
});

test('écriture : un échec du stockage est renvoyé pour être affiché ; retirer enlève le bon jeu', () => {
  const plein = { setItem() { throw new Error('quota'); } };
  const r = ecrireListe([], plein);
  assert.equal(r.ok, false);
  assert.match(r.raison, /Libère de la place/);
  const s = faux();
  assert.equal(ecrireListe([validerEntree({ ...jeu(1), ajouteLe: '2026-12-09T10:00:00Z' })], s).ok, true);
  assert.equal(lireListe(s).jeux.length, 1);
  const a = { igdbId: 1, source: 'igdb' }, b = { igdbId: 2, source: 'igdb' };
  assert.deepEqual(retirer([a, b], cleJeu(a)), [b]);
});

test('un jeu IGDB et un jeu RAWG de même numéro ne sont pas des doublons', () => {
  const igdb = validerEntree({ ...jeu(5), ajouteLe: '2026-12-09T10:00:00Z' });
  const rawg = { ...jeu(5), source: 'rawg', jaquette: 'https://media.rawg.io/x.jpg' };
  assert.equal(ajouter([igdb], rawg, { machines: MACHINES }).ok, true);
  assert.equal(ajouter([igdb], jeu(5), { machines: MACHINES }).ok, false);
  assert.equal(lireListe(faux(JSON.stringify([igdb, { ...igdb, source: 'rawg', jaquette: 'https://media.rawg.io/x.jpg' }]))).jeux.length, 2);
});

test('annuler un retrait remet le jeu à sa place, une seule fois', () => {
  const a = { igdbId: 1, source: 'igdb' }, b = { igdbId: 2, source: 'igdb' }, c = { igdbId: 3, source: 'igdb' };
  assert.deepEqual(reinserer([a, c], b, 1), [a, b, c]);
  assert.deepEqual(reinserer([a, b, c], b, 0), [a, b, c]);
  assert.deepEqual(reinserer([a], b, 99), [a, b]);
});

test('jeu manuel : la source est gardée, la jaquette doit être une adresse https propre, le drapeau « modifie » n\'existe que vrai', () => {
  const base = { igdbId: 1789000000000, titre: 'Maison', jaquette: 'https://exemple.test/a.jpg', source: 'manuel', ajouteLe: '2027-01-01T00:00:00.000Z', sorties: [] };
  assert.equal(validerEntree(base).source, 'manuel');
  assert.equal(validerEntree(base).jaquette, 'https://exemple.test/a.jpg');
  for (const mauvaise of ['http://exemple.test/a.jpg', 'javascript:alert(1)', 'https://exemple.test/a b.jpg', 'pas une url', `https://exemple.test/${'a'.repeat(500)}`]) assert.equal(validerEntree({ ...base, jaquette: mauvaise }).jaquette, '', mauvaise);
  assert.equal(validerEntree({ ...base, source: 'inconnue' }).source, 'igdb', 'une source inconnue retombe sur IGDB comme avant');
  assert.equal(validerEntree({ ...base, modifie: true }).modifie, true);
  for (const faux_ of [false, 'oui', 1, undefined]) assert.equal('modifie' in validerEntree({ ...base, modifie: faux_ }), false);
  assert.equal(validerEntree({ ...base, source: 'igdb', jaquette: 'https://exemple.test/a.jpg' }).jaquette, '', 'une jaquette IGDB reste un identifiant, pas une adresse');
  assert.equal(urlHttps('https://exemple.test/a.jpg'), true);
});

test('modifierJeu : garde la place, l\'identité et la date d\'ajout ; seules les dates d\'un jeu IGDB le figent', () => {
  const a = jeu(1); const b = jeu(2); const c = jeu(3);
  const liste = [a, b, c].map((j) => ({ ...j, ajouteLe: '2026-12-01T00:00:00.000Z', horsMachines: false }));
  const nouvellesDates = [{ plateforme: 'PC', date: '2027-09-01', precision: 'jour', region: 'europe' }];
  const r = modifierJeu(liste, 'igdb:2', { titre: '  Nouveau titre ', jaquette: '', sorties: nouvellesDates }, { machines: MACHINES });
  assert.equal(r.ok, true);
  assert.deepEqual(r.jeux.map((j) => j.igdbId), [1, 2, 3], 'même place');
  assert.equal(r.jeu.titre, 'Nouveau titre');
  assert.equal(r.jeu.ajouteLe, '2026-12-01T00:00:00.000Z');
  assert.equal(r.jeu.modifie, true, 'les dates ont changé : le cron ne le relit plus');
  assert.equal(r.jeu.jaquette, 'co4jni', 'la jaquette d\'un jeu IGDB ne se change pas');
  assert.equal(liste[1].modifie, undefined, 'la liste d\'origine n\'est pas modifiée');
  const titreSeul = modifierJeu(liste, 'igdb:2', { titre: 'Autre titre', jaquette: '', sorties: liste[1].sorties }, { machines: MACHINES });
  assert.equal('modifie' in titreSeul.jeu, false, 'un titre seul ne fige rien');
  const manuel = { igdbId: 9, titre: 'Maison', jaquette: '', source: 'manuel', ajouteLe: '2027-01-01T00:00:00.000Z', horsMachines: false, sorties: nouvellesDates };
  const m = modifierJeu([manuel], 'manuel:9', { titre: 'Maison', jaquette: 'https://exemple.test/x.png', sorties: nouvellesDates }, { machines: MACHINES });
  assert.equal(m.jeu.jaquette, 'https://exemple.test/x.png');
  assert.equal('modifie' in m.jeu, false, 'un jeu manuel est figé par sa source, pas par le drapeau');
});

test('fiche et image choisie : relues avec bornes, absentes si invalides, jamais d\'image choisie sur un jeu manuel', () => {
  const base = { igdbId: 1, titre: 'A', jaquette: 'co4jni', source: 'igdb', ajouteLe: '2027-01-01T00:00:00.000Z', horsMachines: false, sorties: [] };
  const e = validerEntree({ ...base, fiche: { description: ' Un jeu. ', developpeurs: ['X', 'X'], serie: 'Z', source: { nom: 'wikipedia', titre: 'A' } }, jaquetteUrl: 'https://x.test/c.jpg' });
  assert.deepEqual(e.fiche, { description: 'Un jeu.', developpeurs: ['X'], editeurs: [], modes: [], serie: 'Z', source: { nom: 'wikipedia', titre: 'A' } });
  assert.equal(e.jaquetteUrl, 'https://x.test/c.jpg');
  for (const faux_ of [null, 'texte', 3, {}, { description: ' ' }]) assert.equal('fiche' in validerEntree({ ...base, fiche: faux_ }), false, JSON.stringify(faux_));
  for (const faux_ of ['http://x.test/c.jpg', 'javascript:alert(1)', 'https://x.test/a b.jpg', 4, '']) assert.equal('jaquetteUrl' in validerEntree({ ...base, jaquetteUrl: faux_ }), false, String(faux_));
  assert.equal('jaquetteUrl' in validerEntree({ ...base, source: 'manuel', jaquette: 'https://x.test/m.jpg', jaquetteUrl: 'https://x.test/c.jpg' }), false, 'un jeu manuel a déjà sa jaquette');
});

test('pourRelais : sans fiche ni image choisie, le jeu d\'origine n\'est pas touché', () => {
  const j = { igdbId: 1, titre: 'A', jaquette: 'co4jni', source: 'igdb', ajouteLe: 'x', horsMachines: false, sorties: [], fiche: { description: 'd' }, jaquetteUrl: 'https://x.test/c.jpg' };
  const r = pourRelais(j);
  assert.deepEqual(Object.keys(r).sort(), ['ajouteLe', 'horsMachines', 'igdbId', 'jaquette', 'titre', 'sorties', 'source'].sort());
  assert.ok(j.fiche && j.jaquetteUrl, 'le jeu de la liste garde sa fiche');
});

test('modifierJeu : la fiche et l\'image choisie sont remplacées, ou effacées quand la saisie est vide ; le titre seul ne fige rien', () => {
  const a = { ...jeu(1), ajouteLe: '2026-12-01T00:00:00.000Z', horsMachines: false, fiche: { description: 'Ancienne', developpeurs: [], editeurs: [], modes: [], serie: '' }, jaquetteUrl: 'https://x.test/a.jpg' };
  const fiche = { description: 'Nouvelle', developpeurs: ['D'], editeurs: [], modes: [], serie: '' };
  const r = modifierJeu([a], 'igdb:1', { titre: a.titre, jaquette: 'https://x.test/b.jpg', fiche, sorties: a.sorties }, { machines: MACHINES });
  assert.equal(r.jeu.fiche.description, 'Nouvelle');
  assert.equal(r.jeu.jaquetteUrl, 'https://x.test/b.jpg');
  assert.equal(r.jeu.jaquette, 'co4jni', 'l\'identifiant IGDB reste');
  assert.equal('modifie' in r.jeu, false, 'fiche et image ne figent pas les dates');
  const vide = modifierJeu([a], 'igdb:1', { titre: a.titre, jaquette: '', fiche: null, sorties: a.sorties }, { machines: MACHINES });
  assert.equal('fiche' in vide.jeu, false);
  assert.equal('jaquetteUrl' in vide.jeu, false);
});

test('modifierJeu : horsMachines est recalculé, un jeu disparu ou une saisie illisible est refusé avec une raison', () => {
  const liste = [jeu(1)];
  const ps5 = [{ plateforme: 'PS5', date: '2027-09-01', precision: 'jour', region: 'europe' }];
  assert.equal(modifierJeu(liste, 'igdb:1', { titre: 'A', jaquette: '', sorties: ps5 }, { machines: MACHINES }).jeu.horsMachines, true);
  assert.match(modifierJeu(liste, 'igdb:99', { titre: 'A', jaquette: '', sorties: ps5 }, { machines: MACHINES }).raison, /n'est plus dans ta liste/);
  const vide = modifierJeu(liste, 'igdb:1', { titre: '   ', jaquette: '', sorties: ps5 }, { machines: MACHINES });
  assert.equal(vide.ok, false);
  assert.match(vide.raison, /titre/);
});

test("le dernier changement de date est gardé s'il est valide, écarté sinon, et n'est jamais envoyé au relais", () => {
  const report = { plateforme: 'PC', region: 'europe', de: { date: '2027-02-12', precision: 'jour' }, vers: { date: '2027-03-05', precision: 'jour' }, le: '2026-12-14' };
  assert.deepEqual(validerEntree({ ...jeu(1), report }).report, report);
  for (const abime of [{ ...report, le: '2026-02-30' }, { ...report, de: { date: '2027-02-30', precision: 'jour' } }, { ...report, vers: { date: null, precision: 'bizarre' } }, { ...report, plateforme: '' }, 'texte', 7]) {
    assert.equal(validerEntree({ ...jeu(1), report: abime }).report, undefined, JSON.stringify(abime));
  }
  assert.equal(pourRelais(validerEntree({ ...jeu(1), report })).report, undefined);
});

// --- Console d'achat prévue ---
test('console prévue : gardée si le jeu sort sur cette console, effacée sinon ou si ce n\'est pas une chaîne', () => {
  const base = { igdbId: 7, titre: 'Alpha', source: 'igdb', ajouteLe: '2026-12-09T10:00:00Z', sorties: [{ plateforme: 'PC', region: 'europe', date: '2027-03-12', precision: 'jour', de: undefined }] };
  const sortie = { plateforme: 'PC', region: 'europe', date: '2027-03-12', precision: 'jour' };
  const e = (extra) => validerEntree({ ...base, sorties: [sortie], ...extra });
  assert.equal(e({ consolePrevue: 'PC' }).consolePrevue, 'PC');
  assert.equal('consolePrevue' in e({ consolePrevue: 'Xbox Series' }), false);
  assert.equal('consolePrevue' in e({ consolePrevue: 42 }), false);
  assert.equal('consolePrevue' in e({}), false);
});

test('choisirConsolePrevue : choisit, change et efface ; refuse une console que le jeu n\'a pas ; jeu absent', () => {
  const sortie = (p) => ({ plateforme: p, region: 'europe', date: '2027-03-12', precision: 'jour' });
  const j = validerEntree({ igdbId: 7, titre: 'Alpha', source: 'igdb', ajouteLe: '2026-12-09T10:00:00Z', sorties: [sortie('PC'), sortie('Xbox Series')] });
  const cle = cleJeu(j);
  const a = choisirConsolePrevue([j], cle, 'Xbox Series');
  assert.equal(a.ok, true);
  assert.equal(a.jeux[0].consolePrevue, 'Xbox Series');
  const b = choisirConsolePrevue(a.jeux, cle, 'PC');
  assert.equal(b.jeux[0].consolePrevue, 'PC');
  const c = choisirConsolePrevue(b.jeux, cle, '');
  assert.equal('consolePrevue' in c.jeux[0], false);
  assert.equal(choisirConsolePrevue([j], cle, 'PS5').ok, false);
  assert.equal(choisirConsolePrevue([j], 'igdb:999', 'PC').ok, false);
});

test('console prévue : modifier les dates et retirer cette console efface le choix ; le relais la garde', () => {
  const sortie = (p) => ({ plateforme: p, region: 'europe', date: '2027-03-12', precision: 'jour' });
  const j = validerEntree({ igdbId: 7, titre: 'Alpha', source: 'igdb', ajouteLe: '2026-12-09T10:00:00Z', sorties: [sortie('PC'), sortie('Xbox Series')], consolePrevue: 'Xbox Series' });
  assert.equal(pourRelais(j).consolePrevue, 'Xbox Series');
  const r = modifierJeu([j], cleJeu(j), { titre: 'Alpha', sorties: [sortie('PC')], jaquette: '', fiche: undefined }, { machines: ['PC', 'Xbox Series'] });
  assert.equal(r.ok, true);
  assert.equal('consolePrevue' in r.jeu, false);
});

// --- Précommandé ---
const jeuPre = (extra = {}) => validerEntree({ igdbId: 7, titre: 'Alpha', source: 'igdb', ajouteLe: '2026-12-09T10:00:00Z', sorties: [{ plateforme: 'PC', region: 'europe', date: '2027-03-12', precision: 'jour' }], ...extra });

test('précommandé : gardé seulement quand il vaut vrai, absent sinon ; le relais le garde', () => {
  assert.equal(jeuPre({ precommande: true }).precommande, true);
  for (const faux of [false, 'oui', 1, null, undefined, {}]) assert.equal('precommande' in jeuPre({ precommande: faux }), false, String(faux));
  assert.equal(pourRelais(jeuPre({ precommande: true })).precommande, true);
});

test('basculerPrecommande : active et désactive, garde la console prévue et le reste, refuse un jeu absent', () => {
  const j = jeuPre({ consolePrevue: 'PC', modifie: true });
  const cle = cleJeu(j);
  const a = basculerPrecommande([j], cle, true);
  assert.equal(a.ok, true);
  assert.equal(a.jeux[0].precommande, true);
  assert.equal(a.jeux[0].consolePrevue, 'PC');
  assert.equal(a.jeux[0].modifie, true);
  const b = basculerPrecommande(a.jeux, cle, false);
  assert.equal(b.ok, true);
  assert.equal('precommande' in b.jeux[0], false);
  assert.equal(basculerPrecommande([j], 'igdb:999', true).ok, false);
});

test('précommandé : une modification du jeu (titre, dates) le garde', () => {
  const j = jeuPre({ precommande: true });
  const r = modifierJeu([j], cleJeu(j), { titre: 'Alpha 2', sorties: j.sorties, jaquette: '', fiche: undefined }, { machines: ['PC'] });
  assert.equal(r.ok, true);
  assert.equal(r.jeu.precommande, true);
});
