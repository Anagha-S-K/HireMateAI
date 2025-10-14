import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom'; 
function MockAptitude() {
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [score, setScore] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
  axios.get('http://localhost:5000/generate_aptitude')
    .then(res => {
      console.log('Raw questions string:', res.data.questions);  // Check this in console
      try {
        setQuestions(JSON.parse(res.data.questions));
      } catch (parseError) {
        console.error('JSON parse error:', parseError);
      }
    })
    .catch(error => console.error('Fetch error:', error));
}, []);



  const handleSubmit = async () => {
    const res = await axios.post('http://localhost:5000/check_aptitude', { answers });
    setScore(res.data.score);
  };

  return (
  <div>
    <button className="mock-back-btn" onClick={() => navigate('/select-option')}>
        Back
      </button>
    
    {questions.map((q, i) => (
      <div key={i}>
        <p>{q.question}</p>
        {q.options && q.options.map((option, j) => (
          <label key={j} style={{display: 'block'}}>
            <input
              type="radio"
              name={`question-${i}`} // ensures only one can be selected per question
              value={option}
              checked={answers[i] === option}
              onChange={() =>
                setAnswers(prev => ({ ...prev, [i]: option }))
              }
            />
            
            {option}
          </label>
        ))}
      </div>
    ))}
    <button onClick={handleSubmit}>Submit Test</button>
    <p>Score: {score}</p>
  </div>
);
}
export default MockAptitude;