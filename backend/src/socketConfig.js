/**
 * Socket.io Server Configuration
 * Add this to server.js after creating the HTTP server
 */

const socketIO = require('socket.io');
const MonitoringLog = require('./models/MonitoringLog');
const TestCandidate = require('./models/TestCandidate');

/**
 * Initialize Socket.io
 * @param {http.Server} server - HTTP server instance
 * @returns {SocketIO.Server} - Socket.io server instance
 */
function initializeSocket(server) {
  const io = socketIO(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Authentication middleware for sockets
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication error'));
    }
    
    // Verify JWT token
    const jwt = require('jsonwebtoken');
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.userId;
      socket.userRole = decoded.role;
      next();
    } catch (error) {
      return next(new Error('Invalid token'));
    }
  });

  // Connection handler
  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id} (User: ${socket.userId})`);

    /**
     * Join test room (for recruiters to monitor)
     */
    socket.on('join_test_room', (testId) => {
      if (socket.userRole === 'recruiter' || socket.userRole === 'admin') {
        socket.join(`test_${testId}`);
        console.log(`User ${socket.userId} joined test room: ${testId}`);
      }
    });

    /**
     * Leave test room
     */
    socket.on('leave_test_room', (testId) => {
      socket.leave(`test_${testId}`);
      console.log(`User ${socket.userId} left test room: ${testId}`);
    });

    /**
     * Proctoring event from candidate
     */
    socket.on('proctoring_event', async (data) => {
      try {
        const { testId, eventType, eventDescription, severity, latitude, longitude } = data;
        const candidateId = socket.userId;

        // Get assignment
        const assignment = await TestCandidate.getAssignment(testId, candidateId);
        if (!assignment) {
          socket.emit('error', { message: 'Assignment not found' });
          return;
        }

        // Save log
        const logId = await MonitoringLog.saveLog({
          assignment_id: assignment.assignment_id,
          event_type: eventType,
          event_description: eventDescription,
          severity: severity || 'medium',
          latitude,
          longitude,
          user_agent: socket.handshake.headers['user-agent'],
          ip_address: socket.handshake.address,
        });

        // Update counters
        if (eventType === 'tab_switch') {
          await TestCandidate.incrementTabSwitches(testId, candidateId);
        } else if (eventType === 'window_blur') {
          await TestCandidate.incrementWindowBlurs(testId, candidateId);
        }

        // Emit to recruiter room
        io.to(`test_${testId}`).emit('candidate_event', {
          assignmentId: assignment.assignment_id,
          candidateId,
          eventType,
          eventDescription,
          severity,
          timestamp: new Date(),
        });

        // Acknowledge to candidate
        socket.emit('event_logged', { logId });

      } catch (error) {
        console.error('Proctoring event error:', error);
        socket.emit('error', { message: 'Failed to log event' });
      }
    });

    /**
     * Candidate activity heartbeat
     */
    socket.on('heartbeat', async (data) => {
      const { testId } = data;
      
      // Emit to recruiter room
      io.to(`test_${testId}`).emit('candidate_active', {
        candidateId: socket.userId,
        timestamp: new Date(),
      });
    });

    /**
     * Snapshot captured notification
     */
    socket.on('snapshot_captured', async (data) => {
      const { testId, snapshotUrl } = data;
      
      // Emit to recruiter room
      io.to(`test_${testId}`).emit('new_snapshot', {
        candidateId: socket.userId,
        snapshotUrl,
        timestamp: new Date(),
      });
    });

    /**
     * Handle disconnect
     */
    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
}

module.exports = initializeSocket;
