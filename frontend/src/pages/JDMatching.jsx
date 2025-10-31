import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import * as pdfjsLib from "pdfjs-dist";
import mammoth from "mammoth";
import "./JDMatching.css";

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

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
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      let fullText = "";
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const text = textContent.items.map((item) => item.str).join(" ");
        fullText += text + "\n";
      }
      return fullText;
    } catch (err) {
      console.error("PDF extraction error:", err);
      throw new Error("Failed to read PDF file.");
    }
  };

  const extractTextFromDOCX = async (file) => {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const { value } = await mammoth.extractRawText({ arrayBuffer });
      return value;
    } catch (err) {
      console.error("DOCX extraction error:", err);
      throw new Error("Failed to read Word file.");
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setLoadingResume(true);
    setResumeName(file.name);
    setErrorMessage("");
    setResumeText("");

    try {
      if (file.type === "application/pdf") {
        const text = await extractTextFromPDF(file);
        setResumeText(text);
      } else if (
        file.type ===
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
        file.name.endsWith(".docx") ||
        file.name.endsWith(".doc")
      ) {
        const text = await extractTextFromDOCX(file);
        setResumeText(text);
      } else {
        alert("Unsupported file type. Please upload a PDF or Word file.");
      }
    } catch (err) {
      setErrorMessage(err.message);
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
      const res = await fetch("http://localhost:5000/match_jd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume: resumeText, jd }),
      });

      if (!res.ok) throw new Error("Server error. Try again.");
      const data = await res.json();

      let result;
      try {
        result = JSON.parse(data.result);
      } catch {
        const match = data.result.match(/\{[\s\S]*\}/);
        if (match) result = JSON.parse(match[0]);
        else throw new Error("Invalid response format.");
      }

      setScore(result.score);
      setFeedback(result.feedback);
    } catch (err) {
      console.error(err);
      setErrorMessage(err.message);
    } finally {
      setLoadingMatch(false);
    }
  };

  // ✅ Categorize feedback lines automatically based on keywords
  const categorizeFeedback = (feedbackList) => {
    const categories = {
      strengths: [],
      improvements: [],
      suggestions: [],
    };

    feedbackList.forEach((line) => {
      const lower = line.toLowerCase();
      if (
        lower.includes("strength") ||
        lower.includes("strong") ||
        lower.includes("good at") ||
        lower.includes("excel") ||
        lower.includes("well in")
      ) {
        categories.strengths.push(line);
      } else if (
        lower.includes("lack") ||
        lower.includes("need") ||
        lower.includes("improve") ||
        lower.includes("weak") ||
        lower.includes("missing") ||
        lower.includes("should add")
      ) {
        categories.improvements.push(line);
      } else {
        categories.suggestions.push(line);
      }
    });

    return categories;
  };

  return (
    <div className="jdmatch-bg">
      <button className="mock-back-btn" onClick={() => navigate("/select-option")}>
        Back
      </button>

      <h1 className="jdmatch-title">JOB DESCRIPTION MATCHING</h1>

      <div className="jdmatch-top">
        {/* Upload Box */}
        <div className="jdmatch-upload">
          <label htmlFor="resume-upload" className="jdmatch-upload-btn">
            Upload Resume <span>📤</span>
            <input
              id="resume-upload"
              type="file"
              accept=".pdf,.doc,.docx"
              hidden
              onChange={handleFileChange}
            />
          </label>

          {loadingResume && <p className="loading-message">Reading resume...</p>}
          {errorMessage && <p className="error-message">{errorMessage}</p>}

          {resumeName && (
            <div className="resume-file-name">
              <strong>Uploaded File:</strong> {resumeName}
            </div>
          )}
        </div>

        {/* JD Input Box */}
        <div className="jdmatch-jd">
          <textarea
            className="jdmatch-jd-box"
            placeholder="Paste or type the Job Description here..."
            value={jd}
            onChange={(e) => setJD(e.target.value)}
            rows="12"
          />
        </div>
      </div>

      {/* Match Button */}
      <div className="jdmatch-match-container">
        <button
          className="jdmatch-match-btn"
          onClick={handleMatch}
          disabled={loadingMatch || loadingResume || !resumeText || !jd}
        >
          {loadingMatch ? "Analyzing..." : "Match"}
        </button>
      </div>

      {/* Results */}
      {score !== null && (
        <div className="jdmatch-result-card">
          <div className="jdmatch-result-header">
            <div className="jdmatch-accuracy">
              Accuracy: <span>{score}%</span>
            </div>
            <div className="jdmatch-label">{getMatchLabel(score)}</div>
          </div>

          <div className="jdmatch-result-box">
            {(() => {
              const categorized = categorizeFeedback(feedback);

              return (
                <>
                  {categorized.strengths.length > 0 && (
                    <>
                      <h4 className="feedback-subheading strengths">Strengths</h4>
                      <ul>
                        {categorized.strengths.map((item, idx) => (
                          <li key={`strength-${idx}`}>{item}</li>
                        ))}
                      </ul>
                    </>
                  )}

                  {categorized.improvements.length > 0 && (
                    <>
                      <h4 className="feedback-subheading improvements">
                        Areas to Improve
                      </h4>
                      <ul>
                        {categorized.improvements.map((item, idx) => (
                          <li key={`improve-${idx}`}>{item}</li>
                        ))}
                      </ul>
                    </>
                  )}

                  {categorized.suggestions.length > 0 && (
                    <>
                      <h4 className="feedback-subheading suggestions">
                        Suggestions
                      </h4>
                      <ul>
                        {categorized.suggestions.map((item, idx) => (
                          <li key={`suggest-${idx}`}>{item}</li>
                        ))}
                      </ul>
                    </>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
