import React from 'react';
import { Link } from 'react-router-dom';
import './DocumentExplorer.css';

const docs = [
  { 
    to: '/my-notes', 
    icon: '📄', 
    title: 'Study Notes', 
    description: 'Detailed notes on various subjects to help you understand concepts better.' 
  },
  { 
    to: '/quizzes', 
    icon: '🃏', 
    title: 'Flashcards', 
    description: 'Quick and easy flashcards for effective memorization and revision.' 
  },
  { 
    to: '/quizzes', 
    icon: '📝', 
    title: 'Practice Sets', 
    description: 'Test your knowledge with curated sets of practice questions.' 
  },
  { 
    to: '/upload', 
    icon: '📑', 
    title: 'Upload Documents', 
    description: 'Upload your documents to generate AI-powered study materials.' 
  }
];

const DocumentExplorer: React.FC = () => {
  return (
    <div className="doc-explorer-container">
      <div className="doc-header">
        <h1>Document Library</h1>
        <p>Explore all your study materials in one place.</p>
      </div>
      <div className="doc-grid">
        {docs.map(doc => (
          <Link to={doc.to} key={doc.title} className="doc-card-link">
            <div className="doc-card">
              <div className="doc-icon">{doc.icon}</div>
              <h3 className="doc-title">{doc.title}</h3>
              <p className="doc-description">{doc.description}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default DocumentExplorer;