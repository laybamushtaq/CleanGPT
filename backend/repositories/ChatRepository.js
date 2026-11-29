import Chat from "../models/Chat.js";

class ChatRepository {
    constructor(db) {
        this.db = db;

        this.createChatStmt = this.db.prepare(`
            INSERT INTO chats (chat_id, created_at, chat_name, user_id)
            VALUES (?, ?, ?, ?)
        `);

        this.findByIdStmt = this.db.prepare(`
            SELECT * FROM chats WHERE chat_id = ?
        `);

        this.findByUserIdStmt = this.db.prepare(`
            SELECT * FROM chats
            WHERE user_id = ?
            ORDER BY created_at ASC
        `);

        this.deleteStmt = this.db.prepare(`
            DELETE FROM chats WHERE chat_id = ?
        `);
    }

    create(chat) {
        this.createChatStmt.run(
            chat.chatId,
            chat.createdAt,
            chat.chatName,
            chat.userId
        );

        return chat;
    }

    findById(chatId) {
        const row = this.findByIdStmt.get(chatId);
        if (!row) return null;

        return this._rowToChat(row);
    }

    findByUserId(userId) {
        const rows = this.findByUserIdStmt.all(userId);
        return rows.map(row => this._rowToChat(row));
    }

    delete(chatId) {
        this.deleteStmt.run(chatId);
    }

    _rowToChat(row) {
        return new Chat(
            row.chat_id,
            row.created_at,
            row.chat_name,
            row.user_id
        );
    }
}

export default ChatRepository;