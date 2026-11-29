import { MessageSquare, Plus, Droplets, Trash2, LogOut } from "lucide-react";

export default function Sidebar({ chats = [], activeChatId, onSelectChat, onNewChat, onDeleteChat, onLogout, stats = { waterLiters: 0 } }) {
  const formatTime = (ts) => {
    if (!ts) return "";
    const diff = Date.now() - ts;
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="logo">
          <div className="logo-icon">
            <Droplets size={16} />
          </div>
          <span className="logo-text">CleanGPT</span>
        </div>
        <button className="new-chat-btn" onClick={onNewChat}>
          <Plus size={15} />
          <span>New chat</span>
        </button>
      </div>

      <div className="chat-list-section">
        <p className="section-label">Recent</p>
        <ul className="chat-list">
          {chats.length === 0 && (
            <li style={{ padding: "8px 10px", fontSize: "12px", color: "var(--text-muted)" }}>
              No chats yet
            </li>
          )}
          {chats.map((chat) => (
            <li key={chat.chatId} style={{ position: "relative" }}>
              <button
                className={`chat-item ${activeChatId === chat.chatId ? "active" : ""}`}
                onClick={() => onSelectChat?.(chat.chatId)}
              >
                <MessageSquare size={13} className="chat-icon" />
                <div className="chat-item-content">
                  <span className="chat-name">{chat.chatName}</span>
                  <span className="chat-time">{formatTime(chat.createdAt)}</span>
                </div>
              </button>
              <span
                className="chat-delete"
                onClick={(e) => { e.stopPropagation(); onDeleteChat?.(chat.chatId); }}
                style={{ position: "absolute", right: "8px", top: "50%", transform: "translateY(-50%)", cursor: "pointer" }}
              >
                <Trash2 size={12} />
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="impact-panel">
        <p className="impact-title">Lifetime Impact</p>
        <div className="impact-grid" style={{ gridTemplateColumns: "1fr" }}>
          <div className="impact-card water">
            <div className="impact-icon-wrap">
              <Droplets size={16} />
            </div>
            <div className="impact-data">
              <span className="impact-value">{stats.waterLiters.toFixed(2)} L</span>
              <span className="impact-label">water saved</span>
            </div>
          </div>
        </div>
        <div className="impact-bar-wrap">
          <div className="impact-bar">
            <div className="impact-bar-fill" style={{ width: `${Math.min(stats.waterLiters * 20, 100)}%` }} />
          </div>
          <p className="impact-hint">Keep chatting to grow your impact</p>
        </div>
      </div>

      {onLogout && (
        <button
          className="logout-btn"
          onClick={onLogout}
          title="Sign out"
        >
          <LogOut size={14} />
          <span>Sign out</span>
        </button>
      )}
    </aside>
  );
}