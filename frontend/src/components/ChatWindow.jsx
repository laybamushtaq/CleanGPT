import { useEffect, useRef } from "react";
import MessageBubble from "./MessageBubble";
import { Droplets } from "lucide-react";

const EmptyState = () => (
  <div className="empty-state">
    <div className="empty-orb">
      <div className="empty-orb">
  <Droplets size={48} strokeWidth={1.2} />
    </div>
    </div>
    <h2 className="empty-title">Welcome to CleanGPT</h2>
    <p className="empty-subtitle">
      Your queries are routed to the most efficient AI — saving water and energy with every message.
    </p>
    <div className="empty-chips">
      <button className="chip">♻️ How does sustainable AI work?</button>
      <button className="chip">🌊 Tips for reducing carbon footprint</button>
      <button className="chip">⚡ Explain renewable energy storage</button>
    </div>
  </div>
);

export default function ChatWindow({ messages = [] }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <main className="chat-window">
      {messages.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="messages-container">
          {messages.map((msg, i) => (
            <MessageBubble key={i} {...msg} />
          ))}
          <div ref={bottomRef} />
        </div>
      )}
    </main>
  );
}