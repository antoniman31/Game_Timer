import { useRef, useState } from 'react'
import Feuille from './Feuille.jsx'
import { chercherWikipedia, lireWikipedia, rechercherRawg, lireRawg, chercherJaquettes, lireJaquettes } from '../lib/api.js'

const NOMS = { wikipedia: 'Wikipédia', rawg: 'RAWG', sgdb: 'SteamGridDB' }

// « Compléter la fiche » : cherche le jeu sur Wikipédia (sans clé) ou sur RAWG (avec ta clé de Réglages), t'en montre les résultats, puis
// rend la fiche choisie à `onChoisir({ fiche, image, nom })`. Rien n'est enregistré ici : le formulaire remplit son brouillon, tu relis,
// tu corriges, puis « Enregistrer ». Une réponse d'une recherche remplacée par la suivante est ignorée (AbortController).
export default function CompleterFiche({ titre, cleRawg, cleSgdb, relais, onChoisir }) {
  const [source, setSource] = useState('')
  const [resultats, setResultats] = useState([])
  const [etat, setEtat] = useState('')
  const [erreur, setErreur] = useState('')
  const [image, setImage] = useState(null)
  const [fait, setFait] = useState('')
  const [grilles, setGrilles] = useState([])
  const [feuille, setFeuille] = useState(false) // la recherche de jaquettes vit dans une petite feuille par-dessus le formulaire
  const annulation = useRef(null)

  const demarrer = () => {
    annulation.current?.abort()
    annulation.current = new AbortController()
    return annulation.current.signal
  }
  const echec = (e) => { if (e?.name !== 'AbortError') { setErreur(e?.message || 'Impossible de charger la fiche : réessaie dans un instant.'); setEtat('') } }

  const chercher = async (nom) => {
    setErreur(''); setFait(''); setImage(null); setResultats([]); setGrilles([])
    const q = titre.trim()
    if (!q) { setSource(nom); setErreur('Écris d’abord le titre.'); return }
    setSource(nom); setEtat('cherche')
    if (nom === 'sgdb') setFeuille(true)
    const signal = demarrer()
    try {
      const liste = nom === 'wikipedia' ? await chercherWikipedia(q, { signal })
        : nom === 'sgdb' ? await chercherJaquettes(relais, q, { signal, cleSgdb })
          : (await rechercherRawg(cleRawg, q, { signal })).map((j) => ({ titre: j.titre, id: j.igdbId }))
      setResultats(liste.slice(0, 5)); setEtat('')
      if (!liste.length) setErreur(`Rien sur ${NOMS[nom]} pour « ${q} » : change de titre ou remplis à la main.`)
    } catch (e) { echec(e) }
  }

  // Fermer la feuille abandonne la recherche en cours ; l'adresse déjà choisie reste dans le formulaire.
  const fermerFeuille = () => {
    annulation.current?.abort()
    setFeuille(false); setEtat(''); setErreur(''); setResultats([]); setGrilles([]); setFait('')
  }

  const choisir = async (r) => {
    setErreur(''); setEtat('charge')
    const signal = demarrer()
    try {
      if (source === 'sgdb') {
        const liste = await lireJaquettes(relais, r.id, { signal, cleSgdb })
        setEtat(''); setResultats([])
        if (!liste.length) setErreur(`SteamGridDB n'a pas de jaquette pour « ${r.titre} » : choisis un autre résultat.`)
        else { setGrilles(liste); setFait('Touche la jaquette à utiliser.') }
        return
      }
      const lu = source === 'wikipedia' ? await lireWikipedia(r.titre, { signal }) : await lireRawg(cleRawg, r.id, { signal })
      setEtat('')
      if (!lu.fiche) { setErreur(`Pas de description chez ${NOMS[source]} pour « ${r.titre} » : choisis un autre résultat ou remplis la fiche.`); return }
      onChoisir(lu.fiche)
      setResultats([])
      setFait(`Fiche remplie depuis ${NOMS[source]} : relis, puis enregistre.`)
      setImage(lu.image ? { url: lu.image, nom: NOMS[source] } : null)
    } catch (e) { echec(e) }
  }

  const dansFeuille = feuille && source === 'sgdb'
  // État, erreur, résultats et message de la recherche en cours : sous les boutons pour Wikipédia et RAWG, dans la feuille pour les jaquettes.
  const suivi = (
    <>
      {etat && <p className="dim" role="status">{etat === 'cherche' ? 'Recherche…' : 'Chargement de la fiche…'}</p>}
      {erreur && <p className="champ__erreur" role="alert">{erreur}</p>}
      {resultats.length > 0 && (
        <ul className="completer__resultats" aria-label={`Résultats sur ${NOMS[source]}`}>
          {resultats.map((r) => <li key={r.id ?? r.titre}><button type="button" className="bouton bouton--tonal" onClick={() => choisir(r)} disabled={etat !== ''}>{r.titre}</button></li>)}
        </ul>
      )}
      {fait && <p className="dim" role="status">{fait}</p>}
    </>
  )

  return (
    <fieldset className="completer">
      <legend>Compléter la fiche</legend>
      <div className="completer__actions">
        <button type="button" className="bouton bouton--tonal" onClick={() => chercher('wikipedia')} disabled={etat !== ''} aria-label="Chercher sur Wikipédia">Wikipédia</button>
        {cleRawg && <button type="button" className="bouton bouton--tonal" onClick={() => chercher('rawg')} disabled={etat !== ''} aria-label="Chercher sur RAWG">RAWG</button>}
        {relais && <button type="button" className="bouton bouton--tonal" onClick={() => chercher('sgdb')} disabled={etat !== ''} aria-label="Chercher une jaquette">Jaquette</button>}
      </div>
      {!cleRawg && <p className="dim">Pour RAWG, ajoute ta clé dans Réglages.</p>}
      {!dansFeuille && suivi}
      {image && <button type="button" className="bouton bouton--tonal" onClick={() => { onChoisir(null, image.url); setImage(null) }}>Utiliser l’image de {image.nom} comme jaquette</button>}
      {dansFeuille && (
        <Feuille libelle="Choisir une jaquette" onFermer={fermerFeuille}>
          <h2>Choisir une jaquette</h2>
          {suivi}
          {grilles.length > 0 && (
            <ul className="completer__grilles" aria-label="Jaquettes SteamGridDB">
              {grilles.map((g, i) => (
                <li key={g.url}>
                  <button type="button" className="completer__grille" aria-label={`Utiliser la jaquette ${i + 1} sur ${grilles.length}`} onClick={() => { onChoisir(null, g.url); setGrilles([]); setFait('Jaquette choisie : enregistre pour la garder.'); setFeuille(false) }}>
                    <img src={g.thumb} alt="" loading="lazy" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Feuille>
      )}
    </fieldset>
  )
}
