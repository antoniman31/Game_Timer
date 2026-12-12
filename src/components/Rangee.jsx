import Pastille from './Pastille.jsx'
import { jaquetteDe } from '../lib/igdb.js'
import { Compteur } from './Compteur.jsx'
import { aCompteARebours, progression, texteDate } from '../lib/dates.js'
import { prochainMessage, texteMessage } from '../lib/agenda.js'

// Ligne dense de l'agenda et de « Par console » : titre (bouton vers la fiche), pastilles, date, compteur, barre de progression et
// prochain message Discord. Une date vague ou « à annoncer » montre son texte, jamais de compte à rebours ni de barre.
export default function Rangee({ entree, maintenant, onOuvrir }) {
  const { jeu, ligne, aussi } = entree
  const exacte = aCompteARebours(ligne)
  const pct = exacte ? Math.round(progression(ligne.date, maintenant, jeu.annonce) * 100) : 0
  const url = jaquetteDe(jeu, 'cover_big')
  const message = exacte ? texteMessage(prochainMessage(ligne.date, maintenant), maintenant) : ''
  return (
    <li className="rangee">
      <div className="jaquette jaquette--petite">{url ? <img src={url} alt="" loading="lazy" /> : null}</div>
      <div className="rangee__corps">
        <button type="button" className="lien-fiche rangee__titre" onClick={() => onOuvrir(jeu)} aria-label={`Ouvrir la fiche de ${jeu.titre}`}>{jeu.titre}</button>
        <span className="ligne">
          <span className="ligne__pastilles">{ligne.cles.map((cle) => <Pastille key={cle} cle={cle} />)}</span>
          <span>{texteDate(ligne)}</span>
          {exacte && <Compteur iso={ligne.date} maintenant={maintenant} />}
        </span>
        {exacte && <span className="barre" role="progressbar" aria-label="Avancement vers la sortie" aria-valuemin="0" aria-valuemax="100" aria-valuenow={pct}><span className="barre__rempli" style={{ width: `${pct}%` }} /></span>}
        {message && <span className="dim rangee__note">Prochain message Discord : {message}</span>}
        {aussi?.length > 0 && <span className="dim rangee__note">Aussi sur {aussi.join(', ')}</span>}
      </div>
    </li>
  )
}
