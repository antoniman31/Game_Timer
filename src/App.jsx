import { useEffect, useState } from 'react'
import Recherche from './components/Recherche.jsx'
import Reglages from './components/Reglages.jsx'
import LignesSorties from './components/LignesSorties.jsx'
import { lireChoix, ecrireChoix, appliquerTheme } from './lib/theme.js'
import { lireListe, ecrireListe, ajouter, retirer } from './lib/liste.js'
import { lireMachines, ecrireMachines, lireRelais } from './lib/reglages.js'
import { urlJaquette } from './lib/igdb.js'

export default function App() {
  const [choix, setChoix] = useState(lireChoix)
  const [initiale] = useState(lireListe)
  const [jeux, setJeux] = useState(initiale.jeux)
  const [machines, setMachines] = useState(lireMachines)
  const [relais, setRelais] = useState(lireRelais)
  const [erreur, setErreur] = useState(initiale.alerte)

  // « Système » doit suivre l'appareil en direct : on réapplique quand son réglage change.
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: light)')
    const appliquer = () => appliquerTheme(choix, document, mq.matches)
    appliquer()
    mq.addEventListener('change', appliquer)
    return () => mq.removeEventListener('change', appliquer)
  }, [choix])

  const choisirTheme = (c) => {
    const r = ecrireChoix(c)
    setErreur(r.ok ? '' : r.raison)
    setChoix(c) // le thème change même si l'écriture échoue : il ne durera juste pas
  }

  const choisirMachines = (liste) => {
    const r = ecrireMachines(liste)
    setErreur(r.ok ? '' : r.raison)
    setMachines(r.ok ? r.machines : liste)
  }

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

  const retirerJeu = (id) => {
    const suite = retirer(jeux, id)
    const e = ecrireListe(suite)
    if (!e.ok) { setErreur(e.raison); return }
    setJeux(suite)
    setErreur('')
  }

  return (
    <main className="page">
      <header className="entete"><h1>Game Timer</h1></header>

      {initiale.ecartees > 0 && <p className="alerte" role="status">{initiale.ecartees} entrée{initiale.ecartees > 1 ? 's' : ''} illisible{initiale.ecartees > 1 ? 's' : ''} de ta liste {initiale.ecartees > 1 ? 'ont été écartées' : 'a été écartée'}.</p>}

      <Recherche relais={relais} machines={machines} onAjouter={ajouterJeu} />

      <section className="liste" aria-labelledby="t-liste">
        <h2 id="t-liste">Ma liste</h2>
        {jeux.length === 0 && <p className="vide">Aucun jeu pour l'instant : cherche un titre ci-dessus.</p>}
        <ul className="jeux">
          {jeux.map((jeu) => (
            <li key={jeu.igdbId} className="jeu">
              {jeu.jaquette ? <img src={urlJaquette(jeu.jaquette, 'cover_small')} alt="" width="45" height="64" loading="lazy" /> : <span className="sans-jaquette" aria-hidden="true" />}
              <div className="jeu__texte">
                <b>{jeu.titre}</b>
                {jeu.horsMachines && <span className="dim"> · hors de tes machines</span>}
                <LignesSorties sorties={jeu.sorties} machines={jeu.horsMachines ? undefined : machines} />
              </div>
              <button type="button" className="bouton" onClick={() => retirerJeu(jeu.igdbId)} aria-label={`Retirer ${jeu.titre}`}>Retirer</button>
            </li>
          ))}
        </ul>
      </section>

      <Reglages choixTheme={choix} onTheme={choisirTheme} machines={machines} onMachines={choisirMachines} relais={relais} onRelais={setRelais} erreur={erreur} />
    </main>
  )
}
