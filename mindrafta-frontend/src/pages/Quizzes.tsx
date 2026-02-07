import React, { useEffect, useState } from 'react';
import { apiFetchQuizzes, apiRecordActivity } from '../api/api';
import { Quiz, QuizQuestion } from '../types/common';
import Button from '../components/common/Button';
import toast from 'react-hot-toast';
import './Quizzes.css';

const QuizPage: React.FC = () => {
  const [quizzes, setQuizzes] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [score, setScore] = useState<number | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

  useEffect(() => {
    const fetchQuizzes = async () => {
      setLoading(true);
      try {
        const response = await apiFetchQuizzes();
        // Handle both success response formats
        if (response.data.success) {
          const quizData = response.data.data || [];
          // If we get Quiz objects, extract questions from the first quiz
          if (Array.isArray(quizData) && quizData.length > 0 && quizData[0].questions) {
            setQuizzes(quizData[0].questions);
          } else if (Array.isArray(quizData)) {
            // Fix: Handle Quiz[] to QuizQuestion[] conversion
            const questions: QuizQuestion[] = [];
            quizData.forEach((quiz: Quiz) => {
              if (quiz.questions && Array.isArray(quiz.questions)) {
                questions.push(...quiz.questions);
              }
            });
            setQuizzes(questions);
          } else {
            setQuizzes([]);
          }
        } else if (response.data) {
          // Fix: Handle direct response data
          if (Array.isArray(response.data)) {
            const questions: QuizQuestion[] = [];
            response.data.forEach((quiz: any) => {
              if (quiz.questions && Array.isArray(quiz.questions)) {
                questions.push(...quiz.questions);
              } else if (quiz.question && quiz.options) {
                // Direct question object
                questions.push(quiz as QuizQuestion);
              }
            });
            setQuizzes(questions);
          } else {
            setQuizzes([]);
          }
        } else {
          setError('Failed to load quizzes.');
        }
      } catch (err: any) {
        setError(err.response?.data?.msg || 'Failed to load quizzes.');
      } finally {
        setLoading(false);
      }
    };
    fetchQuizzes();
  }, []);

  const handleAnswerChange = (answer: string) => {
    const currentQuizId = quizzes[currentQuestionIndex].id;
    setAnswers(prev => ({ ...prev, [currentQuizId]: answer }));
  };

  const handleNext = () => {
    if (currentQuestionIndex < quizzes.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      handleSubmit();
    }
  };

  const handleSubmit = async () => {
    let correctAnswers = 0;
    quizzes.forEach(quiz => {
      const userAnswer = answers[quiz.id];
      const correctAnswer = quiz.answer || quiz.options[quiz.correctAnswer];
      if (userAnswer === correctAnswer) {
        correctAnswers++;
      }
    });
    setScore(correctAnswers);

    // Record quiz completion and award XP
    try {
      const xpResult = await apiRecordActivity('complete_quiz');
      if (xpResult.data.success) {
        toast.success(`+${xpResult.data.data.xpAwarded} XP for completing the quiz!`, { duration: 2000 });
        // Show badge notification if earned
        const newBadges = xpResult.data.data.newBadges || [];
        newBadges.forEach((badge) => {
          toast(`🏅 Badge Unlocked: ${badge.name}`, { icon: '🎉', duration: 4000 });
        });
      }
    } catch (err) {
      console.error('Failed to record quiz completion:', err);
    }
  };

  const resetQuiz = () => {
    setScore(null);
    setAnswers({});
    setCurrentQuestionIndex(0);
  };

  if (loading) return <div className="loading-spinner"></div>;
  if (error) return <p className="error-message">{error}</p>;
  if (quizzes.length === 0) return <p>No quizzes available right now.</p>;

  const currentQuestion = quizzes[currentQuestionIndex];
  const selectedAnswer = answers[currentQuestion.id];

  if (score !== null) {
    const percentage = Math.round((score / quizzes.length) * 100);
    return (
      <div className="quiz-container quiz-results">
        <h2>Quiz Complete!</h2>
        <p className="score">You scored {score} out of {quizzes.length} ({percentage}%)</p>
        <Button onClick={resetQuiz} size="large">Try Again</Button>
      </div>
    );
  }

  return (
    <div className="quiz-container">
      <div className="quiz-header">
        <h2>Practice Quiz</h2>
        <div className="quiz-progress">
          Question {currentQuestionIndex + 1} of {quizzes.length}
        </div>
      </div>
      <div className="quiz-card">
        <h3 className="quiz-question">{currentQuestion.question}</h3>
        <div className="options-container">
          {currentQuestion.options.map(option => (
            <label key={option} className={`option-label ${selectedAnswer === option ? 'selected' : ''}`}>
              <input
                type="radio"
                name={currentQuestion.id}
                value={option}
                checked={selectedAnswer === option}
                onChange={() => handleAnswerChange(option)}
              />
              {option}
            </label>
          ))}
        </div>
        <div className="quiz-navigation">
          <Button onClick={handleNext} size="large" disabled={!selectedAnswer}>
            {currentQuestionIndex < quizzes.length - 1 ? 'Next Question' : 'Submit Quiz'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default QuizPage;