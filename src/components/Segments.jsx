import { useRef } from 'react'
import Icone from './Icone.jsx'

// Choix exclusif parmi 2 à 4 options (thème, région, affichage, tri) : une barre découpée, l'option choisie est en couleur. Sans icône, elle est
// aussi cochée ; avec une icône par option (`icone`), l'icône passe au-dessus du libellé et la couleur suffit à marquer le choix.
// Groupe de boutons radio : une seule option dans l'ordre de tabulation, les flèches changent le choix (comme un <input type="radio">).
export default function Segments({ nom, valeur, options, onChoisir, id, hidden }) {
  const avecIcones = options.some((o) => o.icone)
  const seuls = options.every((o) => o.iconeSeule) // icônes seules : le libellé devient le nom accessible, et la barre garde des segments de 48 px
  const refs = useRef([])
  const touche = (e, i) => {
    const pas = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!pas) return
    e.preventDefault()
    const j = (i + pas + options.length) % options.length
    onChoisir(options[j].valeur)
    refs.current[j]?.focus()
  }
  return (
    <div id={id} hidden={hidden} className={avecIcones ? (seuls ? 'segments segments--icones segments--seuls' : 'segments segments--icones') : options.length > 4 ? 'segments segments--grille' : 'segments'} role="radiogroup" aria-label={nom}>
      {options.map((o, i) => (
        <button key={o.valeur} ref={(el) => { refs.current[i] = el }} type="button" role="radio" className="segment" aria-label={o.iconeSeule ? o.libelle : undefined} aria-checked={valeur === o.valeur} tabIndex={valeur === o.valeur ? 0 : -1} onClick={() => onChoisir(o.valeur)} onKeyDown={(e) => touche(e, i)}>
          {o.icone ? <Icone nom={o.icone} taille={20} /> : valeur === o.valeur && <Icone nom="coche" taille={20} />}{!o.iconeSeule && o.libelle}
        </button>
      ))}
    </div>
  )
}
