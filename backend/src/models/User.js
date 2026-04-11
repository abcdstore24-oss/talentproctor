/**
 * User Model
 * Database operations for users table
 */

const { query } = require('../config/database');

class User {
  /**
   * Create a new user
   */
  static async create({ email, password_hash, full_name, role, phone, organization }) {
    const sql = `
      INSERT INTO users (email, password_hash, full_name, role, phone, organization)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    
    const result = await query(sql, [
      email,
      password_hash,
      full_name,
      role,
      phone || null,
      organization || null,
    ]);
    
    return result.insertId;
  }

  /**
   * Find user by email
   */
  static async findByEmail(email) {
    const sql = 'SELECT * FROM users WHERE email = ?';
    const users = await query(sql, [email]);
    return users[0] || null;
  }

  /**
   * Find user by ID
   */
  static async findById(userId) {
    const sql = 'SELECT * FROM users WHERE user_id = ?';
    const users = await query(sql, [userId]);
    return users[0] || null;
  }

  /**
   * Get user by ID (without password)
   */
  static async getById(userId) {
    const sql = `
      SELECT user_id, email, full_name, role, phone, organization, 
             is_active, created_at, updated_at
      FROM users 
      WHERE user_id = ?
    `;
    const users = await query(sql, [userId]);
    return users[0] || null;
  }

  /**
   * Get all users (without passwords)
   */
  static async getAll() {
    const sql = `
      SELECT user_id, email, full_name, role, phone, organization, 
             is_active, created_at, updated_at
      FROM users
      ORDER BY created_at DESC
    `;
    return await query(sql);
  }

  /**
   * Get users by role
   */
  static async getByRole(role) {
    const sql = `
      SELECT user_id, email, full_name, role, phone, organization, 
             is_active, created_at, updated_at
      FROM users 
      WHERE role = ?
      ORDER BY created_at DESC
    `;
    return await query(sql, [role]);
  }

  /**
   * Update user
   */
  static async update(userId, data) {
    const allowedFields = ['full_name', 'phone', 'organization', 'is_active'];
    const updates = [];
    const values = [];

    Object.keys(data).forEach((key) => {
      if (allowedFields.includes(key)) {
        updates.push(`${key} = ?`);
        values.push(data[key]);
      }
    });

    if (updates.length === 0) {
      return false;
    }

    values.push(userId);
    const sql = `UPDATE users SET ${updates.join(', ')} WHERE user_id = ?`;
    
    const result = await query(sql, values);
    return result.affectedRows > 0;
  }

  /**
   * Delete user
   */
  static async delete(userId) {
    const sql = 'DELETE FROM users WHERE user_id = ?';
    const result = await query(sql, [userId]);
    return result.affectedRows > 0;
  }

  /**
   * Check if email exists
   */
  static async emailExists(email) {
    const sql = 'SELECT user_id FROM users WHERE email = ?';
    const users = await query(sql, [email]);
    return users.length > 0;
  }

  /**
   * Update user password
   */
  static async updatePassword(userId, password_hash) {
    const sql = 'UPDATE users SET password_hash = ? WHERE user_id = ?';
    const result = await query(sql, [password_hash, userId]);
    return result.affectedRows > 0;
  }

  /**
   * Toggle user active status
   */
  static async toggleStatus(userId) {
    const sql = 'UPDATE users SET is_active = NOT is_active WHERE user_id = ?';
    const result = await query(sql, [userId]);
    return result.affectedRows > 0;
  }

  /**
   * Get user count by role
   */
  static async getCountByRole() {
    const sql = `
      SELECT role, COUNT(*) as count 
      FROM users 
      GROUP BY role
    `;
    return await query(sql);
  }

  /**
   * Get all candidates
   */
  static async getCandidates() {
    const sql = `
      SELECT user_id, email, full_name, phone, is_active, created_at
      FROM users
      WHERE role = 'candidate' AND is_active = TRUE
      ORDER BY full_name ASC
    `;
    return await query(sql);
  }


  /**
   * Get multiple users by IDs
   */
  static async getByIds(userIds) {
    if (!userIds || userIds.length === 0) return [];
    
    const placeholders = userIds.map(() => '?').join(',');
    const sql = `
      SELECT user_id, email, full_name, role, phone, is_active
      FROM users
      WHERE user_id IN (${placeholders})
    `;
    return await query(sql, userIds);
  }

  /**
   * Get all recruiters
   */
  static async getRecruiters() {
    const sql = `
      SELECT user_id, email, full_name, organization, phone, is_active, created_at
      FROM users
      WHERE role = 'recruiter' AND is_active = TRUE
      ORDER BY full_name ASC
    `;
    return await query(sql);
  }

}

module.exports = User;
