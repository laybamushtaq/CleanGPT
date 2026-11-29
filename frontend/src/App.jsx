import { useState, useEffect, useCallback, useRef } from "react";
import ChatWindow from "./components/ChatWindow.jsx";
import InputArea from "./components/InputArea.jsx";
import Sidebar from "./components/Sidebar.jsx";
import AuthPage from "./AuthPage.jsx";
import "./Auth.css";
import {
  fetchChats,
  createChat,
  fetchMessages,
  deleteChat,
  streamMessage,
  fetchUserStats,
} from "./api.js";

// How many characters to release per tick, and the tick interval (ms).
// 2 chars / 18ms ≈ 111 chars/sec — smooth ChatGPT-like pace.
const DRAIN_CHARS = 2;
const DRAIN_MS    = 18;

export default function App() {
  const [user, setUser] = useState(() => {
    const userId = localStorage.getItem("userId");
    const token  = localStorage.getItem("token");
    return userId && token ? { userId, userName: localStorage.getItem("userName") } : null;
  });

  const [chats,        setChats]       = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [messages,     setMessages]    = useState([]);
  const [isLoading,    setIsLoading]   = useState(false);
  const [stats,        setStats]       = useState({ waterLiters: 0 });

  // ── Drain-queue refs (stable across renders) ───────────────────────────────
  const queueRef      = useRef("");    // buffered text not yet shown on screen
  const streamIdRef   = useRef(null);  // messageId of the in-progress bubble
  const streamDoneRef = useRef(false); // true once the SSE stream has fully ended
  const pendingMsgRef = useRef(null);  // final aiMsg from onDone, held until queue drains
  const drainTimer    = useRef(null);  // setInterval handle

  const stopDrain = () => {
    clearInterval(drainTimer.current);
    drainTimer.current = null;
  };

  const startDrain = (streamId, onFinalize) => {
    streamIdRef.current   = streamId;
    queueRef.current      = "";
    streamDoneRef.current = false;
    pendingMsgRef.current = null;
    stopDrain();

    drainTimer.current = setInterval(() => {
      if (queueRef.current.length > 0) {
        // Release a small slice of characters to the visible bubble
        const chars = queueRef.current.slice(0, DRAIN_CHARS);
        queueRef.current = queueRef.current.slice(DRAIN_CHARS);
        setMessages((prev) =>
          prev.map((m) =>
            m.messageId === streamIdRef.current
              ? { ...m, content: m.content + chars }
              : m
          )
        );
      } else if (streamDoneRef.current && pendingMsgRef.current) {
        // Queue empty + stream finished → finalize
        stopDrain();
        onFinalize(pendingMsgRef.current);
      }
    }, DRAIN_MS);
  };
  // ──────────────────────────────────────────────────────────────────────────

  const loadUserData = useCallback(async () => {
    if (!user) return;
    try {
      const [loadedChats, userStats] = await Promise.all([fetchChats(), fetchUserStats()]);
      setChats(loadedChats);
      setStats({ waterLiters: userStats.lifetimeLitersSaved });
    } catch (err) {
      console.error("Failed to load user data:", err);
    }
  }, [user]);

  useEffect(() => { loadUserData(); }, [loadUserData]);

  // Clean up drain timer on unmount
  useEffect(() => () => stopDrain(), []);

  const handleAuthSuccess = (userData) => setUser(userData);

  const handleLogout = () => {
    stopDrain();
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
    localStorage.removeItem("userName");
    setUser(null);
    setChats([]);
    setMessages([]);
    setActiveChatId(null);
    setStats({ waterLiters: 0 });
  };

  const handleNewChat = () => {
    setActiveChatId(null);
    setMessages([]);
  };

  const handleDeleteChat = async (chatId) => {
    try {
      await deleteChat(chatId);
      setChats((prev) => prev.filter((c) => c.chatId !== chatId));
      if (activeChatId === chatId) { setActiveChatId(null); setMessages([]); }
    } catch (err) {
      console.error("Failed to delete chat:", err);
    }
  };

  const handleSelectChat = async (chatId) => {
    setActiveChatId(chatId);
    setMessages([]);
    try {
      const msgs = await fetchMessages(chatId);
      setMessages(msgs);
    } catch (err) {
      console.error("Failed to fetch messages:", err);
    }
  };

  const handleSend = async (text) => {
    setIsLoading(true);
    const STREAM_ID     = "__streaming__";
    const OPTIMISTIC_ID = "__optimistic__";
    let chatId = activeChatId;
    const isNewChat = !chatId;

    try {
      if (isNewChat) {
        const { chat, userMessage } = await createChat(text);
        chatId = chat.chatId;
        setChats((prev) => [chat, ...prev]);
        setActiveChatId(chatId);
        setMessages([
          userMessage,
          { role: "assistant", content: "", messageId: STREAM_ID, isStreaming: true },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          { role: "user",      content: text, messageId: OPTIMISTIC_ID },
          { role: "assistant", content: "",   messageId: STREAM_ID, isStreaming: true },
        ]);
      }

      // Start the drain loop — onFinalize fires once queue is empty after stream ends
      startDrain(STREAM_ID, (aiMsg) => {
        setMessages((prev) =>
          prev.map((m) => (m.messageId === STREAM_ID ? { ...aiMsg, isStreaming: false } : m))
        );
        if (aiMsg.waterSavedLiters) {
          setStats((s) => ({ waterLiters: +(s.waterLiters + aiMsg.waterSavedLiters).toFixed(3) }));
        }
        setIsLoading(false);
      });

      await streamMessage(chatId, isNewChat ? null : text, {
        onUserMessage: (savedUserMsg) => {
          setMessages((prev) =>
            prev.map((m) => (m.messageId === OPTIMISTIC_ID ? savedUserMsg : m))
          );
        },
        // When classification finishes, stamp the streaming bubble with category + model info
        onClassified: ({ category, modelId, modelLabel }) => {
  const displayModel =
    category === "simple"
      ? "liquid/lfm2-8b-a1b"
      : modelId;

  setMessages((prev) =>
    prev.map((m) =>
      m.messageId === STREAM_ID
        ? {
            ...m,
            taskCategory: category,
            modelUsed: displayModel, 
            modelLabel,
          }
        : m
    )
  );
},
        // Push into queue — drain interval controls how fast text appears on screen
        onChunk: (chunk) => {
          queueRef.current += chunk;
        },
        onDone: (aiMsg) => {
          streamDoneRef.current = true;
          pendingMsgRef.current = aiMsg;
          // setIsLoading(false) is NOT called here; drain loop does it after the queue empties
        },
      });
    } catch (err) {
      console.error("Failed to send message:", err);
      stopDrain();
      setMessages((prev) =>
        prev.filter((m) => m.messageId !== STREAM_ID && m.messageId !== OPTIMISTIC_ID)
      );
      setIsLoading(false);
    }
  };

  if (!user) return <AuthPage onAuthSuccess={handleAuthSuccess} />;

  return (
    <div className="app-layout">
      <Sidebar
        chats={chats}
        activeChatId={activeChatId}
        onSelectChat={handleSelectChat}
        onNewChat={handleNewChat}
        onDeleteChat={handleDeleteChat}
        onLogout={handleLogout}
        stats={stats}
      />
      <div className="main-panel">
        <ChatWindow messages={messages} />
        <InputArea onSend={handleSend} isLoading={isLoading} />
      </div>
    </div>
  );
}
