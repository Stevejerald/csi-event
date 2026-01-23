const express = require('express');
const router = express.Router();
const db = require('../config/db');
const runJavaCode = require('../utils/javaCompiler');
const { verifyToken } = require('../middleware/auth');

/**
 * GET coding questions (Student)
 */
router.get('/questions', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, title, description, input_format, output_format, constraints 
       FROM coding_questions`
    );

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

/**
 * PROXY RUN CODE (To avoid Mixed Content / CORS on frontend)
 */
router.post('/run', verifyToken, async (req, res) => {
  try {
    const { code, input } = req.body;
    const result = await runJavaCode(code, input || '');
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ verdict: 'Error', output: 'Server error' });
  }
});

/**
 * SUBMIT CODE
 */
// Hardcoded problems as requested to ensure correct test cases
const PROBLEMS = {
  1: {
    title: "Inverted Right Triangle Pattern",
    testCases: [
      { input: "4", output: "* * * *\n* * *\n* *\n*", marks: 10 },
      { input: "3", output: "* * *\n* *\n*", marks: 10 },
      { input: "5", output: "* * * * *\n* * * *\n* * *\n* *\n*", marks: 10 }
    ]
  },
  2: {
    title: "Check Palindrome String",
    testCases: [
      { input: "madam", output: "YES", marks: 10 },
      { input: "java", output: "NO", marks: 10 },
      { input: "level", output: "YES", marks: 10 }
    ]
  }
};

router.post('/submit', verifyToken, async (req, res) => {
  try {
    const { questionId, sourceCode, languageId } = req.body;
    const userId = req.user.id;

    // Use hardcoded testcases instead of DB to fix "Sum of Digits" issue
    const problem = PROBLEMS[questionId] || PROBLEMS[1]; // Default to 1
    const testcases = problem.testCases;

    let totalScore = 0;
    const results = [];

    // Run code against each testcase
    for (const tc of testcases) {
      const { verdict, output } = await runJavaCode(sourceCode, tc.input);

      // Normalize strings for comparison (trim whitespace)
      const expected = tc.output.trim();
      const actual = output ? output.trim() : '';

      const isCorrect = actual === expected;

      if (isCorrect) {
        totalScore += tc.marks;
      }

      results.push({
        testcase_id: results.length + 1,
        is_correct: isCorrect,
        expected,
        actual, // Send actual output back for debugging
        verdict
      });
    }

    // Save submission to DB for record keeping
    await db.query(
      `INSERT INTO coding_submissions
       (user_id, question_id, language_id, source_code, score, execution_time, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        questionId,
        languageId || 62,
        sourceCode,
        totalScore,
        0,
        'Submitted'
      ]
    );

    res.json({
      success: true,
      verdict: totalScore === (testcases.length * 10) ? 'Accepted' : 'Wrong Answer',
      score: totalScore,
      details: results.find(r => !r.is_correct) ? {
        failedTestCase: results.findIndex(r => !r.is_correct) + 1,
        expected: results.find(r => !r.is_correct).expected,
        received: results.find(r => !r.is_correct).actual
      } : {},
      results
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, verdict: 'Server Error', details: { error: 'Submission failed' } });
  }
});

/**
 * SAVE SUBMISSION RESULT (Called after frontend verifies all test cases)
 */
router.post('/submit-result', verifyToken, async (req, res) => {
  try {
    const { programId, passedCount, passedTestCases, failedTestCases } = req.body;
    const userId = req.user.id;

    await db.query(
      `INSERT INTO coding_submissions 
            (user_id, program_number, passed_count, passed_test_cases, failed_test_cases)
            VALUES (?, ?, ?, ?, ?)`,
      [
        userId,
        programId,
        passedCount,
        JSON.stringify(passedTestCases || []),
        JSON.stringify(failedTestCases || [])
      ]
    );

    res.json({ success: true, message: 'Result saved successfully' });

  } catch (err) {
    console.error('Save result error:', err);
    res.status(500).json({ success: false, message: 'Failed to save result' });
  }
});

/**
 * CHECK if user has already submitted coding exam
 */
router.get('/check-status', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await db.query(
      `SELECT id, program_number, passed_count, created_at 
       FROM coding_submissions 
       WHERE user_id = ? 
       LIMIT 1`,
      [userId]
    );

    res.json({
      success: true,
      hasSubmitted: rows.length > 0,
      submission: rows[0] || null
    });

  } catch (err) {
    console.error('Check status error:', err);
    res.status(500).json({ success: false, message: 'Failed to check status' });
  }
});

module.exports = router;
