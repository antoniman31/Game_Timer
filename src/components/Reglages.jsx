import { useState } from 'react'
import Signature from './Signature.jsx'
import { CHOIX } from '../lib/theme.js'
import { CLES } from '../lib/plateformes.js'
import { ecrireRelais, ecrireCleRawg } from '../lib/reglages.js'
import { testerCleRawg } from '../lib/api.js'

const LIBELLE = { systeme: 'Système', clair: 'Clair', sombre: 'Sombre' }

export default function Reglages({ choixTheme, onTheme, machines, onMachines, region, onRegion, relais, onRelais, cleRawg, onCleRawg, erreur }) {
  const [adresse, setAdresse] = useState(relais)
  const [retourRelais, setRetourRelais] = useState('')
  const [cle, setCle] = useState(cleRawg)
  const [retourCle, setRetourCle] = useState('')

  const enregistrer = (e) => {
    e.preventDefault()
    const r = ecrireRelais(adresse)
    if (r.ok) { onRelais(r.adresse); setAdresse(r.adresse); setRetourRelais('Adresse enregistrée.') } else setRetourRelais(r.raison)
  }

  const enregistrerCle = (e) => {
    e.preventDefault()
    const r = ecrireCleRawg(cle)
    if (r.ok) { onCleRawg(cle.trim()); setRetourCle(cle.trim() ? 'Clé enregistrée.' : 'Clé effacée.') } else setRetourCle(r.raison)
  }
  const tester = async () => {
    setRetourCle('Test en cours…')
    try { await testerCleRawg(cle.trim()); setRetourCle('RAWG accepte cette clé.') } catch (e) { setRetourCle(e.message) }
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

      <h3 id="t-region">Région prioritaire</h3>
      <div className="choix" role="group" aria-labelledby="t-region">
        <button type="button" className="bouton" aria-pressed={region === 'europe'} onClick={() => onRegion('europe')}>Europe</button>
        <button type="button" className="bouton" aria-pressed={region === 'monde'} onClick={() => onRegion('monde')}>Monde</button>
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

      <h3 id="t-rawg">Clé RAWG (repli, facultative)</h3>
      <form onSubmit={enregistrerCle} className="relais">
        <label className="champ">
          <span className="champ__libelle">Clé RAWG</span>
          <input type="password" value={cle} onChange={(e) => setCle(e.target.value)} autoComplete="off" spellCheck="false" />
        </label>
        <div className="choix">
          <button type="submit" className="bouton">Enregistrer</button>
          <button type="button" className="bouton" onClick={tester} disabled={!cle.trim()}>Tester</button>
        </div>
      </form>
      {retourCle && <p role="status" className="dim">{retourCle}</p>}

      {erreur && <p className="erreur" role="alert">{erreur}</p>}

      <h3>À propos</h3>
      <Signature />
    </section>
  )
}
