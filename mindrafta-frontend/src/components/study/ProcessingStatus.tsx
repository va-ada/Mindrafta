import React from 'react';
import './ProcessingStatus.css';

interface ProcessingStatusProps {
  stage: 'uploading' | 'transcribing' | 'generating' | 'synthesizing' | 'complete';
  progress: number;
  message: string;
  title: string;
}

const ProcessingStatus: React.FC<ProcessingStatusProps> = ({
  stage,
  progress,
  message,
  title
}) => {
  const stages = [
    { key: 'uploading', label: 'Uploading', icon: '⬆️' },
    { key: 'transcribing', label: 'Transcribing', icon: '🎧' },
    { key: 'generating', label: 'AI Processing', icon: '🤖' },
    { key: 'synthesizing', label: 'Synthesizing', icon: '⚡' },
    { key: 'complete', label: 'Complete', icon: '✅' }
  ];

  const currentStageIndex = stages.findIndex(s => s.key === stage);

  return (
    <div className="processing-status-container">
      <div className="processing-header">
        <h2>Processing: {title}</h2>
        <p>Our Synergistic AI Core is working its magic...</p>
      </div>

      <div className="processing-stages">
        {stages.map((stageInfo, index) => (
          <div 
            key={stageInfo.key}
            className={`processing-stage ${
              index < currentStageIndex ? 'completed' : 
              index === currentStageIndex ? 'active' : 'pending'
            }`}
          >
            <div className="stage-icon">{stageInfo.icon}</div>
            <div className="stage-label">{stageInfo.label}</div>
            {index === currentStageIndex && (
              <div className="stage-progress">
                <div 
                  className="progress-bar"
                  style={{ width: `${progress}%` }}
                />
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="processing-details">
        <div className="progress-circle">
          <svg viewBox="0 0 100 100">
            <circle
              className="progress-bg"
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="var(--border-color)"
              strokeWidth="8"
            />
            <circle
              className="progress-fill"
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="var(--primary-color)"
              strokeWidth="8"
              strokeDasharray={`${2 * Math.PI * 45}`}
              strokeDashoffset={`${2 * Math.PI * 45 * (1 - progress / 100)}`}
              transform="rotate(-90 50 50)"
            />
          </svg>
          <div className="progress-text">{progress}%</div>
        </div>
        
        <div className="processing-message">
          <h3>{message}</h3>
          {stage === 'generating' && (
            <div className="ai-models">
              <div className="ai-model gemini">
                <span className="model-icon">🔵</span>
                <span>Gemini Processing...</span>
              </div>
              <div className="ai-model gpt">
                <span className="model-icon">🟢</span>
                <span>GPT-4 Processing...</span>
              </div>
            </div>
          )}
          {stage === 'synthesizing' && (
            <p>Combining the best from both AI models to create your perfect study notes...</p>
          )}
        </div>
      </div>

      {stage === 'complete' && (
        <div className="completion-message">
          <div className="success-icon">🎉</div>
          <h3>Processing Complete!</h3>
          <p>Your comprehensive study notes are ready. Redirecting...</p>
        </div>
      )}
    </div>
  );
};

export default ProcessingStatus;