// Navigation entre les trois vues et historique du navigateur. Sur Android, le geste Retour d'une PWA
// installée remonte l'historique : sans entrée ajoutée à chaque vue, il ferme l'appli au lieu de revenir
// à « À venir ». Logique pure ici, les appels à `history` restent dans App.jsx.

export const VUES = ['avenir', 'sortis', 'reglages']

const TITRES = { avenir: 'À venir', sortis: 'Sortis', reglages: 'Réglages' }

// Une valeur lue dans l'historique est une entrée non fiable : n'importe quoi hors des trois vues = « À venir ».
export function vueDepuisEtat(etat) {
  const v = etat && typeof etat === 'object' ? etat.gtVue : null
  return VUES.includes(v) ? v : 'avenir'
}

// « À venir » est l'écran de départ : on y entre en revenant en arrière (ça retire l'entrée de la vue quittée),
// on en sort en ajoutant une entrée, et on passe d'une autre vue à une autre en remplaçant l'entrée courante.
// Ainsi l'historique ne dépasse jamais deux entrées, quel que soit le nombre de changements de vue.
export function actionHistorique(de, vers) {
  if (de === vers) return 'rien'
  if (vers === 'avenir') return 'retour'
  return de === 'avenir' ? 'ajouter' : 'remplacer'
}

// Titre de l'onglet et du lecteur d'écran : dit la vue courante, que le focus laisse sur le bouton de navigation.
export function titreVue(vue) {
  const v = TITRES[vue] ? vue : 'avenir'
  return `${TITRES[v]} · Game Timer`
}
