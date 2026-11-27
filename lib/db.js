// Helper tipis ke Upstash Redis REST API (tanpa dependency tambahan).
// Dokumentasi: https://upstash.com/docs/redis/features/restapi

const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL;
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

async function redis(...args) {
  if (!UPSTASH_URL || !UPSTASH_TOKEN) {
    throw new Error(
      "UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN belum di-set di Environment Variables Vercel"
    );
  }
  const res = await fetch(UPSTASH_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${UPSTASH_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return data.result;
}

const KEY_PREFIX = "gg:token:";
const INDEX_KEY = "gg:tokens";

function keyOf(token) {
  return KEY_PREFIX + token;
}

async function getToken(token) {
  const raw = await redis("GET", keyOf(token));
  return raw ? JSON.parse(raw) : null;
}

async function saveToken(record) {
  await redis("SET", keyOf(record.token), JSON.stringify(record));
  await redis("SADD", INDEX_KEY, record.token);
  return record;
}

async function deleteToken(token) {
  await redis("DEL", keyOf(token));
  await redis("SREM", INDEX_KEY, token);
}

async function listTokens() {
  const members = (await redis("SMEMBERS", INDEX_KEY)) || [];
  const records = [];
  for (const t of members) {
    const r = await getToken(t);
    if (r) records.push(r);
    else await redis("SREM", INDEX_KEY, t); // bersihin index yg kedaluwarsa/hilang
  }
  // terbaru duluan
  records.sort((a, b) => (b.created_at || 0) - (a.created_at || 0));
  return records;
}

module.exports = { getToken, saveToken, deleteToken, listTokens };
