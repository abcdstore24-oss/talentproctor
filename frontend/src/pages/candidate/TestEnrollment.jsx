/**
 * Test Enrollment Page
 * Pre-exam page showing test details and join button
 */

import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import * as candidateApi from '../../api/candidateApi';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';

const TestEnrollment = () => {
  const { testId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [test, setTest] = useState(null);
  const [assignment, setAssignment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    loadEnrollmentDetails();
  }, [testId]);

  const loadEnrollmentDetails = async () => {
    try {
      setLoading(true);
      const response = await candidateApi.getEnrollmentDetails(testId);
      setTest(response.data.test);
      setAssignment(response.data.assignment);
    } catch (error) {
      console.error('Load enrollment error:', error);
      setAlert({
        type: 'error',
        message: error.response?.data?.message || 'Failed to load test details',
      });
    } finally {
      setLoading(false);
    }
  };

  const getTestStatus = () => {
    if (!test) return 'unknown';

    const now = new Date();
    const startTime = new Date(test.start_time);
    const endTime = new Date(test.end_time);

    if (assignment.submitted_at) return 'completed';
    if (assignment.started_at && !assignment.submitted_at) return 'in-progress';
    if (now < startTime) return 'upcoming';
    if (now >= startTime && now <= endTime) return 'active';
    if (now > endTime) return 'expired';
    return 'unknown';
  };

  const canJoinTest = () => {
    const status = getTestStatus();
    return (
      assignment.invitation_status === 'accepted' &&
      (status === 'active' || (status === 'in-progress' && !assignment.submitted_at))
    );
  };

  const handleJoinTest = () => {
    // Navigate to pre-exam checks page (Phase 6)
    navigate(`/candidate/tests/${testId}/pre-exam`);
  };

  const formatDateTime = (dateString) => {
    const options = {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    };
    return new Date(dateString).toLocaleString('en-US', options);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600">Loading test details...</p>
        </div>
      </div>
    );
  }

  if (!test || !assignment) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Test not found or access denied</p>
          <Button onClick={() => navigate('/candidate/dashboard')} className="mt-4">
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  const status = getTestStatus();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="container-custom py-6">
          <Button
            variant="outline"
            onClick={() => navigate('/candidate/dashboard')}
            className="mb-4"
          >
            ← Back to Dashboard
          </Button>
          <h1 className="text-3xl font-bold text-gray-900">{test.test_title}</h1>
          <p className="mt-1 text-sm text-gray-600">Test Enrollment & Details</p>
        </div>
      </header>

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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Test Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Status Card */}
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900">Test Status</h2>
                <span
                  className={`badge ${
                    status === 'completed'
                      ? 'badge-success'
                      : status === 'active'
                      ? 'badge-secondary'
                      : status === 'upcoming'
                      ? 'badge-warning'
                      : 'badge-danger'
                  }`}
                >
                  {status}
                </span>
              </div>

              {assignment.submitted_at && (
                <div className="p-4 bg-green-50 rounded-lg">
                  <p className="font-medium text-green-900">Test Completed!</p>
                  <p className="text-sm text-green-700 mt-1">
                    Score: {assignment.percentage?.toFixed(1)}% • Status:{' '}
                    {assignment.result_status === 'pass' ? '✅ Pass' : '❌ Fail'}
                  </p>
                </div>
              )}

              {assignment.started_at && !assignment.submitted_at && (
                <div className="p-4 bg-blue-50 rounded-lg">
                  <p className="font-medium text-blue-900">Test In Progress</p>
                  <p className="text-sm text-blue-700 mt-1">
                    You can resume the test anytime before the deadline
                  </p>
                </div>
              )}

              {!assignment.started_at && status === 'active' && (
                <div className="p-4 bg-secondary-50 rounded-lg">
                  <p className="font-medium text-secondary-900">Test is Active</p>
                  <p className="text-sm text-secondary-700 mt-1">
                    You can join the test now
                  </p>
                </div>
              )}

              {status === 'upcoming' && (
                <div className="p-4 bg-yellow-50 rounded-lg">
                  <p className="font-medium text-yellow-900">Test Upcoming</p>
                  <p className="text-sm text-yellow-700 mt-1">
                    The test will start at {formatDateTime(test.start_time)}
                  </p>
                </div>
              )}

              {status === 'expired' && !assignment.submitted_at && (
                <div className="p-4 bg-red-50 rounded-lg">
                  <p className="font-medium text-red-900">Test Expired</p>
                  <p className="text-sm text-red-700 mt-1">
                    The test ended at {formatDateTime(test.end_time)}
                  </p>
                </div>
              )}
            </div>

            {/* Test Information */}
            <div className="card">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Test Information
              </h2>

              {test.test_description && (
                <div className="mb-4">
                  <h3 className="text-sm font-medium text-gray-700 mb-1">Description</h3>
                  <p className="text-gray-600">{test.test_description}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-1">Duration</h3>
                  <p className="text-gray-900">{test.duration_minutes} minutes</p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-1">Total Marks</h3>
                  <p className="text-gray-900">{test.total_marks}</p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-1">
                    Number of Questions
                  </h3>
                  <p className="text-gray-900">{test.question_count}</p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-1">
                    Passing Percentage
                  </h3>
                  <p className="text-gray-900">{test.passing_percentage}%</p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-1">Start Time</h3>
                  <p className="text-gray-900">{formatDateTime(test.start_time)}</p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-1">End Time</h3>
                  <p className="text-gray-900">{formatDateTime(test.end_time)}</p>
                </div>
              </div>
            </div>

            {/* Proctoring Settings */}
            <div className="card">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Proctoring Requirements
              </h2>

              <div className="space-y-3">
                <div className="flex items-center">
                  {test.enable_webcam ? (
                    <svg
                      className="w-5 h-5 text-green-500 mr-2"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="w-5 h-5 text-gray-400 mr-2"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                  <span
                    className={
                      test.enable_webcam ? 'text-gray-900' : 'text-gray-500'
                    }
                  >
                    Webcam Monitoring {test.enable_webcam ? 'Required' : 'Not Required'}
                  </span>
                </div>

                <div className="flex items-center">
                  {test.enable_location_tracking ? (
                    <svg
                      className="w-5 h-5 text-green-500 mr-2"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="w-5 h-5 text-gray-400 mr-2"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                  <span
                    className={
                      test.enable_location_tracking
                        ? 'text-gray-900'
                        : 'text-gray-500'
                    }
                  >
                    Location Tracking{' '}
                    {test.enable_location_tracking ? 'Required' : 'Not Required'}
                  </span>
                </div>

                <div className="flex items-center">
                  {test.enable_tab_monitoring ? (
                    <svg
                      className="w-5 h-5 text-green-500 mr-2"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="w-5 h-5 text-gray-400 mr-2"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                  <span
                    className={
                      test.enable_tab_monitoring ? 'text-gray-900' : 'text-gray-500'
                    }
                  >
                    Tab Switch Monitoring{' '}
                    {test.enable_tab_monitoring
                      ? `(Max ${test.max_tab_switches} switches allowed)`
                      : 'Not Monitored'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar - Actions */}
          <div className="lg:col-span-1">
            <div className="card sticky top-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Actions</h3>

              {canJoinTest() ? (
                <Button onClick={handleJoinTest} fullWidth size="lg">
                  {assignment.started_at ? 'Resume Test' : 'Join Test'}
                </Button>
              ) : (
                <div className="space-y-3">
                  <Button disabled fullWidth size="lg">
                    {status === 'upcoming'
                      ? 'Test Not Started'
                      : status === 'completed'
                      ? 'Test Completed'
                      : status === 'expired'
                      ? 'Test Expired'
                      : 'Cannot Join'}
                  </Button>

                  {status === 'upcoming' && (
                    <p className="text-sm text-gray-600 text-center">
                      Test starts in:{' '}
                      {Math.ceil(
                        (new Date(test.start_time) - new Date()) / (1000 * 60)
                      )}{' '}
                      minutes
                    </p>
                  )}
                </div>
              )}

              {assignment.submitted_at && (
                <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-2">Your Result</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Score:</span>
                      <span className="font-medium">
                        {assignment.score}/{test.total_marks}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Percentage:</span>
                      <span className="font-medium">
                        {assignment.percentage?.toFixed(1)}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Result:</span>
                      <span
                        className={`font-medium ${
                          assignment.result_status === 'pass'
                            ? 'text-green-600'
                            : 'text-red-600'
                        }`}
                      >
                        {assignment.result_status === 'pass' ? '✅ Pass' : '❌ Fail'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-6 space-y-2 text-xs text-gray-500">
                <p>
                  ⚠️ Make sure you have a stable internet connection before joining the
                  test
                </p>
                {test.enable_webcam && (
                  <p>📷 Camera access will be required to join this test</p>
                )}
                {test.enable_location_tracking && (
                  <p>📍 Location access will be required to join this test</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default TestEnrollment;
