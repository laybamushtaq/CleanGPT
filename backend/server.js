import 'dotenv/config';
import express from "express";
import db from "./db/database.js";
import cors from 'cors';

import UserRepository    from "./repositories/UserRepository.js";
import ChatRepository    from "./repositories/ChatRepository.js";
import MessageRepository from "./repositories/MessageRepository.js";

import AuthService   from "./services/AuthService.js";
import ChatService   from "./services/ChatService.js";
import ModelRouter   from "./services/ModelRouter.js";

import createAuthRoutes from "./routes/authRoutes.js";
import createChatRoutes from "./routes/chatRoutes.js";
import createUserRoutes from "./routes/userRoutes.js";

const app = express();
app.use(cors());
app.use(express.json());

// Repositories
const userRepo    = new UserRepository(db);
const chatRepo    = new ChatRepository(db);
const messageRepo = new MessageRepository(db);

// Services
const authService  = new AuthService(userRepo);
const chatService  = new ChatService(chatRepo, messageRepo, userRepo);
const modelRouter  = new ModelRouter(process.env.OPENROUTER_API_KEY);

// Routes
app.use("/auth",      createAuthRoutes(authService));
app.use("/api/chats", createChatRoutes(chatService, modelRouter));
app.use("/api/users", createUserRoutes(chatService));

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
});