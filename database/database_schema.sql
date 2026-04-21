-- =====================================================
-- TalentProctor Database Schema
-- MySQL 8.0+
-- =====================================================

-- Drop existing tables (in correct order to handle foreign keys)
DROP TABLE IF EXISTS monitoring_logs;
DROP TABLE IF EXISTS answers;
DROP TABLE IF EXISTS test_candidates;
DROP TABLE IF EXISTS questions;
DROP TABLE IF EXISTS tests;
DROP TABLE IF EXISTS users;

-- =====================================================
-- 1. USERS TABLE
-- =====================================================
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role ENUM('admin', 'recruiter', 'candidate') NOT NULL,
    phone VARCHAR(20),
    organization VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================
-- 2. TESTS TABLE
-- =====================================================
CREATE TABLE tests (
    test_id INT AUTO_INCREMENT PRIMARY KEY,
    recruiter_id INT NOT NULL,
    test_title VARCHAR(255) NOT NULL,
    test_description TEXT,
    duration_minutes INT NOT NULL,
    total_marks INT DEFAULT 0,
    
    -- Scheduling
    start_time DATETIME NOT NULL,
    end_time DATETIME NOT NULL,
    
    -- Proctoring Settings
    enable_webcam BOOLEAN DEFAULT TRUE,
    enable_second_camera BOOLEAN DEFAULT FALSE,
    enable_location_tracking BOOLEAN DEFAULT FALSE,
    allowed_latitude DECIMAL(10, 8),
    allowed_longitude DECIMAL(11, 8),
    location_radius_meters INT DEFAULT 1000,
    
    -- Browser Monitoring
    enable_tab_monitoring BOOLEAN DEFAULT TRUE,
    enable_window_blur_detection BOOLEAN DEFAULT TRUE,
    max_tab_switches INT DEFAULT 3,
    
    -- Test Settings
    randomize_questions BOOLEAN DEFAULT FALSE,
    show_results_immediately BOOLEAN DEFAULT FALSE,
    passing_percentage DECIMAL(5, 2) DEFAULT 40.00,
    
    -- Status
    status ENUM('draft', 'scheduled', 'active', 'completed', 'cancelled') DEFAULT 'draft',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (recruiter_id) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_recruiter (recruiter_id),
    INDEX idx_status (status),
    INDEX idx_start_time (start_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================
-- 3. QUESTIONS TABLE
-- =====================================================
CREATE TABLE questions (
    question_id INT AUTO_INCREMENT PRIMARY KEY,
    test_id INT NOT NULL,
    question_type ENUM('mcq', 'coding') NOT NULL,
    question_number INT NOT NULL,
    question_text TEXT NOT NULL,
    
    -- MCQ
    option_a TEXT,
    option_b TEXT,
    option_c TEXT,
    option_d TEXT,
    correct_option CHAR(1),
    
    -- Coding
    supported_languages JSON,
    initial_codes JSON,
    test_cases JSON,
    
    -- Common
    marks INT NOT NULL DEFAULT 1,
    difficulty ENUM('easy', 'medium', 'hard') DEFAULT 'medium',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (test_id) REFERENCES tests(test_id) ON DELETE CASCADE,
    INDEX idx_test (test_id),
    INDEX idx_type (question_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================
-- 4. TEST_CANDIDATES TABLE (Many-to-Many)
-- =====================================================
CREATE TABLE test_candidates (
    assignment_id INT AUTO_INCREMENT PRIMARY KEY,
    test_id INT NOT NULL,
    candidate_id INT NOT NULL,
    
    -- Enrollment
    invited_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    invitation_status ENUM('pending', 'accepted', 'declined') DEFAULT 'pending',
    
    -- Test Session
    started_at DATETIME,
    submitted_at DATETIME,
    time_taken_minutes INT,
    
    -- Results
    score DECIMAL(5, 2),
    percentage DECIMAL(5, 2),
    result_status ENUM('pending', 'pass', 'fail') DEFAULT 'pending',
    
    -- Proctoring Data
    total_tab_switches INT DEFAULT 0,
    total_window_blurs INT DEFAULT 0,
    location_verified BOOLEAN DEFAULT FALSE,
    webcam_verified BOOLEAN DEFAULT FALSE,
    second_camera_verified BOOLEAN DEFAULT FALSE,
    
    -- Flags
    is_suspicious BOOLEAN DEFAULT FALSE,
    examiner_notes TEXT,
    
    FOREIGN KEY (test_id) REFERENCES tests(test_id) ON DELETE CASCADE,
    FOREIGN KEY (candidate_id) REFERENCES users(user_id) ON DELETE CASCADE,
    UNIQUE KEY unique_test_candidate (test_id, candidate_id),
    INDEX idx_test (test_id),
    INDEX idx_candidate (candidate_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================
-- 5. ANSWERS TABLE
-- =====================================================
CREATE TABLE answers (
    answer_id INT AUTO_INCREMENT PRIMARY KEY,
    assignment_id INT NOT NULL,
    question_id INT NOT NULL,
    
    -- Answer Data
    selected_option CHAR(1),
    code_answer TEXT,
    selected_language VARCHAR(50) NULL, 
    
    -- Evaluation
    is_correct BOOLEAN,
    marks_obtained DECIMAL(5, 2) DEFAULT 0,
    
    -- Metadata
    time_spent_seconds INT,
    answered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (assignment_id) REFERENCES test_candidates(assignment_id) ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES questions(question_id) ON DELETE CASCADE,
    UNIQUE KEY unique_answer (assignment_id, question_id),
    INDEX idx_assignment (assignment_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================
-- 6. MONITORING_LOGS TABLE
-- =====================================================
CREATE TABLE monitoring_logs (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    assignment_id INT NOT NULL,
    
    -- Event Types
    event_type ENUM(
        'tab_switch',
        'window_blur',
        'copy_attempt',
        'paste_attempt',
        'right_click',
        'fullscreen_exit',
        'webcam_snapshot',
        'location_check',
        'suspicious_activity'
    ) NOT NULL,
    
    -- Event Data
    event_description TEXT,
    severity ENUM('low', 'medium', 'high', 'critical') DEFAULT 'medium',
    
    -- Media/Location
    snapshot_url VARCHAR(500),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    
    -- Browser Info
    user_agent TEXT,
    ip_address VARCHAR(45),
    
    -- Timestamp
    logged_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (assignment_id) REFERENCES test_candidates(assignment_id) ON DELETE CASCADE,
    INDEX idx_assignment (assignment_id),
    INDEX idx_event_type (event_type),
    INDEX idx_severity (severity),
    INDEX idx_logged_at (logged_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================
-- SAMPLE DATA (For Testing)
-- =====================================================

-- Insert Admin User (Password - Admin@123)
INSERT INTO users (email, password_hash, full_name, role) VALUES
('admin@talentproctor.com', '$2a$10$/jtOps82JzjEjOSXZl63r./NGFwev19.IgN6kSDJ0FvM5kbEZxbhW', 'System Admin', 'admin');

-- Insert Sample Recruiter (Password - Recruiter@123)
INSERT INTO users (email, password_hash, full_name, role, organization) VALUES
('recruiter@company.com', '$2a$10$g4ZGoAjfdaIHcsz3We47kuuFAh94EKyfAy4fvDs29ev6Lq81hU9Oi', 'John Recruiter', 'recruiter', 'Tech Corp');

-- Insert Sample Candidates (Password - Candidate@123)
INSERT INTO users (email, password_hash, full_name, role) VALUES
('candidate1@test.com', '$2a$10$CHweXYAc/WecFIzQ.FGMMuzV5DMcrlCg5I8fRxDLHvF/RtJ/oG/y2', 'Alice Candidate', 'candidate'),
('candidate2@test.com', '$2a$10$CHweXYAc/WecFIzQ.FGMMuzV5DMcrlCg5I8fRxDLHvF/RtJ/oG/y2', 'Bob Student', 'candidate');

-- =====================================================
-- VIEWS FOR REPORTING
-- =====================================================

-- View: Test Results Summary
CREATE VIEW vw_test_results AS
SELECT 
    t.test_id,
    t.test_title,
    u.full_name as recruiter_name,
    COUNT(tc.assignment_id) as total_candidates,
    AVG(tc.percentage) as avg_percentage,
    SUM(CASE WHEN tc.is_suspicious THEN 1 ELSE 0 END) as suspicious_count
FROM tests t
JOIN users u ON t.recruiter_id = u.user_id
LEFT JOIN test_candidates tc ON t.test_id = tc.test_id
GROUP BY t.test_id, t.test_title, u.full_name;

-- View: Candidate Performance
CREATE VIEW vw_candidate_performance AS
SELECT 
    u.user_id,
    u.full_name,
    u.email,
    COUNT(tc.assignment_id) as tests_taken,
    AVG(tc.percentage) as avg_score,
    SUM(tc.total_tab_switches) as total_violations
FROM users u
JOIN test_candidates tc ON u.user_id = tc.candidate_id
WHERE u.role = 'candidate'
GROUP BY u.user_id, u.full_name, u.email;

-- =====================================================
-- EVENT SCHEDULER
-- =====================================================

-- Enable MySQL Event Scheduler
SET GLOBAL event_scheduler = ON;

-- Auto-update test status every minute based on start_time and end_time
DROP EVENT IF EXISTS evt_update_test_status;

CREATE EVENT evt_update_test_status
ON SCHEDULE EVERY 1 MINUTE
STARTS CURRENT_TIMESTAMP
DO
BEGIN
    -- scheduled → active: start time reached but not yet ended
    UPDATE tests
    SET status = 'active'
    WHERE status = 'scheduled'
      AND start_time <= NOW()
      AND end_time   >  NOW();

    -- scheduled/active → completed: end time has passed
    UPDATE tests
    SET status = 'completed'
    WHERE status IN ('scheduled', 'active')
      AND end_time <= NOW();
END;

-- =====================================================
-- END OF SCHEMA
-- =====================================================