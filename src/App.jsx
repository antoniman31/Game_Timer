import { useEffect, useMemo, useRef, useState } from 'react'
import Recherche from './components/Recherche.jsx'
import Navigation from './components/Navigation.jsx'
import Reglages from './components/Reglages.jsx'
import CarteJeu from './components/CarteJeu.jsx'
import CarteGrille from './components/CarteGrille.jsx'
import Fiche from './components/Fiche.jsx'
import Filtres from './components/Filtres.jsx'
import { useHorloge } from './components/useHorloge.js'
import { lireChoix, ecrireChoix, appliquerTheme } from './lib/theme.js'
import { lireListe, ecrireListe, ajouter, retirer, reinserer, cleJeu } from './lib/liste.js'
import { lireCode, ecrireCode, statutDepot } from './lib/synchro.js'
import { deposerListe, envoyerEssai } from './lib/api.js'
import { lireMachines, ecrireMachines, lireRelais, lireTri, ecrireTri, lireFiltre, ecrireFiltre, lireRegion, ecrireRegion, lireCleRawg, lireAffichage, ecrireAffichage } from './lib/reglages.js'
import { trier, filtrer } from './lib/tri.js'
import { lignesJeu } from './lib/lignes.js'
import { aCompteARebours } from './lib/dates.js'
import { separer } from './lib/sortis.js'

const DELAI_ANNULATION_MS = 5000
const DELAI_DEPOT_MS = 2000

export default function App() {
  const [choix, setChoix] = useState(lireChoix)
  const [initiale] = useState(lireListe)
  const [jeux, setJeux] = useState(initiale.jeux)
  const [machines, setMachines] = useState(lireMachines)
  const [relais, setRelais] = useState(lireRelais)
  const [cleRawg, setCleRawg] = useState(lireCleRawg)
  const [tri, setTri] = useState(lireTri)
  const [filtre, setFiltre] = useState(lireFiltre)
  const [region, setRegion] = useState(lireRegion)
  const [affichage, setAffichage] = useState(lireAffichage)
  const [code, setCode] = useState(lireCode)
  const [synchro, setSynchro] = useState('') // '', 'ok', 'webhook' (refusé par Discord) ou 'echec' : le dernier dépôt de la liste chez le relais
  const [vue, setVue] = useState('avenir') // 'avenir', 'sortis' ou 'reglages'
  const onglet = vue === 'sortis' ? 'sortis' : 'avenir'
  const [ouvert, setOuvert] = useState(null) // jeu dont la fiche est ouverte
  const [erreur, setErreur] = useState(initiale.alerte)
  const [retire, setRetire] = useState(null) // { jeu, position } pendant les 5 s d'annulation
  const minuteurRetrait = useRef(null)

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
      deposerListe(relais, code, { jeux, machines, region }).then((r) => setSynchro(statutDepot(r)), () => setSynchro('echec'))
    }, DELAI_DEPOT_MS)
    return () => clearTimeout(minuteur)
  }, [relais, code, jeux, machines, region])

  const changerCode = (nouveau) => { const r = ecrireCode(nouveau); if (r.ok) { setCode(nouveau); setSynchro('') } return r }
  const essai = () => envoyerEssai(relais, code)

  const preferences = useMemo(() => ({ preferMonde: region === 'monde', filtre }), [region, filtre])
  // Les dates exactes des jeux À VENIR cadencent l'horloge ; le tri se fait ensuite avec l'heure qu'elle donne.
  const datesExactes = useMemo(() => jeux.flatMap((j) => lignesJeu(j, machines, preferences).filter(aCompteARebours).map((l) => l.date)), [jeux, machines, preferences])
  const maintenant = useHorloge(datesExactes)
  const { avenir, sortis } = useMemo(() => separer(jeux, machines, maintenant, preferences), [jeux, machines, maintenant, preferences])
  const montres = onglet === 'sortis' ? sortis : avenir
  const visibles = useMemo(() => trier(filtrer(montres, filtre), tri, machines, maintenant, preferences), [montres, filtre, tri, machines, maintenant, preferences])
  const premier = visibles[0] ? cleJeu(visibles[0]) : ''

  const reglage = (r, appliquer) => { setErreur(r.ok ? '' : r.raison); appliquer() }
  const choisirTheme = (c) => { const r = ecrireChoix(c); setErreur(r.ok ? '' : r.raison); setChoix(c) }
  const choisirMachines = (liste) => { const r = ecrireMachines(liste); setErreur(r.ok ? '' : r.raison); setMachines(r.ok ? r.machines : liste) }
  const choisirTri = (t) => reglage(ecrireTri(t), () => setTri(t))
  const choisirFiltre = (f) => reglage(ecrireFiltre(f), () => setFiltre(f))
  const choisirAffichage = (m) => reglage(ecrireAffichage(m), () => setAffichage(m))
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

  const choisirVue = (v) => { setVue(v); window.scrollTo(0, 0) }

  return (
    <>
    <main className="page">
      <header className="entete">
        <img className="entete__logo" src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width="36" height="36" />
        <h1>Game Timer</h1>
      </header>

      {/* Visible dans toutes les vues : une écriture qui échoue ne doit pas rester cachée dans Réglages. */}
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
      {initiale.ecartees > 0 && <p className="alerte" role="status">{initiale.ecartees} entrée{initiale.ecartees > 1 ? 's' : ''} illisible{initiale.ecartees > 1 ? 's' : ''} de ta liste {initiale.ecartees > 1 ? 'ont été écartées' : 'a été écartée'}.</p>}

      {vue === 'reglages' ? (
        <Reglages choixTheme={choix} onTheme={choisirTheme} machines={machines} onMachines={choisirMachines} region={region} onRegion={choisirRegion}
          relais={relais} onRelais={setRelais} code={code} onCode={changerCode} synchro={synchro} onEssai={essai} cleRawg={cleRawg} onCleRawg={setCleRawg} />
      ) : (
        <>
          {vue === 'avenir' && <Recherche relais={relais} cleRawg={cleRawg} machines={machines} onAjouter={ajouterJeu} />}

          <section className="liste" aria-labelledby="t-liste">
            <h2 id="t-liste">{vue === 'sortis' ? 'Sortis' : 'À venir'}</h2>
            {jeux.length > 0 && (
              <div className="barre-vue">
                <div className="choix" role="group" aria-label="Affichage">
                  <button type="button" className="bouton" aria-pressed={affichage === 'liste'} onClick={() => choisirAffichage('liste')}>Liste</button>
                  <button type="button" className="bouton" aria-pressed={affichage === 'grille'} onClick={() => choisirAffichage('grille')}>Grille</button>
                </div>
              </div>
            )}
            {jeux.length > 0 && <Filtres machines={machines} filtre={filtre} onFiltre={choisirFiltre} tri={tri} onTri={choisirTri} />}
            {jeux.length === 0 && <p className="vide">Aucun jeu pour l'instant : cherche un titre dans « À venir ».</p>}
            {jeux.length > 0 && montres.length === 0 && <p className="vide">{onglet === 'sortis' ? "Aucun jeu n'est encore sorti sur toutes tes machines." : 'Aucun jeu à venir : ajoute un titre ci-dessus.'}</p>}
            {montres.length > 0 && visibles.length === 0 && <p className="vide">Aucun jeu ne sort sur cette console : choisis « Toutes » pour tout revoir.</p>}
            <ul className={affichage === 'grille' ? 'grille' : 'jeux'}>
              {visibles.map((jeu) => (affichage === 'grille'
                ? <CarteGrille key={cleJeu(jeu)} jeu={jeu} machines={machines} region={region} filtre={filtre} maintenant={maintenant} onOuvrir={setOuvert} />
                : <CarteJeu key={cleJeu(jeu)} jeu={jeu} machines={machines} region={region} filtre={filtre} maintenant={maintenant} plusProche={cleJeu(jeu) === premier && tri === 'proche' && onglet === 'avenir'} onRetirer={retirerJeu} onOuvrir={setOuvert} />))}
            </ul>
          </section>
        </>
      )}

      {ouvert && <Fiche jeu={ouvert} machines={machines} region={region} maintenant={maintenant} onFermer={() => setOuvert(null)} onRetirer={retirerJeu} />}

      {retire && (
        <div className="annulation" role="status">
          <span>« {retire.jeu.titre} » retiré.</span>
          <button type="button" className="bouton" onClick={annulerRetrait}>Annuler</button>
        </div>
      )}
    </main>
    <Navigation actuelle={vue} nombres={{ avenir: avenir.length, sortis: sortis.length }} onChoisir={choisirVue} />
    </>
  )
}
