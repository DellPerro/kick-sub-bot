const crypto = require('crypto');

// 🔐 Generuje losowy state (opcjonalnie)
function generateState() {
  return crypto.randomBytes(16).toString('hex');
}

/**
 * 🔗 Buduje URL do logowania Kick OAuth
 */
function buildKickOAuthUrl(state) {
  if (!process.env.KICK_CLIENT_ID || !process.env.KICK_REDIRECT_URI) {
    throw new Error('❌ Brakuje KICK_CLIENT_ID lub KICK_REDIRECT_URI w .env');
  }

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: process.env.KICK_CLIENT_ID,
    redirect_uri: process.env.KICK_REDIRECT_URI,
    scope: 'user:read channel:read',
    state,
  });

  const url = `https://id.kick.com/oauth/authorize?${params.toString()}`;

  console.log('✅ OAUTH URL:', url);

  return url;
}

/**
 * 🔁 Wymiana code → access_token
 */
async function exchangeCodeForToken(code) {
  if (!code) throw new Error('❌ Brak code');

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: process.env.KICK_CLIENT_ID,
    client_secret: process.env.KICK_CLIENT_SECRET,
    redirect_uri: process.env.KICK_REDIRECT_URI,
    code,
  });

  console.log('🔁 EXCHANGE CODE:', code);

  const res = await fetch('https://id.kick.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  const text = await res.text();

  if (!res.ok) {
    console.error('❌ TOKEN ERROR:', res.status, text);
    throw new Error(`Token exchange failed: ${res.status}`);
  }

  console.log('✅ TOKEN OK');

  return JSON.parse(text);
}

/**
 * 👤 Pobiera dane użytkownika
 */
async function getKickUser(accessToken) {
  const res = await fetch('https://api.kick.com/public/v1/users', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });

  const text = await res.text();

  if (!res.ok) {
    console.error('❌ USER ERROR:', res.status, text);
    throw new Error(`Kick users API error: ${res.status}`);
  }

  const json = JSON.parse(text);

  const user = Array.isArray(json.data) ? json.data[0] : json.data;

  console.log('✅ USER:', user);

  return user;
}

/**
 * ⭐ Sprawdza czy user jest subem
 */
async function checkUserSubscription(accessToken, channelSlug) {
  // 🔎 pobierz kanał
  const channelRes = await fetch(
    `https://api.kick.com/public/v1/channels?slug=${encodeURIComponent(channelSlug)}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  const channelText = await channelRes.text();

  if (!channelRes.ok) {
    console.error('❌ CHANNEL ERROR:', channelRes.status, channelText);
    return false;
  }

  const channelJson = JSON.parse(channelText);
  const channel = Array.isArray(channelJson.data)
    ? channelJson.data[0]
    : channelJson.data;

  if (!channel) return false;

  const broadcasterId = channel.broadcaster_user_id ?? channel.user_id;

  // 🔎 sprawdź suba
  const subRes = await fetch(
    `https://api.kick.com/public/v1/subscriptions?broadcaster_user_id=${broadcasterId}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (subRes.status === 404) return false;

  const subText = await subRes.text();

  if (!subRes.ok) {
    console.error('❌ SUB ERROR:', subRes.status, subText);
    return false;
  }

  const subJson = JSON.parse(subText);

  const subs = subJson.data;

  return Array.isArray(subs) ? subs.length > 0 : !!subs;
}

module.exports = {
  generateState,
  buildKickOAuthUrl,
  exchangeCodeForToken,
  getKickUser,
  checkUserSubscription,
};
