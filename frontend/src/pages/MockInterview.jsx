import { useState, useEffect, useRef } from 'react';
import axios from 'axios';

function MockInterview() {
  const [type, setType] = useState('personality');
  const [role, setRole] = useState('');
  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState('');
  const [isListening, setIsListening] = useState(false);
  const recognition = useRef(null);

  useEffect(() => {
    recognition.current = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
    recognition.current.continuous = true;
    recognition.current.interimResults = true;
    recognition.current.lang = 'en-US';

    recognition.current.onresult = (e) => {
      let transcript = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        transcript += e.results[i][0].transcript;
      }
      setAnswer(transcript);
    };

    recognition.current.onerror = (e) => {
      console.error('Speech recognition error:', e.error);
      setIsListening(false);
    };

    recognition.current.onend = () => {
      if (isListening) {
        recognition.current.start();
      }
    };
  }, [isListening]);

  useEffect(() => {
    axios.post('http://localhost:5000/generate_interview_questions', { type, role }).then(res => {
      setQuestions(res.data.questions);
    });
  }, [type, role]);

  const startListening = () => {
    setAnswer('');
    setIsListening(true);
    recognition.current.start();
  };

  const stopListening = () => {
    setIsListening(false);
    recognition.current.stop();
  };

  const analyze = async () => {
    const res = await axios.post('http://localhost:5000/analyze_interview', { answer, question: questions[currentQuestion] });
    setFeedback(res.data.feedback);
    setCurrentQuestion(currentQuestion + 1);
    setAnswer('');
  };

  return (
    <div>
      <select onChange={(e) => setType(e.target.value)} value={type}>
        <option value="personality">Personality</option>
        <option value="technical">Job Role</option>
      </select>
      {type === 'technical' && (
        <select onChange={(e) => setRole(e.target.value)} value={role}>
          <option value="">Select Role</option>
          <option value="Software Engineer">Software Engineer</option>
          <option value="Data Scientist">Data Scientist</option>
          <option value="Product Manager">Product Manager</option>
          <option value="DevOps Engineer">DevOps Engineer</option>
          <option value="Frontend Developer">Frontend Developer</option>
          <option value="Backend Developer">Backend Developer</option>
          <option value="Full Stack Developer">Full Stack Developer</option>
          <option value="Machine Learning Engineer">Machine Learning Engineer</option>
          <option value="Business Analyst">Business Analyst</option>
          <option value="Marketing Manager">Marketing Manager</option>
        </select>
      )}
      <p>Question: {questions[currentQuestion]}</p>
      <button onClick={startListening} disabled={isListening}>Start Speaking</button>
      <button onClick={stopListening} disabled={!isListening}>Stop Speaking</button>
      <p>Your Answer: {answer}</p>
      <button onClick={analyze} disabled={answer.trim() === ''}>Analyze</button>
      <p>Feedback: {feedback}</p>
    </div>
  );
}

export default MockInterview;
