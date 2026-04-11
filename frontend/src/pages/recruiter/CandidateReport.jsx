/**
 * CandidateReport.jsx
 * Detailed candidate report for recruiters
 */

import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import * as reportsApi from '../../api/reportsApi';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';

const CandidateReport = () => {
  const { assignmentId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState(null);
  const [alert, setAlert] = useState(null);
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'answers');

  useEffect(() => {
    loadReport();
  }, [assignmentId]);

  const loadReport = async () => {
    try {
      setLoading(true);
      const response = await reportsApi.getDetailedCandidateReport(assignmentId);
      setReport(response.data);
    } catch (error) {
      console.error('Load report error:', error);
      setAlert({
        type: 'error',
        message: error.response?.data?.message || 'Failed to load report',
      });
    } finally {
      setLoading(false);
    }
  };

  const getEventIcon = (eventType) => {
    const icons = {
      tab_switch: '🔄',
      window_blur: '👁️',
      copy_attempt: '📋',
      paste_attempt: '📋',
      right_click: '🖱️',
      fullscreen_exit: '🖥️',
      snapshot: '📷',
      heartbeat: '💓',
    };
    return icons[eventType] || '📝';
  };

  const getSeverityColor = (severity) => {
    const colors = {
      critical: 'text-red-600 bg-red-50',
      high: 'text-orange-600 bg-orange-50',
      medium: 'text-yellow-600 bg-yellow-50',
      low: 'text-blue-600 bg-blue-50',
    };
    return colors[severity] || 'text-gray-600 bg-gray-50';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600">Loading report...</p>
        </div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Report not found</p>
          <Button onClick={() => navigate(-1)}>
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  const { candidate, test, result, proctoring, answers, logs, snapshots } = report;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container-custom max-w-6xl">
        {alert && (
          <Alert
            type={alert.type}
            message={alert.message}
            onClose={() => setAlert(null)}
          />
        )}

        {/* Header */}
        <div className="mb-6">
          <Button
            onClick={() => navigate(-1)}
            variant="outline"
            className="mb-4"
          >
            ← Back
          </Button>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Candidate Report
          </h1>
          <p className="text-gray-600">{test.testTitle}</p>
        </div>

        {/* Candidate Info & Result Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          {/* Candidate Info */}
          <div className="card">
            <h3 className="text-sm font-semibold text-gray-600 uppercase mb-3">
              Candidate
            </h3>
            <div className="space-y-2">
              <div>
                <div className="text-lg font-semibold text-gray-900">
                  {candidate.name}
                </div>
                <div className="text-sm text-gray-600">{candidate.email}</div>
              </div>
            </div>
          </div>

          {/* Score */}
          <div className="card">
            <h3 className="text-sm font-semibold text-gray-600 uppercase mb-3">
              Score
            </h3>
            <div className="text-4xl font-bold text-gray-900 mb-2">
              {result.percentage}%
            </div>
            <div className="text-sm text-gray-600">
              {result.score} / {test.totalMarks} marks
            </div>
            <div className={`mt-3 inline-block px-3 py-1 rounded-full text-sm font-semibold ${
              result.passed ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
            }`}>
              {result.passed ? 'Passed' : 'Failed'}
            </div>
          </div>

          {/* Proctoring */}
          <div className="card">
            <h3 className="text-sm font-semibold text-gray-600 uppercase mb-3">
              Proctoring
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Tab Switches:</span>
                <span className="font-semibold">{proctoring.tabSwitches}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Window Blurs:</span>
                <span className="font-semibold">{proctoring.windowBlurs}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Webcam:</span>
                <span className={proctoring.webcamVerified ? 'text-green-600' : 'text-red-600'}>
                  {proctoring.webcamVerified ? 'Verified' : 'Not Verified'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Status:</span>
                <span className={proctoring.isSuspicious ? 'text-red-600 font-semibold' : 'text-green-600'}>
                  {proctoring.isSuspicious ? '🚨 Suspicious' : '✅ Normal'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="card mb-6">
          <div className="border-b border-gray-200">
            <div className="flex space-x-8">
              <button
                onClick={() => setActiveTab('answers')}
                className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'answers'
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Answers ({answers.length})
              </button>
              <button
                onClick={() => setActiveTab('logs')}
                className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'logs'
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Proctoring Logs ({logs.length})
              </button>
              <button
                onClick={() => setActiveTab('snapshots')}
                className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'snapshots'
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Snapshots ({snapshots.length})
              </button>
            </div>
          </div>

          <div className="p-6">
            {/* Answers Tab */}
            {activeTab === 'answers' && (
              <div className="space-y-4">
                {answers.map((answer, index) => (
                  <div
                    key={answer.questionNumber}
                    className={`p-4 rounded-lg border-l-4 ${
                      answer.isCorrect
                        ? 'bg-green-50 border-green-500'
                        : 'bg-red-50 border-red-500'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold text-gray-900">
                          Q{answer.questionNumber}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                          answer.questionType === 'mcq'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-purple-100 text-purple-800'
                        }`}>
                          {answer.questionType.toUpperCase()}
                        </span>
                        <span className="text-sm text-gray-600">
                          {answer.marksObtained}/{answer.marks} marks
                        </span>
                      </div>
                      <div>
                        {answer.isCorrect ? (
                          <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center text-white text-sm">
                            ✓
                          </div>
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-red-500 flex items-center justify-center text-white text-sm">
                            ✗
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <p className="text-sm text-gray-900 mb-3">{answer.questionText}</p>

                    {answer.questionType === 'mcq' && answer.options && (
                      <div className="space-y-2 text-sm">
                        {Object.entries(answer.options).map(([key, value]) => (
                          <div
                            key={key}
                            className={`p-2 rounded ${
                              key === answer.selectedOption
                                ? answer.isCorrect
                                  ? 'bg-green-100 border border-green-300'
                                  : 'bg-red-100 border border-red-300'
                                : key === answer.correctOption
                                ? 'bg-green-50 border border-green-200'
                                : 'bg-gray-50'
                            }`}
                          >
                            <span className="font-medium">{key.toUpperCase()}.</span> {value}
                            {key === answer.selectedOption && (
                              <span className="ml-2 text-xs font-semibold">
                                (Candidate's answer)
                              </span>
                            )}
                            {key === answer.correctOption && key !== answer.selectedOption && (
                              <span className="ml-2 text-xs font-semibold text-green-700">
                                (Correct answer)
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {answer.questionType === 'coding' && answer.codeAnswer && (
                      <div className="mt-3">
                        <div className="text-xs text-gray-600 mb-1">
                          Language: {answer.selectedLanguage}
                        </div>
                        <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg text-sm overflow-x-auto">
                          <code>{answer.codeAnswer}</code>
                        </pre>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Logs Tab */}
            {activeTab === 'logs' && (
              <div className="space-y-3">
                {logs.map((log, index) => (
                  <div key={log.logId} className="flex items-start space-x-4">
                    <div className="text-xs text-gray-500 w-24 flex-shrink-0 pt-1">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </div>
                    <div className={`flex-1 p-3 rounded-lg ${getSeverityColor(log.severity)}`}>
                      <div className="flex items-start">
                        <span className="text-lg mr-2">{getEventIcon(log.eventType)}</span>
                        <div className="flex-1">
                          <div className="font-medium text-sm mb-1">
                            {log.eventType.replace(/_/g, ' ').toUpperCase()}
                          </div>
                          <div className="text-sm">{log.description}</div>
                          {log.snapshotUrl && (
                            <div className="mt-2">
                              <img
                                src={`${import.meta.env.VITE_API_URL}${log.snapshotUrl}`}
                                alt="Snapshot"
                                className="w-32 h-24 object-cover rounded border border-gray-300"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                {logs.length === 0 && (
                  <div className="text-center py-12 text-gray-500">
                    No proctoring logs found
                  </div>
                )}
              </div>
            )}

            {/* Snapshots Tab */}
            {activeTab === 'snapshots' && (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {snapshots.map((snapshot, index) => (
                  <div key={index} className="rounded-lg overflow-hidden border border-gray-300">
                    <img
                      src={`${import.meta.env.VITE_API_URL}${snapshot.url}`}
                      alt={`Snapshot ${index + 1}`}
                      className="w-full h-48 object-cover"
                    />
                    <div className="p-2 bg-gray-50 text-xs text-gray-600 text-center">
                      {new Date(snapshot.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                ))}
                {snapshots.length === 0 && (
                  <div className="col-span-full text-center py-12 text-gray-500">
                    No snapshots captured
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CandidateReport;