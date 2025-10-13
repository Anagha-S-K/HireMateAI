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
          HIREMATE AI
</div>


        <div className="home-tag">Match better, Speak Better, Get Hired.</div>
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
      
    </div>
  );
}
