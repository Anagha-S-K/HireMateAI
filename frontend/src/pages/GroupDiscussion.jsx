import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './GroupDiscussion.css';

function GroupDiscussion() {
  const navigate = useNavigate();
  
  // Topic state
  const [topic, setTopic] = useState('');
  const [topicType, setTopicType] = useState('');
  const [options, setOptions] = useState([]);
  const [userStance, setUserStance] = useState('');
  const [isTopicGenerated, setIsTopicGenerated] = useState(false);
  const [isGeneratingTopic, setIsGeneratingTopic] = useState(false);
  
  // GD session state
  const [isGDActive, setIsGDActive] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(300);
  
  // LIVE REFERENCES (The "Truth" Sources)
  const isGDActiveRef = useRef(false);
  const transcriptRef = useRef([]);
  const userContributionsRef = useRef([]); // <--- NEW FIX: Live tracking of user points
  
  const [transcript, setTranscript] = useState([]);
  const [currentSpeaker, setCurrentSpeaker] = useState(null);
  const [currentSpeechText, setCurrentSpeechText] = useState('');
  
  // User input state
  const [isUserSpeaking, setIsUserSpeaking] = useState(false);
  const [userCurrentAnswer, setUserCurrentAnswer] = useState('');
  const [userContributions, setUserContributions] = useState([]);
  
  // Agent state
  const [agents, setAgents] = useState([]);
  const [currentAgentIndex, setCurrentAgentIndex] = useState(0);
  
  // Pre-generated responses queue
  const [responseQueue, setResponseQueue] = useState([]);
  const [isGeneratingResponse, setIsGeneratingResponse] = useState(false);
  
  // Evaluation state
  const [showEvaluation, setShowEvaluation] = useState(false);
  const [evaluation, setEvaluation] = useState(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  
  // Speech recognition and synthesis
  const recognition = useRef(null);
  const speechSynthesis = useRef(window.speechSynthesis);
  const finalTranscript = useRef('');
  const silenceTimer = useRef(null);
  const timerInterval = useRef(null);
  const agentSpeakingTimeout = useRef(null);
  const isRecognitionActive = useRef(false);
  
  // Rotation tracking
  const agentIndexRef = useRef(0);

  // Helper to update transcript (Syncs State and Ref)
  const updateTranscript = (newEntry) => {
    setTranscript(prev => {
      const updated = [...prev, newEntry];
      transcriptRef.current = updated;
      return updated;
    });
  };

  // NEW HELPER: Update User Contributions (Syncs State and Ref)
  const updateUserContributions = (newPoint) => {
    setUserContributions(prev => {
      const updated = [...prev, newPoint];
      userContributionsRef.current = updated; // Sync Ref immediately
      return updated;
    });
  };

  // Initialize speech recognition
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      recognition.current = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
      recognition.current.continuous = true;
      recognition.current.interimResults = true;
      recognition.current.lang = 'en-US';

      recognition.current.onstart = () => {
        isRecognitionActive.current = true;
        console.log('Recognition started');
      };

      recognition.current.onresult = (e) => {
        // Reset silence timer on ANY speech
        resetSilenceTimer();

        let interimTranscript = '';

        for (let i = e.resultIndex; i < e.results.length; i++) {
          const transcript = e.results[i][0].transcript;

          if (e.results[i].isFinal) {
            finalTranscript.current += transcript + ' ';
          } else {
            interimTranscript += transcript;
          }
        }

        const fullText = finalTranscript.current + interimTranscript;
        setUserCurrentAnswer(fullText);
        setCurrentSpeechText(fullText);
      };

      recognition.current.onerror = (e) => {
        console.error('Speech recognition error:', e.error);
        if (e.error !== 'no-speech' && e.error !== 'aborted') {
          isRecognitionActive.current = false;
        }
      };

      recognition.current.onend = () => {
        isRecognitionActive.current = false;
        console.log('Recognition ended');
        
        if (isUserSpeaking && isGDActiveRef.current) {
          setTimeout(() => {
            if (isUserSpeaking && isGDActiveRef.current) {
              try {
                recognition.current.start();
              } catch (err) {
                console.error('Restarting recognition error:', err);
              }
            }
          }, 100);
        }
      };
    }
  }, [isUserSpeaking]);

  useEffect(() => {
    if (isUserSpeaking && !isRecognitionActive.current && isGDActiveRef.current) {
      try {
        recognition.current.start();
        startSilenceTimer();
      } catch (err) {
        console.log('Recognition start error:', err);
      }
    }
  }, [isUserSpeaking]);

  // Timer countdown
  useEffect(() => {
    if (isGDActive && timeRemaining > 0) {
      timerInterval.current = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            endGD();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerInterval.current) {
        clearInterval(timerInterval.current);
      }
    };
  }, [isGDActive]);

  const generateTopic = async () => {
    setIsGeneratingTopic(true);
    
    try {
      const res = await axios.get('http://localhost:5000/generate_gd_topic');
      const topicData = JSON.parse(res.data.topic_data);
      
      setTopic(topicData.topic);
      setTopicType(topicData.type);
      setOptions(topicData.options || []);
      setIsTopicGenerated(true);
    } catch (err) {
      console.error('Error generating topic:', err);
      alert('Failed to generate topic. Please try again.');
    } finally {
      setIsGeneratingTopic(false);
    }
  };

  const initializeAgents = (stance) => {
    let agentSetup = [];
    
    if (topicType === 'versus') {
      const opposingOption = options.find(opt => opt !== stance);
      agentSetup = [
        { id: 1, name: 'Agent 1', stance: opposingOption, personality: 'aggressive', avatar: '🎯' },
        { id: 2, name: 'Agent 2', stance: opposingOption, personality: 'balanced', avatar: '💼' },
        { id: 3, name: 'Agent 3', stance: stance, personality: 'supportive', avatar: '🤝' }
      ];
    } else {
      const opposingStance = stance === 'For' ? 'Against' : 'For';
      agentSetup = [
        { id: 1, name: 'Agent 1', stance: opposingStance, personality: 'aggressive', avatar: '🎯' },
        { id: 2, name: 'Agent 2', stance: opposingStance, personality: 'balanced', avatar: '💼' },
        { id: 3, name: 'Agent 3', stance: stance, personality: 'supportive', avatar: '🤝' }
      ];
    }
    
    setAgents(agentSetup);
    setCurrentAgentIndex(0);
    agentIndexRef.current = 0; 
  };

  const getNextAgentId = () => {
    const nextIdx = (agentIndexRef.current + 1) % agents.length;
    agentIndexRef.current = nextIdx;
    setCurrentAgentIndex(nextIdx);
    return nextIdx;
  };

  const speakText = (text, onEndCallback) => {
    speechSynthesis.current.cancel();
    
    if (!isGDActiveRef.current) return;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    utterance.lang = 'en-US';
    
    utterance.onend = () => {
      if (isGDActiveRef.current && onEndCallback) {
        onEndCallback();
      }
    };
    
    speechSynthesis.current.speak(utterance);
  };

  const speakAgentResponse = (agent, text) => {
    if (!isGDActiveRef.current) return;

    setCurrentSpeaker(agent.id);
    setCurrentSpeechText(text);

    speakText(text, () => {
      setCurrentSpeaker(null);
      setCurrentSpeechText('');
      
      if (isGDActiveRef.current) {
        agentSpeakingTimeout.current = setTimeout(() => {
          if (isGDActiveRef.current) {
            generateAndPlayAgentResponse();
          }
        }, 1000); 
      }
    });
  };

  const startGD = () => {
    if (!userStance) {
      alert('Please select your stance first!');
      return;
    }
    
    initializeAgents(userStance);
    
    setIsGDActive(true);
    isGDActiveRef.current = true;
    
    setTimeRemaining(300);
    setTranscript([]);
    transcriptRef.current = [];
    
    setUserContributions([]);
    userContributionsRef.current = []; // Reset the Ref!
    
    setCurrentSpeechText('');
    setResponseQueue([]);
    
    setCurrentSpeaker('user');
  };

  const startUserSpeaking = () => {
    if (!isGDActiveRef.current) return;
    
    console.log('Starting user speaking...');
    
    speechSynthesis.current.cancel();
    if (agentSpeakingTimeout.current) {
      clearTimeout(agentSpeakingTimeout.current);
      agentSpeakingTimeout.current = null;
    }

    setResponseQueue([]); 
    
    finalTranscript.current = '';
    setUserCurrentAnswer('');
    setIsUserSpeaking(true);
    setCurrentSpeaker('user');
    setCurrentSpeechText('');
    
    if (!isRecognitionActive.current) {
      try {
        recognition.current.start();
        startSilenceTimer();
      } catch (err) {
        console.log('Recognition already running or error:', err);
      }
    }
  };

  const stopUserSpeaking = () => {
    console.log('Stopping user speaking...');
    
    setIsUserSpeaking(false);
    
    if (isRecognitionActive.current) {
      try {
        recognition.current.stop();
      } catch (err) {
        console.error('Stop error:', err);
      }
    }
    
    if (silenceTimer.current) {
      clearTimeout(silenceTimer.current);
      silenceTimer.current = null;
    }
    
    const contribution = finalTranscript.current.trim();
    
    if (contribution) {
      console.log('Saving user contribution:', contribution);
      
      // FIX IS HERE: Update both State and Ref
      updateUserContributions(contribution);
      
      const newEntry = {
        speaker: 'You',
        text: contribution,
        isUser: true
      };
      
      updateTranscript(newEntry);
      
      finalTranscript.current = '';
      setUserCurrentAnswer('');
    }
    
    setCurrentSpeaker(null);
    setCurrentSpeechText('');
    
    if (isGDActiveRef.current) {
      setTimeout(() => {
        if (isGDActiveRef.current) {
           generateAndPlayAgentResponse();
        }
      }, 500);
    }
  };

  const generateAndPlayAgentResponse = async () => {
    if (!isGDActiveRef.current || agents.length === 0) return;
    
    const nextAgentIdx = getNextAgentId();
    const nextAgent = agents[nextAgentIdx];
    
    setCurrentSpeaker(nextAgent.id);
    
    try {
      const historyToUse = transcriptRef.current; 

      const res = await axios.post('http://localhost:5000/generate_agent_response', {
        topic: topic,
        topic_type: topicType,
        agent_stance: nextAgent.stance,
        conversation_history: historyToUse.slice(-6), 
        agent_personality: nextAgent.personality
      });
      
      if (!isGDActiveRef.current) return;
      
      const agentResponse = res.data.response;
      
      const newEntry = {
        speaker: nextAgent.name,
        text: agentResponse,
        isUser: false,
        agentId: nextAgent.id
      };
      updateTranscript(newEntry);
      
      speakAgentResponse(nextAgent, agentResponse);
      
    } catch (err) {
      console.error('Error getting agent response:', err);
      setCurrentSpeaker(null);
      
      if (isGDActiveRef.current) {
        setTimeout(() => generateAndPlayAgentResponse(), 1500);
      }
    }
  };

  const startSilenceTimer = () => {
    if (silenceTimer.current) {
      clearTimeout(silenceTimer.current);
    }
    
    silenceTimer.current = setTimeout(() => {
      if (isUserSpeaking && isGDActiveRef.current) {
        console.log('Silence detected (5s limit), stopping user...');
        stopUserSpeaking();
      }
    }, 5000);
  };

  const resetSilenceTimer = () => {
    startSilenceTimer();
  };

  const interruptAgent = () => {
    if (currentSpeaker && currentSpeaker !== 'user') {
      console.log('Interrupting agent...');
      
      speechSynthesis.current.cancel();
      
      if (agentSpeakingTimeout.current) {
        clearTimeout(agentSpeakingTimeout.current);
        agentSpeakingTimeout.current = null;
      }
      
      setResponseQueue([]);
      setCurrentSpeaker(null);
      setCurrentSpeechText('');
      
      setTimeout(() => {
        if (isGDActiveRef.current) {
            startUserSpeaking();
        }
      }, 200);
    }
  };

  const endGD = async () => {
    console.log('Ending GD...');
    
    isGDActiveRef.current = false;
    setIsGDActive(false);
    
    speechSynthesis.current.cancel(); 
    
    if (timerInterval.current) clearInterval(timerInterval.current);
    if (agentSpeakingTimeout.current) clearTimeout(agentSpeakingTimeout.current);
    if (silenceTimer.current) clearTimeout(silenceTimer.current);
    
    setIsUserSpeaking(false);
    if (recognition.current) {
      try {
        recognition.current.stop(); 
        recognition.current.abort(); 
      } catch (err) {
        console.error('Error stopping recognition:', err);
      }
    }

    setCurrentSpeaker(null);
    setCurrentSpeechText('');
    setResponseQueue([]);
    
    await evaluatePerformance();
  };

  // Evaluate performance
  const evaluatePerformance = async () => {
    setIsEvaluating(true);
    
    console.log('Submitting for evaluation...');
    console.log('User Contributions (Ref):', userContributionsRef.current);
    
    try {
      const res = await axios.post('http://localhost:5000/evaluate_gd_performance', {
        topic: topic,
        // FIX: Use Ref to guarantee we send the latest data
        user_contributions: userContributionsRef.current,
        full_transcript: transcriptRef.current,
        user_stance: userStance
      });
      
      const evalData = JSON.parse(res.data.evaluation);
      setEvaluation(evalData);
      setShowEvaluation(true);
    } catch (err) {
      console.error('Error evaluating performance:', err);
      alert('Failed to generate evaluation. Please try again.');
    } finally {
      setIsEvaluating(false);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const resetGD = () => {
    isGDActiveRef.current = false;
    speechSynthesis.current.cancel();
    
    if (recognition.current) {
      try {
        recognition.current.abort();
      } catch (err) {}
    }
    
    setTopic('');
    setTopicType('');
    setOptions([]);
    setUserStance('');
    setIsTopicGenerated(false);
    setIsGDActive(false);
    setTimeRemaining(300);
    
    setTranscript([]);
    transcriptRef.current = [];
    
    setCurrentSpeaker(null);
    setCurrentSpeechText('');
    setIsUserSpeaking(false);
    setUserCurrentAnswer('');
    
    setUserContributions([]);
    userContributionsRef.current = []; // Reset Ref
    
    setAgents([]);
    
    setCurrentAgentIndex(0);
    agentIndexRef.current = 0;
    
    setResponseQueue([]);
    setShowEvaluation(false);
    setEvaluation(null);
    setIsEvaluating(false);
  };

  const getCurrentSpeakerName = () => {
    if (currentSpeaker === 'user') return 'You';
    const agent = agents.find(a => a.id === currentSpeaker);
    return agent ? agent.name : '';
  };

  return (
    <div className="gd-bg">
      <button className="gd-back-btn" onClick={() => navigate('/select-option')}>
        Back
      </button>

      <h1 className="gd-title">GROUP DISCUSSION</h1>

      {isGDActive && !showEvaluation && (
        <>
          <div className="gd-timer-container">
            <div className={`gd-timer ${timeRemaining <= 60 ? 'warning' : ''}`}>
              {formatTime(timeRemaining)}
            </div>
          </div>
          {timeRemaining <= 60 && (
            <div className="gd-timer-warning-text">
              ⚠️ Less than 1 minute left!
            </div>
          )}
        </>
      )}

      {currentSpeaker && currentSpeechText && (
        <div className={`gd-speech-bubble ${currentSpeaker === 'user' ? 'user' : ''}`}>
          <div className="gd-bubble-speaker">{getCurrentSpeakerName()} is speaking:</div>
          <div className="gd-bubble-text">{currentSpeechText}</div>
        </div>
      )}

      <div className="gd-content-wrapper">
        {!showEvaluation && !isEvaluating && (
          <div className="gd-topic-section">
            {!isTopicGenerated ? (
              <>
                <p className="gd-topic-label">Ready to start your group discussion?</p>
                <button 
                  className="gd-generate-btn" 
                  onClick={generateTopic}
                  disabled={isGeneratingTopic}
                >
                  {isGeneratingTopic ? (
                    <>
                      <span className="spinner"></span>
                      GENERATING YOUR TOPIC...
                    </>
                  ) : (
                    'GENERATE TOPIC'
                  )}
                </button>
              </>
            ) : (
              <>
                <p className="gd-topic-label">Discussion Topic</p>
                <h2 className="gd-topic-text">{topic}</h2>
                
                {!isGDActive && !userStance && (
                  <>
                    <p className="gd-topic-label" style={{ marginTop: '20px' }}>
                      Choose Your Stance
                    </p>
                    <div className="gd-stance-selector">
                      {topicType === 'versus' ? (
                        <>
                          {options.map(option => (
                            <button
                              key={option}
                              className={`gd-stance-btn ${userStance === option ? 'selected' : ''}`}
                              onClick={() => setUserStance(option)}
                            >
                              {option}
                            </button>
                          ))}
                        </>
                      ) : (
                        <>
                          <button
                            className={`gd-stance-btn ${userStance === 'For' ? 'selected' : ''}`}
                            onClick={() => setUserStance('For')}
                          >
                            For
                          </button>
                          <button
                            className={`gd-stance-btn ${userStance === 'Against' ? 'selected' : ''}`}
                            onClick={() => setUserStance('Against')}
                          >
                            Against
                          </button>
                        </>
                      )}
                    </div>
                  </>
                )}
                
                {userStance && !isGDActive && (
                  <button className="gd-generate-btn" onClick={startGD} style={{ marginTop: '20px' }}>
                    START GROUP DISCUSSION
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {isEvaluating && (
          <div className="gd-topic-section" style={{ textAlign: 'center', padding: '60px 40px' }}>
            <div className="spinner large"></div>
            <h2 style={{ color: '#A95C3A', fontSize: '1.8rem', marginTop: '30px', marginBottom: '15px' }}>
              Analyzing Your Performance
            </h2>
            <p style={{ color: '#5A7B7F', fontSize: '1.1rem' }}>
              Please wait while we evaluate your group discussion performance...
            </p>
          </div>
        )}

        {isGDActive && !isEvaluating && (
          <div className="gd-table-container">
            <div className="gd-round-table">
              <div className={`gd-participant user ${currentSpeaker === 'user' ? 'speaking' : ''}`}>
                <div className="gd-avatar">👤</div>
                <div className="gd-participant-name">You</div>
                <div className="gd-stance-badge">{userStance}</div>
              </div>
              
              {agents.map((agent) => (
                <div 
                  key={agent.id} 
                  className={`gd-participant ${currentSpeaker === agent.id ? 'speaking' : ''}`}
                >
                  <div className="gd-avatar">{agent.avatar}</div>
                  <div className="gd-participant-name">{agent.name}</div>
                  <div className="gd-stance-badge">{agent.stance}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {isGDActive && transcript.length > 0 && !isEvaluating && (
          <div className="gd-transcript-section">
            <h3 className="gd-transcript-title">Discussion Transcript</h3>
            {transcript.map((entry, index) => (
              <div key={index} className={`gd-transcript-entry ${entry.isUser ? 'user' : ''}`}>
                <div className="gd-speaker-name">{entry.speaker}</div>
                <div className="gd-transcript-text">{entry.text}</div>
              </div>
            ))}
          </div>
        )}

        {showEvaluation && evaluation && !isEvaluating && (
          <div className="gd-evaluation-section">
            <h2 className="gd-eval-title">Your Performance Evaluation</h2>
            
            <div className="gd-score-display">
              <div className="gd-score-circle">{evaluation.overall_score}</div>
              <div className="gd-score-label">{evaluation.performance_label}</div>
            </div>

            <div className="gd-eval-section">
              <h3 className="gd-eval-section-title">✅ Your Strengths</h3>
              <ul className="gd-eval-list">
                {evaluation.strengths?.map((strength, index) => (
                  <li key={index} className="gd-eval-item strength">{strength}</li>
                ))}
              </ul>
            </div>

            <div className="gd-eval-section">
              <h3 className="gd-eval-section-title">📈 Areas to Improve</h3>
              <ul className="gd-eval-list">
                {evaluation.areas_to_improve?.map((area, index) => (
                  <li key={index} className="gd-eval-item improvement">{area}</li>
                ))}
              </ul>
            </div>

            {evaluation.detailed_analysis && (
              <div className="gd-eval-section">
                <h3 className="gd-eval-section-title">📊 Detailed Analysis</h3>
                
                <h4 style={{ color: '#5A7B7F', fontSize: '1rem', fontWeight: 600, marginTop: '15px' }}>
                  Content Quality
                </h4>
                <p className="gd-eval-text">{evaluation.detailed_analysis.content_quality}</p>
                
                <h4 style={{ color: '#5A7B7F', fontSize: '1rem', fontWeight: 600, marginTop: '15px' }}>
                  Communication Skills
                </h4>
                <p className="gd-eval-text">{evaluation.detailed_analysis.communication_skills}</p>
                
                <h4 style={{ color: '#5A7B7F', fontSize: '1rem', fontWeight: 600, marginTop: '15px' }}>
                  Participation
                </h4>
                <p className="gd-eval-text">{evaluation.detailed_analysis.participation}</p>
              </div>
            )}

            {evaluation.example_better_answers && evaluation.example_better_answers.length > 0 && (
              <div className="gd-eval-section">
                <h3 className="gd-eval-section-title">💡 Example Better Answers</h3>
                <p style={{ color: '#5A7B7F', fontSize: '0.9rem', marginBottom: '15px', fontStyle: 'italic' }}>
                  Here are some examples of strong responses you could have given:
                </p>
                <ul className="gd-eval-list">
                  {evaluation.example_better_answers.map((example, index) => (
                    <li key={index} className="gd-eval-item" style={{ borderLeftColor: '#6BA368', background: '#F0F9F0' }}>
                      <strong style={{ color: '#6BA368' }}>Example {index + 1}:</strong> {example}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="gd-eval-section">
              <h3 className="gd-eval-section-title">🎯 Key Tips for Next Time</h3>
              <ul className="gd-eval-list">
                {evaluation.key_tips?.map((tip, index) => (
                  <li key={index} className="gd-eval-item improvement">{tip}</li>
                ))}
              </ul>
            </div>

            <div style={{ textAlign: 'center', marginTop: '30px' }}>
              <button className="gd-generate-btn" onClick={resetGD}>
                START NEW DISCUSSION
              </button>
            </div>
          </div>
        )}
      </div>

      {isGDActive && !isEvaluating && !showEvaluation && (
        <div className="gd-controls-fixed">
          <div className="gd-controls">
            <button
              className="gd-control-btn primary"
              onClick={isUserSpeaking ? stopUserSpeaking : startUserSpeaking}
            >
              {isUserSpeaking ? '🛑 STOP SPEAKING' : '🎤 START SPEAKING'}
            </button>
            
            {currentSpeaker && currentSpeaker !== 'user' && (
              <button className="gd-control-btn interrupt" onClick={interruptAgent}>
                ✋ INTERRUPT
              </button>
            )}
            
            <button className="gd-control-btn danger" onClick={endGD}>
              ⏹️ END DISCUSSION
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default GroupDiscussion;