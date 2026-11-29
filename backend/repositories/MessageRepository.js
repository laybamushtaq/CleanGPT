import Message from "../models/Message.js";

class MessageRepository {
    constructor(db) {
        this.db = db;

        this.createMessageStmt = this.db.prepare(`
            INSERT INTO messages (
                message_id,
                chat_id,
                role,
                sender_id,
                content,
                time_stamp,
                model_used,
                water_saved_liters,
                task_category
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        this.findByIdStmt = this.db.prepare(`
            SELECT * FROM messages WHERE message_id = ?
        `);

        this.findByChatIdStmt = this.db.prepare(`
            SELECT * FROM messages
            WHERE chat_id = ?
            ORDER BY time_stamp ASC, message_id ASC
        `);

        this.deleteStmt = this.db.prepare(`
            DELETE FROM messages WHERE message_id = ?
        `);

        this.getLastMessagesStmt = this.db.prepare(`
            SELECT * FROM messages
            WHERE chat_id = ?
            ORDER BY time_stamp DESC, message_id DESC
            LIMIT ?
        `);
    }

    create(message) {
        this.createMessageStmt.run(
            message.messageId,
            message.chatId,
            message.role,
            message.senderId,
            message.content,
            message.timeStamp,
            message.modelUsed,
            message.waterSavedLiters,
            message.taskCategory || null
        );
        return message;
    }

    findById(messageId) {
        const row = this.findByIdStmt.get(messageId);
        if (!row) return null;
        return this._rowToMessage(row);
    }

    findByChatId(chatId) {
        return this.findByChatIdStmt.all(chatId).map(r => this._rowToMessage(r));
    }

    delete(messageId) {
        this.deleteStmt.run(messageId);
    }

    getLastMessages(chatId, limit) {
        const rows = this.getLastMessagesStmt.all(chatId, limit);
        return rows.map(r => this._rowToMessage(r)).reverse();
    }

    _rowToMessage(row) {
        return new Message(
            row.message_id,
            row.chat_id,
            row.role,
            row.sender_id,
            row.content,
            row.time_stamp,
            row.model_used,
            row.water_saved_liters,
            row.task_category || null
        );
    }
}

export default MessageRepository;