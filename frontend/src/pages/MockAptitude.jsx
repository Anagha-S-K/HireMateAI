import { useState, useEffect } from 'react';
import axios from 'axios';

function MockAptitude() {
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [score, setScore] = useState('');

  useEffect(() => {
    axios.get('http://localhost:5000/generate_aptitude').then(res => {
      setQuestions(JSON.parse(res.data.questions));  // Assume JSON format
    });
  }, []);

  const handleSubmit = async () => {
    const res = await axios.post('http://localhost:5000/check_aptitude', { answers });
    setScore(res.data.score);
  };

  return (
    <div>
      {questions.map((q, i) => (
        <div key={i}>
          <p>{q.question}</p>
          {/* Render options as radio/checkbox */}
        </div>
      ))}
      <button onClick={handleSubmit}>Submit Test</button>
      <p>Score: {score}</p>
    </div>
  );
}

export default MockAptitude;
