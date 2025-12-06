import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './MockInterview.css';

// Helper function BEFORE component (this is allowed)
const formatFeedback = (feedbackText) => {
  try {
    let feedbackData;
    if (feedbackText.includes('{') && feedbackText.includes('}')) {
      const jsonMatch = feedbackText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        feedbackData = JSON.parse(jsonMatch[0]);
      }
    }

    if (!feedbackData) return feedbackText;

    let formatted = '';

    if (feedbackData.content_analysis) {
      formatted += '<div class="feedback-section">';
      formatted += '<h4 class="feedback-title">📊 Content Analysis</h4>';
      formatted += `<p class="feedback-text">${feedbackData.content_analysis}</p>`;
      formatted += '</div>';
    }

    if (feedbackData.delivery_score) {
      formatted += '<div class="feedback-section">';
      formatted += '<h4 class="feedback-title">🎯 Delivery Score</h4>';
      formatted += '<div class="score-grid">';
      if (feedbackData.delivery_score.confidence) {
        formatted += `<div class="score-item"><strong>Confidence:</strong> ${feedbackData.delivery_score.confidence}/10</div>`;
      }
      if (feedbackData.delivery_score.clarity) {
        formatted += `<div class="score-item"><strong>Clarity:</strong> ${feedbackData.delivery_score.clarity}</div>`;
      }
      formatted += '</div></div>';
    }

    if (feedbackData.confidence_suggestions?.length > 0) {
      formatted += '<div class="feedback-section">';
      formatted += '<h4 class="feedback-title">💡 Tips to Improve</h4>';
      formatted += '<ul class="suggestion-list">';
      feedbackData.confidence_suggestions.forEach(s => {
        formatted += `<li class="suggestion-item">${s}</li>`;
      });
      formatted += '</ul></div>';
    }

    if (feedbackData.example_answers?.length > 0) {
      formatted += '<div class="feedback-section">';
      formatted += '<h4 class="feedback-title">✨ Better Answer Examples</h4>';
      formatted += '<ul class="example-list">';
      feedbackData.example_answers.forEach((ex, idx) => {
        formatted += `<li class="example-item"><span class="example-number">Example ${idx + 1}:</span> "${ex}"</li>`;
      });
      formatted += '</ul></div>';
    }

    return formatted;
  } catch (err) {
    console.error('Error formatting feedback:', err);
    return feedbackText;
  }
};

function MockInterview() {
  const navigate = useNavigate();

  // ✔ Moved inside component (correct)
  const [allAnswers, setAllAnswers] = useState({});
  const [allFeedback, setAllFeedback] = useState({});

  const [type, setType] = useState('');
  const [role, setRole] = useState('');
  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);
  const recognition = useRef(null);
  const finalTranscript = useRef('');
  const [animateBox, setAnimateBox] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);



  const technicalRoles = {
    'Software Development': ['Frontend Engineer', 'Backend Engineer', 'Full Stack Engineer', 'Mobile Engineer (iOS)', 'Mobile Engineer (Android)', 'Game Developer', 'Web Developer', 'React Developer', '.NET Developer', 'Java Developer', 'Python Developer', 'C# Developer', 'C++ Developer'],
    'QA & Testing': ['QA Engineer', 'Software Engineer in Test (SET)', 'Software Development Engineer in Test (SDET)'],
    'DevOps & Cloud': ['DevOps Engineer', 'Cloud Architect', 'AWS Solutions Architect', 'Azure DevOps Engineer'],
    'Data & Analytics': ['Data Engineer', 'Data Scientist', 'Data Analyst', 'Big Data Engineer', 'Business Intelligence Analyst'],
    'AI & Machine Learning': ['Machine Learning Engineer', 'AI Engineer', 'Deep Learning Engineer'],
    'Design & UX': ['UI/UX Designer', 'Frontend Designer']
  };

  // Speech recognition setup
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      recognition.current = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
      recognition.current.continuous = true;
      recognition.current.interimResults = true;
      recognition.current.lang = 'en-US';

      recognition.current.onresult = (e) => {
        let interimTranscript = '';

        for (let i = e.resultIndex; i < e.results.length; i++) {
          const transcript = e.results[i][0].transcript;

          if (e.results[i].isFinal) {
            finalTranscript.current += transcript + ' ';
          } else {
            interimTranscript += transcript;
          }
        }

        setAnswer(finalTranscript.current + interimTranscript);
      };

      recognition.current.onerror = (e) => {
        console.error('Speech recognition error:', e.error);
        if (e.error !== 'no-speech' && e.error !== 'aborted') {
          setIsListening(false);
        }
      };

      recognition.current.onend = () => {
        if (isListening) {
          try {
            recognition.current.start();
          } catch (err) {
            console.error('Restarting recognition error:', err);
          }
        }
      };
    }
  }, [isListening]);

  // Fetch 5 questions
  useEffect(() => {
    if (!type) return;
    if (type === 'Technical' && !role) return;

    axios.post('http://localhost:5000/generate_interview_questions', {
      type,
      role: type === 'Technical' ? role : '',
      count: 5
    })
    .then(res => {
      if (Array.isArray(res.data.questions)) {
        setQuestions(res.data.questions);
        setCurrentQuestion(0);
        setAnswer('');
        setFeedback('');
        finalTranscript.current = '';
      }
    })
    .catch(err => console.error('Error generating questions:', err));
  }, [type, role]);

  const startListening = () => {
    finalTranscript.current = answer;
    setIsListening(true);

    try { recognition.current.start(); }
    catch { console.log('Recognition already running'); }
  };

  const stopListening = () => {
    setIsListening(false);
    try { recognition.current.stop(); }
    catch { console.error('Stop error'); }
  };

  // Analyze + store all answers + all feedback
  const analyze = async () => {
    if (!answer.trim()) return;
  
    setIsAnalyzing(true);
  
    try {
      const res = await axios.post('http://localhost:5000/analyze_interview', {
        answer: answer.trim(),
        question: questions[currentQuestion],
        type,
        role
      });
  
      setAllAnswers(prev => ({
        ...prev,
        [currentQuestion]: answer.trim()
      }));
  
      setAllFeedback(prev => ({
        ...prev,
        [currentQuestion]: res.data.feedback
      }));
  
      setFeedback(res.data.feedback);
  
    } catch (err) {
      console.error('Error analyzing answer:', err);
    }
  
    setIsAnalyzing(false);
  };
  

  // Navigation: load stored answers & feedback
  const goTo = (index) => {
    setAnimateBox(false);
    setTimeout(() => setAnimateBox(true), 10);  // START ANIMATION
    setTimeout(() => setAnimateBox(false), 350);  // END ANIMATION
    setCurrentQuestion(index);
    setAnswer(allAnswers[index] || "");
    setFeedback(allFeedback[index] || "");
    finalTranscript.current = allAnswers[index] || "";
  };

  return (
    <div className="mock-bg">
      
      <button className="mock-back-btn" onClick={() => navigate('/select-option')}>
        Back
      </button>

      <h1 className="mock-title">MOCK INTERVIEW</h1>

      {/* Type Dropdown */}
      
      <div className="mock-dropdown-container">
        <button 
          className="mock-dropdown-btn"
          onClick={() => setShowDropdown(!showDropdown)}
        >
          {type || 'SELECT TYPE'} ▼
        </button>

        
    {showDropdown && (
      <div className="mock-dropdown-menu">
        <div 
          className="mock-dropdown-item" 
          onClick={() => { setType('Technical'); setShowDropdown(false); }}
        >Technical</div>

        <div 
          className="mock-dropdown-item" 
          onClick={() => { setType('Behavioral'); setShowDropdown(false); }}
        >Behavioral</div>

        <div 
          className="mock-dropdown-item" 
          onClick={() => { setType('HR'); setShowDropdown(false); }}
        >HR</div>
      </div>
    )}

  </div>

      {/* Role Dropdown */}
      {type === 'Technical' && (
        <div className="mock-dropdown-container">
          <button 
            className="mock-dropdown-btn mock-role-btn"
            onClick={() => setShowRoleDropdown(!showRoleDropdown)}
          >
            {role || 'Select Role'} ▼
          </button>

          {showRoleDropdown && (
            <div className="mock-dropdown-menu mock-role-menu">
              {Object.entries(technicalRoles).map(([category, roles]) => (
                <div key={category} className="mock-role-category">
                  <div className="mock-category-title">{category}</div>
                  {roles.map(r => (
                    <div 
                      key={r}
                      className="mock-dropdown-item mock-role-item"
                      onClick={() => {
                        setRole(r);
                        setShowRoleDropdown(false);   // CLOSE ROLE DROPDOWN
                      }}
                      
                    >
                      {r}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Question + Answer UI with Navigation */}
      {true && (

        <div className="mock-card-align">
          <div className="mock-side-nav">
            <button 
              className="mock-speak-btn prev-btn"
              disabled={currentQuestion === 0}
              onClick={() => goTo(currentQuestion - 1)}
            >
              Previous
            </button>

            <div className={`mock-content-box ${animateBox ? 'flip-card' : ''}`}>
              <div className="mock-section">
                <h3 className="mock-section-title">Question:</h3>
                <div className="mock-question-text">
                {!type
  ? "Please select a type to begin your mock interview."
  : questions.length === 0
    ? "Loading..."
    : questions[currentQuestion]
}

                </div>
              </div>

              <div className="mock-controls">
                <button 
                  className="mock-speak-btn"
                  onClick={isListening ? stopListening : startListening}
                  disabled={!questions.length}
                >
                  {isListening ? 'STOP SPEAKING' : 'SPEAK ANSWER'}
                </button>
              </div>

              <div className="mock-section">
                <h3 className="mock-section-title">Your Answer:</h3>
                <div className="mock-answer-box">
                  {answer || (isListening ? 'Listening...' : 'Click "Speak Answer" to start')}
                </div>
              </div>

              <div className="mock-analyze-container">
                <button 
                  className="mock-analyze-btn"
                  onClick={analyze}
                  disabled={!answer.trim()}
                >
                  {isAnalyzing ? 'ANALYZING YOUR ANSWER...' : 'ANALYZE YOUR ANSWER'}
                </button>
              </div>

              <div className="mock-section">
                <h3 className="mock-section-title">Feedback:</h3>
                <div 
                  className="mock-feedback-box"
                  dangerouslySetInnerHTML={{ 
                    __html: feedback 
                      ? formatFeedback(feedback) 
                      : '<p style="color:#666;font-style:italic;">Analysis will appear here...</p>' 
                  }}
                />
              </div>
            </div>

            <button 
              className="mock-speak-btn next-btn"
              disabled={currentQuestion === questions.length - 1}
              onClick={() => goTo(currentQuestion + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Progress Bar */}
      {questions.length > 0 && (
        <div className="mock-progress">
          Question {currentQuestion + 1} of {questions.length}
        </div>
      )}

    </div>
  );
}

export default MockInterview;
