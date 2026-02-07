import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Button from '../components/common/Button';
import './Home.css';

const Home: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const features = [
    {
      icon: '🎤',
      title: 'Record Live Lectures',
      description: 'Capture audio directly in your browser while attending lectures or meetings.',
    },
    {
      icon: '📄',
      title: 'Upload Documents',
      description: 'Support for PDF, DOCX, PPTX, and audio files with intelligent text extraction.',
    },
    {
      icon: '🤖',
      title: 'Synergistic AI Processing',
      description: 'Dual AI processing with Gemini and GPT, synthesized for superior quality notes.',
    },
    {
      icon: '🧠',
      title: 'Complete Study Toolkit',
      description: 'Auto-generate flashcards, quizzes, concept maps, and exam papers from your notes.',
    },
    {
      icon: '👥',
      title: 'Collaborative Learning',
      description: 'Share notes with classmates, form study groups, and learn together.',
    },
    {
      icon: '📊',
      title: 'Visual Learning',
      description: 'Interactive concept maps and visual representations for better understanding.',
    },
  ];

  return (
    <div className="home-container">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <h1 className="hero-title">
            Stop Taking Notes.<br />
            <span className="gradient-text">Start Understanding.</span>
          </h1>
          <p className="hero-subtitle">
            Mindrafta transforms your lectures and documents into comprehensive study materials 
            using advanced AI. Record audio, upload files, and let our Synergistic AI Core 
            create the perfect study ecosystem for you.
          </p>
          <div className="hero-actions">
            {user ? (
              <Button size="large" onClick={() => navigate('/dashboard')}>
                Go to Dashboard
              </Button>
            ) : (
              <>
                <Link to="/login">
                  <Button size="large">Get Started</Button>
                </Link>
                <Link to="/signup">
                  <Button variant="secondary" size="large">Learn More</Button>
                </Link>
              </>
            )}
          </div>
        </div>
        <div className="hero-visual">
          <div className="floating-card">
            <div className="ai-process">
              <div className="ai-step">
                <span className="step-number">1</span>
                <span className="step-text">Record or Upload</span>
              </div>
              <div className="ai-arrow">→</div>
              <div className="ai-step">
                <span className="step-number">2</span>
                <span className="step-text">Dual AI Processing</span>
              </div>
              <div className="ai-arrow">→</div>
              <div className="ai-step">
                <span className="step-number">3</span>
                <span className="step-text">Master Synthesis</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features-section">
        <div className="container">
          <h2 className="section-title">Revolutionize Your Learning Experience</h2>
          <div className="features-grid">
            {features.map((feature, index) => (
              <div key={index} className="feature-card">
                <div className="feature-icon">{feature.icon}</div>
                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-description">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="how-it-works-section">
        <div className="container">
          <h2 className="section-title">The Mindrafta Advantage</h2>
          <p className="section-subtitle">
            Experience the power of synergistic AI that transforms how you learn
          </p>

          <div className="advantage-grid">
            {/* Step 1: Dual Processing */}
            <div className="advantage-card">
              <div className="advantage-badge">Step 1</div>
              <div className="advantage-visual">
                <div className="dual-ai-display">
                  <div className="ai-chip gemini">
                    <span className="ai-icon">✨</span>
                    <span className="ai-name">Gemini</span>
                  </div>
                  <div className="processing-indicator">
                    <div className="pulse-dot"></div>
                    <div className="pulse-dot delay-1"></div>
                    <div className="pulse-dot delay-2"></div>
                  </div>
                  <div className="ai-chip gpt">
                    <span className="ai-icon">🧠</span>
                    <span className="ai-name">GPT-4</span>
                  </div>
                </div>
              </div>
              <h3 className="advantage-title">Dual AI Processing</h3>
              <p className="advantage-description">
                Your content is simultaneously processed by both Google's Gemini and OpenAI's GPT-4 models.
                Each AI analyzes your material independently, bringing unique perspectives and comprehensive coverage.
              </p>
              <ul className="advantage-features">
                <li>Parallel processing for speed</li>
                <li>Diverse AI perspectives</li>
                <li>Comprehensive analysis</li>
              </ul>
            </div>

            {/* Step 2: Master Synthesis */}
            <div className="advantage-card highlight">
              <div className="advantage-badge">Step 2</div>
              <div className="advantage-visual">
                <div className="synthesis-display">
                  <div className="synthesis-circle">
                    <span className="synthesis-emoji">⚡</span>
                    <div className="energy-ring"></div>
                    <div className="energy-ring delay-1"></div>
                  </div>
                </div>
              </div>
              <h3 className="advantage-title">Master Synthesis</h3>
              <p className="advantage-description">
                Gemini acts as the master editor, intelligently combining and refining both AI outputs.
                It identifies the best insights from each, eliminates redundancies, and creates superior "golden" notes.
              </p>
              <ul className="advantage-features">
                <li>Best-of-both-worlds quality</li>
                <li>Enhanced accuracy & clarity</li>
                <li>Optimized for learning</li>
              </ul>
            </div>

            {/* Step 3: Complete Toolkit */}
            <div className="advantage-card">
              <div className="advantage-badge">Step 3</div>
              <div className="advantage-visual">
                <div className="toolkit-display">
                  <div className="tool-icon flashcard">📚</div>
                  <div className="tool-icon quiz">🎯</div>
                  <div className="tool-icon map">🗺️</div>
                  <div className="tool-icon exam">📝</div>
                </div>
              </div>
              <h3 className="advantage-title">Complete Study Ecosystem</h3>
              <p className="advantage-description">
                From your enhanced notes, we automatically generate a complete suite of study tools.
                Everything you need to master your material, all in one place.
              </p>
              <ul className="advantage-features">
                <li>AI-generated flashcards</li>
                <li>Interactive quizzes</li>
                <li>Visual concept maps</li>
                <li>Practice exam papers</li>
              </ul>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="stats-bar">
            <div className="stat-item">
              <div className="stat-number">2×</div>
              <div className="stat-label">AI Models Working</div>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-item">
              <div className="stat-number">95%</div>
              <div className="stat-label">Accuracy Rate</div>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-item">
              <div className="stat-number">10×</div>
              <div className="stat-label">Faster Learning</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="container">
          <h2>Ready to Transform Your Learning?</h2>
          <p>Join students who are already experiencing the future of education.</p>
          {!user && (
            <Link to="/signup">
              <Button size="large">Start Your Journey</Button>
            </Link>
          )}
        </div>
      </section>
    </div>
  );
};

export default Home;