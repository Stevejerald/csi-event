import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import API_URL from '../config/api';
import './AdminDashboard.css';

function AdminDashboard() {
    const [activeTab, setActiveTab] = useState('students');
    const [students, setStudents] = useState([]);
    const [questions, setQuestions] = useState([]);
    const [showAddQuestion, setShowAddQuestion] = useState(false);
    const [newQuestion, setNewQuestion] = useState({
        questionText: '',
        optionA: '',
        optionB: '',
        optionC: '',
        optionD: '',
        correctAnswer: 'A'
    });

    const { user, logout, token } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (user?.role !== 'admin') {
            navigate('/dashboard');
        }
    }, [user, navigate]);

    useEffect(() => {
        if (activeTab === 'students') {
            fetchStudents();
        } else if (activeTab === 'mcq') {
            fetchQuestions();
        }
    }, [activeTab]);

    const fetchStudents = async () => {
        try {
            const response = await fetch(`${API_URL}/api/admin/students`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            const data = await response.json();
            if (data.success) {
                setStudents(data.data);
            }
        } catch (error) {
            console.error('Error fetching students:', error);
        }
    };

    const fetchQuestions = async () => {
        try {
            const response = await fetch(`${API_URL}/api/admin/mcq-questions`, {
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

    const handleAddQuestion = async (e) => {
        e.preventDefault();
        try {
            const response = await fetch(`${API_URL}/api/admin/mcq-questions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(newQuestion)
            });
            const data = await response.json();
            if (data.success) {
                setNewQuestion({
                    questionText: '',
                    optionA: '',
                    optionB: '',
                    optionC: '',
                    optionD: '',
                    correctAnswer: 'A'
                });
                setShowAddQuestion(false);
                fetchQuestions();
            }
        } catch (error) {
            console.error('Error adding question:', error);
        }
    };

    const handleDeleteQuestion = async (id) => {
        if (window.confirm('Are you sure you want to delete this question?')) {
            try {
                const response = await fetch(`${API_URL}/api/admin/mcq-questions/${id}`, {
                    method: 'DELETE',
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });
                const data = await response.json();
                if (data.success) {
                    fetchQuestions();
                }
            } catch (error) {
                console.error('Error deleting question:', error);
            }
        }
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <div className="admin-container">
            <div className="admin-header">
                <h1>Admin Dashboard</h1>
                <div className="admin-user-info">
                    <span>👤 {user?.fullName}</span>
                    <button onClick={() => navigate('/proctoring')} className="btn-proctoring">📹 Live Proctoring</button>
                    <button onClick={handleLogout} className="btn-logout">Logout</button>
                </div>
            </div>

            <div className="admin-tabs">
                <button
                    className={`tab-btn ${activeTab === 'students' ? 'active' : ''}`}
                    onClick={() => setActiveTab('students')}
                >
                    👥 Students ({students.length})
                </button>
                <button
                    className={`tab-btn ${activeTab === 'mcq' ? 'active' : ''}`}
                    onClick={() => setActiveTab('mcq')}
                >
                    📝 MCQ Questions ({questions.length})
                </button>
            </div>

            <div className="admin-content">
                {activeTab === 'students' && (
                    <div className="students-section">
                        <h2>Registered Students</h2>
                        <div className="table-container">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Name</th>
                                        <th>Roll Number</th>
                                        <th>College</th>
                                        <th>Email</th>
                                        <th>Phone</th>
                                        <th>CSI Member</th>
                                        <th>Registered On</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {students.map((student) => (
                                        <tr key={student.id}>
                                            <td>{student.id}</td>
                                            <td>{student.full_name}</td>
                                            <td>{student.roll_number}</td>
                                            <td>{student.college_name}</td>
                                            <td>{student.email}</td>
                                            <td>{student.whatsapp_number}</td>
                                            <td>{student.csi_member === 'yes' ? '✅' : '❌'}</td>
                                            <td>{new Date(student.created_at).toLocaleDateString()}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {activeTab === 'mcq' && (
                    <div className="mcq-section">
                        <div className="section-header">
                            <h2>MCQ Questions</h2>
                            <button
                                onClick={() => setShowAddQuestion(!showAddQuestion)}
                                className="btn-add"
                            >
                                {showAddQuestion ? '✖ Cancel' : '➕ Add Question'}
                            </button>
                        </div>

                        {showAddQuestion && (
                            <form onSubmit={handleAddQuestion} className="add-question-form">
                                <div className="form-group">
                                    <label>Question Text</label>
                                    <textarea
                                        value={newQuestion.questionText}
                                        onChange={(e) => setNewQuestion({ ...newQuestion, questionText: e.target.value })}
                                        required
                                        rows="3"
                                    />
                                </div>
                                <div className="options-grid">
                                    <div className="form-group">
                                        <label>Option A</label>
                                        <input
                                            type="text"
                                            value={newQuestion.optionA}
                                            onChange={(e) => setNewQuestion({ ...newQuestion, optionA: e.target.value })}
                                            required
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Option B</label>
                                        <input
                                            type="text"
                                            value={newQuestion.optionB}
                                            onChange={(e) => setNewQuestion({ ...newQuestion, optionB: e.target.value })}
                                            required
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Option C</label>
                                        <input
                                            type="text"
                                            value={newQuestion.optionC}
                                            onChange={(e) => setNewQuestion({ ...newQuestion, optionC: e.target.value })}
                                            required
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Option D</label>
                                        <input
                                            type="text"
                                            value={newQuestion.optionD}
                                            onChange={(e) => setNewQuestion({ ...newQuestion, optionD: e.target.value })}
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label>Correct Answer</label>
                                    <select
                                        value={newQuestion.correctAnswer}
                                        onChange={(e) => setNewQuestion({ ...newQuestion, correctAnswer: e.target.value })}
                                    >
                                        <option value="A">A</option>
                                        <option value="B">B</option>
                                        <option value="C">C</option>
                                        <option value="D">D</option>
                                    </select>
                                </div>
                                <button type="submit" className="btn-submit">Save Question</button>
                            </form>
                        )}

                        <div className="questions-list">
                            {questions.map((q, index) => (
                                <div key={q.id} className="question-card">
                                    <div className="question-header">
                                        <h3>Question {index + 1}</h3>
                                        <button
                                            onClick={() => handleDeleteQuestion(q.id)}
                                            className="btn-delete"
                                        >
                                            🗑️ Delete
                                        </button>
                                    </div>
                                    <p className="question-text">{q.question_text}</p>
                                    <div className="options">
                                        <div className={`option ${q.correct_answer === 'A' ? 'correct' : ''}`}>
                                            <strong>A:</strong> {q.option_a}
                                        </div>
                                        <div className={`option ${q.correct_answer === 'B' ? 'correct' : ''}`}>
                                            <strong>B:</strong> {q.option_b}
                                        </div>
                                        <div className={`option ${q.correct_answer === 'C' ? 'correct' : ''}`}>
                                            <strong>C:</strong> {q.option_c}
                                        </div>
                                        <div className={`option ${q.correct_answer === 'D' ? 'correct' : ''}`}>
                                            <strong>D:</strong> {q.option_d}
                                        </div>
                                    </div>
                                    <p className="created-info">
                                        Created by: {q.created_by_name || 'Unknown'} on {new Date(q.created_at).toLocaleString()}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default AdminDashboard;
