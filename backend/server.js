import './src/config/loadEnv.js';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import connectDB from './src/config/database.js';
import authRoutes from './src/routes/auth.routes.js';
import resumeRoutes from './src/routes/resume.routes.js';
import profileRoutes from './src/routes/profile.routes.js';
import authMiddleware from './src/middlewares/authMiddleware.js';
import historyRoutes from './src/routes/history.routes.js';

const app = express();
const port = Number(process.env.PORT) || 3000;
app.set('trust proxy', 1);
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));
app.use(helmet());
app.use(cors({
    origin: (origin, callback) => {
        const configuredOrigins = (process.env.FRONTEND_URL || '')
            .split(',')
            .map((value) => value.trim())
            .filter(Boolean);
        if (process.env.NODE_ENV !== 'production') configuredOrigins.push('http://localhost:5173');
        callback(null, !origin || configuredOrigins.includes(origin));
    },
    credentials: true,
}));
app.use(cookieParser());

app.get('/health', (req, res) => {
    res
        .status(200)
        .json({
            status: 'OK',
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
        });
});

app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        next(error);
    }
});

const rateLimitStore = new Map();
let lastRateLimitCleanup = Date.now();

const rateLimiter = (limit, windowMs) => {
    return (req, res, next) => {
        const key = req.ip;
        const now = Date.now();

        if (now - lastRateLimitCleanup > 60_000) {
            for (const [ip, entry] of rateLimitStore) {
                if (now >= entry.resetTime) rateLimitStore.delete(ip);
            }
            lastRateLimitCleanup = now;
        }

        let record = rateLimitStore.get(key);

        if (!record || now >= record.resetTime) {
            record = {
                count: 0,
                resetTime: now + windowMs,
            };

            rateLimitStore.set(key, record);
        }

        if (record.count >= limit) {
            const retryAfter = Math.ceil(
                (record.resetTime - now) / 1000
            );

            res.setHeader("X-RateLimit-Limit", limit);
            res.setHeader("X-RateLimit-Remaining", 0);
            res.setHeader("Retry-After", retryAfter);

            return res.status(429).json({
                error: "Too many requests",
                retryAfter,
            });
        }

        record.count++;

        const remaining = Math.max(
            0,
            limit - record.count
        );

        res.setHeader("X-RateLimit-Limit", limit);
        res.setHeader("X-RateLimit-Remaining", remaining);

        next();
    };
};

app.use('/api/auth', rateLimiter(50, 60 * 1000), authRoutes);
app.use('/api/resumes', rateLimiter(50, 60 * 1000), authMiddleware, resumeRoutes);
app.use('/api/profile', rateLimiter(50, 60 * 1000), authMiddleware, profileRoutes);
app.use('/api/history', rateLimiter(50, 60 * 1000), authMiddleware, historyRoutes);

app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = Number(err.status) || 500;
    if (status >= 500) console.error(err);
    return res.status(status).json({
        error: status >= 500 ? 'Internal server error' : err.message,
    });
});

const isDirectRun = process.argv[1]
    && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun && !process.env.VERCEL) {
    app.listen(port, () => {
        console.log(`API listening on port ${port}`);
    });
}

export default app;
