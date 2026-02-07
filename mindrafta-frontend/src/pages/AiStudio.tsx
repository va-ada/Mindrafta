import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { apiEnhanceContent, apiGenerateFlashcards, apiGenerateQuiz, apiGenerateConceptMap, apiUploadFile } from '../api/api';
import Button from '../components/common/Button';
import Card from '../components/common/Card';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { EnhanceResponse, FlashcardsResponse, QuizResponse, ConceptMapResponse } from '../types/common';
import toast from 'react-hot-toast';
import './AiStudio.css';

type GenerationType = 'enhance' | 'flashcards' | 'quiz' | 'concept-map';

interface GenerationTemplate {
  id: GenerationType;
  title: string;
  description: string;
  icon: string;
  placeholder: string;
}

const AiStudio: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState('');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generationType, setGenerationType] = useState<GenerationType>('enhance');
  const [chatHistory, setChatHistory] = useState<Array<{message: string, response: string, timestamp: Date}>>([]);
  const [saving, setSaving] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const templates: GenerationTemplate[] = [
    {
      id: 'enhance',
      title: 'Content Enhancement',
      description: 'Improve and expand any text with AI',
      icon: '✨',
      placeholder: 'Enter text to enhance, explain, or expand...'
    },
    {
      id: 'flashcards',
      title: 'Generate Flashcards',
      description: 'Create study flashcards from content',
      icon: '🎯',
      placeholder: 'Paste content to create flashcards from...'
    },
    {
      id: 'quiz',
      title: 'Create Quiz',
      description: 'Generate practice questions',
      icon: '📝',
      placeholder: 'Enter content to generate quiz questions from...'
    },
    {
      id: 'concept-map',
      title: 'Concept Mapping',
      description: 'Create visual concept maps',
      icon: '🧠',
      placeholder: 'Enter content to create a concept map from...'
    }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) {
      setError('Please enter some content to process.');
      return;
    }

    setLoading(true);
    setError(null);
    setResult('');

    try {
      const userContext = user?.course ? `Student studying ${user.course}` : 'Student';
      let resultData: string;

      switch (generationType) {
        case 'enhance': {
          const response = await apiEnhanceContent(prompt, userContext);
          const data = response.data.data as EnhanceResponse;
          resultData = data.result || JSON.stringify(response.data, null, 2);
          break;
        }
        case 'flashcards': {
          const response = await apiGenerateFlashcards(prompt);
          const data = response.data.data as FlashcardsResponse;
          resultData = JSON.stringify(data.flashcards || data.data || response.data, null, 2);
          break;
        }
        case 'quiz': {
          const response = await apiGenerateQuiz(prompt);
          const data = response.data.data as QuizResponse;
          resultData = JSON.stringify(data.quiz || data.data || data.questions || response.data, null, 2);
          break;
        }
        case 'concept-map': {
          const response = await apiGenerateConceptMap(prompt);
          const data = response.data.data as ConceptMapResponse;
          resultData = JSON.stringify(data.map || data.data || data.root || response.data, null, 2);
          break;
        }
        default:
          resultData = 'Unknown generation type';
      }

      setResult(resultData);
      
      // Add to chat history
      setChatHistory(prev => [...prev, {
        message: prompt,
        response: resultData,
        timestamp: new Date()
      }]);
      
      setPrompt('');
    } catch (err: any) {
      setError(err.response?.data?.msg || 'Failed to generate content. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyToClipboard = async () => {
    if (!result) {
      toast.error('No content to copy');
      return;
    }

    try {
      await navigator.clipboard.writeText(result);
      toast.success('Content copied to clipboard!');
    } catch (err) {
      console.error('Failed to copy to clipboard:', err);
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = result;
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        toast.success('Content copied to clipboard!');
      } catch (fallbackErr) {
        toast.error('Failed to copy to clipboard');
      }
      document.body.removeChild(textArea);
    }
  };

  const handleSaveToNotes = async () => {
    if (!result) {
      toast.error('No content to save');
      return;
    }

    setSaving(true);
    try {
      // Create a text file from the result
      const blob = new Blob([result], { type: 'text/plain' });
      const file = new File([blob], `AI_Generated_${generationType}_${Date.now()}.txt`, { type: 'text/plain' });
      
      const formData = new FormData();
      formData.append('file', file);
      formData.append('subject', user?.course || 'AI Generated');
      formData.append('description', `Generated from AI Studio - ${templates.find(t => t.id === generationType)?.title}`);

      await apiUploadFile(formData);
      toast.success('Content saved to your notes!');
      
      // Optionally navigate to notes
      setTimeout(() => {
        navigate('/my-notes');
      }, 1500);
    } catch (err: any) {
      console.error('Error saving to notes:', err);
      toast.error(err.response?.data?.msg || 'Failed to save to notes');
    } finally {
      setSaving(false);
    }
  };

  const clearChat = () => {
    setChatHistory([]);
    setResult('');
    setError(null);
  };

  const currentTemplate = templates.find(t => t.id === generationType)!;

  return (
    <div className="ai-studio-container">
      <motion.div 
        className="studio-header"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1>🤖 AI Studio</h1>
        <p>Harness the power of our Synergistic AI Core for advanced content generation</p>
      </motion.div>

      {/* Generation Type Selector */}
      <motion.div 
        className="template-selector"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        {templates.map(template => (
          <div
            key={template.id}
            className={`template-card ${generationType === template.id ? 'active' : ''}`}
            onClick={() => setGenerationType(template.id)}
          >
            <div className="template-icon">{template.icon}</div>
            <h3>{template.title}</h3>
            <p>{template.description}</p>
          </div>
        ))}
      </motion.div>

      {/* Main Interface */}
      <div className="studio-workspace">
        <div className="input-section">
          <Card title={currentTemplate.title} className="input-card">
            <form onSubmit={handleSubmit} className="ai-form">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={currentTemplate.placeholder}
                className="prompt-textarea"
                rows={6}
                disabled={loading}
              />
              <div className="form-actions">
                <Button type="submit" disabled={loading || !prompt.trim()} size="large">
                  {loading ? 'Processing...' : `Generate ${currentTemplate.title}`}
                </Button>
                {chatHistory.length > 0 && (
                  <Button onClick={clearChat} variant="secondary">
                    Clear History
                  </Button>
                )}
              </div>
            </form>
          </Card>
        </div>

        {/* Results Section */}
        <div className="results-section">
          {loading && <LoadingSpinner />}
          
          {error && (
            <motion.div 
              className="error-message"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              {error}
            </motion.div>
          )}
          
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card title="Generated Content" className="result-card">
                <div className="result-content">
                  {generationType === 'concept-map' ? (
                    <div className="concept-map-result">
                      <pre>{result}</pre>
                    </div>
                  ) : generationType === 'flashcards' ? (
                    <div className="flashcards-result">
                      <pre>{result}</pre>
                    </div>
                  ) : (
                    <div className="enhanced-content">
                      {result.split('\n\n').map((section, index) => {
                        // Check if it's a heading (starts with #, ##, or numbered list)
                        const isNumberedHeading = section.trim().match(/^\d+\.\s+\*\*(.+)\*\*/);
                        const isBulletPoint = section.trim().startsWith('*') || section.trim().startsWith('-');

                        // Extract bold text and format
                        const formatText = (text: string) => {
                          const parts = text.split(/(\*\*[^*]+\*\*)/g);
                          return parts.map((part, i) => {
                            if (part.startsWith('**') && part.endsWith('**')) {
                              return <strong key={i}>{part.slice(2, -2)}</strong>;
                            }
                            return part;
                          });
                        };

                        if (section.trim().startsWith('# ')) {
                          return <h1 key={index} className="content-heading-1">{section.slice(2)}</h1>;
                        } else if (section.trim().startsWith('## ')) {
                          return <h2 key={index} className="content-heading-2">{section.slice(3)}</h2>;
                        } else if (isNumberedHeading) {
                          return (
                            <div key={index} className="content-section">
                              <h3 className="content-heading-3">{formatText(section)}</h3>
                            </div>
                          );
                        } else if (isBulletPoint) {
                          const bullets = section.split('\n').filter(line => line.trim());
                          return (
                            <ul key={index} className="content-list">
                              {bullets.map((bullet, i) => (
                                <li key={i}>{formatText(bullet.replace(/^[\*\-]\s+/, ''))}</li>
                              ))}
                            </ul>
                          );
                        } else if (section.trim()) {
                          return (
                            <p key={index} className="content-paragraph">
                              {formatText(section)}
                            </p>
                          );
                        }
                        return null;
                      })}
                    </div>
                  )}
                </div>
                <div className="result-actions">
                  <Button onClick={handleCopyToClipboard} disabled={!result}>
                    📋 Copy to Clipboard
                  </Button>
                  <Button onClick={handleSaveToNotes} variant="secondary" disabled={!result || saving}>
                    {saving ? 'Saving...' : '💾 Save to Notes'}
                  </Button>
                </div>
              </Card>
            </motion.div>
          )}

          {/* Chat History */}
          {chatHistory.length > 0 && (
            <motion.div
              className="chat-history"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <h3>Recent Generations</h3>
              <div className="history-list">
                {chatHistory.slice(-3).map((item, index) => (
                  <div key={index} className="history-item">
                    <div className="history-message">
                      <strong>Input:</strong> {item.message.substring(0, 100)}...
                    </div>
                    <div className="history-timestamp">
                      {item.timestamp.toLocaleTimeString()}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </div>
      </div>
      <div ref={chatEndRef} />
    </div>
  );
};

export default AiStudio;