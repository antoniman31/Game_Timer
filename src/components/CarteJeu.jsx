import LigneJeu from './LigneJeu.jsx'
import { lignesJeu, resumerLignes, texteEcartees, achatAilleurs, consoleAchat } from '../lib/lignes.js'
import { aujourdhuiParis } from '../lib/dates.js'

// Une ligne de la liste (« À venir ») ou de « Sortis ». Un liseré de la couleur de la console quand le jeu n'en montre qu'une seule.
export default function CarteJeu({ jeu, machines, region, filtre, maintenant, onOuvrir }) {
  const lignes = lignesJeu(jeu, machines, { preferMonde: region === 'monde', filtre })
  const seule = lignes.length > 0 && new Set(lignes.flatMap((l) => l.cles)).size === 1 ? lignes[0].cles[0] : ''
  const { ligne, plus } = resumerLignes(lignes, aujourdhuiParis(maintenant))
  // Les sorties écartées (date illisible) se disent : sans la phrase, « aucune sortie » trompe (vu le 12/12/2026).
  return <LigneJeu jeu={jeu} ligne={ligne} plus={plus} consoleUnique={seule} achat={jeu.precommande ? '' : achatAilleurs(jeu, machines, filtre)} teinte={consoleAchat(jeu, machines)} note={ligne ? '' : texteEcartees(jeu.ecartees)} maintenant={maintenant} onOuvrir={onOuvrir} />
}
