import { useEffect, useRef } from 'react'
import Icone from './Icone.jsx'

// Jaquette en grand, par-dessus la fiche. Second <dialog> natif : Échap (ou le geste Retour d'Android) ne ferme que lui, la fiche
// reste dessous. Un appui n'importe où ferme aussi : le bouton n'a donc pas de gestionnaire à lui, son clic remonte au dialogue
// (sinon la fermeture serait demandée deux fois).
export default function ImageGrande({ url, titre, onFermer }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    return () => { if (d?.open) d.close() }
  }, [])
  // React fait remonter `close` du dialogue imbriqué jusqu'au `onClose` de la fiche : sans ce stopPropagation, fermer l'image fermait aussi la fiche.
  const fermer = (e) => { e.stopPropagation(); onFermer() }
  return (
    <dialog ref={ref} className="image-grande" aria-label={`Jaquette de ${titre}`} onClose={fermer} onClick={onFermer}>
      <img src={url} alt={`Jaquette de ${titre}`} />
      <button type="button" className="bouton bouton--tonal bouton--icone image-grande__fermer" aria-label="Fermer l'image"><Icone nom="fermer" /></button>
    </dialog>
  )
}
