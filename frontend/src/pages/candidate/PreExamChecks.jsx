/**
 * Pre-Exam Checks Page
 * Complete verification system before starting exam
 */

import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import * as examApi from '../../api/examApi';
import { useSocket } from '../../context/SocketContext';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';

const PreExamChecks = () => {
  const { testId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);
  const [test, setTest] = useState(null);
  const [requirements, setRequirements] = useState(null);

  // Verification states
  const [systemCheck, setSystemCheck] = useState({
    browser: false,
    internet: false,
    checked: false,
  });
  const [webcamCheck, setWebcamCheck] = useState({
    permission: false,
    verified: false,
    checking: false,
  });
  const [locationCheck, setLocationCheck] = useState({
    permission: false,
    verified: false,
    checking: false,
    latitude: null,
    longitude: null,
  });
  const [secondCameraCheck, setSecondCameraCheck] = useState({
    verified: false,
  });
  const [qrData, setQrData] = useState(null);       // { mobileUrl }
  const [qrLoading, setQrLoading] = useState(false);
  const [secondCamConnected, setSecondCamConnected] = useState(false);
  const { socket, on, off } = useSocket();

  const [currentStep, setCurrentStep] = useState(1); // 1: Instructions, 2: System, 3: Camera, 4: Second Camera, 5: Location, 6: Ready
  const [agreedToRules, setAgreedToRules] = useState(false);

  useEffect(() => {
    loadRequirements();
    return () => {
      stopWebcam();
    };
  }, [testId]);

  const loadRequirements = async () => {
    try {
      setLoading(true);
      const response = await examApi.verifyRequirements(testId);
      setTest(response.data.test);
      setRequirements(response.data.requirements);

      // Perform system checks immediately
      performSystemChecks();
    } catch (error) {
      console.error('Load requirements error:', error);
      setAlert({
        type: 'error',
        message: error.response?.data?.message || 'Failed to load test requirements',
      });
    } finally {
      setLoading(false);
    }
  };

  const performSystemChecks = () => {
    // Check browser compatibility
    const browserCheck =
      navigator.mediaDevices &&
      navigator.mediaDevices.getUserMedia &&
      navigator.geolocation;

    // Check internet connection
    const internetCheck = navigator.onLine;

    setSystemCheck({
      browser: browserCheck,
      internet: internetCheck,
      checked: true,
    });
  };
  
  useEffect(() => {
    if (videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(err => console.log(err));
    }
  }, [webcamCheck.permission]);

  // Listen for secondary camera connection via socket
  // Must be here (before any early returns) to follow Rules of Hooks
  useEffect(() => {
    if (!socket) return;
    const handleSecondaryStatus = (data) => {
      if (data.status === 'connected') {
        setSecondCamConnected(true);
        setSecondCameraCheck({ verified: true });
        setAlert({ type: 'success', message: '📱 Second camera connected successfully!' });
        examApi.verifySecondCamera(testId, true).catch(() => {});
      } else if (data.status === 'disconnected') {
        setSecondCamConnected(false);
        setSecondCameraCheck({ verified: false });
        setAlert({ type: 'error', message: '📱 Second camera disconnected.' });
      }
    };
    on('secondary_camera_status', handleSecondaryStatus);
    return () => off('secondary_camera_status', handleSecondaryStatus);
  }, [socket]);

  const startWebcamCheck = async () => {
    setWebcamCheck({ ...webcamCheck, checking: true });

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      setWebcamCheck({
        permission: true,
        verified: false,
        checking: false,
      });

      setAlert({
        type: 'success',
        message: 'Webcam access granted! Please verify your camera feed.',
      });
    } catch (error) {
      console.error('Webcam error:', error);
      setWebcamCheck({
        permission: false,
        verified: false,
        checking: false,
      });

      setAlert({
        type: 'error',
        message: 'Failed to access webcam. Please grant camera permission.',
      });
    }
  };

  const verifyWebcam = async () => {
    try {
      await examApi.verifyWebcam(testId, true);
      setWebcamCheck({ ...webcamCheck, verified: true });
      setAlert({
        type: 'success',
        message: 'Webcam verified successfully!',
      });
    } catch (error) {
      setAlert({
        type: 'error',
        message: 'Failed to verify webcam',
      });
    }
  };

  const stopWebcam = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const startLocationCheck = () => {
    setLocationCheck({ ...locationCheck, checking: true });

    if (!navigator.geolocation) {
      setAlert({
        type: 'error',
        message: 'Geolocation is not supported by your browser',
      });
      setLocationCheck({ ...locationCheck, checking: false });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;

        try {
          await examApi.verifyLocation(testId, latitude, longitude);

          setLocationCheck({
            permission: true,
            verified: true,
            checking: false,
            latitude,
            longitude,
          });

          setAlert({
            type: 'success',
            message: 'Location verified successfully!',
          });
        } catch (error) {
          setLocationCheck({
            permission: true,
            verified: false,
            checking: false,
            latitude,
            longitude,
          });

          setAlert({
            type: 'error',
            message: error.response?.data?.message || 'Location verification failed',
          });
        }
      },
      (error) => {
        console.error('Location error:', error);
        setLocationCheck({
          permission: false,
          verified: false,
          checking: false,
          latitude: null,
          longitude: null,
        });

        setAlert({
          type: 'error',
          message: 'Failed to get location. Please grant location permission.',
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const handleStartTest = async () => {
    // Validate all required checks
    if (requirements.webcam_required && !webcamCheck.verified) {
      setAlert({
        type: 'error',
        message: 'Please verify your webcam before starting the test',
      });
      return;
    }

    if (requirements.second_camera_required && !secondCameraCheck.verified) {
      setAlert({
        type: 'error',
        message: 'Please connect your second camera before starting the test',
      });
      return;
    }

    if (requirements.location_required && !locationCheck.verified) {
      setAlert({
        type: 'error',
        message: 'Please verify your location before starting the test',
      });
      return;
    }

    if (!agreedToRules) {
      setAlert({
        type: 'error',
        message: 'Please agree to the test rules before starting',
      });
      return;
    }

    try {
      const response = await examApi.startTest(testId);

      // Navigate to exam interface
      navigate(`/candidate/tests/${testId}/exam`, {
        state: response.data.data,
      });
    } catch (error) {
      setAlert({
        type: 'error',
        message: error.response?.data?.message || 'Failed to start test',
      });
    }
  };

  const canProceedToNext = () => {
    if (currentStep === 1) return agreedToRules;
    if (currentStep === 2) return systemCheck.browser && systemCheck.internet;
    if (currentStep === 3) return !requirements.webcam_required || webcamCheck.verified;
    if (currentStep === 4) return !requirements.second_camera_required || secondCameraCheck.verified;
    if (currentStep === 5) return !requirements.location_required || locationCheck.verified;
    return true;
  };

  const nextStep = () => {
    if (canProceedToNext()) {
      setCurrentStep(currentStep + 1);
      setAlert(null);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      setAlert(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600">Loading test requirements...</p>
        </div>
      </div>
    );
  }

  if (!test) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Test not found</p>
          <Button onClick={() => navigate('/candidate/dashboard')} className="mt-4">
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }


  // Generate QR code token for mobile second camera
  const generateQR = async () => {
    setQrLoading(true);
    setQrData(null);
    try {
      const response = await examApi.getMobileCameraToken(testId);
      setQrData(response.data);
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to generate QR code. Please try again.' });
    } finally {
      setQrLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="container-custom py-6">
          <h1 className="text-3xl font-bold text-gray-900">Pre-Exam Verification</h1>
          <p className="mt-1 text-sm text-gray-600">{test.test_title}</p>
        </div>
      </header>

      {/* Progress Steps */}
      <div className="bg-white border-b">
        <div className="container-custom py-4">
          <div className="flex items-center justify-between">
            <div className={`flex items-center ${currentStep >= 1 ? 'text-primary-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep >= 1 ? 'bg-primary-600 text-white' : 'bg-gray-300'}`}>
                1
              </div>
              <span className="ml-2 text-sm font-medium">Instructions</span>
            </div>

            <div className="flex-1 h-1 mx-4 bg-gray-300">
              <div
                className="h-full bg-primary-600 transition-all"
                style={{ width: currentStep > 1 ? '100%' : '0%' }}
              />
            </div>

            <div className={`flex items-center ${currentStep >= 2 ? 'text-primary-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep >= 2 ? 'bg-primary-600 text-white' : 'bg-gray-300'}`}>
                2
              </div>
              <span className="ml-2 text-sm font-medium">System Check</span>
            </div>

            <div className="flex-1 h-1 mx-4 bg-gray-300">
              <div
                className="h-full bg-primary-600 transition-all"
                style={{ width: currentStep > 2 ? '100%' : '0%' }}
              />
            </div>

            <div className={`flex items-center ${currentStep >= 3 ? 'text-primary-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep >= 3 ? 'bg-primary-600 text-white' : 'bg-gray-300'}`}>
                3
              </div>
              <span className="ml-2 text-sm font-medium">Camera</span>
            </div>

            <div className="flex-1 h-1 mx-4 bg-gray-300">
              <div
                className="h-full bg-primary-600 transition-all"
                style={{ width: currentStep > 3 ? '100%' : '0%' }}
              />
            </div>

            <div className={`flex items-center ${currentStep >= 4 ? 'text-primary-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep >= 4 ? 'bg-primary-600 text-white' : 'bg-gray-300'}`}>
                4
              </div>
              <span className="ml-2 text-sm font-medium">2nd Cam</span>
            </div>

            <div className="flex-1 h-1 mx-4 bg-gray-300">
              <div className="h-full bg-primary-600 transition-all" style={{ width: currentStep > 4 ? '100%' : '0%' }} />
            </div>

            <div className={`flex items-center ${currentStep >= 5 ? 'text-primary-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep >= 5 ? 'bg-primary-600 text-white' : 'bg-gray-300'}`}>
                5
              </div>
              <span className="ml-2 text-sm font-medium">Location</span>
            </div>

            <div className="flex-1 h-1 mx-4 bg-gray-300">
              <div className="h-full bg-primary-600 transition-all" style={{ width: currentStep > 5 ? '100%' : '0%' }} />
            </div>

            <div className={`flex items-center ${currentStep >= 6 ? 'text-primary-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep >= 6 ? 'bg-primary-600 text-white' : 'bg-gray-300'}`}>
                6
              </div>
              <span className="ml-2 text-sm font-medium">Ready</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="container-custom py-12">
        {alert && (
          <div className="mb-6">
            <Alert
              type={alert.type}
              message={alert.message}
              onClose={() => setAlert(null)}
            />
          </div>
        )}

        {/* Step 1: Instructions */}
        {currentStep === 1 && (
          <div className="card max-w-3xl mx-auto">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Test Instructions</h2>

            <div className="space-y-4 mb-6">
              <div className="bg-blue-50 border-l-4 border-blue-500 p-4">
                <h3 className="font-semibold text-blue-900 mb-2">Test Details</h3>
                <ul className="space-y-1 text-sm text-blue-800">
                  <li>• Duration: {test.duration_minutes} minutes</li>
                  <li>• Total Questions: {test.question_count || 0}</li>
                  <li>• Total Marks: {test.total_marks}</li>
                  <li>• Passing Marks: {test.passing_percentage}%</li>
                </ul>
              </div>

              <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4">
                <h3 className="font-semibold text-yellow-900 mb-2">Important Rules</h3>
                <ul className="space-y-2 text-sm text-yellow-800">
                  <li>✓ Do not switch tabs or windows during the test</li>
                  <li>✓ Do not copy or paste from external sources</li>
                  <li>✓ Ensure stable internet connection throughout</li>
                  <li>✓ Answer all questions before submitting</li>
                  {test.enable_webcam && <li>✓ Keep your camera on at all times</li>}
                  {test.enable_location_tracking && <li>✓ Stay within the allowed location</li>}
                  {test.enable_tab_monitoring && (
                    <li>✓ Maximum {test.max_tab_switches} tab switches allowed</li>
                  )}
                </ul>
              </div>

              <div className="bg-red-50 border-l-4 border-red-500 p-4">
                <h3 className="font-semibold text-red-900 mb-2">Violations</h3>
                <p className="text-sm text-red-800">
                  Any suspicious activity will be logged and may result in test disqualification.
                  This includes tab switching, window changes, copy-paste attempts, and
                  unauthorized materials.
                </p>
              </div>
            </div>

            <div className="border-t pt-4">
              <label className="flex items-start space-x-3">
                <input
                  type="checkbox"
                  checked={agreedToRules}
                  onChange={(e) => setAgreedToRules(e.target.checked)}
                  className="mt-1"
                />
                <span className="text-sm text-gray-700">
                  I have read and understood all the test instructions and rules. I agree to
                  follow them during the test.
                </span>
              </label>
            </div>

            <div className="flex justify-end mt-6">
              <Button onClick={nextStep} disabled={!agreedToRules}>
                Continue to System Check
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: System Check */}
        {currentStep === 2 && (
          <div className="card max-w-3xl mx-auto">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">System Compatibility Check</h2>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  {systemCheck.browser ? (
                    <svg className="w-6 h-6 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                  ) : (
                    <svg className="w-6 h-6 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                  <div>
                    <p className="font-medium text-gray-900">Browser Compatibility</p>
                    <p className="text-sm text-gray-600">
                      {systemCheck.browser
                        ? 'Your browser supports all required features'
                        : 'Your browser does not support required features'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  {systemCheck.internet ? (
                    <svg className="w-6 h-6 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                  ) : (
                    <svg className="w-6 h-6 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                  <div>
                    <p className="font-medium text-gray-900">Internet Connection</p>
                    <p className="text-sm text-gray-600">
                      {systemCheck.internet
                        ? 'Connected to the internet'
                        : 'No internet connection detected'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-between mt-8">
              <Button variant="outline" onClick={prevStep}>
                Back
              </Button>
              <Button
                onClick={nextStep}
                disabled={!systemCheck.browser || !systemCheck.internet}
              >
                Continue to Camera Check
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Camera Check */}
        {currentStep === 3 && (
          <div className="card max-w-3xl mx-auto">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Webcam Verification
              {!requirements.webcam_required && (
                <span className="ml-2 text-sm font-normal text-gray-500">(Optional)</span>
              )}
            </h2>

            {requirements.webcam_required ? (
              <>
                {!webcamCheck.permission ? (
                  <div className="text-center py-8">
                    <svg
                      className="mx-auto h-16 w-16 text-gray-400 mb-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                      />
                    </svg>
                    <p className="text-gray-600 mb-6">
                      Click the button below to grant webcam access
                    </p>
                    <Button
                      onClick={startWebcamCheck}
                      loading={webcamCheck.checking}
                    >
                      Enable Webcam
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="bg-gray-900 rounded-lg overflow-hidden">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full"
                        style={{ maxHeight: '400px' }}
                      />
                    </div>

                    {!webcamCheck.verified && (
                      <div className="text-center">
                        <p className="text-sm text-gray-600 mb-4">
                          Can you see yourself clearly? If yes, click verify.
                        </p>
                        <Button onClick={verifyWebcam}>Verify Camera</Button>
                      </div>
                    )}

                    {webcamCheck.verified && (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                        <p className="text-green-800 font-medium">
                          ✓ Camera verified successfully!
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-600">
                  Webcam verification is not required for this test.
                </p>
              </div>
            )}

            <div className="flex justify-between mt-8">
              <Button variant="outline" onClick={prevStep}>
                Back
              </Button>
              <Button
                onClick={nextStep}
                disabled={requirements.webcam_required && !webcamCheck.verified}
              >
                Continue to Location Check
              </Button>
            </div>
          </div>
        )}

        {/* Step 4: Second Camera */}
        {currentStep === 4 && (
          <div className="card max-w-3xl mx-auto">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Second Camera Setup
              {!requirements.second_camera_required && (
                <span className="ml-2 text-sm font-normal text-gray-500">(Optional)</span>
              )}
            </h2>

            {requirements.second_camera_required ? (
              <div className="space-y-6">
                {/* Instructions */}
                <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded">
                  <p className="text-sm text-blue-800 font-medium mb-1">How to connect your mobile phone:</p>
                  <ol className="text-sm text-blue-700 space-y-1 list-decimal ml-4">
                    <li>Click "Generate QR Code" below</li>
                    <li>Scan the QR code with your phone camera</li>
                    <li>Allow camera permission on your phone browser</li>
                    <li>Keep the phone page open during the exam</li>
                  </ol>
                </div>

                {/* QR Code section */}
                <div className="text-center">
                  {!qrData && (
                    <button
                      type="button"
                      onClick={generateQR}
                      disabled={qrLoading}
                      className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 font-medium"
                    >
                      {qrLoading ? 'Generating...' : '📱 Generate QR Code'}
                    </button>
                  )}

                  {qrData && (
                    <div className="space-y-4">
                      <div className="inline-block p-4 bg-white border-2 border-gray-200 rounded-xl shadow">
                        <img
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrData.mobileUrl)}`}
                          alt="QR Code for second camera"
                          className="w-48 h-48"
                        />
                      </div>

                      <p className="text-xs text-gray-500 break-all max-w-xs mx-auto">
                        {qrData.mobileUrl}
                      </p>

                      {/* Connection status */}
                      {secondCamConnected ? (
                        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                          <p className="text-green-800 font-medium">✅ Second camera connected!</p>
                          <p className="text-green-600 text-sm mt-1">Your phone is streaming. Keep the phone page open.</p>
                        </div>
                      ) : (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                          <p className="text-yellow-800 font-medium">⏳ Waiting for phone to connect...</p>
                          <p className="text-yellow-600 text-sm mt-1">Scan the QR code with your phone camera app.</p>
                        </div>
                      )}

                      {/* Regenerate */}
                      <button
                        type="button"
                        onClick={generateQR}
                        disabled={qrLoading}
                        className="text-sm text-primary-600 hover:underline"
                      >
                        🔄 Regenerate QR Code
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-600">Second camera is not required for this test.</p>
              </div>
            )}

            <div className="flex justify-between mt-8">
              <button
                type="button"
                onClick={prevStep}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Back
              </button>
              <button
                type="button"
                onClick={nextStep}
                disabled={requirements.second_camera_required && !secondCameraCheck.verified}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Continue to Location Check
              </button>
            </div>
          </div>
        )}

        {/* Step 5: Location Check */}
        {currentStep === 5 && (
          <div className="card max-w-3xl mx-auto">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Location Verification
              {!requirements.location_required && (
                <span className="ml-2 text-sm font-normal text-gray-500">(Optional)</span>
              )}
            </h2>

            {requirements.location_required ? (
              <>
                {!locationCheck.permission ? (
                  <div className="text-center py-8">
                    <svg
                      className="mx-auto h-16 w-16 text-gray-400 mb-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                    <p className="text-gray-600 mb-6">
                      Click the button below to verify your location
                    </p>
                    <Button
                      onClick={startLocationCheck}
                      loading={locationCheck.checking}
                    >
                      Verify Location
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {locationCheck.verified ? (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                        <p className="text-green-800 font-medium text-center">
                          ✓ Location verified successfully!
                        </p>
                        <p className="text-sm text-green-700 text-center mt-2">
                          Lat: {locationCheck.latitude?.toFixed(6)}, Lng:{' '}
                          {locationCheck.longitude?.toFixed(6)}
                        </p>
                      </div>
                    ) : (
                      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                        <p className="text-red-800 font-medium text-center">
                          Location verification failed
                        </p>
                        <p className="text-sm text-red-700 text-center mt-2">
                          Please try again or contact the test administrator
                        </p>
                        <div className="text-center mt-4">
                          <Button onClick={startLocationCheck} size="sm">
                            Retry
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-600">
                  Location verification is not required for this test.
                </p>
              </div>
            )}

            <div className="flex justify-between mt-8">
              <Button variant="outline" onClick={prevStep}>
                Back
              </Button>
              <Button
                onClick={nextStep}
                disabled={requirements.location_required && !locationCheck.verified}
              >
                Continue
              </Button>
            </div>
          </div>
        )}

        {/* Step 6: Ready to Start */}
        {currentStep === 6 && (
          <div className="card max-w-3xl mx-auto">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
              All Set! Ready to Start
            </h2>

            <div className="space-y-4 mb-8">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h3 className="font-semibold text-green-900 mb-2">Verification Complete</h3>
                <ul className="space-y-1 text-sm text-green-800">
                  <li>✓ Test instructions read and agreed</li>
                  <li>✓ System compatibility verified</li>
                  {requirements.webcam_required && <li>✓ Webcam verified</li>}
                  {requirements.second_camera_required && <li>✓ Second camera connected</li>}
                  {requirements.location_required && <li>✓ Location verified</li>}
                </ul>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-semibold text-blue-900 mb-2">Test Summary</h3>
                <div className="grid grid-cols-2 gap-2 text-sm text-blue-800">
                  <div>Duration: {test.duration_minutes} minutes</div>
                  <div>Questions: {test.question_count || 0}</div>
                  <div>Total Marks: {test.total_marks}</div>
                  <div>Passing: {test.passing_percentage}%</div>
                </div>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <h3 className="font-semibold text-yellow-900 mb-2">⚠️ Final Reminders</h3>
                <ul className="space-y-1 text-sm text-yellow-800">
                  <li>• Make sure you have stable internet connection</li>
                  <li>• Do not close or refresh this window</li>
                  <li>• Keep your camera on if required</li>
                  <li>• Stay within the allowed location</li>
                  <li>• The timer will start immediately after clicking Start</li>
                </ul>
              </div>
            </div>

            <div className="flex justify-between">
              <Button variant="outline" onClick={prevStep}>
                Back
              </Button>
              <Button onClick={handleStartTest} size="lg">
                Start Test Now
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default PreExamChecks;