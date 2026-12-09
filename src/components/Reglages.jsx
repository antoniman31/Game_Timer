import { useState } from 'react'
import Signature from './Signature.jsx'
import { CHOIX } from '../lib/theme.js'
import { CLES } from '../lib/plateformes.js'
import { ecrireRelais } from '../lib/reglages.js'

const LIBELLE = { systeme: 'Système', clair: 'Clair', sombre: 'Sombre' }

export default function Reglages({ choixTheme, onTheme, machines, onMachines, relais, onRelais, erreur }) {
  const [adresse, setAdresse] = useState(relais)
  const [retourRelais, setRetourRelais] = useState('')

  const enregistrer = (e) => {
    e.preventDefault()
    const r = ecrireRelais(adresse)
    if (r.ok) { onRelais(r.adresse); setAdresse(r.adresse); setRetourRelais('Adresse enregistrée.') } else setRetourRelais(r.raison)
  }

  return (
    <section className="reglages" aria-labelledby="t-reglages">
      <h2 id="t-reglages">Réglages</h2>

      <h3 id="t-theme">Thème</h3>
      <div className="choix" role="group" aria-labelledby="t-theme">
        {CHOIX.map((c) => (
          <button key={c} type="button" className="bouton" aria-pressed={choixTheme === c} onClick={() => onTheme(c)}>{LIBELLE[c]}</button>
        ))}
      </div>

      <h3 id="t-machines">Mes machines</h3>
      <div className="choix" role="group" aria-labelledby="t-machines">
        {CLES.map((cle) => {
          const cochee = machines.includes(cle)
          // Une machine reste toujours cochée : sans machine, plus aucun jeu ne serait suivi.
          const derniere = cochee && machines.length === 1
          return (
            <button key={cle} type="button" className="bouton" aria-pressed={cochee} aria-disabled={derniere} onClick={() => !derniere && onMachines(cochee ? machines.filter((m) => m !== cle) : [...machines, cle])}>{cle}</button>
          )
        })}
      </div>

      <h3 id="t-relais">Relais</h3>
      <form onSubmit={enregistrer} className="relais">
        <label className="champ">
          <span className="champ__libelle">Adresse du relais (https)</span>
          <input type="url" value={adresse} onChange={(e) => setAdresse(e.target.value)} autoComplete="off" spellCheck="false" placeholder="https://game-timer-proxy.….workers.dev" />
        </label>
        <button type="submit" className="bouton">Enregistrer</button>
      </form>
      {retourRelais && <p role="status" className="dim">{retourRelais}</p>}

      {erreur && <p className="erreur" role="alert">{erreur}</p>}

      <h3>À propos</h3>
      <Signature />
    </section>
  )
}
