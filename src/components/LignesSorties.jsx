import LigneSortie from './LigneSortie.jsx'
import { lignesJeu, texteEcartees } from '../lib/lignes.js'

// Les lignes d'un jeu, sans compteur quand `maintenant` est absent (suggestions de la recherche).
export default function LignesSorties({ jeu, machines, region, filtre, maintenant }) {
  const lignes = lignesJeu(jeu, machines, { preferMonde: region === 'monde', filtre })
  // Les sorties à date illisible sont écartées à la lecture : on le dit, sinon « aucune sortie » trompe (vu le 12/12/2026).
  const phrase = texteEcartees(jeu.ecartees)
  const ecartees = phrase && <p className="dim">{phrase}</p>
  if (lignes.length === 0) return <><p className="dim">Aucune sortie annoncée sur tes machines.</p>{ecartees}</>
  return <><ul className="sorties">{lignes.map((l) => <LigneSortie key={`${l.precision}|${l.date}|${l.regionEcrite}`} ligne={l} maintenant={maintenant} />)}</ul>{ecartees}</>
}
