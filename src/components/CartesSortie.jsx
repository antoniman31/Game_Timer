import { useRef } from 'react'
import { ContenuSortie } from './LigneSortie.jsx'
import { libelleDate } from '../lib/dates.js'

// Dates d'un jeu qui sort sur plusieurs consoles : chaque carte est aussi le choix de la console prévue (un bouton radio), « Aucune » la retire.
// Groupe de boutons radio comme Segments : une seule option dans l'ordre de tabulation, les flèches changent le choix.
// Le nom accessible d'une carte est la console et sa date : le détail (compteur, report) se lit dans l'en-tête de la fiche.
export default function CartesSortie({ lignes, prevue, maintenant, signeDe, onChoisir }) {
  const refs = useRef([])
  const choix = [...lignes.map((l) => l.cles[0]), '']
  const touche = (e, i) => {
    const pas = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!pas) return
    e.preventDefault()
    const j = (i + pas + choix.length) % choix.length
    onChoisir(choix[j])
    refs.current[j]?.focus()
  }
  const props = (cle, i) => ({
    ref: (el) => { refs.current[i] = el },
    type: 'button', role: 'radio', 'aria-checked': prevue === cle, tabIndex: prevue === cle ? 0 : -1,
    onClick: () => onChoisir(cle), onKeyDown: (e) => touche(e, i),
  })
  return (
    <div className="cartes-sortie" role="radiogroup" aria-label="Console prévue">
      {lignes.map((l, i) => {
        const cle = l.cles[0]
        return (
          <button key={cle} {...props(cle, i)} className="carte-sortie" aria-label={`${cle}, ${libelleDate(l, maintenant)}`}>
            <span className="carte-sortie__rond" aria-hidden="true" />
            <ContenuSortie ligne={l} maintenant={maintenant} signe={signeDe(l)} />
            {prevue === cle && <small className="carte-sortie__ma" aria-hidden="true">Ma console</small>}
          </button>
        )
      })}
      <button {...props('', lignes.length)} className="carte-sortie carte-sortie--aucune">
        <span className="carte-sortie__rond" aria-hidden="true" />Aucune
      </button>
    </div>
  )
}
