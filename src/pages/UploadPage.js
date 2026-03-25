import React, { useState, useRef } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

const GENRES = ["Fiction","Non-Fiction","Science","History","Philosophy","Biography","Technology","Art","General"];

export default function UploadPage() {
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [form, setForm] = useState({
    title: "", author: "", genre: "Fiction", description: "", isbn: "",
  });

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleFile = (f) => {
    if (!f) return;
    if (f.type !== "application/pdf") { toast.error("Only PDF files allowed"); return; }
    if (f.size > 50 * 1024 * 1024) { toast.error("File too large (max 50MB)"); return; }
    setFile(f);
    if (!form.title) {
      const name = f.name.replace(".pdf", "").replace(/_/g, " ").replace(/-/g, " ");
      setForm((fr) => ({ ...fr, title: name }));
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    handleFile(f);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) { toast.error("Please select a PDF file"); return; }
    if (!form.title.trim()) { toast.error("Title is required"); return; }
    if (!form.author.trim()) { toast.error("Author is required"); return; }

    setUploading(true);
    const fd = new FormData();
    fd.append("pdf", file);
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));

    try {
      await axios.post("/api/books", fd, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (ev) => {
          setProgress(Math.round((ev.loaded / ev.total) * 100));
        },
      });
      toast.success("📚 Book uploaded successfully!");
      navigate("/books");
    } catch (err) {
      toast.error(err.response?.data?.error || "Upload failed");
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const formatSize = (b) => b < 1024*1024 ? `${(b/1024).toFixed(0)} KB` : `${(b/(1024*1024)).toFixed(1)} MB`;

  return (
    <div>
      <div className="page-header">
        <h1>Upload a Book</h1>
        <p>Share a PDF book with the library community</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: "28px", alignItems: "start" }}>
        <form onSubmit={handleSubmit}>
          {/* PDF Drop Zone */}
          <div className="card" style={{ marginBottom: "24px" }}>
            <h3 style={{ fontFamily: "var(--font-display)", color: "var(--gold-light)", marginBottom: "16px", fontSize: "1rem" }}>
              📄 Book File (PDF)
            </h3>

            {!file ? (
              <div
                className={`upload-zone ${dragOver ? "drag-over" : ""}`}
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
              >
                <div className="upload-icon">📥</div>
                <h3>Drop your PDF here</h3>
                <p>or click to browse · Max 50MB</p>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/pdf"
                  style={{ display: "none" }}
                  onChange={(e) => handleFile(e.target.files[0])}
                />
              </div>
            ) : (
              <div style={{
                background: "rgba(201,168,76,0.06)",
                border: "1px solid rgba(201,168,76,0.2)",
                borderRadius: "var(--radius-sm)",
                padding: "20px",
                display: "flex", alignItems: "center", gap: "16px",
              }}>
                <div style={{ fontSize: "2.5rem" }}>📄</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, color: "var(--text-primary)", marginBottom: "4px" }}>
                    {file.name}
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                    {formatSize(file.size)} · PDF
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => { setFile(null); setForm((f) => ({ ...f, title: "" })); }}
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          {/* Book Details */}
          <div className="card">
            <h3 style={{ fontFamily: "var(--font-display)", color: "var(--gold-light)", marginBottom: "20px", fontSize: "1rem" }}>
              📝 Book Details
            </h3>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
              <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                <label className="form-label">Title *</label>
                <input className="form-input" name="title" value={form.title} onChange={handleChange} placeholder="Book title" required />
              </div>

              <div className="form-group">
                <label className="form-label">Author *</label>
                <input className="form-input" name="author" value={form.author} onChange={handleChange} placeholder="Author name" required />
              </div>

              <div className="form-group">
                <label className="form-label">Genre</label>
                <select className="form-select" name="genre" value={form.genre} onChange={handleChange}>
                  {GENRES.map((g) => <option key={g}>{g}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">ISBN (optional)</label>
                <input className="form-input" name="isbn" value={form.isbn} onChange={handleChange} placeholder="978-..." />
              </div>

              <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Brief description about this book..."
                  style={{ minHeight: "120px" }}
                />
              </div>
            </div>

            {uploading && (
              <div style={{ marginBottom: "16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                  <span>Uploading...</span>
                  <span>{progress}%</span>
                </div>
                <div style={{ background: "var(--bg-glass)", borderRadius: "999px", height: "6px", overflow: "hidden" }}>
                  <div style={{
                    background: "linear-gradient(90deg, var(--gold), var(--gold-light))",
                    height: "100%",
                    width: `${progress}%`,
                    borderRadius: "999px",
                    transition: "width 0.3s",
                  }} />
                </div>
              </div>
            )}

            <div style={{ display: "flex", gap: "12px" }}>
              <button type="submit" className="btn btn-primary" disabled={uploading || !file}>
                {uploading ? `⏳ Uploading ${progress}%` : "⬆️ Upload Book"}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => navigate("/books")}>
                Cancel
              </button>
            </div>
          </div>
        </form>

        {/* Tips panel */}
        <div>
          <div className="card" style={{ marginBottom: "20px" }}>
            <h3 style={{ fontFamily: "var(--font-display)", fontSize: "1rem", color: "var(--gold-light)", marginBottom: "16px" }}>
              💡 Upload Guidelines
            </h3>
            {[
              { icon: "📄", title: "PDF Format Only", desc: "Only PDF files are accepted. Max size 50MB." },
              { icon: "📝", title: "Add Details", desc: "Fill in title, author, and description for better discoverability." },
              { icon: "🏷️", title: "Choose Genre", desc: "Select the appropriate genre to help others find your book." },
              { icon: "🌍", title: "Community Sharing", desc: "Your book will be available to all library members." },
            ].map((tip) => (
              <div key={tip.title} style={{ display: "flex", gap: "12px", marginBottom: "14px" }}>
                <span style={{ fontSize: "1.2rem", flexShrink: 0 }}>{tip.icon}</span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: "0.82rem", color: "var(--text-primary)", marginBottom: "2px" }}>{tip.title}</div>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", lineHeight: 1.4 }}>{tip.desc}</div>
                </div>
              </div>
            ))}
          </div>

          <div style={{
            background: "linear-gradient(135deg, rgba(201,168,76,0.08), rgba(201,168,76,0.03))",
            border: "1px solid rgba(201,168,76,0.15)",
            borderRadius: "var(--radius)",
            padding: "20px",
          }}>
            <div style={{ fontSize: "2rem", marginBottom: "10px" }}>📖</div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: "1rem", color: "var(--gold-light)", marginBottom: "6px" }}>
              Share Knowledge
            </div>
            <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", lineHeight: 1.5 }}>
              Every book you share enriches our community. Your contribution makes the library grow stronger.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}