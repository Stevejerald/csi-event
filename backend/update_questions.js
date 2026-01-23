require('dotenv').config();
const db = require('./config/db');

async function updateQuestions() {
    try {
        console.log('🔄 Cleaning up old coding data...');

        // Clear existing data (order matters due to foreign keys)
        await db.query('DELETE FROM coding_submissions');
        await db.query('DELETE FROM coding_testcases');
        await db.query('DELETE FROM coding_questions');

        console.log('✅ Old data cleared.');

        // Insert new question
        console.log('➕ Adding "Inverted Right Triangle" question...');

        const [qResult] = await db.query(`
      INSERT INTO coding_questions (title, description, input_format, output_format, constraints)
      VALUES (?, ?, ?, ?, ?)
    `, [
            'Inverted Right Triangle Pattern',
            'Write a program to print an inverted right-angled triangle pattern using the * symbol. The first row contains n stars, and each subsequent row contains one star less than the previous row.',
            'The number of rows n (integer).',
            'The inverted triangle pattern where stars in each row are separated by a space.',
            '1 <= n <= 100'
        ]);

        const questionId = qResult.insertId;

        // Insert test cases
        // Note: The output format in the prompt implies space-separated stars.
        // " * * * *" vs "* * * *" -> The prompt examples show "* * * *" (spaced).
        // Test case inputs are just the number.

        console.log('➕ Adding test cases...');

        const testCases = [
            {
                input: '4',
                output: '* * * *\n* * *\n* *\n*',
                marks: 10
            },
            {
                input: '3',
                output: '* * *\n* *\n*',
                marks: 10
            },
            {
                input: '5',
                output: '* * * * *\n* * * *\n* * *\n* *\n*',
                marks: 10
            }
        ];

        for (const tc of testCases) {
            await db.query(`
        INSERT INTO coding_testcases (question_id, input, expected_output, marks)
        VALUES (?, ?, ?, ?)
      `, [questionId, tc.input, tc.output, tc.marks]);
        }

        console.log('✅ Question and test cases updated successfully!');
        process.exit(0);

    } catch (err) {
        console.error('❌ Error updating questions:', err);
        process.exit(1);
    }
}

updateQuestions();
