import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { io } from 'socket.io-client';
import Peer from 'simple-peer';
import API_URL from '../config/api';
import './AdminProctoring.css';

function AdminProctoring() {
    const [students, setStudents] = useState([]);
    const [monitoredStudents, setMonitoredStudents] = useState(new Map());
    const [connectionStatus, setConnectionStatus] = useState('');
    const [viewMode, setViewMode] = useState('grid');

    const { user } = useAuth();
    const socketRef = useRef(null);
    const peersRef = useRef(new Map()); // userId -> peer
    const videoRefs = useRef(new Map());

    useEffect(() => {
        console.log('🔌 Connecting to server:', API_URL);
        
        socketRef.current = io(API_URL, {
            withCredentials: true,
            transports: ['websocket', 'polling']
        });

        socketRef.current.on('connect', () => {
            console.log('✅ Socket connected:', socketRef.current.id);
            setConnectionStatus('Connected');
            socketRef.current.emit('admin-join');
        });

        socketRef.current.on('disconnect', () => {
            console.log('❌ Socket disconnected');
            setConnectionStatus('Disconnected');
        });

        socketRef.current.on('student-list-update', (studentList) => {
            console.log('📋 Student list updated:', studentList);
            setStudents(studentList);
            
            setMonitoredStudents(prev => {
                const newMap = new Map(prev);
                const currentStudentIds = new Set(studentList.map(s => s.userId));
                
                for (const [userId] of newMap) {
                    if (!currentStudentIds.has(userId)) {
                        stopMonitoring(userId);
                    }
                }
                
                return newMap;
            });
        });

        // ✅ FIX: Receive answer from student
        socketRef.current.on('answer', ({ answer, studentUserId }) => {
            console.log('📡 Received answer from student:', studentUserId);
            
            // Find the correct peer for this student
            const peer = peersRef.current.get(String(studentUserId));
            
            if (peer && !peer.destroyed) {
                try {
                    console.log('✅ Signaling answer to peer for student:', studentUserId);
                    peer.signal(answer);
                } catch (err) {
                    console.error('❌ Error signaling answer:', err);
                }
            } else {
                console.error('❌ No peer found for student:', studentUserId);
            }
        });

        socketRef.current.on('error', ({ message }) => {
            console.error('❌ Server error:', message);
        });

        return () => {
            peersRef.current.forEach((peer) => {
                if (peer) peer.destroy();
            });
            peersRef.current.clear();
            
            if (socketRef.current) {
                socketRef.current.disconnect();
            }
        };
    }, []);

    const startMonitoring = (student) => {
        console.log(`🎯 Starting monitoring: ${student.userName} (${student.userId})`);

        if (peersRef.current.has(student.userId)) {
            console.log('Already monitoring this student');
            return;
        }

        const peer = new Peer({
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

        peersRef.current.set(student.userId, peer);

        peer.on('signal', (offer) => {
            console.log('📡 Sending offer to student:', student.userId);
            socketRef.current.emit('offer', {
                offer,
                targetUserId: student.userId
            });
        });

        peer.on('stream', (remoteStream) => {
            console.log('📹 Remote stream received from student:', student.userName);
            
            setMonitoredStudents(prev => new Map(prev).set(student.userId, {
                ...student,
                stream: remoteStream,
                status: 'connected'
            }));
        });

        peer.on('connect', () => {
            console.log('✅ WebRTC peer connection established:', student.userName);
        });

        peer.on('error', (err) => {
            console.error('❌ WebRTC error for', student.userName, err);
            
            setMonitoredStudents(prev => {
                const newMap = new Map(prev);
                const existing = newMap.get(student.userId);
                if (existing) {
                    newMap.set(student.userId, { ...existing, status: 'error' });
                }
                return newMap;
            });
        });

        peer.on('close', () => {
            console.log('🔌 WebRTC connection closed:', student.userName);
            stopMonitoring(student.userId);
        });

        setMonitoredStudents(prev => new Map(prev).set(student.userId, {
            ...student,
            stream: null,
            status: 'connecting'
        }));
    };

    const stopMonitoring = (userId) => {
        console.log('🔴 Stopping monitoring for:', userId);
        
        const peer = peersRef.current.get(userId);
        if (peer) {
            peer.destroy();
            peersRef.current.delete(userId);
        }

        setMonitoredStudents(prev => {
            const newMap = new Map(prev);
            newMap.delete(userId);
            return newMap;
        });

        videoRefs.current.delete(userId);
    };

    const toggleMonitoring = (student) => {
        if (monitoredStudents.has(student.userId)) {
            stopMonitoring(student.userId);
        } else {
            startMonitoring(student);
        }
    };

    const monitorAll = () => {
        students.forEach(student => {
            if (!monitoredStudents.has(student.userId)) {
                startMonitoring(student);
            }
        });
    };

    const stopAll = () => {
        Array.from(monitoredStudents.keys()).forEach(userId => {
            stopMonitoring(userId);
        });
    };

    const StudentVideoCard = ({ studentData }) => {
        const videoRef = useRef(null);

        useEffect(() => {
            if (videoRef.current && studentData.stream) {
                videoRef.current.srcObject = studentData.stream;
                videoRef.current.play().catch(console.error);
            }
        }, [studentData.stream]);

        return (
            <div className="student-video-card">
                <div className="video-card-header">
                    <div className="video-card-info">
                        <h4>{studentData.userName}</h4>
                        <span className="video-card-id">ID: {studentData.userId}</span>
                    </div>
                    <button 
                        onClick={() => stopMonitoring(studentData.userId)}
                        className="btn-stop-monitor"
                        title="Stop monitoring"
                    >
                        ✕
                    </button>
                </div>
                <div className="video-card-content">
                    {studentData.status === 'connecting' && (
                        <div className="video-loading">
                            <div className="spinner"></div>
                            <p>Connecting...</p>
                        </div>
                    )}
                    {studentData.status === 'error' && (
                        <div className="video-error">
                            <p>⚠️ Connection Failed</p>
                            <button 
                                onClick={() => {
                                    stopMonitoring(studentData.userId);
                                    setTimeout(() => startMonitoring(studentData), 500);
                                }}
                                className="btn-retry-small"
                            >
                                🔄 Retry
                            </button>
                        </div>
                    )}
                    <video
                        ref={videoRef}
                        autoPlay
                        muted
                        playsInline
                        className="student-video-feed"
                    />
                </div>
                <div className={`video-card-status ${studentData.status}`}>
                    {studentData.status === 'connected' && '✅ Live'}
                    {studentData.status === 'connecting' && '🔄 Connecting'}
                    {studentData.status === 'error' && '❌ Error'}
                </div>
            </div>
        );
    };

    return (
        <div className="proctoring-container">
            <div className="proctoring-header">
                <h1>Live Proctoring Dashboard</h1>
                <div className="header-info">
                    <p>{students.length} Active Students • {monitoredStudents.size} Monitored</p>
                    {connectionStatus && (
                        <span className={`status-badge ${connectionStatus.toLowerCase()}`}>
                            {connectionStatus}
                        </span>
                    )}
                </div>
            </div>

            <div className="proctoring-content-multi">
                <div className="student-list">
                    <div className="student-list-header">
                        <h2>Active Students</h2>
                        <div className="bulk-actions">
                            <button 
                                onClick={monitorAll}
                                className="btn-bulk"
                                disabled={students.length === 0}
                                title="Monitor all students"
                            >
                                👁️ All
                            </button>
                            <button 
                                onClick={stopAll}
                                className="btn-bulk"
                                disabled={monitoredStudents.size === 0}
                                title="Stop monitoring all"
                            >
                                🛑 Stop All
                            </button>
                        </div>
                    </div>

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
                                        monitoredStudents.has(student.userId) ? 'active' : ''
                                    }`}
                                    onClick={() => toggleMonitoring(student)}
                                >
                                    <div className="student-info">
                                        <h3>{student.userName}</h3>
                                        <p className="student-id">ID: {student.userId}</p>
                                        <p className="start-time">
                                            Started: {new Date(student.startTime).toLocaleTimeString()}
                                        </p>
                                    </div>
                                    <div className="view-btn">
                                        {monitoredStudents.has(student.userId) ? (
                                            <span>✅ Monitoring</span>
                                        ) : (
                                            <span>👁️ Monitor</span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="video-grid-section">
                    {monitoredStudents.size === 0 ? (
                        <div className="no-monitoring">
                            <div className="no-monitoring-icon">📹</div>
                            <h3>No Students Being Monitored</h3>
                            <p>Click on a student from the list to start monitoring</p>
                            {students.length > 0 && (
                                <button onClick={monitorAll} className="btn-monitor-all-large">
                                    👁️ Monitor All Students
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className={`video-grid video-grid-${Math.min(monitoredStudents.size, 4)}`}>
                            {Array.from(monitoredStudents.values()).map((studentData) => (
                                <StudentVideoCard 
                                    key={studentData.userId} 
                                    studentData={studentData}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default AdminProctoring;