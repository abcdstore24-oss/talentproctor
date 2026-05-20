const { query } = require('../config/database');
const crypto = require('crypto');

class Invitation {
  static generateToken() {
    return crypto.randomBytes(32).toString('hex');
  }

  static async create({ email, org_id, invited_by, role = 'recruiter' }) {
    // Expire any existing pending invite for this email+org
    await query(
      `UPDATE invitations SET status = 'expired'
       WHERE email = ? AND org_id = ? AND status = 'pending'`,
      [email, org_id]
    );

    const token = this.generateToken();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    await query(
      `INSERT INTO invitations (token, email, org_id, invited_by, role, expires_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [token, email, org_id, invited_by, role, expiresAt]
    );

    return token;
  }

  static async findByToken(token) {
    const rows = await query(
      `SELECT i.*, o.name as org_name, o.type as org_type
       FROM invitations i
       JOIN organizations o ON i.org_id = o.org_id
       WHERE i.token = ?`,
      [token]
    );
    return rows[0] || null;
  }

  static async markAccepted(token) {
    await query(
      `UPDATE invitations SET status = 'accepted' WHERE token = ?`,
      [token]
    );
  }

  // Expire all invitations whose expiry has passed
  static async expireOld() {
    await query(
      `UPDATE invitations SET status = 'expired'
       WHERE status = 'pending' AND expires_at < NOW()`
    );
  }

  static async getByOrg(orgId) {
    return await query(
      `SELECT i.invitation_id, i.email, i.role, i.status, i.expires_at, i.created_at,
              u.full_name as invited_by_name
       FROM invitations i
       JOIN users u ON i.invited_by = u.user_id
       WHERE i.org_id = ?
       ORDER BY i.created_at DESC
       LIMIT 50`,
      [orgId]
    );
  }
}

module.exports = Invitation;