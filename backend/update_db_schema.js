const db = require('./config/database');

async function updateSchema() {
    try {
        console.log('🔄 Updating database schema...');

        const queries = [
            "ALTER TABLE registrations ADD COLUMN IF NOT EXISTS registration_number VARCHAR(100) AFTER full_name",
            "ALTER TABLE registrations ADD COLUMN IF NOT EXISTS dob DATE AFTER registration_number",
            "ALTER TABLE registrations ADD COLUMN IF NOT EXISTS year VARCHAR(10) AFTER dob",
            "ALTER TABLE registrations ADD COLUMN IF NOT EXISTS section VARCHAR(5) AFTER year"
        ];

        for (const query of queries) {
            try {
                await db.query(query);
                console.log(`✅ Executed: ${query}`);
            } catch (err) {
                // If error is duplicate column (1060), ignore it
                if (err.errno === 1060 || err.code === 'ER_DUP_FIELDNAME') {
                    console.log(`ℹ️ Column already exists (Skipped): ${query}`);
                } else {
                    // For older MySQL versions that don't support IF NOT EXISTS in ALTER
                    if (query.includes('IF NOT EXISTS')) {
                        const simpleQuery = query.replace('IF NOT EXISTS ', '');
                        try {
                            await db.query(simpleQuery);
                            console.log(`✅ Executed (retry): ${simpleQuery}`);
                        } catch (retryErr) {
                            if (retryErr.errno === 1060 || retryErr.code === 'ER_DUP_FIELDNAME') {
                                console.log(`ℹ️ Column already exists (Skipped): ${simpleQuery}`);
                            } else {
                                console.error(`❌ Failed: ${simpleQuery}`, retryErr.message);
                            }
                        }
                    } else {
                        console.error(`❌ Failed: ${query}`, err.message);
                    }
                }
            }
        }

        console.log('✨ Schema update complete!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Fatal error:', error);
        process.exit(1);
    }
}

updateSchema();
