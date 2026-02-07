import React, { useState, useEffect } from 'react';
import { apiFetchFlashcards, apiGetDueFlashcards, apiReviewFlashcard, apiGetFlashcardStats, apiRecordActivity } from '../api/api';
import { Flashcard } from '../types/common';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import LoadingSpinner from '../components/common/LoadingSpinner';
import toast from 'react-hot-toast';
import './Flashcards.css';

// Quality ratings for SM-2 algorithm
const QUALITY = {
  AGAIN: 0,
  HARD: 2,
  GOOD: 3,
  EASY: 5
};

interface StudyStats {
  totalCards: number;
  dueToday: number;
  reviewedToday: number;
  masteredCards: number;
  learningCards: number;
  newCards: number;
  accuracy: number;
}

const FlashcardsPage: React.FC = () => {
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [dueCards, setDueCards] = useState<Flashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showBack, setShowBack] = useState(false);
  const [loading, setLoading] = useState(true);
  const [studyMode, setStudyMode] = useState(false);
  const [stats, setStats] = useState<StudyStats | null>(null);
  const [reviewMessage, setReviewMessage] = useState<string>('');

  useEffect(() => {
    fetchFlashcards();
    fetchStats();
  }, []);

  const fetchFlashcards = async () => {
    try {
      const response = await apiFetchFlashcards();
      const data = response.data.success ? response.data.data : response.data;
      setFlashcards(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching flashcards:', error);
      setFlashcards([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchDueCards = async () => {
    try {
      const response = await apiGetDueFlashcards();
      const data = response.data.success ? response.data.data : response.data;
      setDueCards(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching due cards:', error);
      setDueCards([]);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await apiGetFlashcardStats();
      if (response.data.success) {
        setStats(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleStartStudyMode = async () => {
    setLoading(true);
    await fetchDueCards();
    setStudyMode(true);
    setCurrentIndex(0);
    setShowBack(false);
    setLoading(false);
  };

  const handleExitStudyMode = () => {
    setStudyMode(false);
    fetchStats(); // Refresh stats after studying
  };

  const handleReview = async (quality: number) => {
    const currentCard = dueCards[currentIndex];
    if (!currentCard) return;

    try {
      const response = await apiReviewFlashcard(currentCard.id, quality);
      if (response.data.success) {
        setReviewMessage(response.data.msg || 'Card reviewed!');
        setTimeout(() => setReviewMessage(''), 2000);

        // Record activity and award XP
        try {
          const xpResult = await apiRecordActivity('review_flashcard');
          if (xpResult.data.success) {
            toast.success(`+${xpResult.data.data.xpAwarded} XP!`, { duration: 1500 });
            // Show badge notification if earned
            const newBadges = xpResult.data.data.newBadges || [];
            newBadges.forEach((badge) => {
              toast(`🏅 Badge Unlocked: ${badge.name}`, {
                icon: '🎉',
                duration: 4000
              });
            });
          }
        } catch (xpError) {
          console.error('Failed to record XP:', xpError);
        }

        // Move to next card
        if (currentIndex < dueCards.length - 1) {
          setCurrentIndex(prev => prev + 1);
          setShowBack(false);
        } else {
          // Study session complete
          fetchStats();
          setStudyMode(false);
          setReviewMessage('🎉 Study session complete!');
          toast.success('🎉 Study session complete!');
        }
      }
    } catch (error) {
      console.error('Error reviewing card:', error);
    }
  };

  const nextCard = () => {
    const cards = studyMode ? dueCards : flashcards;
    setCurrentIndex((prev) => (prev + 1) % cards.length);
    setShowBack(false);
  };

  const prevCard = () => {
    const cards = studyMode ? dueCards : flashcards;
    setCurrentIndex((prev) => (prev - 1 + cards.length) % cards.length);
    setShowBack(false);
  };

  if (loading) return <LoadingSpinner />;

  // Study Mode View
  if (studyMode) {
    if (dueCards.length === 0) {
      return (
        <div className="flashcards-container">
          <Card title="All Caught Up! 🎉">
            <p>No cards due for review right now. Great job!</p>
            <Button onClick={handleExitStudyMode}>Back to Flashcards</Button>
          </Card>
        </div>
      );
    }

    const currentCard = dueCards[currentIndex];

    return (
      <div className="flashcards-container study-mode">
        <div className="flashcard-header">
          <h1>📚 Study Mode</h1>
          <div className="study-progress">
            <span className="progress-bar">
              <span
                className="progress-fill"
                style={{ width: `${((currentIndex + 1) / dueCards.length) * 100}%` }}
              />
            </span>
            <span>{currentIndex + 1} / {dueCards.length} cards</span>
          </div>
          <Button onClick={handleExitStudyMode} variant="secondary" className="exit-btn">
            Exit Study Mode
          </Button>
        </div>

        {reviewMessage && (
          <div className="review-message">{reviewMessage}</div>
        )}

        <div className="flashcard-viewer">
          <Card className="flashcard study-card">
            <div
              className={`flashcard-content ${showBack ? 'flipped' : ''}`}
              onClick={() => setShowBack(!showBack)}
            >
              <div className="flashcard-side front">
                <h3>Question</h3>
                <p>{currentCard.front}</p>
                <small>Click to reveal answer</small>
              </div>
              <div className="flashcard-side back">
                <h3>Answer</h3>
                <p>{currentCard.back}</p>
              </div>
            </div>
          </Card>

          {showBack && (
            <div className="rating-buttons">
              <p className="rating-prompt">How well did you know this?</p>
              <div className="rating-options">
                <button
                  className="rating-btn again"
                  onClick={() => handleReview(QUALITY.AGAIN)}
                >
                  <span className="rating-icon">🔄</span>
                  <span className="rating-label">Again</span>
                  <span className="rating-hint">&lt;1 min</span>
                </button>
                <button
                  className="rating-btn hard"
                  onClick={() => handleReview(QUALITY.HARD)}
                >
                  <span className="rating-icon">😓</span>
                  <span className="rating-label">Hard</span>
                  <span className="rating-hint">~1 day</span>
                </button>
                <button
                  className="rating-btn good"
                  onClick={() => handleReview(QUALITY.GOOD)}
                >
                  <span className="rating-icon">👍</span>
                  <span className="rating-label">Good</span>
                  <span className="rating-hint">6 days</span>
                </button>
                <button
                  className="rating-btn easy"
                  onClick={() => handleReview(QUALITY.EASY)}
                >
                  <span className="rating-icon">🚀</span>
                  <span className="rating-label">Easy</span>
                  <span className="rating-hint">15+ days</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // No flashcards view
  if (flashcards.length === 0) {
    return (
      <div className="flashcards-container">
        <Card title="No Flashcards Yet">
          <p>You haven't created any flashcards yet. Upload some notes first!</p>
          <Button onClick={() => window.location.href = '/upload'}>
            Upload Notes
          </Button>
        </Card>
      </div>
    );
  }

  const currentCard = flashcards[currentIndex];

  // Normal View with Stats
  return (
    <div className="flashcards-container">
      {/* Stats Panel */}
      {stats && (
        <div className="stats-panel">
          <div className="stat-item due">
            <span className="stat-value">{stats.dueToday}</span>
            <span className="stat-label">Due Today</span>
          </div>
          <div className="stat-item reviewed">
            <span className="stat-value">{stats.reviewedToday}</span>
            <span className="stat-label">Reviewed</span>
          </div>
          <div className="stat-item mastered">
            <span className="stat-value">{stats.masteredCards}</span>
            <span className="stat-label">Mastered</span>
          </div>
          <div className="stat-item accuracy">
            <span className="stat-value">{stats.accuracy}%</span>
            <span className="stat-label">Accuracy</span>
          </div>
        </div>
      )}

      <div className="flashcard-header">
        <h1>Flashcards ({currentIndex + 1}/{flashcards.length})</h1>
        <div className="flashcard-actions">
          {stats && stats.dueToday > 0 && (
            <Button onClick={handleStartStudyMode} className="study-btn">
              📚 Start Study ({stats.dueToday} due)
            </Button>
          )}
        </div>
        <div className="flashcard-info">
          <span>Subject: {currentCard.subject || 'General'}</span>
          <span>Difficulty: {currentCard.difficulty}</span>
        </div>
      </div>

      <div className="flashcard-viewer">
        <Card className="flashcard">
          <div
            className={`flashcard-content ${showBack ? 'flipped' : ''}`}
            onClick={() => setShowBack(!showBack)}
          >
            <div className="flashcard-side front">
              <h3>Question</h3>
              <p>{currentCard.front}</p>
              <small>Click to reveal answer</small>
            </div>
            <div className="flashcard-side back">
              <h3>Answer</h3>
              <p>{currentCard.back}</p>
              <small>Click to go back</small>
            </div>
          </div>
        </Card>

        <div className="flashcard-controls">
          <Button onClick={prevCard} variant="secondary">
            ← Previous
          </Button>
          <Button onClick={() => setShowBack(!showBack)}>
            {showBack ? 'Show Question' : 'Show Answer'}
          </Button>
          <Button onClick={nextCard} variant="secondary">
            Next →
          </Button>
        </div>
      </div>
    </div>
  );
};

export default FlashcardsPage;