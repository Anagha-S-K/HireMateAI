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
       {/* --- ABOUT SECTION --- */}
      <div ref={aboutRef} className="about-section">
        <h2>About Us</h2>
        <div className="about-txt">
  HireMate AI was envisioned and developed by a team of final-year students from{" "}
  <strong>JSS Academy of Technical Education, Bengaluru</strong> — 
  <strong> Anagha S K, Isha S, and Jeshta K</strong>.
  <br /><br />
  What began as a shared idea to make campus placements less stressful has
  grown into a platform that blends technology with mentorship. HireMate AI
  helps students prepare for every stage of the placement process — from
  crafting impactful resumes to excelling in aptitude and interviews — all in
  one intelligent space.
  <br /><br />
  Our goal is simple: to empower students with the confidence and skills to
  step into their dream careers — prepared, polished, and proud.
  <br /><br />
  <em>Because getting hired should feel less like a hurdle, and more like a milestone.</em>
</div>



        {/* --- TEAM SECTION --- */}
        <div className="team-section">
          <div className="team-card">
            <img src="/images/anagha.jpg" alt="Anagha S K" />
            <h3>Anagha S K</h3>
            <p>Team Lead & UI Designer</p>
          </div>

          <div className="team-card">
            <img src="/images/isha.jpg" alt="Isha S" />
            <h3>Isha S</h3>
            
          </div>

          <div className="team-card">
            <img src="/images/jeshta.jpg" alt="Jeshta K" />
            <h3>Jeshta K</h3>
           
          </div>
        </div>
      </div>
    </div>
  );
}