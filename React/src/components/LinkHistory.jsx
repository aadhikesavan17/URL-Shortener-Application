import { useState } from "react";
import { deleteShortUrl } from "../api/urlApi";

export default function LinkHistory({ links, onLinkDeleted }) {
  const [copiedCode, setCopiedCode] = useState(null);
  const [deletingCode, setDeletingCode] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  if (links.length === 0) {
    return (
      <section className="card empty-state">
        <p>No shortened links in this session yet. Create one above to get started.</p>
      </section>
    );
  }

  const handleCopy = async (shortUrl, shortCode) => {
    await navigator.clipboard.writeText(shortUrl);
    setCopiedCode(shortCode);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleDelete = async (shortCode) => {
    setDeleteError(null);
    setDeletingCode(shortCode);
    try {
      await deleteShortUrl(shortCode);
      onLinkDeleted(shortCode);
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setDeletingCode(null);
    }
  };

  return (
    <section className="card">
      <div className="history-header">
        <h2>Recent Links ({links.length})</h2>
        <span className="subtext">Stored in Redis with TTL</span>
      </div>

      {deleteError && <div className="alert alert-error">{deleteError}</div>}

      <div className="link-list">
        {links.map((item) => {
          const isExpired = new Date(item.expiresAt) <= new Date();

          return (
            <div key={item.shortCode} className={`link-item ${isExpired ? "expired" : ""}`}>
              <div className="link-info">
                <div className="link-top">
                  <a
                    href={item.shortUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="short-link"
                  >
                    {item.shortUrl}
                  </a>
                  {isExpired ? (
                    <span className="status-pill status-expired">Expired</span>
                  ) : (
                    <span className="status-pill status-active">Active</span>
                  )}
                </div>

                <p className="original-url" title={item.originalUrl}>
                  {item.originalUrl}
                </p>

                <span className="meta-date">
                  Expires {new Date(item.expiresAt).toLocaleString()}
                </span>
              </div>

              <div className="link-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => handleCopy(item.shortUrl, item.shortCode)}
                >
                  {copiedCode === item.shortCode ? "Copied!" : "Copy"}
                </button>

                <button
                  type="button"
                  className="btn-danger"
                  disabled={deletingCode === item.shortCode}
                  onClick={() => handleDelete(item.shortCode)}
                >
                  {deletingCode === item.shortCode ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}