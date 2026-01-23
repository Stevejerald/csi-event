import { Link } from 'react-router-dom';
import './Home.css';

function Home() {
    return (
        <div className="home-container">
            {/* Background Animation */}
            <div className="home-background">
                <div className="gradient-orb orb-1"></div>
                <div className="gradient-orb orb-2"></div>
                <div className="grid-overlay"></div>
            </div>

            {/* Navbar */}
            <nav className="home-navbar">
                <div className="nav-logo">
                    <span className="logo-icon">🚀</span>
                    <span className="logo-text">CSI TechFest</span>
                </div>
                <div className="nav-actions">
                    <Link to="/login" className="btn btn-login">Login</Link>
                    <Link to="/register" className="btn btn-register">Register</Link>
                </div>
            </nav>

            {/* Hero Section */}
            <main className="hero-section">
                <h1 className="hero-title">
                    Welcome to <span className="highlight">CSI TechFest</span>
                </h1>
                <p className="hero-subtitle">
                    Unleash your potential in our premier technical event feauturing competitive programming and technical assessments.
                </p>

                <div className="features-grid">
                    <div className="feature-card">
                        <div className="feature-icon">📝</div>
                        <h3>MCQ Assessment</h3>
                        <p>Test your theoretical knowledge with our comprehensive multiple-choice questions.</p>
                    </div>
                    <div className="feature-card">
                        <div className="feature-icon">💻</div>
                        <h3>Coding Compiler</h3>
                        <p>Prove your coding skills with our advanced real-time online compiler.</p>
                    </div>
                </div>

                <div className="cta-container">
                    <Link to="/register" className="btn btn-primary-large">
                        Get Started <span className="arrow">→</span>
                    </Link>
                </div>
            </main>

            {/* Footer */}
            <footer className="home-footer">
                <div className="footer-content">
                    <div className="developed-by">
                        <span className="eden-brand">Developed by EdenPixel</span>
                        <div className="developers-list">
                            <span className="dev-name">Steve Jerald J B</span>
                            <span className="separator">•</span>
                            <span className="dev-name">Sibyll Dominic R</span>
                            <span className="separator">•</span>
                            <span className="dev-name">Vasanth Sandeep MS</span>
                        </div>
                    </div>
                    <div className="copyright">
                        &copy; 2026 CSI TechFest. All rights reserved.
                    </div>
                </div>
            </footer>
        </div>
    );
}

export default Home;
