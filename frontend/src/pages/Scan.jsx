import React, { useState } from "react";
import "../styles/scan.css";
import { useNavigate } from "react-router-dom";

export default function Scan() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const navigate = useNavigate();

  // 📁 HANDLE FILE UPLOAD
  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (!selected) return;

    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  };

  // 🚀 START ANALYSIS → GO TO RESULT PAGE
  const handleStart = () => {
    if (!file) {
      alert("Upload image first");
      return;
    }

    const reader = new FileReader();

    reader.onloadend = () => {
      navigate("/result", {
        state: {
          image: reader.result.split(",")[1], // base64 image
        },
      });
    };

    reader.readAsDataURL(file);
  };

  return (
    <div className="scan-page">

      {/* HEADER */}
      <div className="scan-header">
        <div className="logo">🧠</div>
        <div>
          <h2>BrainScan AI</h2>
          <p>Advanced Brain Tumor Detection & Analysis</p>
        </div>
      </div>

      {/* MAIN */}
      <div className="scan-container">

        <div className="upload-box">

          {!preview ? (
            <>
              <div className="upload-icon">⬆</div>

              <h3>Upload MRI Scan</h3>

              <p className="upload-text">
                Drag & drop your MRI image or click to browse
              </p>

              <p className="formats">
                Supports: JPEG, PNG, DICOM formats
              </p>

              <input
                type="file"
                onChange={handleFileChange}
              />
            </>
          ) : (
            <>
              <img
                src={preview}
                alt="preview"
                className="preview-img"
              />

              <p className="file-name">{file.name}</p>

              {/* 🚀 START BUTTON (NEW FLOW) */}
              <button
                className="scan-btn"
                onClick={handleStart}
              >
                Start Analysis
              </button>
            </>
          )}

        </div>

        {/* WARNING */}
        <div className="warning-box">
          ⚠ This tool is for educational and research purposes only.
          Always consult a qualified medical professional.
        </div>

      </div>
    </div>
  );
}