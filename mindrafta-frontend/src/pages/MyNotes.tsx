import React, { useEffect, useState } from 'react';
import { apiFetchNotes, apiDeleteNote, apiGenerateConceptMap, apiGenerateSmartNotes } from '../api/api';
import Button from '../components/common/Button';
import DualView from '../components/study/DualView';
import InteractiveConceptMap from '../components/study/InteractiveConceptMap';
import ShareModal from '../components/ShareModal';
import './MyNotes.css';

interface Note {
  id: string;
  _id?: string;
  title: string;
  content?: string;
  filePath?: string;
  createdAt: string;
}



const MyNotes: React.FC = () => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Concept Map State
  const [mapData, setMapData] = useState<any>(null);
  const [mapLoading, setMapLoading] = useState(false);

  // Dual AI State
  const [smartData, setSmartData] = useState<any>(null);
  const [smartLoading, setSmartLoading] = useState(false);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);

  // Share Modal State
  const [shareNoteId, setShareNoteId] = useState<string | null>(null);
  const [shareNoteTitle, setShareNoteTitle] = useState<string>('');

  const fetchNotes = async () => {
    try {
      setLoading(true);
      const response = await apiFetchNotes();
      if (response.data.success) {
        setNotes(response.data.data || []);
      } else if (Array.isArray(response.data)) {
        setNotes(response.data);
      } else {
        setNotes([]);
      }
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.msg || 'Failed to fetch notes. Please try again.');
      console.error('Error fetching notes:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (noteId: string) => {
    if (!window.confirm('Are you sure you want to delete this note?')) {
      return;
    }

    try {
      await apiDeleteNote(noteId);
      setNotes(prev => prev.filter(note => (note.id || note._id) !== noteId));
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.msg || 'Failed to delete note. Please try again.');
    }
  };

  const handleGenerateMap = async (noteContent: string) => {
    if (!noteContent) return;
    setMapLoading(true);
    setMapData(null);
    setSmartData(null); // Clear other views
    try {
      const response = await apiGenerateConceptMap(noteContent);
      // API returns {success: true, data: {root: {...}}}
      const data = response.data?.data || response.data;
      if (data?.root) {
        setMapData(data);
      } else {
        setError('Invalid concept map data received');
      }
    } catch (error: any) {
      setError(error.response?.data?.msg || 'Failed to generate map.');
    } finally {
      setMapLoading(false);
    }
  };

  const handleSmartStudy = async (note: Note) => {
    const content = note.content || note.title; // Fallback
    if (!content) return;

    setActiveNoteId(note.id || note._id || '');
    setSmartLoading(true);
    setSmartData(null);
    setMapData(null); // Clear other views
    setError(null);

    try {
      // Mock user context - in real app, get from AuthContext
      const userContext = {
        course: 'Computer Science',
        college: 'Tech University',
        learningStyle: 'Visual'
      };

      const response = await apiGenerateSmartNotes(content, userContext);
      if (response.data.success) {
        setSmartData(response.data.data);
      }
    } catch (error: any) {
      console.error("Smart Study Error:", error);
      setError(error.response?.data?.msg || 'Failed to generate Smart Notes.');
    } finally {
      setSmartLoading(false);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  if (loading) return <div className="loading-spinner"></div>;

  return (
    <div className="notes-container">
      <h1>My Notes Library</h1>

      {error && <div className="error-message">{error}</div>}

      {(activeNoteId && (smartLoading || smartData || error)) && (
        <div className="smart-study-overlay">
          <div className="smart-study-header">
            <h2>🧠 Smart Study Analysis</h2>
            {!smartLoading && (
              <Button onClick={() => { setActiveNoteId(null); setSmartData(null); setError(null); }} variant="secondary">✕ Close</Button>
            )}
          </div>
          <DualView
            analyticalData={smartData?.analytical || {}}
            pedagogicalData={smartData?.pedagogical || ''}
            isLoading={smartLoading}
            error={error}
            onClose={() => { setActiveNoteId(null); setSmartData(null); setError(null); }}
          />
        </div>
      )}

      {notes.length === 0 ? (
        <div className="no-notes">
          <h3>No notes yet</h3>
          <p>Upload your first document to get started!</p>
        </div>
      ) : (
        <div className="notes-list">
          {notes.map(note => (
            <div key={note.id || note._id} className="note-item">
              <div className="note-info">
                <span className="note-title">{note.title}</span>
                <small className="note-date">
                  {new Date(note.createdAt).toLocaleDateString()}
                </small>
              </div>
              <div className="note-actions">
                <Button
                  onClick={() => handleSmartStudy(note)}
                  disabled={smartLoading && (activeNoteId === (note.id || note._id))}
                  className="smart-btn"
                >
                  {smartLoading && (activeNoteId === (note.id || note._id)) ? 'Analyzing...' : '🧠 Smart Study'}
                </Button>
                <Button
                  onClick={() => handleGenerateMap(note.content || note.title)}
                  disabled={mapLoading}
                  variant="secondary"
                >
                  Concept Map
                </Button>
                <Button
                  onClick={() => { setShareNoteId(note.id || note._id!); setShareNoteTitle(note.title); }}
                  variant="secondary"
                  className="share-btn"
                >
                  📤 Share
                </Button>
                <Button
                  onClick={() => handleDelete(note.id || note._id!)}
                  variant="danger"
                  className="delete-btn"
                >
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {mapData && (
        <InteractiveConceptMap
          mapData={mapData}
          onClose={() => setMapData(null)}
        />
      )}

      {/* Share Modal */}
      <ShareModal
        noteId={shareNoteId || ''}
        noteTitle={shareNoteTitle}
        isOpen={!!shareNoteId}
        onClose={() => { setShareNoteId(null); setShareNoteTitle(''); }}
      />
    </div>
  );
};

export default MyNotes;