import React, { useState } from "react";
import * as pdfjsLib from "pdfjs-dist/build/pdf";
import mammoth from "mammoth"; // Import mammoth for DOCX parsing
import "./JDMatching.css";
import { useNavigate } from 'react-router-dom';  

pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.js";

const getMatchLabel = (score) => {
  if (score >= 90) return "Perfect Match";
  if (score >= 80) return "Good Match";
  if (score >= 60) return "Decent Match";
  if (score >= 50) return "Needs Improvement";
  return "Poor Match";
};

export default function JDMatching() {
  const [resumeName, setResumeName] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [jd, setJD] = useState("");
  const [score, setScore] = useState(null);
  const [feedback, setFeedback] = useState([]);
  const [loadingResume, setLoadingResume] = useState(false);
  const [loadingMatch, setLoadingMatch] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const navigate = useNavigate();

  const extractTextFromPDF = async (file) => {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
      let fullText = "";
      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map(item => item.str).join(" ");
        fullText += pageText + "\n";
      }
      console.log("Extracted resume text:", fullText); // Debug log
      return fullText;
    } catch (error) {
      console.error("PDF extraction error:", error);
      throw new Error("Failed to extract text from PDF.");
    }
  };

  const extractTextFromDOCX = async (file) => {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      const text = result.value;
      console.log("Extracted DOCX text:", text); // Debug log
      return text;
    } catch (error) {
      console.error("DOCX extraction error:", error);
      throw new Error("Failed to extract text from DOCX.");
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setLoadingResume(true);
    setScore(null);
    setFeedback([]);
    setResumeText("");
    setErrorMessage("");
    try {
      setResumeName(file.name);
      if (file.type === "application/pdf") {
        const text = await extractTextFromPDF(file);
        setResumeText(text);
      } else if (file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" || file.name.endsWith(".docx") || file.name.endsWith(".doc")) {
        const text = await extractTextFromDOCX(file);
        setResumeText(text);
      } else {
        alert("Unsupported file type. Please upload PDF or DOCX.");
        setResumeText("");
      }
    } catch (error) {
      setErrorMessage(error.message || "Error extracting resume text. Please try another file.");
      setResumeText("");
    } finally {
      setLoadingResume(false);
    }
  };

  const handleMatch = async () => {
    if (!resumeText || !jd) return;
    setLoadingMatch(true);
    setScore(null);
    setFeedback([]);
    setErrorMessage("");
    try {
      const response = await fetch("http://localhost:5000/match_jd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume: resumeText, jd }),
      });
      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      const data = await response.json();
      console.log("Backend response data:", data); // Debug log

      // Check if result is an error string
      if (typeof data.result === 'string' && data.result.startsWith("Error:")) {
        throw new Error(data.result);
      }

      // Attempt to parse as JSON, with fallback to extract JSON from string
      let result;
      try {
        result = JSON.parse(data.result);
        console.log("Parsed result:", result); // Debug log
      } catch (parseError) {
        console.error("JSON Parse Error:", parseError);
        // Fallback: Try to extract JSON object from the string (in case of extra text)
        const jsonMatch = data.result.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          try {
            result = JSON.parse(jsonMatch[0]);
            console.log("Fallback parsed result:", result); // Debug log
          } catch (fallbackError) {
            throw new Error("Invalid response from AI - please try again.");
          }
        } else {
          throw new Error("Invalid response from AI - please try again.");
        }
      }

      setScore(result.score);
      setFeedback(result.feedback);
    } catch (error) {
      console.error("Error fetching match result:", error);
      setErrorMessage(error.message || "Error analyzing resume. Please check your connection or try again.");
      setScore(null);
      setFeedback([]);
    } finally {
      setLoadingMatch(false);
    }
  };

  return (
    <div className="jdmatch-bg">
      
      <div className="jdmatch-title">JOB DESCRIPTION MATCHING</div>
      <button className="mock-back-btn" onClick={() => navigate('/select-option')}>
        Back
      </button>

      <div className="jdmatch-top">
        <div className="jdmatch-upload">
          <label htmlFor="resume-upload" className="jdmatch-upload-btn">
            Upload your Resume <span>&#x1F4E5;</span>
            <input
              id="resume-upload"
              type="file"
              accept=".pdf,.doc,.docx"
              hidden
              onChange={handleFileChange}
            />
          </label>
          {loadingResume && (
            <div className="loading-message">Reading resume...</div>
          )}
          {errorMessage && (
            <div className="error-message">{errorMessage}</div>
          )}
          <div className="jdmatch-box">
            {resumeText ? (
              <div className="jdmatch-resume-text">
                {resumeText.substring(0, 300)}
                {resumeText.length > 300 ? "..." : ""}
              </div>
            ) : (
              <div className="jdmatch-placeholder">Resume preview appears here.</div>
            )}
          </div>
        </div>

        <div className="jdmatch-jd">
          <textarea
            className="jdmatch-jd-box"
            placeholder="Paste or type the Job Description here..."
            value={jd}
            onChange={(e) => setJD(e.target.value)}
          />
        </div>
      </div>

      <div className="jdmatch-action">
        <button
          className="jdmatch-match-btn"
          onClick={handleMatch}
          disabled={loadingResume || loadingMatch || !resumeText || !jd}
        >
          {loadingMatch ? "Analyzing..." : "Match"}
        </button>
      </div>

      <div className="jdmatch-result">
        <div className="jdmatch-accuracy">
          Accuracy: {score !== null ? <span>{score}%</span> : "__ %"}
        </div>
        <div className="jdmatch-label">
          {score !== null ? getMatchLabel(score) : ""}
        </div>
      </div>

      <div className="jdmatch-feedback-box">
        {score !== null && (
          <ul>
            {feedback.map((item, idx) => (
              <li key={idx}>• {item}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
