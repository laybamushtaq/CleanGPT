import express from "express";

function createAuthRoutes(authService) {
    const router = express.Router();

    router.post("/register", async (req, res) => {
        try {
            const { userName, password } = req.body;

            const token = await authService.register(userName, password);

            res.json({ token });

        } catch (err) {
            res.status(400).json({ error: err.message });
        }
    });

    router.post("/login", async (req, res) => {
        try {
            const { userName, password } = req.body;

            const token = await authService.login(userName, password);

            res.json({ token });

        } catch (err) {
            res.status(401).json({ error: err.message });
        }
    });

    return router;
}

export default createAuthRoutes;