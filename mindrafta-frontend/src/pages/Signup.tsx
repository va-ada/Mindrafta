/*
-- Restoring the Signup.tsx page component.
-- This file contains the form and logic for new user registration.
*/
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiSignup } from '../api/api';
import Button from '../components/common/Button';
import Card from '../components/common/Card';
import './AuthForm.css';

const Signup: React.FC = () => {
  const [step, setStep] = useState<1 | 2>(1);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    course: '',
    college: '',
    university: '',
    learningStyle: 'visual'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!formData.name || !formData.email || !formData.password) {
      setError('Please fill in all required fields');
      return;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await apiSignup(
        formData.name,
        formData.email,
        formData.password,
        formData.course,
        formData.college,
        formData.university,
        formData.learningStyle
      );
      const signupData = response.data.data || response.data;
      login(signupData.token, signupData.user);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.msg || 'Signup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <Card title={step === 1 ? "Join Mindrafta" : "Personalize Your Experience"}>
        {step === 1 ? (
          <form onSubmit={handleStep1} className="auth-form">
            {error && <div className="error-message">{error}</div>}

            <div className="form-group">
              <label htmlFor="name">Full Name *</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="email">Email *</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password *</label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
                minLength={6}
              />
            </div>

            <Button type="submit" size="large">
              Continue →
            </Button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="auth-form">
            {error && <div className="error-message">{error}</div>}

            <p className="step-description">Help us personalize your AI tutor!</p>

            <div className="form-group">
              <label htmlFor="course">Course / Field of Study</label>
              <input
                type="text"
                id="course"
                name="course"
                value={formData.course}
                onChange={handleChange}
                placeholder="e.g., Computer Science, Medicine"
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label htmlFor="college">College</label>
              <input
                type="text"
                id="college"
                name="college"
                value={formData.college}
                onChange={handleChange}
                placeholder="e.g., School of Engineering"
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label htmlFor="university">University</label>
              <input
                type="text"
                id="university"
                name="university"
                value={formData.university}
                onChange={handleChange}
                placeholder="e.g., MIT, Stanford, REVA University"
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label htmlFor="learningStyle">Learning Style</label>
              <select
                id="learningStyle"
                name="learningStyle"
                value={formData.learningStyle}
                onChange={handleChange}
                disabled={loading}
              >
                <option value="visual">🎨 Visual (diagrams, charts)</option>
                <option value="auditory">🎧 Auditory (listening, discussion)</option>
                <option value="reading">📖 Reading/Writing</option>
                <option value="kinesthetic">🛠️ Kinesthetic (hands-on)</option>
              </select>
            </div>

            <div className="form-actions">
              <Button type="button" variant="secondary" onClick={() => setStep(1)} disabled={loading}>
                ← Back
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Creating account...' : 'Create Account 🚀'}
              </Button>
            </div>
          </form>
        )}

        <div className="auth-footer">
          <p>Already have an account? <Link to="/login">Log in</Link></p>
        </div>
      </Card>
    </div>
  );
};

export default Signup;