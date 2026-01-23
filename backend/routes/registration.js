const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../config/database');

// POST /api/register - Create new registration
router.post('/register', async (req, res) => {
    try {
        const {
            fullName,
            registrationNumber,
            dob,
            year,
            section,
            rollNumber,
            collegeName,
            department,
            collegeAddress,
            whatsappNumber,
            email,
            password,
            role,
            csiMember
        } = req.body;

        // Validate required fields
        if (!fullName || !registrationNumber || !dob || !year || !section || !rollNumber || !collegeName || !department ||
            !collegeAddress || !whatsappNumber || !email || !password || !csiMember) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });
        }

        // Validate password strength
        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 8 characters long'
            });
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid email format'
            });
        }

        // Validate phone number format (Indian mobile number)
        const phoneRegex = /^[6-9]\d{9}$/;
        if (!phoneRegex.test(whatsappNumber)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid mobile number format'
            });
        }

        // Check if email already exists
        const [existingEmail] = await db.query(
            'SELECT id FROM registrations WHERE email = ?',
            [email]
        );

        if (existingEmail.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Email already registered'
            });
        }

        // Check if registration number already exists
        const [existingReg] = await db.query(
            'SELECT id FROM registrations WHERE registration_number = ?',
            [registrationNumber]
        );

        if (existingReg.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Registration number already registered'
            });
        }

        // Check if roll number already exists
        const [existingRoll] = await db.query(
            'SELECT id FROM registrations WHERE roll_number = ?',
            [rollNumber]
        );

        if (existingRoll.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Roll number already registered'
            });
        }

        // Check if WhatsApp number already exists
        const [existingPhone] = await db.query(
            'SELECT id FROM registrations WHERE whatsapp_number = ?',
            [whatsappNumber]
        );

        if (existingPhone.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'WhatsApp number already registered'
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Set default role if not provided
        const userRole = role || 'student';

        // Insert new registration
        const [result] = await db.query(
            `INSERT INTO registrations 
       (full_name, registration_number, dob, year, section, roll_number, college_name, department, college_address, 
        whatsapp_number, email, password, role, csi_member) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [fullName, registrationNumber, dob, year, section, rollNumber, collegeName, department, collegeAddress,
                whatsappNumber, email, hashedPassword, userRole, csiMember]
        );

        res.status(201).json({
            success: true,
            message: 'Registration successful',
            data: {
                id: result.insertId,
                fullName,
                email
            }
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error. Please try again later.'
        });
    }
});

// GET /api/registrations - Get all registrations (for admin)
router.get('/registrations', async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM registrations ORDER BY created_at DESC'
        );

        res.status(200).json({
            success: true,
            count: rows.length,
            data: rows
        });

    } catch (error) {
        console.error('Fetch registrations error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error. Please try again later.'
        });
    }
});

// GET /api/registrations/:id - Get single registration
router.get('/registrations/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const [rows] = await db.query(
            'SELECT * FROM registrations WHERE id = ?',
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Registration not found'
            });
        }

        res.status(200).json({
            success: true,
            data: rows[0]
        });

    } catch (error) {
        console.error('Fetch registration error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error. Please try again later.'
        });
    }
});

module.exports = router;
