import { useEffect, useRef, useState } from 'react'
import LigneSortie from './LigneSortie.jsx'
import Icone from './Icone.jsx'
import ImageGrande from './ImageGrande.jsx'
import { Compteur } from './Compteur.jsx'
import { jaquetteDe } from '../lib/igdb.js'
import Segments from './Segments.jsx'
import { lignesJeu } from '../lib/lignes.js'
import { consoleRetenue } from '../lib/plateformes.js'
import { prochainMessage, texteMessage } from '../lib/agenda.js'
import { chargerJeux } from '../lib/api.js'
import { urlTrailer } from '../lib/trailer.js'
import { detailReport, signeReport } from '../lib/actualiser.js'
import { aCompteARebours, aujourdhuiParis, libelleDate, nomRegion } from '../lib/dates.js'

const LIENS = { wikipedia: (t) => `https://fr.wikipedia.org/wiki/${encodeURIComponent(t.replace(/ /g, '_'))}` }
const INFOS = [['developpeurs', 'Développeur'], ['editeurs', 'Éditeur'], ['modes', 'Modes de jeu']]

// Description et infos du jeu, avec leur source : le texte de Wikipédia est sous licence CC BY-SA, l'attribution est donc affichée.
// La description est coupée à 3 lignes avec « Lire la suite » : le bouton n'apparaît qu'au-delà de 140 caractères, estimation de ce
// qui dépasse trois lignes dans la fiche (pas une mesure).
const LONGUE = 140
function FicheInfos({ fiche }) {
  const [deplie, setDeplie] = useState(false)
  const lignes = INFOS.filter(([cle]) => fiche[cle].length).map(([cle, nom]) => [nom, fiche[cle].join(', ')])
  if (fiche.serie) lignes.push(['Série', fiche.serie])
  const s = fiche.source
  const longue = fiche.description.length > LONGUE
  return (
    <section className="fiche__infos" aria-label="Description du jeu">
      {fiche.description && <p id="fiche-description" className={`fiche__description${longue && !deplie ? ' fiche__description--coupee' : ''}`}>{fiche.description}</p>}
      {fiche.description && longue && <button type="button" className="bouton bouton--tonal" aria-expanded={deplie} aria-controls="fiche-description" onClick={() => setDeplie(!deplie)}>{deplie ? 'Réduire' : 'Lire la suite'}</button>}
      {lignes.length > 0 && <dl>{lignes.map(([nom, valeur]) => <div key={nom}><dt>{nom}</dt><dd>{valeur}</dd></div>)}</dl>}
      {s && (
        <p className="dim">Source : {s.nom === 'wikipedia' && s.titre
          ? <a href={LIENS.wikipedia(s.titre)} target="_blank" rel="noopener noreferrer">Wikipédia, « {s.titre} »</a>
          : s.nom === 'wikipedia' ? 'Wikipédia' : 'RAWG'}{s.nom === 'wikipedia' ? ' (CC BY-SA 4.0)' : ''}</p>
      )}
    </section>
  )
}

// À propos d'abord (ordre voulu par Antoni) ; la fiche s'ouvre dessus quand le jeu a une description, sinon sur les sorties.
const ONGLETS = [['apropos', 'À propos'], ['sorties', 'Sorties'], ['gerer', 'Gérer']]

// Fiche d'un jeu en trois onglets (À propos, Sorties, Gérer) sous un en-tête fixe : jaquette (un bouton qui l'ouvre en grand), titre et
// compte à rebours de la sortie la plus proche. Sorties : le choix de la console prévue, puis une ligne par console avec sa date et son
// compteur, puis le prochain message Discord. C'est un <dialog> natif : le focus y reste, Échap le ferme.
// Jeu dont les dates ont été corrigées à la main : IGDB ne les écrase plus. La fiche relit IGDB pour montrer ce qu'il annonce
// aujourd'hui, et propose de reprendre ses dates (le jeu est alors relu de nouveau chaque jour).
function DatesFigees({ jeu, relais, maintenant, onReprendre }) {
  const [igdb, setIgdb] = useState(relais ? 'chargement' : null) // null, 'chargement', { sorties } ou { erreur } ; la fiche se remonte à chaque ouverture
  const [echec, setEchec] = useState('')
  useEffect(() => {
    if (!relais) return undefined
    const ctrl = new AbortController()
    chargerJeux(relais, [jeu.igdbId], { signal: ctrl.signal }).then(
      (liste) => setIgdb(liste[0]?.sorties?.length ? liste[0] : { erreur: "IGDB n'annonce aucune date pour ce jeu : garde les tiennes." }),
      (e) => { if (e?.name !== 'AbortError') setIgdb({ erreur: e?.message ?? "IGDB injoignable : vérifie ta connexion et l'adresse du relais dans Réglages." }) },
    )
    return () => ctrl.abort()
  }, [jeu.igdbId, relais])
  const reprendre = () => { const r = onReprendre(jeu, igdb); setEchec(r.ok ? '' : r.raison) }
  return (
    <section className="fiche__igdb" aria-label="Dates figées">
      <h3>Dates figées</h3>
      {!relais && <p className="dim">Ajoute l'adresse du relais dans Réglages pour comparer avec IGDB.</p>}
      {igdb === 'chargement' && <p className="dim" role="status">Lecture des dates d'IGDB…</p>}
      {igdb?.erreur && <p className="erreur" role="alert">{igdb.erreur}</p>}
      {igdb?.sorties && (
        <>
          <p>IGDB annonce :</p>
          <ul className="sorties">
            {[...igdb.sorties].sort((a, b) => (a.date ?? '9').localeCompare(b.date ?? '9')).map((s) => <li key={`${s.plateforme}|${s.region}`}>{s.plateforme}{nomRegion(s.region) ? ` (${nomRegion(s.region)})` : ''} : {libelleDate(s, maintenant)}</li>)}
          </ul>
          <button type="button" className="bouton bouton--tonal bouton--avec-icone" onClick={reprendre}><Icone nom="actualiser" /> Reprendre les dates d'IGDB</button>
          {echec && <p className="erreur" role="alert">{echec}</p>}
        </>
      )}
    </section>
  )
}

export default function Fiche({ jeu, relais, machines, region, maintenant, onFermer, onRetirer, onModifier, onReprendre, onConsolePrevue }) {
  const ref = useRef(null)
  const refsOnglets = useRef([])
  const [onglet, setOnglet] = useState(jeu.fiche ? 'apropos' : 'sorties') // sans description, « À propos » n'aurait qu'un message d'aide : on ouvre sur la date
  const [zoom, setZoom] = useState(false)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    return () => { if (d?.open) d.close() }
  }, [])

  // La fiche montre les dates de TOUTES les consoles (`toutes`) ; les cartes, seulement celle de la console prévue. Le compte à rebours
  // de l'en-tête suit la console prévue quand il y en a une.
  const options = { preferMonde: region === 'monde', toutes: true }
  const cles = [...new Set(lignesJeu(jeu, machines, options).flatMap((l) => l.cles))]
  const parConsole = cles.map((cle) => lignesJeu(jeu, machines, { ...options, filtre: cle })[0])
  const prevue = consoleRetenue(jeu, cles)
  const aujourdhui = aujourdhuiParis(maintenant)
  const candidates = parConsole.filter((l) => aCompteARebours(l) && l.date >= aujourdhui && (!prevue || l.cles[0] === prevue))
  const proche = candidates.sort((a, b) => a.date.localeCompare(b.date))[0]
  const message = proche ? texteMessage(prochainMessage(proche.date, maintenant), maintenant) : ''
  const autres = prevue ? parConsole.filter((l) => l.cles[0] !== prevue).map((l) => `${l.cles[0]} ${libelleDate(l, maintenant)}`) : []
  const report = detailReport(jeu, maintenant)
  // `cover_big_2x` (528 px de large, mesuré) et non `cover_big` (264 px) : la jaquette de l'en-tête s'affiche à 168 px CSS, soit 500 px et plus
  // sur un écran dense, où la petite taille serait floue. Le zoom garde la taille 1080p.
  const url = jaquetteDe(jeu, 'cover_big_2x')
  // IGDB propose une taille « 1080p » (1920 × 1080, doc « Images ») : la jaquette y est rendue à 1080 px de haut. Les autres sources n'ont qu'une image.
  const urlGrande = jaquetteDe(jeu, '1080p')

  // Onglets : flèches gauche et droite, début et fin ; seul l'onglet actif est dans l'ordre de tabulation.
  const touche = (e, i) => {
    const j = { ArrowRight: (i + 1) % ONGLETS.length, ArrowLeft: (i - 1 + ONGLETS.length) % ONGLETS.length, Home: 0, End: ONGLETS.length - 1 }[e.key]
    if (j === undefined) return
    e.preventDefault()
    setOnglet(ONGLETS[j][0])
    refsOnglets.current[j]?.focus()
  }

  return (
    <dialog ref={ref} className="fiche" aria-labelledby="t-fiche" onClose={onFermer} onClick={(e) => { if (e.target === ref.current) onFermer() }}>
      <div className="fiche__contenu">
        <div className={`fiche__tete${url ? ' fiche__tete--affiche' : ''}`}>
          {/* Fond de l'affiche : la même image, floutée par le CSS. Une <img> et non un `url()` dans une variable CSS : l'adresse vient du
              stockage ou du réseau, elle ne doit jamais être recopiée dans du CSS. Masquée tant que la mise en page compacte s'applique. */}
          {url && <img className="fiche__fond" src={url} alt="" aria-hidden="true" />}
          {url ? (
            <button type="button" className="jaquette jaquette--bouton" aria-label="Agrandir la jaquette" onClick={() => setZoom(true)}><img src={url} alt="" /></button>
          ) : <div className="jaquette" />}
          <div className="fiche__titre">
            <h2 id="t-fiche">{jeu.titre}</h2>
            {proche && <p className="fiche__compte">{libelleDate(proche, maintenant)} · <Compteur iso={proche.date} maintenant={maintenant} /></p>}
            {report && <div className={`bandeau-report bandeau-report--${report.sorte}`}><b>{report.titre}</b><span>{report.detail}</span></div>}
            {jeu.horsMachines && <p className="dim">Hors de tes machines</p>}
            {jeu.source === 'manuel' && <p className="dim">Ajouté à la main</p>}
            {jeu.modifie && <p className="dim">Dates figées : IGDB ne les écrase plus.</p>}
          </div>
          <button type="button" className="bouton bouton--tonal bouton--icone" aria-label="Fermer" onClick={onFermer}><Icone nom="fermer" /></button>
        </div>
        <div className="onglets" role="tablist" aria-label="Sections de la fiche">
          {ONGLETS.map(([cle, nom], i) => (
            <button key={cle} ref={(el) => { refsOnglets.current[i] = el }} type="button" role="tab" id={`onglet-${cle}`} className="onglet" aria-selected={onglet === cle} aria-controls={`panneau-${cle}`} tabIndex={onglet === cle ? 0 : -1} onClick={() => setOnglet(cle)} onKeyDown={(e) => touche(e, i)}>{nom}</button>
          ))}
        </div>
        <div role="tabpanel" id="panneau-apropos" aria-labelledby="onglet-apropos" className="fiche__panneau" hidden={onglet !== 'apropos'}>
          {jeu.fiche ? <FicheInfos fiche={jeu.fiche} /> : <p className="dim">Pas de description pour ce jeu. Ajoute-en une depuis Gérer › Modifier › Compléter la fiche.</p>}
          {urlTrailer(jeu.titre) && (
            <a className="bouton bouton--tonal bouton--avec-icone bouton--lien" href={urlTrailer(jeu.titre)} target="_blank" rel="noopener noreferrer">
              <Icone nom="lecture" />Voir le trailer<span className="cache"> (s'ouvre sur YouTube, dans un nouvel onglet)</span>
            </a>
          )}
        </div>
        <div role="tabpanel" id="panneau-sorties" aria-labelledby="onglet-sorties" className="fiche__panneau" hidden={onglet !== 'sorties'}>
          {cles.length > 1 && (
            <div className="fiche__prevue">
              <h3 id="t-prevue">Console prévue</h3>
              <Segments nom="Console prévue" valeur={prevue} onChoisir={(v) => onConsolePrevue(jeu, v)}
                options={[{ valeur: '', libelle: 'Aucune' }, ...cles.map((c) => ({ valeur: c, libelle: c }))]} />
              {prevue ? <p className="dim">Les cartes montrent seulement la date de cette console.{autres.length > 0 && ` Autres sorties : ${autres.join(', ')}.`}</p>
                : <p className="dim">Choisis la console où tu achèteras le jeu : les cartes n'afficheront que sa date.</p>}
            </div>
          )}
          <ul className="sorties">
            {parConsole.map((l) => <LigneSortie key={l.cles[0]} ligne={l} maintenant={maintenant} signe={signeReport(jeu, l, maintenant, { duree: Infinity })} />)}
          </ul>
          {message && <p className="dim">Prochain message Discord : {message}</p>}
          {jeu.modifie && jeu.source === 'igdb' && <DatesFigees jeu={jeu} relais={relais} maintenant={maintenant} onReprendre={onReprendre} />}
        </div>
        <div role="tabpanel" id="panneau-gerer" aria-labelledby="onglet-gerer" className="fiche__panneau" hidden={onglet !== 'gerer'}>
          <div className="choix">
            <button type="button" className="bouton bouton--plein bouton--avec-icone" onClick={() => onModifier(jeu)}><Icone nom="modifier" /> Modifier</button>
            <button type="button" className="bouton bouton--risque bouton--avec-icone" onClick={() => { onRetirer(jeu); onFermer() }}><Icone nom="supprimer" /> Supprimer</button>
          </div>
          <p className="dim">Supprimer garde 5 secondes pour annuler.</p>
        </div>
      </div>
      {zoom && urlGrande && <ImageGrande url={urlGrande} titre={jeu.titre} onFermer={() => setZoom(false)} />}
    </dialog>
  )
}
