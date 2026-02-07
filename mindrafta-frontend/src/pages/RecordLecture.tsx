import React from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/common/Button';
import './RecordLecture.css';

const RecordLecture: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="record-container">
        <h1>Record Audio</h1>
        <p>This feature has been integrated into the new Audio-to-Smart-Notes page.</p>
        <Button onClick={() => navigate('/audio-notes')} size="large">
            Go to Audio Notes
        </Button>
    </div>
  );
};

export default RecordLecture;