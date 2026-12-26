import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Pastille from './Pastille.jsx'
import { Compteur, Tuiles } from './Compteur.jsx'
import Ephemeride from './Ephemeride.jsx'
import Icone from './Icone.jsx'
import { jaquetteDe } from '../lib/igdb.js'
import { couleurDe, texteDe, styleConsole } from '../lib/plateformes.js'
import { aujourdhuiParis, libelleDate, texteDate } from '../lib/dates.js'
import { signeReport } from '../lib/actualiser.js'
import { consoleAchat } from '../lib/lignes.js'

function Carte({ entree, machines, maintenant, onOuvrir }) {
  const { jeu, ligne } = entree
  const jourJ = ligne.date === aujourdhuiParis(maintenant)
  const signe = signeReport(jeu, ligne, maintenant)
  const url = jaquetteDe(jeu, 'cover_big_2x')
  const seule = ligne.cles.length === 1
  // Bandeau du mois : la console quand la sortie n'en a qu'une, un gris sombre (texte blanc à 4,5:1 au moins) quand plusieurs se la partagent ; texte noir sur le jaune du PC.
  const bandeau = seule ? couleurDe(ligne.cles[0]) : 'var(--feuille-neutre)'
  const texteBandeau = seule ? texteDe(ligne.cles[0]) : undefined
  return (
    <li className="hero__carte etire">
      {/* Haut de la carte : le fond presque net de la jaquette, dans la carte (la jaquette, elle, dépasse un peu). Décoratif. */}
      {url && <div className="hero__haut" aria-hidden="true"><img className="hero__fond" src={url} alt="" /></div>}
      <div className="jaquette">{url ? <img src={url} alt="" /> : null}</div>
      <div className="hero__texte">
        {/* La tête laisse la place de la jaquette et du bouton « 1/3 » ; le billet, dessous, prend toute la largeur de la carte. */}
        {/* Précommandé : « PRÉCO. » (le mot entier passait sous la pastille de console, constat d'Antoni sur son S26) ; le nom entier est dit au lecteur d'écran. */}
        <div className="hero__tete">
          <button type="button" className="lien-etire hero__titre" onClick={() => onOuvrir(jeu)} aria-label={`Ouvrir la fiche de ${jeu.titre}`}>{jeu.titre}</button>
          <span className="ligne__pastilles">{ligne.cles.map((cle) => <Pastille key={cle} cle={cle} />)}{jeu.precommande && <span className="puce-pre" style={styleConsole(consoleAchat(jeu, machines))}><Icone nom="precommande" taille={14} /><span aria-hidden="true">PRÉCO.</span><span className="cache">Précommandé</span></span>}</span>
          {signe && <span className="hero__signe"><span className={`signe signe--${signe.sorte}`}>{signe.libelle}</span><span className="dim">était le <s>{libelleDate(signe.de, maintenant)}</s></span></span>}
        </div>
        {/* Billet : la feuille d'éphéméride à gauche (décorative, la date complète en lettres est lue en texte masqué), le compte à rebours
            en tuiles à droite ; sous un écran étroit ou à texte agrandi, les tuiles passent sous la feuille. */}
        <span className="billet">
          <Ephemeride iso={ligne.date} maintenant={maintenant} bandeau={bandeau} texte={texteBandeau} />
          <span className="cache">{texteDate(ligne)}</span>
          <span className="billet__reste">
            {/* Le jour J, plus de compte à rebours : « Sort aujourd'hui » à sa place. */}
            {jourJ ? <b className="hero__jour">Sort aujourd'hui</b> : <Tuiles iso={ligne.date} maintenant={maintenant} />}
          </span>
        </span>
      </div>
    </li>
  )
}

// Héros : la prochaine sortie à date exacte, en grand ; on glisse de côté pour les suivantes (trois au plus, seulement celles des
// 30 prochains jours). Il prévient `onHorsEcran` quand il quitte l'écran par le haut : l'en-tête montre alors la barre réduite.
// La piste est un défileur natif (flèches du clavier comprises) ; le bouton « 1/3 » passe à la sortie suivante et boucle après la dernière.
export default function Hero({ sorties, machines, maintenant, onOuvrir, onHorsEcran }) {
  const racine = useRef(null)
  const piste = useRef(null)
  const [indice, setIndice] = useState(0)

  useEffect(() => {
    const el = racine.current
    if (!el) return undefined
    // La marge du haut vaut la hauteur de l'en-tête collant : « hors écran » = passé sous l'en-tête.
    const io = new IntersectionObserver(([e]) => onHorsEcran(!e.isIntersecting), { rootMargin: '-72px 0px 0px 0px' })
    io.observe(el)
    return () => { io.disconnect(); onHorsEcran(false) }
  }, [onHorsEcran])

  // La piste prend la hauteur de la carte affichée, pas de la plus haute : sans ça, une carte voisine au titre long laissait du blanc
  // sous le contenu des autres (vu sur le S26, 12/12/2026). Les cartes gardent leur hauteur naturelle (`align-items: flex-start`) ;
  // l'observateur suit les changements de la carte affichée (compte à rebours qui passe à la ligne, texte agrandi, rotation).
  useLayoutEffect(() => {
    const p = piste.current
    const carte = p?.children[indice]
    if (!carte) return undefined
    // La piste a une marge haute (la jaquette dépasse de la carte) : sa hauteur = celle de la carte + ses marges.
    const marges = () => { const st = getComputedStyle(p); return parseFloat(st.paddingTop) + parseFloat(st.paddingBottom) }
    const caler = () => { p.style.height = `${carte.offsetHeight + marges()}px` }
    caler()
    const ro = new ResizeObserver(caler)
    ro.observe(carte)
    return () => ro.disconnect()
  }, [indice, sorties])

  const surDefilement = () => { const p = piste.current; if (p && p.clientWidth) setIndice(Math.round(p.scrollLeft / p.clientWidth)) }
  // Lu à chaque appui : le `scroll-behavior: auto !important` de la feuille de style ne coupe pas un « smooth » demandé en JavaScript.
  const aller = (i) => {
    const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    piste.current?.children[i]?.scrollIntoView({ behavior: reduit ? 'auto' : 'smooth', inline: 'start', block: 'nearest' })
  }

  return (
    <section ref={racine} className={`hero${sorties.length > 1 ? ' hero--plusieurs' : ''}`} aria-label="Prochaines sorties">
      <ul ref={piste} className="hero__piste" tabIndex={0} onScroll={surDefilement}>
        {sorties.map((e) => <Carte key={`${e.jeu.source}:${e.jeu.igdbId}`} entree={e} machines={machines} maintenant={maintenant} onOuvrir={onOuvrir} />)}
      </ul>
      {sorties.length > 1 && (
        <button type="button" className="hero__compteur" aria-label={`Sortie suivante : ${indice + 1}/${sorties.length}`} onClick={() => aller((indice + 1) % sorties.length)}>
          <span aria-hidden="true">{indice + 1}/{sorties.length}</span>
        </button>
      )}
    </section>
  )
}

// Barre réduite sous l'en-tête, un mini-héros : le fond presque net de la jaquette (comme le héros), la petite jaquette, le titre en bloc
// tonal et le compte à rebours en puce. Titre et puce ont un fond plein : le texte ne se lit jamais sur l'image. Un tap ouvre la fiche.
export function BarreHeros({ entree, maintenant, onOuvrir }) {
  const url = jaquetteDe(entree.jeu, 'cover_big')
  return (
    <button type="button" className="barre-heros" onClick={() => onOuvrir(entree.jeu)} aria-label={`Ouvrir la fiche de ${entree.jeu.titre}`}>
      {url && <img className="barre-heros__fond" src={url} alt="" aria-hidden="true" />}
      {url && <img className="barre-heros__mini" src={url} alt="" />}
      <b className="barre-heros__titre">{entree.jeu.titre}</b>
      <span className="barre-heros__puce"><Compteur iso={entree.ligne.date} maintenant={maintenant} /></span>
    </button>
  )
}
