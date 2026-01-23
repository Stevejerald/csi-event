-- Create coding_submissions table
CREATE TABLE IF NOT EXISTS coding_submissions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    program_number INT NOT NULL,
    passed_count INT NOT NULL,
    passed_test_cases TEXT, -- JSON or comma separated string
    failed_test_cases TEXT, -- JSON or comma separated string
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES registrations(id) ON DELETE CASCADE,
    INDEX idx_user_program (user_id, program_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
