/**
 * Test Model - PERFECT MATCH for database_schema.sql
 * Matches your exact database column names
 */

const { query } = require('../config/database');

class Test {
  /**
   * Create a new test
   */
  static async create(testData) {
    const sql = `
      INSERT INTO tests (
        recruiter_id, test_title, test_description, duration_minutes,
        start_time, end_time,
        enable_webcam, enable_second_camera, enable_location_tracking,
        allowed_latitude, allowed_longitude, location_radius_meters,
        enable_tab_monitoring, enable_window_blur_detection, max_tab_switches,
        randomize_questions, show_results_immediately, passing_percentage,
        status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    const result = await query(sql, [
      testData.recruiter_id,
      testData.title, // Frontend uses 'title', DB uses 'test_title'
      testData.description || null,
      testData.duration_minutes,
      testData.start_time,
      testData.end_time,
      testData.enable_webcam ?? true,
      testData.enable_second_camera ?? false,
      testData.enable_location_tracking ?? false,
      testData.allowed_latitude || null,
      testData.allowed_longitude || null,
      testData.allowed_radius || 1000, // Maps to location_radius_meters
      testData.enable_tab_switch_detection ?? true, // Maps to enable_tab_monitoring
      testData.enable_window_blur_detection ?? true,
      testData.max_tab_switches || 3,
      testData.randomize_questions ?? false,
      testData.show_results_immediately ?? false,
      testData.passing_percentage || 40.00,
      testData.status || 'draft',
    ]);
    
    return result.insertId;
  }

  /**
   * Get all tests
   */
  static async getAll() {
    const sql = `
      SELECT t.*, 
             t.test_title as title,
             t.test_description as description,
             t.location_radius_meters as allowed_radius,
             t.enable_tab_monitoring as enable_tab_switch_detection,
             u.full_name as recruiter_name, 
             u.email as recruiter_email,
             (SELECT COUNT(*) FROM questions WHERE test_id = t.test_id) as question_count,
             (SELECT COUNT(*) FROM test_candidates WHERE test_id = t.test_id) as candidate_count
      FROM tests t
      LEFT JOIN users u ON t.recruiter_id = u.user_id
      ORDER BY t.created_at DESC
    `;
    return await query(sql);
  }

  /**
   * Get tests by recruiter
   */
  static async getByRecruiter(recruiterId) {
    const sql = `
      SELECT t.*,
             t.test_title as title,
             t.test_description as description,
             t.location_radius_meters as allowed_radius,
             t.enable_tab_monitoring as enable_tab_switch_detection,
             (SELECT COUNT(*) FROM questions WHERE test_id = t.test_id) as question_count,
             (SELECT COUNT(*) FROM test_candidates WHERE test_id = t.test_id) as candidate_count
      FROM tests t
      WHERE t.recruiter_id = ?
      ORDER BY t.created_at DESC
    `;
    return await query(sql, [recruiterId]);
  }

  /**
   * Get test by ID
   */
  static async getById(testId) {
    const sql = `
      SELECT t.*, 
             t.test_title as title,
             t.test_description as description,
             t.location_radius_meters as allowed_radius,
             t.enable_tab_monitoring as enable_tab_switch_detection,
             u.full_name as recruiter_name, 
             u.email as recruiter_email,
             (SELECT COUNT(*) FROM questions WHERE test_id = t.test_id) as question_count,
             (SELECT COUNT(*) FROM test_candidates WHERE test_id = t.test_id) as candidate_count
      FROM tests t
      LEFT JOIN users u ON t.recruiter_id = u.user_id
      WHERE t.test_id = ?
    `;
    const tests = await query(sql, [testId]);
    return tests[0] || null;
  }

  /**
   * Update test
   */
  static async update(testId, testData) {
    // Map frontend field names to database column names
    const fieldMapping = {
      'title': 'test_title',
      'description': 'test_description',
      'allowed_radius': 'location_radius_meters',
      'enable_tab_switch_detection': 'enable_tab_monitoring',
    };
    
    const allowedFields = [
      'test_title', 'test_description', 'duration_minutes', 
      'start_time', 'end_time',
      'enable_webcam', 'enable_second_camera', 'enable_location_tracking',
      'allowed_latitude', 'allowed_longitude', 'location_radius_meters',
      'enable_tab_monitoring', 'enable_window_blur_detection', 'max_tab_switches',
      'randomize_questions', 'show_results_immediately', 'passing_percentage',
      'status'
    ];
    
    const updates = [];
    const values = [];

    Object.keys(testData).forEach((key) => {
      // Map frontend field names to database column names
      const dbField = fieldMapping[key] || key;
      
      if (allowedFields.includes(dbField)) {
        updates.push(`${dbField} = ?`);
        values.push(testData[key]);
      }
    });

    if (updates.length === 0) {
      return false;
    }

    values.push(testId);
    const sql = `UPDATE tests SET ${updates.join(', ')} WHERE test_id = ?`;
    
    const result = await query(sql, values);
    return result.affectedRows > 0;
  }

  /**
   * Delete test
   */
  static async delete(testId) {
    const sql = 'DELETE FROM tests WHERE test_id = ?';
    const result = await query(sql, [testId]);
    return result.affectedRows > 0;
  }

  /**
   * Get test statistics
   */
  static async getStats(recruiterId = null) {
    let sql = `
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as draft,
        SUM(CASE WHEN status = 'scheduled' THEN 1 ELSE 0 END) as scheduled,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed
      FROM tests
    `;
    
    const params = [];
    if (recruiterId) {
      sql += ' WHERE recruiter_id = ?';
      params.push(recruiterId);
    }
    
    const result = await query(sql, params);
    return result[0];
  }

  /**
   * Check if test belongs to recruiter
   */
  static async belongsToRecruiter(testId, recruiterId) {
    const sql = 'SELECT test_id FROM tests WHERE test_id = ? AND recruiter_id = ?';
    const tests = await query(sql, [testId, recruiterId]);
    return tests.length > 0;
  }

  /**
   * Publish test (change status to scheduled)
   */
  static async publish(testId) {
    const sql = 'UPDATE tests SET status = ? WHERE test_id = ?';
    const result = await query(sql, ['scheduled', testId]);
    return result.affectedRows > 0;
  }

  /**
   * Get question count for a test
   */
  static async getQuestionCount(testId) {
    const sql = 'SELECT COUNT(*) as count FROM questions WHERE test_id = ?';
    const result = await query(sql, [testId]);
    return result[0].count;
  }

  /**
   * Update test total marks
   * Called when questions are added/updated/deleted
   */
  static async updateTotalMarks(testId, totalMarks) {
    const sql = `
      UPDATE tests 
      SET total_marks = ?
      WHERE test_id = ?
    `;
    const result = await query(sql, [totalMarks, testId]);
    return result.affectedRows > 0;
  }
}

module.exports = Test;
