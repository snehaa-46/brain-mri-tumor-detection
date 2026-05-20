import React, { useState } from "react";
import UploadBox from "../components/UploadBox";
import PredictionCard from "../components/PredictionCard";
import HeatmapView from "../components/HeatmapView";
import ModelComparison from "../components/ModelComparison";
import { predictImage } from "../services/api";

export default function Home() {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async () => {
    if (!file) return alert("Upload MRI first");

    try {
      setLoading(true);
      const data = await predictImage(file);
      setResult(data);
    } catch {
      alert("Backend error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {/* HEADER */}
      <div className="header">
        🧠 BrainScan AI
        <span className="sub">Advanced Brain Tumor Detection</span>
      </div>

      {/* INITIAL SCREEN */}
      {!result && (
        <div className="center-screen">
          <UploadBox setFile={setFile} />

          <button className="analyze-btn" onClick={handleAnalyze}>
            {loading ? "Analyzing..." : "Analyze MRI"}
          </button>

          <div className="note">
            ⚠ This tool is for educational purposes only. Consult a doctor.
          </div>
        </div>
      )}

      {/* DASHBOARD AFTER RESULT */}
      {result && (
        <div className="container">

          <div className="main-grid">

            <div>
              <PredictionCard result={result} />

              <div className="card">
                <h3>AI Explanation</h3>
                <p>Detected abnormal tissue patterns in MRI scan.</p>
              </div>

              <div className="card warning">
                ⚠ HIGH RISK: Consult neurologist immediately.
              </div>
            </div>

            <div>
              <HeatmapView heatmap={result.heatmap} />

              <div className="card">
                <h3>Download Report</h3>
                <button>Download</button>
              </div>
            </div>

          </div>

          <ModelComparison result={result} />

        </div>
      )}
    </div>
  );
}