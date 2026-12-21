// Message Discord quotidien, en fonctions pures (aucun réseau, aucune horloge cachée : l'heure est toujours passée en argument).
// Limites relues dans la doc Discord le 09/12/2026 : contenu 2000 caractères, 10 embeds au plus, titre 256, description 4096,
// 6000 caractères pour tous les textes d'embed d'un message ; temps relatif `<t:UNIX:R>`, couleur d'embed en entier.
import { aujourdhuiParis, ajouterJours, dateRetenue, joursRestants, minuitParis, texteDate, aCompteARebours } from '../src/lib/dates.js';
import { familleDe, consoleRetenue } from '../src/lib/plateformes.js';

export const JALONS = [30, 7, 1, 0];
export const LIMITES = { contenu: 2000, embeds: 10, titre: 256, description: 4096, total: 6000 };
const CONSERVER_JOURS = 90;

// Barre latérale : rose sous 24 h, orange sous 7 jours, jaune sous 30 jours, sinon bleu (palier de la sortie concernée).
export const COULEURS = { rose: 0xf87db7, orange: 0xf59e0b, jaune: 0xeab308, bleu: 0x3380ff };
export const couleurPalier = (jours) => (jours <= 1 ? COULEURS.rose : jours <= 7 ? COULEURS.orange : jours <= 30 ? COULEURS.jaune : COULEURS.bleu);

// Carré de couleur par famille de console, dans le texte (pas une icône d'interface).
const CARRE = { PlayStation: '🟦', Xbox: '🟩', Nintendo: '🟥', PC: '⬛' };
export const carre = (cle) => CARRE[familleDe(cle)] || '⬜';

// L'URL du webhook est un secret : elle ne doit apparaître dans aucun journal (leçon de gta6-backend).
export const masquerUrl = (texte) => String(texte).replace(/https:\/\/(?:[a-z]+\.)?discord(?:app)?\.com\/api\/webhooks\/[^\s"')]+/gi, 'https://discord.com/api/webhooks/[masquée]');

// Un jeu « figé » n'est jamais relu chez IGDB : ajouté à la main (source « manuel »), ou dont Antoni a corrigé les dates (« modifie »).
// Le cron annonce ses jalons d'après les dates gardées, mais jamais de report : il n'y a rien à comparer, et une correction d'Antoni
// n'est pas un report.
export const fige = (jeu) => jeu.source === 'manuel' || jeu.modifie === true;
const suivi = (jeu) => (jeu.source === 'igdb' || jeu.source === 'manuel') && !jeu.horsMachines;

const clef = (jeu, cle) => `${jeu.source}:${jeu.igdbId}|${cle}`;
// Le titre vient d'une liste reçue par le réseau : sans échappement, `[x](https://…)` ou `**` y prendrait la mise en forme de Discord.
export const echapper = (t) => String(t).replace(/\s+/g, ' ').replace(/[\\`*_~|[\]<>]/g, '\\$&');
const tronquer = (t, max) => (t.length > max ? `${t.slice(0, max - 1)}…` : t);

// Lignes de sortie par console cochée, avec la date retenue (région prioritaire respectée). Si Antoni a choisi sa console d'achat
// sur la fiche, seule celle-là parle : un message sur une console qu'il n'achète pas n'est que du bruit.
function lignesCourantes(jeu, machines, preferMonde) {
  let cles = [...new Set(jeu.sorties.map((s) => s.plateforme))].filter((c) => machines.includes(c));
  const prevue = consoleRetenue(jeu, cles);
  if (prevue) cles = [prevue];
  return cles.map((cle) => ({ cle, r: dateRetenue(jeu.sorties.filter((s) => s.plateforme === cle), { preferMonde }) }));
}

// Décide quoi annoncer. `liste` = { jeux, machines, region } (copie en KV) ; `frais` = Map(id → jeu relu chez IGDB) ; `etat` = { dates,
// annonces } gardé en KV ; `maintenantMs` = l'instant du cron. Aucune annonce deux fois : chaque annonce a une clé gardée dans l'état.
export function aAnnoncer(liste, frais, etat, maintenantMs) {
  const preferMonde = liste.region === 'monde';
  const aujourdhui = aujourdhuiParis(maintenantMs);
  const datesAvant = etat?.dates ?? {};
  const annoncesAvant = etat?.annonces ?? {};
  const dates = {};
  const annonces = { ...annoncesAvant };
  const groupes = new Map();
  const semaine = [];

  const ajouter = (groupe) => {
    const id = `${groupe.type}|${groupe.jeu.id}|${groupe.date}|${groupe.jalon ?? ''}|${groupe.ancienne ?? ''}`;
    if (!groupes.has(id)) groupes.set(id, { ...groupe, cles: [] });
    groupes.get(id).cles.push(groupe.cle);
  };

  for (const jeu of liste.jeux) {
    if (!suivi(jeu)) continue; // le cron ne parle que des machines cochées, et ni de RAWG ni des jeux hors machines
    const courant = fige(jeu) ? jeu : frais.get(jeu.igdbId) ?? jeu;
    for (const { cle, r } of lignesCourantes(courant, liste.machines, preferMonde)) {
      const k = clef(jeu, cle);
      const maintenant = `${r.date ?? ''}|${r.precision}`;
      dates[k] = maintenant;
      const avant = datesAvant[k];
      const info = { jeu: { id: jeu.igdbId, titre: courant.titre }, cle };

      // Reports et avancées : seulement si la date d'avant était exacte (spec : « qui change, ou qui redevient vague »).
      if (!fige(jeu) && avant && avant !== maintenant) {
        const [ancienneDate, anciennePrecision] = avant.split('|');
        if (anciennePrecision === 'jour') {
          const type = r.precision !== 'jour' ? 'vague' : r.date > ancienneDate ? 'report' : 'avance';
          const cleAnnonce = `c|${k}|${ancienneDate}>${maintenant}`;
          if (!annonces[cleAnnonce]) { annonces[cleAnnonce] = aujourdhui; ajouter({ ...info, type, date: r.date, precision: r.precision, ancienne: ancienneDate }); }
        }
      }
      if (!aCompteARebours(r)) continue;
      const jours = joursRestants(r.date, maintenantMs);
      // Jalons : J-30, J-7, J-1 et le jour J, chacun une seule fois par jeu, console et date.
      if (JALONS.includes(jours)) {
        const cleAnnonce = `j|${k}|${r.date}|${jours}`;
        if (!annonces[cleAnnonce]) { annonces[cleAnnonce] = aujourdhui; ajouter({ ...info, type: 'jalon', date: r.date, precision: 'jour', jalon: jours }); }
      }
      if (jours >= 1 && jours <= 7) semaine.push({ ...info, date: r.date, jours });
    }
  }

  // Le dimanche : section « Cette semaine » (les 7 jours suivants), dans le même message.
  const dimanche = new Date(`${aujourdhui}T12:00:00Z`).getUTCDay() === 0;
  // Oubli volontaire des annonces vieilles de plus de CONSERVER_JOURS : l'état ne grossit pas sans fin.
  const limite = ajouterJours(aujourdhui, -CONSERVER_JOURS);
  for (const [cle, jour] of Object.entries(annonces)) if (jour < limite) delete annonces[cle];

  return {
    evenements: [...groupes.values()],
    semaine: dimanche ? semaine.sort((a, b) => a.date.localeCompare(b.date) || a.jeu.titre.localeCompare(b.jeu.titre, 'fr')) : [],
    etatSuivant: { dates, annonces },
  };
}

const unix = (iso) => Math.floor(minuitParis(iso) / 1000);
const consoles = (cles) => cles.map((c) => `${carre(c)} ${c}`).join(' + ');
const jourCourt = (iso) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', weekday: 'short', day: 'numeric' }).format(new Date(`${iso}T12:00:00Z`));
const TITRES = { 30: 'Dans 30 jours', 7: 'Dans 7 jours', 1: 'Demain', 0: "C'est aujourd'hui" };

function carte(e, maintenantMs) {
  const jours = e.date && e.precision === 'jour' ? joursRestants(e.date, maintenantMs) : 99;
  if (e.type === 'jalon') {
    return { title: tronquer(`${TITRES[e.jalon] ?? `Dans ${e.jalon} jours`} · ${echapper(e.jeu.titre)}`, LIMITES.titre), description: `${consoles(e.cles)} — ${texteDate(e)} · <t:${unix(e.date)}:R>`, color: couleurPalier(e.jalon) };
  }
  const entete = e.type === 'report' ? 'Reporté' : e.type === 'avance' ? 'Avancé' : 'Date à confirmer';
  const nouvelle = e.precision === 'jour' ? `${texteDate(e)} · <t:${unix(e.date)}:R>` : texteDate(e);
  return { title: tronquer(`${entete} · ${echapper(e.jeu.titre)}`, LIMITES.titre), description: `${consoles(e.cles)} — ~~${texteDate({ date: e.ancienne, precision: 'jour' })}~~ → ${nouvelle}`, color: couleurPalier(jours) };
}

// Un seul message : une carte par événement, plus « Cette semaine » le dimanche. Rien à dire → null. Les limites de Discord sont
// respectées : au plus 10 cartes (la dernière résume le surplus), textes tronqués, 6000 caractères en tout.
export function message(resultat, { maintenantMs, test = false } = {}) {
  const { evenements, semaine } = resultat;
  if (evenements.length === 0 && semaine.length === 0) return null;
  const embeds = evenements.map((e) => carte(e, maintenantMs));
  if (semaine.length) {
    const lignes = semaine.map((s) => `\`${jourCourt(s.date)}\` · ${echapper(s.jeu.titre)} — ${carre(s.cle)} ${s.cle}`);
    embeds.push({ title: 'Cette semaine', description: tronquer(lignes.join('\n'), LIMITES.description), color: COULEURS.bleu });
  }
  let gardes = embeds;
  if (embeds.length > LIMITES.embeds) {
    const reste = embeds.length - (LIMITES.embeds - 1);
    gardes = [...embeds.slice(0, LIMITES.embeds - 1), { title: `… et ${reste} autres`, description: 'Ouvre Game_Timer pour tout voir.', color: COULEURS.bleu }];
  }
  // Budget global des caractères : on retire les dernières cartes tant que le total dépasse 6000.
  const poids = (e) => e.title.length + e.description.length;
  while (gardes.length > 1 && gardes.reduce((n, e) => n + poids(e), 0) > LIMITES.total) gardes = [...gardes.slice(0, -2), { title: '… et d\'autres', description: 'Ouvre Game_Timer pour tout voir.', color: COULEURS.bleu }];
  const date = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(maintenantMs));
  const contenu = tronquer(`${test ? '**TEST** — essai manuel, rien n\'a changé. ' : ''}Game_Timer · ${date}`, LIMITES.contenu);
  return { content: contenu, embeds: gardes, allowed_mentions: { parse: [] } };
}

// Message d'essai : les prochaines sorties exactes de la liste, mises en forme comme de vrais jalons, sans toucher à l'état.
export function messageEssai(liste, maintenantMs, combien = 3) {
  const preferMonde = liste.region === 'monde';
  const aujourdhui = aujourdhuiParis(maintenantMs);
  const prochaines = [];
  for (const jeu of liste.jeux) {
    if (!suivi(jeu)) continue;
    for (const { cle, r } of lignesCourantes(jeu, liste.machines, preferMonde)) {
      if (aCompteARebours(r) && r.date >= aujourdhui) prochaines.push({ jeu: { id: jeu.igdbId, titre: jeu.titre }, cle, date: r.date, precision: 'jour', type: 'jalon', jalon: joursRestants(r.date, maintenantMs) });
    }
  }
  prochaines.sort((a, b) => a.date.localeCompare(b.date));
  const groupes = new Map();
  for (const e of prochaines.slice(0, combien * 2)) {
    const id = `${e.jeu.id}|${e.date}`;
    if (!groupes.has(id)) groupes.set(id, { ...e, cles: [] });
    groupes.get(id).cles.push(e.cle);
  }
  const evenements = [...groupes.values()].slice(0, combien);
  const fabrique = message({ evenements, semaine: [] }, { maintenantMs, test: true });
  if (fabrique) return fabrique;
  return { content: '**TEST** — essai manuel, rien n\'a changé. Aucune sortie exacte à venir sur tes machines.', embeds: [], allowed_mentions: { parse: [] } };
}
