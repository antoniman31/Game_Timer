import { couleurDe } from '../lib/plateformes.js'

const TRIS = [['proche', 'Sortie proche'], ['titre', 'Titre'], ['ajout', 'Ajout']]

// Tri et filtre par console, dans la feuille « Filtres ». Le filtre actif prend la couleur de sa console (--console), « Toutes » celle
// de l'accent. L'agenda n'a pas de tri (il groupe par date) ; « Par console » n'a ni tri ni filtre (ses boutons font le filtre).
export default function Filtres({ machines, filtre, onFiltre, tri, onTri, avecTri = true, avecConsole = true }) {
  return (
    <div className="filtres">
      {avecTri && <div className="choix" role="group" aria-label="Trier par">
        {TRIS.map(([cle, libelle]) => <button key={cle} type="button" className="bouton" aria-pressed={tri === cle} onClick={() => onTri(cle)}>{libelle}</button>)}
      </div>}
      {avecConsole && <div className="choix" role="group" aria-label="Filtrer par console">
        <button type="button" className="bouton" aria-pressed={filtre === ''} onClick={() => onFiltre('')}>Toutes</button>
        {machines.map((cle) => <button key={cle} type="button" className="bouton bouton--console" style={{ '--console': couleurDe(cle) }} aria-pressed={filtre === cle} onClick={() => onFiltre(filtre === cle ? '' : cle)}>{cle}</button>)}
      </div>}
    </div>
  )
}
