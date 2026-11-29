import User from "../models/User.js";

class UserRepository {
    constructor(db) {
        this.db = db;

        this.createStmt = this.db.prepare(`
            INSERT INTO users (user_id, user_name, password_hashed, lifetime_liters_saved)
            VALUES (?, ?, ?, ?)
        `);

        this.findByIdStmt = this.db.prepare(`
            SELECT * FROM users WHERE user_id = ?
        `);

        this.findByUserNameStmt = this.db.prepare(`
            SELECT * FROM users WHERE user_name = ?
        `);

        this.updateLitersStmt = this.db.prepare(`
            UPDATE users
            SET lifetime_liters_saved = ?
            WHERE user_id = ?
        `);

        this.deleteStmt = this.db.prepare(`
            DELETE FROM users WHERE user_id = ?
        `);
    }

    create(user) {
        this.createStmt.run(
            user.userId,
            user.userName,
            user.passwordHashed,
            user.lifetimeLitersSaved
        );

        return user;
    }

    findById(userId) {
        const row = this.findByIdStmt.get(userId);
        if (!row) return null;

        return this._rowToUser(row);
    }

    findByUserName(userName) {
        const row = this.findByUserNameStmt.get(userName);
        if (!row) return null;

        return this._rowToUser(row);
    }

    updateLifetimeLitersSaved(userId, liters) {
        this.updateLitersStmt.run(liters, userId);
    }

    delete(userId) {
        this.deleteStmt.run(userId);
    }

    _rowToUser(row) {
        return new User(
            row.user_id,
            row.user_name,
            row.password_hashed,
            row.lifetime_liters_saved
        );
    }
}

export default UserRepository;