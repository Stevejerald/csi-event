const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
require('dotenv').config();

const registrationRoutes = require('./routes/registration');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const mcqRoutes = require('./routes/mcq');
const codingRoutes = require('./routes/coding');
const adminCodingRoutes = require('./routes/adminCoding');

const app = express();
const server = http.createServer(app);

const getAllowedOrigins = () => {
    const origins = [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://172.20.10.3:5173',
        'https://192.168.1.4:5173'
    ];

    if (process.env.FRONTEND_URL) {
        origins.push(process.env.FRONTEND_URL);
    }

    return origins;
};

const io = socketIo(server, {
    cors: {
        origin: getAllowedOrigins(),
        methods: ['GET', 'POST'],
        credentials: true
    },
    transports: ['websocket', 'polling'],
    pingTimeout: 60000,
    pingInterval: 25000
});

const PORT = process.env.PORT || 3000;

app.use(cors({
    origin: getAllowedOrigins(),
    credentials: true
}));

app.use(express.json());

app.use('/api', registrationRoutes);
app.use('/api', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/mcq', mcqRoutes);
app.use('/api/coding', codingRoutes);
app.use('/api/admin', adminCodingRoutes);

app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'OK',
        message: 'Server is running'
    });
});

/**
 * ===============================
 * 🔴 SOCKET.IO – LIVE PROCTORING
 * ===============================
 */
const activeStudents = new Map(); // userId -> { socketId, userName, startTime }
const adminSockets = new Set();

io.on('connection', (socket) => {
    console.log('🔌 New socket connected:', socket.id);

    /**
     * Student joins proctoring
     */
    socket.on('student-join', ({ userId, userName }) => {
        const normalizedUserId = String(userId);

        activeStudents.set(normalizedUserId, {
            socketId: socket.id,
            userId: normalizedUserId, // ✅ Store userId with socket data
            userName,
            startTime: new Date()
        });

        console.log(`👨‍🎓 Student joined: ${userName} (ID: ${normalizedUserId})`);

        const studentList = Array.from(activeStudents.entries()).map(
            ([id, data]) => ({
                userId: id,
                userName: data.userName,
                startTime: data.startTime
            })
        );

        adminSockets.forEach(adminSocketId => {
            io.to(adminSocketId).emit('student-list-update', studentList);
        });
    });

    /**
     * Admin joins proctoring dashboard
     */
    socket.on('admin-join', () => {
        adminSockets.add(socket.id);
        console.log('🛡️ Admin joined proctoring dashboard:', socket.id);

        const studentList = Array.from(activeStudents.entries()).map(
            ([id, data]) => ({
                userId: id,
                userName: data.userName,
                startTime: data.startTime
            })
        );

        socket.emit('student-list-update', studentList);
    });

    /**
     * WebRTC Signaling - Offer (Admin → Student)
     */
    socket.on('offer', ({ offer, targetUserId }) => {
        console.log(`📡 Offer received for target ${targetUserId}`);

        const normalizedTargetId = String(targetUserId);
        const student = activeStudents.get(normalizedTargetId);

        if (student) {
            console.log(`✅ Forwarding offer to student ${student.userName} (Socket: ${student.socketId})`);
            io.to(student.socketId).emit('offer', {
                offer,
                adminSocketId: socket.id
            });
        } else {
            console.log(`❌ Student ${targetUserId} not found in active list`);
            console.log('Active students:', Array.from(activeStudents.keys()));

            socket.emit('error', {
                message: 'Student not found or not connected',
                targetUserId
            });
        }
    });

    /**
     * ✅ FIX: WebRTC Signaling - Answer (Student → Admin)
     * Include the student's userId so admin can match it to the correct peer
     */
    socket.on('answer', ({ answer, adminSocketId }) => {
        console.log(`📡 Received answer from student socket ${socket.id}`);

        // ✅ Find which student this socket belongs to
        let studentUserId = null;
        for (const [userId, data] of activeStudents.entries()) {
            if (data.socketId === socket.id) {
                studentUserId = userId;
                break;
            }
        }

        if (studentUserId && adminSockets.has(adminSocketId)) {
            console.log(`✅ Forwarding answer to admin with student ID: ${studentUserId}`);
            io.to(adminSocketId).emit('answer', {
                answer,
                studentUserId,  // ✅ Include student ID
                studentSocketId: socket.id
            });
        } else {
            console.log(`❌ Admin ${adminSocketId} not found or student not identified`);
        }
    });

    /**
     * WebRTC Signaling - ICE Candidates (Optional)
     */
    socket.on('ice-candidate', ({ candidate, targetSocketId }) => {
        console.log(`📡 Forwarding ICE candidate to ${targetSocketId}`);
        io.to(targetSocketId).emit('ice-candidate', { candidate });
    });

    /**
     * Handle disconnect
     */
    socket.on('disconnect', () => {
        console.log('❌ Socket disconnected:', socket.id);

        if (adminSockets.has(socket.id)) {
            adminSockets.delete(socket.id);
            console.log('👋 Admin disconnected:', socket.id);
        }

        for (const [userId, data] of activeStudents.entries()) {
            if (data.socketId === socket.id) {
                activeStudents.delete(userId);
                console.log(`👋 Student left: ${data.userName} (ID: ${userId})`);

                const studentList = Array.from(activeStudents.entries()).map(
                    ([id, data]) => ({
                        userId: id,
                        userName: data.userName,
                        startTime: data.startTime
                    })
                );

                adminSockets.forEach(adminSocketId => {
                    io.to(adminSocketId).emit('student-list-update', studentList);
                });
                break;
            }
        }
    });

    socket.on('error', (error) => {
        console.error('❌ Socket error:', error);
    });
});

io.on('error', (error) => {
    console.error('❌ Socket.io error:', error);
});

server.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`🔐 Socket.io proctoring enabled`);
    console.log(`📡 Allowed origins:`, getAllowedOrigins());
});

process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    server.close(() => {
        console.log('HTTP server closed');
    });
});

process.on('SIGINT', () => {
    console.log('SIGINT signal received: closing HTTP server');
    server.close(() => {
        console.log('HTTP server closed');
    });
});