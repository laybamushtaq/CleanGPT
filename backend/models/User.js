import { v4 as uuidv4 } from 'uuid';

class User {
    constructor(userId, userName, passwordHashed, lifetimeLitersSaved) {
        this.userId = userId || uuidv4();
        this.userName = userName;
        this.passwordHashed = passwordHashed;
        this.lifetimeLitersSaved = lifetimeLitersSaved;
    }

    static createNew(userName, passwordHashed) {
        return new User(uuidv4(), userName, passwordHashed, 0);
    }
}

export default User;