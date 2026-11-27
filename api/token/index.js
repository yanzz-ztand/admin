const crypto = require("crypto");
const { listTokens, saveToken, getToken } = require("../../lib/db");
const { requireAdmin } = require("../../lib/auth");

function generateToken() {
  // format: XXXX-XXXX-XXXX (huruf besar + angka)
  const part = () => crypto.randomBytes(3).toString("hex").toUpperCase();
  return `${part()}-${part()}-${part()}`;
}

module.exports = async (req, res) => {
  if (!requireAdmin(req, res)) return;

  if (req.method === "GET") {
    const tokens = await listTokens();
    return res.status(200).json({ ok: true, tokens });
  }

  if (req.method === "POST") {
    const { owner, max_devices, expires_at, token } = req.body || {};
    if (!owner) {
      return res.status(400).json({ ok: false, message: "owner wajib diisi" });
    }

    let tokenValue = token && token.trim() ? token.trim() : generateToken();
    const exists = await getToken(tokenValue);
    if (exists) {
      return res.status(409).json({ ok: false, message: "Token sudah dipakai, coba lagi" });
    }

    const record = {
      token: tokenValue,
      owner,
      created_at: Date.now(),
      expires_at: expires_at ? Number(expires_at) : null,
      max_devices: max_devices ? Number(max_devices) : 1,
      devices: [],
    };

    await saveToken(record);
    return res.status(201).json({ ok: true, token: record });
  }

  return res.status(405).json({ ok: false, message: "Method tidak didukung" });
};
