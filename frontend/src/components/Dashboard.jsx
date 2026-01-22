import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import API_URL from '../config/api';
import './Dashboard.css';

function Dashboard() {
    const { user, logout, token } = useAuth();
    const navigate = useNavigate();
    const [testCompleted, setTestCompleted] = useState(false);
    const [loading, setLoading] = useState(true);

    // Redirect admins to admin dashboard
    useEffect(() => {
        if (user?.role === 'admin') {
            navigate('/admin');
        }
    }, [user, navigate]);

    // Check if user has completed the test
    useEffect(() => {
        const checkTestStatus = async () => {
            try {
                const response = await fetch(`${API_URL}/api/mcq/check-status`, {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });
                const data = await response.json();
                if (data.success) {
                    setTestCompleted(data.hasCompleted);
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

    return (
        <div className="dashboard-container">
            <div className="dashboard-background">
                <div className="gradient-orb orb-1"></div>
                <div className="gradient-orb orb-2"></div>
            </div>

            <div className="dashboard-content">
                <div className="dashboard-header">
                    <h1 className="dashboard-title">CSI TechFest Dashboard</h1>
                    <button onClick={handleLogout} className="btn-logout">
                        Logout
                    </button>
                </div>

                <div className="welcome-card">
                    <div className="welcome-icon">👋</div>
                    <h2>Welcome, {user?.fullName}!</h2>
                    <p className="user-college">{user?.collegeName}</p>
                    <p className="user-role">{user?.role === 'admin' ? '🔐 Admin' : '👨‍🎓 Student'}</p>
                </div>

                <div className="info-grid">
                    <div className="info-card">
                        <div className="info-icon">📧</div>
                        <div className="info-content">
                            <h3>Email</h3>
                            <p>{user?.email}</p>
                        </div>
                    </div>

                    <div className="info-card">
                        <div className="info-icon">🎓</div>
                        <div className="info-content">
                            <h3>Roll Number</h3>
                            <p>{user?.rollNumber}</p>
                        </div>
                    </div>

                    <div className="info-card">
                        <div className="info-icon">🏫</div>
                        <div className="info-content">
                            <h3>College</h3>
                            <p>{user?.collegeName}</p>
                        </div>
                    </div>

                    <div className="info-card">
                        <div className="info-icon">🆔</div>
                        <div className="info-content">
                            <h3>User ID</h3>
                            <p>#{user?.id}</p>
                        </div>
                    </div>
                </div>

                <div className="levels-section">
                    <h2>Assessment Levels</h2>
                    <div className="levels-grid">
                        <div className={`level-card ${testCompleted ? 'completed' : ''}`}>
                            <div className="level-icon">📝</div>
                            <h3>Level 1</h3>
                            <p className="level-title">MCQ Test</p>
                            <p className="level-details">15 Multiple Choice Questions</p>
                            {testCompleted ? (
                                <button className="btn-level completed" disabled>
                                    ✅ Completed
                                </button>
                            ) : (
                                <button onClick={handleAttendAssessment} className="btn-level">
                                    Start Level 1
                                </button>
                            )}
                        </div>

                        <div className="level-card locked">
                            <div className="level-icon">💻</div>
                            <h3>Level 2</h3>
                            <p className="level-title">Coding Test</p>
                            <p className="level-details">5 Coding Problems</p>
                            <button className="btn-level disabled" disabled>
                                🔒 Complete Level 1 First
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Dashboard;
