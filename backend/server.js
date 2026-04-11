/**
 * TalentProctor Backend Server
 * Main entry point for the Express application
 */

require('dotenv').config();
const http = require('http');  // ← ADD for Socket.io
const app = require('./src/app');
const { testDatabaseConnection } = require('./src/config/database');
const initializeSocket = require('./src/socketConfig');  // ← ADD

const PORT = process.env.PORT || 5000;

// Test database connection before starting server
testDatabaseConnection()
  .then(() => {
    // Create HTTP server (needed for Socket.io)
    const server = http.createServer(app);  // ← CHANGED from app.listen()

    // Initialize Socket.io
    const io = initializeSocket(server);  // ← ADD
    app.set('io', io);  // ← ADD

    // Start the server
    server.listen(PORT, () => {
      console.log('╔════════════════════════════════════════════════════════╗');
      console.log('║                                                        ║');
      console.log('║          🎓 TalentProctor Backend Server               ║');
      console.log('║                                                        ║');
      console.log('╠════════════════════════════════════════════════════════╣');
      console.log(`║  Status:      ✅ Server Running                        ║`);
      console.log(`║  Port:        🚀 ${PORT}                                  ║`);
      console.log(`║  Environment: 🌍 ${process.env.NODE_ENV || 'development'}                           ║`);
      console.log(`║  Database:    ✅ MySQL Connected                       ║`);
      console.log(`║  Socket.io:   📡 Real-time Proctoring Enabled          ║`);  // ← ADD
      console.log('║                                                        ║');
      console.log('╠════════════════════════════════════════════════════════╣');
      console.log(`║  API URL:     http://localhost:${PORT}/api                ║`);
      console.log(`║  Health:      http://localhost:${PORT}/api/health         ║`);
      console.log('╚════════════════════════════════════════════════════════╝');
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
      console.log('⚠️  SIGTERM signal received: closing HTTP server');
      server.close(() => {
        console.log('✅ HTTP server closed');
        process.exit(0);
      });
    });

    process.on('SIGINT', () => {
      console.log('\n⚠️  SIGINT signal received: closing HTTP server');
      server.close(() => {
        console.log('✅ HTTP server closed');
        process.exit(0);
      });
    });
  })
  .catch((error) => {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  });