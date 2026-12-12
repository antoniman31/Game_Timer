import LigneJeu from './LigneJeu.jsx'

// Ligne de l'agenda et de « Par console » : la même ligne à deux étages que la liste, pour une entrée déjà choisie (jeu + ligne).
// Une date vague ou « à annoncer » montre son texte, jamais de compte à rebours. Les notes (prochain message Discord,
// « aussi sur ») sont dans le héros et la fiche, plus sur la ligne.
export default function Rangee({ entree, maintenant, onOuvrir }) {
  return <LigneJeu jeu={entree.jeu} ligne={entree.ligne} maintenant={maintenant} onOuvrir={onOuvrir} />
}
