import { useEffect, useRef, useState } from 'react';
import * as monitoringApi from '../../api/monitoringApi';
import { useSocket } from '../../context/SocketContext';

const WebcamCapture = ({ testId, captureInterval = 30000, enabled = true, onReady }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const intervalRef = useRef(null);
  const { notifySnapshotCaptured } = useSocket();

  const [capturing, setCapturing] = useState(false);
  const [streamReady, setStreamReady] = useState(false);
  const [error, setError] = useState(null);

  // ✅ FIX: Dedicated stop helper (mirrors WebcamPreview)
  const stopStream = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    // ✅ KEY FIX: Clear srcObject so browser releases camera indicator
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setStreamReady(false);
    setCapturing(false);
  };

  // Initialize webcam
  useEffect(() => {
    if (!enabled) {
      stopStream(); // ✅ FIX: Explicitly stop when disabled
      return;
    }

    let aborted = false; // ✅ FIX: Guard against async race on fast unmount

    const initializeWebcam = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });

        // ✅ FIX: If cleanup ran while getUserMedia was pending, stop immediately
        if (aborted) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;

          videoRef.current.onloadedmetadata = () => {
            if (aborted) return;
            videoRef.current.play().then(() => {
              if (aborted) return;
              console.log('✅ Webcam stream ready');
              setStreamReady(true);
              setCapturing(true);
              setError(null);
              if (onReady) onReady();
            }).catch(err => {
              console.error('Play error:', err);
              setError('Failed to play video stream');
            });
          };
        }
      } catch (err) {
        console.error('Webcam access error:', err);
        setError('Failed to access webcam');
        setCapturing(false);
      }
    };

    initializeWebcam();

    return () => {
      aborted = true; // ✅ FIX: Cancel any in-flight async work
      stopStream();
    };
  }, [enabled, onReady]);

  // Set up periodic capture
  useEffect(() => {
    if (!capturing || !enabled || !streamReady) return;

    const initialTimeout = setTimeout(() => {
      captureSnapshot();
    }, 5000);

    intervalRef.current = setInterval(captureSnapshot, captureInterval);

    return () => {
      clearTimeout(initialTimeout);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [capturing, enabled, captureInterval, testId, streamReady]);

  // ✅ FIX: Guaranteed unmount cleanup
  useEffect(() => {
    return () => stopStream();
  }, []);

  const captureSnapshot = async () => {
    if (!videoRef.current || !canvasRef.current || !capturing || !streamReady) {
      console.warn('⚠️ Webcam not ready for snapshot');
      return;
    }

    if (videoRef.current.paused || videoRef.current.readyState < 2) {
      console.warn('⚠️ Video not playing yet');
      return;
    }

    try {
      const canvas = canvasRef.current;
      const video = videoRef.current;

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      if (canvas.width === 0 || canvas.height === 0) {
        console.error('❌ Invalid video dimensions');
        return;
      }

      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      canvas.toBlob(async (blob) => {
        if (!blob) {
          console.error('❌ Failed to create blob');
          return;
        }
        try {
          const response = await monitoringApi.uploadSnapshot(blob, testId);
          if (response.success) {
            console.log('✅ Snapshot captured:', response.data.snapshotUrl);
            notifySnapshotCaptured(testId, response.data.snapshotUrl);
          }
        } catch (error) {
          console.error('Snapshot upload error:', error);
        }
      }, 'image/jpeg', 0.9);
    } catch (error) {
      console.error('Snapshot capture error:', error);
    }
  };

  return (
    <div style={{ display: 'none' }}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{ width: '640px', height: '480px' }}
      />
      <canvas ref={canvasRef} />
    </div>
  );
};

export default WebcamCapture;