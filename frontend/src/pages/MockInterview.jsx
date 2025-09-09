import { useState, useEffect } from 'react';
import axios from 'axios';

function MockInterview() {
  const [type, setType] = useState('personality');
  const [role, setRole] = useState('');
  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState('');
  const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();

  useEffect(() => {
    axios.post('http://localhost:5000/generate_interview_questions', { type, role }).then(res => {
      setQuestions(res.data.questions);
    });
  }, [type, role]);

  const startListening = () => {
    recognition.start();
    recognition.onresult = (e) => {
      setAnswer(e.results[0][0].transcript);
    };
  };

  const analyze = async () => {
    const res = await axios.post('http://localhost:5000/analyze_interview', { answer });
    setFeedback(res.data.feedback);
    setCurrentQuestion(currentQuestion + 1);
  };

  return (
    <div>
      <select onChange={(e) => setType(e.target.value)}>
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
      <button onClick={startListening}>Speak Answer</button>
      <p>Your Answer: {answer}</p>
      <button onClick={analyze}>Analyze</button>
      <p>Feedback: {feedback}</p>
    </div>
  );
}

export default MockInterview;
