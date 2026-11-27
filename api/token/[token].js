const { getToken, saveToken, deleteToken } = require("../../lib/db");
const { requireAdmin } = require("../../lib/auth");

module.exports = async (req, res) => {
  if (!requireAdmin(req, res)) return;

  const { token } = req.query;
  const record = await getToken(token);
  if (!record) {
    return res.status(404).json({ ok: false, message: "Token tidak ditemukan" });
  }

  if (req.method === "DELETE") {
    await deleteToken(token);
    return res.status(200).json({ ok: true, message: "Token dihapus" });
  }

  if (req.method === "PATCH") {
    const { owner, max_devices, expires_at, reset_devices, remove_device_id } = req.body || {};

    if (owner !== undefined) record.owner = owner;
    if (max_devices !== undefined) record.max_devices = Number(max_devices);
    if (expires_at !== undefined) record.expires_at = expires_at ? Number(expires_at) : null;

    if (reset_devices) {
      record.devices = [];
    }

    if (remove_device_id) {
      record.devices = (record.devices || []).filter(
        (d) => d.device_id !== remove_device_id
      );
    }

    await saveToken(record);
    return res.status(200).json({ ok: true, token: record });
  }

  return res.status(405).json({ ok: false, message: "Method tidak didukung" });
};
