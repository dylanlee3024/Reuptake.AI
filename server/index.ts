import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { config } from './config/env';
import searchRouter from './routes/search';
import statusRouter from './routes/status';
import aiRouter from './routes/ai';
import stripeRouter from './routes/stripe';

const app = express();

// Middleware
app.use(cors({
    origin: ['http://localhost:8080', 'http://[::]:8080'],
    credentials: true,
}));

// Stripe webhook needs raw body for signature verification — must come BEFORE express.json()
app.use('/api/stripe/webhook', express.raw({ type: 'application/json' }));
app.use(express.json());

// Request logging
app.use((req: Request, res: Response, next: NextFunction) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
    next();
});

// Health check
app.get('/api/health', (req: Request, res: Response) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api', searchRouter);
app.use('/api', statusRouter);
app.use('/api', aiRouter);
app.use('/api', stripeRouter);

// 404 handler
app.use((req: Request, res: Response) => {
    res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    console.error('Server error:', err);
    res.status(500).json({
        error: 'Internal server error',
        message: config.nodeEnv === 'development' ? err.message : undefined,
    });
});

// Start server
const PORT = config.port;
app.listen(PORT, () => {
    console.log(`\n🚀 ReuptakeAI Gateway Backend running on http://localhost:${PORT}`);
    console.log(`📊 API Status: http://localhost:${PORT}/api/status`);
    console.log(`🔍 Search endpoint: POST http://localhost:${PORT}/api/search\n`);
});
