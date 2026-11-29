import express from 'express';
import authenticate from '../middleware/authMiddleware.js';

function createUserRoutes(chatService) {
    const router = express.Router();

    // All routes require authentication
    router.use(authenticate);

    // GET /api/users/me — get current user's stats
    router.get('/me', (req, res) => {
        try {
            const user = chatService.getUserStats(req.user.userId);
            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }
            res.json({
                userId: user.userId,
                userName: user.userName,
                lifetimeLitersSaved: user.lifetimeLitersSaved,
            });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    return router;
}

export default createUserRoutes;
