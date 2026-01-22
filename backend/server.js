const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
require('dotenv').config();

const registrationRoutes = require('./routes/registration');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const mcqRoutes = require('./routes/mcq');

const app = express();
const server = http.createServer(app);

/**
 * ✅ Helper: Get Allowed Origins
 */
const getAllowedOrigins = () => {
    const origins = [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://172.20.10.3:5173'
    ];

    if (process.env.FRONTEND_URL) {
        origins.push(process.env.FRONTEND_URL);
    }

    return origins;
};

/**
 * ✅ Socket.io configuration (LAN enabled)
 */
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

/**
 * ✅ Middleware
 */
app.use(cors({
    origin: getAllowedOrigins(),
    credentials: true
}));

app.use(express.json());

/**
 * ✅ Routes
 */
app.use('/api', registrationRoutes);
app.use('/api', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/mcq', mcqRoutes);

/**
 * ✅ Health check
 */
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
        // Normalize userId to string for consistent storage
        const normalizedUserId = String(userId);
        
        activeStudents.set(normalizedUserId, {
            socketId: socket.id,
            userName,
            startTime: new Date()
        });

        console.log(`👨‍🎓 Student joined: ${userName} (ID: ${normalizedUserId})`);

        // Notify all admins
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
        console.log(`📡 Offer received for target ${targetUserId} (Type: ${typeof targetUserId})`);
        
        // Normalize to string for lookup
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
            
            // Notify admin that student is not available
            socket.emit('error', {
                message: 'Student not found or not connected',
                targetUserId
            });
        }
    });

    /**
     * WebRTC Signaling - Answer (Student → Admin)
     */
    socket.on('answer', ({ answer, adminSocketId }) => {
        console.log(`📡 Forwarding answer to admin ${adminSocketId}`);
        
        if (adminSockets.has(adminSocketId)) {
            io.to(adminSocketId).emit('answer', {
                answer,
                studentSocketId: socket.id
            });
        } else {
            console.log(`❌ Admin ${adminSocketId} not found or disconnected`);
        }
    });

    /**
     * WebRTC Signaling - ICE Candidates (Optional but recommended)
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

        // Remove admin
        if (adminSockets.has(socket.id)) {
            adminSockets.delete(socket.id);
            console.log('👋 Admin disconnected:', socket.id);
        }

        // Remove student
        for (const [userId, data] of activeStudents.entries()) {
            if (data.socketId === socket.id) {
                activeStudents.delete(userId);
                console.log(`👋 Student left: ${data.userName} (ID: ${userId})`);

                // Notify remaining admins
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

    /**
     * Handle socket errors
     */
    socket.on('error', (error) => {
        console.error('❌ Socket error:', error);
    });
});

/**
 * Handle uncaught errors
 */
io.on('error', (error) => {
    console.error('❌ Socket.io error:', error);
});

/**
 * ✅ Start server
 */
server.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`🔐 Socket.io proctoring enabled`);
    console.log(`📡 Allowed origins:`, getAllowedOrigins());
});

/**
 * Graceful shutdown
 */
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