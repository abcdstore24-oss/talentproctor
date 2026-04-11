/**
 * ReportsPage.jsx
 * Recruiter reports dashboard - shows test statistics and candidates
 */

import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import * as reportsApi from '../../api/reportsApi';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';

const ReportsPage = () => {
  const { testId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState(null);
  const [alert, setAlert] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all'); // all, completed, in_progress
  const [sortBy, setSortBy] = useState('percentage'); // percentage, name, completedAt

  useEffect(() => {
    loadReport();
  }, [testId]);

  const loadReport = async () => {
    try {
      setLoading(true);
      const response = await reportsApi.getTestReport(testId);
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

  const getFilteredCandidates = () => {
    if (!report) return [];

    let filtered = report.candidates;

    // Filter by status
    if (filterStatus !== 'all') {
      filtered = filtered.filter(c => c.status === filterStatus);
    }

    // Sort
    filtered = [...filtered].sort((a, b) => {
      if (sortBy === 'percentage') {
        return (b.percentage || 0) - (a.percentage || 0);
      } else if (sortBy === 'name') {
        return a.name.localeCompare(b.name);
      } else if (sortBy === 'completedAt') {
        return new Date(b.completedAt || 0) - new Date(a.completedAt || 0);
      }
      return 0;
    });

    return filtered;
  };

  const handleViewDetails = (assignmentId) => {
    navigate(`/recruiter/reports/candidate/${assignmentId}`);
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
          <Button onClick={() => navigate('/recruiter/dashboard')}>
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  const { test, statistics, proctoring, candidates } = report;
  const filteredCandidates = getFilteredCandidates();

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container-custom">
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
            onClick={() => navigate('/recruiter/dashboard')}
            variant="outline"
            className="mb-4"
          >
            ← Back to Dashboard
          </Button>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            📊 Test Report
          </h1>
          <p className="text-xl text-gray-600">{test.testTitle}</p>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          {/* Total Candidates */}
          <div className="card">
            <div className="text-sm text-gray-600 mb-1">Total Candidates</div>
            <div className="text-3xl font-bold text-gray-900">
              {statistics.totalCandidates}
            </div>
            <div className="mt-2 text-sm text-gray-500">
              <span className="text-green-600">{statistics.completed} completed</span>
              {' • '}
              <span className="text-yellow-600">{statistics.inProgress} in progress</span>
            </div>
          </div>

          {/* Average Score */}
          <div className="card">
            <div className="text-sm text-gray-600 mb-1">Average Score</div>
            <div className="text-3xl font-bold text-primary-600">
              {statistics.averageScore}%
            </div>
            <div className="mt-2 text-sm text-gray-500">
              High: {statistics.highestScore}% • Low: {statistics.lowestScore}%
            </div>
          </div>

          {/* Pass Rate */}
          <div className="card">
            <div className="text-sm text-gray-600 mb-1">Pass Rate</div>
            <div className="text-3xl font-bold text-green-600">
              {statistics.passRate}%
            </div>
            <div className="mt-2 text-sm text-gray-500">
              {statistics.passedCount} / {statistics.completed} passed
            </div>
          </div>

          {/* Proctoring Alerts */}
          <div className="card">
            <div className="text-sm text-gray-600 mb-1">Proctoring Alerts</div>
            <div className="text-3xl font-bold text-red-600">
              {proctoring.suspiciousCandidates}
            </div>
            <div className="mt-2 text-sm text-gray-500">
              {proctoring.highViolations} high violations
            </div>
          </div>
        </div>

        {/* Score Distribution */}
        <div className="card mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Score Distribution
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {Object.entries(statistics.scoreDistribution).map(([range, count]) => (
              <div key={range} className="text-center">
                <div className="text-2xl font-bold text-gray-900">{count}</div>
                <div className="text-xs text-gray-600">{range}%</div>
              </div>
            ))}
          </div>
        </div>

        {/* Candidates List */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Candidates ({filteredCandidates.length})
            </h3>
            <div className="flex space-x-3">
              {/* Filter */}
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
              >
                <option value="all">All Status</option>
                <option value="completed">Completed</option>
                <option value="in_progress">In Progress</option>
                <option value="assigned">Not Started</option>
              </select>

              {/* Sort */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
              >
                <option value="percentage">Sort by Score</option>
                <option value="name">Sort by Name</option>
                <option value="completedAt">Sort by Completion</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                    Candidate
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                    Score
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                    Violations
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                    Completed At
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-600 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredCandidates.map((candidate) => (
                  <tr key={candidate.assignmentId} className="hover:bg-gray-50">
                    <td className="px-4 py-4">
                      <div>
                        <div className="font-medium text-gray-900">
                          {candidate.name}
                        </div>
                        <div className="text-sm text-gray-500">
                          {candidate.email}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        candidate.status === 'completed'
                          ? 'bg-green-100 text-green-800'
                          : candidate.status === 'in_progress'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {candidate.status === 'completed' ? 'Completed' : 
                         candidate.status === 'in_progress' ? 'In Progress' : 'Not Started'}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      {candidate.status === 'completed' ? (
                        <div>
                          <div className="font-semibold text-gray-900">
                            {candidate.percentage}%
                          </div>
                          <div className="text-xs text-gray-500">
                            {candidate.score}/{test.totalMarks}
                          </div>
                        </div>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center space-x-2 text-sm">
                        {candidate.isSuspicious && (
                          <span className="text-red-600 font-semibold">🚨 Flagged</span>
                        )}
                        {!candidate.isSuspicious && candidate.status === 'completed' && (
                          <>
                            <span className="text-gray-600">
                              🔄 {candidate.tabSwitches || 0}
                            </span>
                            <span className="text-gray-600">
                              👁️ {candidate.windowBlurs || 0}
                            </span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-600">
                      {candidate.completedAt ? (
                        new Date(candidate.completedAt).toLocaleString()
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-right">
                      {candidate.status === 'completed' && (
                        <Button
                          onClick={() => handleViewDetails(candidate.assignmentId)}
                          variant="outline"
                          size="sm"
                        >
                          View Details
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredCandidates.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500">No candidates found</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;
