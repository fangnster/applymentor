import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import Recruiter from "./Recruiter";
function App() {
  const [hash, set] = useState(location.hash);
  const [zh, toggle] = useState(() =>
    (new URLSearchParams(location.search).get("lang") || navigator.language)
      .toLowerCase()
      .startsWith("zh"),
  );
  useEffect(() => {
    const change = () => {
      set(location.hash);
      window.scrollTo(0, 0);
    };
    addEventListener("hashchange", change);
    return () => removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    document.documentElement.lang = zh ? "zh-CN" : "en";
    document.title = zh ? "千里策 · 猎头工作台" : "ApplyMentor · Recruiter";
  }, [zh]);
  return (
    <Recruiter
      t={(a, b) => (zh ? b : a)}
      hash={hash || "#/web-recruit"}
      demo={false}
      web
      zh={zh}
      toggle={() => toggle(!zh)}
      dark={false}
      theme={() => {}}
    />
  );
}
createRoot(document.getElementById("app")!).render(<App />);
