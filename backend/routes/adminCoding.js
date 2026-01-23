const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { verifyToken, isAdmin } = require('../middleware/auth');

/**
 * ADD CODING QUESTION (ADMIN ONLY)
 */
router.post('/coding-questions', verifyToken, isAdmin, async (req, res) => {
  try {
    const {
      title,
      description,
      inputFormat,
      outputFormat,
      constraints
    } = req.body;

    await db.query(
      `INSERT INTO coding_questions
       (title, description, input_format, output_format, constraints, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [title, description, inputFormat, outputFormat, constraints, req.user.id]
    );

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

/**
 * ADD TESTCASE (ADMIN ONLY)
 */
router.post(
  '/coding-questions/:id/testcases',
  verifyToken,
  isAdmin,
  async (req, res) => {
    try {
      const { input, expectedOutput, marks } = req.body;

      await db.query(
        `INSERT INTO coding_testcases
         (question_id, input, expected_output, marks)
         VALUES (?, ?, ?, ?)`,
        [req.params.id, input, expectedOutput, marks]
      );

      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

module.exports = router;
