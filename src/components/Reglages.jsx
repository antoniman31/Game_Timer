import { useState } from 'react'
import Signature from './Signature.jsx'
import { CHOIX } from '../lib/theme.js'
import { CLES } from '../lib/plateformes.js'
import { ecrireRelais, ecrireCleRawg } from '../lib/reglages.js'
import { testerCleRawg } from '../lib/api.js'
import { genererCode, normaliserCode } from '../lib/synchro.js'

const LIBELLE = { systeme: 'Système', clair: 'Clair', sombre: 'Sombre' }

export default function Reglages({ choixTheme, onTheme, machines, onMachines, region, onRegion, relais, onRelais, code, onCode, synchro, onEssai, cleRawg, onCleRawg }) {
  const [adresse, setAdresse] = useState(relais)
  const [retourRelais, setRetourRelais] = useState('')
  const [cle, setCle] = useState(cleRawg)
  const [retourCle, setRetourCle] = useState('')
  const [codeVisible, setCodeVisible] = useState(false)
  const [saisie, setSaisie] = useState('')
  const [retourCode, setRetourCode] = useState('')
  const [enCours, setEnCours] = useState(false)

  const generer = () => {
    const r = onCode(genererCode())
    setRetourCode(r.ok ? 'Code généré. Garde-le : il ouvre ta liste sur un autre appareil.' : r.raison)
    setCodeVisible(false)
  }
  const reprendre = (e) => {
    e.preventDefault()
    const c = normaliserCode(saisie)
    if (!c) { setRetourCode('Ce code est invalide : il fait 26 caractères (chiffres et lettres, sans I, L, O ni U). Recopie-le en entier.'); return }
    const r = onCode(c)
    setRetourCode(r.ok ? 'Code enregistré.' : r.raison)
    if (r.ok) setSaisie('')
  }
  const essayer = async () => {
    setEnCours(true); setRetourCode('Envoi du message TEST…')
    try { await onEssai(); setRetourCode('Message TEST envoyé dans le salon Discord.') } catch (e) { setRetourCode(e.message) }
    setEnCours(false)
  }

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

      <section className="carte">
      <h3 id="t-theme">Thème</h3>
      <div className="choix" role="group" aria-labelledby="t-theme">
        {CHOIX.map((c) => (
          <button key={c} type="button" className="bouton" aria-pressed={choixTheme === c} onClick={() => onTheme(c)}>{LIBELLE[c]}</button>
        ))}
      </div>
      </section>

      <section className="carte">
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
      </section>

      <section className="carte">
      <h3 id="t-region">Région prioritaire</h3>
      <div className="choix" role="group" aria-labelledby="t-region">
        <button type="button" className="bouton" aria-pressed={region === 'europe'} onClick={() => onRegion('europe')}>Europe</button>
        <button type="button" className="bouton" aria-pressed={region === 'monde'} onClick={() => onRegion('monde')}>Monde</button>
      </div>
      </section>

      <section className="carte">
      <h3 id="t-relais">Relais</h3>
      <form onSubmit={enregistrer} className="relais">
        <label className="champ">
          <span className="champ__libelle">Adresse du relais (https)</span>
          <input type="url" value={adresse} onChange={(e) => setAdresse(e.target.value)} autoComplete="off" spellCheck="false" placeholder="https://game-timer-proxy.….workers.dev" />
        </label>
        <button type="submit" className="bouton">Enregistrer</button>
      </form>
      {retourRelais && <p role="status" className="dim">{retourRelais}</p>}
      </section>

      <section className="carte">
      <h3 id="t-code">Liste et Discord</h3>
      <p className="dim">Le relais garde une copie de ta liste pour le message de 5 h 30. Elle n'est lisible qu'avec ton code.</p>
      {code ? (
        <div className="choix">
          <button type="button" className="bouton" aria-pressed={codeVisible} onClick={() => setCodeVisible(!codeVisible)}>{codeVisible ? 'Masquer le code' : 'Afficher le code'}</button>
          <button type="button" className="bouton" onClick={essayer} disabled={enCours || !relais}>Message TEST</button>
        </div>
      ) : (
        <div className="choix"><button type="button" className="bouton" onClick={generer}>Générer mon code</button></div>
      )}
      {code && codeVisible && <p className="code" aria-label="Ton code de liste">{code}</p>}
      {code && <p className="dim" role="status">{!relais ? 'Renseigne l\'adresse du relais pour envoyer ta liste.' : synchro === 'webhook' ? 'Discord refuse le webhook du salon (supprimé ou révoqué) : crée-en un nouveau et remplace le secret DISCORD_WEBHOOK_URL du Worker.' : synchro === 'echec' ? 'Liste non envoyée au relais : vérifie ta connexion, elle sera renvoyée au prochain changement.' : synchro === 'ok' ? 'Liste envoyée au relais.' : 'Liste pas encore envoyée.'}</p>}
      <form onSubmit={reprendre} className="relais">
        <label className="champ">
          <span className="champ__libelle">Reprendre un code existant</span>
          <input type="text" value={saisie} onChange={(e) => setSaisie(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck="false" />
        </label>
        <button type="submit" className="bouton" disabled={!saisie.trim()}>Utiliser ce code</button>
      </form>
      {retourCode && <p role="status" className="dim">{retourCode}</p>}
      </section>

      <section className="carte">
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
      </section>

      <section className="carte">
      <h3>À propos</h3>
      <Signature />
      </section>
    </section>
  )
}
