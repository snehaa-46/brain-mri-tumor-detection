export default function ModelComparison({ result }) {
  return (
    <div className="card">
      <h2>Model Comparison</h2>

      <div className="grid-3">
        <div className="mini-card">CNN<br />{result.prediction}</div>
        <div className="mini-card">SVM<br />{result.comparison.svm}</div>
        <div className="mini-card">RF<br />{result.comparison.rf}</div>
        <div className="mini-card">LR<br />{result.comparison.lr}</div>
      </div>
    </div>
  );
}