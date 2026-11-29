import Chat from '../models/Chat.js';
import Message from '../models/Message.js';
import { OpenRouter } from '@openrouter/sdk';

class ChatService {
    constructor(chatRepository, messageRepository, userRepository) {
        this.chatRepo    = chatRepository;
        this.messageRepo = messageRepository;
        this.userRepo    = userRepository;
    }

    // Creates a new chat + saves the first user message (no AI — streaming handles that)
    createChat(userId, userText) {
        const chat    = Chat.createNew(userId, userText.slice(0, 60));
        this.chatRepo.create(chat);

        const userMsg = Message.createNew(chat.chatId, 'user', userId, userText, null, null, null);
        this.messageRepo.create(userMsg);

        return { chat, userMessage: userMsg };
    }

    // Optionally saves a user message and returns history for the AI call
    prepareStream(chatId, userId, userText) {
        let userMessage = null;
        if (userText) {
            userMessage = Message.createNew(chatId, 'user', userId, userText, null, null, null);
            this.messageRepo.create(userMessage);
        }
        const historyMessages = this.messageRepo.getLastMessages(chatId, 20);
        return { userMessage, historyMessages };
    }

    // Saves the completed AI message and updates the user's lifetime water saved
    finalizeAIMessage(chatId, userId, content, modelUsed, waterSavedLiters, taskCategory) {
        const aiMsg = Message.createNew(chatId, 'assistant', null, content, modelUsed, waterSavedLiters, taskCategory);
        this.messageRepo.create(aiMsg);

        const user = this.userRepo.findById(userId);
        if (user) {
            const newTotal = +(user.lifetimeLitersSaved + (waterSavedLiters || 0)).toFixed(4);
            this.userRepo.updateLifetimeLitersSaved(userId, newTotal);
        }

        return aiMsg;
    }

    // Non-streaming fallback (used internally if needed)
    async sendMessage(chatId, userId, userText) {
        const { userMessage, historyMessages } = this.prepareStream(chatId, userId, userText);
        const openRouterMessages = historyMessages.map(m => ({ role: m.role, content: m.content }));

        let responseContent = "I'm unable to get a response right now.";
        let modelUsed = 'openrouter/auto';

        try {
            const openRouter = new OpenRouter({ apiKey: process.env.OPENROUTER_API_KEY });
            const completion  = await openRouter.chat.send({
                chatGenerationParams: { model: 'openrouter/auto', messages: openRouterMessages },
            });
            responseContent = completion.choices[0].message.content;
            modelUsed       = completion.model || modelUsed;
        } catch (err) {
            console.error('OpenRouter error:', err.message);
        }

        const aiMsg = this.finalizeAIMessage(chatId, userId, responseContent, modelUsed, 0, null);
        return { userMessage, aiMessage: aiMsg };
    }

    getChats(userId)    { return this.chatRepo.findByUserId(userId).slice().reverse(); }
    getMessages(chatId) { return this.messageRepo.findByChatId(chatId); }

    deleteChat(chatId) {
        this.messageRepo.findByChatId(chatId).forEach(m => this.messageRepo.delete(m.messageId));
        this.chatRepo.delete(chatId);
    }

    getUserStats(userId) { return this.userRepo.findById(userId); }
}

export default ChatService;
