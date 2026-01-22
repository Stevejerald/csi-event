const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { verifyToken, isAdmin } = require('../middleware/auth');

// GET /api/admin/students - Get all registered students (Admin only)
router.get('/students', verifyToken, isAdmin, async (req, res) => {
    try {
        const [students] = await db.query(
            `SELECT id, full_name, roll_number, college_name, department, 
       email, whatsapp_number, csi_member, role, created_at 
       FROM registrations 
       ORDER BY created_at DESC`
        );

        res.status(200).json({
            success: true,
            count: students.length,
            data: students
        });

    } catch (error) {
        console.error('Fetch students error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error. Please try again later.'
        });
    }
});

// GET /api/admin/mcq-questions - Get all MCQ questions (Admin only)
router.get('/mcq-questions', verifyToken, isAdmin, async (req, res) => {
    try {
        const [questions] = await db.query(
            `SELECT q.*, r.full_name as created_by_name 
       FROM mcq_questions q 
       LEFT JOIN registrations r ON q.created_by = r.id 
       ORDER BY q.created_at DESC`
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

// POST /api/admin/mcq-questions - Add new MCQ question (Admin only)
router.post('/mcq-questions', verifyToken, isAdmin, async (req, res) => {
    try {
        const {
            questionText,
            optionA,
            optionB,
            optionC,
            optionD,
            correctAnswer
        } = req.body;

        // Validate required fields
        if (!questionText || !optionA || !optionB || !optionC || !optionD || !correctAnswer) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });
        }

        // Validate correct answer
        if (!['A', 'B', 'C', 'D'].includes(correctAnswer.toUpperCase())) {
            return res.status(400).json({
                success: false,
                message: 'Correct answer must be A, B, C, or D'
            });
        }

        // Insert new question
        const [result] = await db.query(
            `INSERT INTO mcq_questions 
       (question_text, option_a, option_b, option_c, option_d, correct_answer, created_by) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [questionText, optionA, optionB, optionC, optionD, correctAnswer.toUpperCase(), req.user.id]
        );

        res.status(201).json({
            success: true,
            message: 'MCQ question added successfully',
            data: {
                id: result.insertId
            }
        });

    } catch (error) {
        console.error('Add MCQ question error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error. Please try again later.'
        });
    }
});

// PUT /api/admin/mcq-questions/:id - Update MCQ question (Admin only)
router.put('/mcq-questions/:id', verifyToken, isAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const {
            questionText,
            optionA,
            optionB,
            optionC,
            optionD,
            correctAnswer
        } = req.body;

        // Validate correct answer
        if (correctAnswer && !['A', 'B', 'C', 'D'].includes(correctAnswer.toUpperCase())) {
            return res.status(400).json({
                success: false,
                message: 'Correct answer must be A, B, C, or D'
            });
        }

        // Update question
        await db.query(
            `UPDATE mcq_questions 
       SET question_text = ?, option_a = ?, option_b = ?, option_c = ?, 
           option_d = ?, correct_answer = ? 
       WHERE id = ?`,
            [questionText, optionA, optionB, optionC, optionD, correctAnswer.toUpperCase(), id]
        );

        res.status(200).json({
            success: true,
            message: 'MCQ question updated successfully'
        });

    } catch (error) {
        console.error('Update MCQ question error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error. Please try again later.'
        });
    }
});

// DELETE /api/admin/mcq-questions/:id - Delete MCQ question (Admin only)
router.delete('/mcq-questions/:id', verifyToken, isAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        await db.query('DELETE FROM mcq_questions WHERE id = ?', [id]);

        res.status(200).json({
            success: true,
            message: 'MCQ question deleted successfully'
        });

    } catch (error) {
        console.error('Delete MCQ question error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error. Please try again later.'
        });
    }
});

module.exports = router;
