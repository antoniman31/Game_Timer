import Pastille from './Pastille.jsx'
import { Compteur } from './Compteur.jsx'
import { aCompteARebours, texteDate } from '../lib/dates.js'

// Une ligne = les pastilles des consoles qui sortent ce jour-là, la date, puis le compteur si la date est exacte.
// Une date vague montre son texte et jamais de compte à rebours.
export default function LigneSortie({ ligne, maintenant }) {
  return (
    <li className="ligne">
      <span className="ligne__pastilles">{ligne.cles.map((cle) => <Pastille key={cle} cle={cle} />)}</span>
      <span className="ligne__date">{texteDate(ligne)}{ligne.regionEcrite ? ` (${ligne.regionEcrite})` : ''}{ligne.source === 'rawg' ? ' · source RAWG' : ''}</span>
      {maintenant !== undefined && aCompteARebours(ligne) && <Compteur iso={ligne.date} maintenant={maintenant} />}
    </li>
  )
}
