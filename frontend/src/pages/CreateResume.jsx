import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';  


function CreateResume() {
  const [formData, setFormData] = useState({
    name: '', email: '', phone: '', linkedin: '', github: '', location: '',
    education: [], experience: [], projects: [], skills: [], leadership: []
  });
  const [enhanced, setEnhanced] = useState(false);
  const navigate = useNavigate();
  const handleChange = (e, section) => {
    // Logic to add bullets; simplify as inputs for each section
    // For brevity, assume multi-line textareas for bullets
  };

  const enhanceWithAI = async () => {
    const res = await axios.post('http://localhost:5000/enhance_resume', { bullets: JSON.stringify(formData) });
    // Update formData with enhanced bullets
    setEnhanced(true);
  };

  const downloadPDF = async () => {
    const res = await axios.post('http://localhost:5000/generate_resume_pdf', formData, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'resume.pdf');
    document.body.appendChild(link);
    link.click();
  };

  return (
    <div className="flex">
    
      <div className="w-1/2 p-4"> {/* Left: Form */}
        <input placeholder="Name" onChange={(e) => setFormData({...formData, name: e.target.value})} />
        {/* Add inputs for all fields, textareas for bullets */}
        <button className="mock-back-btn" onClick={() => navigate('/select-option')}>
        Back
      </button>
        <button onClick={enhanceWithAI}>Enhance with AI</button>
        <button onClick={downloadPDF}>Download PDF</button>
      </div>
      <div className="w-1/2 p-4 bg-gray-100" style={{ width: '595px', height: '842px' }}> {/* Right: A4 Preview */}
        <h2>{formData.name}</h2>
        {/* Render live preview of all sections */}
      </div>
    </div>
  );
}

export default CreateResume;
