import { useEffect, useRef, useState } from 'react'
import { rechercherJeux, rechercherRawg } from '../lib/api.js'
import { jaquetteDe } from '../lib/igdb.js'
import { horsMachines } from '../lib/liste.js'
import LignesSorties from './LignesSorties.jsx'

const DELAI_MS = 300

// Recherche d'un jeu : 300 ms après la dernière frappe, la requête précédente est annulée, les suggestions sont de vrais
// boutons. Un jeu qui ne sort sur aucune machine cochée demande un choix avant d'être ajouté.
export default function Recherche({ relais, cleRawg, machines, onAjouter, onMain, entete }) {
  const [q, setQ] = useState('')
  const [resultats, setResultats] = useState([])
  const [etat, setEtat] = useState('repos') // repos | chargement | erreur | vide
  const [message, setMessage] = useState('')
  const [enAttente, setEnAttente] = useState(null) // jeu hors machines, en attente du choix d'Antoni
  const [retour, setRetour] = useState('')
  const controle = useRef(null)

  useEffect(() => {
    const texte = q.trim()
    controle.current?.abort()
    if (!texte) return undefined
    const c = new AbortController()
    controle.current = c
    const minuteur = setTimeout(async () => {
      setEtat('chargement')
      // IGDB d'abord ; RAWG ne sert que si IGDB ne rend rien ou échoue ET qu'une clé RAWG est saisie (date globale, marquée).
      let jeux = []
      let echec = ''
      try { jeux = await rechercherJeux(relais, texte, { signal: c.signal }) } catch (e) { if (e.name === 'AbortError') return; echec = e.message }
      if (jeux.length === 0 && cleRawg) {
        try { jeux = await rechercherRawg(cleRawg, texte, { signal: c.signal }); if (jeux.length) echec = '' } catch (e) { if (e.name === 'AbortError') return; echec = echec || e.message }
      }
      setResultats(jeux)
      if (jeux.length) { setMessage(jeux[0].source === 'rawg' ? "Pas chez IGDB : résultats RAWG (date globale)." : ''); setEtat('repos') }
      else if (echec) { setMessage(echec); setEtat('erreur') }
      else setEtat('vide')
    }, DELAI_MS)
    return () => { clearTimeout(minuteur); c.abort() }
  }, [q, relais, cleRawg])

  // Champ vide : rien à montrer, déduit au rendu plutôt qu'écrit dans l'état par l'effet.
  const actif = q.trim() !== ''
  const affiches = actif ? resultats : []
  const etatAffiche = actif ? etat : 'repos'

  const choisir = (jeu) => {
    setRetour('')
    if (horsMachines(jeu, machines)) { setEnAttente(jeu); return }
    const r = onAjouter(jeu, { quandMeme: false })
    setRetour(r.ok ? `« ${jeu.titre} » ajouté.` : r.raison)
  }
  const confirmer = (jeu) => {
    const r = onAjouter(jeu, { quandMeme: true })
    setEnAttente(null)
    setRetour(r.ok ? `« ${jeu.titre} » ajouté (hors de tes machines).` : r.raison)
  }

  return (
    <section className="recherche" aria-labelledby="t-recherche">
      <h2 id="t-recherche">Ajouter un jeu</h2>
      {/* Les onglets « Chercher / À la main » viennent de la feuille : sous le titre, comme dans les autres feuilles. */}
      {entete}
      <label className="champ">
        <span className="champ__libelle">Nom du jeu</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" spellCheck="false" />
      </label>
      <div role="status" aria-live="polite" className="dim">
        {etatAffiche === 'chargement' && 'Recherche en cours…'}
        {etatAffiche === 'vide' && 'Aucun jeu à venir pour ce nom.'}
        {etatAffiche === 'repos' && message}
        {retour}
      </div>
      {etatAffiche === 'erreur' && <p className="erreur" role="alert">{message}</p>}
      {(etatAffiche === 'erreur' || etatAffiche === 'vide') && onMain && <button type="button" className="bouton bouton--tonal" onClick={() => onMain(q.trim())}>Ajouter « {q.trim()} » à la main</button>}

      {enAttente && (
        <div className="alerte" role="alertdialog" aria-labelledby="t-hors">
          <p id="t-hors"><b>« {enAttente.titre} »</b> ne sort sur aucune de tes machines ({machines.join(', ')}). Le suivre quand même ?</p>
          <div className="choix">
            <button type="button" className="bouton bouton--plein" onClick={() => confirmer(enAttente)}>Suivre quand même</button>
            <button type="button" className="bouton bouton--tonal" onClick={() => setEnAttente(null)}>Ignorer</button>
          </div>
        </div>
      )}

      <ul className="suggestions">
        {affiches.map((jeu) => (
          <li key={`${jeu.source}:${jeu.igdbId}`}>
            <button type="button" className="suggestion" onClick={() => choisir(jeu)} aria-label={`Ajouter ${jeu.titre}`}>
              {jaquetteDe(jeu, 'cover_small') ? <img src={jaquetteDe(jeu, 'cover_small')} alt="" width="45" height="64" loading="lazy" /> : <span className="sans-jaquette" aria-hidden="true" />}
              <span className="suggestion__texte">
                <b>{jeu.titre}</b>
                <LignesSorties jeu={jeu} machines={machines} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
