import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import API_URL from '../config/api';
import { LogOut, Mail, GraduationCap, Building2, Hash, FileText, Code, Lock, CheckCircle2, ArrowRight, Monitor } from 'lucide-react';
import './Dashboard.css';

function Dashboard() {
    const { user, logout, token } = useAuth();
    const navigate = useNavigate();
    const [testCompleted, setTestCompleted] = useState(false);
    const [codingCompleted, setCodingCompleted] = useState(false);
    const [loading, setLoading] = useState(true);
    const [isMobile, setIsMobile] = useState(false);

    // Check device type
    useEffect(() => {
        const checkDevice = () => {
            const width = window.innerWidth;
            setIsMobile(width < 1024);
        };

        checkDevice();
        window.addEventListener('resize', checkDevice);
        return () => window.removeEventListener('resize', checkDevice);
    }, []);

    // Redirect admins to admin dashboard
    useEffect(() => {
        if (user?.role === 'admin') {
            navigate('/admin');
        }
    }, [user, navigate]);

    // Check if user has completed the tests
    useEffect(() => {
        const checkTestStatus = async () => {
            try {
                // Check MCQ status
                const mcqResponse = await fetch(`${API_URL}/api/mcq/check-status`, {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });
                const mcqData = await mcqResponse.json();
                if (mcqData.success) {
                    setTestCompleted(mcqData.hasCompleted);
                }

                // Check Coding status
                const codingResponse = await fetch(`${API_URL}/api/coding/check-status`, {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });
                const codingData = await codingResponse.json();
                if (codingData.success) {
                    setCodingCompleted(codingData.hasSubmitted);
                }
            } catch (error) {
                console.error('Error checking test status:', error);
            } finally {
                setLoading(false);
            }
        };

        if (user && token) {
            checkTestStatus();
        }
    }, [user, token]);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const handleAttendAssessment = () => {
        if (!testCompleted) {
            navigate('/assessment-rules');
        }
    };

    if (isMobile) {
        return (
            <div className="device-restriction">
                <div className="restriction-content">
                    <Monitor className="restriction-icon" size={64} />
                    <h1>Desktop Required</h1>
                    <p>This assessment platform is optimized for desktop and laptop devices only.</p>
                    <p className="restriction-detail">Please access this site from a desktop or laptop computer with a minimum screen width of 1024px.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="dashboard-container">
            <div className="dashboard-background">
                <div className="grid-overlay"></div>
                <div className="gradient-sphere sphere-1"></div>
                <div className="gradient-sphere sphere-2"></div>
            </div>

            <div className="dashboard-content">
                <nav className="dashboard-nav">
                    <div className="nav-brand">
                        <div className="brand-logo">CSI</div>
                        <span className="brand-text">TechFest 2024</span>
                    </div>
                    <button onClick={handleLogout} className="btn-logout">
                        <LogOut size={18} />
                        <span>Logout</span>
                    </button>
                </nav>

                <div className="hero-section">
                    <div className="hero-badge">
                        <span className="badge-dot"></span>
                        <span>Student Portal</span>
                    </div>
                    <h1 className="hero-title">Welcome back, {user?.fullName}</h1>
                    <p className="hero-subtitle">{user?.collegeName}</p>
                </div>

                <div className="info-grid">
                    <div className="info-card">
                        <div className="info-icon-wrapper">
                            <Mail size={20} />
                        </div>
                        <div className="info-content">
                            <span className="info-label">Email Address</span>
                            <span className="info-value">{user?.email}</span>
                        </div>
                    </div>

                    <div className="info-card">
                        <div className="info-icon-wrapper">
                            <GraduationCap size={20} />
                        </div>
                        <div className="info-content">
                            <span className="info-label">Roll Number</span>
                            <span className="info-value">{user?.rollNumber}</span>
                        </div>
                    </div>

                    <div className="info-card">
                        <div className="info-icon-wrapper">
                            <Building2 size={20} />
                        </div>
                        <div className="info-content">
                            <span className="info-label">Institution</span>
                            <span className="info-value">{user?.collegeName}</span>
                        </div>
                    </div>

                    <div className="info-card">
                        <div className="info-icon-wrapper">
                            <Hash size={20} />
                        </div>
                        <div className="info-content">
                            <span className="info-label">Student ID</span>
                            <span className="info-value">#{user?.id}</span>
                        </div>
                    </div>
                </div>

                <div className="assessment-section">
                    <div className="section-header">
                        <h2 className="section-title">Assessment Levels</h2>
                        <div className="progress-indicator">
                            <div className="progress-bar">
                                <div 
                                    className="progress-fill" 
                                    style={{ width: `${(testCompleted ? 50 : 0) + (codingCompleted ? 50 : 0)}%` }}
                                ></div>
                            </div>
                            <span className="progress-text">
                                {testCompleted && codingCompleted ? '2/2 Complete' : testCompleted ? '1/2 Complete' : '0/2 Complete'}
                            </span>
                        </div>
                    </div>

                    <div className="levels-grid">
                        <div className={`level-card ${testCompleted ? 'completed' : 'active'}`}>
                            <div className="level-header">
                                <div className="level-number">01</div>
                                {testCompleted && (
                                    <div className="completion-badge">
                                        <CheckCircle2 size={20} />
                                    </div>
                                )}
                            </div>
                            <div className="level-icon-large">
                                <FileText size={32} />
                            </div>
                            <h3 className="level-name">Multiple Choice</h3>
                            <p className="level-description">15 questions covering fundamental concepts</p>
                            <div className="level-meta">
                                <span className="meta-item">15 Questions</span>
                                <span className="meta-divider">•</span>
                                <span className="meta-item">30 Minutes</span>
                            </div>
                            {testCompleted ? (
                                <button className="btn-level completed-btn" disabled>
                                    <CheckCircle2 size={18} />
                                    <span>Completed</span>
                                </button>
                            ) : (
                                <button onClick={handleAttendAssessment} className="btn-level primary-btn">
                                    <span>Begin Assessment</span>
                                    <ArrowRight size={18} />
                                </button>
                            )}
                        </div>

                        <div className={`level-card ${codingCompleted ? 'completed' : !testCompleted ? 'locked' : 'active'}`}>
                            <div className="level-header">
                                <div className="level-number">02</div>
                                {codingCompleted && (
                                    <div className="completion-badge">
                                        <CheckCircle2 size={20} />
                                    </div>
                                )}
                                {!testCompleted && (
                                    <div className="lock-badge">
                                        <Lock size={16} />
                                    </div>
                                )}
                            </div>
                            <div className="level-icon-large">
                                <Code size={32} />
                            </div>
                            <h3 className="level-name">Coding Challenge</h3>
                            <p className="level-description">5 programming problems to test your skills</p>
                            <div className="level-meta">
                                <span className="meta-item">5 Problems</span>
                                <span className="meta-divider">•</span>
                                <span className="meta-item">90 Minutes</span>
                            </div>
                            {codingCompleted ? (
                                <button className="btn-level completed-btn" disabled>
                                    <CheckCircle2 size={18} />
                                    <span>Completed</span>
                                </button>
                            ) : testCompleted ? (
                                <button
                                    onClick={() => navigate('/coding-test')}
                                    className="btn-level primary-btn"
                                >
                                    <span>Begin Assessment</span>
                                    <ArrowRight size={18} />
                                </button>
                            ) : (
                                <button className="btn-level locked-btn" disabled>
                                    <Lock size={18} />
                                    <span>Complete Level 01 First</span>
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                <footer className="dashboard-footer">
                    <p className="footer-text">
                        Developed by <span className="developer-name">Eden Pixel</span>
                    </p>
                </footer>
            </div>
        </div>
    );
}

export default Dashboard;