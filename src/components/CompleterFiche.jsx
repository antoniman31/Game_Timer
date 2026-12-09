import { useRef, useState } from 'react'
import { chercherWikipedia, lireWikipedia, rechercherRawg, lireRawg } from '../lib/api.js'

const NOMS = { wikipedia: 'Wikipédia', rawg: 'RAWG' }

// « Compléter la fiche » : cherche le jeu sur Wikipédia (sans clé) ou sur RAWG (avec ta clé de Réglages), t'en montre les résultats, puis
// rend la fiche choisie à `onChoisir({ fiche, image, nom })`. Rien n'est enregistré ici : le formulaire remplit son brouillon, tu relis,
// tu corriges, puis « Enregistrer ». Une réponse d'une recherche remplacée par la suivante est ignorée (AbortController).
export default function CompleterFiche({ titre, cleRawg, onChoisir }) {
  const [source, setSource] = useState('')
  const [resultats, setResultats] = useState([])
  const [etat, setEtat] = useState('')
  const [erreur, setErreur] = useState('')
  const [image, setImage] = useState(null)
  const [fait, setFait] = useState('')
  const annulation = useRef(null)

  const demarrer = () => {
    annulation.current?.abort()
    annulation.current = new AbortController()
    return annulation.current.signal
  }
  const echec = (e) => { if (e?.name !== 'AbortError') { setErreur(e?.message || 'Impossible de charger la fiche : réessaie dans un instant.'); setEtat('') } }

  const chercher = async (nom) => {
    setErreur(''); setFait(''); setImage(null); setResultats([])
    const q = titre.trim()
    if (!q) { setSource(nom); setErreur('Écris d’abord le titre du jeu, puis relance la recherche.'); return }
    setSource(nom); setEtat('cherche')
    const signal = demarrer()
    try {
      const liste = nom === 'wikipedia' ? await chercherWikipedia(q, { signal }) : (await rechercherRawg(cleRawg, q, { signal })).map((j) => ({ titre: j.titre, id: j.igdbId }))
      setResultats(liste.slice(0, 5)); setEtat('')
      if (!liste.length) setErreur(`${NOMS[nom]} ne trouve rien pour « ${q} » : essaie un autre titre, ou remplis la fiche à la main.`)
    } catch (e) { echec(e) }
  }

  const choisir = async (r) => {
    setErreur(''); setEtat('charge')
    const signal = demarrer()
    try {
      const lu = source === 'wikipedia' ? await lireWikipedia(r.titre, { signal }) : await lireRawg(cleRawg, r.id, { signal })
      setEtat('')
      if (!lu.fiche) { setErreur(`${NOMS[source]} n'a pas de description pour « ${r.titre} » : choisis un autre résultat ou remplis la fiche à la main.`); return }
      onChoisir(lu.fiche)
      setResultats([])
      setFait(`Fiche remplie depuis ${NOMS[source]} : relis-la, corrige-la si besoin, puis enregistre.`)
      setImage(lu.image ? { url: lu.image, nom: NOMS[source] } : null)
    } catch (e) { echec(e) }
  }

  return (
    <fieldset className="completer">
      <legend>Compléter la fiche</legend>
      <div className="choix">
        <button type="button" className="bouton" onClick={() => chercher('wikipedia')} disabled={etat !== ''}>Chercher sur Wikipédia</button>
        {cleRawg && <button type="button" className="bouton" onClick={() => chercher('rawg')} disabled={etat !== ''}>Chercher sur RAWG</button>}
      </div>
      {!cleRawg && <p className="dim">Pour chercher aussi sur RAWG, colle ta clé RAWG dans Réglages.</p>}
      {etat && <p className="dim" role="status">{etat === 'cherche' ? 'Recherche…' : 'Chargement de la fiche…'}</p>}
      {erreur && <p className="champ__erreur" role="alert">{erreur}</p>}
      {resultats.length > 0 && (
        <ul className="completer__resultats" aria-label={`Résultats sur ${NOMS[source]}`}>
          {resultats.map((r) => <li key={r.id ?? r.titre}><button type="button" className="bouton" onClick={() => choisir(r)} disabled={etat !== ''}>{r.titre}</button></li>)}
        </ul>
      )}
      {fait && <p className="dim" role="status">{fait}</p>}
      {image && <button type="button" className="bouton" onClick={() => { onChoisir(null, image.url); setImage(null) }}>Utiliser l’image de {image.nom} comme jaquette</button>}
    </fieldset>
  )
}
