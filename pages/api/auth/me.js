const { requireAuth } = require('../../../lib/auth');

export default function handler(req, res) {
  const user = requireAuth(req, res);
  if (!user) return;
  return res.status(200).json({ user });
}
