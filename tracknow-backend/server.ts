/**
 * The above function starts a server for TrackNow PR Smart Hub, including database connection,
 * synchronization of models, and handling graceful shutdown.
 */
import app from './src/app';
import sequelize from './src/config/database';

const PORT = process.env.PORT || 5001;

async function startServer() {
  try {
    console.log('🚀 Starting TrackNow PR Smart Hub...');
    
    // Test database connection
    await sequelize.authenticate();
    console.log('✅ Database connection established successfully.');

    // Backfill auth columns that older local databases may still be missing.
    await sequelize.query(`
      ALTER TABLE users
        ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS is_approver BOOLEAN NOT NULL DEFAULT false
    `);
    console.log('✅ User auth columns verified.');
    
    // Sync database models (development only) - temporarily disabled due to syntax issue
    console.log('⚠️  Database sync temporarily disabled to avoid SQL syntax errors');
    
    // Start server
    app.listen(PORT, () => {
      console.log(`🚀 TrackNow PR Smart Hub running on port ${PORT}`);
      console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🔗 Health check: http://localhost:${PORT}/health`);
      console.log(`🎯 API Base: http://localhost:${PORT}/api/v1`);
      console.log(`🌐 Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:4201'}`);
    });
    
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('👋 SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('👋 SIGINT received, shutting down gracefully');
  process.exit(0);
});

startServer();
