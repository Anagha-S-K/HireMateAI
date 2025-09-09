<<<<<<< HEAD
import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import './Home.css';

export default function Home() {
  const aboutRef = useRef(null);
  const navigate = useNavigate();

  const handleAboutClick = () => {
    aboutRef.current.scrollIntoView({ behavior: 'smooth' });
  };
=======
import { Link } from "react-router-dom";
>>>>>>> 0d58ce61c361e4e2e73a12511fc933f43cfe33be

  return (
<<<<<<< HEAD
    <div className="home-bg">
      <button className="about-btn" onClick={handleAboutClick}>
        About Us
      </button>
      <div className="home-center">
        <div className="home-title">
          HireMate <span className="ai">AI</span>
        </div>
        <div className="home-tag">
          Match better, speak smarter, get hired
        </div>
        <button
          className="getstarted-btn"
          onClick={() => navigate('/select-option')}
        >
          Get Started
        </button>
      </div>
      <div ref={aboutRef} className="about-section">
        <h2>About Us</h2>
        <div className="about-txt">
          HireMate AI helps you land your dream job by matching your profile to jobs, creating better resumes, practicing aptitude & interviews, and giving smart, AI-powered feedback—all in one portal.
        </div>
=======
    <div className="flex flex-col items-center justify-center h-screen">
      <h1 className="text-4xl mb-8">HireMateAI</h1>
      <div className="grid grid-cols-2 gap-4">
        <Link to="/create-resume" className="p-4 bg-blue-500 text-white">
          Create a Resume
        </Link>
        <Link to="/jd-matching" className="p-4 bg-green-500 text-white">
          Job description Matching
        </Link>
        <Link to="/mock-aptitude" className="p-4 bg-yellow-500 text-white">
          Mock Aptitude
        </Link>
        <Link to="/mock-interview" className="p-4 bg-red-500 text-white">
          Mock Interview
        </Link>
>>>>>>> 0d58ce61c361e4e2e73a12511fc933f43cfe33be
      </div>
    </div>
  );
}
