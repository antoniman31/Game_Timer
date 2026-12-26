import { couleurDe } from '../lib/plateformes.js'
import Segments from './Segments.jsx'

const TRIS = [['proche', 'Sortie proche'], ['titre', 'Titre'], ['ajout', 'Ajout']]
// « Sortis » : tout est déjà sorti, l'ordre utile est celui des dates de sortie.
const TRIS_SORTIS = [['recents', 'Récents'], ['anciens', 'Anciens'], ['titre', 'Titre'], ['ajout', 'Ajout']]

// Tri et filtre par console, dans la feuille « Filtres ». Le filtre actif prend la couleur de sa console (--console), « Toutes » celle
// de l'accent. « Par console » n'a ni tri ni filtre (ses boutons font le filtre).
export default function Filtres({ machines, filtre, onFiltre, tri, onTri, avecTri = true, avecConsole = true, sortis = false }) {
  return (
    <div className="filtres">
      {avecTri && <Segments nom="Trier par" valeur={tri} onChoisir={onTri} options={(sortis ? TRIS_SORTIS : TRIS).map(([valeur, libelle]) => ({ valeur, libelle }))} />}
      {avecConsole && <div className="choix" role="group" aria-label="Filtrer par console">
        <button type="button" className="bouton" aria-pressed={filtre === ''} onClick={() => onFiltre('')}>Toutes</button>
        {machines.map((cle) => <button key={cle} type="button" className="bouton bouton--console" style={{ '--console': couleurDe(cle) }} aria-pressed={filtre === cle} onClick={() => onFiltre(filtre === cle ? '' : cle)}>{cle}</button>)}
      </div>}
    </div>
  )
}
