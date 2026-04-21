/**
 * Candidate Dashboard
 * View assigned tests and manage invitations
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import * as candidateApi from '../../api/candidateApi';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';

const CandidateDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);
  const [filter, setFilter] = useState('all'); // all, pending, accepted, upcoming, completed

  useEffect(() => {
    loadTests();
  }, []);

  const loadTests = async () => {
    try {
      setLoading(true);
      const response = await candidateApi.getMyCandidateTests();
      setTests(response.data.tests);
    } catch (error) {
      console.error('Load tests error:', error);
      setAlert({ type: 'error', message: 'Failed to load tests' });
    } finally {
      setLoading(false);
    }
  };

  const handleInvitationResponse = async (testId, status) => {
    try {
      await candidateApi.updateInvitationStatus(testId, status);
      setAlert({
        type: 'success',
        message: `Invitation ${status}!`,
      });
      loadTests();
    } catch (error) {
      setAlert({
        type: 'error',
        message: error.response?.data?.message || `Failed to ${status} invitation`,
      });
    }
  };

  const handleJoinTest = (testId) => {
    navigate(`/candidate/tests/${testId}/enrollment`);
  };

  const getTestStatus = (test) => {
    const now = new Date();
    const startTime = new Date(test.start_time);
    const endTime = new Date(test.end_time);

    if (test.submitted_at) return 'completed';

    // Check candidate's personal time limit:
    // If they started but their duration has passed → time expired
    if (test.started_at && !test.submitted_at) {
      const personalDeadline = new Date(
        new Date(test.started_at).getTime() + test.duration_minutes * 60 * 1000
      );
      if (now >= personalDeadline) return 'time-up';
      return 'in-progress';
    }

    // Test window checks
    if (now > endTime) return 'expired';
    if (now < startTime) return 'upcoming';
    if (now >= startTime && now <= endTime) return 'active';
    return 'unknown';
  };

  const getStatusBadge = (status) => {
    const badges = {
      completed: 'badge-success',
      'in-progress': 'badge-info',
      'time-up': 'badge-danger',
      upcoming: 'badge-warning',
      active: 'badge-secondary',
      expired: 'badge-danger',
    };
    return badges[status] || 'badge-secondary';
  };

  const getInvitationBadge = (status) => {
    const badges = {
      accepted: 'badge-success',
      declined: 'badge-danger',
      pending: 'badge-warning',
    };
    return badges[status] || 'badge-secondary';
  };

  const filteredTests = tests.filter((test) => {
    if (filter === 'all') return true;
    if (filter === 'pending') return test.invitation_status === 'pending';
    if (filter === 'accepted') return test.invitation_status === 'accepted';
    if (filter === 'upcoming') return getTestStatus(test) === 'upcoming';
    if (filter === 'completed') return ['completed', 'time-up'].includes(getTestStatus(test));
    return true;
  });

  const formatDateTime = (dateString) => {
    const options = {
      year: 'numeric',
      month: 'short',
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
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="container-custom py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">My Tests</h1>
              <p className="mt-1 text-sm text-gray-600">
                Welcome back, {user?.full_name}
              </p>
            </div>
            <Button variant="outline" onClick={logout}>
              Logout
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
            <div className="bg-primary-50 rounded-lg p-4">
              <p className="text-sm text-primary-600 font-medium">Total Tests</p>
              <p className="text-2xl font-bold text-primary-900">{tests.length}</p>
            </div>
            <div className="bg-yellow-50 rounded-lg p-4">
              <p className="text-sm text-yellow-600 font-medium">Pending Invites</p>
              <p className="text-2xl font-bold text-yellow-900">
                {tests.filter((t) => t.invitation_status === 'pending').length}
              </p>
            </div>
            <div className="bg-blue-50 rounded-lg p-4">
              <p className="text-sm text-blue-600 font-medium">Upcoming</p>
              <p className="text-2xl font-bold text-blue-900">
                {tests.filter((t) => getTestStatus(t) === 'upcoming').length}
              </p>
            </div>
            <div className="bg-green-50 rounded-lg p-4">
              <p className="text-sm text-green-600 font-medium">Completed</p>
              <p className="text-2xl font-bold text-green-900">
                {tests.filter((t) => getTestStatus(t) === 'completed').length}
              </p>
            </div>
          </div>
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

        {/* Filters */}
        <div className="card mb-6">
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-gray-700">Filter:</span>
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1 rounded ${
                filter === 'all'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('pending')}
              className={`px-3 py-1 rounded ${
                filter === 'pending'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Pending Invites
            </button>
            <button
              onClick={() => setFilter('upcoming')}
              className={`px-3 py-1 rounded ${
                filter === 'upcoming'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Upcoming
            </button>
            <button
              onClick={() => setFilter('completed')}
              className={`px-3 py-1 rounded ${
                filter === 'completed'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Completed
            </button>
          </div>
        </div>

        {/* Tests List */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Test Assignments</h2>

          {filteredTests.length === 0 ? (
            <div className="text-center py-12">
              <svg
                className="mx-auto h-12 w-12 text-gray-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                />
              </svg>
              <p className="mt-4 text-gray-600">No tests found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredTests.map((test) => {
                const status = getTestStatus(test);
                return (
                  <div
                    key={test.assignment_id}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="text-lg font-semibold text-gray-900">
                            {test.test_title}
                          </h3>
                          <span className={`badge ${getStatusBadge(status)}`}>
                            {status}
                          </span>
                          <span className={`badge ${getInvitationBadge(test.invitation_status)}`}>
                            {test.invitation_status}
                          </span>
                        </div>

                        {test.test_description && (
                          <p className="text-gray-600 mb-3">{test.test_description}</p>
                        )}

                        <div className="grid grid-cols-2 gap-3 text-sm text-gray-600">
                          <div>
                            <span className="font-medium">Organization:</span>{' '}
                            {test.recruiter_organization || 'N/A'}
                          </div>
                          <div>
                            <span className="font-medium">Duration:</span>{' '}
                            {test.duration_minutes} minutes
                          </div>
                          <div>
                            <span className="font-medium">Start:</span>{' '}
                            {formatDateTime(test.start_time)}
                          </div>
                          <div>
                            <span className="font-medium">End:</span>{' '}
                            {formatDateTime(test.end_time)}
                          </div>
                        </div>

                        {test.submitted_at && (
                          <div className="mt-3 p-3 bg-green-50 rounded">
                            {test.show_results_immediately ? (
                              <p className="text-sm text-green-800">
                                <strong>Completed!</strong> Score: {parseFloat(test.percentage || 0).toFixed(1)}%
                                {' • '}
                                Status: {test.result_status === 'pass' ? '✅ Pass' : '❌ Fail'}
                              </p>
                            ) : (
                              <p className="text-sm text-yellow-800">
                                <strong>Submitted!</strong> Results will be released by the recruiter.
                              </p>
                            )}
                          </div>
                        )}

                        {/* Time up but not yet auto-submitted by server */}
                        {!test.submitted_at && status === 'time-up' && (
                          <div className="mt-3 p-3 bg-red-50 rounded border border-red-200">
                            <p className="text-sm text-red-800">
                              <strong>⏰ Time Expired.</strong> Your answers have been submitted automatically.
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="ml-4 flex flex-col space-y-2">
                        {test.invitation_status === 'pending' && (
                          <>
                            <Button
                              onClick={() => handleInvitationResponse(test.test_id, 'accepted')}
                              size="sm"
                            >
                              Accept
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() => handleInvitationResponse(test.test_id, 'declined')}
                              size="sm"
                            >
                              Decline
                            </Button>
                          </>
                        )}

                        {test.invitation_status === 'accepted' &&
                          status === 'active' &&
                          !test.started_at && (
                            <Button onClick={() => handleJoinTest(test.test_id)}>
                              Join Test
                            </Button>
                          )}

                        {test.started_at && !test.submitted_at && status !== 'expired' && status !== 'time-up' && (
                          <Button onClick={() => handleJoinTest(test.test_id)} variant="secondary">
                            Resume Test
                          </Button>
                        )}

                        {/* View Results — only if submitted AND recruiter enabled immediate results */}
                        {test.submitted_at && test.show_results_immediately && (
                          <Button
                            onClick={() => navigate(`/candidate/results/${test.assignment_id}`)}
                            variant="outline"
                            size="sm"
                          >
                            View Results
                          </Button>
                        )}

                        {status === 'upcoming' && test.invitation_status === 'accepted' && (
                          <Button onClick={() => handleJoinTest(test.test_id)} variant="outline">
                            View Details
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default CandidateDashboard;