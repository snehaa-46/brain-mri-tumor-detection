import numpy as np
import joblib
from tensorflow.keras.models import load_model
import base64
import cv2
import json
import os

# ---------------- CONFIG ----------------
CLASSES = ["Glioma", "Meningioma", "Pituitary", "Healthy"]

MODEL_DIR = "app/models"

CNN_PATH = os.path.join(MODEL_DIR, "cnn_model.h5")
RF_PATH = os.path.join(MODEL_DIR, "rf.pkl")
SCALER_PATH = os.path.join(MODEL_DIR, "scaler.pkl")
PCA_PATH = os.path.join(MODEL_DIR, "pca.pkl")
PERFORMANCE_PATH = os.path.join(MODEL_DIR, "performance.json")

# ---------------- LOAD ----------------
cnn_model = load_model(CNN_PATH)

rf_model = joblib.load(RF_PATH)

scaler = joblib.load(SCALER_PATH)
pca = joblib.load(PCA_PATH)

performance_data = {}
if os.path.exists(PERFORMANCE_PATH):
    with open(PERFORMANCE_PATH, "r") as f:
        performance_data = json.load(f)

# ---------------- PREPROCESS ----------------
def preprocess_image(image):
    img = image[0]

    if img.max() <= 1:
        img = (img * 255).astype("uint8")

    img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    img = cv2.resize(img, (128, 128))

    return img

# ---------------- ML FEATURE PIPELINE ----------------
def extract_ml_features(img):
    img = img / 255.0
    flat = img.reshape(1, -1)

    flat = scaler.transform(flat)
    flat = pca.transform(flat)

    return flat

# ---------------- CNN INPUT ----------------
def prepare_cnn_input(img):
    img = img / 255.0
    return np.expand_dims(img, axis=0)

# ---------------- IMAGE ENCODE ----------------
def encode_image(img):
    _, buffer = cv2.imencode(".jpg", img)
    return base64.b64encode(buffer).decode("utf-8")

def create_heatmap_overlay(img):
    try:
        gray = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)
        blurred = cv2.GaussianBlur(gray, (17, 17), 0)
        normalized = cv2.normalize(blurred, None, 0, 255, cv2.NORM_MINMAX)
        heatmap = cv2.applyColorMap(normalized.astype("uint8"), cv2.COLORMAP_JET)
        heatmap = cv2.cvtColor(heatmap, cv2.COLOR_BGR2RGB)
        return cv2.addWeighted(img, 0.62, heatmap, 0.38, 0)
    except Exception:
        return img

def confidence_band(confidence):
    if confidence >= 0.85:
        return "High"
    if confidence >= 0.65:
        return "Moderate"
    return "Low"

def build_risk_assessment(prediction, confidence):
    band = confidence_band(confidence)
    if prediction == "Healthy":
        return {
            "level": "Low",
            "summary": "The uploaded MRI is predicted as healthy by the selected model.",
            "next_steps": [
                "Use this result only for educational or screening support.",
                "Consult a qualified medical professional if symptoms are present.",
                "Keep previous MRI records for comparison when available."
            ],
        }

    urgency = "High" if confidence >= 0.8 else "Moderate"
    return {
        "level": urgency,
        "summary": f"The model detected signs consistent with {prediction} with {band.lower()} confidence.",
        "next_steps": [
            "Consult a neurologist or radiologist for clinical confirmation.",
            "Do not make treatment decisions from this software alone.",
            "Use the highlighted image and probability scores as supporting information only."
        ],
    }

def build_report(model_name, prediction, confidence, probabilities, risk_assessment):
    probability_lines = [
        f"{label.title()}: {round(value * 100, 2)}%"
        for label, value in probabilities.items()
    ]
    return {
        "title": "Brain Tumor Prediction Report",
        "model_used": model_name,
        "prediction": prediction,
        "confidence_percent": round(confidence * 100, 2),
        "confidence_band": confidence_band(confidence),
        "risk_level": risk_assessment["level"],
        "summary": risk_assessment["summary"],
        "probability_breakdown": probability_lines,
        "medical_disclaimer": "This result is for educational and research purposes only. It is not a medical diagnosis.",
    }

def probs_to_dict(probs):
    return {
        "glioma": float(probs[0]),
        "meningioma": float(probs[1]),
        "pituitary": float(probs[2]),
        "healthy": float(probs[3]),
    }

def compare_model_probabilities(img):
    comparison = {}

    try:
        cnn_input = prepare_cnn_input(img)
        comparison["CNN"] = probs_to_dict(cnn_model.predict(cnn_input, verbose=0)[0])
    except Exception as exc:
        comparison["CNN"] = {"error": str(exc)}

    try:
        features = extract_ml_features(img)
        comparison["Random Forest"] = probs_to_dict(rf_model.predict_proba(features)[0])
    except Exception as exc:
        comparison["Random Forest"] = {"error": str(exc)}

    return comparison

# ---------------- MAIN ----------------
def predict_model(image, model_name):
    try:
        img = preprocess_image(image)

        # ---------------- CNN ----------------
        if model_name == "CNN":
            cnn_input = prepare_cnn_input(img)
            probs = cnn_model.predict(cnn_input, verbose=0)[0]

        # ---------------- RF ----------------
        elif model_name == "RF":
            features = extract_ml_features(img)
            probs = rf_model.predict_proba(features)[0]

    

        else:
            return {"error": "Invalid model"}

        # ---------------- RESULT ----------------
        class_id = int(np.argmax(probs))
        confidence = float(np.max(probs))

        probabilities = probs_to_dict(probs)
        risk_assessment = build_risk_assessment(CLASSES[class_id], confidence)
        report = build_report(
            model_name,
            CLASSES[class_id],
            confidence,
            probabilities,
            risk_assessment
        )

        return {
            "model": model_name,
            "prediction": CLASSES[class_id],
            "confidence": confidence,
            "probabilities": probabilities,
            "image": encode_image(img),
            "heatmap": encode_image(create_heatmap_overlay(img)),
            "model_probability_comparison": compare_model_probabilities(img),
            "risk_assessment": risk_assessment,
            "report": report,
            "performance": performance_data
        }

    except Exception as e:
        return {"error": str(e)}
