const ORIGIN = 'https://www.forgedconvergence.online';
const ROUTES = Object.freeze({ home: '/', duel: '/play', commander: '/commander', decks: '/forge', collection: '/collection', profile: '/profile' });
function classify(raw) {
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' || url.username || url.password) return 'deny';
    if (url.origin === ORIGIN) return 'game';
    if (url.origin === 'https://discord.com' || url.origin === 'https://accounts.google.com') return 'auth';
    return 'external';
  } catch { return 'deny'; }
}
module.exports = { ORIGIN, ROUTES, classify };
