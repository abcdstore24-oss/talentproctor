/**
 * MobileCameraPage.jsx
 * Opened on candidate's phone via QR code scan.
 * Connects to /mobile-cam Socket.io namespace and streams camera frames.
 * No login required — authenticated via session token in URL.
 */

import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { io } from 'socket.io-client';

const FRAME_INTERVAL_MS = 2000; // capture frame every 2 seconds
const JPEG_QUALITY = 0.6;       // compressed JPEG for bandwidth efficiency

const MobileCameraPage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [status, setStatus] = useState('connecting'); // connecting | ready | error | disconnected
  const [errorMsg, setErrorMsg] = useState('');
  const [frameCount, setFrameCount] = useState(0);
  const [examEnded, setExamEnded] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const socketRef = useRef(null);
  const streamRef = useRef(null);
  const intervalRef = useRef(null);

  // ── Initialize Socket + Camera ──────────────────────────────────────────────
  useEffect(() => {
    if (!token) {
      setStatus('error');
      setErrorMsg('Invalid QR code — no token found in URL.');
      return;
    }

    // Connect to /mobile-cam namespace (no JWT needed)
    // If page is served over HTTPS (e.g. via ngrok), backend must also be HTTPS
    // Otherwise use VITE_API_URL or fallback to localhost
    // VITE_SOCKET_URL is the root server URL (no /api suffix) — required for Socket.io
    const backendUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    // Connect to main namespace (no JWT — mobile cam auth uses session token)
    const socket = io(backendUrl, {
      transports: ['websocket', 'polling'],
      secure: backendUrl.startsWith('https'),
      auth: {}, // explicitly empty — signals no JWT to the server middleware
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('📱 Socket connected to /mobile-cam, sending token...');
      socket.emit('mobile_cam_join', { token });
    });

    // This fires when socket CANNOT connect at all (CORS, server down, etc.)
    socket.on('connect_error', (err) => {
      console.error('📱 Socket connect_error:', err.message);
      setStatus('error');
      setErrorMsg(`Cannot reach server: ${err.message}. Make sure backend is running on port 5000.`);
    });

    socket.on('mobile_cam_ready', () => {
      console.log('📱 mobile_cam_ready received — starting camera');
      setStatus('ready');
      startCamera();
    });

    socket.on('mobile_cam_error', (data) => {
      console.error('📱 mobile_cam_error:', data.message);
      setStatus('error');
      setErrorMsg(data.message || 'Connection failed. Try regenerating the QR code.');
      socket.disconnect();
    });

    socket.on('disconnect', (reason) => {
      console.log('📱 Socket disconnected:', reason);
      if (!examEnded) {
        setStatus('disconnected');
      }
      stopCamera();
    });

    // Exam submitted — show Exam Over screen and stop camera
    socket.on('exam_ended', () => {
      console.log('📱 Exam ended — stopping secondary camera');
      setExamEnded(true);
      setStatus('ended');
      stopCamera();
    });

    // Timeout: if still connecting after 10s, show helpful message
    const timeout = setTimeout(() => {
      if (socketRef.current && !socketRef.current.connected) {
        setStatus('error');
        setErrorMsg('Connection timed out. Make sure: 1) Backend is running, 2) You regenerated the QR code after any restart.');
      }
    }, 10000);

    return () => {
      clearTimeout(timeout);
      stopCamera();
      socket.disconnect();
    };
  }, [token]);

  // ── Start camera stream ─────────────────────────────────────────────────────
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment', // use rear camera on mobile
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      // Notify backend that camera is live — ONLY now is candidate marked as "connected"
      if (socketRef.current && socketRef.current.connected) {
        socketRef.current.emit('mobile_cam_camera_ready');
      }

      // Start frame capture loop
      intervalRef.current = setInterval(captureAndSendFrame, FRAME_INTERVAL_MS);
    } catch (err) {
      setStatus('error');
      setErrorMsg('Camera access denied. Please allow camera permission and reload.');
      // Tell backend camera failed — optional: could disconnect here
      if (socketRef.current && socketRef.current.connected) {
        socketRef.current.disconnect();
      }
    }
  };

  // ── Stop camera stream ──────────────────────────────────────────────────────
  const stopCamera = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  };

  // ── Capture frame and emit via Socket.io ────────────────────────────────────
  const captureAndSendFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const socket = socketRef.current;

    if (!video || !canvas || !socket || video.readyState < 2) return;

    const ctx = canvas.getContext('2d');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const frame = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
    socket.emit('mobile_cam_frame', { frame });
    setFrameCount(prev => prev + 1);
  };

  // ── UI ──────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-start p-4">
      {/* Header */}
      <div className="w-full max-w-sm mt-4 mb-4 text-center">
        <div className="text-white text-xl font-bold">TalentProctor</div>
        <div className="text-gray-400 text-sm">Secondary Camera</div>
      </div>

      {/* Status */}
      {status === 'connecting' && (
        <div className="text-center text-white mt-8">
          <div className="animate-spin w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4" />
          <p>Connecting to exam session...</p>
        </div>
      )}

      {status === 'error' && (
        <div className="w-full max-w-sm bg-red-900 border border-red-600 rounded-xl p-6 text-center mt-8">
          <div className="text-4xl mb-3">❌</div>
          <p className="text-red-200 font-semibold">Connection Failed</p>
          <p className="text-red-300 text-sm mt-2">{errorMsg}</p>
          <p className="text-gray-400 text-xs mt-4">Ask the candidate to regenerate the QR code.</p>
        </div>
      )}

      {status === 'disconnected' && (
        <div className="w-full max-w-sm bg-yellow-900 border border-yellow-600 rounded-xl p-6 text-center mt-8">
          <div className="text-4xl mb-3">⚠️</div>
          <p className="text-yellow-200 font-semibold">Disconnected</p>
          <p className="text-yellow-300 text-sm mt-2">Connection to the exam server was lost.</p>
        </div>
      )}

      {status === 'ready' && (
        <div className="w-full max-w-sm space-y-4">
          {/* Status bar */}
          <div className="flex items-center justify-between bg-green-900 border border-green-600 rounded-lg px-4 py-2">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              <span className="text-green-300 text-sm font-medium">Live — Streaming</span>
            </div>
            <span className="text-green-400 text-xs">{frameCount} frames sent</span>
          </div>

          {/* Camera feed */}
          <div className="bg-black rounded-xl overflow-hidden border border-gray-700">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full"
              style={{ maxHeight: '60vh', objectFit: 'cover' }}
            />
          </div>

          {/* Instructions */}
          <div className="bg-gray-800 rounded-xl p-4 text-sm text-gray-300 space-y-2">
            <p className="font-semibold text-white">📋 Instructions</p>
            <ul className="space-y-1 text-xs text-gray-400">
              <li>• Keep this page open for the entire exam duration</li>
              <li>• Position your phone to show the exam environment</li>
              <li>• Ensure good lighting</li>
              <li>• Do not close or minimize this browser tab</li>
              <li>• Keep your phone plugged in or charging</li>
            </ul>
          </div>

          {/* Keep-awake notice */}
          <div className="text-center text-xs text-gray-500">
            Keep your phone screen on. Frames are sent every 2 seconds.
          </div>
        </div>
      )}

      {/* Exam Over screen */}
      {status === 'ended' && (
        <div className="w-full max-w-sm bg-gray-800 border border-gray-600 rounded-xl p-8 text-center mt-8">
          <div className="text-6xl mb-4">✅</div>
          <p className="text-white text-xl font-bold mb-2">Exam Submitted</p>
          <p className="text-gray-300 text-sm">The exam has ended. Secondary camera session is closed.</p>
          <p className="text-gray-500 text-xs mt-4">You can safely close this tab.</p>
        </div>
      )}

      {/* Hidden canvas for frame capture */}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};

export default MobileCameraPage;