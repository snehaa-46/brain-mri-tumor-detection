import { useNavigate } from "react-router-dom";
import "../styles/landing.css";

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="landing-container">
      <div className="landing-card">

        <h1 className="landing-title">🧠 BrainScan AI</h1>

        <p className="landing-subtitle">
          Advanced Brain Tumor Detection & Analysis
        </p>

        <div className="landing-info">
          Brain tumors can be life-threatening if not detected early.
          Our AI system analyzes MRI scans and identifies tumor types
          with high accuracy to assist in early diagnosis.
        </div>

        <button
          className="start-btn"
          onClick={() => navigate("/scan")}
        >
          Start Scan →
        </button>

      </div>
    </div>
  );
}