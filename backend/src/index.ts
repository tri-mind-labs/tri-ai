import express from 'express';
import cors from 'cors';
import { config, validateConfig } from './config';
import { initDatabase } from './models/database';
import { budgetGuardian } from './middleware/budgetGuardian';
import chatRoutes from './routes/chat';
import statusRoutes from './routes/status';
import logger from './utils/logger';

// Validate configuration
validateConfig();

// Initialize database
initDatabase();

// Create Express app
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Request logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('user-agent')
  });
  next();
});

// Routes
app.get('/', (req, res) => {
  res.json({
    name: 'TriAI Backend',
    version: '1.0.0',
    description: 'Multi-AI chat system with budget protection',
    endpoints: {
      chat: 'POST /api/chat',
      budgetStatus: 'GET /api/status/budget',
      usage: 'GET /api/status/usage',
      config: 'GET /api/status/config',
      health: 'GET /api/status/health'
    }
  });
});

// Status routes (no budget guard needed)
app.use('/api/status', statusRoutes);

// Chat routes (protected by budget guardian)
app.use('/api/chat', budgetGuardian, chatRoutes);

// Error handling
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: config.nodeEnv === 'development' ? err.message : 'An error occurred'
  });
});

// Start server
const PORT = config.port;
app.listen(PORT, () => {
  console.log('\n========================================');
  console.log('🚀 TriAI Backend Server Started');
  console.log('========================================');
  console.log(`Port: ${PORT}`);
  console.log(`Environment: ${config.nodeEnv}`);
  console.log(`Testing Mode: ${config.testingMode ? '✓ ENABLED' : '✗ DISABLED'}`);
  console.log(`Temp Gate: ${config.tempGateEnabled ? '✓ ENABLED' : '✗ DISABLED'}`);
  console.log('========================================\n');
  console.log('Ready to accept requests!');
  console.log(`Visit http://localhost:${PORT} for API info\n`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received: closing HTTP server');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT signal received: closing HTTP server');
  process.exit(0);
});

export default app;
