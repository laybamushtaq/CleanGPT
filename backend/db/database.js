import Database from "better-sqlite3";

const db = new Database("app.db");

db.exec(`
CREATE TABLE IF NOT EXISTS users (
    user_id TEXT PRIMARY KEY,
    user_name TEXT UNIQUE NOT NULL,
    password_hashed TEXT NOT NULL,
    lifetime_liters_saved INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS chats (
    chat_id TEXT PRIMARY KEY,
    created_at INTEGER,
    chat_name TEXT,
    user_id TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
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


// Safely add new columns to existing installations (fails silently if already present)
try { db.exec(`ALTER TABLE messages ADD COLUMN task_category TEXT;`); } catch (_) {}

export default db;