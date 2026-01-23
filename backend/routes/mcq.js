const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { verifyToken } = require('../middleware/auth');

// GET /api/mcq/check-status - Check if user has already taken the test
router.get('/check-status', verifyToken, async (req, res) => {
    try {
        const userId = req.user.id;

        const [submissions] = await db.query(
            'SELECT id, score, total_questions, submitted_at FROM mcq_submissions WHERE user_id = ?',
            [userId]
        );

        res.status(200).json({
            success: true,
            hasCompleted: submissions.length > 0,
            submission: submissions.length > 0 ? submissions[0] : null
        });

    } catch (error) {
        console.error('Check test status error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error. Please try again later.'
        });
    }
});

// GET /api/mcq/questions - Get all MCQ questions for test (Student)
router.get('/questions', verifyToken, async (req, res) => {
    try {
        // Check if user has already completed the test
        const userId = req.user.id;
        const [existingSubmission] = await db.query(
            'SELECT id FROM mcq_submissions WHERE user_id = ?',
            [userId]
        );

        if (existingSubmission.length > 0) {
            return res.status(403).json({
                success: false,
                message: 'You have already completed this test'
            });
        }

        const [questions] = await db.query(
            `SELECT id, question_text, option_a, option_b, option_c, option_d 
       FROM mcq_questions 
       ORDER BY RAND()
       LIMIT 15`
        );

        res.status(200).json({
            success: true,
            count: questions.length,
            data: questions
        });

    } catch (error) {
        console.error('Fetch MCQ questions error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error. Please try again later.'
        });
    }
});

// POST /api/mcq/submit - Submit MCQ answers
router.post('/submit', verifyToken, async (req, res) => {
    try {
        const { answers, malpracticeCount } = req.body; // Array of {questionId, selectedAnswer} + malpractice count
        const userId = req.user.id;

        if (!answers || !Array.isArray(answers)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid answers format'
            });
        }

        // Check if already submitted
        const [existingSubmission] = await db.query(
            'SELECT id FROM mcq_submissions WHERE user_id = ?',
            [userId]
        );

        if (existingSubmission.length > 0) {
            return res.status(403).json({
                success: false,
                message: 'You have already submitted this test'
            });
        }

        // Get correct answers
        // Get correct answers
        const questionIds = answers.map(a => a.questionId);
        let questions = [];

        if (questionIds.length > 0) {
            [questions] = await db.query(
                `SELECT id, correct_answer FROM mcq_questions WHERE id IN (${questionIds.map(() => '?').join(',')})`,
                questionIds
            );
        }

        const correctAnswersMap = {};
        questions.forEach(q => {
            correctAnswersMap[q.id] = q.correct_answer;
        });

        // Insert responses and calculate score
        let correctCount = 0;
        for (const answer of answers) {
            const isCorrect = correctAnswersMap[answer.questionId] === answer.selectedAnswer;
            if (isCorrect) correctCount++;

            await db.query(
                `INSERT INTO mcq_responses (user_id, question_id, selected_answer, is_correct) 
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE 
         selected_answer = VALUES(selected_answer), 
         is_correct = VALUES(is_correct)`,
                [userId, answer.questionId, answer.selectedAnswer, isCorrect]
            );
        }

        // Insert submission record
        await db.query(
            `INSERT INTO mcq_submissions (user_id, score, total_questions, malpractice_count) 
       VALUES (?, ?, ?, ?)`,
            [userId, correctCount, answers.length, malpracticeCount || 0]
        );

        res.status(200).json({
            success: true,
            message: 'Test submitted successfully',
            score: correctCount,
            total: answers.length
        });

    } catch (error) {
        console.error('Submit MCQ answers error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error. Please try again later.'
        });
    }
});

module.exports = router;
