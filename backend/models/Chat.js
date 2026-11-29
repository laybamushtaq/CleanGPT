import { v4 as uuidv4 } from 'uuid';

class Chat {
    constructor(chatId, createdAt, chatName, userId) {
        this.chatId = chatId || uuidv4();
        this.createdAt = createdAt || Date.now();
        this.chatName = chatName;
        this.userId = userId;
    }

    static createNew(userId, chatName) {
        return new Chat(uuidv4(), Date.now(), chatName, userId);
    }
}

export default Chat;