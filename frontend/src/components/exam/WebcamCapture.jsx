import { useEffect, useRef, useState } from 'react';

const WebcamPreview = ({ enabled = true, stopRef }) => {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState(null);

  // ✅ FIX: Dedicated cleanup helper
  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsActive(false);
  };

  // Expose stopStream via ref for instant camera shutdown
  useEffect(() => {
    if (stopRef) stopRef.current = stopStream;
  });

  useEffect(() => {
    if (!enabled) {
      stopStream();
      return;
    }

    const initializeWebcam = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 240 }, height: { ideal: 180 } },
          audio: false,
        });

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current.play();
            setIsActive(true);
            setError(null);
          };
        }
      } catch (err) {
        console.error('Webcam preview error:', err);
        setError('Webcam denied');
        setIsActive(false);
      }
    };

    initializeWebcam();

    // ✅ FIX: Always stop stream on unmount or when enabled changes
    return () => stopStream();
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className="hidden md:block fixed bottom-4 right-4 z-30 w-40 h-32 bg-gray-900 rounded-lg shadow-2xl border-2 border-green-500 overflow-hidden">
      <div className="absolute top-0 left-0 right-0 bg-black bg-opacity-70 text-white px-2 py-1 flex items-center justify-between z-10">
        <span className="text-xs font-semibold flex items-center">
          <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${isActive ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`}></span>
          Webcam
        </span>
      </div>

      {error ? (
        <div className="flex items-center justify-center h-full text-center px-2">
          <p className="text-xs text-red-400">❌ {error}</p>
        </div>
      ) : (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
        />
      )}
    </div>
  );
};

export default WebcamPreview;