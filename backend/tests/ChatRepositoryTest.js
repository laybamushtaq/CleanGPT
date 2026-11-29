import Database from "better-sqlite3";
import ChatRepository from "../repositories/ChatRepository.js";
import Chat from "../models/Chat.js";

function createTestDB() {
    const db = new Database(":memory:");

    db.exec(`
    CREATE TABLE chats (
        chat_id TEXT PRIMARY KEY,
        created_at INTEGER,
        chat_name TEXT,
        user_id TEXT NOT NULL
    );
`);

    return db;

}

function runTests() {
    console.log("Running ChatRepository tests...");

    const db = createTestDB();
    const repo = new ChatRepository(db);

    const userId = "user-test-1";

    // TEST 1: Create chat
    const chat = Chat.createNew(userId, "My First Chat");

    repo.create(chat);

    console.log("Create chat test passed");

    // TEST 2: Find by ID
    const found = repo.findById(chat.chatId);

    if (!found) {
        console.error("findById failed");
        return;
    }

    if (found.chatName !== "My First Chat") {
        console.error("Chat name mismatch");
        return;
    }

    console.log("findById test passed");

    // TEST 3: Find by user
    const chats = repo.findByUserId(userId);

    if (chats.length !== 1) {
        console.error("findByUserId failed");
        return;
    }

    console.log("findByUserId test passed");

    // TEST 4: Delete chat
    repo.delete(chat.chatId);

    const deleted = repo.findById(chat.chatId);

    if (deleted !== null) {
        console.error("delete failed");
        return;
    }

    console.log("delete test passed");

    console.log("All ChatRepository tests passed!");

}

runTests();