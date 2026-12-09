import Pastille from './Pastille.jsx'
import { dateRetenue, texteDate } from '../lib/dates.js'

// Une ligne par console, avec la date retenue (Europe d'abord) ; la région est écrite quand ce n'est pas l'Europe.
// `machines` filtre les consoles montrées ; sans filtre, toutes.
export default function LignesSorties({ sorties, machines }) {
  const cles = [...new Set(sorties.map((s) => s.plateforme))].filter((c) => !machines || machines.includes(c))
  if (cles.length === 0) return <p className="dim">Aucune sortie annoncée sur tes machines.</p>
  return (
    <ul className="sorties">
      {cles.map((cle) => {
        const r = dateRetenue(sorties.filter((s) => s.plateforme === cle))
        return (
          <li key={cle}>
            <Pastille cle={cle} />
            <span>{texteDate(r)}{r.regionEcrite ? ` (${r.regionEcrite})` : ''}</span>
          </li>
        )
      })}
    </ul>
  )
}
