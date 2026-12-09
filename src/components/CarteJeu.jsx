import LignesSorties from './LignesSorties.jsx'
import { Tuiles } from './Compteur.jsx'
import { jaquetteDe } from '../lib/igdb.js'
import { lignesJeu } from '../lib/lignes.js'
import { aCompteARebours } from '../lib/dates.js'
import { couleurDe } from '../lib/plateformes.js'

// Carte d'un jeu : jaquette (cadre réservé au rapport 264 × 374 d'IGDB, sans saut de mise en page), titre, une ligne par date.
// Un liseré de la couleur de la console quand le jeu n'en montre qu'une seule. Les tuiles ne vont qu'à la sortie la plus proche.
export default function CarteJeu({ jeu, machines, region, filtre, maintenant, plusProche, onRetirer, onOuvrir }) {
  const lignes = lignesJeu(jeu, machines, { preferMonde: region === 'monde', filtre })
  const seule = lignes.length > 0 && new Set(lignes.flatMap((l) => l.cles)).size === 1 ? lignes[0].cles[0] : ''
  const exacte = lignes.find((l) => aCompteARebours(l) && l.date >= '')
  const url = jaquetteDe(jeu, 'cover_big')
  return (
    <li className="jeu" style={seule ? { '--console': couleurDe(seule) } : undefined} data-liseree={seule ? 'oui' : undefined}>
      <div className="jaquette">{url ? <img src={url} alt="" loading="lazy" /> : null}</div>
      <div className="jeu__texte">
        <button type="button" className="jeu__titre lien-fiche" onClick={() => onOuvrir(jeu)} aria-label={`Ouvrir la fiche de ${jeu.titre}`}>{jeu.titre}</button>
        {jeu.horsMachines && <span className="dim">Hors de tes machines</span>}
        <LignesSorties jeu={jeu} machines={machines} region={region} filtre={filtre} maintenant={maintenant} />
      </div>
      <button type="button" className="bouton" onClick={() => onRetirer(jeu)} aria-label={`Retirer ${jeu.titre}`}>Retirer</button>
      {/* Les tuiles prennent toute la largeur de la carte : dans la colonne du texte, quatre tuiles ne tiennent pas. */}
      {plusProche && exacte && <Tuiles iso={exacte.date} maintenant={maintenant} />}
    </li>
  )
}
