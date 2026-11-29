import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

class AuthService {
constructor(userRepository) {
    this.userRepository = userRepository;

    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET environment variable is required");
    }

    this.jwtSecret = process.env.JWT_SECRET;
}

    async register(userName, password) {
        const existingUser = this.userRepository.findByUserName(userName);

        if (existingUser) {
            throw new Error("Username already exists");
        }

        const passwordHashed = await bcrypt.hash(password, 10);

        const user = User.createNew(userName, passwordHashed);

        this.userRepository.create(user);

        return this._generateToken(user);
    }

    async login(userName, password) {
        const user = this.userRepository.findByUserName(userName);

        if (!user) {
            throw new Error("Invalid credentials");
        }

        const valid = await bcrypt.compare(password, user.passwordHashed);

        if (!valid) {
            throw new Error("Invalid credentials");
        }

        return this._generateToken(user);
    }

    _generateToken(user) {
        return jwt.sign(
            {
                userId: user.userId,
                userName: user.userName
            },
            this.jwtSecret,
            { expiresIn: "7d" }
        );
    }
}

export default AuthService;