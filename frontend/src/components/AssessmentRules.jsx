import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { useAuth } from '../context/AuthContext';
import './AssessmentRules.css';

function AssessmentRules() {
    const [rulesContent, setRulesContent] = useState('');
    const [agreed, setAgreed] = useState(false);
    const [cameraPermission, setCameraPermission] = useState(null);
    const [isCheckingCamera, setIsCheckingCamera] = useState(false);
    const navigate = useNavigate();
    const { user } = useAuth();

    useEffect(() => {
        // Load rules from markdown file
        fetch('/src/assets/rules.md')
            .then(response => response.text())
            .then(text => setRulesContent(text))
            .catch(error => console.error('Error loading rules:', error));
    }, []);

    const requestCameraAccess = async () => {
        setIsCheckingCamera(true);
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ 
                video: true,
                audio: false 
            });
            
            // Stop the stream immediately after getting permission
            stream.getTracks().forEach(track => track.stop());
            
            setCameraPermission('granted');
            return true;
        } catch (error) {
            console.error('Camera access denied:', error);
            setCameraPermission('denied');
            alert('Camera access is required for proctoring during the assessment. Please allow camera access to proceed.');
            return false;
        } finally {
            setIsCheckingCamera(false);
        }
    };

    const handleStartTest = async () => {
        if (!agreed) return;

        // Request camera access before starting
        const hasCamera = await requestCameraAccess();
        
        if (hasCamera) {
            navigate('/mcq-test');
        }
    };

    return (
        <div className="rules-container">
            <div className="rules-background">
                <div className="gradient-orb orb-1"></div>
                <div className="gradient-orb orb-2"></div>
            </div>

            <div className="rules-content">
                <div className="rules-header">
                    <h1 className="rules-title">Round 1 Assessment</h1>
                    <p className="rules-subtitle">Welcome, {user?.fullName}</p>
                    <div className="test-info">
                        <div className="info-badge">
                            <span className="badge-icon">📝</span>
                            <span className="badge-text">Level 1: MCQ (15)</span>
                        </div>
                        <div className="info-badge">
                            <span className="badge-icon">💻</span>
                            <span className="badge-text">Level 2: Coding (5)</span>
                        </div>
                        <div className="info-badge">
                            <span className="badge-icon">⏱️</span>
                            <span className="badge-text">90 Minutes</span>
                        </div>
                    </div>
                </div>

                <div className="rules-card">
                    <div className="markdown-content">
                        <ReactMarkdown>{rulesContent}</ReactMarkdown>
                    </div>
                    
                    <div className="camera-notice">
                        <span className="notice-icon">📹</span>
                        <p className="notice-text">
                            Camera access is required for proctoring during the assessment. 
                            You will be prompted to grant camera permission when you start the test.
                        </p>
                    </div>
                </div>

                <div className="rules-footer">
                    <label className="checkbox-label">
                        <input
                            type="checkbox"
                            checked={agreed}
                            onChange={(e) => setAgreed(e.target.checked)}
                            className="checkbox-input"
                        />
                        <span className="checkbox-custom"></span>
                        <span className="checkbox-text">
                            I have read and agree to all the rules and instructions, including camera monitoring
                        </span>
                    </label>

                    <button
                        onClick={handleStartTest}
                        disabled={!agreed || isCheckingCamera}
                        className={`btn-start ${!agreed || isCheckingCamera ? 'disabled' : ''}`}
                    >
                        <span className="start-icon">🚀</span>
                        <span className="start-text">
                            {isCheckingCamera ? 'Checking Camera...' : 'I Agree & Start Level 1 (MCQ)'}
                        </span>
                    </button>
                </div>
            </div>
        </div>
    );
}

export default AssessmentRules;