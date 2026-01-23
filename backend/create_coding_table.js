const db = require('./config/db');
const fs = require('fs');
const path = require('path');

async function migrate() {
    try {
        console.log('🔄 Creating coding_submissions table...');

        await db.query(`
      CREATE TABLE IF NOT EXISTS coding_submissions (
          id INT AUTO_INCREMENT PRIMARY KEY,
          user_id INT NOT NULL,
          program_number INT NOT NULL,
          passed_count INT NOT NULL,
          passed_test_cases TEXT, 
          failed_test_cases TEXT, 
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES registrations(id) ON DELETE CASCADE,
          INDEX idx_user_program (user_id, program_number)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

        console.log('✅ Table created successfully.');
        process.exit(0);

    } catch (err) {
        console.error('❌ Migration failed:', err);
        process.exit(1);
    }
}

migrate();
