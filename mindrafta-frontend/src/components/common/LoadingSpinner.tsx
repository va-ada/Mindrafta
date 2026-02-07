import React, { useState, useEffect } from 'react';
import './LoadingSpinner.css';

interface LoadingSpinnerProps {
  text?: string;
  size?: 'small' | 'medium' | 'large';
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ 
  text = 'Loading...', 
  size = 'medium' 
}) => {
  const [showColdStartMessage, setShowColdStartMessage] = useState(false);

  useEffect(() => {
    // Show cold start message after 10 seconds (common for Render free tier)
    const timer = setTimeout(() => {
      setShowColdStartMessage(true);
    }, 10000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className={`loading-spinner-container ${size}`}>
      <div className="loading-spinner" />
      <p className="loading-text">{text}</p>
      {showColdStartMessage && (
        <div className="cold-start-message">
          <p>🚀 Starting up the backend service...</p>
          <p>This may take 30-60 seconds for the first request.</p>
        </div>
      )}
    </div>
  );
};

export default LoadingSpinner;