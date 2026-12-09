import { useEffect, useState } from 'react'
import Signature from './components/Signature.jsx'
import { CHOIX, lireChoix, ecrireChoix, appliquerTheme } from './lib/theme.js'

const LIBELLE = { systeme: 'Système', clair: 'Clair', sombre: 'Sombre' }

export default function App() {
  const [choix, setChoix] = useState(lireChoix)
  const [erreur, setErreur] = useState('')

  // « Système » doit suivre l'appareil en direct : on réapplique quand son réglage change.
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: light)')
    const appliquer = () => appliquerTheme(choix, document, mq.matches)
    appliquer()
    mq.addEventListener('change', appliquer)
    return () => mq.removeEventListener('change', appliquer)
  }, [choix])

  const choisir = (c) => {
    const r = ecrireChoix(c)
    setErreur(r.ok ? '' : r.raison)
    setChoix(c) // le thème change même si l'écriture échoue : il ne durera juste pas
  }

  return (
    <main className="page">
      <header className="entete"><h1>Game Timer</h1></header>
      <p className="vide">Aucun jeu pour l'instant. La recherche arrive dans une prochaine version.</p>

      <section className="reglages" aria-labelledby="t-reglages">
        <h2 id="t-reglages">Réglages</h2>
        <h3 id="t-theme">Thème</h3>
        <div className="choix" role="group" aria-labelledby="t-theme">
          {CHOIX.map((c) => (
            <button key={c} type="button" className="bouton" aria-pressed={choix === c} onClick={() => choisir(c)}>{LIBELLE[c]}</button>
          ))}
        </div>
        {erreur && <p className="erreur" role="alert">{erreur}</p>}
        <h3>À propos</h3>
        <Signature />
      </section>
    </main>
  )
}
