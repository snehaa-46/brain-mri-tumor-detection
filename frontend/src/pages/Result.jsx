import { useLocation } from "react-router-dom";
import { useState } from "react";
import "../styles/result.css";
import axios from "axios";

const sectionLabels = {
  prediction: "Prediction Result",
  probabilities: "Class Probabilities",
  risk: "Risk Interpretation",
  report: "Generated Report",
  heatmap: "Explainable Heatmap",
  comparison: "Tumor Type Comparison",
  performance: "Model Performance",
};

const classLabels = {
  glioma: "Glioma",
  meningioma: "Meningioma",
  pituitary: "Pituitary",
  healthy: "Healthy",
};

export default function Result() {
  const { state } = useLocation();

  const [selectedModel, setSelectedModel] = useState("");
  const [result, setResult] = useState(null);
  const [activeSection, setActiveSection] = useState("prediction");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!state) return <h2>No Data</h2>;

  const handlePredict = async () => {
    if (!selectedModel) {
      alert("Select model first");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const byteCharacters = atob(state.image);
      const byteNumbers = new Array(byteCharacters.length)
        .fill(0)
        .map((_, i) => byteCharacters.charCodeAt(i));

      const blob = new Blob([new Uint8Array(byteNumbers)], {
        type: "image/jpeg",
      });

      const file = new File([blob], "scan.jpg");
      const formData = new FormData();
      formData.append("file", file);
      formData.append("model", selectedModel);

      const res = await axios.post("http://127.0.0.1:8000/predict", formData);

      if (res.data?.error) {
        setError(res.data.error);
        setResult(null);
        return;
      }

      setResult(res.data);
      setActiveSection("prediction");
    } catch (err) {
      console.error(err);
      const message =
        err.response?.data?.error ||
        err.response?.data?.detail ||
        err.message ||
        "Backend error";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const confidence = result?.confidence ? (result.confidence * 100).toFixed(0) : 0;
  const probs = result?.probabilities || {};
  const performance = result?.performance || {};
  const isTumor = result?.prediction?.toLowerCase() !== "healthy";
  const risk = result?.risk_assessment;
  const report = result?.report;
  const modelComparison = result?.model_probability_comparison || {};

  const bestModel =
    Object.keys(performance).length > 0
      ? Object.entries(performance).reduce((best, curr) =>
          curr[1] > best[1] ? curr : best
        )[0]
      : null;

  const downloadReport = () => {
    if (!report) return;

    const reportText = [
      report.title,
      "============================",
      `Model Used: ${report.model_used}`,
      `Prediction: ${report.prediction}`,
      `Confidence: ${report.confidence_percent}% (${report.confidence_band})`,
      `Risk Level: ${report.risk_level}`,
      "",
      "Summary:",
      report.summary,
      "",
      "Probability Breakdown:",
      ...(report.probability_breakdown || []),
      "",
      "Disclaimer:",
      report.medical_disclaimer,
    ].join("\n");

    const blob = new Blob([reportText], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "brain_tumor_prediction_report.txt";
    link.click();
    URL.revokeObjectURL(url);
  };

  const renderActiveSection = () => {
    if (!result) {
      return (
        <div className="empty-panel">
          <h3>MRI Scan Preview</h3>
          <img
            src={`data:image/jpeg;base64,${state.image}`}
            alt="mri"
            className="heatmap-img"
          />
          <p>Select a model and click Predict to view analysis sections.</p>
        </div>
      );
    }

    if (activeSection === "prediction") {
      return (
        <>
          <h3>Prediction Result</h3>
          <div className={`alert-box ${isTumor ? "danger" : "safe"}`}>
            <p className="alert-title">
              {isTumor ? "Tumor Detected" : "No Tumor Detected"}
            </p>
            <p className="alert-sub">
              {isTumor ? (
                <>Tumor Type: <b>{result.prediction}</b></>
              ) : (
                <>Status: <b>Healthy Brain</b></>
              )}
            </p>
          </div>
          <p className="model-used">Model Used: <b>{result.model}</b></p>
          <h4>Confidence Score</h4>
          <div className="progress">
            <div className="progress-fill" style={{ width: `${confidence}%` }}></div>
          </div>
          <p className="confidence-text">{confidence}%</p>
          <img
            src={`data:image/jpeg;base64,${result.image || state.image}`}
            alt="mri"
            className="heatmap-img"
          />
        </>
      );
    }

    if (activeSection === "probabilities") {
      return (
        <>
          <h3>Class Probabilities</h3>
          <div className="class-bars">
            {Object.entries(probs).map(([key, value]) => (
              <div key={key}>
                <div className="label">
                  {key.toUpperCase()}
                  <span>{(value * 100).toFixed(0)}%</span>
                </div>
                <div className="mini-bar">
                  <div style={{ width: `${value * 100}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        </>
      );
    }

    if (activeSection === "risk") {
      return (
        <>
          <h3>Risk Interpretation</h3>
          {risk ? (
            <div className={`risk-box ${risk.level?.toLowerCase()}`}>
              <p><b>Risk Level:</b> {risk.level}</p>
              <p>{risk.summary}</p>
              <ul>
                {risk.next_steps?.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p>No risk interpretation available.</p>
          )}
        </>
      );
    }

    if (activeSection === "report") {
      return (
        <>
          <h3>Generated Diagnostic-Style Report</h3>
          {report ? (
            <div className="report-box">
              <p><b>Prediction:</b> {report.prediction}</p>
              <p><b>Confidence:</b> {report.confidence_percent}%</p>
              <p><b>Confidence Band:</b> {report.confidence_band}</p>
              <p><b>Risk Level:</b> {report.risk_level}</p>
              <p><b>Summary:</b> {report.summary}</p>
              <p><b>Disclaimer:</b> {report.medical_disclaimer}</p>
              <button className="download-btn" onClick={downloadReport}>
                Download Report
              </button>
            </div>
          ) : (
            <p>No report available.</p>
          )}
        </>
      );
    }

    if (activeSection === "heatmap") {
      return (
        <>
          <h3>Explainable Heatmap View</h3>
          <p className="heat-desc">
            This visualization highlights high-intensity image regions to support explainable AI screening.
          </p>
          <img
            src={`data:image/jpeg;base64,${result.heatmap || result.image}`}
            alt="heatmap"
            className="heatmap-img"
          />
        </>
      );
    }

    if (activeSection === "comparison") {
      return (
        <>
          <h3>Tumor Type Comparison by Model</h3>
          <p className="heat-desc">
            This bar graph compares class probabilities from CNN and Random Forest for each tumor category.
          </p>
          <div className="comparison-chart">
            {Object.entries(classLabels).map(([classKey, label]) => (
              <div className="comparison-row" key={classKey}>
                <div className="comparison-label">{label}</div>
                {Object.entries(modelComparison).map(([modelName, values]) => {
                  const value = values?.[classKey] || 0;
                  const percent = Math.round(value * 100);
                  return (
                    <div className="model-bar-group" key={`${modelName}-${classKey}`}>
                      <span>{modelName}</span>
                      <div className="compare-bar">
                        <div
                          className={modelName === "CNN" ? "cnn-bar" : "rf-bar"}
                          style={{ width: `${percent}%` }}
                        ></div>
                      </div>
                      <b>{percent}%</b>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </>
      );
    }

    return (
      <>
        <h3>Model Performance</h3>
        {bestModel && (
          <p className="best-model">Best Training Model: <b>{bestModel}</b></p>
        )}
        <div className="performance-box">
          {Object.entries(performance).map(([model, acc]) => (
            <div key={model} className="perf-row">
              <div className="perf-label">
                {model}
                <span>{(acc * 100).toFixed(1)}%</span>
              </div>
              <div className="perf-bar">
                <div
                  className={model === bestModel ? "best-bar" : ""}
                  style={{ width: `${acc * 100}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      </>
    );
  };

  return (
    <div className="result-page">
      <div className="result-header">
        <div className="logo">🧠</div>
        <div>
          <h2>BrainScan AI</h2>
          
        </div>
      </div>

      <div className="result-container section-layout">
        <aside className="result-left section-sidebar">
          <h3>Select Model</h3>
          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className="model-dropdown"
          >
            <option value="">-- Choose Model --</option>
            <option value="CNN">CNN</option>
            <option value="RF">Random Forest</option>
          </select>

          <button className="scan-btn full-width" onClick={handlePredict}>
            {loading ? "Predicting..." : "Predict"}
          </button>

          {error && (
            <div className="backend-error">
              <b>Backend error:</b> {error}
              <p>
                Make sure the backend server is running at http://127.0.0.1:8000,
                then try again.
              </p>
            </div>
          )}

          <h3 className="section-menu-title">Analysis Sections</h3>
          {Object.entries(sectionLabels).map(([key, label]) => (
            <button
              key={key}
              className={`section-tab ${activeSection === key ? "active" : ""}`}
              onClick={() => setActiveSection(key)}
              disabled={!result}
            >
              {label}
            </button>
          ))}
        </aside>

        <main className="result-right section-content">
          {renderActiveSection()}
        </main>
      </div>
    </div>
  );
}
