// Ce qu'on ne voit pas en relisant le code : les règles d'interface portent sur des pixels rendus (zone tactile de 48 px, contraste de
// 4,5:1, focus visible), pas sur des déclarations. Ce script ouvre l'appli CONSTRUITE (`dist/`, servie sous `/Game_Timer/` comme sur
// GitHub Pages), à trois largeurs et dans les deux thèmes, parcourt chaque vue et chaque feuille, et échoue s'il trouve :
//   - une cible sous 48 px de haut (24 px de large au plus, pour les commandes en ligne) ;
//   - deux cibles voisines à moins de 8 px ;
//   - un texte sous 12 px, un champ sous 16 px (Safari iOS zoome sinon) ;
//   - un contraste de texte sous 4,5:1 ;
//   - un focus clavier invisible ;
//   - une animation qui tourne alors que le système demande de les réduire ;
//   - un débordement horizontal, un libellé tronqué, des commandes flottantes qui se chevauchent ou posées dans la bande de gestes ;
//   - une erreur JavaScript.
// Les mesures de cibles, de voisinage, de troncature et de bande de gestes viennent de game-library (`scripts/verif-ui.mjs`), où chacune
// a été écrite après avoir trouvé un vrai défaut ; le contraste, le focus et le mouvement réduit sont propres à ce dépôt.
//
// `npm run verif:ui` construit puis mesure, dans cet ordre : mesurer un `dist/` périmé ne dirait rien. Le serveur de 15 lignes plutôt qu'une
// dépendance. CHROMIUM= désigne un binaire précis (CHROMIUM=/opt/pw-browsers/chromium), URL= vise un serveur déjà lancé,
// CAPTURES=dossier enregistre une capture de chaque étape (la CI les garde en artefact).

import { chromium } from 'playwright';
import { readFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = fileURLToPath(new URL('../dist/', import.meta.url));
const BASE = '/Game_Timer';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };

function servirDist(port) {
  const s = createServer((req, rep) => {
    let chemin = decodeURIComponent(req.url.split('?')[0]).replace(new RegExp(`^${BASE}`), '');
    if (chemin.endsWith('/')) chemin += 'index.html';
    try {
      const corps = readFileSync(join(RACINE, normalize(chemin)));
      rep.writeHead(200, { 'content-type': TYPES[extname(chemin)] || 'application/octet-stream' });
      rep.end(corps);
    } catch { rep.writeHead(404); rep.end('absent'); }
  });
  return new Promise((res) => s.listen(port, () => res(s)));
}

const PORT = 4178;
const serveur = process.env.URL ? null : await servirDist(PORT);
const URL_APP = process.env.URL || `http://localhost:${PORT}${BASE}/`;
const CAPTURES = process.env.CAPTURES || '';
if (CAPTURES) mkdirSync(CAPTURES, { recursive: true });

const PLANCHERS = { hauteur: 48, largeur: 24, texte: 12, champ: 16, ecart: 8, contraste: 4.5 };
const BARRE_GESTES = 34; // hauteur de la barre de gestes d'un téléphone récent (viewport-fit=cover : la page passe dessous)
// LARGEURS=412 et THEMES=dark restreignent le passage (utile pour essayer un correctif) ; sans eux, les six combinaisons.
const LARGEURS = (process.env.LARGEURS || '360,412,900').split(',').map(Number);
const THEMES = (process.env.THEMES || 'dark,light').split(',');
// Zoom et texte agrandi à 200 % (WCAG 1.4.4 et 1.4.10) : un écran de 412 px zoomé à 200 % fait 206 px de large, et la taille de texte
// du système multiplie le rem. Ces deux passages complets s'ajoutent aux six combinaisons, sauf si on restreint le passage à la main.
// Quatrième valeur : police large de sécurité. Le `system-ui` de la machine qui mesure change d'un poste à l'autre (Inter ici, DejaVu Sans
// dans la CI) ; DejaVu Sans est plus large que Roboto ou Samsung One, donc ce qui tient avec elle tient sur le S26.
const EXTRAS = process.env.LARGEURS || process.env.THEMES ? [] : [[206, 'dark', 1, true], [412, 'dark', 2, true]];
const ECRANS = [...LARGEURS.flatMap((l) => THEMES.map((t) => [l, t, 1])), ...EXTRAS];
const MAINTENANT = '2027-06-01T10:00:00Z'; // horloge fixée : les compteurs sont les mêmes à chaque passage

// --- Données d'exemple : de quoi faire apparaître chaque état (héros, dates vagues, sortis, hors machines, fiche complète). ---
const jeu = (id, titre, sorties, extra = {}) => ({ igdbId: id, titre, jaquette: 'co4jni', source: 'igdb', ajouteLe: '2027-05-01T00:00:00.000Z', horsMachines: false, sorties, ...extra });
const s = (plateforme, date, precision = 'jour', region = 'europe') => ({ plateforme, date, precision, region });
const LISTE = [
  jeu(1, 'Alpha Quest', [s('PC', '2027-06-02'), s('Switch 2', '2027-06-02')], { precommande: true, fiche: { description: 'Un jeu d\'aventure long à décrire. '.repeat(8), developpeurs: ['Studio Alpha'], editeurs: ['Éditeur Beta'], modes: ['solo', 'coopératif'], serie: 'Alpha Saga', source: { nom: 'wikipedia', titre: 'Alpha Quest' } } }),
  // Reporté du 5/6 au 20/6 (15 jours), constaté le 25/5 : 7 jours avant l'horloge de la vérification, donc encore signalé sur les cartes.
  jeu(2, 'Bravo Racing', [s('PC', '2027-06-20')], { precommande: true, report: { plateforme: 'PC', region: 'europe', de: { date: '2027-06-05', precision: 'jour' }, vers: { date: '2027-06-20', precision: 'jour' }, le: '2027-05-25' } }),
  jeu(3, 'Charlie Tactics avec un titre vraiment très long pour vérifier le retour à la ligne', [s('PC', '2027-06-28'), s('Xbox Series X|S', '2027-07-15')], { precommande: true }),
  // Date redevenue vague (elle était le 20/8).
  jeu(4, 'Delta Dungeon', [s('Switch 2', '2027-09-01', 'mois')], { precommande: true, report: { plateforme: 'Switch 2', region: 'europe', de: { date: '2027-08-20', precision: 'jour' }, vers: { date: '2027-09-01', precision: 'mois' }, le: '2027-05-25' } }),
  jeu(5, 'Echo Odyssey', [s('PC', '2027-10-01', 'trimestre')]),
  jeu(6, 'Foxtrot Legacy', [s('PC', '2028-01-01', 'annee')]),
  jeu(7, 'Golf Unknown', [s('Switch 2', null, 'tbd')]),
  jeu(8, 'Hotel Released', [s('PC', '2027-05-10')]),
  // Sorti plus tard que « Hotel » mais après lui dans l'ordre alphabétique : seul un tri par date sépare « Récents » d'un tri par titre.
  jeu(12, 'Lima Récent', [s('PC', '2027-05-25')]),
  // Achat prévu sur la Xbox, filtré sur Switch 2 : la carte doit montrer la date Switch 2 et le repère d'achat, sans changer de hauteur (constat du 26/12/2026).
  jeu(13, 'Mike Achat', [s('Switch 2', '2027-09-14'), s('Xbox Series', '2027-08-20')], { consolePrevue: 'Xbox Series' }),
  jeu(9, 'India Hors Machines', [s('PS5', '2027-07-01')], { horsMachines: true }),
  jeu(11, 'Kilo Jour J', [s('Switch 2', '2027-06-01')]),
  { igdbId: 10, titre: 'Juliet à la main', jaquette: '', source: 'manuel', ajouteLe: '2027-05-01T00:00:00.000Z', horsMachines: false, sorties: [s('PC', '2027-08-12')] },
];
const IGDB_JEUX = 'https://relais.test/igdb/jeux';
// Une réponse IGDB brute pour Alpha Quest : Switch 2 inchangé, PC à la date donnée (jour civil UTC, comme IGDB).
const igdbAlpha = (isoPc) => {
  const rd = (slug, name, iso) => { const [y, m, d] = iso.split('-').map(Number); return { platform: { name, slug }, date_format: 0, y, m, date: Date.UTC(y, m - 1, d) / 1000, release_region: 1 }; };
  return { id: 1, name: 'Alpha Quest', release_dates: [rd('win', 'PC (Microsoft Windows)', isoPc), rd('nintendo-switch-2', 'Nintendo Switch 2', '2027-06-02')] };
};
const SVG = (c) => `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="90"><rect width="60" height="90" fill="${c}"/></svg>`;

// --- Mesures dans la page : ce que le navigateur affiche vraiment. Les planchers voyagent en argument (la page n'a pas les constantes). ---
const mesurer = ({ hauteur, largeur, texte, champ, ecart, contraste, barre }) => {
  const nom = (el) => (el.innerText || el.getAttribute('aria-label') || el.type || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 26);
  const visible = (r) => r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight;
  const flottante = (el) => {
    if (el.closest('[role="dialog"], dialog')) return false;
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) if (getComputedStyle(n).position === 'fixed') return true;
    return false;
  };
  const collant = (el) => { for (let n = el; n && n !== document.body; n = n.parentElement) { const p = getComputedStyle(n).position; if (p === 'sticky' || p === 'fixed') return n; } return null; };
  const touchable = (el, r) => {
    const x = Math.min(Math.max(r.left + r.width / 2, 1), innerWidth - 1);
    const y = Math.min(Math.max(r.top + r.height / 2, 1), innerHeight - 1);
    const dessus = document.elementFromPoint(x, y);
    return dessus && (el === dessus || el.contains(dessus) || dessus.contains(el));
  };
  const COMMANDES = 'button, a[href], input, select, textarea, [role="button"]';

  // Contraste : couleur du texte composée sur la pile de fonds de ses ancêtres (alpha compris), opacité héritée comprise.
  // `color-mix` se calcule en `color(srgb r g b)`, composantes de 0 à 1 : sans la mise à l'échelle, le fond teinté se lisait presque noir.
  const rgba = (c) => { const m = c.match(/[\d.]+/g).map(Number); const k = c.startsWith('color(') ? 255 : 1; return [m[0] * k, m[1] * k, m[2] * k, m.length > 3 ? m[3] : 1]; };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const melange = (haut, bas) => { const a = haut[3]; return [haut[0] * a + bas[0] * (1 - a), haut[1] * a + bas[1] * (1 - a), haut[2] * a + bas[2] * (1 - a), 1]; };
  const fondDe = (el) => {
    const couches = [];
    for (let n = el; n; n = n.parentElement) { const c = rgba(getComputedStyle(n).backgroundColor); if (c[3] > 0) couches.push(c); if (c[3] === 1) break; }
    return couches.reverse().reduce((bas, haut) => melange(haut, bas), [255, 255, 255, 1]);
  };
  // Le quadrillage décoratif du <body> est un filet de 1 px : il ne change pas le fond d'un texte, on ne le compte pas (sinon plus rien ne se mesure).
  const aImageDeFond = (el) => { for (let n = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) if (getComputedStyle(n).backgroundImage !== 'none') return true; return false; };
  const opacite = (el) => { let o = 1; for (let n = el; n; n = n.parentElement) o *= Number(getComputedStyle(n).opacity); return o; };
  const feuilles = [...document.querySelectorAll('body *')].filter((el) => {
    if (el.matches('script, style, svg, svg *, img, option')) return false;
    if (el.closest('[aria-hidden="true"], [hidden]') || el.closest('button:disabled, input:disabled, select:disabled, textarea:disabled')) return false;
    if (!el.getClientRects().length || getComputedStyle(el).visibility === 'hidden') return false;
    return [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  });
  const faibles = [];
  for (const el of feuilles) {
    const r = el.getBoundingClientRect();
    if (!visible(r) || aImageDeFond(el)) continue; // un texte posé sur une image ou un dégradé ne se mesure pas ici
    const fond = fondDe(el);
    const o = opacite(el);
    const fg = rgba(getComputedStyle(el).color);
    const texteCompose = melange([fg[0], fg[1], fg[2], fg[3] * o], fond);
    const l1 = lum(texteCompose), l2 = lum(fond);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    if (ratio < contraste - 0.005) faibles.push(`${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 24)} — ${ratio.toFixed(2)}:1`);
  }

  return {
    debordement: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    // Le carrousel du héros doit avoir la hauteur de la carte affichée : plus haut, il laisse du blanc sous le contenu (vu sur le S26).
    heroBlanc: (() => {
      const p = document.querySelector('.hero__piste');
      const c = p?.children[Math.round(p.scrollLeft / (p.clientWidth || 1))];
      if (!c || !p.getBoundingClientRect().height) return 0;
      const st = getComputedStyle(p); // la piste a une marge haute (la jaquette dépasse) : on la retire avant de comparer
      return Math.round(p.getBoundingClientRect().height - parseFloat(st.paddingTop) - parseFloat(st.paddingBottom) - c.getBoundingClientRect().height);
    })(),
    // Les éléments qui dépassent à droite, hors de ceux qui défilent ou sont rognés par un parent : sans eux, un constat de débordement
    // ne dit pas quoi corriger (et la police de la machine qui mesure change les largeurs).
    depassent: [...document.querySelectorAll('body *')].filter((el) => {
      const b = el.getBoundingClientRect();
      if (!b.width || b.right <= document.documentElement.clientWidth + 0.5) return false;
      for (let p = el.parentElement; p; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') return false;
      return true;
    }).slice(0, 6).map((el) => `${el.tagName.toLowerCase()}.${String(el.className?.baseVal ?? el.className).split(' ')[0]} ${Math.round(el.getBoundingClientRect().left)}→${Math.round(el.getBoundingClientRect().right)} px`),
    // Deux commandes flottantes qui se disputent les mêmes pixels (collision d'un « + » et d'un « Annuler », chez game-library).
    recouvertes: (() => {
      const cibles = [...document.querySelectorAll('button, a[href], [role="button"]')].filter(flottante).map((el) => [el, el.getBoundingClientRect()]).filter(([, r]) => visible(r));
      const sortie = [];
      for (let i = 0; i < cibles.length; i++) for (let j = i + 1; j < cibles.length; j++) {
        const [ea, a] = cibles[i], [eb, b] = cibles[j];
        if (ea.contains(eb) || eb.contains(ea)) continue;
        if (a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom) continue;
        sortie.push(`${nom(ea)} — chevauche ${nom(eb)}`);
      }
      return [...new Set(sortie)];
    })(),
    // Un lien étiré (`.lien-etire`) a pour zone tactile toute sa carte : on mesure la carte, mais seulement si le point central de la
    // carte retombe bien sur le lien (sinon `::after` ne couvre pas la carte et le titre seul compte, donc il est signalé).
    cibles: [...new Set([...document.querySelectorAll(COMMANDES)]
      .map((el) => {
        const carte = el.classList.contains('lien-etire') ? el.closest('.etire') : null;
        if (carte) {
          const r = carte.getBoundingClientRect();
          // On tire le point d'essai sur la jaquette : ce n'est jamais le titre, donc seul `::after` peut l'attraper (au centre d'une
          // carte, le titre lui-même pourrait répondre). Pas d'essai si ce point n'est pas visible (carte suivante du héros hors de la
          // piste, bas de la page), si une fenêtre modale est ouverte (la page dessous est inerte) ou s'il est sous une barre collante
          // ou fixe (en-tête, navigation basse) : ce n'est pas `::after` qui manque alors.
          const j = carte.querySelector('.jaquette')?.getBoundingClientRect();
          const p = j && j.width > 1 ? j : r;
          const cx = p.left + p.width / 2, cy = p.top + p.height / 2;
          // Une carte du héros que la piste défilante coupe (la suivante, à droite) n'est pas touchable à cet endroit même si le point est
          // dans la fenêtre : à 900 px, la jaquette de la 2e carte tombe dans la fenêtre mais hors de la piste. Pas d'essai non plus.
          const piste = carte.closest('.hero__piste')?.getBoundingClientRect();
          const coupee = piste && (cx < piste.left || cx > piste.right);
          const modale = document.querySelector('dialog[open]');
          const dessus = cx > 0 && cx < innerWidth && cy > 0 && cy < innerHeight ? document.elementFromPoint(cx, cy) : null;
          const barre = dessus ? collant(dessus) : null;
          const testable = dessus && !coupee && !(modale && !modale.contains(el)) && !(barre && !barre.contains(el));
          if (testable && dessus !== el) return [el, el.getBoundingClientRect()];
          return [el, r];
        }
        return [el, (el.closest('label') || el).getBoundingClientRect()];
      })
      .filter(([, b]) => b.width && b.height)
      .filter(([, b]) => b.height < hauteur - 0.5 || b.width < largeur - 0.5)
      .map(([el, b]) => `${nom(el)} — ${Math.round(b.width)}×${Math.round(b.height)}`))],
    textes: [...new Set([...document.querySelectorAll('*')].filter((el) => !el.children.length && el.textContent.trim()).map((el) => [parseFloat(getComputedStyle(el).fontSize), el.textContent.trim().slice(0, 24)]).filter(([t]) => t < texte).map(([t, c]) => `${Math.round(t)}px — ${c}`))],
    champs: [...new Set([...document.querySelectorAll('input, textarea, select')].map((el) => parseFloat(getComputedStyle(el).fontSize)).filter((t) => t < champ))],
    contraste: [...new Set(faibles)],
    // Deux cibles distinctes veulent 8 px entre elles. Ne comptent pas : une cible recouverte (pas touchable), deux cibles qui ne
    // sont pas dans la même barre collante, les lignes contiguës d'une liste et un en-tête d'accordéon avec son contenu.
    colles: (() => {
      const cibles = [...document.querySelectorAll(COMMANDES)].map((el) => [el, el.getBoundingClientRect()]).filter(([, r]) => visible(r)).filter(([el, r]) => touchable(el, r));
      const voisinsDeListe = (a, b) => { const pa = a.closest('label, li') || a.parentElement; const pb = b.closest('label, li') || b.parentElement; return pa && pb && pa !== pb && pa.parentElement === pb.parentElement; };
      const vus = new Set();
      for (let i = 0; i < cibles.length; i++) for (let j = i + 1; j < cibles.length; j++) {
        const [ea, a] = cibles[i], [eb, b] = cibles[j];
        if (ea.contains(eb) || eb.contains(ea) || collant(ea) !== collant(eb)) continue;
        if (ea.hasAttribute('aria-expanded') || eb.hasAttribute('aria-expanded')) continue;
        const dx = Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right));
        const dy = Math.max(0, Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom));
        if ((dx === 0 && dy === 0) || (dx >= ecart && dy >= ecart)) continue;
        const d = Math.hypot(dx, dy);
        if (d >= ecart - 0.5 || voisinsDeListe(ea, eb)) continue;
        vus.add(`${nom(ea)} / ${nom(eb)} — ${d.toFixed(1)} px`);
      }
      return [...vus];
    })(),
    // `viewport-fit=cover` fait passer la page SOUS la barre de gestes : un bandeau flottant doit ajouter la zone sûre à sa distance
    // au bord. Ce navigateur n'a pas de barre (la zone vaut 0), donc on lit la déclaration, pas le résultat.
    sousLaBarre: [...new Set([...document.querySelectorAll('*')].filter((el) => getComputedStyle(el).position === 'fixed')
      .filter((el) => el.matches('button, a[href], input') || el.querySelector('button, a[href], input'))
      .map((el) => [el, el.getBoundingClientRect()])
      .filter(([el, r]) => r.height && r.bottom > innerHeight - barre && r.top > 0 && getComputedStyle(el).inset !== '0px' && r.width < innerWidth)
      .filter(([el]) => { const regle = (n) => n && (/safe-bottom|safe-area-inset-bottom/.test(n.getAttribute('style') || '') || (n !== document.body && regle(n.parentElement))); return !regle(el); })
      .map(([el, r]) => `${nom(el)} — bas à ${Math.round(innerHeight - r.bottom)} px, sans zone sûre`))],
    // Un libellé coupé par `text-overflow` fait passer l'écran pour cassé (mesuré par un Range : scrollWidth ment sur une ellipse).
    // Un texte sans retour à la ligne (le compte à rebours) peut dépasser sa carte sans que `tronques` le voie : lui-même est aussi large que son texte.
    // La carte rogne ce qui déborde (overflow), donc un bout de compte à rebours disparaît. On compare son bord droit à celui de la carte.
    coupesParLaCarte: [...document.querySelectorAll('.compteur, .hero__jour, .tuiles__liste, .eph')].map((el) => {
      const carte = el.closest('.hero__carte, .ligne-jeu, .grille__bouton');
      if (!carte || !el.getClientRects().length) return null;
      const dedans = el.getBoundingClientRect(), cadre = carte.getBoundingClientRect();
      return dedans.right > cadre.right + 0.5 && dedans.width ? `${el.textContent.trim().slice(0, 28)} — dépasse de ${Math.ceil(dedans.right - cadre.right)} px` : null;
    }).filter(Boolean),
    tronques: [...new Set([...document.querySelectorAll('button, a, span, div, p, b')].filter((el) => !el.children.length && el.textContent.trim() && el.clientWidth && !el.classList.contains('cache')).map((el) => {
      const noeud = [...el.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
      if (!noeud) return null;
      const r = document.createRange(); r.selectNodeContents(noeud);
      const st = getComputedStyle(el);
      const dispo = el.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight);
      const veut = r.getBoundingClientRect().width;
      return (st.whiteSpace === 'nowrap' || st.textOverflow === 'ellipsis') && veut > dispo + 0.5 ? `${el.textContent.trim().slice(0, 28)} — ${Math.ceil(veut)} px voulus pour ${Math.round(dispo)}` : null;
    }).filter(Boolean))],
  };
};

let constats = 0;
const signaler = (ou, quoi, details) => { constats++; console.log(`✕ ${ou} — ${quoi}`); for (const d of details) console.log(`    ${d}`); };

const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const instantane = (n) => n.replace(/[^a-z0-9]+/gi, '-').toLowerCase();

async function contexte({ largeur, theme, mouvementReduit = false, contrasteForce = false }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: 800 }, serviceWorkers: 'block', colorScheme: theme, hasTouch: true, deviceScaleFactor: 2, reducedMotion: mouvementReduit ? 'reduce' : 'no-preference', forcedColors: contrasteForce ? 'active' : 'none' });
  const page = await ctx.newPage();
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) erreurs.push(m.text().slice(0, 200)); });
  // Aucun réseau réel : images et services externes sont simulés (un échec de chargement n'est pas ce qu'on mesure ici).
  for (const h of ['https://images.igdb.com/**', 'https://upload.wikimedia.org/**', 'https://cdn2.steamgriddb.com/**']) await page.route(h, (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: SVG('#6a7b8c') }));
  const json = (r, o, statut = 200) => r.fulfill({ status: statut, contentType: 'application/json', body: JSON.stringify(o) });
  await page.route('https://fr.wikipedia.org/**', (r) => {
    const p = new URL(r.request().url()).searchParams;
    if (p.get('list') === 'search') return json(r, { query: { search: [{ title: 'Alpha Quest' }, { title: 'Alpha Quest 2' }] } });
    if (p.get('prop') === 'extracts|pageimages') return json(r, { query: { pages: { 1: { title: 'Alpha Quest', extract: 'Alpha Quest est un jeu vidéo d\'aventure.', thumbnail: { source: 'https://upload.wikimedia.org/t.png' } } } } });
    return json(r, { query: { pages: { 1: { pageprops: { wikibase_item: 'Q1' } } } } });
  });
  await page.route('https://www.wikidata.org/**', (r) => json(r, { entities: {} }));
  await page.route('https://relais.test/**', (r) => {
    const chemin = new URL(r.request().url()).pathname;
    if (chemin === '/sgdb/recherche') return json(r, { data: [{ id: 5, name: 'Alpha Quest' }] });
    if (chemin === '/sgdb/grilles') return json(r, { data: Array.from({ length: 6 }, (_, i) => ({ thumb: `https://cdn2.steamgriddb.com/t/${i}.jpg`, url: `https://cdn2.steamgriddb.com/g/${i}.png` })) });
    return json(r, { ok: true, jeux: LISTE.length, webhook: 'ok' });
  });
  await page.clock.install({ time: new Date(MAINTENANT) });
  await page.addInitScript(([liste]) => {
    if (localStorage.getItem('gt_v1')) return;
    localStorage.setItem('gt_v1', JSON.stringify(liste));
    localStorage.setItem('gt_relais', 'https://relais.test');
    localStorage.setItem('gt_code', 'ABCDEFGHJKMNPQRSTVWXYZ0123');
    localStorage.setItem('gt_keys', JSON.stringify({ rawg: 'cle-test' }));
  }, [LISTE]);
  return { ctx, page, erreurs };
}

for (const [largeur, theme, echelle, policeLarge] of ECRANS) {
  const { ctx, page, erreurs } = await contexte({ largeur, theme });
  // Le texte agrandi est simulé sur la taille racine, comme le fait le réglage de taille de police d'Android dans Chrome.
  const styleExtreme = `${echelle !== 1 ? `html { font-size: ${echelle * 100}%; }` : ''}${policeLarge ? ` :root:root:root { --police: 'DejaVu Sans', sans-serif; }` : ''}`;
  if (styleExtreme) await page.addInitScript((css) => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }); }, styleExtreme);
  const taille = echelle === 1 ? `${largeur}px` : `${largeur}px ×${echelle}`;
  await page.goto(URL_APP, { waitUntil: 'networkidle' });
  await page.waitForSelector('.hero');

  // La fiche rogne ce qui dépasse (overflow: hidden) : un élément plus large que le panneau reste invisible, sans défilement. On le mesure.
  const debordeDuPanneau = (ou) => page.evaluate(() => { const p = document.querySelector('.fiche__panneau:not([hidden])'); if (!p) return []; const r = p.getBoundingClientRect();
    return [...p.querySelectorAll('*')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > r.right + 1; }).map((e) => `${e.tagName.toLowerCase()}${e.className ? `.${String(e.className).split(' ')[0]}` : ''}`); })
    .then((l) => { if (l.length) signaler(`${taille} ${theme} · ${ou}`, `${l.length} élément(s) dépassent le bord droit du panneau de la fiche (rognés)`, [...new Set(l)].slice(0, 6)); });
  const fermerTout = async () => {
    for (let i = 0; i < 6 && (await page.locator('dialog[open]').count()); i++) {
      const d = page.locator('dialog[open]').last();
      const abandon = d.getByRole('button', { name: 'Abandonner', exact: true });
      if (await abandon.count()) { await abandon.click(); continue; }
      const sortie = d.getByRole('button', { name: /^(Fermer|Annuler)$/ }).first();
      if (await sortie.count()) await sortie.click(); else await page.keyboard.press('Escape');
      await page.waitForTimeout(80);
    }
  };
  // Le libellé de la navigation porte un compteur (« À venir (7) ») : on cherche par début de nom, dans la barre de navigation seulement.
  const navBouton = (nomVue) => page.locator('nav[aria-label="Sections"]').getByRole('button', { name: new RegExp(`^${nomVue}`) });
  const vue = (nomVue) => async () => { await fermerTout(); await navBouton(nomVue).click(); };
  // Réglages est en groupes repliables : un contrôle caché n'est ni mesuré ni cliquable. On ouvre ce dont l'étape a besoin.
  const groupeReglages = (nom) => page.locator('.groupe__bouton').filter({ hasText: nom });
  const ouvrirGroupe = async (nom) => { const b = groupeReglages(nom).first(); if ((await b.getAttribute('aria-expanded')) !== 'true') await b.click(); };
  const attendreMessage = async (texte) => { try { await page.getByText(texte, { exact: true }).waitFor({ timeout: 4000 }); } catch { signaler(`${taille} ${theme} · mise à jour`, `message attendu absent : « ${texte} »`, []); } };
  // Le choix d'affichage est toujours visible (plus de bloc replié) : on clique ses boutons directement.
  const choixAffichage = () => page.getByRole('radiogroup', { name: 'Affichage' });
  // Les segments d'affichage sont des icônes seules : leur nom est un aria-label, innerText est vide.
  const nomsAffichage = () => choixAffichage().getByRole('radio').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  const mode = (m) => async () => { await fermerTout(); await navBouton('À venir').click(); await choixAffichage().getByRole('radio', { name: m, exact: true }).click(); };
  // « Sortis » a son propre choix d'affichage (Liste ou Grille, pas de Console) ; l'étape vérifie les boutons proposés, sinon c'est un constat.
  // Contenu des repères du compte à rebours : languette des lignes, bandeau de la grille, billet du héros. Un repère absent, ou le compte
  // à rebours exact qui reste dans une ligne « À venir », est un constat (la mesure ne voit que la taille, pas ce qui est affiché).
  const exigerTextes = async (etape, sel, attendus) => {
    const trouves = (await page.locator(sel).allInnerTexts()).map((t) => t.trim().split('\n')[0]);
    for (const a of attendus) if (!trouves.includes(a)) signaler(`${taille} ${theme} · ${etape}`, `« ${a} » absent de ${sel} (trouvé : ${trouves.join(', ') || 'rien'})`, []);
  };
  // Jaquette d'une ligne : 56 px quand la liste mesure au moins 16 rem de large, 40 px sinon (texte à 200 %), absente sous 20 rem d'écran (la règle d'avant).
  const jaquetteDeLigne = async (etape) => {
    const m = await page.evaluate(() => { const j = document.querySelector('.ligne-jeu .jaquette'); const l = document.querySelector('.jeux');
      return { largeur: Math.round(j.getBoundingClientRect().width), affichee: getComputedStyle(j).display !== 'none', rem: l.getBoundingClientRect().width / parseFloat(getComputedStyle(document.documentElement).fontSize) }; });
    if (!m.affichee) return;
    const attendu = m.rem >= 16 ? 56 : 40;
    if (m.largeur !== attendu) signaler(`${taille} ${theme} · ${etape}`, `jaquette de ligne de ${m.largeur} px pour une liste de ${m.rem.toFixed(1)} rem (attendu : ${attendu} px)`, []);
  };
  // Jaquette du héros : 96 px (image cover_big_2x, nette sur un écran dense) quand le héros mesure au moins 20 rem de large, 66 px sinon
  // (texte à 200 %), absente sous 20 rem d'écran (la règle d'avant). Elle doit rester plus grande que celle des lignes (56 px).
  const jaquetteDuHero = async (etape) => {
    const m = await page.evaluate(() => { const j = document.querySelector('.hero .hero__carte .jaquette'); const h = document.querySelector('.hero');
      return { largeur: Math.round(j.getBoundingClientRect().width), affichee: getComputedStyle(j).display !== 'none', src: j.querySelector('img')?.getAttribute('src') || '', rem: h.getBoundingClientRect().width / parseFloat(getComputedStyle(document.documentElement).fontSize) }; });
    if (!m.affichee) return;
    const attendu = m.rem >= 20 ? 96 : 66;
    if (m.largeur !== attendu) signaler(`${taille} ${theme} · ${etape}`, `jaquette du héros de ${m.largeur} px pour un héros de ${m.rem.toFixed(1)} rem (attendu : ${attendu} px)`, []);
    if (m.src && !m.src.includes('cover_big_2x')) signaler(`${taille} ${theme} · ${etape}`, `image du héros ${m.src} (attendu : cover_big_2x)`, []);
  };
  // Logo d'en-tête : une seule image visible, celle du thème (chronomètre blanc en sombre, noir en clair), et elle est bien chargée.
  // Sous 20 rem d'écran le logo disparaît (règle d'avant) : rien à vérifier.
  const logoEntete = async (etape) => {
    const m = await page.evaluate(() => { const r = document.querySelector('.entete__logo');
      return { affiche: !!r && r.getBoundingClientRect().width > 0,
        images: [...document.querySelectorAll('.entete__logo img')].filter((i) => i.getBoundingClientRect().width > 0).map((i) => ({ src: i.getAttribute('src') || '', charge: i.complete && i.naturalWidth > 0, largeur: Math.round(i.getBoundingClientRect().width) })) }; });
    if (!m.affiche) return;
    const attendu = theme === 'dark' ? 'entete-sombre.png' : 'entete-clair.png';
    if (m.images.length !== 1 || !m.images[0].src.endsWith(attendu)) signaler(`${taille} ${theme} · ${etape}`, `logo d'en-tête : ${m.images.map((i) => i.src).join(', ') || 'aucune image visible'} (attendu : une seule image, ${attendu})`, []);
    else if (!m.images[0].charge || m.images[0].largeur !== 36) signaler(`${taille} ${theme} · ${etape}`, `logo d'en-tête ${attendu} : chargé ${m.images[0].charge}, ${m.images[0].largeur} px de large (attendu : chargé, 36 px)`, []);
  };
  // Titre de l'en-tête : « Game_Timer » écrit tel quel (pas de capitales forcées), en Pixelify Sans, et la police est vraiment chargée
  // (sinon le navigateur retomberait en silence sur la police de secours).
  const titreEntete = async (etape) => {
    const m = await page.evaluate(async () => { await document.fonts.ready; const t = document.querySelector('.entete__marque > span:not(.entete__logo)');
      return { texte: t ? t.innerText : '', famille: t ? getComputedStyle(t).fontFamily : '', chargee: document.fonts.check('700 26px "Pixelify Sans"') }; });
    if (m.texte !== 'Game_Timer') signaler(`${taille} ${theme} · ${etape}`, `titre d'en-tête « ${m.texte} » (attendu : « Game_Timer »)`, []);
    else if (!m.famille.includes('Pixelify Sans')) signaler(`${taille} ${theme} · ${etape}`, `titre d'en-tête en ${m.famille} (attendu : Pixelify Sans)`, []);
    else if (!m.chargee) signaler(`${taille} ${theme} · ${etape}`, 'police Pixelify Sans non chargée', []);
  };
  // Fonds des paliers (languette de la liste, bandeau de la grille) : les mêmes couleurs vives dans les deux thèmes, texte noir dessus.
  // Avant, le thème clair assombrissait les fonds (orange de J-1 devenu rouille) avec du texte blanc : un palier ne se reconnaissait plus
  // d'un thème à l'autre. Mesuré sur les couleurs calculées ; les valeurs attendues sont les teintes du thème sombre.
  const fondsPaliers = async (etape, sel) => {
    const attendu = { mois: '#8c9aa6', semaine: '#e6b422', jours: '#f59a2b', heures: '#f2703a', minutes: '#ef4565', sorti: '#22c55e' };
    const m = await page.evaluate((selecteur) => {
      const rgb = (c) => { const n = c.match(/-?[\d.]+/g).map(Number); return c.startsWith('color(') ? n.slice(0, 3).map((v) => Math.round(v * 255)) : n.slice(0, 3); };
      const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
      return [...document.querySelectorAll(selecteur)].map((e) => { const st = getComputedStyle(e); const fond = rgb(st.backgroundColor), texte = rgb(st.color);
        return { palier: [...e.classList].find((c) => c.startsWith('palier--'))?.slice(8) || '', fond, contraste: ratio(fond, texte) }; });
    }, sel);
    const ou = `${taille} ${theme} · ${etape}`;
    if (!m.length) { signaler(ou, `aucun palier mesuré (${sel})`, []); return; }
    const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
    const faux = m.filter((x) => attendu[x.palier] && hex(x.fond) !== attendu[x.palier]);
    if (faux.length) signaler(ou, `fond de palier différent du thème sombre : ${[...new Set(faux.map((x) => `${x.palier} ${hex(x.fond)} (attendu ${attendu[x.palier]})`))].join(', ')}`, []);
    const faibles = m.filter((x) => x.contraste < 4.5);
    if (faibles.length) signaler(ou, `texte de palier sous 4,5:1 : ${[...new Set(faibles.map((x) => `${x.palier} ${x.contraste.toFixed(2)}:1`))].join(', ')}`, []);
  };
  // Précommandé : la marque est sur les cartes des jeux précommandés (Alpha Quest, Bravo Racing, Charlie Tactics, Delta Dungeon) et sur aucune autre.
  // Liste et grille : une icône ronde qui porte son nom (« Précommandé », lu par TalkBack) ; héros : une puce avec le mot. Mesuré sur le rendu.
  const PRECOMMANDES = ['Alpha Quest', 'Bravo Racing', 'Charlie Tactics', 'Delta Dungeon'];
  const marquesPre = async (etape, carte, titre, marque) => {
    const m = await page.evaluate(([carte, titre, marque]) => [...document.querySelectorAll(carte)].map((c) => ({ titre: (c.querySelector(titre)?.textContent || '').trim(), n: c.querySelectorAll(marque).length })), [carte, titre, marque]);
    const ou = `${taille} ${theme} · ${etape}`;
    const estPre = (t) => PRECOMMANDES.some((p) => t.startsWith(p));
    const vus = m.filter((x) => estPre(x.titre));
    if (!vus.length) { signaler(ou, `aucune carte précommandée trouvée (${carte})`, []); return; }
    const manque = vus.filter((x) => x.n !== 1).map((x) => `${x.titre} (${x.n})`);
    if (manque.length) signaler(ou, `marque « précommandé » absente ou en double : ${manque.join(', ')} (attendu : une seule)`, []);
    const en_trop = m.filter((x) => !estPre(x.titre) && x.n).map((x) => x.titre);
    if (en_trop.length) signaler(ou, `marque « précommandé » sur un jeu qui ne l'est pas : ${en_trop.join(', ')}`, []);
  };
  // Icône ronde : nom accessible, taille minimale et glyphe contre son fond (un graphique : 3:1 au moins, WCAG 1.4.11).
  const iconesPre = async (etape, sel, minimum, decor = false) => {
    const m = await page.evaluate((sel) => {
      const rgb = (c) => { const n = c.match(/-?[\d.]+/g).map(Number); return c.startsWith('color(') ? n.slice(0, 3).map((v) => v * 255) : n.slice(0, 3); };
      const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const ratio = (a, b) => { const [x, y] = [lum(rgb(a)), lum(rgb(b))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
      return [...document.querySelectorAll(sel)].filter((e) => e.getBoundingClientRect().width > 0).map((e) => { const r = e.getBoundingClientRect(), st = getComputedStyle(e); const bord = e.closest('.grille__jaquette, .jaquette, li')?.getBoundingClientRect();
        return { nom: e.getAttribute('aria-label') || '', role: e.getAttribute('role') || '', cache: e.getAttribute('aria-hidden') === 'true', carte: (e.closest('.grille__bouton')?.getAttribute('aria-label') || ''), taille: Math.round(r.width), contraste: ratio(st.color, st.backgroundColor), dedans: !bord || (r.left >= bord.left - 1 && r.right <= bord.right + 1 && r.top >= bord.top - 1) }; });
    }, sel);
    const ou = `${taille} ${theme} · ${etape}`;
    // Liste : l'icône est hors du bouton, elle porte son nom. Grille : elle est dans un bouton qui a déjà son nom, donc décorative, et ce nom dit « précommandé ».
    if (!decor && m.some((x) => x.nom !== 'Précommandé' || x.role !== 'img')) signaler(ou, `icône « précommandé » sans nom accessible : ${m.map((x) => `${x.role}/${x.nom}`).join(', ')}`, []);
    if (decor && m.some((x) => !x.cache || !/précommandé/.test(x.carte))) signaler(ou, `icône « précommandé » : décorative ${m.map((x) => x.cache).join(', ')}, nom de la carte « ${m.map((x) => x.carte).join(' | ')} » (« précommandé » attendu)`, []);
    if (m.some((x) => x.taille < minimum)) signaler(ou, `icône « précommandé » de ${m.map((x) => x.taille).join(', ')} px (au moins ${minimum} px attendus)`, []);
    if (m.some((x) => x.contraste < 3)) signaler(ou, `glyphe « précommandé » à ${Math.min(...m.map((x) => x.contraste)).toFixed(1)}:1 contre son fond (au moins 3:1 attendus)`, []);
    if (m.some((x) => !x.dedans)) signaler(ou, 'icône « précommandé » hors de sa jaquette', []);
  };
  // Grille : l'icône se pose en bas à droite de la jaquette, au-dessus du bandeau de date ; elle ne doit recouvrir ni les pastilles de console ni
  // le signe de report ni le bandeau (en haut elle recouvrait les pastilles : constat de la première mesure, à 360 px et en grille 3).
  const grillePre = async (etape) => {
    const m = await page.evaluate(() => [...document.querySelectorAll('.grille__jaquette')].filter((j) => j.querySelector('.pre-rond')).map((j) => {
      const r = (e) => e.getBoundingClientRect(), ic = r(j.querySelector('.pre-rond'));
      const croise = (e) => { const b = r(e); return b.width > 0 && ic.left < b.right && ic.right > b.left && ic.top < b.bottom && ic.bottom > b.top; };
      return { titre: (j.closest('.grille__carte').querySelector('.grille__titre')?.textContent || '').trim(), pastilles: [...j.querySelectorAll('.grille__pastilles .pastille')].some(croise), signe: [...j.querySelectorAll('.grille__signe')].some(croise), bandeau: [...j.querySelectorAll('.grille__bandeau')].some(croise), largeur: r(j).width, rem: parseFloat(getComputedStyle(document.documentElement).fontSize), visible: ic.width > 0 }; }));
    const ou = `${taille} ${theme} · ${etape}`;
    const faux = m.filter((x) => x.visible && (x.pastilles || x.signe || x.bandeau)).map((x) => `${x.titre} (${x.pastilles ? 'pastilles' : x.signe ? 'signe de report' : 'bandeau'})`);
    if (faux.length) signaler(ou, `l'icône « précommandé » en recouvre une autre : ${faux.join(', ')}`, []);
    // Masquée seulement sous 5 rem de jaquette (le seuil suit le zoom) ; au-dessus, elle doit se voir. Mesuré : 92 px en grille 3 à 412 px (5,75 rem), 149 px
    // en grille 2 à texte 200 % (4,66 rem, là elle recouvre les pastilles). Un seuil à 6 rem la cachait en grille 3 sur le S26 (constat d'Antoni le 24/12/2026).
    const cachee = m.filter((x) => !x.visible && x.largeur > 5 * x.rem).map((x) => `${x.titre} (${Math.round(x.largeur)} px)`);
    if (cachee.length) signaler(ou, `icône « précommandé » masquée sur une jaquette de plus de 5 rem : ${cachee.join(', ')}`, []);
  };
  const exigerAucun = async (etape, sel) => { const n = await page.locator(sel).count(); if (n) signaler(`${taille} ${theme} · ${etape}`, `${n} élément(s) ${sel} alors qu'il ne devrait y en avoir aucun`, []); };
  const exigerAuMoins = async (etape, sel) => { if (!(await page.locator(sel).count())) signaler(`${taille} ${theme} · ${etape}`, `aucun élément ${sel}`, []); };
  const modeSortis = (m, attendus) => async () => {
    await fermerTout(); await navBouton('Sortis').click();
    const proposes = await nomsAffichage();
    if (proposes.join('|') !== attendus.join('|')) signaler(`${taille} ${theme} · affichage`, `boutons proposés : ${proposes.join(', ')} (attendus : ${attendus.join(', ')})`, []);
    await choixAffichage().getByRole('radio', { name: m, exact: true }).click();
  };

  // Fichier de sauvegarde au format de l'appli : la liste de départ, plus (si demandé) un jeu qui n'y est pas.
  const choisirSauvegarde = async (avecNouveau) => {
    const jeux = avecNouveau ? [...LISTE, { igdbId: 9001, source: 'manuel', titre: 'Jeu hors liste', jaquette: '', ajouteLe: '2027-05-01T10:00:00.000Z', horsMachines: false, sorties: [{ plateforme: 'PC', date: '2027-09-01', precision: 'jour', region: '' }] }] : LISTE;
    const fichier = { format: 'game-timer-sauvegarde', version: 1, exporteLe: '2027-05-20', jeux, reglages: { machines: ['Switch 2', 'Xbox Series', 'PC'], region: 'europe', tri: 'proche', affichage: 'liste' } };
    await page.locator('input[type=file]').setInputFiles({ name: 'game-timer-2027-05-20.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(fichier)) });
    await page.waitForSelector('.apercu');
  };

  const etapes = [
    ['À venir · liste', async () => {
      await mode('Liste')();
      await exigerTextes('À venir · liste', '.liste .ligne-jeu__jalon', ['J-1', 'J-27', 'J-72', 'JOUR J', 'SEPT.', 'T4', '2028', 'TBD']);
      await exigerAucun('À venir · liste', '.liste .ligne-jeu .compteur');
      await fondsPaliers('À venir · liste', '.liste .ligne-jeu__jalon[class*="palier--"]');
      await marquesPre('À venir · liste', '.liste .ligne-jeu', '.ligne-jeu__titre', '.pre-rond');
      await iconesPre('À venir · liste', '.liste .ligne-jeu .pre-rond', 24);
      // La vignette prend la couleur de la console d'achat : PC seul (jaune), Switch 2 seul (rouge), plusieurs consoles sans choix (gris neutre).
      const attendues = theme === 'light' ? { 'Bravo Racing': '161, 124, 0', 'Delta Dungeon': '228, 0, 15', 'Alpha Quest': '75, 85, 99' } : { 'Bravo Racing': '245, 196, 0', 'Delta Dungeon': '233, 51, 63', 'Alpha Quest': '138, 148, 163' };
      const couleurs = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.liste .ligne-jeu')].filter((l) => l.querySelector('.pre-rond')).map((l) => [(l.querySelector('.ligne-jeu__titre')?.textContent || '').trim(), getComputedStyle(l.querySelector('.pre-rond')).borderTopColor])));
      for (const [titre, rgb] of Object.entries(attendues)) if (couleurs[titre] !== `rgb(${rgb})`) signaler(`${taille} ${theme} · À venir · liste`, `vignette « précommandé » de ${titre} : contour ${couleurs[titre] ?? 'absente'} (attendu rgb(${rgb}))`, []);
      await jaquetteDeLigne('À venir · liste');
      await jaquetteDuHero('À venir · liste');
      // Héros : une puce « Précommandé » dans la tête de la carte, près des pastilles de console, dans la carte (rien de coupé).
      await marquesPre('À venir · héros', '.hero__carte', '.hero__titre', '.puce-pre');
      // Héros : une puce courte « PRÉCO. » (le mot entier ne tenait pas à côté de la pastille de console, constat d'Antoni le 24/12/2026 sur son S26) ; le nom
      // complet « Précommandé » est dit au lecteur d'écran. Avec une seule console (et la place : 100 % de texte, 360 px et plus), elle est sur la MÊME LIGNE.
      const puce = await page.evaluate(() => [...document.querySelectorAll('.hero__carte .puce-pre')].map((e) => { const r = e.getBoundingClientRect(), c = e.closest('.hero__carte').getBoundingClientRect(); const past = [...e.parentElement.querySelectorAll('.pastille')].map((p) => p.getBoundingClientRect()); const milieu = r.top + r.height / 2;
        return { texte: (e.querySelector('span[aria-hidden]')?.textContent || '').trim().toLowerCase(), nom: (e.querySelector('.cache')?.textContent || '').trim(), dedans: r.right <= c.right + 0.5 && r.left >= c.left - 0.5, seule: past.length === 1, memeLigne: past.length === 1 && milieu >= past[0].top && milieu <= past[0].bottom, larg: Math.round(r.width) }; }));
      if (puce.some((x) => x.texte !== 'préco.' || x.nom !== 'Précommandé' || !x.dedans)) signaler(`${taille} ${theme} · À venir · héros`, `puce « précommandé » : ${puce.map((x) => `${x.texte}/${x.nom}${x.dedans ? '' : ' (déborde de la carte)'}`).join(', ')} (attendu : « préco. », nom « Précommandé », dans la carte)`, []);
      // Largeur : la tête d'une carte fait environ 190 px à 412 px et « Xbox Series » en prend 80 ; au-delà de 100 px la puce passe dessous (constat d'Antoni : 120 px).
      if (echelle === 1 && puce.some((x) => x.larg > 100)) signaler(`${taille} ${theme} · À venir · héros`, `puce « préco. » de ${Math.max(...puce.map((x) => x.larg))} px (au plus 100 px pour tenir à côté de la pastille d'une console longue)`, []);
      if (echelle === 1 && largeur >= 412 && puce.some((x) => x.seule && !x.memeLigne)) signaler(`${taille} ${theme} · À venir · héros`, `puce « préco. » sous la pastille de console au lieu d'être à côté (jeu à une seule console, 412 px et plus, largeurs : ${puce.filter((x) => x.seule).map((x) => x.larg).join(', ')} px)`, []);
      await logoEntete('À venir · liste');
      await titreEntete('À venir · liste');
      // Héros : feuille d'éphéméride (mois, jour de la semaine, jour du mois ; l'année est absente puisque la sortie est dans l'année en cours)
      // et tuiles du compte à rebours, trois au plus, secondes comprises seulement sous 24 h (Alpha Quest sort dans 12 h).
      await exigerTextes('À venir · héros', '.hero .eph__mois', ['JUIN']);
      await exigerTextes('À venir · héros', '.hero .eph__semaine', ['MAR.', 'MER.']);
      await exigerTextes('À venir · héros', '.hero .eph__jour', ['1', '2']);
      await exigerAucun('À venir · héros', '.hero .eph__an');
      await exigerTextes('À venir · liste', '.liste .ligne-jeu .signe', ['REPORTÉ +15 j', 'DATE VAGUE']);
      await exigerTextes('À venir · héros', '.hero .signe', ['REPORTÉ +15 j']);
      await exigerTextes('À venir · héros', '.hero .hero__signe s', ['05/06']);
      await exigerAucun('À venir · héros', '.hero .tuiles__liste > :nth-child(4)');
      await exigerTextes('À venir · héros', '.hero .tuile b', ['11']);
      await exigerTextes('À venir · héros', '.hero .tuile i', ['heures', 'min', 'sec']);
    }],
    // En-tête : « Actualiser » est à gauche de « Ajouter un jeu » (plus dans la barre d'affichage) ; « Game Timer » est un bouton qui remonte la page.
    ['En-tête · actualiser et titre', async () => {
      await mode('Liste')();
      const dansEntete = await page.locator('.entete').getByRole('button', { name: /^Actualiser les dates/ }).count();
      const dansBarre = await page.locator('.barre-vue').getByRole('button', { name: /^Actualiser les dates/ }).count();
      if (dansEntete !== 1 || dansBarre !== 0) signaler(`${taille} ${theme} · en-tête`, `bouton Actualiser : ${dansEntete} dans l'en-tête, ${dansBarre} dans la barre d'affichage (attendu : 1 et 0)`, []);
      const gauche = async (nom) => (await page.locator('.entete').getByRole('button', { name: nom }).first().boundingBox())?.x ?? Infinity;
      if (!((await gauche(/^Actualiser les dates/)) < (await gauche('Ajouter un jeu')))) signaler(`${taille} ${theme} · en-tête`, '« Actualiser » n\'est pas à gauche de « Ajouter un jeu »', []);
      await page.evaluate(() => window.scrollTo(0, 400));
      await page.locator('.entete').getByRole('button', { name: /Game Timer/ }).click();
      try { await page.waitForFunction(() => window.scrollY === 0, null, { timeout: 4000 }); } catch { signaler(`${taille} ${theme} · en-tête`, 'toucher « Game Timer » ne remonte pas la page', []); }
    }],
    // Haut du héros : fond de jaquette presque net DANS la carte, jaquette qui n'en dépasse que d'un peu (14 px, 10 px sur petit écran),
    // titre en bloc tonal plein, plus de trait de couleur en bas de la carte (retiré à la demande d'Antoni). Tout texte du haut a un fond plein :
    // le titre, la ligne du signe de changement de date et les pastilles ne se lisent jamais sur l'image.
    // Billet du héros (feuille C3b, 14/12/2026, mois passé à l'horizontale le 15/12/2026 : le texte vertical se coupait sur le S26 d'Antoni) : le mois est un
    // bandeau horizontal au-dessus du jour, sur toute la largeur de la feuille et sans rognage ; le jour est gros, et sous le jour la semaine
    // et l'année (quand elle s'affiche) tiennent sur UNE ligne. Le billet doit être moins haut qu'avant : 92 px mesurés avec l'ancienne feuille en colonne
    // (à 360, 412 et 900 px). L'année est absente des données de test (horloge de 2027, dates de 2027) : on en greffe une sur une copie de la feuille.
    ['À venir · billet du héros', async () => {
      await mode('Liste')();
      const b = await page.evaluate(() => { const carte = document.querySelector('.hero__carte'); const bil = carte.querySelector('.billet'); const mois = carte.querySelector('.eph__mois');
        const copie = carte.querySelector('.eph').cloneNode(true); const sa = copie.querySelector('.eph__sa'); const an = document.createElement('small'); an.className = 'eph__an'; an.textContent = '2027';
        if (sa) sa.append(an); bil.append(copie); copie.style.position = 'absolute'; copie.style.visibility = 'hidden';
        const s = copie.querySelector('.eph__semaine')?.getBoundingClientRect(); const a = an.getBoundingClientRect(); copie.remove();
        const eph = carte.querySelector('.eph').getBoundingClientRect(); const m = mois.getBoundingClientRect(); const j = carte.querySelector('.eph__jour').getBoundingClientRect();
        return { haut: Math.round(bil.getBoundingClientRect().height), horizontal: getComputedStyle(mois).writingMode.startsWith('horizontal'), auDessus: m.bottom <= j.top + 1,
          pleineLargeur: m.width >= eph.width - 6, coupe: mois.scrollWidth > mois.clientWidth + 1 || mois.scrollHeight > mois.clientHeight + 1, uneLigne: !!s && !!sa && Math.abs(a.top - s.top) < 4 }; });
      const ou = `${taille} ${theme} · billet du héros`;
      if (!b.horizontal || !b.auDessus) signaler(ou, 'le mois de la feuille n\'est pas un bandeau horizontal au-dessus du jour', []);
      if (!b.pleineLargeur) signaler(ou, 'le bandeau du mois ne couvre pas la largeur de la feuille', []);
      if (b.coupe) signaler(ou, 'le mois de la feuille est coupé', []);
      if (!b.uneLigne) signaler(ou, "la semaine et l'année ne tiennent pas sur une seule ligne sous le jour", []);
      if (echelle === 1 && largeur >= 360 && b.haut >= 92) signaler(ou, `billet de ${b.haut} px de haut (moins de 92 px attendus : c'était 92 px avec la feuille en colonne)`, []);
    }],
    // Barre d'affichage : les quatre icônes et le filtre sont toujours visibles, sans bouton de repli, et tiennent sur UNE ligne dès 360 px (la liste y mesure
    // 294 px, il en faut 248 : quatre icônes de 48 px, le filtre de 48 px, un écart de 8 px). À 206 px, ou à texte 200 %, le filtre passe sous les icônes exprès.
    ['À venir · barre d\'affichage', async () => {
      await fermerTout(); await navBouton('À venir').click();
      const m = await page.evaluate(() => { const r = (e) => { const b = e.getBoundingClientRect(); return { haut: b.top, bas: b.bottom, visible: b.width > 0 && b.height > 0 }; };
        const seg = document.querySelector('#choix-affichage'); const fil = document.querySelector('.bouton--filtres');
        return { seg: seg && r(seg), fil: fil && r(fil), repli: document.querySelectorAll('.bouton--bascule, button[aria-controls="choix-affichage"]').length }; });
      const ou = `${taille} ${theme} · barre d'affichage`;
      if (m.repli) signaler(ou, `${m.repli} bouton(s) de repli dans la barre (attendu : aucun)`, []);
      if (!m.seg || !m.seg.visible) signaler(ou, 'les icônes d\'affichage ne sont pas visibles sans rien toucher', []);
      else if (m.fil && echelle === 1 && largeur >= 360 && !(m.seg.haut < m.fil.bas && m.fil.haut < m.seg.bas)) signaler(ou, 'les icônes d\'affichage et le bouton Filtres ne sont pas sur la même ligne', []);
    }],
    // Police des titres de jeu : la même (celle du texte) dans la liste, le héros, la barre du héros et la fiche ; le mono reste pour les chiffres et les
    // en-têtes de section (audit de design du 15/12/2026, point 4).
    ['Titres de jeu · même police', async () => {
      await mode('Liste')(); await page.evaluate(() => window.scrollTo(0, 0));
      const police = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return e ? getComputedStyle(e).fontFamily : null; }, sel);
      const liste = await police('.ligne-jeu__titre'); const hero = await police('.hero__titre');
      await page.evaluate(() => window.scrollTo(0, 700)); try { await page.waitForSelector('.barre-heros__titre', { timeout: 4000 }); } catch { /* signalé par l'étape de la barre */ }
      const barre = await police('.barre-heros__titre');
      await page.evaluate(() => window.scrollTo(0, 0)); await page.locator('.ligne-jeu__titre').first().click(); await page.waitForSelector('#t-fiche');
      const fiche = await police('#t-fiche');
      const ou = `${taille} ${theme} · titres de jeu`;
      if (!liste) signaler(ou, 'aucun titre de ligne de liste trouvé', []);
      else for (const [nom, f] of [['héros', hero], ['barre du héros', barre], ['fiche', fiche]]) if (f !== liste) signaler(ou, `le titre du ${nom} est en « ${f} » (attendu, comme la liste : « ${liste} »)`, []);
      await fermerTout();
    }],
    ['À venir · haut du héros', async () => {
      await mode('Liste')();
      await page.evaluate(() => window.scrollTo(0, 0));
      const h = await page.evaluate(() => { const carte = document.querySelector('.hero__carte'); const jaq = carte.querySelector('.jaquette'); const cr = carte.getBoundingClientRect(); const jr = jaq.getBoundingClientRect();
        const alpha = (e) => { const m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g) ?? []; return m.length === 4 ? Number(m[3]) : (m.length === 3 ? 1 : 0); };
        const rem = document.querySelector('.hero').clientWidth / parseFloat(getComputedStyle(document.documentElement).fontSize); const after = getComputedStyle(carte, '::after');
        const nus = [...document.querySelectorAll('.hero__titre, .hero__signe, .hero__tete .pastille')].filter((e) => alpha(e) < 1).map((e) => e.className.split(' ')[0]);
        const titre = carte.querySelector('.hero__titre');
        return { depasse: Math.round(cr.top + parseFloat(getComputedStyle(carte).borderTopWidth) - jr.top), // depuis le bord intérieur de la carte : c'est là que se mesure `top: -var(--depasse)`
           large: rem >= 20, visible: getComputedStyle(jaq).display !== 'none', fond: !!carte.querySelector('.hero__fond'), trait: after.content !== 'none' && after.display !== 'none', nus: [...new Set(nus)], rayon: parseFloat(getComputedStyle(titre).borderTopLeftRadius) }; });
      const ou = `${taille} ${theme} · haut du héros`;
      const attendu = h.large ? 14 : 10;
      // Sous 20 rem la jaquette est masquée (display: none) pour laisser la place au texte : rien à mesurer, son rectangle est vide.
      if (h.visible && h.depasse !== attendu) signaler(ou, `la jaquette dépasse de ${h.depasse} px (attendu : ${attendu} px)`, []);
      if (!h.fond) signaler(ou, 'pas de fond de jaquette dans la carte', []);
      if (h.trait) signaler(ou, 'le trait de couleur en bas de la carte est encore là (à retirer)', []);
      if (h.nus.length || h.rayon < 12) signaler(ou, `texte(s) posé(s) sur l'image sans fond plein : ${h.nus.join(', ') || 'aucun'} ; rayon du titre ${h.rayon} px (attendu : 12 px au moins)`, []);
    }],
    // Barre du héros, collée sous l'en-tête quand le héros sort de l'écran : mini-héros (fond de jaquette presque net, petite jaquette, titre en bloc
    // tonal, compte à rebours en puce). Titre et puce ont un fond plein (lisibles sur n'importe quelle jaquette) ; le compteur n'est jamais rogné ;
    // sous 22 rem de large le titre disparaît (le compteur reste, il est le plus utile).
    ['À venir · barre du héros', async () => {
      await mode('Liste')();
      await page.evaluate(() => window.scrollTo(0, 700));
      try { await page.waitForSelector('.barre-heros', { timeout: 4000 }); } catch { signaler(`${taille} ${theme} · barre du héros`, "la barre n'apparaît pas quand le héros sort de l'écran", []); return; }
      const b = await page.evaluate(() => { const bar = document.querySelector('.barre-heros'); const r = bar.getBoundingClientRect(); const t = bar.querySelector('.barre-heros__titre'); const c = bar.querySelector('.compteur'); const puce = bar.querySelector('.barre-heros__puce');
        const alpha = (e) => { const m = e ? (getComputedStyle(e).backgroundColor.match(/[\d.]+/g) ?? []) : []; return m.length === 4 ? Number(m[3]) : (m.length === 3 ? 1 : 0); };
        const ent = document.querySelector('.entete'); const st = getComputedStyle(ent); const rem = (ent.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight)) / parseFloat(getComputedStyle(document.documentElement).fontSize); // la requête de conteneur compte la largeur du contenu, marges déduites
        return { haut: Math.round(r.height), fond: !!bar.querySelector('.barre-heros__fond'), mini: !!bar.querySelector('.barre-heros__mini'), rem,
          titre: !!t && t.getClientRects().length > 0, titreAlpha: alpha(t), titreRayon: t ? parseFloat(getComputedStyle(t).borderTopLeftRadius) : 0, puceAlpha: alpha(puce),
          coupe: !c || c.getBoundingClientRect().right > r.right - 8 || c.scrollWidth > c.clientWidth }; });
      const ou = `${taille} ${theme} · barre du héros`;
      if (b.haut < 60) signaler(ou, `barre de ${b.haut} px de haut (au moins 60 px attendus : jaquette et blocs)`, []);
      if (!b.fond || !b.mini) signaler(ou, `${b.fond ? '' : 'pas de fond de jaquette'}${!b.fond && !b.mini ? ' ni ' : ''}${b.mini ? '' : 'pas de petite jaquette'} (attendus : les deux)`, []);
      if (b.titre !== (b.rem >= 22)) signaler(ou, `titre ${b.titre ? 'visible' : 'masqué'} pour un en-tête de ${b.rem.toFixed(1)} rem de contenu (attendu : visible dès 22 rem, masqué en dessous)`, []);
      if (b.titre && (b.titreAlpha < 1 || b.titreRayon < 12)) signaler(ou, `titre sans bloc tonal plein (opacité ${b.titreAlpha}, rayon ${b.titreRayon} px ; attendus : 1 et 12 px au moins)`, []);
      if (b.puceAlpha < 1) signaler(ou, `compte à rebours sans puce pleine (opacité ${b.puceAlpha})`, []);
      if (b.coupe) signaler(ou, 'le compte à rebours est rogné ou dépasse le bord de la barre', []);
    }],
    ['À venir · grille', async () => {
      await mode('Grille 2')();
      await exigerTextes('À venir · grille', '.grille__bandeau b', ['J-1', 'J-27', 'J-72', 'JOUR J', 'Septembre 2027', 'T4 2027', '2028', 'TBD']);
      await exigerAuMoins('À venir · grille', '.grille__sortie .compteur');
      await fondsPaliers('À venir · grille', '.grille__bandeau[class*="palier--"]');
      await marquesPre('À venir · grille', '.grille__carte', '.grille__titre', '.pre-rond');
      await iconesPre('À venir · grille', '.grille__carte .pre-rond', 28, true);
      await grillePre('À venir · grille');
      await exigerTextes('À venir · grille', '.grille__signe', ['+15 j', 'vague']);
    }],
    // Repères de période de la liste « À venir » triée par date (horloge du 1/6/2027) : un titre h3 par groupe, avec le nombre de jeux. Aucun dans la grille.
    ['À venir · repères de période', async () => {
      await mode('Liste')();
      const trouves = await page.evaluate(() => [...document.querySelectorAll('.periode h3')].map((h) => [h.firstChild.textContent.trim(), h.querySelector('b')?.textContent.trim()]));
      const attendu = [["Aujourd'hui", '1'], ['Cette semaine', '1'], ['Juin 2027', '2'], ['Juillet 2027', '1'], ['Août 2027', '2'], ['Septembre 2027', '1'], ['T4 2027', '1'], ['2028', '1'], ['Date à préciser', '1']]; // Septembre, T4 et 2028 : les dates vagues de Delta (mois), Echo (trimestre) et Foxtrot (année) se rangent à la fin de leur période ; Juillet : India Hors Machines (PS5, 1/7), listé avec la mention « hors de tes machines »
      if (JSON.stringify(trouves) !== JSON.stringify(attendu)) signaler(`${taille} ${theme} · repères de période`, `repères ${JSON.stringify(trouves)} (attendus : ${JSON.stringify(attendu)})`, []);
      await mode('Grille 2')();
      await exigerAucun('À venir · repères de période', '.periode');
    }],
    // Grille à 3 colonnes : 3 colonnes sur téléphone, 4 quand le rail est là (900 px), et seulement 2 quand la liste n'a pas la place (206 px, ou texte à 200 %).
    ['À venir · grille 3', async () => {
      await mode('Grille 3')();
      const n = await page.evaluate(() => getComputedStyle(document.querySelector('ul.grille')).gridTemplateColumns.split(' ').length);
      const attendu = largeur >= 900 ? 4 : echelle === 1 && largeur >= 360 ? 3 : 2;
      if (n !== attendu) signaler(`${taille} ${theme} · grille 3`, `${n} colonne(s) (attendu : ${attendu})`, []);
      await exigerTextes('À venir · grille 3', '.grille__bandeau b', ['J-1', 'J-27', 'J-72', 'JOUR J', 'Septembre 2027', 'T4 2027', '2028', 'TBD']);
      await marquesPre('À venir · grille 3', '.grille__carte', '.grille__titre', '.pre-rond');
      await iconesPre('À venir · grille 3', '.grille__carte .pre-rond', 28, true);
      await grillePre('À venir · grille 3');
      // Grille aérée (audit de design du 15/12/2026, point 7) : jamais de secondes (« 11 h 59 min 56 s » se coupait sur deux lignes), et un titre long
      // se limite à deux lignes. Le titre long est greffé sur la première carte : la liste de test n'en a pas.
      const g = await page.evaluate(() => { const t = document.querySelector('.grille--3 .grille__titre'); t.textContent = 'Tomb Raider: Legacy of Atlantis, édition complète du réalisateur';
        const lignes = Math.round(t.getBoundingClientRect().height / parseFloat(getComputedStyle(t).lineHeight));
        return { secondes: [...document.querySelectorAll('.grille--3 .compteur')].map((c) => c.textContent).filter((x) => / s$/.test(x)), lignes }; });
      const ou = `${taille} ${theme} · grille 3`;
      if (g.secondes.length) signaler(ou, `secondes dans la grille 3 : ${g.secondes.join(', ')} (attendu : aucune)`, []);
      if (g.lignes > 2) signaler(ou, `un titre long prend ${g.lignes} lignes (attendu : 2 au plus)`, []);
    }],
    // Fiche d'un jeu reporté : le bandeau dit tout, la ligne de la console concernée montre l'ancienne date barrée et l'écart.
    ['Fiche · report', async () => { await fermerTout(); await mode('Liste')(); await page.locator('.jeux').getByRole('button', { name: /Bravo Racing/ }).first().click(); await page.getByRole('tab', { name: 'Sorties' }).click();
      await exigerTextes('Fiche · report', '.fiche .bandeau-report b', ['Reporté de 15 jours']);
      await exigerTextes('Fiche · report', '.fiche .sorties .signe', ['+15 j']);
      // textContent et non innerText : le mot « ancienne date » est masqué à l'œil (classe .cache), innerText le met sur une autre ligne.
      const barrees = (await page.locator('.fiche .sorties s').allTextContents()).map((t) => t.replace(/\s+/g, ' ').trim());
      if (!barrees.includes('ancienne date 05/06')) signaler(`${taille} ${theme} · Fiche · report`, `« ancienne date 05/06 » absent de .fiche .sorties s (trouvé : ${barrees.join(', ') || 'rien'})`, []);
      await fermerTout(); }],
    // Le mode « Console » a été retiré le 26/12/2026 (le filtre de console de la feuille Filtres fait le même travail) : trois affichages dans « À venir ».
    ['À venir · affichages', async () => { await fermerTout(); await navBouton('À venir').click(); const proposes = await nomsAffichage();
      if (proposes.join('|') !== 'Liste|Grille 2|Grille 3') signaler(`${taille} ${theme} · affichage`, `boutons proposés : ${proposes.join(', ')} (attendus : Liste, Grille 2, Grille 3)`, []);
      await exigerAucun('À venir · affichages', '.par-console'); await mode('Liste')(); }],
    // Filtre Switch 2 sur un jeu dont l'achat est prévu sur la Xbox : la date Switch 2 s'affiche (jamais « Aucune sortie annoncée »), un panier teinté
    // dit où il sera acheté, et la carte garde sa hauteur avec ou sans ce repère (constat d'Antoni le 26/12/2026).
    ['Filtre Switch 2 · achat prévu ailleurs', async () => {
      await fermerTout(); await mode('Liste')(); await page.getByRole('button', { name: /^Filtres/ }).click();
      await page.locator('.filtres').getByRole('button', { name: 'Switch 2', exact: true }).click(); await fermerTout();
      const ou = `${taille} ${theme} · filtre Switch 2`;
      const mesure = (sel, repere) => page.evaluate(([sel, repere]) => {
        const rgb = (c) => { const n = c.match(/-?[\d.]+/g).map(Number); return c.startsWith('color(') ? n.slice(0, 3).map((v) => v * 255) : n.slice(0, 3); };
        const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
        const carte = [...document.querySelectorAll(sel)].find((c) => c.textContent.includes('Mike Achat') || (c.getAttribute('aria-label') || '').includes('Mike Achat'));
        if (!carte) return { absente: true };
        const marques = [...carte.querySelectorAll(repere)];
        const m = marques[0], r = (e) => e.getBoundingClientRect();
        const avec = r(carte).height; if (m) m.style.display = 'none'; const sans = r(carte).height; if (m) m.style.display = '';
        const fond = m ? [31, 31, 31] : null; // disque sombre (--voile-plein) sur une image au pire claire
        const icone = m ? rgb(getComputedStyle(m).color) : null;
        const jaq = carte.querySelector('.grille__jaquette');
        const croise = (e) => { if (!m || !e) return false; const a = r(m), b = r(e); return b.width > 0 && a.width > 0 && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; };
        return { n: marques.length, visible: m ? r(m).width > 0 : false, taille: m ? Math.round(r(m).width) : 0, avec, sans, texte: carte.textContent, nom: carte.getAttribute('aria-label') || carte.querySelector('[aria-label]')?.getAttribute('aria-label') || '', role: m?.getAttribute('role') || '', cache: m?.getAttribute('aria-hidden') === 'true', contraste: m ? ratio(icone, fond) : 0, largeur: jaq ? r(jaq).width : 0, jaquette: (carte.querySelector('.jaquette') ? r(carte.querySelector('.jaquette')).width : 0) > 0, rem: parseFloat(getComputedStyle(document.documentElement).fontSize), pastilles: [...carte.querySelectorAll('.grille__pastilles .pastille, .grille__bandeau, .pre-rond, .ligne__pastilles .pastille, .ligne-jeu__titre, .ligne-jeu__jalon')].some(croise) };
      }, [sel, repere]);
      const l = await mesure('.ligne-jeu', '.achat');
      if (l.absente) signaler(ou, 'carte « Mike Achat » absente de la liste filtrée', []);
      else {
        if (l.n !== 1) signaler(ou, `liste : ${l.n} repère(s) d'achat prévu (1 attendu)`, []);
        if (/Aucune sortie/.test(l.texte)) signaler(ou, 'liste : « Aucune sortie annoncée » alors que le jeu sort sur Switch 2', []);
        if (!/14\/09/.test(l.texte)) signaler(ou, `liste : la date Switch 2 (14/09) manque : ${l.texte.replace(/\s+/g, ' ').slice(0, 80)}`, []);
        if (Math.abs(l.avec - l.sans) > 0.5) signaler(ou, `liste : le repère d'achat change la hauteur de la carte (${l.sans} px sans, ${l.avec} px avec)`, []);
        if (l.role !== 'img') signaler(ou, 'liste : le repère d\'achat prévu n\'a pas de nom accessible (role img attendu)', []);
        // Sous 20 rem la jaquette de la liste est masquée (déjà le cas avant), le repère avec elle : seulement là il peut être invisible.
        if (l.jaquette && l.taille < 22) signaler(ou, `liste : repère d'achat prévu de ${l.taille} px (22 px au moins attendus)`, []);
        if (l.pastilles) signaler(ou, 'liste : le repère d\'achat recouvre autre chose que la jaquette', []);
        if (l.jaquette && l.contraste < 3) signaler(ou, `liste : repère d'achat prévu à ${l.contraste.toFixed(1)}:1 contre le fond (3:1 au moins attendus)`, []);
      }
      if ((await page.locator('.ligne-jeu .achat').count()) !== 1) signaler(ou, 'liste : le repère d\'achat doit n\'exister que sur le jeu à achat prévu ailleurs', []);
      for (const [m, nom, dense] of [['Grille 2', 'grille 2', false], ['Grille 3', 'grille 3', true]]) {
        await mode(m)();
        const g = await mesure('.grille__carte', '.achat');
        if (g.absente) { signaler(`${ou} · ${nom}`, 'carte « Mike Achat » absente de la grille filtrée', []); continue; }
        if (g.n !== 1) signaler(`${ou} · ${nom}`, `${g.n} repère(s) d'achat prévu (1 attendu)`, []);
        if (Math.abs(g.avec - g.sans) > 0.5) signaler(`${ou} · ${nom}`, `le repère d'achat change la hauteur de la carte (${g.sans} px sans, ${g.avec} px avec)`, []);
        if (!/achat prévu sur Xbox Series/.test(g.nom)) signaler(`${ou} · ${nom}`, `nom de la carte sans « achat prévu sur Xbox Series » : ${g.nom}`, []);
        if (!g.cache) signaler(`${ou} · ${nom}`, 'repère d\'achat décoratif attendu (aria-hidden) : son nom est celui de la carte', []);
        // Masqué seulement sous 5 rem de jaquette, comme l'icône « précommandé » ; au-dessus il se voit, sans recouvrir pastilles ni bandeau.
        if (!g.visible && g.largeur > 5 * g.rem) signaler(`${ou} · ${nom}`, `repère d'achat masqué sur une jaquette de ${Math.round(g.largeur)} px (plus de 5 rem)`, []);
        if (g.visible && g.pastilles) signaler(`${ou} · ${nom}`, 'le repère d\'achat recouvre une pastille, le bandeau ou l\'icône « précommandé »', []);
        if (g.visible && g.contraste < 3) signaler(`${ou} · ${nom}`, `repère d'achat à ${g.contraste.toFixed(1)}:1 contre son disque (3:1 au moins attendus)`, []);
        if (g.visible && g.taille < 24) signaler(`${ou} · ${nom}`, `repère d'achat de ${g.taille} px (24 px au moins attendus)`, []);
        void dense;
      }
      // Retour à l'état de départ : plus de filtre, liste.
      await mode('Liste')(); await page.getByRole('button', { name: /^Filtres/ }).click();
      await page.locator('.filtres').getByRole('button', { name: 'Toutes', exact: true }).click(); await fermerTout();
    }],
    // Troisième carte du héros : sa hauteur diffère de la première, la piste doit la suivre.
    ['À venir · héros, 3e carte', async () => { await mode('Liste')(); const suivante = page.getByRole('button', { name: /^Sortie suivante/ }); await suivante.click(); await page.waitForTimeout(500); await suivante.click(); await page.waitForTimeout(500); }],
    ['Filtres', async () => { await fermerTout(); await mode('Liste')(); await page.getByRole('button', { name: /^Filtres/ }).click(); }],
    // Une fenêtre ouverte (ici Filtres) fige la page derrière : sans cela, un glissement dans la fenêtre faisait défiler la liste en
    // arrière-plan. On vérifie le verrou (`overflow` de <html>) et, si la page est assez haute pour défiler, qu'une molette sur la
    // fenêtre ne la déplace pas ; puis, fenêtre fermée, que la page redevient libre.
    ['Fenêtre ouverte · page figée', async () => {
      const m = await page.evaluate(() => ({ overflow: getComputedStyle(document.documentElement).overflowY, defile: document.documentElement.scrollHeight > window.innerHeight + 60 }));
      const ou = `${taille} ${theme} · Fenêtre ouverte · page figée`;
      if (m.overflow !== 'hidden') signaler(ou, `<html> en overflow-y ${m.overflow} avec une fenêtre ouverte (attendu : hidden, la page derrière ne doit pas défiler)`, []);
      if (m.defile) {
        const avant = await page.evaluate(() => window.scrollY);
        await page.mouse.move(Math.round(page.viewportSize().width / 2), Math.round(page.viewportSize().height - 40));
        await page.mouse.wheel(0, 400); await page.waitForTimeout(250);
        const apres = await page.evaluate(() => window.scrollY);
        if (apres !== avant) signaler(ou, `la page derrière a défilé de ${apres - avant} px sous la molette (fenêtre ouverte)`, []);
      }
    }],
    ['Fenêtre fermée · page libre', async () => {
      await fermerTout();
      const o = await page.evaluate(() => getComputedStyle(document.documentElement).overflowY);
      if (o === 'hidden') signaler(`${taille} ${theme} · Fenêtre fermée · page libre`, '<html> reste en overflow-y hidden après la fermeture de la fenêtre (la page ne défilerait plus)', []);
      await page.getByRole('button', { name: /^Filtres/ }).click();
    }],
    // Feuille « Ajouter un jeu » : le titre est AU-DESSUS des onglets « Chercher / À la main » (comme dans les autres feuilles), pas dessous.
    ['Recherche', async () => {
      await fermerTout(); await page.getByRole('button', { name: 'Ajouter un jeu' }).click();
      const o = await page.evaluate(() => { const t = document.querySelector('dialog[open] #t-recherche'); const s = document.querySelector('dialog[open] [role=radiogroup]');
        return t && s ? { titreAvant: t.getBoundingClientRect().bottom <= s.getBoundingClientRect().top + 1 } : null; });
      if (!o) signaler(`${taille} ${theme} · Recherche`, 'le titre ou les onglets de la feuille « Ajouter un jeu » sont introuvables', []);
      else if (!o.titreAvant) signaler(`${taille} ${theme} · Recherche`, 'le titre « Ajouter un jeu » est sous les onglets « Chercher / À la main » (attendu : au-dessus)', []);
    }],
    ['Recherche · à la main', async () => { await page.getByRole('radio', { name: 'À la main', exact: true }).click(); }],
    ['Fiche d\'un jeu', async () => { await fermerTout(); await mode('Liste')(); await page.locator('.hero__titre').first().click(); }],
    // Un libellé d'onglet tient sur une ligne (« À propos » ne se coupe plus en « pro-po-s » à 206 px ou à texte 200 %).
    ['Fiche · à propos', async () => { await page.getByRole('tab', { name: 'À propos' }).click();
      const hauteurs = await page.locator('.onglet').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)));
      // Affiche : jaquette de 128 px (168 px jusqu'au 15/12/2026 : l'en-tête mangeait la moitié de l'écran) et fond flou quand la fiche mesure au moins 16 rem de large (écran de 800 px de haut ici, au-dessus du
      // seuil de 650 px), jaquette compacte de 64 px sinon (206 px, ou texte à 200 %) ; avec l'affiche, 200 px de contenu au moins.
      const aff = await page.evaluate(() => ({ jaquette: Math.round(document.querySelector('.fiche__tete .jaquette').getBoundingClientRect().width), fond: document.querySelector('.fiche__fond') ? getComputedStyle(document.querySelector('.fiche__fond')).display : 'absent',
        rem: document.querySelector('.fiche').getBoundingClientRect().width / parseFloat(getComputedStyle(document.documentElement).fontSize), libre: Math.round(innerHeight - 16 - (document.getElementById('panneau-apropos').getBoundingClientRect().top - document.querySelector('.fiche').getBoundingClientRect().top) - 16) }));
      const large = aff.rem >= 16;
      if (aff.jaquette !== (large ? 128 : 64) || aff.fond !== (large ? 'block' : 'none')) signaler(`${taille} ${theme} · affiche`, `jaquette de ${aff.jaquette} px et fond « ${aff.fond} » pour une fiche de ${aff.rem.toFixed(1)} rem (attendu : ${large ? '128 px et block' : '64 px et none'})`, []);
      // Place libre pour le contenu : écran moins 16 px de marge, moins tout ce qui est au-dessus du panneau, moins 16 px de marge basse (la hauteur du panneau lui-même ne dit rien : elle suit son texte).
      // Titre et compte à rebours dans des blocs tonals : sur un fond presque net, du texte posé directement sur l'image se lit mal. Chaque
      // texte de l'en-tête (titre, ligne du compte à rebours, notes) a donc un fond plein (opacité 1) ; le contraste du texte sur ce fond
      // est mesuré par le contrôle de contraste général.
      if (large) {
        const nus = await page.evaluate(() => [...document.querySelectorAll('.fiche__titre h2, .fiche__titre p')].filter((e) => e.getClientRects().length).map((e) => { const m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g) ?? []; const a = m.length === 4 ? Number(m[3]) : (m.length === 3 ? 1 : 0); return { texte: e.textContent.trim().slice(0, 24), alpha: a }; }).filter((x) => x.alpha < 1));
        if (nus.length) signaler(`${taille} ${theme} · affiche`, `${nus.length} texte(s) de l'en-tête sans fond plein, posé(s) sur l'image : ${nus.map((x) => `« ${x.texte} »`).join(', ')}`, []);
      }
      if (large && aff.libre < 200) signaler(`${taille} ${theme} · affiche`, `le contenu de la fiche ne garde que ${aff.libre} px de haut (au moins 200 px attendus)`, []);
      if (hauteurs.some((h) => h > 64)) signaler(`${taille} ${theme} · onglets`, `un libellé d'onglet passe sur plusieurs lignes (hauteurs : ${hauteurs.join(', ')} px)`, []);
      // Lien du trailer : une recherche YouTube du titre, dans un nouvel onglet, sans référent, d'au moins 48 px de haut, visible dans « À propos ».
      const trailer = await page.getByRole('link', { name: /Voir le trailer/ }).evaluateAll((els) => els.map((e) => ({ href: e.href, cible: e.target, rel: e.rel, haut: Math.round(e.getBoundingClientRect().height), visible: e.getClientRects().length > 0 })));
      if (trailer.length !== 1) signaler(`${taille} ${theme} · trailer`, `${trailer.length} lien « Voir le trailer » dans la fiche (attendu : 1)`, []);
      else {
        const t = trailer[0];
        const titreFiche = (await page.locator('#t-fiche').innerText()).trim();
        if (t.href !== `https://www.youtube.com/results?search_query=${encodeURIComponent(`${titreFiche} official game trailer`)}` || t.cible !== '_blank' || !/noopener/.test(t.rel) || !/noreferrer/.test(t.rel)) signaler(`${taille} ${theme} · trailer`, `adresse ${t.href}, cible ${t.cible}, rel « ${t.rel} » (attendu : recherche YouTube du titre « ${titreFiche} », _blank, noopener noreferrer)`, []);
        if (!t.visible || t.haut < 48) signaler(`${taille} ${theme} · trailer`, `lien ${t.visible ? `de ${t.haut} px de haut` : 'masqué'} (au moins 48 px attendus)`, []);
      }
      // Barre d'onglets en segments, comme les choix d'affichage : une commande découpée au bord arrondi (12 px), l'onglet actif plein
      // à la couleur d'accent et non un simple trait, 48 px de haut au moins.
      const barre = await page.evaluate(() => { const cs = getComputedStyle(document.querySelector('.onglets')); const actif = document.querySelector('.onglet[aria-selected="true"]'); const autre = document.querySelector('.onglet[aria-selected="false"]');
        return { rayon: parseFloat(cs.borderTopLeftRadius), bord: parseFloat(cs.borderTopWidth), fondActif: getComputedStyle(actif).backgroundColor, fondAutre: getComputedStyle(autre).backgroundColor, traitBas: parseFloat(getComputedStyle(actif).borderBottomWidth), haut: Math.round(actif.getBoundingClientRect().height) }; });
      if (barre.rayon < 12 || barre.bord < 1 || barre.fondActif === barre.fondAutre || barre.traitBas > 0 || barre.haut < 48) signaler(`${taille} ${theme} · onglets`, `barre non segmentée (rayon ${barre.rayon} px, bord ${barre.bord} px, trait bas ${barre.traitBas} px, fond actif ${barre.fondActif} contre ${barre.fondAutre}, ${barre.haut} px de haut ; attendus : rayon 12 px au moins, bord, pas de trait bas, fond différent, 48 px au moins)`, []);
    }],
    // « Gérer » : Modifier pleine largeur, puis « Supprimer ce jeu » seul dans un cadre « Zone dangereuse » (on ne le touche pas par erreur).
    ['Fiche · gérer', async () => { await page.getByRole('tab', { name: 'Gérer' }).click();
      const g = await page.evaluate(() => { const z = document.querySelector('#panneau-gerer .fiche__danger'); const boutons = [...document.querySelectorAll('#panneau-gerer button')]; const mod = boutons.find((b) => /^Modifier/.test(b.textContent.trim())); const sup = z && [...z.querySelectorAll('button')].find((b) => /^Supprimer/.test(b.textContent.trim()));
        const p = document.getElementById('panneau-gerer').getBoundingClientRect(); return { zone: !!z, titre: z?.querySelector('h3')?.textContent ?? '', sup: !!sup, bord: z ? parseFloat(getComputedStyle(z).borderTopWidth) : 0, large: mod ? mod.getBoundingClientRect().width / p.width : 0, hauts: [mod, sup].map((b) => (b ? Math.round(b.getBoundingClientRect().height) : 0)) }; });
      if (!g.zone || g.titre !== 'Zone dangereuse' || !g.sup || g.bord < 1) signaler(`${taille} ${theme} · gérer`, `zone dangereuse ${g.zone ? `titrée « ${g.titre} », bouton Supprimer ${g.sup ? 'dedans' : 'absent'}, bord ${g.bord} px` : 'absente'} (attendus : cadre encadré, titre « Zone dangereuse », Supprimer dedans)`, []);
      if (g.large < 0.9 || g.hauts.some((h) => h < 48)) signaler(`${taille} ${theme} · gérer`, `Modifier à ${Math.round(g.large * 100)} % de la largeur, boutons de ${g.hauts.join(' et ')} px de haut (attendus : 90 % au moins, 48 px au moins)`, []);
      await debordeDuPanneau('gérer · débordement');
      // « Supprimer ce jeu » ne se coupe pas au milieu d'un mot (206 px, texte à 200 %) : chaque mot reste sur une seule ligne (une `Range`
      // par mot, plus d'un rectangle = le mot est coupé). Le bouton déborder de son cadre serait invisible : la marge intérieure l'absorbe.
      const coupes = await page.evaluate(() => { const b = document.querySelector('#panneau-gerer .fiche__danger button'); const t = [...b.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()); const l = []; let i = 0;
        for (const mot of t.textContent.split(/(\s+)/)) { if (mot.trim()) { const r = document.createRange(); r.setStart(t, i); r.setEnd(t, i + mot.length); if (r.getClientRects().length > 1) l.push(mot); } i += mot.length; } return l; });
      if (coupes.length) signaler(`${taille} ${theme} · gérer`, `mot(s) du bouton « Supprimer ce jeu » coupé(s) en milieu de mot : ${coupes.join(', ')}`, []); }],
    // Console d'achat prévue : la fiche s'ouvre sur « À propos » (le jeu a une description), le choix est dans « Sorties », en
    // premier, avec « Aucune » ; choisir une console l'explique, « Aucune » la retire (les étapes suivantes retrouvent le jeu intact).
    ['Fiche · sorties', async () => { await fermerTout(); await mode('Liste')(); await page.locator('.jeux').getByRole('button', { name: /Alpha Quest/ }).first().click();
      // « À propos » d'Alpha Quest (le seul jeu de la vérification avec une fiche) : les infos en cartes (Développeur, Éditeur, Modes, Série), puis le trailer pleine largeur, puis la source tout en bas.
      const apropos = await page.evaluate(() => { const cartes = [...document.querySelectorAll('#panneau-apropos .fiche__infos dl > div')]; const lien = document.querySelector('#panneau-apropos a.bouton--lien'); const panneau = document.getElementById('panneau-apropos').getBoundingClientRect(); const source = [...document.querySelectorAll('#panneau-apropos .fiche__infos > .dim')].pop();
        const l = lien.getBoundingClientRect(); const dernier = cartes.length ? cartes[cartes.length - 1].getBoundingClientRect() : null;
        return { cartes: cartes.length, bord: cartes.length ? parseFloat(getComputedStyle(cartes[0]).borderTopWidth) : 0, large: l.width / panneau.width, apresCartes: dernier ? l.top >= dernier.bottom - 1 : false, sourceApres: source ? source.getBoundingClientRect().top >= l.bottom - 1 : false }; });
      if (apropos.cartes < 2 || apropos.bord < 1) signaler(`${taille} ${theme} · à propos`, `${apropos.cartes} carte(s) d'info avec un bord de ${apropos.bord} px (au moins 2 cartes encadrées attendues)`, []);
      if (apropos.large < 0.9 || !apropos.apresCartes || !apropos.sourceApres) signaler(`${taille} ${theme} · à propos`, `trailer à ${Math.round(apropos.large * 100)} % de la largeur, ${apropos.apresCartes ? 'après' : 'avant'} les cartes, source ${apropos.sourceApres ? 'après' : 'avant'} lui (attendus : au moins 90 %, après les cartes, source en dernier)`, []);
      await debordeDuPanneau('à propos · débordement');
      await page.getByRole('tab', { name: 'Sorties' }).click();
      await debordeDuPanneau('sorties · débordement');
      // Le choix est sur les cartes de dates : une carte par console (PC, Switch 2), puis « Aucune » ; rien n'est choisi au départ.
      const radios = await page.getByRole('radiogroup', { name: 'Console prévue' }).getByRole('radio').evaluateAll((els) => els.map((e) => ({ nom: (e.getAttribute('aria-label') ?? e.textContent).trim(), coche: e.getAttribute('aria-checked'), haut: Math.round(e.getBoundingClientRect().height) })));
      const attendu = ['PC', 'Switch 2', 'Aucune'];
      if (radios.length !== 3 || radios.some((r, i) => !r.nom.startsWith(attendu[i]))) signaler(`${taille} ${theme} · console prévue`, `choix proposés : ${radios.map((r) => r.nom).join(' | ')} (attendus : une carte PC, une carte Switch 2, puis Aucune)`, []);
      else {
        if (radios.some((r) => r.haut < 48)) signaler(`${taille} ${theme} · console prévue`, `choix de ${radios.map((r) => r.haut).join(', ')} px de haut (au moins 48 px attendus)`, []);
        if (radios.map((r) => r.coche).join() !== 'false,false,true') signaler(`${taille} ${theme} · console prévue`, `états cochés : ${radios.map((r) => r.coche).join(', ')} (attendu au départ : seule « Aucune » cochée)`, []);
      } }],
    // En-tête de la fiche : une pastille par console avec sa date (visible quel que soit l'onglet), la console prévue entourée. L'anneau doit se voir sur
    // le panneau dans les deux thèmes (Antoni, 14/12/2026 : en clair un anneau blanc ne se voyait pas) : au moins 3:1 (WCAG 1.4.11) contre le fond.
    ['Fiche · consoles de l\'en-tête', async () => {
      const lire = () => page.evaluate(() => {
        const lum = (c) => { const m = c.match(/[\d.]+/g).map(Number); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
        const rap = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
        const lis = [...document.querySelectorAll('.fiche .fiche__consoles li')]; const fond = getComputedStyle(document.querySelector('.fiche')).backgroundColor;
        return { textes: lis.map((e) => e.textContent.replace(/\s+/g, ' ').trim()), prevues: lis.filter((e) => e.classList.contains('pastille--prevue')).map((e) => { const m = getComputedStyle(e).boxShadow.match(/rgba?\([^)]*\)/g) ?? []; return { texte: e.textContent.trim(), anneau: m.length ? rap(m[m.length - 1], fond) : 0 }; }) };
      });
      const avant = await lire();
      const ou = `${taille} ${theme} · consoles de l'en-tête`;
      if (avant.textes.length !== 2 || !/^PC \d+\/\d+/.test(avant.textes[0] ?? '') || !/^Switch 2 \d+\/\d+/.test(avant.textes[1] ?? '')) signaler(ou, `pastilles de l'en-tête : ${avant.textes.join(' | ') || 'aucune'} (attendu : « PC j/m/a » puis « Switch 2 j/m/a »)`, []);
      if (avant.prevues.length) signaler(ou, `${avant.prevues.length} console(s) entourée(s) alors qu'aucune n'est prévue`, []);
      await page.getByRole('radio', { name: /^Switch 2/ }).click();
      const apres = await lire();
      if (apres.prevues.length !== 1 || !apres.prevues[0].texte.startsWith('Switch 2')) signaler(ou, `consoles entourées après le choix de Switch 2 : ${apres.prevues.map((p) => p.texte).join(' | ') || 'aucune'} (attendu : Switch 2 seule)`, []);
      else if (apres.prevues[0].anneau < 3) signaler(ou, `anneau de la console prévue à ${apres.prevues[0].anneau.toFixed(1)}:1 contre le fond (au moins 3:1 attendus)`, []);
      await page.getByRole('radio', { name: 'Aucune', exact: true }).click();
      // Le clic sur « Aucune » fait défiler le panneau : à 206 px, avec l'en-tête plus haut (puce « précommandé »), une carte à moitié défilée a son rectangle
      // qui déborde de 5 px sous les onglets alors que sa partie coupée n'est pas touchable. L'étape mesure l'en-tête : on remet le panneau en haut, comme à l'ouverture.
      await page.evaluate(() => { document.getElementById('panneau-sorties').scrollTop = 0; });
    }],
    // Précommandé (F1) : une carte à cocher dans « Sorties », sous le choix de console ; cochée, la puce apparaît dans l'en-tête de la fiche, quel que
    // soit l'onglet. Alpha Quest l'est au départ : on le décoche, on vérifie la liste enregistrée, puis on le recoche (les étapes suivantes retrouvent le jeu intact).
    ['Fiche · précommandé', async () => {
      const ou = `${taille} ${theme} · fiche · précommandé`;
      const carte = page.locator('#panneau-sorties').getByRole('switch', { name: 'Précommandé', exact: true });
      if ((await carte.count()) !== 1) { signaler(ou, `${await carte.count()} carte(s) « Précommandé » dans Sorties (attendu : une)`, []); return; }
      const etat = () => page.evaluate(() => ({ coche: document.querySelector('#panneau-sorties [role=switch]')?.getAttribute('aria-checked'), puces: document.querySelectorAll('.fiche__tete .pre-rond[aria-label="Précommandé"]').length,
        haut: Math.round(document.querySelector('#panneau-sorties [role=switch]')?.getBoundingClientRect().height || 0), enregistre: (JSON.parse(localStorage.getItem('gt_v1') || '[]').find((j) => j.titre === 'Alpha Quest') || {}).precommande === true }));
      // La carte doit être atteignable : une fois amenée à l'écran, rien d'autre ne la recouvre (à 200 % l'en-tête de la fiche prenait tout l'écran et les onglets passaient dessus).
      await carte.scrollIntoViewIfNeeded();
      const recouverte = await page.evaluate(() => { const e = document.querySelector('#panneau-sorties [role=switch]'); const r = e.getBoundingClientRect(); const d = document.elementFromPoint(r.left + r.width / 2, Math.min(r.top + r.height / 2, innerHeight - 1)); return d && !e.contains(d) ? `${d.tagName.toLowerCase()}.${String(d.className).split(' ')[0]}` : ''; });
      if (recouverte) signaler(ou, `la carte « Précommandé » est recouverte par ${recouverte} une fois amenée à l'écran`, []);
      const avant = await etat();
      if (avant.coche !== 'true' || avant.puces !== 1 || !avant.enregistre) signaler(ou, `au départ : carte ${avant.coche}, ${avant.puces} puce(s) dans l'en-tête, enregistré ${avant.enregistre} (attendu : true, 1, true)`, []);
      if (avant.haut < 48) signaler(ou, `carte « Précommandé » de ${avant.haut} px de haut (au moins 48 px attendus)`, []);
      // Allumée, la carte prend la couleur de la console d'achat, comme les vignettes : Alpha Quest a deux consoles sans choix, donc gris neutre.
      const teinte = () => page.evaluate(() => { const c = document.querySelector('#panneau-sorties [role=switch]'); return { bord: getComputedStyle(c).outlineColor, icone: getComputedStyle(c.querySelector('svg')).color }; });
      const gris = theme === 'light' ? 'rgb(75, 85, 99)' : 'rgb(138, 148, 163)';
      const t0 = await teinte();
      if (t0.bord !== gris || t0.icone !== gris) signaler(ou, `carte « Précommandé » sans choix : contour ${t0.bord}, icône ${t0.icone} (attendu ${gris})`, []);
      await carte.click();
      const off = await etat();
      if (off.coche !== 'false' || off.puces !== 0 || off.enregistre) signaler(ou, `décochée : carte ${off.coche}, ${off.puces} puce(s), enregistré ${off.enregistre} (attendu : false, 0, false)`, []);
      await carte.click();
      const on = await etat();
      if (on.coche !== 'true' || on.puces !== 1 || !on.enregistre) signaler(ou, `recochée : carte ${on.coche}, ${on.puces} puce(s), enregistré ${on.enregistre} (attendu : true, 1, true)`, []);
      await debordeDuPanneau('précommandé · débordement');
      // Le clic a fait défiler le panneau (surtout à 206 px) : on le remet en haut pour que les étapes suivantes partent du même état qu'avant.
      await page.evaluate(() => { document.getElementById('panneau-sorties').scrollTop = 0; });
    }],
    ['Fiche · console prévue choisie', async () => { await page.getByRole('radio', { name: /^Switch 2/ }).click();
      await page.waitForSelector('.fiche__prevue:has-text("Les cartes montrent seulement la date de cette console.")');
      const rouge = theme === 'light' ? 'rgb(228, 0, 15)' : 'rgb(233, 51, 63)';
      const bord = await page.evaluate(() => getComputedStyle(document.querySelector('#panneau-sorties [role=switch][aria-checked=true]')).outlineColor);
      if (bord !== rouge) signaler(`${taille} ${theme} · fiche · précommandé`, `carte « Précommandé » avec achat Switch 2 : contour ${bord} (attendu ${rouge})`, []);
      const etats = await page.getByRole('radiogroup', { name: 'Console prévue' }).getByRole('radio').evaluateAll((els) => els.map((e) => e.getAttribute('aria-checked')));
      if (etats.join() !== 'false,true,false') signaler(`${taille} ${theme} · console prévue`, `états cochés après le choix de Switch 2 : ${etats.join(', ')} (attendu : false, true, false)`, []); }],
    ['Fiche · console prévue retirée', async () => { await page.getByRole('radio', { name: 'Aucune', exact: true }).click();
      await page.waitForSelector(`.fiche__prevue:has-text("Console d'achat : les cartes n'affichent que sa date")`); await fermerTout(); await page.locator('.hero__titre').first().click(); }],
    // Image en grand : un second dialogue par-dessus la fiche ; Échap le ferme seul et la fiche reste ouverte dessous.
    ['Fiche · image en grand', async () => { await page.getByRole('tab', { name: 'Sorties' }).click(); await page.getByRole('button', { name: 'Agrandir la jaquette' }).click(); await page.waitForSelector('.image-grande[open] img'); }],
    ['Modifier la fiche', async () => { await page.keyboard.press('Escape'); await page.waitForSelector('.image-grande[open]', { state: 'detached' }); await page.getByRole('tab', { name: 'Gérer' }).click(); await page.getByRole('button', { name: 'Modifier', exact: true }).click(); }],
    // « Compléter la fiche » : Wikipédia, RAWG et Jaquette sur une seule ligne dès que le formulaire fait 16 rem ou plus ; en dessous ils s'empilent.
    ['Compléter · trois boutons', async () => {
      await page.getByRole('tab', { name: 'Infos', exact: true }).click();
      const m = await page.evaluate(() => {
        const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
        const f = document.querySelector('.feuille[open] .formulaire');
        const b = [...document.querySelectorAll('.feuille[open] .completer button')].filter((x) => ['Wikipédia', 'RAWG', 'Jaquette'].includes(x.textContent.trim()));
        return { rem: f ? f.getBoundingClientRect().width / rem : 0, noms: b.map((x) => x.textContent.trim()), hauts: b.map((x) => Math.round(x.getBoundingClientRect().top)), rognes: b.filter((x) => x.scrollWidth > x.clientWidth + 1).length };
      });
      const ou = `${taille} ${theme} · Compléter · trois boutons`;
      if (m.noms.length !== 3) signaler(ou, `boutons trouvés : ${m.noms.join(', ') || 'aucun'} (attendu : Wikipédia, RAWG, Jaquette)`, []);
      else {
        const memeLigne = new Set(m.hauts).size === 1;
        if (m.rem >= 16 && !memeLigne) signaler(ou, `les trois boutons ne tiennent pas sur une ligne à ${m.rem.toFixed(1)} rem (hauts : ${m.hauts.join(', ')})`, []);
        if (m.rem < 16 && memeLigne) signaler(ou, `les trois boutons restent côte à côte à ${m.rem.toFixed(1)} rem au lieu de s'empiler`, []);
        if (m.rognes) signaler(ou, `${m.rognes} libellé(s) rogné(s) dans les boutons`, []);
      }
    }],
    ['Compléter · Wikipédia', async () => { await page.getByRole('button', { name: 'Chercher sur Wikipédia' }).click(); await page.waitForSelector('.completer__resultats li'); }],
    ['Compléter · fiche remplie', async () => { await page.locator('.completer__resultats li button').first().click(); await page.waitForSelector('.completer [role=status]:has-text("Fiche remplie")'); }],
    ['Compléter · jaquettes', async () => { await page.getByRole('button', { name: 'Chercher une jaquette' }).click(); await page.waitForSelector('.completer__resultats li'); await page.locator('.completer__resultats li button').first().click(); await page.waitForSelector('.completer__grille'); }],
    // Les jaquettes de SteamGridDB s'ouvrent dans une petite feuille par-dessus le formulaire ; un tap sur une jaquette la choisit et referme la feuille.
    ['Compléter · feuille des jaquettes', async () => {
      const m = await page.evaluate(() => {
        const ouverts = [...document.querySelectorAll('dialog.feuille[open]')];
        const grille = document.querySelector('.completer__grilles');
        const g = grille ? grille.closest('dialog') : null;
        const gauches = [...document.querySelectorAll('.completer__grille')].map((x) => Math.round(x.getBoundingClientRect().left));
        return { ouverts: ouverts.length, grilleDansLaDerniere: !!g && g === ouverts[ouverts.length - 1], colonnes: new Set(gauches).size };
      });
      const ou = `${taille} ${theme} · Compléter · feuille des jaquettes`;
      if (m.ouverts !== 2) signaler(ou, `${m.ouverts} feuille(s) ouverte(s) (attendu : le formulaire et la feuille des jaquettes)`, []);
      if (!m.grilleDansLaDerniere) signaler(ou, 'la grille des jaquettes n\'est pas dans la feuille ouverte par-dessus le formulaire', []);
      if (m.colonnes < 2) signaler(ou, `${m.colonnes} colonne(s) de jaquettes (attendu : 2 au moins)`, []);
    }],
    ['Compléter · jaquette choisie', async () => {
      await page.locator('.completer__grille').first().click();
      await page.waitForFunction(() => document.querySelectorAll('dialog.feuille[open]').length === 1, null, { timeout: 3000 }).catch(() => {});
      const m = await page.evaluate(() => ({ ouverts: document.querySelectorAll('dialog.feuille[open]').length, adresse: document.querySelector('#edition-panneau-infos input[type=url]')?.value ?? '' }));
      const ou = `${taille} ${theme} · Compléter · jaquette choisie`;
      if (m.ouverts !== 1) signaler(ou, `${m.ouverts} feuille(s) ouverte(s) après le choix (attendu : 1, le formulaire)`, []);
      if (!m.adresse.startsWith('https://')) signaler(ou, `adresse de jaquette « ${m.adresse} » après le choix (attendu : une adresse https)`, []);
    }],
    ['Compléter · Échap ferme la feuille seule', async () => {
      await page.getByRole('button', { name: 'Chercher une jaquette' }).click();
      await page.waitForSelector('.completer__resultats li');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
      const ouverts = await page.evaluate(() => document.querySelectorAll('dialog.feuille[open]').length);
      if (ouverts !== 1) signaler(`${taille} ${theme} · Compléter · Échap ferme la feuille seule`, `${ouverts} feuille(s) ouverte(s) après Échap (attendu : 1, le formulaire reste ouvert)`, []);
    }],
    // Formulaire d'édition : trois onglets (Infos, Fiche, Sorties) et une barre d'actions fixe en pied de feuille, donc
    // « Enregistrer » et « Annuler » restent à l'écran quel que soit l'onglet. Une erreur dans un onglet caché renvoie sur lui.
    ['Édition · barre d\'actions', async () => {
      await page.getByRole('tab', { name: 'Infos', exact: true }).click();
      const m = await page.evaluate(() => {
        const dansEcran = (nom) => { const b = [...document.querySelectorAll('.feuille[open] button')].find((x) => x.textContent.trim() === nom); if (!b) return false;
          const r = b.getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.bottom <= window.innerHeight + 1; };
        return { pied: !!document.querySelector('.feuille[open] .feuille__pied'), enregistrer: dansEcran('Enregistrer'), annuler: dansEcran('Annuler') };
      });
      const ou = `${taille} ${theme} · Édition · barre d'actions`;
      if (!m.pied) signaler(ou, 'pas de barre d\'actions fixe (.feuille__pied) sous le formulaire', []);
      if (!m.enregistrer || !m.annuler) signaler(ou, `« Enregistrer » ${m.enregistrer ? 'visible' : 'hors écran'}, « Annuler » ${m.annuler ? 'visible' : 'hors écran'} (attendu : les deux visibles sans défiler)`, []);
    }],
    ['Édition · aperçu de la jaquette', async () => {
      await page.getByRole('tab', { name: 'Infos', exact: true }).click();
      const m = await page.evaluate(() => { const i = document.querySelector('.feuille[open] .visuel img'); return { present: !!i, charge: !!i && i.complete && i.naturalWidth > 0, largeur: i ? Math.round(i.getBoundingClientRect().width) : 0 }; });
      const ou = `${taille} ${theme} · Édition · aperçu de la jaquette`;
      if (!m.present) signaler(ou, 'aucun aperçu de la jaquette à côté du champ d\'adresse', []);
      else if (!m.charge) signaler(ou, 'l\'aperçu de la jaquette n\'est pas chargé', []);
    }],
    ['Édition · onglet Fiche', async () => {
      await page.getByRole('tab', { name: 'Fiche', exact: true }).click();
      await page.getByLabel('Description').waitFor({ state: 'visible', timeout: 3000 });
    }],
    ['Édition · onglet Sorties', async () => {
      await page.getByRole('tab', { name: 'Sorties', exact: true }).click();
      await page.getByRole('button', { name: 'Ajouter une console' }).waitFor({ state: 'visible', timeout: 3000 });
    }],
    ['Édition · erreur dans un autre onglet', async () => {
      await page.getByRole('tab', { name: 'Infos', exact: true }).click();
      // Par le panneau et non par le libellé : une fois l'erreur affichée, le message fait partie du libellé du champ.
      const titre = page.locator('#edition-panneau-infos input[type=text]').first();
      const valeur = await titre.inputValue();
      await titre.fill('');
      await page.getByRole('tab', { name: 'Sorties', exact: true }).click();
      await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
      const ou = `${taille} ${theme} · Édition · erreur dans un autre onglet`;
      const bascule = await page.getByRole('tab', { name: /^Infos/ }).getAttribute('aria-selected');
      if (bascule !== 'true') signaler(ou, 'une erreur de titre n\'a pas renvoyé sur l\'onglet Infos', []);
      const visible = await page.getByText('Écris le titre du jeu.').isVisible().catch(() => false);
      if (!visible) signaler(ou, 'le message « Écris le titre du jeu. » n\'est pas visible après l\'enregistrement', []);
      await titre.fill(valeur);
    }],
    // Actualisation des dates : IGDB annonce un report d'Alpha Quest (PC, 2/6 → 15/7/2027). Le bilan doit le dire, la fiche
    // montrer « Reporté du … au … » ; puis, pour un jeu figé, la fiche montre la date d'IGDB et « Reprendre ». La liste de départ est remise.
    ['Actualiser · report', async () => {
      await mode('Liste')();
      await page.route(IGDB_JEUX, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([igdbAlpha('2027-07-15')]) }));
      await page.getByRole('button', { name: /^Actualiser les dates/ }).click();
      await attendreMessage('Dates mises à jour : 1 report.');
      await attendreMessage('Alpha Quest : 02/06 → 15/07');
    }],
    ['Actualiser · fiche reportée', async () => {
      await page.getByRole('button', { name: 'OK', exact: true }).click();
      await page.locator('.jeux').getByRole('button', { name: /Alpha Quest/ }).first().click();
      // Le report est dans l'en-tête de la fiche : visible dès l'ouverture, quel que soit l'onglet (la fiche s'ouvre sur « À propos »).
      try { await page.locator('.fiche .bandeau-report', { hasText: '02/06 → 15/07' }).waitFor({ timeout: 4000 }); } catch { signaler(`${taille} ${theme} · actualiser`, 'le bandeau de la fiche ne dit pas « 02/06 → 15/07 »', []); }
    }],
    ['Actualiser · jeu figé', async () => {
      await fermerTout();
      await page.evaluate(([l]) => localStorage.setItem('gt_v1', JSON.stringify(l.map((j) => (j.igdbId === 1 ? { ...j, modifie: true } : j)))), [LISTE]);
      await page.reload();
      await mode('Liste')();
      await page.getByRole('button', { name: /^Actualiser les dates/ }).click();
      await attendreMessage('1 jeu figé : autre date chez IGDB, voir la fiche.');
      await page.getByRole('button', { name: 'OK', exact: true }).click();
      await page.locator('.jeux').getByRole('button', { name: /Alpha Quest/ }).first().click();
      await page.getByRole('tab', { name: 'Sorties' }).click();
      try { await page.getByRole('button', { name: "Reprendre les dates d'IGDB" }).waitFor({ timeout: 4000 }); } catch { signaler(`${taille} ${theme} · actualiser`, "pas de bouton « Reprendre les dates d'IGDB » pour un jeu figé", []); }
    }],
    ['Actualiser · dates reprises', async () => {
      await page.getByRole('button', { name: "Reprendre les dates d'IGDB" }).click();
      try { await page.locator('.fiche .bandeau-report', { hasText: '02/06 → 15/07' }).waitFor({ timeout: 4000 }); } catch { signaler(`${taille} ${theme} · actualiser`, 'après « Reprendre », le bandeau de la fiche ne montre pas le report', []); }
      await page.unroute(IGDB_JEUX);
      await fermerTout();
      await page.evaluate(([l]) => localStorage.setItem('gt_v1', JSON.stringify(l)), [LISTE]);
      await page.reload();
    }],
    // « Sortis » : languette ou bandeau vert « SORTI », la date en chiffres et l'ancienneté (jeu sorti le 10/5, horloge fixée au 1/6/2027), plus de compte à rebours.
    ['Sortis · grille', async () => { await modeSortis('Grille 2', ['Liste', 'Grille 2', 'Grille 3'])(); await exigerTextes('Sortis · grille', '.grille__bandeau b', ['SORTI']); await exigerAucun('Sortis · grille', '.grille__sortie .compteur'); }],
    ['Sortis · liste', async () => {
      await modeSortis('Liste', ['Liste', 'Grille 2', 'Grille 3'])();
      await exigerAucun('Sortis · liste', '.periode');
      if ((await page.locator('.entete').getByRole('button', { name: /^Actualiser les dates/ }).count()) !== 1) signaler(`${taille} ${theme} · en-tête`, '« Actualiser » absent de l\'en-tête sur Sortis', []);
      await exigerTextes('Sortis · liste', '.ligne-jeu__jalon', ['SORTI']);
      await exigerAucun('Sortis · liste', '.ligne-jeu .compteur');
      await jaquetteDeLigne('Sortis · liste');
      await exigerAuMoins('Sortis · liste', '.ligne-jeu .dim:has-text("10/05 · il y a 22 j")');
    }],
    // Tri propre à « Sortis » (constat d'Antoni le 26/12/2026 : les jeux sortis étaient rangés par titre). Défaut « Récents » ; « Anciens » inverse ;
    // « À venir » garde « Sortie proche » et son tri ne bouge pas quand on change celui de « Sortis ».
    ['Sortis · tri', async () => {
      await modeSortis('Liste', ['Liste', 'Grille 2', 'Grille 3'])();
      const ou = `${taille} ${theme} · Sortis · tri`;
      const titres = async () => (await page.locator('.ligne-jeu__titre').allInnerTexts()).map((t) => t.trim());
      const ordre = async (attendu, quand) => { const t = (await titres()).join(' | '); if (t !== attendu.join(' | ')) signaler(ou, `${quand} : ordre « ${t} » au lieu de « ${attendu.join(' | ')} »`, []); };
      const choisir = async (nom) => { await page.getByRole('button', { name: /^Filtres/ }).click(); await page.getByRole('radio', { name: nom }).click(); await page.keyboard.press('Escape'); };
      await ordre(['Lima Récent', 'Hotel Released'], 'tri par défaut de Sortis (Récents)');
      await page.getByRole('button', { name: /^Filtres/ }).click();
      const choix = (await page.getByRole('radiogroup', { name: 'Trier par' }).getByRole('radio').allInnerTexts()).map((t) => t.trim());
      if (choix.join() !== 'Récents,Anciens,Titre,Ajout') signaler(ou, `choix de tri de Sortis : « ${choix.join(', ')} »`, []);
      // Un mot de segment ne se coupe jamais en deux lignes (constat d'Antoni le 26/12/2026 : « Récent / s » dans la feuille Filtres de Sortis).
      const coupes = await page.evaluate(() => [...document.querySelectorAll('[role="radiogroup"][aria-label="Trier par"] .segment')].flatMap((b) => {
        const mots = b.innerText.trim().split(/\s+/); const noeud = [...b.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
        if (!noeud) return [];
        const r = document.createRange(); r.selectNodeContents(noeud);
        const lignes = new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size;
        return mots.length === 1 && lignes > 1 ? [b.innerText.trim()] : [];
      }));
      if (coupes.length) signaler(ou, `mot coupé en deux lignes dans le tri de Sortis : ${coupes.join(', ')}`, []);
      // Sans coche, le segment choisi se distingue par son fond (1,34:1 en sombre, 1,15:1 en clair : sous les 3:1 de WCAG 1.4.11) : il porte donc un
      // liseré d'accent d'au moins 3 px, au contraste de 3:1 au moins avec le fond de la barre (audit du 26/12/2026).
      const lis = await page.evaluate(() => {
        const lum = (c) => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        return [...document.querySelectorAll('.segments')].filter((b) => b.getClientRects().length).map((barre) => {
          const choisi = barre.querySelector('[role="radio"][aria-checked="true"]'); if (!choisi) return { nom: barre.getAttribute('aria-label') || '?', absent: true };
          const m = getComputedStyle(choisi).boxShadow.match(/(rgba?\([^)]+\))\s+0px\s+-(\d+)px[^,]*inset/);
          if (!m) return { nom: barre.getAttribute('aria-label') || '?', sans: true };
          const a = lum(m[1]), f = lum(getComputedStyle(barre).backgroundColor);
          return { nom: barre.getAttribute('aria-label') || '?', epaisseur: Number(m[2]), contraste: (Math.max(a, f) + 0.05) / (Math.min(a, f) + 0.05) };
        });
      });
      for (const l of lis) if (l.absent || l.sans || l.epaisseur < 3 || l.contraste < 3) signaler(ou, `segment choisi de « ${l.nom} » : ${l.absent ? 'aucun choix' : l.sans ? 'pas de liseré' : `liseré ${l.epaisseur} px, contraste ${l.contraste.toFixed(2)}:1`} (attendu : 3 px et 3:1 au moins)`, []);
      await page.keyboard.press('Escape');
      await choisir('Anciens');
      await ordre(['Hotel Released', 'Lima Récent'], 'tri « Anciens »');
      await choisir('Titre');
      await ordre(['Hotel Released', 'Lima Récent'], 'tri « Titre »');
      await choisir('Récents');
      await ordre(['Lima Récent', 'Hotel Released'], 'retour à « Récents »');
      await fermerTout(); await navBouton('À venir').click();
      await page.getByRole('button', { name: /^Filtres/ }).click();
      const choixAvenir = (await page.getByRole('radiogroup', { name: 'Trier par' }).getByRole('radio').allInnerTexts()).map((t) => t.trim());
      if (choixAvenir.join() !== 'Sortie proche,Titre,Ajout') signaler(ou, `choix de tri d'À venir : « ${choixAvenir.join(', ')} »`, []);
      await page.keyboard.press('Escape');
    }],
    ['Réglages', vue('Réglages')],
    // En-tête identique sur les trois écrans (audit de design du 15/12/2026, point 6) : « Actualiser » partout, « Ajouter un jeu » seulement sur « À venir ».
    ['Réglages · en-tête', async () => {
      await vue('Réglages')();
      const ou = `${taille} ${theme} · Réglages · en-tête`;
      const maj = await page.locator('.entete').getByRole('button', { name: /^Actualiser les dates/ }).count();
      const ajout = await page.locator('.entete').getByRole('button', { name: 'Ajouter un jeu' }).count();
      if (maj !== 1) signaler(ou, `${maj} bouton(s) Actualiser dans l'en-tête de Réglages (attendu : 1)`, []);
      if (ajout !== 0) signaler(ou, `${ajout} bouton « Ajouter un jeu » dans l'en-tête de Réglages (attendu : aucun)`, []);
    }],
    // Accordéon : à l'entrée seul « Apparence » est ouvert, et en ouvrir un autre ferme le précédent. Chaque groupe est mesuré ouvert, un par étape.
    ['Réglages · à l\'entrée', async () => {
      await vue('Réglages')();
      const ouverts = await page.locator('.groupe__bouton[aria-expanded="true"]').allTextContents();
      if (ouverts.length !== 1 || !/Apparence/.test(ouverts[0])) signaler(`${taille} ${theme} · Réglages à l'entrée`, `groupes ouverts : ${ouverts.map((t) => t.trim().slice(0, 20)).join(' | ') || 'aucun'} (attendu : Apparence seul)`, []);
    }],
    // Bandeau de statut, icônes de groupe et thème en vignettes. Le bandeau n'existe que s'il y a une alerte, une ligne par groupe en alerte ;
    // chaque groupe a son icône ; les trois thèmes sont trois vraies cases radio de 48 px au moins, une seule cochée.
    ['Réglages · bandeau, icônes, vignettes', async () => {
      await vue('Réglages')();
      const m = await page.evaluate(() => ({
        alertes: document.querySelectorAll('.groupe[data-etat="alerte"]').length,
        bandeau: !!document.querySelector('.statut'),
        lignes: document.querySelectorAll('.statut__liste button').length,
        groupes: document.querySelectorAll('.groupe').length,
        icones: document.querySelectorAll('.groupe__icone svg').length,
        vignettes: [...document.querySelectorAll('[role=radiogroup][aria-label="Thème"] [role=radio]')].map((r) => ({ nom: r.textContent.trim(), coche: r.getAttribute('aria-checked') === 'true', haut: Math.round(r.getBoundingClientRect().height), apercu: !!r.querySelector('.vignette__apercu'), deborde: r.scrollWidth > r.clientWidth + 1 || [...r.querySelectorAll('.vignette__nom')].some((n) => n.getBoundingClientRect().right > r.getBoundingClientRect().right - 1) })),
      }));
      const ou = `${taille} ${theme} · Réglages · bandeau, icônes, vignettes`;
      if (m.bandeau !== (m.alertes > 0)) signaler(ou, `bandeau ${m.bandeau ? 'affiché' : 'absent'} pour ${m.alertes} alerte(s) (attendu : affiché seulement s'il y en a)`, []);
      if (m.bandeau && m.lignes !== m.alertes) signaler(ou, `${m.lignes} ligne(s) dans le bandeau pour ${m.alertes} groupe(s) en alerte`, []);
      if (m.icones !== m.groupes) signaler(ou, `${m.icones} icône(s) pour ${m.groupes} groupes (attendu : une par groupe)`, []);
      if (m.vignettes.length !== 3) signaler(ou, `${m.vignettes.length} vignette(s) de thème (attendu : 3)`, []);
      else {
        if (m.vignettes.filter((v) => v.coche).length !== 1) signaler(ou, `${m.vignettes.filter((v) => v.coche).length} thème(s) coché(s) (attendu : 1)`, []);
        if (m.vignettes.some((v) => v.haut < 48)) signaler(ou, `vignette de thème sous 48 px (${m.vignettes.map((v) => v.haut).join(', ')})`, []);
        if (m.vignettes.some((v) => !v.apercu)) signaler(ou, 'une vignette de thème sans aperçu de couleurs', []);
        if (m.vignettes.some((v) => v.deborde)) signaler(ou, `libellé de thème qui déborde de sa vignette (${m.vignettes.filter((v) => v.deborde).map((v) => v.nom).join(', ')})`, []);
      }
    }],
    ...['Mes machines', 'Discord et relais', 'Sources de données', 'Sauvegarde', 'À propos'].map((nom) => [`Réglages · ${nom}`, async () => {
      await vue('Réglages')(); await ouvrirGroupe(nom);
      const ouverts = await page.locator('.groupe__bouton[aria-expanded="true"]').count();
      if (ouverts !== 1) signaler(`${taille} ${theme} · Réglages ${nom}`, `${ouverts} groupes ouverts après avoir ouvert « ${nom} » (attendu : un seul)`, []);
    }]),
    // Mes machines : une carte par console, sur deux colonnes dès 16 rem (une seule en dessous), liseré de la couleur de la console,
    // coche seulement sur les consoles suivies, 48 px de haut au moins, rien de coupé.
    ['Réglages · machines en cartes', async () => {
      await vue('Réglages')(); await ouvrirGroupe('Mes machines');
      const m = await page.evaluate(() => {
        const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
        // Contraste du liseré (un graphique : 3:1 au moins, WCAG 1.4.11) contre le fond réel de la carte ; les couleurs calculées sont en rgb() ou color(srgb).
        const rgb = (s) => { const n = s.match(/-?[\d.]+/g).map(Number); return s.startsWith('color(') ? n.slice(0, 3).map((v) => v * 255) : n.slice(0, 3); };
        const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        const ratio = (a, b) => { const [x, y] = [lum(rgb(a)), lum(rgb(b))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
        const cartes = [...document.querySelectorAll('#groupe-machines [role=switch]')].map((c) => ({ nom: c.getAttribute('aria-label'), suivie: c.getAttribute('aria-checked') === 'true', haut: Math.round(c.getBoundingClientRect().height), gauche: Math.round(c.getBoundingClientRect().left), lisere: parseFloat(getComputedStyle(c).borderLeftWidth), coche: !!c.querySelector('svg'), coupee: c.scrollWidth > c.clientWidth + 1,
          contraste: ratio(getComputedStyle(c).borderLeftColor, getComputedStyle(c).backgroundColor) }));
        return { cartes, rem: document.querySelector('.reglages').getBoundingClientRect().width / rem };
      });
      const ou = `${taille} ${theme} · Réglages · machines en cartes`;
      if (m.cartes.length !== 7) signaler(ou, `${m.cartes.length} carte(s) de console (attendu : 7)`, []);
      else {
        const colonnes = new Set(m.cartes.map((c) => c.gauche)).size;
        const attendu = m.rem >= 16 ? 2 : 1;
        if (colonnes !== attendu) signaler(ou, `${colonnes} colonne(s) de cartes à ${m.rem.toFixed(1)} rem (attendu : ${attendu})`, []);
        if (m.cartes.some((c) => c.haut < 48)) signaler(ou, `carte de console sous 48 px (${m.cartes.map((c) => c.haut).join(', ')})`, []);
        if (m.cartes.some((c) => c.lisere < 4)) signaler(ou, 'une carte sans liseré de la couleur de la console', []);
        if (m.cartes.some((c) => c.coche !== c.suivie)) signaler(ou, `coche et état ne concordent pas : ${m.cartes.filter((c) => c.coche !== c.suivie).map((c) => c.nom).join(', ')}`, []);
        if (m.cartes.some((c) => c.contraste < 3)) signaler(ou, `liseré peu visible (moins de 3:1) : ${m.cartes.filter((c) => c.contraste < 3).map((c) => `${c.nom} ${c.contraste.toFixed(1)}:1`).join(', ')}`, []);
        if (m.cartes.some((c) => c.coupee)) signaler(ou, `nom de console coupé : ${m.cartes.filter((c) => c.coupee).map((c) => c.nom).join(', ')}`, []);
      }
    }],
    // Logo AM.31 (exception de ce dépôt aux règles communes, 15/12/2026) : par défaut neutre selon le thème (blanc en sombre, gris en clair),
    // jamais l'accent bleu ; le double appui bascule vers le bleu d'origine et revient. Mesuré sur la couleur calculée, pas sur le jeton.
    ['Réglages · logo AM.31 neutre', async () => {
      await vue('Réglages')(); await ouvrirGroupe('À propos');
      const neutre = theme === 'dark' ? '#ffffff' : '#566b7e';
      const lire = () => page.evaluate((neutre) => {
        const b = document.querySelector('.am31'); const c = (sel) => getComputedStyle(b.querySelector(sel)).backgroundColor;
        const sonde = (css) => { const e = document.createElement('i'); e.style.background = css; document.body.append(e); const v = getComputedStyle(e).backgroundColor; e.remove(); return v; };
        return { etat: b.dataset.couleur, contour: c('.am31__c'), remplissage: c('.am31__r'),
          attenduContour: sonde(`color-mix(in srgb, ${neutre} 58%, black)`), attenduRemplissage: sonde(`color-mix(in srgb, ${neutre} 72%, white)`),
          origineContour: sonde('#2464c0'), origineRemplissage: sonde('#4aabff') };
      }, neutre);
      const a = await lire();
      if (a.etat !== 'app') signaler(`${taille} ${theme} · logo AM.31`, `état initial « ${a.etat} » au lieu de « app »`, []);
      if (a.contour !== a.attenduContour || a.remplissage !== a.attenduRemplissage) signaler(`${taille} ${theme} · logo AM.31`, `logo par défaut ${a.contour} / ${a.remplissage} au lieu du neutre ${a.attenduContour} / ${a.attenduRemplissage}`, []);
      await page.locator('.am31').dblclick();
      const o = await lire();
      if (o.etat !== 'origine' || o.contour !== o.origineContour || o.remplissage !== o.origineRemplissage) signaler(`${taille} ${theme} · logo AM.31`, `double appui : état « ${o.etat} », ${o.contour} / ${o.remplissage} au lieu du bleu d'origine ${o.origineContour} / ${o.origineRemplissage}`, []);
      await page.locator('.am31').dblclick();
      const r = await lire();
      if (r.etat !== 'app' || r.contour !== r.attenduContour) signaler(`${taille} ${theme} · logo AM.31`, `second double appui : état « ${r.etat} », le neutre ne revient pas`, []);
    }],
    // Mise à jour de la PWA (Réglages › À propos) : page déployée identique, puis page déployée avec un fichier haché différent, puis réseau coupé.
    // Chaque état attendu doit s'afficher, sinon c'est un constat (le bouton est aussi mesuré comme toutes les cibles de l'étape).
    ['Mise à jour · à jour', async () => { await vue('Réglages')(); await ouvrirGroupe('À propos'); await page.getByRole('button', { name: 'Vérifier les mises à jour' }).click(); await attendreMessage('Tu as la dernière version.'); }],
    ['Mise à jour · nouvelle version', async () => {
      const motif = /\/Game_Timer\/\?verif=/;
      await page.route(motif, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><script type="module" src="/Game_Timer/assets/index-NOUVEAU.js"></script>' }));
      await page.getByRole('button', { name: 'Vérifier les mises à jour' }).click();
      await attendreMessage('Une nouvelle version est disponible.');
      if (!(await page.getByRole('button', { name: 'Recharger', exact: true }).isVisible())) signaler(`${taille} ${theme} · mise à jour`, 'pas de bouton « Recharger » pour une nouvelle version', []);
      await page.unroute(motif);
    }],
    ['Mise à jour · hors ligne', async () => {
      const motif = /\/Game_Timer\/\?verif=/;
      await page.route(motif, (r) => r.abort());
      await page.getByRole('button', { name: 'Vérifier les mises à jour' }).click();
      await attendreMessage('Vérification impossible : vérifie ta connexion.');
      await page.unroute(motif);
    }],
    // Sauvegarde : l'aperçu avec un jeu en plus, puis le parcours « liste vide → Restaurer → Appliquer », qui remet la liste de départ.
    ['Sauvegarde · aperçu', async () => { await vue('Réglages')(); await ouvrirGroupe('Sauvegarde'); await choisirSauvegarde(true); }],
    ['À venir · liste vide', async () => { await page.evaluate(() => localStorage.setItem('gt_v1', '[]')); await page.reload(); await navBouton('À venir').click(); await page.waitForSelector('.vide');
      // Liste vide : « Ajouter un jeu » reste dans l'en-tête (c'est le seul moyen d'ajouter le premier jeu) ; Actualiser n'a rien à relire.
      const ou = `${taille} ${theme} · liste vide · en-tête`;
      if ((await page.locator('.entete').getByRole('button', { name: 'Ajouter un jeu' }).count()) !== 1) signaler(ou, 'plus de bouton « Ajouter un jeu » dans l\'en-tête quand la liste est vide', []);
      if ((await page.locator('.entete').getByRole('button', { name: /^Actualiser les dates/ }).count()) !== 0) signaler(ou, 'Actualiser proposé alors que la liste est vide', []);
    }],
    ['Sauvegarde · liste vide, aperçu', async () => { await page.getByRole('button', { name: 'Restaurer une sauvegarde' }).click(); await choisirSauvegarde(false); }],
    ['Sauvegarde · restaurée', async () => { await page.getByRole('button', { name: 'Appliquer', exact: true }).click(); await page.getByText(/jeux ajoutés/).waitFor(); }],
    // Liste abîmée : l'appli démarre sur un `gt_v1` illisible, garde le texte à côté, puis la liste de départ est remise pour la suite.
    ['Liste abîmée · copie gardée', async () => { await page.evaluate(() => { localStorage.setItem('gt_v1', '{pas du json'); localStorage.removeItem('gt_v1_abimee'); }); await page.reload(); await vue('Réglages')(); await ouvrirGroupe('Sauvegarde'); await page.getByText(/a été mise de côté/).waitFor(); }],
    // Liste abîmée = une alerte « Sauvegarde » : le bandeau la liste, et sa ligne ouvre ce groupe (un seul ouvert) en y mettant le focus.
    ['Liste abîmée · bandeau', async () => {
      await ouvrirGroupe('Apparence');
      const ou = `${taille} ${theme} · Liste abîmée · bandeau`;
      const ligne = page.locator('.statut__liste button').filter({ hasText: 'Sauvegarde' });
      if (!(await ligne.count())) { signaler(ou, 'aucune ligne « Sauvegarde » dans le bandeau avec une liste abîmée', []); return; }
      await ligne.first().click(); await page.waitForTimeout(150);
      const m = await page.evaluate(() => ({ ouverts: [...document.querySelectorAll('.groupe__bouton[aria-expanded="true"]')].map((b) => b.textContent), focus: document.activeElement?.closest('.groupe__bouton')?.textContent ?? '' }));
      if (m.ouverts.length !== 1 || !/Sauvegarde/.test(m.ouverts[0])) signaler(ou, `groupes ouverts après la ligne du bandeau : ${m.ouverts.map((t) => t.trim().slice(0, 30)).join(' | ') || 'aucun'} (attendu : Sauvegarde seul)`, []);
      if (!/Sauvegarde/.test(m.focus)) signaler(ou, 'le focus n\'est pas sur le groupe Sauvegarde après un tap sur sa ligne', []);
    }],
    ['Liste abîmée · suppression à confirmer', async () => { await page.getByRole('button', { name: 'Supprimer la copie' }).click(); await page.getByRole('button', { name: 'Oui, supprimer' }).waitFor(); }],
    ['Liste remise', async () => { await page.evaluate((liste) => { localStorage.setItem('gt_v1', JSON.stringify(liste)); localStorage.removeItem('gt_v1_abimee'); }, LISTE); await page.reload(); await vue('Réglages')(); }],
  ];

  for (const [nomEtape, aller] of etapes) {
    await aller();
    await page.waitForTimeout(150);
    const r = await page.evaluate(mesurer, { hauteur: PLANCHERS.hauteur, largeur: PLANCHERS.largeur, texte: PLANCHERS.texte, champ: PLANCHERS.champ, ecart: PLANCHERS.ecart, contraste: PLANCHERS.contraste, barre: BARRE_GESTES });
    const ou = `${taille} ${theme} · ${nomEtape}`;
    if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/${largeur}${echelle === 1 ? '' : `x${echelle}`}-${theme}-${instantane(nomEtape)}.jpg`, type: 'jpeg', quality: 70 });
    if (Math.abs(r.heroBlanc) > 1) signaler(ou, `le héros laisse ${r.heroBlanc} px de blanc sous la carte affichée`, []);
    if (r.debordement) signaler(ou, 'la page déborde horizontalement', r.depassent);
    if (r.recouvertes.length) signaler(ou, `${r.recouvertes.length} commande(s) flottante(s) qui se chevauchent`, r.recouvertes);
    if (r.cibles.length) signaler(ou, `${r.cibles.length} cible(s) sous ${PLANCHERS.hauteur}×${PLANCHERS.largeur} px`, r.cibles);
    if (r.textes.length) signaler(ou, `texte sous ${PLANCHERS.texte} px`, r.textes);
    if (r.champs.length) signaler(ou, `champ sous ${PLANCHERS.champ} px (zoom iOS)`, r.champs.map((t) => `${t}px`));
    if (r.contraste.length) signaler(ou, `${r.contraste.length} texte(s) sous ${PLANCHERS.contraste}:1`, r.contraste);
    if (r.colles.length) signaler(ou, `${r.colles.length} paire(s) de cibles à moins de ${PLANCHERS.ecart} px`, r.colles);
    if (r.sousLaBarre.length) signaler(ou, `élément fixe dans les ${BARRE_GESTES} px de la barre de gestes`, r.sousLaBarre);
    if (r.tronques.length) signaler(ou, 'libellé tronqué', r.tronques);
    if (r.coupesParLaCarte.length) signaler(ou, 'texte coupé par sa carte', r.coupesParLaCarte);
  }

  // Focus clavier : on tabule à travers deux vues, chaque arrêt doit se voir (contour ou ombre), sinon le clavier est aveugle.
  if (echelle === 1 && largeur === (LARGEURS.includes(412) ? 412 : LARGEURS[0])) {
    for (const vueFocus of ['À venir', 'Réglages']) {
      await fermerTout();
      await page.locator('nav[aria-label="Sections"]').getByRole('button', { name: new RegExp(`^${vueFocus}`) }).click();
      await page.evaluate(() => document.activeElement?.blur());
      const invisibles = [];
      for (let i = 0; i < 30; i++) {
        await page.keyboard.press('Tab');
        const etat = await page.evaluate(() => {
          const el = document.activeElement;
          if (!el || el === document.body) return null;
          const st = getComputedStyle(el);
          const contour = st.outlineStyle !== 'none' && parseFloat(st.outlineWidth) > 0 && st.outlineColor !== 'rgba(0, 0, 0, 0)';
          const ombre = st.boxShadow !== 'none';
          return { nom: (el.innerText || el.getAttribute('aria-label') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 24), visible: contour || ombre };
        });
        if (etat && !etat.visible) invisibles.push(etat.nom);
      }
      if (invisibles.length) signaler(`${largeur}px ${theme} · focus · ${vueFocus}`, `${invisibles.length} arrêt(s) de tabulation sans focus visible`, [...new Set(invisibles)]);
    }
  }

  if (erreurs.length) signaler(`${taille} ${theme}`, 'erreur JavaScript', erreurs);
  await ctx.close();
}

// Mouvement réduit : quand le système le demande, aucune animation ne doit tourner après le chargement et chaque étape.
{
  const { ctx, page } = await contexte({ largeur: 360, theme: 'dark', mouvementReduit: true });
  await page.goto(URL_APP, { waitUntil: 'networkidle' });
  await page.waitForSelector('.hero');
  const enCours = [];
  for (const v of ['À venir', 'Sortis', 'Réglages']) {
    await page.locator('nav[aria-label="Sections"]').getByRole('button', { name: new RegExp(`^${v}`) }).click();
    await page.waitForTimeout(400);
    const anims = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && (a.effect?.getComputedTiming?.().iterations === Infinity || (a.effect?.getComputedTiming?.().activeDuration ?? 0) > 100)).map((a) => a.animationName || a.transitionProperty || 'animation'));
    enCours.push(...anims.map((n) => `${v} : ${n}`));
  }
  if (enCours.length) signaler('360px dark · mouvement réduit', `${enCours.length} animation(s) en cours malgré la demande du système`, [...new Set(enCours)]);
  await ctx.close();
}

// Historique : le geste Retour d'Android doit ramener à « À venir » au lieu de quitter l'appli, et chaque vue dit son nom
// dans le titre de la page (le focus reste sur le bouton de navigation, un lecteur d'écran n'entend rien d'autre).
{
  const { ctx, page } = await contexte({ largeur: 360, theme: 'dark' });
  await page.goto(URL_APP, { waitUntil: 'networkidle' });
  await page.waitForSelector('.hero');
  const echecs = [];
  const bouton = (v) => page.locator('nav[aria-label="Sections"]').getByRole('button', { name: new RegExp(`^${v}`) });
  const verifier = async (quand, titre) => {
    const t = await page.title();
    if (t !== titre) echecs.push(`${quand} : titre « ${t} » au lieu de « ${titre} »`);
    if (!page.url().startsWith(URL_APP)) echecs.push(`${quand} : on a quitté l'appli (${page.url()})`);
  };
  await verifier('au départ', 'À venir · Game_Timer');
  await bouton('Réglages').click();
  await verifier('après « Réglages »', 'Réglages · Game_Timer');
  await bouton('Sortis').click();
  await verifier('après « Sortis »', 'Sortis · Game_Timer');
  await page.goBack();
  await verifier('Retour depuis « Sortis » (deux changements de vue)', 'À venir · Game_Timer');
  await bouton('Réglages').click();
  await page.reload({ waitUntil: 'networkidle' });
  await verifier('rechargement sur « Réglages »', 'Réglages · Game_Timer');
  await page.goBack();
  await verifier('Retour après rechargement', 'À venir · Game_Timer');
  await bouton('Sortis').click();
  await bouton('À venir').click();
  await verifier('retour par le bouton « À venir »', 'À venir · Game_Timer');
  if (echecs.length) signaler('360px dark · historique', `${echecs.length} écart(s) de navigation`, echecs);
  await ctx.close();
}

// Contraste élevé de Windows : le système écrase fonds et couleurs de contour, l'état « sélectionné » doit rester visible par un trait.
{
  const { ctx, page } = await contexte({ largeur: 360, theme: 'dark', contrasteForce: true });
  await page.goto(URL_APP, { waitUntil: 'networkidle' });
  await page.waitForSelector('.hero');
  const ecarts = [];
  const trait = () => page.evaluate(() => {
    const vu = (el) => { const st = getComputedStyle(el); return st.outlineStyle !== 'none' && parseFloat(st.outlineWidth) >= 2; };
    const actifs = [...document.querySelectorAll('[aria-pressed="true"], [role="radio"][aria-checked="true"], [role="switch"][aria-checked="true"], [role="tab"][aria-selected="true"]')];
    const inactifs = [...document.querySelectorAll('[aria-pressed="false"], [role="radio"][aria-checked="false"], [role="switch"][aria-checked="false"], [role="tab"][aria-selected="false"]')];
    const icone = document.querySelector('.nav__item[aria-current="page"] .nav__icone');
    return { nActifs: actifs.length, sansTrait: actifs.filter((e) => !vu(e)).length, inactifsAvecTrait: inactifs.filter(vu).length, navSansTrait: icone ? !vu(icone) : true };
  });
  for (const v of ['À venir', 'Réglages']) {
    await page.locator('nav[aria-label="Sections"]').getByRole('button', { name: new RegExp(`^${v}`) }).click();
    const r = await trait();
    if (r.navSansTrait) ecarts.push(`${v} : l'onglet actif n'a pas de trait`);
    if (r.sansTrait) ecarts.push(`${v} : ${r.sansTrait} bouton(s) sélectionné(s) sur ${r.nActifs} sans trait`);
    if (r.inactifsAvecTrait) ecarts.push(`${v} : ${r.inactifsAvecTrait} bouton(s) non sélectionné(s) avec un trait`);
    if (v === 'Réglages' && r.nActifs === 0) ecarts.push('Réglages : aucun bouton sélectionné trouvé, le contrôle ne mesure rien');
  }
  if (ecarts.length) signaler('360px dark · contraste élevé', `${ecarts.length} écart(s)`, ecarts);
  await ctx.close();
}

await nav.close();
serveur?.close();
console.log(constats ? `\n${constats} constat(s).` : '\nRien à signaler.');
process.exit(constats ? 1 : 0);
