/**
 * MonitoringPanel Component
 * Real-time monitoring panel for recruiters
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../../context/SocketContext';
import * as monitoringApi from '../../api/monitoringApi';
import Button from '../common/Button';
import Alert from '../common/Alert';

const MonitoringPanel = ({ testId }) => {
  const { socket, connected, joinTestRoom, leaveTestRoom, on, off } = useSocket();

  const [activeCandidates, setActiveCandidates] = useState([]);
  const [recentEvents, setRecentEvents] = useState([]);
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [secondaryCameraFeeds, setSecondaryCameraFeeds] = useState({}); // assignmentId → { frame, status, candidateName }

  // Join test room on mount
  useEffect(() => {
    if (connected && testId) {
      joinTestRoom(testId);
      loadMonitoringData();
    }

    return () => {
      if (testId) {
        leaveTestRoom(testId);
      }
    };
  }, [connected, testId]);

  // Load monitoring data
  const loadMonitoringData = async () => {
    try {

      // Get live candidates
      const liveResponse = await monitoringApi.getLiveMonitoring(testId);
      setActiveCandidates(liveResponse.data.activeCandidates || []);

      // Get test stats
      const statsResponse = await monitoringApi.getTestMonitoring(testId);
      setStats(statsResponse.data.candidates || []);

    } catch (error) {
      console.error('Load monitoring data error:', error);
      setAlert({
        type: 'error',
        message: 'Failed to load monitoring data',
      });
    } finally {
      setLoading(false);
    }
  };

  // Listen for real-time events
  useEffect(() => {
    if (!socket) return;

    const handleSecondaryFrame = (data) => {
      const { assignmentId, frame, candidateId } = data;
      setSecondaryCameraFeeds(prev => ({
        ...prev,
        [assignmentId]: { ...prev[assignmentId], frame, lastUpdate: new Date() },
      }));
    };

    const handleSecondaryStatus = (data) => {
      const { assignmentId, candidateId, status } = data;
      // Find candidate name from stats
      setSecondaryCameraFeeds(prev => ({
        ...prev,
        [assignmentId]: { ...prev[assignmentId], status, lastUpdate: new Date() },
      }));
    };

    on('secondary_camera_frame', handleSecondaryFrame);
    on('secondary_camera_status', handleSecondaryStatus);

    const handleCandidateEvent = (data) => {
      console.log('📊 Real-time event:', data);

      // Add to recent events
      setRecentEvents((prev) => [
        {
          ...data,
          id: Date.now(),
        },
        ...prev.slice(0, 49), // Keep last 50 events
      ]);

      // Update stats
      loadMonitoringData();
    };

    const handleCandidateActive = (data) => {
      // Update last activity timestamp
      setActiveCandidates((prev) =>
        prev.map((c) =>
          c.candidate_id === data.candidateId
            ? { ...c, last_activity: data.timestamp }
            : c
        )
      );
    };

    const handleNewSnapshot = (data) => {
      console.log('📸 New snapshot:', data);
      setAlert({
        type: 'info',
        message: `New snapshot from candidate`,
      });
    };

    on('candidate_event', handleCandidateEvent);
    on('candidate_active', handleCandidateActive);
    on('new_snapshot', handleNewSnapshot);

    return () => {
      off('candidate_event', handleCandidateEvent);
      off('candidate_active', handleCandidateActive);
      off('new_snapshot', handleNewSnapshot);
      off('secondary_camera_frame', handleSecondaryFrame);
      off('secondary_camera_status', handleSecondaryStatus);
    };
  }, [socket, on, off]);

  // Auto-refresh
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(loadMonitoringData, 10000);

    return () => clearInterval(interval);
  }, [autoRefresh, testId]);

  // Flag candidate as suspicious
  const handleFlagSuspicious = async (assignmentId, candidateName) => {
    const confirmed = window.confirm(
      `Flag ${candidateName} as suspicious? This will mark them for review.`
    );

    if (!confirmed) return;

    try {
      await monitoringApi.flagSuspicious(assignmentId, 'Flagged by examiner');
      setAlert({
        type: 'success',
        message: `${candidateName} flagged as suspicious`,
      });
      loadMonitoringData();
    } catch (error) {
      setAlert({
        type: 'error',
        message: 'Failed to flag candidate',
      });
    }
  };

  // View detailed logs
  const navigate = useNavigate();

  const handleViewLogs = (assignmentId) => {
    // Navigate to detailed logs page or open modal
    navigate(`/recruiter/reports/candidate/${assignmentId}?tab=logs`);
  };

  // Get severity color
  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical':
        return 'text-red-600 bg-red-100';
      case 'high':
        return 'text-orange-600 bg-orange-100';
      case 'medium':
        return 'text-yellow-600 bg-yellow-100';
      case 'low':
        return 'text-blue-600 bg-blue-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  // Get event type icon
  const getEventIcon = (eventType) => {
    switch (eventType) {
      case 'tab_switch':
        return '🔄';
      case 'window_blur':
        return '👁️';
      case 'copy_attempt':
        return '📋';
      case 'paste_attempt':
        return '📌';
      case 'webcam_snapshot':
        return '📸';
      case 'suspicious_activity':
        return '🚨';
      default:
        return '📊';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600">Loading monitoring data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {alert && (
        <Alert
          type={alert.type}
          message={alert.message}
          onClose={() => setAlert(null)}
        />
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Live Monitoring</h2>
          <p className="text-sm text-gray-600">
            {connected ? (
              <span className="text-green-600">● Connected</span>
            ) : (
              <span className="text-red-600">● Disconnected</span>
            )}
            {' | '}
            {activeCandidates.length} active candidate(s)
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <label className="flex items-center space-x-2 text-sm">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded"
            />
            <span>Auto-refresh</span>
          </label>
          <Button onClick={loadMonitoringData} variant="outline" size="sm">
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Candidates */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Active Candidates
          </h3>

          {activeCandidates.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              No candidates currently taking the test
            </p>
          ) : (
            <div className="space-y-3">
              {activeCandidates.map((candidate) => (
                <div
                  key={candidate.assignment_id}
                  className="border border-gray-200 rounded-lg p-4"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <h4 className="font-medium text-gray-900">
                          {candidate.candidate_name}
                        </h4>
                        {candidate.is_suspicious && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                            Suspicious
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-sm text-gray-600">
                        <div>
                          <span className="font-medium">Tab Switches:</span> {candidate.total_tab_switches}
                        </div>
                        <div>
                          <span className="font-medium">Window Blurs:</span> {candidate.total_window_blurs}
                        </div>
                        <div>
                          <span className="font-medium">Total Events:</span> {candidate.total_events}
                        </div>
                        <div>
                          <span className="font-medium">Last Activity:</span>{' '}
                          {candidate.last_activity
                            ? new Date(candidate.last_activity).toLocaleTimeString()
                            : 'N/A'}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col space-y-2 ml-4">
                      <Button
                        onClick={() => handleViewLogs(candidate.assignment_id)}
                        variant="outline"
                        size="sm"
                      >
                        View Logs
                      </Button>
                      {!candidate.is_suspicious && (
                        <Button
                          onClick={() =>
                            handleFlagSuspicious(
                              candidate.assignment_id,
                              candidate.candidate_name
                            )
                          }
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:bg-red-50"
                        >
                          Flag
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Events */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Recent Events
          </h3>

          {recentEvents.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              No events logged yet
            </p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {recentEvents.map((event) => (
                <div
                  key={event.id}
                  className="border-l-4 border-gray-300 pl-3 py-2"
                  style={{
                    borderLeftColor:
                      event.severity === 'critical'
                        ? '#dc2626'
                        : event.severity === 'high'
                        ? '#ea580c'
                        : event.severity === 'medium'
                        ? '#ca8a04'
                        : '#3b82f6',
                  }}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="text-lg">{getEventIcon(event.eventType)}</span>
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${getSeverityColor(event.severity)}`}>
                          {event.severity}
                        </span>
                      </div>
                      <p className="text-sm text-gray-900 font-medium">
                        {event.eventType?.replace(/_/g, ' ')}
                      </p>
                      <p className="text-xs text-gray-600">
                        {event.eventDescription}
                      </p>
                    </div>
                    <span className="text-xs text-gray-500">
                      {new Date(event.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Secondary Camera Feeds */}
      {Object.values(secondaryCameraFeeds).some(f => f.status === 'connected') && (
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">📱 Secondary Camera Feeds</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Object.entries(secondaryCameraFeeds).filter(([, f]) => f.status === 'connected').map(([assignmentId, feedData]) => (
              <div key={assignmentId} className="border border-gray-200 rounded-lg overflow-hidden">
                {feedData.frame ? (
                  <img
                    src={feedData.frame}
                    alt={`Secondary camera ${assignmentId}`}
                    className="w-full h-36 object-cover"
                  />
                ) : (
                  <div className="w-full h-36 bg-gray-900 flex items-center justify-center">
                    <span className="text-gray-500 text-xs">Waiting for feed...</span>
                  </div>
                )}
                <div className="p-2 bg-gray-50 flex items-center justify-between">
                  <span className="text-xs text-gray-600">Assignment #{assignmentId}</span>
                  <span className={`text-xs font-medium px-1.5 py-0.5 rounded-full ${
                    feedData.status === 'connected'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-700'
                  }`}>
                    {feedData.status === 'connected' ? '● Live' : '○ Off'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Statistics Table */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Candidate Statistics
        </h3>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Candidate
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tab Switches
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Window Blurs
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Copy/Paste
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Critical Events
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {stats.map((candidate) => (
                <tr key={candidate.assignment_id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {candidate.candidate_name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {candidate.tab_switches || 0}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {candidate.window_blurs || 0}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {(candidate.copy_attempts || 0) + (candidate.paste_attempts || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {candidate.critical_events > 0 ? (
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                        {candidate.critical_events}
                      </span>
                    ) : (
                      <span className="text-sm text-gray-500">0</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {candidate.is_suspicious ? (
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                        Suspicious
                      </span>
                    ) : (
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Normal
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <Button
                      onClick={() => handleViewLogs(candidate.assignment_id)}
                      variant="link"
                      size="sm"
                    >
                      View Details
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default MonitoringPanel;