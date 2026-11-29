import { useMemo } from "react";
import { Droplets, Bot, User } from "lucide-react";

// Maps category → display emoji+label and color class
const CATEGORY_STYLE = {
    simple: { emoji: "⚡", label: "Simple", cls: "cat-simple" },
    explanation: { emoji: "📖", label: "Explanation", cls: "cat-explanation" },
    coding: { emoji: "💻", label: "Coding", cls: "cat-coding" },
    reasoning: { emoji: "🧠", label: "Reasoning", cls: "cat-reasoning" },
};

function StreamingBubble({ content }) {
    const tokens = useMemo(() => {
        const parts = [];
        let current = "";
        for (let i = 0; i < content.length; i++) {
            const ch = content[i];
            if (ch === " " || ch === "\n") {
                if (current) { parts.push({ type: "word", text: current, key: parts.length }); current = ""; }
                parts.push({ type: "space", text: ch, key: parts.length });
            } else {
                current += ch;
            }
        }
        if (current) parts.push({ type: "word", text: current, key: parts.length });
        return parts;
    }, [content]);

    return (
        <>
            {tokens.map((t) =>
                t.type === "word" ? (
                    <span key={t.key} className="fade-word">{t.text}</span>
                ) : t.text === "\n" ? (
                    <br key={t.key} />
                ) : (
                    <span key={t.key}> </span>
                )
            )}
            <span className="cursor-blink">▋</span>
        </>
    );
}

function shortModelName(modelId) {
    if (!modelId) return null;
    // e.g. "mistralai/codestral-latest" → "Codestral"
    const base = modelId.split("/").pop() || modelId;
    return base.replace(/-latest$/i, "").replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

export default function MessageBubble({ role, content, modelUsed, waterSavedLiters, taskCategory, isStreaming }) {
    const isUser = role === "user";
    const catStyle = CATEGORY_STYLE[taskCategory] || null;
const modelShort =
  taskCategory === "simple"
    ? "liquid/lfm2-8b-a1b"
    : shortModelName(modelUsed);
    return (
        <div className={`message-row ${isUser ? "user" : "assistant"}`}>
            <div className="message-avatar">
                {isUser ? <User size={14} /> : <Bot size={14} />}
            </div>
            <div className="message-body">
                <div className={`message-bubble${isStreaming ? " streaming" : ""}`}>
                    {isStreaming ? (
                        <p style={{ margin: 0, lineHeight: 1.65 }}>
                            {content ? <StreamingBubble content={content} /> : <span className="cursor-blink">▋</span>}
                        </p>
                    ) : (
                        <p style={{ whiteSpace: "pre-wrap" }}>{content}</p>
                    )}
                </div>

                {!isUser && !isStreaming && modelUsed && (
                    <div className="message-meta">
                        {/* Task category chip */}
                        {catStyle && (
                            <span className={`category-badge ${catStyle.cls}`}>
                                {catStyle.emoji} {catStyle.label}
                            </span>
                        )}

                        {/* Model name */}
                        {modelShort && (
                            <span className="model-badge">{modelShort}</span>
                        )}

                        {/* Water saved vs GPT-5 */}
                        {waterSavedLiters > 0 && (
                            <span className="saved-badge water">
                                <Droplets size={10} />
                                {waterSavedLiters >= 1
                                    ? `${waterSavedLiters.toFixed(2)}L`
                                    : `${(waterSavedLiters * 1000).toFixed(1)}ml`} vs GPT-5
                            </span>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}