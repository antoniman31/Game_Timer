import Icone from './Icone.jsx'
import { styleConsole } from '../lib/plateformes.js'

// Repère « achat prévu sur une autre console » : sous un filtre de console, la carte montre la date de la console filtrée, et ce panier,
// teinté de la console d'achat prévue, dit où le jeu sera acheté. Une icône seule, posée dans le coin de la jaquette (liste et grille) : elle ne prend
// aucune place dans la ligne, donc la carte garde sa hauteur à toute largeur et à tout agrandissement du texte.
// Dans la liste il porte son nom ; dans la grille la carte est un seul bouton, son nom le dit (`decor`).
export default function Achat({ cle, decor = false }) {
  const nom = `Achat prévu sur ${cle}`
  return (
    <span className="achat" style={styleConsole(cle)} {...(decor ? { 'aria-hidden': 'true' } : { role: 'img', 'aria-label': nom })}>
      <Icone nom="precommande" taille={decor ? 22 : 16} />
    </span>
  )
}
