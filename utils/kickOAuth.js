const crypto = require('crypto');

/**
 * Buduje URL do autoryzacji Kick OAuth 2.1 (PKCE).
 * Scope "channel:read" pozwala odczytać dane kanału zalogowanego użytkownika,
 * w tym czy jest subskrybentem danego kanału.
 */
function buildKickOAuthUrl(state) {
  const params = new URLSearchParams({
    response_type:         'code',
    client_id:             process.env.KICK_CLIENT_ID,
    redirect_uri:          process.env.KICK_REDIRECT_URI,
    scope:                 'user:read channel:read',
    state,
  });

  return `https://id.kick.com/oauth/authorize?${params.toString()}`;
}

/**
 * Wymienia kod autoryzacyjny na access token.
 */
async function exchangeCodeForToken(code) {
  const body = new URLSearchParams({
    grant_type:    'authorization_code',
    client_id:     process.env.KICK_CLIENT_ID,
    client_secret: process.env.KICK_CLIENT_SECRET,
    redirect_uri:  process.env.KICK_REDIRECT_URI,
    code,
  });

  const res = await fetch('https://id.kick.com/oauth/token', {
    method:  'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body:    body.toString(),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Token exchange failed: ${res.status} ${text}`);
  }

  return res.json(); // { access_token, refresh_token, expires_in, ... }
}

/**
 * Pobiera dane zalogowanego użytkownika Kick.
 * Endpoint: GET https://api.kick.com/public/v1/users
 * (bez parametrów → zwraca dane aktualnie zalogowanego użytkownika)
 */
async function getKickUser(accessToken) {
  const res = await fetch('https://api.kick.com/public/v1/users', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept:        'application/json',
    },
  });

  if (!res.ok) throw new Error(`Kick users API: ${res.status}`);
  const json = await res.json();
  // Zwraca tablicę; bierzemy pierwszy element
  return Array.isArray(json.data) ? json.data[0] : json.data;
}

/**
 * Sprawdza czy użytkownik jest subskrybentem danego kanału.
 * Kick API v1: GET /public/v1/channels?broadcaster_user_id=X
 * Pole `subscription` w odpowiedzi wskazuje na aktywny sub.
 *
 * UWAGA: Kick nie ma jeszcze dedykowanego endpointu "czy user X jest subem kanału Y"
 * w oficjalnym API. Zamiast tego sprawdzamy przez endpoint subskrypcji użytkownika.
 *
 * Endpoint: GET https://api.kick.com/public/v1/subscriptions?broadcaster_user_id={id}
 * Wymaga scope: channel:read po stronie właściciela kanału LUB user:read po stronie subskrybenta.
 *
 * Korzystamy z podejścia: zalogowany user pyta o swoje subskrypcje i szukamy kanału.
 */
async function checkUserSubscription(accessToken, kickChannelSlug) {
  // Krok 1: pobierz ID kanału po slugu
  const channelRes = await fetch(`https://api.kick.com/public/v1/channels?slug=${encodeURIComponent(kickChannelSlug)}`, {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' },
  });

  if (!channelRes.ok) {
    console.error('Channel lookup error:', channelRes.status, await channelRes.text());
    return false;
  }

  const channelJson = await channelRes.json();
  const channelData = Array.isArray(channelJson.data) ? channelJson.data[0] : channelJson.data;

  if (!channelData) {
    console.error('Channel not found:', kickChannelSlug);
    return false;
  }

  const broadcasterId = channelData.broadcaster_user_id ?? channelData.user_id;

  // Krok 2: sprawdź subskrypcje użytkownika dla tego kanału
  const subRes = await fetch(
    `https://api.kick.com/public/v1/subscriptions?broadcaster_user_id=${broadcasterId}`,
    { headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' } }
  );

  if (subRes.status === 404) return false; // brak suba
  if (!subRes.ok) {
    console.error('Subscription check error:', subRes.status, await subRes.text());
    return false;
  }

  const subJson = await subRes.json();
  // Jeśli odpowiedź zawiera dane subskrypcji → user jest subem
  const subs = subJson.data;
  return Array.isArray(subs) ? subs.length > 0 : !!subs;
}

module.exports = { buildKickOAuthUrl, exchangeCodeForToken, getKickUser, checkUserSubscription };
