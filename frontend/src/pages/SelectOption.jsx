import { useNavigate } from 'react-router-dom';
import './SelectOption.css';

export default function SelectOption() {
  const navigate = useNavigate();

  return (
    <div className="select-bg">
      <div className="select-header">
        HIREMATE AI
      </div>
      <button className="mock-back-btn" onClick={() => navigate('/')}>
        Back
      </button>
      <div className="options-list">
        <button onClick={() => navigate('/create-resume')}>Create a Resume</button>
        <button onClick={() => navigate('/jd-matching')}>JD Matching</button>
        <button onClick={() => navigate('/mock-aptitude')}>Mock Aptitude</button>
        <button onClick={() => navigate('/mock-interview')}>Mock Interview</button>
        <button onClick={() => navigate('/group-discussion')}>Group Discussion</button>
      </div>
    </div>
  );
}
