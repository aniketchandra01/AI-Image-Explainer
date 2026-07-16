import { useCallback, useRef, useState } from "react";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

function formatBytes(bytes) {
  if (!bytes) return "0 KB";
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export default function App() {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [dimensions, setDimensions] = useState(null);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [explanation, setExplanation] = useState(null);
  const [frameCount, setFrameCount] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef(null);

  const loadFile = useCallback((selected) => {
    if (!selected) return;
    setError(null);
    setExplanation(null);
    setFile(selected);

    const url = URL.createObjectURL(selected);
    setPreviewUrl(url);

    const img = new Image();
    img.onload = () => setDimensions({ w: img.naturalWidth, h: img.naturalHeight });
    img.src = url;
  }, []);

  const handleInputChange = (e) => {
    loadFile(e.target.files?.[0] ?? null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    loadFile(e.dataTransfer.files?.[0] ?? null);
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setExplanation(null);

    const formData = new FormData();
    formData.append("image", file);
    if (prompt.trim()) formData.append("prompt", prompt.trim());

    try {
      const res = await fetch(`${API_URL}/api/explain`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Something went wrong.");
      }
      setExplanation(data.explanation);
      setFrameCount((n) => n + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setFile(null);
    setPreviewUrl(null);
    setDimensions(null);
    setExplanation(null);
    setError(null);
    setPrompt("");
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">◎</span>
          <div>
            <h1>Aperture</h1>
            <p>AI Image Explainer</p>
          </div>
        </div>
        <div className="readout">
          <span>FRAME {String(frameCount).padStart(3, "0")}</span>
          <span className="divider">·</span>
          <span>{file ? file.name : "NO FILE LOADED"}</span>
          <span className="divider">·</span>
          <span>{dimensions ? `${dimensions.w}×${dimensions.h}` : "—"}</span>
          <span className="divider">·</span>
          <span>{file ? formatBytes(file.size) : "0 KB"}</span>
        </div>
      </header>

      <main>
        <section
          className={`viewfinder ${isDragging ? "dragging" : ""} ${loading ? "focusing" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => !previewUrl && inputRef.current?.click()}
        >
          <span className="corner corner-tl" />
          <span className="corner corner-tr" />
          <span className="corner corner-bl" />
          <span className="corner corner-br" />

          {previewUrl ? (
            <img src={previewUrl} alt="Selected upload preview" className="preview-img" />
          ) : (
            <div className="empty-state">
              <span className="crosshair">+</span>
              <p>Drop a photo here, or click to focus</p>
              <p className="hint">JPEG · PNG · GIF · WEBP — up to 5 MB</p>
            </div>
          )}

          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            onChange={handleInputChange}
            hidden
          />
        </section>

        <section className="controls">
          <label className="prompt-label" htmlFor="prompt">
            ASK (OPTIONAL)
          </label>
          <input
            id="prompt"
            type="text"
            placeholder="e.g. What breed is this dog?"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />

          <div className="button-row">
            <button
              className="btn-primary"
              onClick={handleAnalyze}
              disabled={!file || loading}
            >
              {loading ? "Analyzing…" : "Analyze image"}
            </button>
            {file && (
              <button className="btn-ghost" onClick={reset} disabled={loading}>
                Clear
              </button>
            )}
            {previewUrl && !loading && (
              <button className="btn-ghost" onClick={() => inputRef.current?.click()}>
                Replace photo
              </button>
            )}
          </div>
        </section>

        {error && (
          <section className="error-panel">
            <strong>Couldn't analyze that image.</strong>
            <span>{error}</span>
          </section>
        )}

        {explanation && (
          <section className="result-panel">
            <div className="result-tab">FRAME {String(frameCount).padStart(3, "0")} · READOUT</div>
            <p>{explanation}</p>
          </section>
        )}
      </main>

      <footer>
        <span>Built with React · Flask · Gemini</span>
      </footer>
    </div>
  );
}
