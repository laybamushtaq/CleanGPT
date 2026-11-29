import jwt from "jsonwebtoken";

function authenticate(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(401).json({ error: "Missing token" });
    }

    const token = authHeader.split(" ")[1];

    try {
if (!process.env.JWT_SECRET) {
    return res.status(500).json({
        error: "Server authentication is not configured"
    });
}

const payload = jwt.verify(token, process.env.JWT_SECRET);

        req.user = payload;

        next();
    } catch {
        return res.status(401).json({ error: "Invalid token" });
    }
}

export default authenticate;