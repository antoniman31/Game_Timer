import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { traiter, ORIGINES, empreinte, executerCron, envoyerDiscord, clesKv, LISTES_MAX } from './index.js';
import { minuitParis } from '../src/lib/dates.js';
import { corpsRecherche, corpsJeux, nettoyerQ, termeSgdb, Q_MAX } from './requete.js';

const ORIGINE = ORIGINES[0];
const SECRET = 'secret-tres-confidentiel';
const KV = () => { const m = new Map(); return { m, async get(k, t) { const v = m.get(k); return v ? (t === 'json' ? JSON.parse(v) : v) : null; }, async put(k, v) { m.set(k, v); }, async delete(k) { m.delete(k); }, async list({ prefix }) { return { keys: [...m.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })) }; } }; };
const env = (extra = {}) => ({ TWITCH_CLIENT_ID: 'client-id', TWITCH_CLIENT_SECRET: SECRET, GT_KV: KV(), ...extra });
const requete = (chemin, corps, { origine = ORIGINE, methode = 'POST', entetes = {} } = {}) =>
  new Request(`https://relais.test${chemin}`, { method: methode, headers: { ...(origine ? { Origin: origine } : {}), 'Content-Type': 'application/json', ...entetes }, body: methode === 'POST' ? (typeof corps === 'string' ? corps : JSON.stringify(corps)) : undefined });

// fetch simulé : Twitch rend un jeton, IGDB rend la file de réponses donnée.
function simuler(reponsesIgdb, { jetons = ['jeton-1', 'jeton-2'] } = {}) {
  const appels = { twitch: 0, igdb: [] };
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith('https://id.twitch.tv/')) { appels.twitch += 1; return new Response(JSON.stringify({ access_token: jetons.shift(), expires_in: 5000000, token_type: 'bearer' }), { status: 200 }); }
    appels.igdb.push({ url: String(url), init });
    const r = reponsesIgdb.shift();
    return new Response(JSON.stringify(r.corps), { status: r.statut });
  };
  return appels;
}
const original = globalThis.fetch;
test.afterEach(() => { globalThis.fetch = original; });

test('origine refusée ou absente : 403, sans appeler Twitch ni IGDB', async () => {
  const a = simuler([]);
  for (const origine of ['https://evil.example', null, 'http://localhost:9999']) {
    const r = await traiter(requete('/igdb/recherche', { q: 'zelda' }, { origine }), env());
    assert.equal(r.status, 403);
  }
  assert.equal(a.twitch, 0);
  assert.equal(a.igdb.length, 0);
});

test('préambule CORS : 204 pour une origine autorisée', async () => {
  const r = await traiter(requete('/igdb/recherche', '', { methode: 'OPTIONS' }), env());
  assert.equal(r.status, 204);
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), ORIGINE);
});

test('cible inconnue : 404 ; autre méthode que POST : 405', async () => {
  simuler([]);
  assert.equal((await traiter(requete('/igdb/autre', {}), env())).status, 404);
  assert.equal((await traiter(requete('/igdb/recherche', '', { methode: 'GET' }), env())).status, 405);
});

test('la recherche construit elle-même le corps IGDB et ne transmet jamais celui du client', async () => {
  const a = simuler([{ statut: 200, corps: [{ id: 1, name: 'Zelda' }] }]);
  const r = await traiter(requete('/igdb/recherche', { q: 'zelda', fields: '*', where: 'id > 0', corps: 'fields *;' }), env());
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), [{ id: 1, name: 'Zelda' }]);
  assert.equal(a.igdb.length, 1);
  const corps = a.igdb[0].init.body;
  assert.match(corps, /^search "zelda"; fields name,cover\.image_id,/);
  assert.doesNotMatch(corps, /fields \*|id > 0/);
  assert.equal(a.igdb[0].init.headers.Authorization, 'Bearer jeton-1');
});

test('q est borné et nettoyé : pas de guillemet, d\'antislash ni de point-virgule pour fermer la chaîne', () => {
  assert.equal(nettoyerQ('a"; fields *; where id > 0; "b'), 'a fields * where id > 0 b');
  assert.equal(nettoyerQ('x'.repeat(500)).length, Q_MAX);
  assert.equal(nettoyerQ('  \n\t '), '');
  assert.equal(nettoyerQ(42), '');
  assert.equal(corpsRecherche(''), null);
  const c = corpsRecherche('a"; fields *; "');
  assert.equal(c.split('"').length, 3, 'une seule paire de guillemets dans le corps');
  assert.equal(c.split(';').length - 1, 4, 'quatre clauses seulement : search, fields, where, limit');
  assert.equal(nettoyerQ('a\\"b\\c'), 'a b c', 'l\'antislash est retiré aussi');
});

test('recherche vide : 400 lisible ; JSON illisible : 400 ; corps trop long : 413', async () => {
  simuler([]);
  assert.equal((await traiter(requete('/igdb/recherche', { q: '   ' }), env())).status, 400);
  assert.equal((await traiter(requete('/igdb/recherche', 'pas du json'), env())).status, 400);
  assert.equal((await traiter(requete('/igdb/recherche', { q: 'a'.repeat(3000) }), env())).status, 413);
  const r = await traiter(requete('/igdb/recherche', { q: '' }), env());
  assert.match((await r.json()).erreur, /tape au moins une lettre/);
});

test('jeux par identifiants : 1 à 50 entiers positifs, sans doublon', async () => {
  assert.equal(corpsJeux([]), null);
  assert.equal(corpsJeux(Array.from({ length: 51 }, (_, i) => i + 1)), null);
  assert.equal(corpsJeux([1, -2]), null);
  assert.equal(corpsJeux([1.5]), null);
  assert.equal(corpsJeux(['1']), null);
  assert.equal(corpsJeux('1,2'), null);
  assert.match(corpsJeux([3, 3, 4]), /where id = \(3,4\); limit 50;$/);
  const a = simuler([{ statut: 200, corps: [] }]);
  assert.equal((await traiter(requete('/igdb/jeux', { ids: [1, 2] }), env())).status, 200);
  assert.equal(a.igdb.length, 1);
  assert.equal((await traiter(requete('/igdb/jeux', { ids: ['1; fields *'] }), env())).status, 400);
});

test('le jeton Twitch est gardé en KV : un seul appel Twitch pour deux recherches', async () => {
  const a = simuler([{ statut: 200, corps: [] }, { statut: 200, corps: [] }]);
  const e = env();
  await traiter(requete('/igdb/recherche', { q: 'a' }), e);
  await traiter(requete('/igdb/recherche', { q: 'b' }), e);
  assert.equal(a.twitch, 1);
  assert.equal(a.igdb.length, 2);
});

test('jeton expiré renouvelé UNE seule fois sur un 401, puis la requête est rejouée', async () => {
  const a = simuler([{ statut: 401, corps: {} }, { statut: 200, corps: [{ id: 9, name: 'Ok' }] }]);
  const r = await traiter(requete('/igdb/recherche', { q: 'a' }), env());
  assert.equal(r.status, 200);
  assert.equal(a.twitch, 2);
  assert.equal(a.igdb[1].init.headers.Authorization, 'Bearer jeton-2');
});

test('un 401 persistant n\'est pas rejoué en boucle : une relance, puis l\'erreur lisible', async () => {
  const a = simuler([{ statut: 401, corps: {} }, { statut: 401, corps: {} }]);
  const r = await traiter(requete('/igdb/recherche', { q: 'a' }), env());
  assert.equal(r.status, 502);
  assert.equal(a.igdb.length, 2);
  assert.equal(a.twitch, 2);
});

test('erreur IGDB et limite de débit deviennent un JSON lisible', async () => {
  simuler([{ statut: 429, corps: {} }]);
  const r429 = await traiter(requete('/igdb/recherche', { q: 'a' }), env());
  assert.equal(r429.status, 429);
  assert.match((await r429.json()).erreur, /4 par seconde/);
  simuler([{ statut: 500, corps: {} }]);
  assert.equal((await traiter(requete('/igdb/recherche', { q: 'a' }), env())).status, 502);
  simuler([{ statut: 200, corps: { pas: 'une liste' } }]);
  assert.equal((await traiter(requete('/igdb/recherche', { q: 'a' }), env())).status, 502);
});

test('secrets absents : message qui dit quoi ajouter ; et le secret ne sort dans aucune réponse', async () => {
  simuler([]);
  const sans = await traiter(requete('/igdb/recherche', { q: 'a' }), { GT_KV: KV() });
  assert.equal(sans.status, 500);
  assert.match((await sans.json()).erreur, /TWITCH_CLIENT_SECRET/);
  globalThis.fetch = async (url) => (String(url).startsWith('https://id.twitch.tv/') ? new Response('refus', { status: 400 }) : new Response('[]'));
  const refus = await traiter(requete('/igdb/recherche', { q: 'a' }), env());
  const texte = await refus.text();
  assert.equal(refus.status, 502);
  assert.equal(texte.includes(SECRET), false);
});

// ---- T7 : la liste en KV ----
const CODE = 'ABCDEFGHJKMNPQRSTVWXYZ0123'; // 26 caractères de l'alphabet Crockford
const jeuValide = (id, extra = {}) => ({ igdbId: id, source: 'igdb', titre: `Jeu ${id}`, jaquette: 'co4jni', ajouteLe: '2027-01-01T00:00:00.000Z', horsMachines: false, sorties: [{ plateforme: 'PC', date: '2027-06-30', precision: 'jour', region: 'europe' }], ...extra });
const put = (corps, code = CODE, extra = {}) => new Request('https://relais.test/liste', { method: 'PUT', headers: { Origin: ORIGINE, 'X-Code-Liste': code, 'Content-Type': 'application/json' }, body: typeof corps === 'string' ? corps : JSON.stringify(corps), ...extra });
const get = (code = CODE) => new Request('https://relais.test/liste', { method: 'GET', headers: { Origin: ORIGINE, 'X-Code-Liste': code } });

test('la liste est gardée sous l\'empreinte SHA-256 du code, jamais sous le code lui-même', async () => {
  const e = env();
  const r = await traiter(put({ jeux: [jeuValide(1)], machines: ['PC'], region: 'monde' }), e);
  assert.equal(r.status, 200);
  const cles = [...e.GT_KV.m.keys()];
  assert.deepEqual(cles, [`liste:${await empreinte(CODE)}`]);
  assert.equal(cles.join().includes(CODE), false);
  assert.match(cles[0], /^liste:[0-9a-f]{64}$/);
  const lue = await (await traiter(get(), e)).json();
  assert.equal(lue.jeux.length, 1);
  assert.equal(lue.region, 'monde');
  assert.deepEqual(lue.machines, ['PC']);
});

test('la copie ne garde ni fiche ni image choisie, même si le client les envoie', async () => {
  const e = env();
  const gros = { description: 'x'.repeat(2000), developpeurs: ['D'], editeurs: [], modes: [], serie: '' };
  const r = await traiter(put({ jeux: [jeuValide(1, { fiche: gros, jaquetteUrl: 'https://x.test/c.jpg' })], machines: ['PC'], region: 'monde' }), e);
  assert.equal(r.status, 200);
  const lue = await (await traiter(get(), e)).json();
  assert.equal(lue.jeux.length, 1);
  assert.equal('fiche' in lue.jeux[0], false);
  assert.equal('jaquetteUrl' in lue.jeux[0], false);
  assert.equal(lue.jeux[0].titre, 'Jeu 1');
});

test('la copie garde « précommandé » quand il vaut vrai, et l\'écarte sinon', async () => {
  const e = env();
  const r = await traiter(put({ jeux: [jeuValide(1, { precommande: true }), jeuValide(2, { precommande: 'oui' }), jeuValide(3)], machines: ['PC'], region: 'monde' }), e);
  assert.equal(r.status, 200);
  const lue = await (await traiter(get(), e)).json();
  assert.equal(lue.jeux[0].precommande, true);
  assert.equal('precommande' in lue.jeux[1], false);
  assert.equal('precommande' in lue.jeux[2], false);
});

test('code absent ou mal formé : 400 ; liste inconnue : 404 ; origine refusée : 403', async () => {
  const e = env();
  for (const code of ['', 'trop-court', 'ABCDEFGHJKMNPQRSTVWXYZ012I', 'abcdefghjkmnpqrstvwxyz0123']) assert.equal((await traiter(put({ jeux: [] }, code), e)).status, 400, code);
  assert.equal((await traiter(get('Z'.repeat(26)), e)).status, 404);
  assert.equal((await traiter(new Request('https://relais.test/liste', { method: 'PUT', headers: { Origin: 'https://evil.example', 'X-Code-Liste': CODE }, body: '{}' }), e)).status, 403);
  assert.match((await (await traiter(put({ jeux: [] }, ''), e)).json()).erreur, /génère-le dans Réglages/);
});

test('la liste reçue est revalidée : entrées invalides et machines inconnues écartées, taille et nombre plafonnés', async () => {
  const e = env();
  await traiter(put({ jeux: [jeuValide(1), { igdbId: -4, titre: 'x' }, 'n\'importe quoi', jeuValide(2, { titre: '' })], machines: ['PC', 'Atari'], region: 'asie' }), e);
  const lue = JSON.parse([...e.GT_KV.m.values()][0]);
  assert.deepEqual(lue.jeux.map((j) => j.igdbId), [1]);
  assert.deepEqual(lue.machines, ['PC']);
  assert.equal(lue.region, 'europe');
  assert.equal((await traiter(put({ jeux: Array.from({ length: 501 }, (_, i) => jeuValide(i + 1)) }), e)).status, 400);
  assert.equal((await traiter(put('x'.repeat(400001)), e)).status, 413);
  assert.equal((await traiter(put('pas du json'), e)).status, 400);
  assert.equal((await traiter(put({ pas: 'une liste' }), e)).status, 400);
});

// ---- T9 : message TEST et cron ----
const WEBHOOK = 'https://discord.com/api/webhooks/123456789/jeton-discord-secret';
function simulerDiscord({ statut = 204, igdb = [] } = {}) {
  const envois = [];
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    if (u.startsWith('https://discord.com/')) { envois.push(JSON.parse(init.body)); return new Response(null, { status: statut }); }
    if (u.startsWith('https://id.twitch.tv/')) return new Response(JSON.stringify({ access_token: 't', expires_in: 5000000 }));
    return new Response(JSON.stringify(igdb));
  };
  return envois;
}
const journaux = () => { const lignes = []; const orig = console.log; console.log = (...a) => lignes.push(a.join(' ')); return { lignes, fin: () => { console.log = orig; } }; };
const cron5h30 = (iso) => minuitParis(iso) + (5 * 60 + 30) * 60000;
async function avecListe(e, jeux, machines = ['Switch 2', 'Xbox Series', 'PC']) {
  await e.GT_KV.put(`liste:${await empreinte(CODE)}`, JSON.stringify({ jeux, machines, region: 'europe', majLe: 'x' }));
}
const essai = (code = CODE) => new Request('https://relais.test/essai', { method: 'POST', headers: { Origin: ORIGINE, 'X-Code-Liste': code } });

test('message TEST : sans webhook ou sans liste, une phrase qui dit quoi faire ; avec les deux, un message marqué TEST', async () => {
  const envois = simulerDiscord();
  const e = env();
  assert.match((await (await traiter(essai(), e)).json()).erreur, /DISCORD_WEBHOOK_URL/);
  const e2 = env({ DISCORD_WEBHOOK_URL: WEBHOOK });
  assert.equal((await traiter(essai(), e2)).status, 404);
  await avecListe(e2, [jeuValide(1)]);
  const r = await traiter(essai(), e2);
  assert.equal(r.status, 200);
  assert.equal(envois.length, 1);
  assert.match(envois[0].content, /^\*\*TEST\*\*/);
  assert.equal((await traiter(essai(), e2)).status, 429, 'une seule fois par minute');
  assert.equal(envois.length, 1);
  assert.equal((await traiter(essai('mauvais'), e2)).status, 400);
});

test('message TEST : un refus de Discord est rendu en JSON sans jamais montrer l\'URL du webhook', async () => {
  simulerDiscord({ statut: 400 });
  const e = env({ DISCORD_WEBHOOK_URL: WEBHOOK });
  await avecListe(e, [jeuValide(1)]);
  const j = journaux();
  const r = await traiter(essai(), e);
  j.fin();
  const texte = await r.text();
  assert.equal(r.status, 502);
  assert.equal(texte.includes('jeton-discord-secret'), false);
  assert.equal(j.lignes.join('\n').includes('jeton-discord-secret'), false);
});

test('cron : hors de 5 h ou 6 h Paris, il ne fait rien ; à 5 h 30, un jalon part dans UN message', async () => {
  const envois = simulerDiscord();
  const e = env({ DISCORD_WEBHOOK_URL: WEBHOOK });
  await avecListe(e, [jeuValide(1)]);
  const pause = () => Promise.resolve();
  assert.deepEqual(await executerCron(e, minuitParis('2027-06-23') + 4 * 3600000, { pause }), { saute: 'heure' }, '4 h Paris : rien');
  assert.equal(envois.length, 0);
  const r = await executerCron(e, cron5h30('2027-06-23'), { pause });
  assert.equal(r.envoyes, 1);
  assert.equal(envois.length, 1);
  assert.match(envois[0].embeds[0].title, /^Dans 7 jours · Jeu 1$/);
});

test('cron : une fois par jour — le second tour (04:30 UTC) ne renvoie rien, le lendemain oui', async () => {
  const envois = simulerDiscord();
  const e = env({ DISCORD_WEBHOOK_URL: WEBHOOK });
  await avecListe(e, [jeuValide(1)]);
  const pause = () => Promise.resolve();
  await executerCron(e, cron5h30('2027-06-23'), { pause });
  await executerCron(e, cron5h30('2027-06-23') + 3600000, { pause }); // 6 h 30 Paris, même jour
  assert.equal(envois.length, 1);
  await executerCron(e, cron5h30('2027-06-29'), { pause }); // J-1
  assert.equal(envois.length, 2);
});

test('cron : Discord refuse → rien n\'est marqué envoyé, le tour suivant réessaie ; l\'URL n\'est jamais journalisée', async () => {
  const e = env({ DISCORD_WEBHOOK_URL: WEBHOOK });
  await avecListe(e, [jeuValide(1)]);
  const pause = () => Promise.resolve();
  const j = journaux();
  simulerDiscord({ statut: 500 });
  const r1 = await executerCron(e, cron5h30('2027-06-23'), { pause });
  assert.equal(r1.envoyes, 0);
  assert.equal([...e.GT_KV.m.keys()].some((k) => k.startsWith('etat:')), false, 'aucun état écrit');
  const envois = simulerDiscord();
  const r2 = await executerCron(e, cron5h30('2027-06-23') + 3600000, { pause });
  j.fin();
  assert.equal(r2.envoyes, 1);
  assert.equal(envois.length, 1);
  assert.equal(j.lignes.join('\n').includes('jeton-discord-secret'), false);
});

test('cron : rien à dire → aucun message, mais l\'état est mis à jour ; IGDB en panne → on retombe sur les dates gardées', async () => {
  const envois = simulerDiscord();
  const e = env({ DISCORD_WEBHOOK_URL: WEBHOOK });
  await avecListe(e, [jeuValide(1)]);
  const pause = () => Promise.resolve();
  const j = journaux();
  await executerCron(e, cron5h30('2027-06-10'), { pause });
  j.fin();
  assert.equal(envois.length, 0);
  const cleEtat = [...e.GT_KV.m.keys()].find((k) => k.startsWith('etat:'));
  assert.equal(JSON.parse(e.GT_KV.m.get(cleEtat)).envoyeLe, '2027-06-10');
  assert.equal(JSON.parse(e.GT_KV.m.get(cleEtat)).dates[`igdb:1|PC`], '2027-06-30|jour');
});

test('cron : un report vu chez IGDB est annoncé une fois', async () => {
  const e = env({ DISCORD_WEBHOOK_URL: WEBHOOK });
  await avecListe(e, [jeuValide(1)]);
  const pause = () => Promise.resolve();
  simulerDiscord();
  await executerCron(e, cron5h30('2027-06-10'), { pause }); // première lecture : état enregistré
  const envois = simulerDiscord({ igdb: [{ id: 1, name: 'Jeu 1', release_dates: [{ platform: { name: 'PC (Microsoft Windows)' }, release_region: 1, date_format: 0, y: 2027, m: 8, d: 1 }] }] });
  await executerCron(e, cron5h30('2027-06-11'), { pause });
  assert.equal(envois.length, 1);
  assert.match(envois[0].embeds[0].title, /^Reporté · Jeu 1$/);
  await executerCron(e, cron5h30('2027-06-12'), { pause });
  assert.equal(envois.length, 1, 'pas répété le lendemain');
});

test('envoyerDiscord sans secret ne plante pas et n\'envoie rien', async () => {
  const envois = simulerDiscord();
  const j = journaux();
  assert.equal(await envoyerDiscord({}, { content: 'x' }), false);
  j.fin();
  assert.equal(envois.length, 0);
});

test('cron : la section « Cette semaine » du dimanche ne part qu\'une fois ce jour-là (garde envoyeLe)', async () => {
  const envois = simulerDiscord();
  const e = env({ DISCORD_WEBHOOK_URL: WEBHOOK });
  await avecListe(e, [jeuValide(1)]);
  const pause = () => Promise.resolve();
  const dimanche = '2027-06-27'; // dimanche ; sortie le 30/06 = J-3
  await executerCron(e, cron5h30(dimanche), { pause });
  assert.equal(envois.length, 1);
  await executerCron(e, cron5h30(dimanche) + 3600000, { pause });
  assert.equal(envois.length, 1, 'le second tour du même dimanche ne renvoie pas');
});

test('webhook révoqué : le cron le note, le dépôt suivant de la liste le signale, un envoi réussi l\'efface', async () => {
  const e = env({ DISCORD_WEBHOOK_URL: WEBHOOK });
  await avecListe(e, [jeuValide(1)]);
  const pause = () => Promise.resolve();
  const j = journaux();
  for (const statut of [404, 401, 403]) {
    e.GT_KV.m.delete(`webhook:${await empreinte(CODE)}`);
    simulerDiscord({ statut });
    await executerCron(e, cron5h30('2027-06-23'), { pause });
    const r = await (await traiter(put({ jeux: [jeuValide(1)] }), e)).json();
    assert.equal(r.webhook, 'revoque', `HTTP ${statut}`);
  }
  simulerDiscord({ statut: 500 });
  e.GT_KV.m.set(`webhook:${await empreinte(CODE)}`, 'ok');
  await executerCron(e, cron5h30('2027-06-23'), { pause });
  assert.equal((await (await traiter(put({ jeux: [jeuValide(1)] }), e)).json()).webhook, 'ok', 'une panne 500 de Discord ne dit pas « révoqué »');
  simulerDiscord();
  e.GT_KV.m.set(`webhook:${await empreinte(CODE)}`, 'revoque');
  await executerCron(e, cron5h30('2027-06-23') + 3600000, { pause });
  j.fin();
  assert.equal((await (await traiter(put({ jeux: [jeuValide(1)] }), e)).json()).webhook, 'ok', 'un envoi réussi efface le signalement');
  assert.equal(j.lignes.join('\n').includes('jeton-discord-secret'), false);
});

test('message TEST refusé avec 404 : le webhook est noté révoqué', async () => {
  simulerDiscord({ statut: 404 });
  const e = env({ DISCORD_WEBHOOK_URL: WEBHOOK });
  await avecListe(e, [jeuValide(1)]);
  const j = journaux();
  assert.equal((await traiter(essai(), e)).status, 502);
  j.fin();
  assert.equal((await (await traiter(put({ jeux: [jeuValide(1)] }), e)).json()).webhook, 'revoque');
});

test('cron : un jeu manuel part en jalon sans appeler IGDB, un jeu IGDB aux dates corrigées n\'est pas relu', async () => {
  const e = env({ DISCORD_WEBHOOK_URL: WEBHOOK });
  await avecListe(e, [jeuValide(1, { source: 'manuel', titre: 'Maison' }), jeuValide(2, { modifie: true, titre: 'Corrigé' })]);
  const envois = [];
  const igdb = [];
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    if (u.startsWith('https://discord.com/')) { envois.push(JSON.parse(init.body)); return new Response(null, { status: 204 }); }
    if (u.startsWith('https://id.twitch.tv/')) return new Response(JSON.stringify({ access_token: 't', expires_in: 5000000 }));
    igdb.push(u);
    return new Response('[]');
  };
  const r = await executerCron(e, cron5h30('2027-06-23'), { pause: () => Promise.resolve() });
  assert.equal(r.envoyes, 1);
  assert.equal(igdb.length, 0, 'aucun des deux jeux n\'est relu chez IGDB');
  const titres = envois[0].embeds.map((c) => c.title).join(' | ');
  assert.match(titres, /Maison/);
  assert.match(titres, /Corrigé/);
});

test('la liste reçue garde les jeux manuels (jaquette https propre) et le drapeau « modifie », mais pas une jaquette http', async () => {
  const e = env();
  await traiter(put({ jeux: [jeuValide(1789000000000, { source: 'manuel', jaquette: 'https://exemple.test/a.jpg' }), jeuValide(2, { modifie: true }), jeuValide(3, { source: 'manuel', jaquette: 'http://exemple.test/a.jpg' })] }), e);
  const lue = JSON.parse([...e.GT_KV.m.values()][0]);
  assert.deepEqual(lue.jeux.map((j) => [j.source, j.modifie ?? null, j.jaquette]), [['manuel', null, 'https://exemple.test/a.jpg'], ['igdb', true, 'co4jni'], ['manuel', null, '']]);
});

// ---- SteamGridDB : jaquettes ----
const CLE_SGDB = 'cle-sgdb-tres-confidentielle';
function simulerSgdb(reponses) {
  const appels = [];
  globalThis.fetch = async (url, init) => { appels.push({ url: String(url), init }); const r = reponses.shift(); if (r instanceof Error) throw r; return new Response(typeof r.corps === 'string' ? r.corps : JSON.stringify(r.corps), { status: r.statut }); };
  return appels;
}
const envSgdb = (extra = {}) => env({ SGDB_API_KEY: CLE_SGDB, ...extra });

test('SteamGridDB : la recherche part sur un chemin fixe avec la clé en Bearer ; la réponse est réduite à { id, name }', async () => {
  const a = simulerSgdb([{ statut: 200, corps: { success: true, data: [{ id: 5, name: 'Hollow Knight', verified: true, types: ['steam'] }, { id: 0, name: 'invalide' }] } }]);
  const r = await traiter(requete('/sgdb/recherche', { q: 'Hollow Knight', url: 'https://evil.test/', chemin: '/../admin' }), envSgdb());
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { data: [{ id: 5, name: 'Hollow Knight' }] });
  assert.equal(a.length, 1);
  assert.equal(a[0].url, 'https://www.steamgriddb.com/api/v2/search/autocomplete/Hollow%20Knight');
  assert.equal(a[0].init.headers.Authorization, `Bearer ${CLE_SGDB}`);
});

test('SteamGridDB : le terme est encodé dans le chemin et ne peut pas en sortir', async () => {
  const a = simulerSgdb([{ statut: 200, corps: { data: [] } }]);
  await traiter(requete('/sgdb/recherche', { q: 'a/b?c#d%e' }), envSgdb());
  assert.equal(a[0].url, 'https://www.steamgriddb.com/api/v2/search/autocomplete/a%2Fb%3Fc%23d%25e');
  assert.equal(termeSgdb('..'), '');
  assert.equal(termeSgdb(' / '), '');
  assert.equal(termeSgdb('"; ;'), '');
  assert.equal(termeSgdb(5), '');
  assert.equal(termeSgdb('Pokémon Épée'), 'Pokémon Épée');
  assert.equal(termeSgdb('x'.repeat(500)).length, Q_MAX);
  for (const q of ['..', '   ', '/', undefined]) assert.equal((await traiter(requete('/sgdb/recherche', { q }), envSgdb())).status, 400, String(q));
  assert.equal(a.length, 1, 'aucun appel pour un terme inexploitable');
});

test('SteamGridDB : les jaquettes d\'un jeu partent sur un chemin fixe, seul un identifiant entier positif est accepté, https seulement en retour', async () => {
  const a = simulerSgdb([{ statut: 200, corps: { data: [{ url: 'https://cdn2.steamgriddb.com/grid/a.png', thumb: 'https://cdn2.steamgriddb.com/thumb/a.jpg', score: 9 }, { url: 'http://x.test/b.png' }] } }]);
  const r = await traiter(requete('/sgdb/grilles', { id: 5 }), envSgdb());
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { data: [{ thumb: 'https://cdn2.steamgriddb.com/thumb/a.jpg', url: 'https://cdn2.steamgriddb.com/grid/a.png' }] });
  assert.equal(a[0].url, 'https://www.steamgriddb.com/api/v2/grids/game/5?dimensions=600x900');
  for (const id of ['5', '5/../x', 0, -1, 1.5, null, undefined, [5], { toString: () => '5' }, 1e21]) assert.equal((await traiter(requete('/sgdb/grilles', { id }), envSgdb())).status, 400, JSON.stringify(id));
  assert.equal(a.length, 1, 'aucun appel pour un identifiant invalide');
});

test('SteamGridDB : clé absente, refusée, limite de débit, panne, réponse illisible : une phrase qui dit quoi faire, jamais la clé', async () => {
  const cas = [
    [null, 500, /SGDB_API_KEY/],
    [{ statut: 401, corps: {} }, 502, /refuse la clé/],
    [{ statut: 403, corps: {} }, 502, /refuse la clé/],
    [{ statut: 429, corps: {} }, 429, /limite les requêtes/],
    [{ statut: 500, corps: {} }, 502, /Erreur SteamGridDB/],
    [{ statut: 200, corps: 'pas du json' }, 502, /illisible/],
    [{ statut: 200, corps: { success: true } }, 502, /illisible/],
    [new TypeError('réseau'), 502, /injoignable/],
  ];
  for (const [reponse, statut, motif] of cas) {
    const a = simulerSgdb(reponse === null ? [] : [reponse]);
    const r = await traiter(requete('/sgdb/recherche', { q: 'zelda' }), reponse === null ? env() : envSgdb());
    const texte = await r.text();
    assert.equal(r.status, statut, texte);
    assert.match(JSON.parse(texte).erreur, motif);
    assert.equal(texte.includes(CLE_SGDB), false, 'la clé ne sort jamais');
    if (reponse === null) assert.equal(a.length, 0, 'sans clé, aucun appel');
  }
});

test('SteamGridDB : origine refusée = 403 sans appel ; autre méthode que POST = 405 ; ni Twitch ni IGDB ne sont appelés', async () => {
  const a = simulerSgdb([]);
  for (const origine of ['https://evil.example', null]) assert.equal((await traiter(requete('/sgdb/recherche', { q: 'x' }, { origine }), envSgdb())).status, 403);
  assert.equal((await traiter(requete('/sgdb/grilles', '', { methode: 'GET' }), envSgdb())).status, 405);
  assert.equal((await traiter(requete('/sgdb/autre', {}), envSgdb())).status, 404);
  assert.equal(a.length, 0);
  const b = simulerSgdb([{ statut: 200, corps: { data: [] } }]);
  await traiter(requete('/sgdb/recherche', { q: 'x' }), envSgdb());
  assert.deepEqual(b.map((x) => new URL(x.url).hostname), ['www.steamgriddb.com']);
});

// ---- SteamGridDB : clé saisie dans l'appli (en-tête X-Cle-Sgdb), le secret du Worker reste le repli ----
const CLE_APPLI = 'cle-appli-abcdef123456';
const avecCle = (cle) => ({ entetes: { 'X-Cle-Sgdb': cle } });

test("SteamGridDB : la clé de l'appli passe avant le secret du Worker ; sans elle, ou si elle est mal formée, le secret sert", async () => {
  let a = simulerSgdb([{ statut: 200, corps: { data: [] } }]);
  await traiter(requete('/sgdb/recherche', { q: 'zelda' }, avecCle(CLE_APPLI)), envSgdb());
  assert.equal(a[0].init.headers.Authorization, `Bearer ${CLE_APPLI}`);
  a = simulerSgdb([{ statut: 200, corps: { data: [] } }]);
  await traiter(requete('/sgdb/grilles', { id: 5 }, avecCle(CLE_APPLI)), envSgdb());
  assert.equal(a[0].init.headers.Authorization, `Bearer ${CLE_APPLI}`);
  a = simulerSgdb([{ statut: 200, corps: { data: [] } }]);
  await traiter(requete('/sgdb/recherche', { q: 'zelda' }), envSgdb());
  assert.equal(a[0].init.headers.Authorization, `Bearer ${CLE_SGDB}`, 'sans en-tête : le secret');
  for (const mauvaise of ['court', 'a b c d e f g h i', 'x'.repeat(101), 'cle/../x/y/z/abc', 'cle"quote"abcdefg']) {
    a = simulerSgdb([{ statut: 200, corps: { data: [] } }]);
    await traiter(requete('/sgdb/recherche', { q: 'zelda' }, avecCle(mauvaise)), envSgdb());
    assert.equal(a[0].init.headers.Authorization, `Bearer ${CLE_SGDB}`, `en-tête mal formé ignoré : ${mauvaise}`);
  }
});

test("SteamGridDB : la clé de l'appli suffit sans secret ; sans aucune clé, la phrase dit où l'ajouter ; la clé ne ressort jamais", async () => {
  let a = simulerSgdb([{ statut: 200, corps: { data: [{ id: 5, name: 'Zelda' }] } }]);
  const ok = await traiter(requete('/sgdb/recherche', { q: 'zelda' }, avecCle(CLE_APPLI)), env());
  assert.equal(ok.status, 200);
  assert.equal(a[0].init.headers.Authorization, `Bearer ${CLE_APPLI}`);
  a = simulerSgdb([]);
  const sans = await traiter(requete('/sgdb/recherche', { q: 'zelda' }), env());
  assert.equal(sans.status, 500);
  assert.match((await sans.json()).erreur, /Réglages/, 'la phrase renvoie à Réglages');
  assert.equal(a.length, 0);
  for (const [reponse, statut] of [[{ statut: 401, corps: {} }, 502], [{ statut: 429, corps: {} }, 429], [{ statut: 500, corps: {} }, 502], [new TypeError('réseau'), 502]]) {
    simulerSgdb([reponse]);
    const r = await traiter(requete('/sgdb/recherche', { q: 'zelda' }, avecCle(CLE_APPLI)), envSgdb());
    const texte = await r.text();
    assert.equal(r.status, statut, texte);
    assert.equal(texte.includes(CLE_APPLI) || texte.includes(CLE_SGDB), false, 'aucune clé dans la réponse');
    for (const [nom, valeur] of r.headers) assert.equal(String(valeur).includes(CLE_APPLI), false, `ni dans l'en-tête ${nom}`);
  }
});

test("SteamGridDB : l'en-tête X-Cle-Sgdb est autorisé par le CORS du relais", async () => {
  simulerSgdb([{ statut: 200, corps: { data: [] } }]);
  const r = await traiter(requete('/sgdb/recherche', { q: 'zelda' }, avecCle(CLE_APPLI)), envSgdb());
  assert.match(r.headers.get('Access-Control-Allow-Headers'), /X-Cle-Sgdb/);
  const pre = await traiter(requete('/sgdb/recherche', '', { methode: 'OPTIONS' }), envSgdb());
  assert.equal(pre.status, 204);
  assert.match(pre.headers.get('Access-Control-Allow-Headers'), /X-Cle-Sgdb/);
});

// Un déploiement efface les variables saisies dans le tableau de bord Cloudflare, sauf `keep_vars` (doc Wrangler, « Configuration » :
// clé de premier niveau, donc avant le premier tableau TOML). Elle a manqué à Antoni le 12/12/2026 : ses identifiants Twitch, saisis en
// « Texte », ont disparu au déploiement suivant. Les secrets restent la règle ; ceci évite qu'un oubli de type coûte les identifiants.
test('le déploiement garde les variables du tableau de bord (keep_vars, avant le premier tableau TOML)', () => {
  const toml = readFileSync(new URL('./wrangler.toml', import.meta.url), 'utf8');
  const ligne = toml.search(/^keep_vars\s*=\s*true\s*$/m);
  const premierTableau = toml.search(/^\[/m);
  assert.ok(ligne >= 0, 'keep_vars = true est absent de worker/wrangler.toml');
  assert.ok(ligne < premierTableau, 'keep_vars est une clé de premier niveau : elle doit précéder le premier [tableau]');
});

test('le nombre de listes est plafonné : une nouvelle est refusée, une liste connue se met toujours à jour', async () => {
  const e = env();
  const liste = { jeux: [], machines: ['PC'], region: 'europe' };
  assert.equal((await traiter(put(liste), e)).status, 200);
  for (let i = 1; i < LISTES_MAX; i += 1) e.GT_KV.m.set(`liste:autre-${i}`, '{}');
  const refus = await traiter(put(liste, 'Z'.repeat(26)), e);
  assert.equal(refus.status, 429);
  assert.match((await refus.json()).erreur, /nombre maximal de listes/);
  assert.equal((await traiter(put(liste), e)).status, 200);
});

test('la lecture des clés KV suit toutes les pages', async () => {
  const pages = { debut: { keys: [{ name: 'liste:a' }], list_complete: false, cursor: 'p2' }, p2: { keys: [{ name: 'liste:b' }], list_complete: true } };
  assert.deepEqual((await clesKv({ list: async ({ cursor }) => pages[cursor ?? 'debut'] }, 'liste:')).map((k) => k.name), ['liste:a', 'liste:b']);
});

test('clé du relais : toutes les routes la demandent dès que le secret existe, la prélecture CORS et le relais sans secret restent ouverts', async () => {
  const cle = 'cle-du-relais-de-test';
  const e = env({ CLE_RELAIS: cle });
  const appel = (chemin, entetes = {}) => traiter(requete(chemin, { q: 'x' }, { entetes: { 'X-Code-Liste': CODE, ...entetes } }), e);
  for (const chemin of ['/liste', '/essai', '/igdb/recherche', '/igdb/jeux', '/sgdb/recherche', '/sgdb/grilles']) {
    for (const entetes of [{}, { 'X-Cle-Relais': `${cle}x` }]) {
      const r = await appel(chemin, entetes);
      assert.equal(r.status, 403, chemin);
      const texte = await r.text();
      assert.match(texte, /Clé du relais/);
      assert.ok(!texte.includes(cle));
    }
  }
  simuler([{ statut: 200, corps: [] }]);
  assert.equal((await appel('/igdb/recherche', { 'X-Cle-Relais': cle })).status, 200);
  const pre = await traiter(requete('/liste', undefined, { methode: 'OPTIONS' }), e);
  assert.equal(pre.status, 204);
  assert.match(pre.headers.get('Access-Control-Allow-Headers'), /X-Cle-Relais/);
  simuler([{ statut: 200, corps: [] }]);
  assert.equal((await traiter(requete('/igdb/recherche', { q: 'x' }), env())).status, 200, 'sans secret : ouvert');
});
