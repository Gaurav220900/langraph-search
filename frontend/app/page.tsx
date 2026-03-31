"use client";

import { useState } from "react";
import axios from "axios";

// 🧠 Types
type Message = {
  role: "user" | "ai";
  text: string;
};

export default function Home() {
  const [query, setQuery] = useState<string>("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const handleAsk = async () => {
  if (!query.trim()) return;

  const userMessage: Message = { role: "user", text: query };
  setMessages((prev) => [...prev, userMessage]);

  setLoading(true);

  try {
    const res = await fetch("http://localhost:5000/ask-stream", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query }),
    });

    const reader = res.body?.getReader();
    const decoder = new TextDecoder();

    let aiText = "";

    setMessages((prev) => [...prev, { role: "ai", text: "" }]);

    while (true) {
      const { done, value } = await reader!.read();
      if (done) break;

      const chunk = decoder.decode(value);
      aiText += chunk;

      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          role: "ai",
          text: aiText,
        };
        return updated;
      });
    }
  } catch (err) {
    console.error(err);
  }

  setLoading(false);
  setQuery("");
};

  return (
    <main style={{ padding: "20px", maxWidth: "700px", margin: "0 auto" }}>
      <h1 style={{ marginBottom: "20px" }}>🧠 Research Agent</h1>

      {/* Chat Messages */}
      <div style={{ marginBottom: "20px" }}>
        {messages.map((msg, index) => (
          <div
            key={index}
            style={{
              marginBottom: "10px",
              padding: "10px",
              borderRadius: "8px",
              backgroundColor: msg.role === "user" ? "#e3f2fd" : "#f1f1f1",
            }}
          >
            <strong>{msg.role === "user" ? "You" : "AI"}:</strong>{" "}
            {msg.text}
          </div>
        ))}
      </div>

      {/* Loader */}
      {loading && <p>Thinking...</p>}

      {/* Input */}
      <div style={{ display: "flex", gap: "10px" }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask something..."
          style={{
            flex: 1,
            padding: "10px",
            borderRadius: "6px",
            border: "1px solid #ccc",
          }}
        />

        <button
          onClick={handleAsk}
          style={{
            padding: "10px 16px",
            borderRadius: "6px",
            backgroundColor: "#0070f3",
            color: "white",
            border: "none",
            cursor: "pointer",
          }}
        >
          Ask
        </button>
      </div>
    </main>
  );
}