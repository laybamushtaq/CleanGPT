import axios from 'axios';

const API_BASE_URL = 'https://cleangpt-backend.onrender.com';

const api = axios.create({ baseURL: API_BASE_URL });

// Attach JWT token to every request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// ── Chats ─────────────────────────────────────────────────────────────────────

export async function fetchChats() {
    const res = await api.get('/api/chats');
    return res.data.chats;
}

/** Create a new chat + save the first user message (no AI). Returns { chat, userMessage } */
export async function createChat(content) {
    const res = await api.post('/api/chats', { content });
    return res.data;
}

export async function fetchMessages(chatId) {
    const res = await api.get(`/api/chats/${chatId}/messages`);
    return res.data.messages;
}

export async function deleteChat(chatId) {
    await api.delete(`/api/chats/${chatId}`);
}

// ── Streaming ─────────────────────────────────────────────────────────────────

/**
 * Opens an SSE stream for an AI response in a chat.
 * @param {string} chatId
 * @param {string|null} content - If provided, saves a new user message. Otherwise just streams AI.
 * @param {function} onChunk - called with each text chunk string
 * @param {function} onDone - called with the final aiMessage object
 * @param {function} onUserMessage - called with the saved userMessage object (if any)
 * @param {function} onClassified - called with { category, modelId, modelLabel } once routing is done
 */
export async function streamMessage(chatId, content, { onChunk, onDone, onUserMessage, onClassified } = {}) {
    const token = localStorage.getItem('token');
    const response = await fetch(`${API_BASE_URL}/api/chats/${chatId}/messages/stream`, {        
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ content }),
    });

    if (!response.ok) {
        const err = await response.json().catch(() => ({ error: 'Stream failed' }));
        throw new Error(err.error || 'Stream failed');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop();

        for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('data:')) continue;
            const raw = trimmed.slice(5).trim();
            try {
                const event = JSON.parse(raw);
                if (event.type === 'userMessage' && onUserMessage) onUserMessage(event.userMessage);
                if (event.type === 'classified' && onClassified) onClassified(event);
                if (event.type === 'chunk' && onChunk) onChunk(event.content);
                if (event.type === 'done' && onDone) onDone(event.aiMessage);
                if (event.type === 'error') throw new Error(event.message);
            } catch { /* skip malformed */ }
        }
    }
}

// ── Users ─────────────────────────────────────────────────────────────────────

export async function fetchUserStats() {
    const res = await api.get('/api/users/me');
    return res.data;
}
