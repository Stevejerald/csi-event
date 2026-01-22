import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { io } from 'socket.io-client';
import Peer from 'simple-peer';
import API_URL from '../config/api';
import './AdminProctoring.css';

function AdminProctoring() {
    const [students, setStudents] = useState([]);
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [connectionStatus, setConnectionStatus] = useState('');
    const [error, setError] = useState('');

    const { user } = useAuth();
    const socketRef = useRef(null);
    const peerRef = useRef(null);
    const videoRef = useRef(null);

    /**
     * ===============================
     * SOCKET CONNECTION (ADMIN)
     * ===============================
     */
    useEffect(() => {
        console.log('🔌 Connecting to server:', API_URL);
        
        socketRef.current = io(API_URL, {
            withCredentials: true,
            transports: ['websocket', 'polling']
        });

        socketRef.current.on('connect', () => {
            console.log('✅ Socket connected:', socketRef.current.id);
            setConnectionStatus('Connected');
            
            // Admin joins dashboard
            socketRef.current.emit('admin-join');
        });

        socketRef.current.on('disconnect', () => {
            console.log('❌ Socket disconnected');
            setConnectionStatus('Disconnected');
        });

        // Receive live student list
        socketRef.current.on('student-list-update', (studentList) => {
            console.log('📋 Student list updated:', studentList);
            setStudents(studentList);
        });

        // Receive WebRTC answer from student
        socketRef.current.on('answer', ({ answer }) => {
            console.log('📡 Received answer from student');
            
            if (peerRef.current) {
                try {
                    peerRef.current.signal(answer);
                } catch (err) {
                    console.error('❌ Error signaling answer:', err);
                    setError('Failed to establish video connection');
                }
            }
        });

        // Handle server errors
        socketRef.current.on('error', ({ message }) => {
            console.error('❌ Server error:', message);
            setError(message);
        });

        return () => {
            if (peerRef.current) {
                peerRef.current.destroy();
                peerRef.current = null;
            }
            if (socketRef.current) {
                socketRef.current.disconnect();
            }
        };
    }, []);

    /**
     * ===============================
     * VIEW STUDENT CAMERA
     * ===============================
     */
    const viewStudent = (student) => {
        console.log(`🎯 Viewing student: ${student.userName} (${student.userId})`);
        setError('');
        setConnectionStatus('Connecting...');

        // Close existing connection if any
        if (peerRef.current) {
            peerRef.current.destroy();
            peerRef.current = null;
        }

        // Clear previous video
        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }

        setSelectedStudent(student);

        // Create new peer connection (initiator = admin)
        peerRef.current = new Peer({
            initiator: true,
            trickle: false,
            config: {
                iceServers: [
                    { urls: 'stun:stun.l.google.com:19302' },
                    { urls: 'stun:stun1.l.google.com:19302' },
                    { urls: 'stun:stun2.l.google.com:19302' }
                ]
            }
        });

        // Send offer to student via socket
        peerRef.current.on('signal', (offer) => {
            console.log('📡 Sending offer to student:', student.userId);
            socketRef.current.emit('offer', {
                offer,
                targetUserId: student.userId
            });
        });

        // Receive video stream from student
        peerRef.current.on('stream', (remoteStream) => {
            console.log('📹 Remote stream received from student');
            setConnectionStatus('Connected');
            
            if (videoRef.current) {
                videoRef.current.srcObject = remoteStream;
                videoRef.current.muted = true; // Avoid echo
                
                videoRef.current.play()
                    .then(() => {
                        console.log('✅ Video playback started');
                    })
                    .catch((err) => {
                        console.error('❌ Video play error:', err);
                        setError('Failed to play video stream');
                    });
            }
        });

        // Connection established
        peerRef.current.on('connect', () => {
            console.log('✅ WebRTC peer connection established');
            setConnectionStatus('Connected');
            setError('');
        });

        // Handle errors
        peerRef.current.on('error', (err) => {
            console.error('❌ WebRTC error:', err);
            setConnectionStatus('Error');
            setError(`Connection failed: ${err.message || 'Unknown error'}`);
            
            // Don't auto-close, give user option to retry
            setTimeout(() => {
                if (peerRef.current && !videoRef.current?.srcObject) {
                    alert(`Failed to connect to ${student.userName}. Please try again.`);
                }
            }, 3000);
        });

        // Connection closed
        peerRef.current.on('close', () => {
            console.log('🔌 WebRTC connection closed');
            setConnectionStatus('Disconnected');
        });
    };

    /**
     * ===============================
     * CLOSE STREAM
     * ===============================
     */
    const closeStream = () => {
        console.log('🔴 Closing video stream');
        
        if (peerRef.current) {
            peerRef.current.destroy();
            peerRef.current = null;
        }

        if (videoRef.current) {
            const stream = videoRef.current.srcObject;
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
            videoRef.current.srcObject = null;
        }

        setSelectedStudent(null);
        setConnectionStatus('');
        setError('');
    };

    /**
     * ===============================
     * RETRY CONNECTION
     * ===============================
     */
    const retryConnection = () => {
        if (selectedStudent) {
            console.log('🔄 Retrying connection...');
            viewStudent(selectedStudent);
        }
    };

    /**
     * ===============================
     * UI
     * ===============================
     */
    return (
        <div className="proctoring-container">
            <div className="proctoring-header">
                <h1>Live Proctoring Dashboard</h1>
                <div className="header-info">
                    <p>Monitoring {students.length} active test taker(s)</p>
                    {connectionStatus && (
                        <span className={`status-badge ${connectionStatus.toLowerCase()}`}>
                            {connectionStatus}
                        </span>
                    )}
                </div>
            </div>

            <div className="proctoring-content">
                {/* STUDENT LIST */}
                <div className="student-list">
                    <h2>Active Students</h2>

                    {students.length === 0 ? (
                        <div className="no-students">
                            <p>No students currently taking the test</p>
                            <small>Students will appear here when they start the test</small>
                        </div>
                    ) : (
                        <div className="students-grid">
                            {students.map((student) => (
                                <div
                                    key={student.userId}
                                    className={`student-card ${
                                        selectedStudent?.userId === student.userId ? 'active' : ''
                                    }`}
                                    onClick={() => viewStudent(student)}
                                >
                                    <div className="student-info">
                                        <h3>{student.userName}</h3>
                                        <p className="student-id">ID: {student.userId}</p>
                                        <p className="start-time">
                                            Started: {new Date(student.startTime).toLocaleTimeString()}
                                        </p>
                                    </div>
                                    <div className="view-btn">
                                        {selectedStudent?.userId === student.userId ? (
                                            <span>👁️ Viewing</span>
                                        ) : (
                                            <span>👁️ View</span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* VIDEO VIEW */}
                <div className="video-section">
                    {selectedStudent ? (
                        <>
                            <div className="video-header">
                                <div className="video-header-left">
                                    <h3>Monitoring: {selectedStudent.userName}</h3>
                                    {connectionStatus && (
                                        <span className={`connection-status ${connectionStatus.toLowerCase()}`}>
                                            {connectionStatus === 'Connecting...' && '🔄 '}
                                            {connectionStatus === 'Connected' && '✅ '}
                                            {connectionStatus === 'Error' && '❌ '}
                                            {connectionStatus}
                                        </span>
                                    )}
                                </div>
                                <div className="video-header-right">
                                    {error && (
                                        <button onClick={retryConnection} className="btn-retry">
                                            🔄 Retry
                                        </button>
                                    )}
                                    <button onClick={closeStream} className="btn-close">
                                        ✕ Close
                                    </button>
                                </div>
                            </div>

                            {error && (
                                <div className="error-message">
                                    ⚠️ {error}
                                </div>
                            )}

                            <div className="video-container">
                                <video
                                    ref={videoRef}
                                    autoPlay
                                    playsInline
                                    className="student-video"
                                />
                                {!videoRef.current?.srcObject && connectionStatus === 'Connecting...' && (
                                    <div className="video-loading">
                                        <div className="spinner"></div>
                                        <p>Connecting to student camera...</p>
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        <div className="no-selection">
                            <div className="no-selection-icon">📹</div>
                            <h3>No Student Selected</h3>
                            <p>Select a student from the list to view their live camera feed</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default AdminProctoring;