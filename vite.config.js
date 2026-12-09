import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { execSync } from 'node:child_process'

// Le commit identifie sans ambiguïté la version déployée (Réglages › À propos) ; il est connu à la construction, pas à
// l'exécution. Hors dépôt (archive téléchargée), le build s'annonce « hors dépôt » plutôt que d'échouer.
const commit = (() => {
  try { return execSync('git rev-parse --short HEAD').toString().trim(); }
  catch { return 'hors dépôt'; }
})();

export default defineConfig({
  // Le site vit dans un sous-dossier de GitHub Pages.
  base: '/Game_Timer/',
  define: { __COMMIT__: JSON.stringify(commit), __BUILD_DATE__: JSON.stringify(new Date().toISOString()) },
  plugins: [react()],
})
