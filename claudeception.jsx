import { useState, useRef, useEffect, useCallback } from "react";

const EFFORTS = ["low", "medium", "high", "max"];
const effortColor = { low: "#6b9", medium: "#5b8def", high: "#c084fc", max: "#f59e0b" };

/* ── Markdown renderer ── */
function MarkdownText({ text }) {
  const lines = text.split("\n");
  const elements = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (line.trim().startsWith("```")) {
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      elements.push(
        <pre key={key++} style={{ background: "#1a1a2e", color: "#e0e0e0", padding: "12px 16px", borderRadius: "8px", fontSize: "13px", fontFamily: "'JetBrains Mono', 'Fira Code', monospace", overflowX: "auto", margin: "8px 0", lineHeight: 1.5 }}>
          <code>{codeLines.join("\n")}</code>
        </pre>
      );
      continue;
    }
    if (line.startsWith("### ")) { elements.push(<h4 key={key++} style={{ margin: "12px 0 4px", fontSize: "14px", fontWeight: 700 }}>{renderInline(line.slice(4))}</h4>); i++; continue; }
    if (line.startsWith("## ")) { elements.push(<h3 key={key++} style={{ margin: "14px 0 4px", fontSize: "15px", fontWeight: 700 }}>{renderInline(line.slice(3))}</h3>); i++; continue; }
    if (line.startsWith("# ")) { elements.push(<h2 key={key++} style={{ margin: "16px 0 4px", fontSize: "17px", fontWeight: 700 }}>{renderInline(line.slice(2))}</h2>); i++; continue; }
    if (/^[\-\*]\s/.test(line.trim())) {
      elements.push(<div key={key++} style={{ display: "flex", gap: "8px", margin: "2px 0", paddingLeft: "8px" }}><span style={{ opacity: 0.4 }}>•</span><span>{renderInline(line.trim().slice(2))}</span></div>);
      i++; continue;
    }
    if (/^\d+\.\s/.test(line.trim())) {
      const match = line.trim().match(/^(\d+)\.\s(.*)/);
      elements.push(<div key={key++} style={{ display: "flex", gap: "8px", margin: "2px 0", paddingLeft: "8px" }}><span style={{ opacity: 0.5, minWidth: "18px" }}>{match[1]}.</span><span>{renderInline(match[2])}</span></div>);
      i++; continue;
    }
    if (line.trim() === "") { elements.push(<div key={key++} style={{ height: "8px" }} />); i++; continue; }
    elements.push(<p key={key++} style={{ margin: "4px 0", lineHeight: 1.6 }}>{renderInline(line)}</p>);
    i++;
  }
  return <>{elements}</>;
}

function renderInline(text) {
  const parts = [];
  let remaining = text;
  let k = 0;
  while (remaining.length > 0) {
    const codeMatch = remaining.match(/^(.*?)`([^`]+)`/);
    const boldMatch = remaining.match(/^(.*?)\*\*([^*]+)\*\*/);
    let firstMatch = null;
    let firstIndex = Infinity;
    if (codeMatch && codeMatch[1].length < firstIndex) { firstMatch = "code"; firstIndex = codeMatch[1].length; }
    if (boldMatch && boldMatch[1].length < firstIndex) { firstMatch = "bold"; firstIndex = boldMatch[1].length; }
    if (firstMatch === "code") {
      if (codeMatch[1]) parts.push(<span key={k++}>{codeMatch[1]}</span>);
      parts.push(<code key={k++} style={{ background: "rgba(128,128,128,0.15)", padding: "1px 5px", borderRadius: "4px", fontSize: "0.9em", fontFamily: "'JetBrains Mono', monospace" }}>{codeMatch[2]}</code>);
      remaining = remaining.slice(codeMatch[0].length);
    } else if (firstMatch === "bold") {
      if (boldMatch[1]) parts.push(<span key={k++}>{boldMatch[1]}</span>);
      parts.push(<strong key={k++}>{boldMatch[2]}</strong>);
      remaining = remaining.slice(boldMatch[0].length);
    } else {
      parts.push(<span key={k++}>{remaining}</span>);
      remaining = "";
    }
  }
  return parts;
}

/* ── Thinking block ── */
function ThinkingBlock({ text, isExpanded, onToggle }) {
  return (
    <div style={{ margin: "6px 0" }}>
      <button onClick={onToggle} style={{ background: "none", border: "1px solid rgba(128,128,128,0.2)", borderRadius: "6px", padding: "4px 10px", fontSize: "12px", color: "rgba(128,128,128,0.7)", cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: "4px" }}>
        <span style={{ transform: isExpanded ? "rotate(90deg)" : "none", transition: "transform 0.15s", display: "inline-block" }}>▶</span>
        Thinking
      </button>
      {isExpanded && (
        <div style={{ marginTop: "6px", padding: "10px 14px", background: "rgba(128,128,128,0.06)", borderRadius: "8px", fontSize: "13px", color: "rgba(128,128,128,0.7)", fontStyle: "italic", lineHeight: 1.5, maxHeight: "300px", overflowY: "auto", whiteSpace: "pre-wrap" }}>
          {text}
        </div>
      )}
    </div>
  );
}

/* ── File attachment pill ── */
function AttachmentPill({ file, onRemove }) {
  const isPdf = file.type === "application/pdf";
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "rgba(255,255,255,0.08)", borderRadius: "8px", padding: "4px 10px", fontSize: "12px", color: "#e0e0e0" }}>
      <span>{isPdf ? "📄" : "🖼"}</span>
      <span style={{ maxWidth: "120px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{file.name}</span>
      <button onClick={onRemove} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.4)", cursor: "pointer", fontSize: "14px", padding: "0 2px", fontFamily: "inherit" }}>×</button>
    </div>
  );
}

/* ── Main component ── */
export default function ClaudeChat() {
  const [models, setModels] = useState([
    { id: "claude-opus-4-6", display_name: "Claude Opus 4.6" },
    { id: "claude-sonnet-4-6", display_name: "Claude Sonnet 4.6" },
    { id: "claude-haiku-4-5-20251001", display_name: "Claude Haiku 4.5" },
  ]);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [model, setModel] = useState("claude-opus-4-6");
  const [effort, setEffort] = useState("max");
  const [webSearch, setWebSearch] = useState(false);
  const [messages, setMessages] = useState([]);
  const [apiMessages, setApiMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [expandedThinking, setExpandedThinking] = useState({});
  const [showSettings, setShowSettings] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const [dragging, setDragging] = useState(false);
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  /* ── Fetch models on mount ── */
  const fetchModels = useCallback(async () => {
    setModelsLoading(true);
    try {
      let allModels = [];
      let afterId = null;
      let hasMore = true;
      while (hasMore) {
        const url = new URL("https://api.anthropic.com/v1/models");
        url.searchParams.set("limit", "100");
        if (afterId) url.searchParams.set("after_id", afterId);
        const res = await fetch(url.toString(), {
          headers: {
            "Content-Type": "application/json",
            "anthropic-version": "2023-06-01",
          },
        });
        const data = await res.json();
        if (data.data) {
          allModels = [...allModels, ...data.data];
          hasMore = data.has_more;
          afterId = data.last_id;
        } else {
          hasMore = false;
        }
      }
      const claudeModels = allModels
        .filter(m => m.id.startsWith("claude-"))
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      if (claudeModels.length > 0) {
        setModels(claudeModels);
        if (!claudeModels.find(m => m.id === model)) {
          setModel(claudeModels[0].id);
        }
      }
    } catch (err) {
      console.log("Using fallback model list:", err);
    }
    setModelsLoading(false);
  }, [model]);

  useEffect(() => {
    fetchModels();
  }, []);

  /* ── File handling ── */
  function processFiles(files) {
    files.forEach(file => {
      const isImage = file.type.startsWith("image/");
      const isPdf = file.type === "application/pdf";
      if (!isImage && !isPdf) {
        setError("Only images and PDFs are supported");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result.split(",")[1];
        setAttachments(prev => [...prev, { file, base64, mediaType: file.type, isImage, isPdf }]);
      };
      reader.readAsDataURL(file);
    });
  }

  function handleFileSelect(e) {
    processFiles(Array.from(e.target.files || []));
    e.target.value = "";
  }

  function removeAttachment(idx) {
    setAttachments(prev => prev.filter((_, i) => i !== idx));
  }

  function handlePaste(e) {
    const files = Array.from(e.clipboardData?.items || [])
      .filter(item => item.kind === "file")
      .map(item => item.getAsFile())
      .filter(Boolean);
    if (files.length > 0) {
      e.preventDefault();
      processFiles(files);
    }
  }

  function handleDragOver(e) { e.preventDefault(); setDragging(true); }
  function handleDragLeave(e) { e.preventDefault(); setDragging(false); }
  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    processFiles(Array.from(e.dataTransfer?.files || []));
  }

  /* ── Send message ── */
  async function sendMessage() {
    if ((!input.trim() && attachments.length === 0) || loading) return;
    const userText = input.trim();
    setInput("");
    setError(null);

    // Reset textarea height
    if (inputRef.current) inputRef.current.style.height = "44px";

    const contentParts = [];
    const displayAttachments = [...attachments];

    for (const att of attachments) {
      if (att.isImage) {
        contentParts.push({ type: "image", source: { type: "base64", media_type: att.mediaType, data: att.base64 } });
      } else if (att.isPdf) {
        contentParts.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: att.base64 } });
      }
    }
    if (userText) contentParts.push({ type: "text", text: userText });
    setAttachments([]);

    const userMsg = {
      role: "user",
      content: userText,
      attachments: displayAttachments.map(a => ({ name: a.file.name, type: a.isImage ? "image" : "pdf" })),
    };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);

    const apiContent = contentParts.length === 1 && contentParts[0].type === "text" ? userText : contentParts;
    const newApiMessages = [...apiMessages, { role: "user", content: apiContent }];

    setLoading(true);
    try {
      const body = {
        model,
        max_tokens: 16000,
        thinking: { type: "adaptive" },
        output_config: { effort },
        messages: newApiMessages,
      };
      if (webSearch) {
        body.tools = [{ type: "web_search_20250305", name: "web_search" }];
      }

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();
      if (data.error) {
        setError(data.error.message || "API error");
        setLoading(false);
        return;
      }

      let thinkingText = "";
      let responseText = "";
      for (const block of data.content || []) {
        if (block.type === "thinking") thinkingText += (thinkingText ? "\n" : "") + block.thinking;
        else if (block.type === "text") responseText += block.text;
      }

      const modelInfo = models.find(m => m.id === model);
      const assistantMsg = {
        role: "assistant",
        content: responseText,
        thinking: thinkingText || null,
        model: modelInfo?.display_name || model,
        effort,
        usage: data.usage,
      };

      setMessages([...newMessages, assistantMsg]);
      setApiMessages([...newApiMessages, { role: "assistant", content: responseText }]);
    } catch (err) {
      setError(err.message || "Failed to reach API");
    }
    setLoading(false);
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  }

  function clearChat() {
    setMessages([]); setApiMessages([]); setError(null); setAttachments([]);
  }

  const currentModelName = models.find(m => m.id === model)?.display_name || model;

  /* ── Chat screen ── */
  return (
    <div
      style={{ height: "100vh", display: "flex", flexDirection: "column", fontFamily: "'DM Sans', -apple-system, sans-serif", background: "linear-gradient(145deg, #0d0d1a 0%, #1a1a2e 50%, #16213e 100%)", color: "#e0e0e0", position: "relative" }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Drag overlay */}
      {dragging && (
        <div style={{ position: "absolute", inset: 0, background: "rgba(245,158,11,0.08)", border: "2px dashed #f59e0b", borderRadius: "12px", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px", fontWeight: 600, color: "#f59e0b", pointerEvents: "none" }}>
          Drop images or PDFs here
        </div>
      )}

      {/* Header */}
      <div style={{ padding: "12px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid rgba(255,255,255,0.06)", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <span style={{ fontSize: "16px", fontWeight: 800, letterSpacing: "-0.3px" }}>
            Claude <span style={{ color: "#f59e0b" }}>Unbound</span>
          </span>
          <span style={{ fontSize: "11px", padding: "2px 8px", borderRadius: "20px", background: `${effortColor[effort]}22`, color: effortColor[effort], fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>
            {effort}
          </span>
          {webSearch && (
            <span style={{ fontSize: "11px", padding: "2px 8px", borderRadius: "20px", background: "rgba(56,189,248,0.12)", color: "#38bdf8", fontWeight: 600 }}>🌐</span>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <button onClick={() => setShowSettings(!showSettings)} style={{ background: showSettings ? "rgba(255,255,255,0.1)" : "none", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", padding: "6px 12px", color: "#e0e0e0", fontSize: "12px", cursor: "pointer", fontFamily: "inherit" }}>
            ⚙ Settings
          </button>
          <button onClick={clearChat} style={{ background: "none", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", padding: "6px 12px", color: "rgba(255,255,255,0.5)", fontSize: "12px", cursor: "pointer", fontFamily: "inherit" }}>
            Clear
          </button>
        </div>
      </div>

      {/* Settings panel */}
      {showSettings && (
        <div style={{ padding: "12px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap", background: "rgba(0,0,0,0.15)", flexShrink: 0 }}>
          {/* Model */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <label style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.8px", opacity: 0.5 }}>Model</label>
            {modelsLoading ? (
              <span style={{ fontSize: "12px", opacity: 0.5 }}>Loading...</span>
            ) : (
              <select value={model} onChange={e => setModel(e.target.value)}
                style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "6px", padding: "5px 10px", color: "#e0e0e0", fontSize: "13px", fontFamily: "inherit", cursor: "pointer", maxWidth: "280px" }}
              >
                {models.map(m => (
                  <option key={m.id} value={m.id}>{m.display_name || m.id}</option>
                ))}
              </select>
            )}
            <button onClick={fetchModels} title="Refresh models"
              style={{ background: "none", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "6px", padding: "4px 8px", color: "rgba(255,255,255,0.5)", fontSize: "12px", cursor: "pointer", fontFamily: "inherit" }}
            >↻</button>
          </div>

          {/* Effort */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <label style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.8px", opacity: 0.5 }}>Effort</label>
            <div style={{ display: "flex", gap: "4px" }}>
              {EFFORTS.map(e => (
                <button key={e} onClick={() => setEffort(e)}
                  style={{
                    padding: "5px 12px", borderRadius: "6px",
                    border: effort === e ? `1px solid ${effortColor[e]}` : "1px solid rgba(255,255,255,0.08)",
                    background: effort === e ? `${effortColor[e]}18` : "transparent",
                    color: effort === e ? effortColor[e] : "rgba(255,255,255,0.5)",
                    fontSize: "12px", fontWeight: effort === e ? 600 : 400,
                    cursor: "pointer", fontFamily: "inherit", textTransform: "capitalize", transition: "all 0.15s",
                  }}
                >{e}</button>
              ))}
            </div>
          </div>

          {/* Web search */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <label style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.8px", opacity: 0.5 }}>Search</label>
            <button onClick={() => setWebSearch(!webSearch)}
              style={{
                padding: "5px 12px", borderRadius: "6px",
                border: webSearch ? "1px solid #38bdf8" : "1px solid rgba(255,255,255,0.08)",
                background: webSearch ? "rgba(56,189,248,0.1)" : "transparent",
                color: webSearch ? "#38bdf8" : "rgba(255,255,255,0.5)",
                fontSize: "12px", fontWeight: webSearch ? 600 : 400,
                cursor: "pointer", fontFamily: "inherit", transition: "all 0.15s",
              }}
            >{webSearch ? "🌐 On" : "Off"}</button>
          </div>
        </div>
      )}

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", padding: "20px" }}>
        {messages.length === 0 && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", opacity: 0.3, fontSize: "14px", textAlign: "center", lineHeight: 1.6 }}>
            <div>
              <div style={{ fontSize: "32px", marginBottom: "12px" }}>⚡</div>
              {currentModelName} at {effort} effort<br />
              <span style={{ fontSize: "12px" }}>Type a message, paste an image, or drop a PDF</span>
            </div>
          </div>
        )}

        {messages.map((msg, idx) => (
          <div key={idx} style={{ marginBottom: "16px", display: "flex", flexDirection: "column", alignItems: msg.role === "user" ? "flex-end" : "flex-start" }}>
            {msg.role === "user" ? (
              <div style={{ maxWidth: "80%" }}>
                {msg.attachments?.length > 0 && (
                  <div style={{ display: "flex", gap: "6px", marginBottom: "6px", flexWrap: "wrap", justifyContent: "flex-end" }}>
                    {msg.attachments.map((a, ai) => (
                      <span key={ai} style={{ fontSize: "11px", padding: "3px 8px", borderRadius: "6px", background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.5)" }}>
                        {a.type === "image" ? "🖼" : "📄"} {a.name}
                      </span>
                    ))}
                  </div>
                )}
                {msg.content && (
                  <div style={{ background: "rgba(255,255,255,0.08)", padding: "10px 16px", borderRadius: "16px 16px 4px 16px", fontSize: "14px", lineHeight: 1.5, whiteSpace: "pre-wrap" }}>
                    {msg.content}
                  </div>
                )}
              </div>
            ) : (
              <div style={{ maxWidth: "90%", width: "100%" }}>
                {msg.thinking && (
                  <ThinkingBlock text={msg.thinking} isExpanded={!!expandedThinking[idx]}
                    onToggle={() => setExpandedThinking(prev => ({ ...prev, [idx]: !prev[idx] }))}
                  />
                )}
                <div style={{ fontSize: "14px", lineHeight: 1.6, padding: "4px 0" }}>
                  <MarkdownText text={msg.content} />
                </div>
                {msg.usage && (
                  <div style={{ fontSize: "11px", opacity: 0.3, marginTop: "6px", display: "flex", gap: "12px", flexWrap: "wrap" }}>
                    <span>{msg.model} · {msg.effort}</span>
                    <span>in: {msg.usage.input_tokens?.toLocaleString()}</span>
                    <span>out: {msg.usage.output_tokens?.toLocaleString()}</span>
                    {msg.usage.cache_read_input_tokens > 0 && <span>cached: {msg.usage.cache_read_input_tokens?.toLocaleString()}</span>}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div style={{ display: "flex", alignItems: "center", gap: "8px", opacity: 0.5, fontSize: "13px", marginBottom: "16px" }}>
            <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: effortColor[effort], animation: "pulse 1.2s infinite" }} />
            Thinking{effort === "max" ? " deeply" : ""}...
            <style>{`@keyframes pulse { 0%, 100% { opacity: 0.3; } 50% { opacity: 1; } }`}</style>
          </div>
        )}

        {error && (
          <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: "10px", padding: "10px 14px", fontSize: "13px", color: "#ef4444", marginBottom: "16px" }}>
            {error}
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Attachments bar */}
      {attachments.length > 0 && (
        <div style={{ padding: "8px 20px", borderTop: "1px solid rgba(255,255,255,0.06)", display: "flex", gap: "8px", flexWrap: "wrap", flexShrink: 0 }}>
          {attachments.map((att, i) => (
            <AttachmentPill key={i} file={att.file} onRemove={() => removeAttachment(i)} />
          ))}
        </div>
      )}

      {/* Input */}
      <div style={{ padding: "16px 20px", borderTop: "1px solid rgba(255,255,255,0.06)", flexShrink: 0 }}>
        <div style={{ display: "flex", gap: "10px", alignItems: "flex-end" }}>
          <button onClick={() => fileInputRef.current?.click()} title="Attach image or PDF"
            style={{ padding: "12px", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px", color: "rgba(255,255,255,0.5)", fontSize: "16px", cursor: "pointer", fontFamily: "inherit", lineHeight: 1, flexShrink: 0 }}
          >📎</button>
          <input ref={fileInputRef} type="file" accept="image/*,.pdf" multiple onChange={handleFileSelect} style={{ display: "none" }} />

          <textarea ref={inputRef} value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder="Message Claude... (paste images or drop files)"
            rows={1}
            style={{ flex: 1, padding: "12px 16px", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px", color: "#e0e0e0", fontSize: "14px", fontFamily: "inherit", outline: "none", resize: "none", minHeight: "44px", maxHeight: "120px", lineHeight: 1.5 }}
            onInput={e => { e.target.style.height = "44px"; e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px"; }}
          />

          <button onClick={sendMessage}
            disabled={(!input.trim() && attachments.length === 0) || loading}
            style={{
              padding: "12px 20px",
              background: (input.trim() || attachments.length > 0) && !loading ? "#f59e0b" : "rgba(255,255,255,0.05)",
              color: (input.trim() || attachments.length > 0) && !loading ? "#0d0d1a" : "rgba(255,255,255,0.2)",
              border: "none", borderRadius: "12px", fontSize: "14px", fontWeight: 700,
              cursor: (input.trim() || attachments.length > 0) && !loading ? "pointer" : "not-allowed",
              transition: "all 0.15s", fontFamily: "inherit", whiteSpace: "nowrap", flexShrink: 0,
            }}
          >Send</button>
        </div>
      </div>
    </div>
  );
}
