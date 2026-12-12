import { useEffect, useRef, useState } from 'react'
import Pastille from './Pastille.jsx'
import { Compteur } from './Compteur.jsx'
import { jaquetteDe } from '../lib/igdb.js'
import { aujourdhuiParis, progression, texteDate } from '../lib/dates.js'
import { prochainMessage, texteMessage } from '../lib/agenda.js'

function Carte({ entree, maintenant, onOuvrir }) {
  const { jeu, ligne } = entree
  const jourJ = ligne.date === aujourdhuiParis(maintenant)
  const pct = Math.round(progression(ligne.date, maintenant, jeu.annonce) * 100)
  const message = texteMessage(prochainMessage(ligne.date, maintenant), maintenant)
  const url = jaquetteDe(jeu, 'cover_big')
  return (
    <li className="hero__carte">
      <div className="hero__tete">
        <div className="jaquette jaquette--petite">{url ? <img src={url} alt="" /> : null}</div>
        <div className="hero__texte">
          <span className="ligne__pastilles">{ligne.cles.map((cle) => <Pastille key={cle} cle={cle} />)}</span>
          <button type="button" className="lien-fiche hero__titre" onClick={() => onOuvrir(jeu)} aria-label={`Ouvrir la fiche de ${jeu.titre}`}>{jeu.titre}</button>
          <span className="hero__date">
            <span className="dim">{texteDate(ligne)}</span>
            {/* Le jour J, plus de compte à rebours ni de barre : « Sort aujourd'hui » à leur place. */}
            {jourJ ? <b className="hero__jour">Sort aujourd'hui</b> : <Compteur iso={ligne.date} maintenant={maintenant} />}
          </span>
        </div>
      </div>
      {!jourJ && <span className="barre" role="progressbar" aria-label="Avancement vers la sortie" aria-valuemin="0" aria-valuemax="100" aria-valuenow={pct}><span className="barre__rempli" style={{ width: `${pct}%` }} /></span>}
      {message && <p className="dim hero__note">Prochain message Discord : {message}</p>}
    </li>
  )
}

// Héros : la prochaine sortie à date exacte, en grand ; on glisse de côté pour les suivantes (trois au plus, seulement celles des
// 30 prochains jours). Il prévient `onHorsEcran` quand il quitte l'écran par le haut : l'en-tête montre alors la barre réduite.
// La piste est un défileur natif (flèches du clavier comprises) ; les points sont de vrais boutons.
export default function Hero({ sorties, maintenant, onOuvrir, onHorsEcran }) {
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

  const surDefilement = () => { const p = piste.current; if (p && p.clientWidth) setIndice(Math.round(p.scrollLeft / p.clientWidth)) }
  const aller = (i) => piste.current?.children[i]?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' })

  return (
    <section ref={racine} className="hero" aria-label="Prochaines sorties">
      <ul ref={piste} className="hero__piste" tabIndex={0} onScroll={surDefilement}>
        {sorties.map((e) => <Carte key={`${e.jeu.source}:${e.jeu.igdbId}`} entree={e} maintenant={maintenant} onOuvrir={onOuvrir} />)}
      </ul>
      {sorties.length > 1 && (
        <div className="hero__points">
          {sorties.map((e, i) => <button key={`${e.jeu.source}:${e.jeu.igdbId}`} type="button" className="hero__point" aria-label={`Sortie ${i + 1} sur ${sorties.length} : ${e.jeu.titre}`} aria-current={i === indice ? 'true' : undefined} onClick={() => aller(i)} />)}
        </div>
      )}
    </section>
  )
}

// Barre réduite sous l'en-tête : « Titre · compteur ». Un tap ouvre la fiche.
export function BarreHeros({ entree, maintenant, onOuvrir }) {
  return (
    <button type="button" className="barre-heros" onClick={() => onOuvrir(entree.jeu)} aria-label={`Ouvrir la fiche de ${entree.jeu.titre}`}>
      <b className="barre-heros__titre">{entree.jeu.titre}</b>
      <span aria-hidden="true">·</span>
      <Compteur iso={entree.ligne.date} maintenant={maintenant} />
    </button>
  )
}
