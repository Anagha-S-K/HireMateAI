import { useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import "./Home.css";

export default function Home() {
  const aboutRef = useRef(null);
  const navigate = useNavigate();

  // Smooth scroll handler
  const handleAboutClick = () => {
    if (aboutRef.current) {
      aboutRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="home-bg">
      <button className="about-btn" onClick={handleAboutClick}>
        About Us
      </button>
      <div className="home-center">
        <div className="home-title">
          HireMate <span className="ai">AI</span>
        </div>
        <div className="home-tag">Match better, speak smarter, get hired</div>
        <button
          className="getstarted-btn"
          onClick={() => navigate("/select-option")}
        >
          Get Started
        </button>
      </div>
      <div ref={aboutRef} className="about-section">
        <h2>About Us</h2>
        <div className="about-txt">
          HireMate AI helps you land your dream job by matching your profile to
          jobs, creating better resumes, practicing aptitude & interviews, and
          giving smart, AI-powered feedback—all in one portal.
        </div>
      </div>
      <div className="features-grid">
        <Link
          to="/create-resume"
          className="feature-link bg-blue-500 text-white"
        >
          Create a Resume
        </Link>
        <Link
          to="/jd-matching"
          className="feature-link bg-green-500 text-white"
        >
          Job Description Matching
        </Link>
        <Link
          to="/mock-aptitude"
          className="feature-link bg-yellow-500 text-white"
        >
          Mock Aptitude
        </Link>
        <Link
          to="/mock-interview"
          className="feature-link bg-red-500 text-white"
        >
          Mock Interview
        </Link>
      </div>
    </div>
  );
}
