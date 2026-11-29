import { v4 as uuidv4 } from 'uuid';

class Message {
    constructor(messageId, chatId, role, senderId, content, timeStamp, modelUsed, waterSavedLiters, taskCategory) {
        this.messageId       = messageId || uuidv4();
        this.chatId          = chatId;
        this.role            = role;
        this.senderId        = senderId;
        this.content         = content;
        this.timeStamp       = timeStamp || Date.now();
        this.modelUsed       = modelUsed;
        this.waterSavedLiters = waterSavedLiters;
        this.taskCategory    = taskCategory || null;
    }

    static createNew(chatId, role, senderId, content, modelUsed, waterSavedLiters, taskCategory) {
        return new Message(uuidv4(), chatId, role, senderId, content, Date.now(), modelUsed, waterSavedLiters, taskCategory);
    }
}

export default Message;