import Pastille from './Pastille.jsx'
import { Compteur } from './Compteur.jsx'
import { aCompteARebours, libelleDate } from '../lib/dates.js'

// Une ligne = les pastilles des consoles qui sortent ce jour-là, la date, puis le compteur si la date est exacte.
// Une date vague montre son texte et jamais de compte à rebours.
// Le contenu est partagé avec les cartes de choix de la console prévue (CartesSortie), qui le montrent dans un bouton : rien que des <span>.
export function ContenuSortie({ ligne, maintenant, signe = null }) {
  return (
    <>
      <span className="ligne__pastilles">{ligne.cles.map((cle) => <Pastille key={cle} cle={cle} />)}</span>
      <span className="ligne__date">{signe && <><s><span className="cache">ancienne date </span>{libelleDate(signe.de, maintenant)}</s> → </>}{libelleDate(ligne, maintenant)}{ligne.regionEcrite ? ` (${ligne.regionEcrite})` : ''}{ligne.source === 'rawg' ? ' · source RAWG' : ''}</span>
      {signe && <span className={`signe signe--${signe.sorte}`}>{signe.sorte === 'vague' ? signe.libelle : signe.court}</span>}
      {maintenant !== undefined && aCompteARebours(ligne) && <Compteur iso={ligne.date} maintenant={maintenant} />}
    </>
  )
}

export default function LigneSortie(props) {
  return <li className="ligne"><ContenuSortie {...props} /></li>
}
