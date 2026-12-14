import { useEffect, useState } from "react";
import ShortenForm from "./components/ShortenForm";
import LinkHistory from "./components/LinkHistory";
import "./App.css";

const STORAGE_KEY = "url_shortener_history_v1";

export default function App() {
  const [links, setLinks] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(links));
  }, [links]);

  const handleLinkCreated = (newLink) => {
    setLinks((prev) => [
      newLink,
      ...prev.filter((item) => item.shortCode !== newLink.shortCode),
    ]);
  };

  const handleLinkDeleted = (shortCode) => {
    setLinks((prev) => prev.filter((item) => item.shortCode !== shortCode));
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="logo-pill">Redis + Base62</div>
        <h1>URL Shortener</h1>
        <p>Sub-10ms redirects backed by Redis TTL &amp; distributed rate limiting</p>
      </header>

      <main className="main-content">
        <ShortenForm onLinkCreated={handleLinkCreated} />
        <LinkHistory links={links} onLinkDeleted={handleLinkDeleted} />
      </main>
    </div>
  );
}