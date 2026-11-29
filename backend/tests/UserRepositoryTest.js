import Database from "better-sqlite3";
import UserRepository from "../repositories/UserRepository.js";
import User from "../models/User.js"

function createTestDB() {
    const db = new Database(":memory:");


    db.exec(`
    CREATE TABLE users (
        user_id TEXT PRIMARY KEY,
        user_name TEXT UNIQUE NOT NULL,
        password_hashed TEXT NOT NULL,
        lifetime_liters_saved INTEGER DEFAULT 0
    );
`);

    return db;


}

function runTests() {
    const db = createTestDB();
    const repo = new UserRepository(db);


    console.log("Running UserRepository tests...");

    // Test 1: Create user
    const user = User.createNew("testUser", "hashedPassword");

    repo.create(user);

    const found = repo.findByUserName("testUser");

    if (!found) {
        console.error("Test failed: User not found");
        return;
    }

    if (found.userName !== "testUser") {
        console.error("Test failed: Username mismatch");
        return;
    }

    console.log("Create + Find test passed");

    // Test 2: Find by ID
    const foundById = repo.findById(user.userId);

    if (!foundById) {
        console.error("Test failed: findById failed");
        return;
    }

    console.log("findById test passed");

    // Test 3: Update liters saved
    repo.updateLifetimeLitersSaved(user.userId, 50);

    const updated = repo.findById(user.userId);

    if (updated.lifetimeLitersSaved !== 50) {
        console.error("Test failed: updateLifetimeLitersSaved failed");
        return;
    }

    console.log("updateLifetimeLitersSaved test passed");

    // Test 4: Delete user
    repo.delete(user.userId);

    const deleted = repo.findById(user.userId);

    if (deleted !== null) {
        console.error("Test failed: delete failed");
        return;
    }

    console.log("delete test passed");

    console.log("All tests passed!");


}

runTests();
