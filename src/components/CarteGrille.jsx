import Pastille from './Pastille.jsx'
import { Compteur } from './Compteur.jsx'
import { jaquetteDe } from '../lib/igdb.js'
import { lignesJeu, achatAilleurs, consoleAchat } from '../lib/lignes.js'
import { aCompteARebours, aujourdhuiParis, compteur, dateNumerique, jalon, repereVague, texteDate } from '../lib/dates.js'
import { detailReport, signeReport } from '../lib/actualiser.js'
import Icone from './Icone.jsx'
import { styleConsole } from '../lib/plateformes.js'
import Achat from './Achat.jsx'

// Carte de la grille : jaquette avec les pastilles de console en haut à gauche et un bandeau en bas qui dit où en est la sortie : plein
// « J-46 » + date courte pour une sortie à venir, plein vert « SORTI » + date courte pour une sortie passée, pointillé « Mars 2027 » pour
// une date vague, hachuré « TBD » sans date ; puis le titre, avec « +N consoles » et, pour une sortie à venir seulement, le compte à
// rebours exact. Toute la carte est UN bouton qui ouvre la fiche (son nom accessible est celui de l'`aria-label`).
export default function CarteGrille({ jeu, machines, region, filtre, maintenant, onOuvrir, dense = false }) {
  const lignes = lignesJeu(jeu, machines, { preferMonde: region === 'monde', filtre })
  const aujourdhui = aujourdhuiParis(maintenant)
  const proche = lignes.find((l) => aCompteARebours(l) && l.date >= aujourdhui) || lignes[0]
  const cles = [...new Set(lignes.flatMap((l) => l.cles))]
  const autres = Math.max(0, cles.length - (proche?.cles.length ?? 0))
  const url = jaquetteDe(jeu, 'cover_big')
  const exacte = proche && aCompteARebours(proche)
  const repere = exacte ? jalon(proche.date, maintenant) : null
  const passee = exacte && repere === null
  const vague = proche && !exacte ? repereVague(proche) : null
  const signe = proche ? signeReport(jeu, proche, maintenant) : null
  // Les pastilles de signe, de précommande et d'achat prévu sont décoratives : elles sont dites dans le nom accessible de la carte.
  // Précommandé : sa vignette prend déjà la couleur de la console d'achat, le panier d'achat prévu ferait doublon.
  const achat = jeu.precommande ? '' : achatAilleurs(jeu, machines, filtre)
  const dit = `${jeu.precommande ? ', précommandé' : ''}${achat ? `, achat prévu sur ${achat}` : ''}${signe ? `, ${detailReport(jeu, maintenant).titre.toLowerCase()}` : ''}`
  const suite = autres > 0 ? `+${autres} console${autres > 1 ? 's' : ''}` : ''
  return (
    <li className="grille__carte">
      <button type="button" className="grille__bouton" onClick={() => onOuvrir(jeu)} aria-label={`Ouvrir la fiche de ${jeu.titre}${dit}`}>
        <span className="grille__jaquette">
          {url ? <img src={url} alt="" loading="lazy" /> : null}
          <span className="grille__pastilles">{cles.map((cle) => <Pastille key={cle} cle={cle} />)}</span>
          {signe && <span className={`signe signe--${signe.sorte} grille__signe`} aria-hidden="true">{signe.court}</span>}
          {/* Bas de la jaquette : l'icône « précommandé » au-dessus du bandeau de date, à droite. En haut elle recouvrait les pastilles de console (mesuré à 360 px et en grille 3). */}
          <span className="grille__bas">
            {(achat || jeu.precommande) && (
              <span className="grille__marques">
                {achat && <Achat cle={achat} decor />}
                {jeu.precommande && <span className="pre-rond" style={styleConsole(consoleAchat(jeu, machines))} aria-hidden="true"><Icone nom="precommande" taille={18} /></span>}
              </span>
            )}
            {repere && <span className={`grille__bandeau palier--${compteur(proche.date, maintenant).palier}`} aria-hidden="true"><b>{repere}</b><span>{dateNumerique(proche.date, maintenant)}</span></span>}
            {passee && <span className="grille__bandeau palier--sorti" aria-hidden="true"><b>SORTI</b><span>{dateNumerique(proche.date, maintenant)}</span></span>}
            {vague && <span className={`grille__bandeau ${vague.tbd ? 'grille__bandeau--tbd' : 'grille__bandeau--vague'}`} aria-hidden="true"><b>{texteDate(proche)}</b></span>}
          </span>
        </span>
        <b className="grille__titre">{jeu.titre}</b>
        {proche ? (
          <span className="grille__sortie">
            {suite && <span>{suite}</span>}
            {repere && <Compteur iso={proche.date} maintenant={maintenant} sansSecondes={dense} />}
          </span>
        ) : <span className="dim">Aucune sortie sur tes machines</span>}
      </button>
    </li>
  )
}
