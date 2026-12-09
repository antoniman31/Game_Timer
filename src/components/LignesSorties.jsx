import LigneSortie from './LigneSortie.jsx'
import { lignesJeu } from '../lib/lignes.js'

// Les lignes d'un jeu, sans compteur quand `maintenant` est absent (suggestions de la recherche).
export default function LignesSorties({ jeu, machines, region, filtre, maintenant }) {
  const lignes = lignesJeu(jeu, machines, { preferMonde: region === 'monde', filtre })
  if (lignes.length === 0) return <p className="dim">Aucune sortie annoncée sur tes machines.</p>
  return <ul className="sorties">{lignes.map((l) => <LigneSortie key={`${l.precision}|${l.date}|${l.regionEcrite}`} ligne={l} maintenant={maintenant} />)}</ul>
}
