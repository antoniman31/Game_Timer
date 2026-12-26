import { useEffect, useMemo, useRef, useState } from 'react'
import Recherche from './components/Recherche.jsx'
import Navigation from './components/Navigation.jsx'
import Reglages from './components/Reglages.jsx'
import CarteJeu from './components/CarteJeu.jsx'
import CarteGrille from './components/CarteGrille.jsx'
import Fiche from './components/Fiche.jsx'
import Filtres from './components/Filtres.jsx'
import Feuille from './components/Feuille.jsx'
import Hero, { BarreHeros } from './components/Hero.jsx'
import ParConsole from './components/ParConsole.jsx'
import Segments from './components/Segments.jsx'
import Icone from './components/Icone.jsx'
import EditionJeu from './components/EditionJeu.jsx'
import { useHorloge } from './components/useHorloge.js'
import { lireChoix, ecrireChoix, appliquerTheme } from './lib/theme.js'
import { construireSauvegarde, nomFichier, fusionner, conserverAbimee, lireAbimee, oublierAbimee, alerteAbimee } from './lib/sauvegarde.js'
import { lireListe, ecrireListe, ajouter, retirer, reinserer, modifierJeu, choisirConsolePrevue, basculerPrecommande, cleJeu, pourRelais } from './lib/liste.js'
import { brouillonVide, brouillonDepuisJeu, nouveauJeuManuel } from './lib/edition.js'
import { jaquetteDe } from './lib/igdb.js'
import { lireCode, ecrireCode, statutDepot } from './lib/synchro.js'
import { fusionnerDates, reprendreIgdb, resumeMaj, doitActualiser, lireActualisation, ecrireActualisation, jourCourtParis } from './lib/actualiser.js'
import { deposerListe, envoyerEssai, chargerJeuxParLots } from './lib/api.js'
import { lireMachines, ecrireMachines, lireRelais, lireTri, ecrireTri, lireTriSortis, ecrireTriSortis, lireFiltre, ecrireFiltre, lireFiltreSortis, ecrireFiltreSortis, lireRegion, ecrireRegion, lireCleRawg, lireCleSgdb, lireAffichage, ecrireAffichage, lireDerniereSauvegarde, ecrireDerniereSauvegarde } from './lib/reglages.js'
import { trier, filtrer } from './lib/tri.js'
import { grouperParPeriode } from './lib/periodes.js'
import { lignesJeu } from './lib/lignes.js'
import { aCompteARebours, aujourdhuiParis } from './lib/dates.js'
import { vueDepuisEtat, actionHistorique, titreVue } from './lib/navigation.js'
import { separer } from './lib/sortis.js'
import { sortiesHeros, entreesParConsole } from './lib/agenda.js'

const DELAI_ANNULATION_MS = 5000
const DELAI_DEPOT_MS = 2000

// Modes d'affichage proposés : dans « Sortis », seuls Liste et Grille ont un sens (la console regroupe des sorties à venir).
// Deux grilles : « grille » (2 colonnes, la clé déjà stockée) et « grille3 ». La console n'existe que dans « À venir ».
const AFFICHAGES_UI = [['liste', 'Liste'], ['grille', 'Grille 2'], ['grille3', 'Grille 3'], ['console', 'Console']]
const affichagesProposes = (onglet) => (onglet === 'avenir' ? AFFICHAGES_UI : AFFICHAGES_UI.filter(([k]) => k !== 'console'))

export default function App() {
  const [choix, setChoix] = useState(lireChoix)
  // Liste abîmée : on garde le texte brut à côté AVANT toute écriture (le premier ajout écraserait `gt_v1`), puis l'alerte dit le résultat.
  const [initiale] = useState(() => {
    const lue = lireListe()
    return lue.brut === undefined ? lue : { ...lue, alerte: alerteAbimee(conserverAbimee(lue.brut, aujourdhuiParis(Date.now()))) }
  })
  const [abimee, setAbimee] = useState(lireAbimee)
  const [jeux, setJeux] = useState(initiale.jeux)
  const [machines, setMachines] = useState(lireMachines)
  const [relais, setRelais] = useState(lireRelais)
  const [cleRawg, setCleRawg] = useState(lireCleRawg)
  const [cleSgdb, setCleSgdb] = useState(lireCleSgdb)
  const [tri, setTri] = useState(lireTri)
  const [filtre, setFiltre] = useState(lireFiltre)
  const [triSortis, setTriSortis] = useState(lireTriSortis) // « Sortis » a son tri et son filtre de console, séparés de ceux d'« À venir »
  const [filtreSortis, setFiltreSortis] = useState(lireFiltreSortis)
  const [region, setRegion] = useState(lireRegion)
  const [affichage, setAffichage] = useState(() => lireAffichage('avenir')) // un choix par écran : « À venir » et « Sortis »
  const [affichageSortis, setAffichageSortis] = useState(() => lireAffichage('sortis'))
  const [code, setCode] = useState(lireCode)
  const [derniereSauvegarde, setDerniereSauvegarde] = useState(lireDerniereSauvegarde) // jour (Paris) du dernier export
  const [groupeAOuvrir, setGroupeAOuvrir] = useState('') // « Restaurer » de l'écran vide : Réglages s'ouvre sur le groupe Sauvegarde, déplié
  const [synchro, setSynchro] = useState('') // '', 'ok', 'webhook' (refusé par Discord) ou 'echec' : le dernier dépôt de la liste chez le relais
  // 'avenir', 'sortis' ou 'reglages' ; après un rechargement, la vue de l'entrée d'historique est reprise.
  const [vue, setVue] = useState(() => vueDepuisEtat(window.history.state))
  const onglet = vue === 'sortis' ? 'sortis' : 'avenir'
  const [ouvert, setOuvert] = useState(null) // jeu dont la fiche est ouverte
  const [feuille, setFeuille] = useState(null) // null, 'recherche', 'filtres' ou 'manuel' (ajout à la main)
  const [titreManuel, setTitreManuel] = useState('') // titre déjà tapé dans la recherche, repris par le formulaire manuel
  const [edition, setEdition] = useState(null) // jeu dont la fiche est en cours de modification
  const [heroHorsEcran, setHeroHorsEcran] = useState(false)
  const [erreur, setErreur] = useState(initiale.alerte)
  const [retire, setRetire] = useState(null) // { jeu, position } pendant les 5 s d'annulation
  const minuteurRetrait = useRef(null)
  const [majEnCours, setMajEnCours] = useState(false)
  const [infoMaj, setInfoMaj] = useState(null) // lignes du bilan de la dernière actualisation des dates, ou null
  const [derniereMaj, setDerniereMaj] = useState(lireActualisation)
  const jeuxRef = useRef(jeux) // la liste la plus récente : une actualisation dure le temps d'un aller-retour réseau
  const majRef = useRef(false) // une seule actualisation à la fois
  const actualiserRef = useRef(null)

  // « Système » doit suivre l'appareil en direct : on réapplique quand son réglage change.
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: light)')
    const appliquer = () => appliquerTheme(choix, document, mq.matches)
    appliquer()
    mq.addEventListener('change', appliquer)
    return () => mq.removeEventListener('change', appliquer)
  }, [choix])

  useEffect(() => () => clearTimeout(minuteurRetrait.current), [])

  // Copie de la liste chez le relais (c'est elle que lit le cron de 5 h 30). Dépôt différé de 2 s pour ne pas écrire à chaque
  // clic (le KV gratuit limite les écritures) ; un échec reste visible, jamais silencieux.
  useEffect(() => {
    if (!relais || !code) return undefined
    const minuteur = setTimeout(() => {
      deposerListe(relais, code, { jeux: jeux.map(pourRelais), machines, region }).then((r) => setSynchro(statutDepot(r)), () => setSynchro('echec'))
    }, DELAI_DEPOT_MS)
    return () => clearTimeout(minuteur)
  }, [relais, code, jeux, machines, region])

  // Actualisation des dates : relit IGDB pour les jeux IGDB de la liste (jamais la fiche, ni un titre modifié) et écrit la liste si une
  // date a changé. Automatique à l'ouverture et au retour dans l'appli (une PWA reste en mémoire des jours), au plus toutes les 6 h ;
  // le bouton force. En automatique, seul un changement ou un jeu figé en écart se dit : « rien de nouveau » ne dérange pas.
  const actualiserDates = async ({ auto = false } = {}) => {
    if (majRef.current) return
    const ids = [...new Set(jeuxRef.current.filter((j) => j.source === 'igdb').map((j) => j.igdbId))]
    if (!relais || ids.length === 0) {
      if (!auto) setErreur(!relais ? "Pas de relais : ajoute son adresse dans Réglages › Sources de données." : "Aucun jeu IGDB à relire (jeux à la main exclus).")
      return
    }
    majRef.current = true
    setMajEnCours(true)
    try {
      const frais = await chargerJeuxParLots(relais, ids)
      const r = fusionnerDates(jeuxRef.current, frais, { machines, jour: aujourdhuiParis(Date.now()) })
      if (r.change) {
        const e = ecrireListe(r.jeux)
        if (!e.ok) { setErreur(e.raison); return }
        setJeux(r.jeux)
      }
      const maj = Date.now()
      const w = ecrireActualisation(maj)
      if (w.ok) setDerniereMaj(maj)
      setErreur(w.ok ? '' : w.raison)
      if (!auto || r.change || r.verrouilles > 0) setInfoMaj(resumeMaj(r, Date.now()))
    } catch (e) {
      if (!auto) setErreur(e?.message ?? "Actualisation impossible : vérifie ta connexion et l'adresse du relais dans Réglages.")
    } finally {
      majRef.current = false
      setMajEnCours(false)
    }
  }
  useEffect(() => { jeuxRef.current = jeux; actualiserRef.current = actualiserDates })
  useEffect(() => {
    const essayer = () => { if (document.visibilityState === 'visible' && doitActualiser(lireActualisation(), Date.now())) actualiserRef.current?.({ auto: true }) }
    essayer()
    document.addEventListener('visibilitychange', essayer)
    return () => document.removeEventListener('visibilitychange', essayer)
  }, [])
  // « Reprendre les dates d'IGDB » (fiche d'un jeu figé) : écrit la liste, puis la fiche se met à jour d'elle-même.
  const reprendreDates = (jeu, igdb) => {
    const r = reprendreIgdb(jeu, igdb, { machines, jour: aujourdhuiParis(Date.now()) })
    if (!r.ok) return r
    const suite = jeuxRef.current.map((j) => (cleJeu(j) === cleJeu(jeu) ? r.jeu : j))
    const e = ecrireListe(suite)
    if (!e.ok) return { ok: false, raison: e.raison }
    setJeux(suite)
    setErreur('')
    return { ok: true }
  }

  const changerCode = (nouveau) => { const r = ecrireCode(nouveau); if (r.ok) { setCode(nouveau); setSynchro('') } return r }
  const essai = () => envoyerEssai(relais, code)

  const prefAvenir = useMemo(() => ({ preferMonde: region === 'monde', filtre }), [region, filtre])
  const prefSortis = useMemo(() => ({ preferMonde: region === 'monde', filtre: filtreSortis }), [region, filtreSortis])
  // Les dates exactes des jeux À VENIR cadencent l'horloge ; le tri se fait ensuite avec l'heure qu'elle donne.
  const datesExactes = useMemo(() => jeux.flatMap((j) => lignesJeu(j, machines, prefAvenir).filter(aCompteARebours).map((l) => l.date)), [jeux, machines, prefAvenir])
  const maintenant = useHorloge(datesExactes)
  // Chaque onglet sépare avec le filtre de console qui lui est propre : un jeu sorti sur la console filtrée passe dans « Sortis » seulement
  // si c'est le filtre de « Sortis » qui le dit.
  const avenir = useMemo(() => separer(jeux, machines, maintenant, prefAvenir).avenir, [jeux, machines, maintenant, prefAvenir])
  const sortis = useMemo(() => separer(jeux, machines, maintenant, prefSortis).sortis, [jeux, machines, maintenant, prefSortis])
  const enSortis = onglet === 'sortis'
  const preferences = enSortis ? prefSortis : prefAvenir
  const filtreActif = enSortis ? filtreSortis : filtre
  const triActif = enSortis ? triSortis : tri
  const montres = onglet === 'sortis' ? sortis : avenir
  const visibles = useMemo(() => trier(filtrer(montres, filtreActif), triActif, machines, maintenant, preferences), [montres, filtreActif, triActif, machines, maintenant, preferences])

  // Le mode vient du choix de l'écran affiché ; chaque écran a déjà été validé à la lecture (pas de console dans « Sortis »).
  const mode = onglet === 'sortis' ? affichageSortis : affichage
  // Repères de période (Aujourd'hui, Cette semaine, mois…) : seulement dans la liste « À venir » triée par date ; la grille et les autres tris n'ont pas cet ordre.
  const groupes = useMemo(() => (mode === 'liste' && onglet === 'avenir' && tri === 'proche' ? grouperParPeriode(visibles, machines, maintenant, preferences) : null), [mode, onglet, tri, visibles, machines, maintenant, preferences])
  const consoleActive = machines.includes(filtre) ? filtre : machines[0]
  const options = useMemo(() => ({ preferMonde: region === 'monde' }), [region])
  const heros = useMemo(() => (onglet === 'avenir' ? sortiesHeros(avenir, machines, maintenant, options) : []), [onglet, avenir, machines, maintenant, options])
  const entreesConsole = useMemo(() => (mode === 'console' && consoleActive ? entreesParConsole(avenir, machines, consoleActive, maintenant, options) : []), [mode, avenir, machines, consoleActive, maintenant, options])
  // Ce que la feuille « Filtres » propose dépend du mode ; la pastille compte seulement ce qui s'y règle et s'écarte du défaut.
  const enGrille = mode === 'grille' || mode === 'grille3'
  const avecTri = mode === 'liste' || enGrille
  const avecConsole = mode !== 'console'
  const nbFiltres = (avecConsole && filtreActif !== '' ? 1 : 0) + (avecTri && triActif !== (enSortis ? 'recents' : 'proche') ? 1 : 0)

  const reglage = (r, appliquer) => { setErreur(r.ok ? '' : r.raison); appliquer() }
  const choisirTheme = (c) => { const r = ecrireChoix(c); setErreur(r.ok ? '' : r.raison); setChoix(c) }
  const choisirMachines = (liste) => { const r = ecrireMachines(liste); setErreur(r.ok ? '' : r.raison); setMachines(r.ok ? r.machines : liste) }
  const choisirTri = (t) => (enSortis ? reglage(ecrireTriSortis(t), () => setTriSortis(t)) : reglage(ecrireTri(t), () => setTri(t)))
  const choisirFiltre = (f) => (enSortis ? reglage(ecrireFiltreSortis(f), () => setFiltreSortis(f)) : reglage(ecrireFiltre(f), () => setFiltre(f)))
  const choisirAffichage = (m) => (onglet === 'sortis' ? reglage(ecrireAffichage('sortis', m), () => setAffichageSortis(m)) : reglage(ecrireAffichage('avenir', m), () => setAffichage(m)))
  const choisirRegion = (r) => reglage(ecrireRegion(r), () => setRegion(r))

  // Ajout : on n'affiche le jeu comme ajouté que si l'écriture a réussi.
  const ajouterJeu = (jeu, options) => {
    const r = ajouter(jeux, jeu, { machines, ...options })
    if (!r.ok) return r
    const e = ecrireListe(r.jeux)
    if (!e.ok) return { ok: false, raison: e.raison }
    setJeux(r.jeux)
    setErreur('')
    return { ok: true }
  }

  // Toucher « Game_Timer » remonte la page ; en douceur, sauf si le système demande de réduire les animations.
  const remonter = () => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })

  // Console d'achat prévue (choisie sur la fiche) : on enregistre puis on affiche ; un échec d'écriture se voit à l'écran.
  const choisirConsole = (jeu, console) => {
    const r = choisirConsolePrevue(jeux, cleJeu(jeu), console)
    if (!r.ok) { setErreur(r.raison); return }
    const e = ecrireListe(r.jeux)
    if (!e.ok) { setErreur(e.raison); return }
    setJeux(r.jeux)
    setErreur('')
  }

  // Précommandé (coché sur la fiche) : même chemin que la console prévue, on enregistre puis on affiche ; un échec d'écriture se voit à l'écran.
  const precommander = (jeu, valeur) => {
    const r = basculerPrecommande(jeux, cleJeu(jeu), valeur)
    if (!r.ok) { setErreur(r.raison); return }
    const e = ecrireListe(r.jeux)
    if (!e.ok) { setErreur(e.raison); return }
    setJeux(r.jeux)
    setErreur('')
  }

  // Retrait avec annulation pendant 5 s : le jeu quitte la liste (et le stockage) tout de suite, « Annuler » le remet à sa place.
  const retirerJeu = (jeu) => {
    const position = jeux.findIndex((j) => cleJeu(j) === cleJeu(jeu))
    const suite = retirer(jeux, cleJeu(jeu))
    const e = ecrireListe(suite)
    if (!e.ok) { setErreur(e.raison); return }
    setJeux(suite)
    setErreur('')
    clearTimeout(minuteurRetrait.current)
    setRetire({ jeu, position })
    minuteurRetrait.current = setTimeout(() => setRetire(null), DELAI_ANNULATION_MS)
  }
  const annulerRetrait = () => {
    if (!retire) return
    const suite = reinserer(jeux, retire.jeu, retire.position)
    const e = ecrireListe(suite)
    if (!e.ok) { setErreur(e.raison); return }
    clearTimeout(minuteurRetrait.current)
    setJeux(suite)
    setRetire(null)
  }

  // Ajout à la main (sans relais, ou pour un jeu que la recherche ne trouve pas) : même chemin d'écriture que l'ajout par la recherche.
  const ajouterManuel = (valeurs) => {
    const r = ajouter(jeux, nouveauJeuManuel(valeurs, jeux), { machines, quandMeme: true })
    if (!r.ok) return r
    const e = ecrireListe(r.jeux)
    if (!e.ok) return { ok: false, raison: e.raison }
    setJeux(r.jeux)
    setErreur('')
    setFeuille(null)
    return { ok: true }
  }
  // Modification d'une fiche : n'importe quel jeu, à tout moment. La fiche se rouvre sur le jeu à jour.
  const enregistrerEdition = (valeurs) => {
    const r = modifierJeu(jeux, cleJeu(edition), valeurs, { machines })
    if (!r.ok) return r
    const e = ecrireListe(r.jeux)
    if (!e.ok) return { ok: false, raison: e.raison }
    setJeux(r.jeux)
    setErreur('')
    setEdition(null)
    setOuvert(r.jeu)
    return { ok: true }
  }

  // Sauvegarde : le fichier part de l'état affiché, jamais du stockage brut (une liste abîmée n'est donc pas « sauvegardée »).
  const preparerExport = () => {
    const ms = Date.now()
    const sauvegarde = construireSauvegarde({ jeux, reglages: { machines, region, tri, triSortis, affichage, affichageSortis, theme: choix }, maintenantMs: ms })
    return { texte: JSON.stringify(sauvegarde, null, 2), nom: nomFichier(ms), jour: sauvegarde.exporteLe }
  }
  const marquerExport = (jour) => { const r = ecrireDerniereSauvegarde(jour); if (r.ok) setDerniereSauvegarde(jour); return r }
  // Restauration : fusion (ta liste l'emporte sur un doublon), puis réglages seulement si Antoni les a repris dans l'aperçu.
  const appliquerSauvegarde = (lecture, avecReglages) => {
    const r = avecReglages ? lecture.reglages : null
    const f = fusionner(jeux, lecture.jeux, r?.machines ?? machines)
    if (f.ajoutes > 0) {
      const e = ecrireListe(f.jeux)
      if (!e.ok) return { ok: false, raison: e.raison }
      setJeux(f.jeux)
    }
    if (r) {
      const ecritures = []
      if (r.machines) ecritures.push([ecrireMachines(r.machines), () => setMachines(r.machines)])
      if (r.region) ecritures.push([ecrireRegion(r.region), () => setRegion(r.region)])
      if (r.tri) ecritures.push([ecrireTri(r.tri), () => setTri(r.tri)])
      if (r.triSortis) ecritures.push([ecrireTriSortis(r.triSortis), () => setTriSortis(r.triSortis)])
      if (r.affichage) ecritures.push([ecrireAffichage('avenir', r.affichage), () => setAffichage(r.affichage)])
      if (r.affichageSortis) ecritures.push([ecrireAffichage('sortis', r.affichageSortis), () => setAffichageSortis(r.affichageSortis)])
      if (r.theme) ecritures.push([ecrireChoix(r.theme), () => setChoix(r.theme)])
      for (const [e, appliquer] of ecritures) if (e.ok) appliquer()
      const echec = ecritures.find(([e]) => !e.ok)
      if (echec) return { ok: false, raison: `Liste restaurée, mais un réglage n'est pas enregistré : ${echec[0].raison}` }
    }
    setErreur('')
    return { ok: true, ajoutes: f.ajoutes, presents: f.presents, reglages: !!r }
  }

  const oublierCopieAbimee = () => { const r = oublierAbimee(); if (r.ok) setAbimee(null); return r }

  // Chaque sortie de « À venir » ajoute une entrée d'historique : le geste Retour d'Android y revient au lieu de
  // fermer l'appli (voir lib/navigation.js). Le retour par le bouton passe par history.back() pour rester cohérent.
  const choisirVue = (v, groupe = '') => {
    setGroupeAOuvrir(groupe) // le groupe à déplier à l'arrivée sur Réglages, vidé à chaque autre navigation
    const action = actionHistorique(vue, v)
    if (action === 'ajouter') window.history.pushState({ gtVue: v }, '')
    else if (action === 'remplacer') window.history.replaceState({ gtVue: v }, '')
    else if (action === 'retour') window.history.back()
    setVue(v)
    window.scrollTo(0, 0)
  }
  useEffect(() => {
    // L'entrée de départ porte sa vue, sinon un rechargement perdrait le lien entre l'historique et l'écran.
    window.history.replaceState({ gtVue: vueDepuisEtat(window.history.state) }, '')
    const auRetour = (e) => { setVue(vueDepuisEtat(e.state)); window.scrollTo(0, 0) }
    window.addEventListener('popstate', auRetour)
    return () => window.removeEventListener('popstate', auRetour)
  }, [])
  useEffect(() => { document.title = titreVue(vue) }, [vue])
  const ouvrirSauvegarde = () => { choisirVue('reglages', 'sauvegarde') }
  useEffect(() => {
    if (vue === 'reglages' && groupeAOuvrir) document.getElementById(`groupe-${groupeAOuvrir}`)?.parentElement?.scrollIntoView()
  }, [vue, groupeAOuvrir])

  return (
    <>
    <main className="page" data-barre={vue === 'avenir' && heros.length > 0 && heroHorsEcran ? 'oui' : undefined}>
      <header className="entete">
        {/* Le titre est un bouton : il remonte la page. Le logo en fait partie (une seule cible de 48 px). Le nom accessible garde l'espace
            (« Game Timer ») : un lecteur d'écran lirait le tiret bas à voix haute (« Game underscore Timer »). */}
        <h1>
          <button type="button" className="entete__marque" aria-label="Game Timer, remonter en haut de la page" onClick={remonter}>
            {/* Une image par thème (chronomètre blanc en sombre, noir en clair) : le thème se change aussi dans l'appli, une
                requête `prefers-color-scheme` ne le suivrait pas. Le CSS n'en montre qu'une. */}
            <span className="entete__logo">
              <img className="entete__logo-img entete__logo-img--sombre" src={`${import.meta.env.BASE_URL}entete-sombre.png`} alt="" width="36" height="36" />
              <img className="entete__logo-img entete__logo-img--clair" src={`${import.meta.env.BASE_URL}entete-clair.png`} alt="" width="36" height="36" />
            </span>
            <span>Game<span className="entete__us">_</span>Timer</span>
          </button>
        </h1>
        {/* Actualiser est dans l'en-tête des trois écrans (même place partout), à gauche de « Ajouter un jeu » qui n'existe que sur « À venir ». */}
        {(vue === 'avenir' || jeux.length > 0) && (
          <div className="entete__actions">
            {jeux.length > 0 && <button type="button" className={`bouton bouton--icone bouton--actualiser${majEnCours ? ' bouton--charge' : ''}`} aria-busy={majEnCours}
                aria-label={majEnCours ? 'Actualisation des dates en cours' : `Actualiser les dates${derniereMaj ? `, dernière actualisation le ${jourCourtParis(derniereMaj, maintenant)}` : ''}`}
                onClick={() => actualiserDates()}><Icone nom="actualiser" /></button>}
            {vue === 'avenir' && <button type="button" className="bouton bouton--plein bouton--icone" aria-label="Ajouter un jeu" onClick={() => setFeuille('recherche')}><Icone nom="ajouter" /></button>}
          </div>
        )}
        {vue === 'avenir' && heros.length > 0 && heroHorsEcran && <BarreHeros entree={heros[0]} maintenant={maintenant} onOuvrir={setOuvert} />}
      </header>

      {/* Visible dans toutes les vues : une écriture qui échoue ne doit pas rester cachée dans Réglages. */}
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
      {initiale.ecartees > 0 && <p className="alerte" role="status">{initiale.ecartees} entrée{initiale.ecartees > 1 ? 's' : ''} illisible{initiale.ecartees > 1 ? 's' : ''} de ta liste {initiale.ecartees > 1 ? 'ont été écartées' : 'a été écartée'}.</p>}

      {vue === 'reglages' ? (
        <Reglages groupeAOuvrir={groupeAOuvrir} choixTheme={choix} onTheme={choisirTheme} machines={machines} onMachines={choisirMachines} region={region} onRegion={choisirRegion}
          relais={relais} onRelais={setRelais} code={code} onCode={changerCode} synchro={synchro} onEssai={essai} cleRawg={cleRawg} onCleRawg={setCleRawg} cleSgdb={cleSgdb} onCleSgdb={setCleSgdb}
          jeux={jeux} derniereSauvegarde={derniereSauvegarde} maintenant={maintenant} preparerExport={preparerExport} onExporte={marquerExport} onAppliquerSauvegarde={appliquerSauvegarde} abimee={abimee} onOublierAbimee={oublierCopieAbimee} />
      ) : (
        <>
          {infoMaj && (
            <div className="alerte maj" role="status">
              <div>{infoMaj.map((ligne, i) => <p key={i}>{ligne}</p>)}</div>
              <button type="button" className="bouton bouton--tonal" onClick={() => setInfoMaj(null)}>OK</button>
            </div>
          )}
          {vue === 'avenir' && heros.length > 0 && <Hero sorties={heros} maintenant={maintenant} onOuvrir={setOuvert} onHorsEcran={setHeroHorsEcran} />}

          {/* Pas de titre visible : l'onglet du bas dit déjà où l'on est. Le nom reste pour les lecteurs d'écran. */}
          <section className="liste" aria-label={vue === 'sortis' ? 'Sortis' : 'À venir'}>
            {jeux.length > 0 && (
              <div className="barre-vue">
                <Segments id="choix-affichage" nom="Affichage" valeur={mode} onChoisir={choisirAffichage}
                  options={affichagesProposes(onglet).map(([cle, libelle]) => ({ valeur: cle, libelle, icone: cle, iconeSeule: true }))} />
                {(avecTri || avecConsole) && (
                  <button type="button" className="bouton bouton--icone bouton--filtres" aria-label={nbFiltres > 0 ? `Filtres, ${nbFiltres} actif${nbFiltres > 1 ? 's' : ''}` : 'Filtres'} onClick={() => setFeuille('filtres')}>
                    <Icone nom="filtres" />{nbFiltres > 0 && <span className="compte" aria-hidden="true">{nbFiltres}</span>}
                  </button>
                )}
              </div>
            )}
            {jeux.length === 0 && (
              <div className="vide">
                <p>Aucun jeu. Touche « + » pour en ajouter.</p>
                <button type="button" className="bouton bouton--tonal bouton--avec-icone" onClick={ouvrirSauvegarde}><Icone nom="televerser" taille={20} />Restaurer une sauvegarde</button>
              </div>
            )}
            {jeux.length > 0 && montres.length === 0 && <p className="vide">{onglet === 'sortis' ? "Aucun jeu n'est encore sorti sur toutes tes machines." : 'Aucun jeu à venir : touche « + » pour en ajouter.'}</p>}
            {mode === 'console' && montres.length > 0 && consoleActive && <ParConsole entrees={entreesConsole} machines={machines} active={consoleActive} onChoisir={choisirFiltre} maintenant={maintenant} onOuvrir={setOuvert} />}
            {(mode === 'liste' || enGrille) && montres.length > 0 && visibles.length === 0 && <p className="vide">Rien sur cette console. Filtres › Toutes.</p>}
            {(mode === 'liste' || enGrille) && (
              <ul className={mode === 'grille3' ? 'grille grille--3' : mode === 'grille' ? 'grille' : 'jeux'}>
                {groupes
                  ? groupes.flatMap((g) => [
                    <li key={`periode-${g.cle}`} className="periode"><h3>{g.libelle}<b>{g.jeux.length}</b></h3></li>,
                    ...g.jeux.map((jeu) => <CarteJeu key={cleJeu(jeu)} jeu={jeu} machines={machines} region={region} filtre={filtreActif} maintenant={maintenant} onOuvrir={setOuvert} />),
                  ])
                  : visibles.map((jeu) => (enGrille
                    ? <CarteGrille key={cleJeu(jeu)} jeu={jeu} machines={machines} region={region} filtre={filtreActif} maintenant={maintenant} onOuvrir={setOuvert} dense={mode === 'grille3'} />
                    : <CarteJeu key={cleJeu(jeu)} jeu={jeu} machines={machines} region={region} filtre={filtreActif} maintenant={maintenant} onOuvrir={setOuvert} />))}
              </ul>
            )}
          </section>
        </>
      )}

      {feuille === 'recherche' && (
        <Feuille libelle="Ajouter un jeu" onFermer={() => setFeuille(null)}>
          <Recherche relais={relais} cleRawg={cleRawg} machines={machines} onAjouter={ajouterJeu} onMain={(titre) => { setTitreManuel(titre); setFeuille('manuel') }}
            entete={<Segments nom="Façon d'ajouter" valeur="chercher" onChoisir={(v) => { if (v === 'main') { setTitreManuel(''); setFeuille('manuel') } }}
              options={[{ valeur: 'chercher', libelle: 'Chercher', icone: 'chercher' }, { valeur: 'main', libelle: 'À la main', icone: 'modifier' }]} />} />
        </Feuille>
      )}
      {feuille === 'manuel' && (
        <EditionJeu libelle="Ajouter à la main" initial={brouillonVide(machines, titreManuel)} machines={machines} cleRawg={cleRawg} cleSgdb={cleSgdb} relais={relais}
          etiquette="Jeu introuvable ou sans relais. Discord suit tes dates."
          onEnregistrer={ajouterManuel} onFermer={() => setFeuille(null)} />
      )}
      {edition && (
        <EditionJeu key={cleJeu(edition)} libelle="Modifier la fiche" initial={brouillonDepuisJeu(edition)} machines={machines} cleRawg={cleRawg} cleSgdb={cleSgdb} relais={relais} aideJaquette={edition.source === 'manuel' ? '' : "facultatif, en https ; vide = la jaquette d'origine"} apercu={jaquetteDe(edition, 'cover_big')}
          etiquette={edition.source === 'igdb' ? "Changer les dates fige le jeu : IGDB ne les écrase plus." : ''}
          onEnregistrer={enregistrerEdition} onFermer={() => setEdition(null)} />
      )}
      {feuille === 'filtres' && (
        <Feuille libelle="Filtres" onFermer={() => setFeuille(null)}>
          <h2>Filtres</h2>
          <Filtres machines={machines} filtre={filtreActif} onFiltre={choisirFiltre} tri={triActif} onTri={choisirTri} sortis={enSortis} avecTri={avecTri} avecConsole={avecConsole} />
        </Feuille>
      )}

      {ouvert && <Fiche jeu={jeux.find((j) => cleJeu(j) === cleJeu(ouvert)) ?? ouvert} relais={relais} onReprendre={reprendreDates} onConsolePrevue={choisirConsole} onPrecommande={precommander} machines={machines} region={region} maintenant={maintenant} onFermer={() => setOuvert(null)} onRetirer={retirerJeu} onModifier={(j) => { setOuvert(null); setEdition(j) }} />}

      {retire && (
        <div className="annulation" role="status">
          <span>« {retire.jeu.titre} » retiré.</span>
          <button type="button" className="bouton bouton--tonal" onClick={annulerRetrait}>Annuler</button>
        </div>
      )}
    </main>
    <Navigation actuelle={vue} nombres={{ avenir: avenir.length, sortis: sortis.length }} onChoisir={choisirVue} />
    </>
  )
}
