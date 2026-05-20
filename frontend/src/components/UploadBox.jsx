export default function UploadBox({ setFile }) {
  return (
    <div className="card upload-card">
      <h2>Upload MRI Scan</h2>
      <p>Drag & drop or click to upload</p>

      <input
        type="file"
        accept="image/*"
        onChange={(e) => setFile(e.target.files[0])}
      />
    </div>
  );
}