import { useState } from 'react';
import axios from 'axios';

function JDMatching() {
  const [resumeFile, setResumeFile] = useState(null);
  const [jd, setJd] = useState('');
  const [result, setResult] = useState('');

  const handleSubmit = async () => {
    const formData = new FormData();
    formData.append('resume', resumeFile);
    // Read file as text (simplify; use FileReader)
    const reader = new FileReader();
    reader.onload = async (e) => {
      const resumeText = e.target.result;
      const res = await axios.post('http://localhost:5000/match_jd', { resume: resumeText, jd });
      setResult(res.data.result);
    };
    reader.readAsText(resumeFile);
  };

  return (
    <div>
      <input type="file" onChange={(e) => setResumeFile(e.target.files[0])} accept=".pdf,.docx" />
      <textarea placeholder="Paste Job Description" onChange={(e) => setJd(e.target.value)} />
      <button onClick={handleSubmit}>Match</button>
      <p>{result}</p>
    </div>
  );
}

export default JDMatching;
