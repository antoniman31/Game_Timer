import { useEffect, useRef, useState } from 'react'
import { periodeHorloge } from '../lib/dates.js'

// L'horloge UNIQUE de la page : une seconde seulement si une des dates est à moins de 24 h, une minute sinon, arrêtée quand
// l'onglet est caché (et remise à l'heure dès qu'il revient). La cadence est recalculée à chaque tic : une sortie qui passe sous
// 24 h fait accélérer l'horloge sans recharger la page. Simplification assumée : « carte visible » = carte de la liste, pas
// seulement celles qui sont à l'écran.
export function useHorloge(isos) {
  const [maintenant, setMaintenant] = useState(() => Date.now())
  const dates = useRef(isos)
  // Mise à jour dans un effet, pas au rendu : le tic suivant lit toujours les dates à jour.
  useEffect(() => { dates.current = isos })

  useEffect(() => {
    let minuteur
    const planifier = () => {
      clearTimeout(minuteur)
      if (document.hidden) return
      minuteur = setTimeout(tic, periodeHorloge(dates.current, Date.now()))
    }
    function tic() { setMaintenant(Date.now()); planifier() }
    const visibilite = () => { if (document.hidden) clearTimeout(minuteur); else tic() }
    document.addEventListener('visibilitychange', visibilite)
    planifier()
    return () => { clearTimeout(minuteur); document.removeEventListener('visibilitychange', visibilite) }
  }, [])

  return maintenant
}
