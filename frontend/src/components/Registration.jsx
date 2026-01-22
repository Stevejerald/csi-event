import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API_URL from '../config/api';
import './Registration.css';

function Registration() {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        fullName: '',
        rollNumber: '',
        collegeName: '',
        department: '',
        collegeAddress: '',
        whatsappNumber: '',
        email: '',
        password: '',
        confirmPassword: '',
        role: 'student',
        csiMember: ''
    });

    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitSuccess, setSubmitSuccess] = useState(false);

    const departments = [
        'Computer Science & Engineering',
        'Information Technology',
        'Electronics & Communication Engineering',
        'Electrical Engineering',
        'Mechanical Engineering',
        'Civil Engineering',
        'Chemical Engineering',
        'Biotechnology',
        'Other'
    ];

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
        // Clear error for this field when user starts typing
        if (errors[name]) {
            setErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const validateForm = () => {
        const newErrors = {};

        // Full Name validation
        if (!formData.fullName.trim()) {
            newErrors.fullName = 'Full name is required';
        } else if (formData.fullName.trim().length < 3) {
            newErrors.fullName = 'Name must be at least 3 characters';
        }

        // Roll Number validation
        if (!formData.rollNumber.trim()) {
            newErrors.rollNumber = 'Roll number is required';
        }

        // College Name validation
        if (!formData.collegeName.trim()) {
            newErrors.collegeName = 'College name is required';
        }

        // Department validation
        if (!formData.department) {
            newErrors.department = 'Please select a department';
        }

        // College Address validation
        if (!formData.collegeAddress.trim()) {
            newErrors.collegeAddress = 'College address is required';
        }

        // WhatsApp Number validation
        if (!formData.whatsappNumber.trim()) {
            newErrors.whatsappNumber = 'WhatsApp number is required';
        } else if (!/^[6-9]\d{9}$/.test(formData.whatsappNumber.trim())) {
            newErrors.whatsappNumber = 'Please enter a valid 10-digit mobile number';
        }

        // Email validation
        if (!formData.email.trim()) {
            newErrors.email = 'Email address is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
            newErrors.email = 'Please enter a valid email address';
        }

        // Password validation
        if (!formData.password) {
            newErrors.password = 'Password is required';
        } else if (formData.password.length < 8) {
            newErrors.password = 'Password must be at least 8 characters';
        }

        // Confirm Password validation
        if (!formData.confirmPassword) {
            newErrors.confirmPassword = 'Please confirm your password';
        } else if (formData.password !== formData.confirmPassword) {
            newErrors.confirmPassword = 'Passwords do not match';
        }

        // CSI Member validation
        if (!formData.csiMember) {
            newErrors.csiMember = 'Please select CSI membership status';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        setIsSubmitting(true);

        try {
            const response = await fetch(`${API_URL}/api/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Registration failed');
            }

            setSubmitSuccess(true);

            // Redirect to login after 3.5 seconds
            setTimeout(() => {
                navigate('/login');
            }, 3500);

        } catch (error) {
            console.error('Error submitting form:', error);
            setErrors({ submit: error.message || 'Failed to submit registration. Please try again.' });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleReset = () => {
        setFormData({
            fullName: '',
            rollNumber: '',
            collegeName: '',
            department: '',
            collegeAddress: '',
            whatsappNumber: '',
            email: '',
            password: '',
            confirmPassword: '',
            role: 'student',
            csiMember: ''
        });
        setErrors({});
        setSubmitSuccess(false);
    };

    return (
        <div className="registration-container">
            <div className="registration-background">
                <div className="gradient-orb orb-1"></div>
                <div className="gradient-orb orb-2"></div>
                <div className="gradient-orb orb-3"></div>
            </div>

            <div className="registration-card">
                <div className="registration-header">
                    <h1 className="registration-title">Event Registration</h1>
                    <p className="registration-subtitle">Fill in your details to register for CSI TechFest</p>
                </div>

                {submitSuccess && (
                    <div className="success-message">
                        <svg className="success-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        <p>Registration successful! Redirecting to login page...</p>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="registration-form">
                    {/* Full Name */}
                    <div className="form-group">
                        <label htmlFor="fullName" className="form-label">
                            Full Name <span className="required">*</span>
                        </label>
                        <input
                            type="text"
                            id="fullName"
                            name="fullName"
                            value={formData.fullName}
                            onChange={handleChange}
                            placeholder="Enter your full name"
                            className={`form-input ${errors.fullName ? 'error' : ''}`}
                        />
                        {errors.fullName && <span className="error-message">{errors.fullName}</span>}
                    </div>

                    {/* Roll Number */}
                    <div className="form-group">
                        <label htmlFor="rollNumber" className="form-label">
                            Roll Number <span className="required">*</span>
                        </label>
                        <input
                            type="text"
                            id="rollNumber"
                            name="rollNumber"
                            value={formData.rollNumber}
                            onChange={handleChange}
                            placeholder="Enter your roll number"
                            className={`form-input ${errors.rollNumber ? 'error' : ''}`}
                        />
                        {errors.rollNumber && <span className="error-message">{errors.rollNumber}</span>}
                    </div>

                    {/* College Name */}
                    <div className="form-group">
                        <label htmlFor="collegeName" className="form-label">
                            College Name <span className="required">*</span>
                        </label>
                        <input
                            type="text"
                            id="collegeName"
                            name="collegeName"
                            value={formData.collegeName}
                            onChange={handleChange}
                            placeholder="Enter your college name"
                            className={`form-input ${errors.collegeName ? 'error' : ''}`}
                        />
                        {errors.collegeName && <span className="error-message">{errors.collegeName}</span>}
                    </div>

                    {/* Department */}
                    <div className="form-group">
                        <label htmlFor="department" className="form-label">
                            Department <span className="required">*</span>
                        </label>
                        <select
                            id="department"
                            name="department"
                            value={formData.department}
                            onChange={handleChange}
                            className={`form-select ${errors.department ? 'error' : ''}`}
                        >
                            <option value="">Select your department</option>
                            {departments.map((dept) => (
                                <option key={dept} value={dept}>
                                    {dept}
                                </option>
                            ))}
                        </select>
                        {errors.department && <span className="error-message">{errors.department}</span>}
                    </div>

                    {/* College Address */}
                    <div className="form-group">
                        <label htmlFor="collegeAddress" className="form-label">
                            College Address <span className="required">*</span>
                        </label>
                        <textarea
                            id="collegeAddress"
                            name="collegeAddress"
                            value={formData.collegeAddress}
                            onChange={handleChange}
                            placeholder="Enter your college address"
                            rows="3"
                            className={`form-textarea ${errors.collegeAddress ? 'error' : ''}`}
                        />
                        {errors.collegeAddress && <span className="error-message">{errors.collegeAddress}</span>}
                    </div>

                    {/* WhatsApp Number */}
                    <div className="form-group">
                        <label htmlFor="whatsappNumber" className="form-label">
                            WhatsApp Mobile Number <span className="required">*</span>
                        </label>
                        <input
                            type="tel"
                            id="whatsappNumber"
                            name="whatsappNumber"
                            value={formData.whatsappNumber}
                            onChange={handleChange}
                            placeholder="e.g. 9876543210"
                            maxLength="10"
                            className={`form-input ${errors.whatsappNumber ? 'error' : ''}`}
                        />
                        {errors.whatsappNumber && <span className="error-message">{errors.whatsappNumber}</span>}
                    </div>

                    {/* Email */}
                    <div className="form-group">
                        <label htmlFor="email" className="form-label">
                            Email Address <span className="required">*</span>
                        </label>
                        <input
                            type="email"
                            id="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            placeholder="you@example.com"
                            className={`form-input ${errors.email ? 'error' : ''}`}
                        />
                        {errors.email && <span className="error-message">{errors.email}</span>}
                    </div>

                    {/* CSI Member */}
                    <div className="form-group">
                        <label className="form-label">
                            CSI Member <span className="required">*</span>
                        </label>
                        <div className="radio-group">
                            <label className="radio-label">
                                <input
                                    type="radio"
                                    name="csiMember"
                                    value="yes"
                                    checked={formData.csiMember === 'yes'}
                                    onChange={handleChange}
                                    className="radio-input"
                                />
                                <span className="radio-custom"></span>
                                <span className="radio-text">Yes</span>
                            </label>
                            <label className="radio-label">
                                <input
                                    type="radio"
                                    name="csiMember"
                                    value="no"
                                    checked={formData.csiMember === 'no'}
                                    onChange={handleChange}
                                    className="radio-input"
                                />
                                <span className="radio-custom"></span>
                                <span className="radio-text">No</span>
                            </label>
                        </div>
                        {errors.csiMember && <span className="error-message">{errors.csiMember}</span>}
                    </div>

                    {/* Password */}
                    <div className="form-group">
                        <label htmlFor="password" className="form-label">
                            Password <span className="required">*</span>
                        </label>
                        <input
                            type="password"
                            id="password"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            placeholder="Minimum 8 characters"
                            className={`form-input ${errors.password ? 'error' : ''}`}
                        />
                        {errors.password && <span className="error-message">{errors.password}</span>}
                    </div>

                    {/* Confirm Password */}
                    <div className="form-group">
                        <label htmlFor="confirmPassword" className="form-label">
                            Confirm Password <span className="required">*</span>
                        </label>
                        <input
                            type="password"
                            id="confirmPassword"
                            name="confirmPassword"
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            placeholder="Re-enter your password"
                            className={`form-input ${errors.confirmPassword ? 'error' : ''}`}
                        />
                        {errors.confirmPassword && <span className="error-message">{errors.confirmPassword}</span>}
                    </div>

                    {/* Submit Error */}
                    {errors.submit && (
                        <div className="submit-error">
                            {errors.submit}
                        </div>
                    )}

                    {/* Buttons */}
                    <div className="form-actions">
                        <button
                            type="submit"
                            className="btn btn-submit"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? (
                                <>
                                    <span className="spinner"></span>
                                    Submitting...
                                </>
                            ) : (
                                'Submit Registration'
                            )}
                        </button>
                        <button
                            type="button"
                            onClick={handleReset}
                            className="btn btn-reset"
                            disabled={isSubmitting}
                        >
                            Reset
                        </button>
                    </div>

                    {/* Login Link */}
                    <div className="login-footer">
                        <p>
                            Already have an account?{' '}
                            <Link to="/login" className="register-link">
                                Login here
                            </Link>
                        </p>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default Registration;
