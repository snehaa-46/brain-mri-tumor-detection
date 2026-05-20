export default function PredictionCard({ result }) {
  return (
    <div className="card">
      <h2>Prediction Result</h2>

      <div className="result-box">
        <h3>{result.prediction}</h3>
        <p>Confidence: {(result.confidence * 100).toFixed(2)}%</p>
      </div>

      <div className="prob">
        <p>SVM: {result.comparison.svm}</p>
        <p>Random Forest: {result.comparison.rf}</p>
        <p>Logistic Regression: {result.comparison.lr}</p>
      </div>
    </div>
  );
}