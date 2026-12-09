import { useState } from 'react'
import Rangee from './Rangee.jsx'

// Agenda : les jeux regroupés par distance (cette semaine, ce mois-ci, plus tard, date vague, à annoncer). Les titres de groupe
// restent collés sous l'en-tête pendant le défilement ; « Plus tard » est replié (son nombre reste visible), sauf s'il est seul.
export default function Agenda({ groupes, maintenant, onOuvrir }) {
  const [depliees, setDepliees] = useState({ plus: false })
  return (
    <div className="agenda">
      {groupes.map((g) => {
        const repliable = g.cle === 'plus' && groupes.length > 1
        const ouvert = !repliable || depliees[g.cle]
        return (
          <section key={g.cle} className="agenda__groupe" aria-label={g.titre}>
            <h3 className="agenda__titre">
              {repliable
                ? <button type="button" className="agenda__bascule" aria-expanded={ouvert} onClick={() => setDepliees((d) => ({ ...d, [g.cle]: !d[g.cle] }))}>{g.titre} ({g.elements.length})<span aria-hidden="true">{ouvert ? ' ▾' : ' ▸'}</span></button>
                : <>{g.titre} ({g.elements.length})</>}
            </h3>
            {ouvert && <ul className="jeux">{g.elements.map((e) => <Rangee key={`${e.jeu.source}:${e.jeu.igdbId}`} entree={e} maintenant={maintenant} onOuvrir={onOuvrir} />)}</ul>}
          </section>
        )
      })}
    </div>
  )
}
