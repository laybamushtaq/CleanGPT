import express from 'express';
import authenticate from '../middleware/authMiddleware.js';

function createChatRoutes(chatService, modelRouter) {
    const router = express.Router();
    router.use(authenticate);

    // GET /api/chats
    router.get('/', (req, res) => {
        try { res.json({ chats: chatService.getChats(req.user.userId) }); }
        catch (err) { res.status(500).json({ error: err.message }); }
    });

    // POST /api/chats — create chat + save first user message (no AI call)
    router.post('/', (req, res) => {
        try {
            const { content } = req.body;
            if (!content?.trim()) return res.status(400).json({ error: 'Message content is required' });
            res.status(201).json(chatService.createChat(req.user.userId, content.trim()));
        } catch (err) { res.status(500).json({ error: err.message }); }
    });

    // GET /api/chats/:chatId/messages
    router.get('/:chatId/messages', (req, res) => {
        try { res.json({ messages: chatService.getMessages(req.params.chatId) }); }
        catch (err) { res.status(500).json({ error: err.message }); }
    });

    // POST /api/chats/:chatId/messages/stream — classify → route → stream AI → save
    router.post('/:chatId/messages/stream', async (req, res) => {
        const { content } = req.body || {};
        const { chatId }  = req.params;
        const { userId }  = req.user;

        // 1. Save user message and get history
        let userMessage, historyMessages;
        try {
            ({ userMessage, historyMessages } = chatService.prepareStream(chatId, userId, content?.trim() || null));
        } catch (err) {
            return res.status(500).json({ error: err.message });
        }

        // Set SSE headers
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.flushHeaders();

        const send = (obj) => res.write(`data: ${JSON.stringify(obj)}\n\n`);

        if (userMessage) send({ type: 'userMessage', userMessage });

        // 2. Classify the query concurrently with setting up (uses the latest user text)
        const queryText   = content?.trim() || historyMessages.at(-1)?.content || '';
        const category    = await modelRouter.classify(queryText);
        const modelId     = modelRouter.getModel(category);
        const modelLabel  = modelRouter.getLabel(category);

        // Tell the client which model/category was chosen (shows in UI immediately)
        send({ type: 'classified', category, modelId, modelLabel });

        // 3. Stream from OpenRouter using the routed model
        const openRouterMessages = historyMessages.map(m => ({ role: m.role, content: m.content }));
        let fullContent = '';
        let actualModel = modelId;

        try {
            const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
                    'Content-Type':  'application/json',
                    'HTTP-Referer':  'https://cleangpt.app',
                    'X-Title':       'CleanGPT',
                },
                body: JSON.stringify({
                    model: modelId,
                    messages: openRouterMessages,
                    stream: true,
                }),
            });

            if (!response.ok) {
                const txt = await response.text();
                console.error('OpenRouter error:', txt);
                send({ type: 'error', message: 'AI service error' });
                res.end();
                return;
            }

            const reader  = response.body.getReader();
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
                    const data = trimmed.slice(5).trim();
                    if (data === '[DONE]') continue;
                    try {
                        const parsed = JSON.parse(data);
                        if (parsed.model) actualModel = parsed.model;
                        const delta = parsed.choices?.[0]?.delta?.content;
                        if (delta) { fullContent += delta; send({ type: 'chunk', content: delta }); }
                    } catch { /* skip malformed chunk */ }
                }
            }
        } catch (err) {
            console.error('Streaming error:', err.message);
            if (!fullContent) { send({ type: 'error', message: 'Failed to connect to AI service' }); res.end(); return; }
        }

        // 4. Compute water saved vs GPT-5 (flat per-query rate)
const waterSaved = modelRouter.computeWaterSaved(actualModel, category);
        // 5. Persist + send final message
        try {
            const aiMsg = chatService.finalizeAIMessage(chatId, userId, fullContent, actualModel, waterSaved, category);
            send({ type: 'done', aiMessage: { ...aiMsg, taskCategory: category, modelLabel } });
        } catch (err) {
            send({ type: 'error', message: err.message });
        }

        res.end();
    });

    // DELETE /api/chats/:chatId
    router.delete('/:chatId', (req, res) => {
        try { chatService.deleteChat(req.params.chatId); res.json({ success: true }); }
        catch (err) { res.status(500).json({ error: err.message }); }
    });

    return router;
}

export default createChatRoutes;
