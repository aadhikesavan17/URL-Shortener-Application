import { useState } from "react";
import { createShortUrl } from "../api/urlApi";

export default function ShortenForm({ onLinkCreated }) {
  const [originalUrl, setOriginalUrl] = useState("");
  const [customAlias, setCustomAlias] = useState("");
  const [expiresInDays, setExpiresInDays] = useState(30);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [latestResult, setLatestResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setCopied(false);

    if (!originalUrl.trim()) {
      setError("Please enter a valid URL starting with http:// or https://");
      return;
    }

    setLoading(true);
    try {
      const data = await createShortUrl({
        originalUrl,
        customAlias,
        expiresInDays,
      });

      setLatestResult(data);
      onLinkCreated(data);
      setOriginalUrl("");
      setCustomAlias("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Clipboard access denied. Copy the link manually.");
    }
  };

  return (
    <section className="card">
      <form onSubmit={handleSubmit} className="shorten-form">
        <div className="form-group">
          <label htmlFor="originalUrl">Destination Long URL</label>
          <input
            id="originalUrl"
            type="url"
            placeholder="https://example.com/very/long/article-url"
            value={originalUrl}
            onChange={(e) => setOriginalUrl(e.target.value)}
            required
            disabled={loading}
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="customAlias">
              Custom Alias <span className="optional">(optional)</span>
            </label>
            <div className="prefix-input">
              <span className="prefix">localhost:8002/</span>
              <input
                id="customAlias"
                type="text"
                placeholder="my-link"
                value={customAlias}
                onChange={(e) => setCustomAlias(e.target.value)}
                pattern="[A-Za-z0-9_-]*"
                title="Letters, numbers, hyphens, and underscores only"
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-group expiry-group">
            <label htmlFor="expiresInDays">Expires In</label>
            <select
              id="expiresInDays"
              value={expiresInDays}
              onChange={(e) => setExpiresInDays(Number(e.target.value))}
              disabled={loading}
            >
              <option value={1}>1 Day</option>
              <option value={7}>7 Days</option>
              <option value={30}>30 Days (Default)</option>
              <option value={90}>90 Days</option>
              <option value={365}>1 Year</option>
            </select>
          </div>
        </div>

        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? "Shortening..." : "Shorten URL"}
        </button>
      </form>

      {error && (
        <div className="alert alert-error" role="alert">
          <strong>Error:</strong> {error}
        </div>
      )}

      {latestResult && (
        <div className="alert alert-success">
          <div className="result-header">
            <span className="badge">Ready</span>
            <span className="expiry-text">
              Expires: {new Date(latestResult.expiresAt).toLocaleString()}
            </span>
          </div>
          <div className="result-box">
            <a
              href={latestResult.shortUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="short-link"
            >
              {latestResult.shortUrl}
            </a>
            <button
              type="button"
              className="btn-copy"
              onClick={() => handleCopy(latestResult.shortUrl)}
            >
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}