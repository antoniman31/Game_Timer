import { couleurDe } from '../lib/plateformes.js'

const TRIS = [['proche', 'Sortie proche'], ['titre', 'Titre'], ['ajout', 'Ajout']]

// Tri et filtre par console. Le filtre actif prend la couleur de sa console (--console), « Toutes » celle de l'accent.
export default function Filtres({ machines, filtre, onFiltre, tri, onTri }) {
  return (
    <div className="filtres">
      <div className="choix" role="group" aria-label="Trier par">
        {TRIS.map(([cle, libelle]) => <button key={cle} type="button" className="bouton" aria-pressed={tri === cle} onClick={() => onTri(cle)}>{libelle}</button>)}
      </div>
      <div className="choix" role="group" aria-label="Filtrer par console">
        <button type="button" className="bouton" aria-pressed={filtre === ''} onClick={() => onFiltre('')}>Toutes</button>
        {machines.map((cle) => <button key={cle} type="button" className="bouton bouton--console" style={{ '--console': couleurDe(cle) }} aria-pressed={filtre === cle} onClick={() => onFiltre(filtre === cle ? '' : cle)}>{cle}</button>)}
      </div>
    </div>
  )
}
