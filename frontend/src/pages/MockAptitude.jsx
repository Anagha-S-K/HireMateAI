import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './MockAptitude.css';

function MockAptitude() {
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [results, setResults] = useState(null);

  // Separate loading states
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [testStarted, setTestStarted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(1800); // 30 minutes
  const [timerActive, setTimerActive] = useState(false);
  const [expandedQuestions, setExpandedQuestions] = useState({});
  const navigate = useNavigate();

  // Timer logic
  useEffect(() => {
    let interval;
    if (timerActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setTimerActive(false);
            handleSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerActive, timeLeft]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs
      .toString()
      .padStart(2, '0')}`;
  };

  // Start Test (Generate)
  const startTest = async () => {
    setGenerating(true);
    setTestStarted(true);

    try {
      console.log('Calling /generate_aptitude endpoint...');
      const res = await fetch('http://localhost:5000/generate_aptitude', {
        method: 'GET',
      });
      const data = await res.json();

      console.log('Received data:', data);

      let parsedQuestions;
      try {
        parsedQuestions =
          typeof data.questions === 'string'
            ? JSON.parse(data.questions)
            : data.questions;
      } catch (parseError) {
        console.error('JSON parse error:', parseError);
        alert('Error loading questions. Please try again.');
        setTestStarted(false);
        setGenerating(false);
        return;
      }

      console.log('Parsed questions:', parsedQuestions);
      setQuestions(parsedQuestions);
      setTimerActive(true);
    } catch (error) {
      console.error('Fetch error:', error);
      alert('Failed to load questions. Please check your connection.');
      setTestStarted(false);
    } finally {
      setGenerating(false);
    }
  };

  // Submit Test
  const handleSubmit = async () => {
    setTimerActive(false);
    setSubmitting(true);

    try {
      const res = await fetch('http://localhost:5000/check_aptitude', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers,
          questions,
        }),
      });

      const data = await res.json();
      setResults(data.results);

      // Collapse all questions by default
      const initialExpanded = {};
      data.results.forEach((_, i) => {
        initialExpanded[i] = false;
      });
      setExpandedQuestions(initialExpanded);
    } catch (error) {
      console.error('Submit error:', error);
      alert('Failed to submit test. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAnswerChange = (index, option) => {
    setAnswers({ ...answers, [index]: option });
  };

  const toggleQuestion = (index) => {
    setExpandedQuestions((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const calculateScore = () => {
    if (!results) return 0;
    return results.filter((r) => r.is_correct).length;
  };

  return (
    <div className="mock-bg">
      <button
        className="mock-back-btn"
        onClick={() => navigate('/select-option')}
      >
        Back
      </button>

      <h1 className="mock-title">MOCK APTITUDE</h1>

      {/* Before test starts */}
      {!testStarted && !results && (
        <div className="start-test-section">
          <button
            className="mock-start-test-btn"
            onClick={startTest}
            disabled={generating}
          >
            {generating ? 'Loading Questions...' : 'Start Test'}
          </button>
          <div className="test-info">
            <p>• 15 Questions</p>
            <p>• 30 Minutes Duration</p>
            <p>• Multiple Choice Questions</p>
          </div>
        </div>
      )}

      {/* Generating Loader */}
      {generating && (
        <div className="loading-overlay">
          <h2>Generating your test, please wait...</h2>
          <div className="loading-dots">
            <div></div>
            <div></div>
            <div></div>
          </div>
        </div>
      )}

      {/* During Test */}
      {testStarted && !results && questions.length > 0 && (
        <>
          <div className="test-controls">
            <button className="mock-dropdown-btn" disabled>
              Test In Progress
            </button>
            <div className="progress-indicator">
              {Object.keys(answers).length}/15
            </div>
            <div className="timer">{formatTime(timeLeft)}</div>
          </div>

          <div className="mock-content-box">
            {questions.map((q, i) => (
              <div key={i} className="question-section">
                <h3 className="question-number-title">Question {i + 1}</h3>
                <div className="mock-question-text">{q.question}</div>

                <div className="options-grid">
                  {q.options &&
                    q.options.map((option, j) => (
                      <label
                        key={j}
                        className={`option-label ${
                          answers[i] === option ? 'selected' : ''
                        }`}
                      >
                        <input
                          type="radio"
                          name={`question-${i}`}
                          value={option}
                          checked={answers[i] === option}
                          onChange={() => handleAnswerChange(i, option)}
                        />
                        <span className="option-letter">
                          {String.fromCharCode(65 + j)}.
                        </span>
                        <span className="option-text">{option}</span>
                      </label>
                    ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mock-analyze-container">
            <button
              className="mock-analyze-btn"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? 'Calculating your result...' : 'Submit Test'}
            </button>
          </div>
        </>
      )}

      {/* Results */}
      {results && (
        <div className="results-section">
          <div className="score-summary">
            <h2>
              Your Score: {calculateScore()}/15 (
              {(calculateScore() / 15 * 100).toFixed(0)}%)
            </h2>
          </div>

          <div className="mock-content-box">
            {results.map((result, i) => (
              <div key={i} className="result-question-card">
                <div
                  className="result-header"
                  onClick={() => toggleQuestion(i)}
                >
                  <div className="result-question-info">
                    <span
                      className={`result-status ${
                        result.is_correct ? 'correct' : 'incorrect'
                      }`}
                    >
                      {result.is_correct ? '✓' : '✗'}
                    </span>
                    <h3 className="result-question-title">
                      Question {i + 1}: {result.question}
                    </h3>
                  </div>
                  <div className="result-score-indicator">
                    {result.is_correct ? '1/1' : '0/1'}
                  </div>
                  <button
                    className={`expand-arrow ${
                      expandedQuestions[i] ? 'expanded' : ''
                    }`}
                  >
                    ▼
                  </button>
                </div>

                {expandedQuestions[i] && (
                  <div className="result-details">
                    <div className="answer-comparison">
                      <div
                        className={`answer-box ${
                          result.is_correct ? '' : 'wrong-answer'
                        }`}
                      >
                        <strong>Your Answer:</strong> {result.your_answer}
                      </div>
                      <div className="answer-box correct-answer">
                        <strong>Correct Answer:</strong>{' '}
                        {result.correct_answer}
                      </div>
                    </div>

                    <div className="explanation-box">
                      <h4 className="explanation-title">Explanation:</h4>
                      <p className="explanation-text">{result.explanation}</p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="mock-analyze-container">
            <button
              className="mock-analyze-btn"
              onClick={() => {
                setResults(null);
                setTestStarted(false);
                setAnswers({});
                setQuestions([]);
                setTimeLeft(1800);
                setExpandedQuestions({});
              }}
            >
              Retake Test
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default MockAptitude;
