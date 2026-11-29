import { useState, useRef } from "react";
import { Send, Loader2 } from "lucide-react";

export default function InputArea({ onSend, isLoading }) {
  const [value, setValue] = useState("");
  const textareaRef = useRef(null);

  const handleSend = () => {
    if (!value.trim() || isLoading) return;
    onSend?.(value.trim());
    setValue("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = (e) => {
    setValue(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 160) + "px";
  };

  return (
    <div className="input-area">
      <div className={`input-container ${value.trim() ? "has-content" : ""}`}>
     <textarea
        ref={textareaRef}
        className="message-input"
        placeholder="Ask something..."
        value={value}
        onChange={handleInput}
        onKeyDown={handleKeyDown}
        rows={1}
        disabled={isLoading}
        style={{ textAlign: value ? "left" : "center" }}
    />
        <button
          className={`send-btn ${value.trim() && !isLoading ? "active" : ""}`}
          onClick={handleSend}
          disabled={!value.trim() || isLoading}
          aria-label="Send message"
        >
          {isLoading ? (
            <Loader2 size={16} className="spin" />
          ) : (
            <Send size={16} />
          )}
        </button>
      </div>
    </div>
  );
}