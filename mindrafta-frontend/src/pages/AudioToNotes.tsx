import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiUploadFile, apiProcessNote } from '../api/api';
import { useAuth } from '../context/AuthContext';
import Button from '../components/common/Button';
import LoadingSpinner from '../components/common/LoadingSpinner';
import toast from 'react-hot-toast';
import './AudioToNotes.css';

interface RecordingState {
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  audioBlob: Blob | null;
}

interface ProcessingState {
  stage: 'idle' | 'transcribing' | 'processing' | 'synthesizing' | 'complete' | 'error';
  progress: number;
  message: string;
  processId?: string;
}

const AudioToNotes: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const [recording, setRecording] = useState<RecordingState>({
    isRecording: false,
    isPaused: false,
    duration: 0,
    audioBlob: null,
  });

  const [processing, setProcessing] = useState<ProcessingState>({
    stage: 'idle',
    progress: 0,
    message: '',
  });

  const [lectureInfo, setLectureInfo] = useState({
    title: '',
    subject: '',
    course: user?.course || '',
  });

  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100,
        }
      });

      mediaRecorderRef.current = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });

      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setRecording(prev => ({ ...prev, audioBlob }));

        // Stop all audio tracks to release microphone
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start(1000); // Record in 1-second chunks
      setRecording(prev => ({ ...prev, isRecording: true, duration: 0 }));

      // Start duration timer
      intervalRef.current = setInterval(() => {
        setRecording(prev => ({ ...prev, duration: prev.duration + 1 }));
      }, 1000);

    } catch (error) {
      console.error('Error starting recording:', error);
      toast.error('Failed to start recording. Please check microphone permissions.');
    }
  };

  const pauseRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.pause();
      setRecording(prev => ({ ...prev, isPaused: true }));
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }
  };

  const resumeRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
      mediaRecorderRef.current.resume();
      setRecording(prev => ({ ...prev, isPaused: false }));

      intervalRef.current = setInterval(() => {
        setRecording(prev => ({ ...prev, duration: prev.duration + 1 }));
      }, 1000);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setRecording(prev => ({ ...prev, isRecording: false, isPaused: false }));

      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }
  };

  const processAudio = async () => {
    if (!recording.audioBlob || !lectureInfo.title.trim()) {
      toast.error('Please provide a lecture title and ensure audio is recorded.');
      return;
    }

    try {
      setProcessing({
        stage: 'transcribing',
        progress: 20,
        message: 'Uploading audio file...',
      });

      // Create FormData for file upload
      const formData = new FormData();

      // Create a proper audio file
      const audioFile = new File([recording.audioBlob], `${lectureInfo.title}.webm`, {
        type: recording.audioBlob.type || 'audio/webm'
      });

      console.log('Audio file details:', {
        name: audioFile.name,
        size: audioFile.size,
        type: audioFile.type
      });

      formData.append('file', audioFile);
      formData.append('subject', lectureInfo.subject || 'General');
      formData.append('description', `Audio lecture: ${lectureInfo.title}`);

      // Log FormData contents without using entries() iteration
      console.log('FormData contents:');
      console.log('file:', audioFile.name, '(', audioFile.size, 'bytes)');
      console.log('subject:', lectureInfo.subject || 'General');
      console.log('description:', `Audio lecture: ${lectureInfo.title}`);

      setProcessing({
        stage: 'processing',
        progress: 40,
        message: 'Processing with AI...',
      });

      const response = await apiUploadFile(formData);

      if (response.data.success) {
        const noteId = response.data.data.id;
        console.log('File uploaded, note ID:', noteId);

        setProcessing({
          stage: 'synthesizing',
          progress: 60,
          message: 'Transcribing and generating notes...',
        });

        // Call the real process endpoint
        await apiProcessNote(noteId);

        setProcessing({
          stage: 'complete',
          progress: 100,
          message: 'Notes generated successfully!',
        });

        toast.success('Audio converted to smart notes successfully!');

        // Navigate to notes after a short delay
        setTimeout(() => {
          navigate('/my-notes');
        }, 2000);
      }
    } catch (error: any) {
      console.error('Error processing audio:', error);
      setProcessing({
        stage: 'error',
        progress: 0,
        message: error.response?.data?.msg || 'Failed to process audio. Please try again.',
      });
      toast.error('Failed to process audio. Please try again.');
    }
  };

  const resetRecording = () => {
    setRecording({
      isRecording: false,
      isPaused: false,
      duration: 0,
      audioBlob: null,
    });
    setProcessing({
      stage: 'idle',
      progress: 0,
      message: '',
    });
  };

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Processing Status Component
  const ProcessingStatus = () => {
    if (processing.stage === 'idle') return null;

    return (
      <div className="processing-status">
        <div className="processing-header">
          <h3>🤖 AI Processing Your Audio</h3>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${processing.progress}%` }}
            />
          </div>
          <p>{processing.message}</p>
        </div>

        {processing.stage !== 'error' && processing.stage !== 'complete' && (
          <LoadingSpinner />
        )}

        {processing.stage === 'complete' && (
          <div className="success-message">
            <div className="success-icon">✅</div>
            <p>Your smart notes are ready! Redirecting...</p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="audio-notes-container">
      {/* Header */}
      <div className="audio-notes-header">
        <h1>🎤 Audio to Smart Notes</h1>
        <p>Record your lecture and let our Synergistic AI Core transform it into comprehensive study materials</p>
      </div>

      {/* Processing Status */}
      <ProcessingStatus />

      {/* Lecture Information Form */}
      <div className="lecture-info-form">
        <div className="form-group">
          <label htmlFor="title">Lecture Title *</label>
          <input
            id="title"
            type="text"
            value={lectureInfo.title}
            onChange={(e) => setLectureInfo(prev => ({ ...prev, title: e.target.value }))}
            placeholder="e.g., Introduction to Machine Learning"
            required
          />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="subject">Subject</label>
            <input
              id="subject"
              type="text"
              value={lectureInfo.subject}
              onChange={(e) => setLectureInfo(prev => ({ ...prev, subject: e.target.value }))}
              placeholder="e.g., Computer Science"
            />
          </div>
          <div className="form-group">
            <label htmlFor="course">Course</label>
            <input
              id="course"
              type="text"
              value={lectureInfo.course}
              onChange={(e) => setLectureInfo(prev => ({ ...prev, course: e.target.value }))}
              placeholder={user?.course || "e.g., Bachelor's in Engineering"}
            />
          </div>
        </div>
      </div>

      {/* Recording Interface */}
      <div className="recording-interface">
        <div className="recording-visualizer">
          <div className={`recording-circle ${recording.isRecording ? 'recording' : ''} ${recording.isPaused ? 'paused' : ''}`}>
            <div className="recording-indicator">
              {recording.isRecording ? (recording.isPaused ? '⏸️' : '🎤') : '🎤'}
            </div>
          </div>

          <div className="recording-info">
            <div className="duration-display">
              {formatDuration(recording.duration)}
            </div>
            <div className="recording-status">
              {recording.isRecording
                ? (recording.isPaused ? 'Recording Paused' : 'Recording...')
                : 'Ready to Record'
              }
            </div>
          </div>
        </div>

        <div className="recording-controls">
          {!recording.isRecording ? (
            <Button
              size="large"
              onClick={startRecording}
              disabled={!lectureInfo.title.trim()}
            >
              Start Recording
            </Button>
          ) : (
            <div className="recording-buttons">
              {recording.isPaused ? (
                <Button onClick={resumeRecording}>Resume</Button>
              ) : (
                <Button variant="secondary" onClick={pauseRecording}>Pause</Button>
              )}
              <Button onClick={stopRecording}>Stop Recording</Button>
            </div>
          )}
        </div>

        {recording.audioBlob && !recording.isRecording && (
          <div className="recording-actions">
            <div className="audio-preview">
              <audio controls>
                <source src={URL.createObjectURL(recording.audioBlob)} type="audio/webm" />
                Your browser does not support audio playback.
              </audio>
            </div>
            <div className="action-buttons">
              <Button onClick={resetRecording} variant="secondary">
                Record Again
              </Button>
              <Button onClick={processAudio} size="large">
                Generate Notes with AI
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* AI Processing Info */}
      <div className="ai-process-info">
        <h3>🤖 How Our AI Will Process Your Recording</h3>
        <div className="process-steps">
          <div className="process-step">
            <span className="step-number">1</span>
            <div className="step-content">
              <h4>Audio Transcription</h4>
              <p>High-accuracy speech-to-text conversion using advanced AI</p>
            </div>
          </div>
          <div className="process-step">
            <span className="step-number">2</span>
            <div className="step-content">
              <h4>Dual AI Processing</h4>
              <p>Gemini and GPT-4 independently generate comprehensive notes</p>
            </div>
          </div>
          <div className="process-step">
            <span className="step-number">3</span>
            <div className="step-content">
              <h4>Master Synthesis</h4>
              <p>AI combines both outputs into superior "golden" notes</p>
            </div>
          </div>
        </div>
      </div>

      {processing.stage === 'error' && (
        <div className="error-message">
          <h3>Processing Failed</h3>
          <p>{processing.message}</p>
          <Button onClick={() => setProcessing({ stage: 'idle', progress: 0, message: '' })}>
            Try Again
          </Button>
        </div>
      )}
    </div>
  );
};

export default AudioToNotes;