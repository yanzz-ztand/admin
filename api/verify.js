const { getToken, saveToken } = require("../lib/db");

function getClientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  if (fwd) return fwd.split(",")[0].trim();
  return req.socket?.remoteAddress || "unknown";
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, message: "Method tidak didukung" });
  }

  const { token, device_id } = req.body || {};
  if (!token || !device_id) {
    return res.status(400).json({ ok: false, message: "token dan device_id wajib diisi" });
  }

  try {
    const record = await getToken(token);
    if (!record) {
      return res.status(403).json({ ok: false, message: "Token tidak valid" });
    }

    if (record.expires_at && Date.now() > record.expires_at) {
      return res.status(403).json({ ok: false, message: "Token sudah kedaluwarsa" });
    }

    const ip = getClientIp(req);
    const devices = record.devices || [];
    const existing = devices.find((d) => d.device_id === device_id);

    if (existing) {
      if (existing.ip !== ip) {
        // Device sama, tapi IP berubah -> ditolak (kebijakan: IP berubah = akses ditolak
        // sampai admin reset device ini lewat panel admin).
        return res.status(403).json({
          ok: false,
          message: "IP berubah untuk device ini. Minta admin reset device di panel admin.",
        });
      }
      existing.last_seen = Date.now();
    } else {
      const maxDevices = record.max_devices || 1;
      if (devices.length >= maxDevices) {
        return res.status(403).json({
          ok: false,
          message: "Jumlah perangkat maksimal untuk token ini sudah tercapai",
        });
      }
      devices.push({
        device_id,
        ip,
        first_seen: Date.now(),
        last_seen: Date.now(),
      });
    }

    record.devices = devices;
    await saveToken(record);

    return res.status(200).json({
      ok: true,
      owner: record.owner,
      expires_at: record.expires_at,
      message: "Token valid",
    });
  } catch (err) {
    return res.status(500).json({ ok: false, message: "Server error: " + err.message });
  }
};
