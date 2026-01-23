import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import io from 'socket.io-client';
import Peer from 'simple-peer';
import API_URL from '../config/api';
import './MCQTest.css';

function MCQTest() {
    const [questions, setQuestions] = useState([]);
    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [answers, setAnswers] = useState({});
    const [timeLeft, setTimeLeft] = useState(90 * 60); // 90 minutes in seconds
    const [warnings, setWarnings] = useState(0);
    const [malpracticeCount, setMalpracticeCount] = useState(0);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [showSubmitDialog, setShowSubmitDialog] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [stream, setStream] = useState(null);

    const { user, token } = useAuth();
    const navigate = useNavigate();
    const timerRef = useRef(null);
    const socketRef = useRef(null);
    const videoRef = useRef(null);
    const peerRef = useRef(null);
    const MAX_WARNINGS = 3;

    // Initialize webcam and socket connection
    useEffect(() => {
        const initializeProctoring = async () => {
            try {
                // Request webcam access
                const mediaStream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        width: { ideal: 1280 },
                        height: { ideal: 720 }
                    },
                    audio: false
                });

                setStream(mediaStream);

                if (videoRef.current) {
                    videoRef.current.srcObject = mediaStream;
                }

                // Connect to Socket.io
                socketRef.current = io(API_URL, {
                    withCredentials: true
                });

                socketRef.current.emit('student-join', {
                    userId: user.id,
                    userName: user.fullName
                });

                // ✅ WebRTC Setup - Listen for admin's offer
                socketRef.current.on('offer', async ({ offer, adminSocketId }) => {
                    console.log('📡 Received offer from admin');

                    // Clean up any existing peer connection
                    if (peerRef.current) {
                        peerRef.current.destroy();
                    }

                    // Create peer connection as answerer (student side)
                    peerRef.current = new Peer({
                        initiator: false,
                        trickle: false,
                        stream: mediaStream, // Send webcam stream to admin
                        config: {
                            iceServers: [
                                { urls: 'stun:stun.l.google.com:19302' },
                                { urls: 'stun:stun1.l.google.com:19302' }
                            ]
                        }
                    });

                    // Send answer back to admin
                    peerRef.current.on('signal', (answer) => {
                        console.log('📡 Sending answer to admin');
                        socketRef.current.emit('answer', {
                            answer,
                            adminSocketId
                        });
                    });

                    peerRef.current.on('connect', () => {
                        console.log('✅ WebRTC connected with admin');
                    });

                    peerRef.current.on('error', (err) => {
                        console.error('❌ WebRTC error:', err);
                    });

                    // Signal the offer to establish connection
                    peerRef.current.signal(offer);
                });

                console.log('Proctoring initialized successfully');

            } catch (error) {
                console.error('Error accessing webcam:', error);
                alert('⚠️ Camera Access Required\n\nYou must allow camera access to take this test.\n\nPlease refresh and allow camera permission.');
                navigate('/dashboard');
            }
        };

        if (user) {
            initializeProctoring();
        }

        return () => {
            // Cleanup
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
            if (peerRef.current) {
                peerRef.current.destroy();
            }
            if (socketRef.current) {
                socketRef.current.disconnect();
            }
        };
    }, [user, navigate]);

    // Fetch questions on mount
    useEffect(() => {
        fetchQuestions();
        enterFullscreen();

        // Prevent context menu
        document.addEventListener('contextmenu', preventContextMenu);
        // Prevent copy/paste
        document.addEventListener('copy', preventCopy);
        document.addEventListener('paste', preventPaste);
        // Detect visibility change (tab switching)
        document.addEventListener('visibilitychange', handleVisibilityChange);
        // Detect fullscreen change - multiple events for browser compatibility
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
        document.addEventListener('mozfullscreenchange', handleFullscreenChange);
        document.addEventListener('MSFullscreenChange', handleFullscreenChange);
        // Detect window blur (switching windows)
        window.addEventListener('blur', handleWindowBlur);
        window.addEventListener('focus', handleFocus);
        // Block keyboard shortcuts
        document.addEventListener('keydown', blockKeyboardShortcuts, true); // Use capture phase

        // Continuous fullscreen monitoring - checks every 500ms
        const fullscreenMonitor = setInterval(() => {
            const isFullscreen = !!(
                document.fullscreenElement ||
                document.webkitFullscreenElement ||
                document.mozFullScreenElement ||
                document.msFullscreenElement
            );

            if (!isFullscreen && questions.length > 0) {
                console.log('Fullscreen monitor: Fullscreen exited - kicking out user');
                clearInterval(fullscreenMonitor);
                alert('🚨 MALPRACTICE DETECTED!\n\nYou exited fullscreen mode.\nYour test will be submitted immediately and marked as malpractice.');
                handleMalpracticeKickout();
            }
        }, 500);

        // Detect developer tools
        const devToolsCheck = setInterval(() => {
            const widthThreshold = window.outerWidth - window.innerWidth > 160;
            const heightThreshold = window.outerHeight - window.innerHeight > 160;

            if (widthThreshold || heightThreshold) {
                addWarning('Developer tools detected!');
            }
        }, 1000);

        return () => {
            document.removeEventListener('contextmenu', preventContextMenu);
            document.removeEventListener('copy', preventCopy);
            document.removeEventListener('paste', preventPaste);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
            document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
            document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
            window.removeEventListener('blur', handleWindowBlur);
            window.removeEventListener('focus', handleFocus);
            document.removeEventListener('keydown', blockKeyboardShortcuts, true);
            clearInterval(fullscreenMonitor);
            clearInterval(devToolsCheck);
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, []);

    // Timer countdown
    useEffect(() => {
        if (questions.length > 0 && timeLeft > 0) {
            timerRef.current = setInterval(() => {
                setTimeLeft(prev => {
                    if (prev <= 1) {
                        handleAutoSubmit();
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }

        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [questions, timeLeft]);

    const fetchQuestions = async () => {
        try {
            const response = await fetch(`${API_URL}/api/mcq/questions`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            const data = await response.json();
            if (data.success) {
                setQuestions(data.data);
            }
        } catch (error) {
            console.error('Error fetching questions:', error);
        }
    };

    const enterFullscreen = () => {
        const elem = document.documentElement;
        if (elem.requestFullscreen) {
            elem.requestFullscreen().catch(err => {
                console.error('Fullscreen request failed:', err);
            });
        } else if (elem.webkitRequestFullscreen) {
            elem.webkitRequestFullscreen();
        } else if (elem.mozRequestFullScreen) {
            elem.mozRequestFullScreen();
        } else if (elem.msRequestFullscreen) {
            elem.msRequestFullscreen();
        }
    };

    const preventContextMenu = (e) => {
        e.preventDefault();
    };

    const preventCopy = (e) => {
        e.preventDefault();
        addWarning('Copy attempt detected!');
    };

    const preventPaste = (e) => {
        e.preventDefault();
        addWarning('Paste attempt detected!');
    };

    let lastHiddenTime = 0;

    const handleVisibilityChange = () => {
        if (document.hidden) {
            lastHiddenTime = Date.now();
            addWarning('⚠️ Tab switching detected! Stay on this screen.');
        }
    };

    const handleFocus = () => {
        // Check if user came back from another tab/window
        if (lastHiddenTime > 0 && (Date.now() - lastHiddenTime) > 100) {
            addWarning('⚠️ You switched away from the exam!');
        }
    };

    const handleFullscreenChange = () => {
        const isNowFullscreen = !!(
            document.fullscreenElement ||
            document.webkitFullscreenElement ||
            document.mozFullScreenElement ||
            document.msFullscreenElement
        );

        setIsFullscreen(isNowFullscreen);

        if (!isNowFullscreen && questions.length > 0) {
            // User exited fullscreen - kick them out immediately
            alert('🚨 MALPRACTICE DETECTED!\n\nYou exited fullscreen mode.\nYour test will be submitted immediately and marked as malpractice.\n\nYou will not be able to retake this test.');
            handleMalpracticeKickout();
        }
    };

    const handleWindowBlur = () => {
        if (questions.length > 0) {
            addWarning('⚠️ Window focus lost! Stay focused on the exam.');
            // Force focus back
            setTimeout(() => {
                window.focus();
                // Try to re-enter fullscreen
                if (!document.fullscreenElement) {
                    document.documentElement.requestFullscreen().catch(err => {
                        console.error("Auto-fullscreen failed:", err);
                    });
                }
            }, 100);
        }
    };

    const blockKeyboardShortcuts = (e) => {
        // Block ALL Function Keys (F1-F12)
        if (e.key && e.key.startsWith('F') && e.key.length <= 3) {
            e.preventDefault();
            addWarning('Function keys are disabled!');
            return false;
        }

        // Block DevTools shortcuts
        if (
            e.keyCode === 123 || // F12
            (e.ctrlKey && e.shiftKey && e.keyCode === 73) || // Ctrl+Shift+I
            (e.ctrlKey && e.shiftKey && e.keyCode === 74) || // Ctrl+Shift+J
            (e.ctrlKey && e.shiftKey && e.keyCode === 67) || // Ctrl+Shift+C
            (e.ctrlKey && e.keyCode === 85) || // Ctrl+U
            (e.ctrlKey && e.keyCode === 83) || // Ctrl+S
            e.keyCode === 44 // Print Screen
        ) {
            e.preventDefault();
            addWarning('Keyboard shortcut blocked!');
            return false;
        }

        // Block Tab switching shortcuts
        if ((e.altKey && e.key === 'Tab') || (e.ctrlKey && e.key === 'Tab')) {
            e.preventDefault();
            addWarning('Tab switching shortcuts are disabled!');
            return false;
        }

        // Block Windows key combinations
        if (e.metaKey || (e.ctrlKey && e.metaKey)) {
            e.preventDefault();
            addWarning('System shortcuts are disabled!');
            return false;
        }

        // Block Alt key alone (for Alt+Tab prevention)
        if (e.altKey && !e.ctrlKey && !e.shiftKey && e.key === 'Alt') {
            e.preventDefault();
            return false;
        }
    };

    const handleMalpracticeKickout = async () => {
        const answersArray = Object.keys(answers).map(questionId => ({
            questionId: parseInt(questionId),
            selectedAnswer: answers[questionId]
        }));

        try {
            await fetch(`${API_URL}/api/mcq/submit`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    answers: answersArray,
                    malpracticeCount: 999 // High number to indicate serious malpractice
                })
            });

            navigate('/dashboard');
        } catch (error) {
            console.error('Error submitting malpractice:', error);
            navigate('/dashboard');
        }
    };

    const addWarning = (message) => {
        setWarnings(prev => {
            // If already at max warnings, do nothing (submit should be triggered)
            if (prev >= MAX_WARNINGS) {
                return prev;
            }

            const newWarnings = prev + 1;
            setMalpracticeCount(prevCount => prevCount + 1);

            if (newWarnings >= MAX_WARNINGS) {
                // Maximum warnings reached - immediate submission
                alert(`⚠️ WARNING ${newWarnings}/${MAX_WARNINGS}: ${message}\n\nMAXIMUM WARNINGS REACHED. Test is auto-submitting...`);

                // Use setTimeout to allow render cycle to complete, but ensure submit happens
                setTimeout(() => {
                    handleAutoSubmit(newWarnings);
                }, 100);

                return MAX_WARNINGS;
            } else {
                // Show warning and continue
                alert(`⚠️ WARNING ${newWarnings}/${MAX_WARNINGS}: ${message}\n\nYour test will be auto-submitted after ${MAX_WARNINGS} warnings!`);

                // Auto re-enter fullscreen
                setTimeout(() => {
                    if (!document.fullscreenElement) {
                        try {
                            const elem = document.documentElement;
                            if (elem.requestFullscreen) elem.requestFullscreen();
                            else if (elem.webkitRequestFullscreen) elem.webkitRequestFullscreen();
                            else if (elem.mozRequestFullScreen) elem.mozRequestFullScreen();
                        } catch (err) {
                            console.error("Auto-fullscreen failed:", err);
                        }
                    }
                }, 100);

                return newWarnings;
            }
        });
    };

    const handleAnswerSelect = (questionId, option) => {
        setAnswers(prev => ({
            ...prev,
            [questionId]: option
        }));
    };

    const handleNext = () => {
        if (currentQuestion < questions.length - 1) {
            setCurrentQuestion(currentQuestion + 1);
        }
    };

    const handlePrevious = () => {
        if (currentQuestion > 0) {
            setCurrentQuestion(currentQuestion - 1);
        }
    };

    const handleQuestionJump = (index) => {
        setCurrentQuestion(index);
    };

    const handleSubmit = () => {
        setShowSubmitDialog(true);
    };

    const confirmSubmit = async () => {
        setIsSubmitting(true);

        const answersArray = Object.keys(answers).map(questionId => ({
            questionId: parseInt(questionId),
            selectedAnswer: answers[questionId]
        }));

        try {
            const response = await fetch(`${API_URL}/api/mcq/submit`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    answers: answersArray,
                    malpracticeCount: malpracticeCount
                })
            });

            const data = await response.json();

            if (data.success) {
                alert(`Test submitted successfully!\nScore: ${data.score}/${data.total}`);
                navigate('/dashboard');
            }
        } catch (error) {
            console.error('Error submitting test:', error);
            alert('Error submitting test. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleAutoSubmit = async (finalMalpracticeCount = malpracticeCount) => {
        const answersArray = Object.keys(answers).map(questionId => ({
            questionId: parseInt(questionId),
            selectedAnswer: answers[questionId]
        }));

        try {
            await fetch(`${API_URL}/api/mcq/submit`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    answers: answersArray,
                    malpracticeCount: finalMalpracticeCount
                })
            });

            alert('Time is up or maximum warnings reached! Your test has been auto-submitted.');
            navigate('/dashboard');
        } catch (error) {
            console.error('Error auto-submitting test:', error);
        }
    };

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    if (questions.length === 0) {
        return (
            <div className="mcq-loading">
                <h2>Loading questions...</h2>
            </div>
        );
    }

    const currentQ = questions[currentQuestion];
    const answeredCount = Object.keys(answers).length;

    return (
        <div className="mcq-test-container">
            {/* Background Effects */}
            <div className="mcq-background">
                <div className="gradient-orb orb-1"></div>
                <div className="gradient-orb orb-2"></div>
            </div>

            {/* Camera Preview */}
            <div className="camera-preview" hidden>
                <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="preview-video"
                />
                <div className="camera-label">📹 Proctoring Active</div>
            </div>

            {/* Header */}
            <div className="mcq-header">
                <div className="header-left">
                    <h2>Level 1: MCQ Test</h2>
                    <p>{user?.fullName}</p>
                </div>
                <div className="header-center">
                    <div className={`timer ${timeLeft < 300 ? 'warning' : ''}`}>
                        ⏱️ {formatTime(timeLeft)}
                    </div>
                </div>
                <div className="header-right">
                    <div className="warnings-counter">
                        ⚠️ Warnings: {warnings}/{MAX_WARNINGS}
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="mcq-content">
                {/* Question Section */}
                <div className="question-section">
                    <div className="question-header">
                        <span className="question-number">Question {currentQuestion + 1} of {questions.length}</span>
                        <span className={`question-status ${answers[currentQ.id] ? 'answered' : 'unanswered'}`}>
                            {answers[currentQ.id] ? '✓ Answered' : '○ Not Answered'}
                        </span>
                    </div>

                    <div className="question-text">
                        {currentQ.question_text}
                    </div>

                    <div className="options-container">
                        {['A', 'B', 'C', 'D'].map(option => (
                            <div
                                key={option}
                                className={`option ${answers[currentQ.id] === option ? 'selected' : ''}`}
                                onClick={() => handleAnswerSelect(currentQ.id, option)}
                            >
                                <div className="option-radio">
                                    {answers[currentQ.id] === option && <div className="option-dot"></div>}
                                </div>
                                <div className="option-content">
                                    <strong>{option}.</strong> {currentQ[`option_${option.toLowerCase()}`]}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Navigation Buttons */}
                    <div className="navigation-buttons">
                        <button
                            onClick={handlePrevious}
                            disabled={currentQuestion === 0}
                            className="btn-nav"
                        >
                            ← Previous
                        </button>
                        <button
                            onClick={handleNext}
                            disabled={currentQuestion === questions.length - 1}
                            className="btn-nav"
                        >
                            Next →
                        </button>
                    </div>
                </div>

                {/* Question Palette */}
                <div className="question-palette">
                    <h3>Question Palette</h3>
                    <div className="palette-info">
                        <span className="answered-count">{answeredCount} Answered</span>
                        <span className="unanswered-count">{questions.length - answeredCount} Not Answered</span>
                    </div>
                    <div className="palette-grid">
                        {questions.map((q, index) => (
                            <button
                                key={q.id}
                                onClick={() => handleQuestionJump(index)}
                                className={`palette-btn ${currentQuestion === index ? 'current' : ''} ${answers[q.id] ? 'answered' : ''}`}
                            >
                                {index + 1}
                            </button>
                        ))}
                    </div>
                    <button onClick={handleSubmit} className="btn-submit-test">
                        Submit Test
                    </button>
                </div>
            </div>

            {/* Submit Confirmation Dialog */}
            {showSubmitDialog && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h3>Submit Test?</h3>
                        <p>You have answered {answeredCount} out of {questions.length} questions.</p>
                        <p>Are you sure you want to submit your test?</p>
                        <div className="modal-buttons">
                            <button onClick={() => setShowSubmitDialog(false)} className="btn-cancel">
                                Cancel
                            </button>
                            <button onClick={confirmSubmit} disabled={isSubmitting} className="btn-confirm">
                                {isSubmitting ? 'Submitting...' : 'Yes, Submit'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default MCQTest;