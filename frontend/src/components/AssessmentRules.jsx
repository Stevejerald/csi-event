import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { useAuth } from '../context/AuthContext';
import './AssessmentRules.css';

function AssessmentRules() {
    const [rulesContent, setRulesContent] = useState('');
    const [agreed, setAgreed] = useState(false);
    const navigate = useNavigate();
    const { user } = useAuth();

    useEffect(() => {
        // Load rules from markdown file
        fetch('/src/assets/rules.md')
            .then(response => response.text())
            .then(text => setRulesContent(text))
            .catch(error => console.error('Error loading rules:', error));
    }, []);

    const handleStartTest = () => {
        if (agreed) {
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
                            I have read and agree to all the rules and instructions
                        </span>
                    </label>

                    <button
                        onClick={handleStartTest}
                        disabled={!agreed}
                        className={`btn-start ${!agreed ? 'disabled' : ''}`}
                    >
                        <span className="start-icon">🚀</span>
                        <span className="start-text">I Agree & Start Level 1 (MCQ)</span>
                    </button>
                </div>
            </div>
        </div>
    );
}

export default AssessmentRules;
