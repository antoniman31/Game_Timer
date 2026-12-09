// Code de liste : seule clé de la copie gardée côté relais (Cloudflare KV). Il reste dans ce navigateur (gt_code) :
// jamais dans un export, un journal ni le dépôt.
export const CLE_CODE = 'gt_code';
// Alphabet de Crockford (sans I, L, O, U) : même alphabet que le Worker, 26 caractères = 130 bits.
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const FORME_CODE = /^[0-9A-HJKMNP-TV-Z]{26}$/;

// 256 est un multiple de 32 : `octet & 31` ne favorise aucun caractère.
export function genererCode(aleatoire = (n) => crypto.getRandomValues(new Uint8Array(n))) {
  return Array.from(aleatoire(26), (o) => ALPHABET[o & 31]).join('');
}

// Saisie tolérante : minuscules, espaces et tirets ignorés (un code se recopie à la main depuis un autre appareil).
export function normaliserCode(texte) {
  const code = String(texte ?? '').toUpperCase().replace(/[\s-]/g, '');
  return FORME_CODE.test(code) ? code : null;
}

export function lireCode(stockage = globalThis.localStorage) {
  try { return normaliserCode(stockage.getItem(CLE_CODE)) ?? ''; } catch { return ''; }
}

export function ecrireCode(code, stockage = globalThis.localStorage) {
  try {
    if (!code) stockage.removeItem(CLE_CODE); else stockage.setItem(CLE_CODE, code);
    return { ok: true };
  } catch {
    return { ok: false, raison: "Le code n'a pas pu être enregistré sur cet appareil : libère de la place ou autorise le stockage du site, puis réessaie." };
  }
}

// Réponse de PUT /liste -> état affiché dans Réglages. `webhook: 'revoque'` : Discord a refusé le webhook (401, 403 ou 404).
export const statutDepot = (reponse) => (reponse?.webhook === 'revoque' ? 'webhook' : 'ok');
