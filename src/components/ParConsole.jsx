import Rangee from './Rangee.jsx'
import { couleurDe } from '../lib/plateformes.js'

// « Par console » : un bouton par machine cochée (à la place du filtre), puis les jeux de cette console. Un jeu qui sort aussi
// ailleurs le dit sous sa ligne, pour qu'il ne disparaisse pas des autres consoles sans prévenir.
export default function ParConsole({ entrees, machines, active, onChoisir, maintenant, onOuvrir }) {
  return (
    <div className="par-console">
      <div className="choix" role="group" aria-label="Console">
        {machines.map((cle) => <button key={cle} type="button" className="bouton bouton--console" style={{ '--console': couleurDe(cle) }} aria-pressed={active === cle} onClick={() => onChoisir(cle)}>{cle}</button>)}
      </div>
      {entrees.length === 0
        ? <p className="vide">Aucun jeu à venir sur {active}.</p>
        : <ul className="jeux">{entrees.map((e) => <Rangee key={`${e.jeu.source}:${e.jeu.igdbId}`} entree={e} maintenant={maintenant} onOuvrir={onOuvrir} />)}</ul>}
    </div>
  )
}
