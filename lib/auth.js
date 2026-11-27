function isAdmin(req) {
  const key = req.headers["x-admin-key"];
  return !!process.env.ADMIN_KEY && key === process.env.ADMIN_KEY;
}

function requireAdmin(req, res) {
  if (!isAdmin(req)) {
    res.status(401).json({ ok: false, message: "Admin key salah atau tidak ada" });
    return false;
  }
  return true;
}

module.exports = { isAdmin, requireAdmin };
