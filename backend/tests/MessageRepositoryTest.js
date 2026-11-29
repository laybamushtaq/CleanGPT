import Database from "better-sqlite3";
import MessageRepository from "../repositories/MessageRepository.js";
import Message from "../models/Message.js";

function createTestDB() {
    const db = new Database(":memory:");

    db.exec(`
CREATE TABLE messages (
    message_id TEXT PRIMARY KEY,
    chat_id TEXT NOT NULL,
    role TEXT NOT NULL,
    sender_id TEXT,
    content TEXT NOT NULL,
    time_stamp INTEGER,
    model_used TEXT,
    water_saved_liters REAL
);

`);

    return db;

}

function runTests() {
    console.log("Running MessageRepository tests...");

    const db = createTestDB();
    const repo = new MessageRepository(db);

    const chatId = "chat-test-1";

    // TEST 1: Create message
    const message = Message.createNew(
        chatId,
        "user",
        "user123",
        "Hello world",
        "gpt-4",
        0.5
    );

    repo.create(message);

    console.log("Create message test passed");

    // TEST 2: Find by ID
    const found = repo.findById(message.messageId);

    if (!found) {
        console.error("findById failed");
        return;
    }

    if (found.content !== "Hello world") {
        console.error("Message content mismatch");
        return;
    }

    console.log("findById test passed");

    // TEST 3: Find by Chat
    const messages = repo.findByChatId(chatId);

    if (messages.length !== 1) {
        console.error("findByChatId failed");
        return;
    }

    console.log("findByChatId test passed");

    // TEST 4: Delete message
    repo.delete(message.messageId);

    const deleted = repo.findById(message.messageId);

    if (deleted !== null) {
        console.error("delete failed");
        return;
    }

    console.log("delete test passed");

    // TEST 5: getLastMessages
    const m1 = Message.createNew(chatId, "user", "u1", "Message 1", "gpt-4", 0);
    const m2 = Message.createNew(chatId, "assistant", null, "Message 2", "gpt-4", 0);
    const m3 = Message.createNew(chatId, "user", "u1", "Message 3", "gpt-4", 0);

    repo.create(m1);
    repo.create(m2);
    repo.create(m3);

    const lastTwo = repo.getLastMessages(chatId, 2);

    if (lastTwo.length !== 2) {
        console.error("getLastMessages limit failed");
        return;
    }

    if (lastTwo[0].content !== "Message 2" || lastTwo[1].content !== "Message 3") {
        console.error("getLastMessages order incorrect");
        return;
    }

    console.log("getLastMessages test passed");

    console.log("All MessageRepository tests passed!");

}

runTests();