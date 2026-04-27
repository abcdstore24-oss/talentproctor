/**
 * Recruiter Dashboard
 * Complete test management interface
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import * as testApi from '../../api/testApi';
import * as candidateApi from '../../api/candidateApi';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Alert from '../../components/common/Alert';
import Modal from '../../components/common/Modal';
import MonitoringPanel from '../../components/recruiter/MonitoringPanel';

const RecruiterDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  
  // State
  const [tests, setTests] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showCandidatesModal, setShowCandidatesModal] = useState(false);
  const [selectedTestForCandidates, setSelectedTestForCandidates] = useState(null);
  const [availableCandidates, setAvailableCandidates] = useState([]);
  const [assignedCandidates, setAssignedCandidates] = useState([]);
  const [selectedCandidateIds, setSelectedCandidateIds] = useState([]);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  
  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedTest, setSelectedTest] = useState(null);
  const [showMonitoringModal, setShowMonitoringModal] = useState(false); 
  const [selectedTestForMonitoring, setSelectedTestForMonitoring] = useState(null); 
  
  // Form data
  const [formData, setFormData] = useState({
    title: '',
    duration_minutes: 60,
    questions_per_candidate: '',  
    start_time: '',
    end_time: '',
    enable_webcam: true,
    enable_second_camera: false,
    enable_location_tracking: false,
    allowed_latitude: '',
    allowed_longitude: '',
    allowed_radius: 500,
    enable_tab_switch_detection: true,
    max_tab_switches: 3,
    show_results_immediately: false,
  });
  const [fetchingLocation, setFetchingLocation] = useState(false);

  // Load data on mount
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [testsRes, statsRes] = await Promise.all([
        testApi.getAllTests(),
        testApi.getTestStats(),
      ]);
      setTests(testsRes.data.tests);
      setStats(statsRes.data.stats);
    } catch (error) {
      console.error('Load data error:', error);
      setAlert({ type: 'error', message: 'Failed to load data' });
    } finally {
      setLoading(false);
    }
  };

  // Filter tests
  const filteredTests = tests.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Create test
  const handleCreateTest = async (e) => {
    e.preventDefault();
    try {
      await testApi.createTest(formData);
      setAlert({ type: 'success', message: 'Test created successfully!' });
      setShowCreateModal(false);
      resetForm();
      loadData();
    } catch (error) {
      setAlert({ 
        type: 'error', 
        message: error.response?.data?.message || 'Failed to create test' 
      });
    }
  };

  // Edit test
  const handleEditTest = async (e) => {
    e.preventDefault();
    try {
      await testApi.updateTest(selectedTest.test_id, formData);
      setAlert({ type: 'success', message: 'Test updated successfully!' });
      setShowEditModal(false);
      setSelectedTest(null);
      loadData();
    } catch (error) {
      setAlert({ 
        type: 'error', 
        message: error.response?.data?.message || 'Failed to update test' 
      });
    }
  };

  // Delete test
  const handleDeleteTest = async () => {
    try {
      await testApi.deleteTest(selectedTest.test_id);
      setAlert({ type: 'success', message: 'Test deleted successfully!' });
      setShowDeleteModal(false);
      setSelectedTest(null);
      loadData();
    } catch (error) {
      setAlert({ 
        type: 'error', 
        message: error.response?.data?.message || 'Failed to delete test' 
      });
    }
  };

  // Publish test
  const handlePublishTest = async (testId) => {
    try {
      await testApi.publishTest(testId);
      setAlert({ type: 'success', message: 'Test published successfully!' });
      loadData();
    } catch (error) {
      setAlert({ 
        type: 'error', 
        message: error.response?.data?.message || 'Failed to publish test' 
      });
    }
  };

  const openCandidatesModal = async (test) => {
    try {
      setSelectedTestForCandidates(test);
      setShowCandidatesModal(true);
      setLoadingCandidates(true);
      
      // Load available candidates and already assigned candidates
      const [availableRes, assignedRes] = await Promise.all([
        candidateApi.getAvailableCandidates(),
        candidateApi.getTestCandidates(test.test_id),
      ]);
      
      setAvailableCandidates(availableRes.data.candidates);
      setAssignedCandidates(assignedRes.data.candidates);
      setSelectedCandidateIds([]);
    } catch (error) {
      setAlert({
        type: 'error',
        message: 'Failed to load candidates',
      });
    } finally {
      setLoadingCandidates(false);
    }
  };

  const handleAssignCandidates = async () => {
    if (selectedCandidateIds.length === 0) {
      setAlert({
        type: 'error',
        message: 'Please select at least one candidate',
      });
      return;
    }

    try {
      await candidateApi.assignCandidatesToTest(
        selectedTestForCandidates.test_id,
        selectedCandidateIds
      );
      
      setAlert({
        type: 'success',
        message: `${selectedCandidateIds.length} candidate(s) assigned successfully!`,
      });
      
      setShowCandidatesModal(false);
      setSelectedCandidateIds([]);
      
      // Optionally reload tests to update candidate count
      loadData();
    } catch (error) {
      setAlert({
        type: 'error',
        message: error.response?.data?.message || 'Failed to assign candidates',
      });
    }
  };

  const toggleCandidateSelection = (candidateId) => {
    if (selectedCandidateIds.includes(candidateId)) {
      setSelectedCandidateIds(selectedCandidateIds.filter(id => id !== candidateId));
    } else {
      setSelectedCandidateIds([...selectedCandidateIds, candidateId]);
    }
  };

  const handleRemoveCandidate = async (candidateId) => {
    if (!window.confirm('Remove this candidate from the test?')) return;

    try {
      await candidateApi.removeCandidateFromTest(
        selectedTestForCandidates.test_id,
        candidateId
      );
      
      // Reload assigned candidates
      const assignedRes = await candidateApi.getTestCandidates(
        selectedTestForCandidates.test_id
      );
      setAssignedCandidates(assignedRes.data.candidates);
      
      setAlert({
        type: 'success',
        message: 'Candidate removed successfully',
      });
    } catch (error) {
      setAlert({
        type: 'error',
        message: error.response?.data?.message || 'Failed to remove candidate',
      });
    }
  };


  // Release results — flips show_results_immediately to true for a completed test
  const handleReleaseResults = async (testId) => {
    if (!window.confirm('Release results? Candidates will immediately be able to see their scores.')) return;
    try {
      await testApi.updateTest(testId, { show_results_immediately: true });
      setAlert({ type: 'success', message: 'Results released! Candidates can now view their scores.' });
      loadData();
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to release results' });
    }
  };

  const openEditModal = (test) => {
    setSelectedTest(test);
    setFormData({
      title: test.title,
      duration_minutes: test.duration_minutes,
      questions_per_candidate: test.questions_per_candidate ?? '',
      start_time: test.start_time?.slice(0, 16) || '',
      end_time: test.end_time?.slice(0, 16) || '',
      enable_webcam: test.enable_webcam,
      enable_second_camera: test.enable_second_camera,
      enable_location_tracking: test.enable_location_tracking,
      allowed_latitude: test.allowed_latitude || '',
      allowed_longitude: test.allowed_longitude || '',
      allowed_radius: test.allowed_radius || 500,
      enable_tab_switch_detection: test.enable_tab_switch_detection,
      max_tab_switches: test.max_tab_switches,
      show_results_immediately: test.show_results_immediately ?? false,
    });
    setShowEditModal(true);
  };

  const openDeleteModal = (test) => {
    setSelectedTest(test);
    setShowDeleteModal(true);
  };

  const openMonitoringModal = (test) => {
    setSelectedTestForMonitoring(test);
    setShowMonitoringModal(true);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      duration_minutes: 60,
      questions_per_candidate: '',
      start_time: '',
      end_time: '',
      enable_webcam: true,
      enable_second_camera: false,
      enable_location_tracking: false,
      allowed_latitude: '',
      allowed_longitude: '',
      allowed_radius: 500,
      enable_tab_switch_detection: true,
      max_tab_switches: 3,
      show_results_immediately: false,
    });
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getStatusBadge = (status) => {
    const badges = {
      draft: 'badge-warning',
      scheduled: 'badge-info',
      active: 'badge-success',
      completed: 'badge-secondary',
      cancelled: 'badge-danger',
    };
    return badges[status] || 'badge-secondary';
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


  // Auto-fill location from recruiter's browser
  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }
    setFetchingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFormData(prev => ({
          ...prev,
          allowed_latitude: pos.coords.latitude.toFixed(6),
          allowed_longitude: pos.coords.longitude.toFixed(6),
        }));
        setFetchingLocation(false);
      },
      () => {
        alert('Could not get your location. Please enter coordinates manually.');
        setFetchingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="container-custom py-6 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Test Management</h1>
            <p className="mt-1 text-sm text-gray-600">Welcome back, {user?.full_name}</p>
          </div>
          <Button variant="danger" onClick={handleLogout}>
            Logout
          </Button>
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

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="card">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-primary-600" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                  <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats?.total || 0}</p>
                <p className="text-sm text-gray-600">Total Tests</p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats?.draft || 0}</p>
                <p className="text-sm text-gray-600">Draft</p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats?.scheduled || 0}</p>
                <p className="text-sm text-gray-600">Scheduled</p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-secondary-100 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-secondary-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats?.completed || 0}</p>
                <p className="text-sm text-gray-600">Completed</p>
              </div>
            </div>
          </div>
        </div>

        {/* Test Management */}
        <div className="card">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold text-gray-900">My Tests</h2>
            <Button onClick={() => setShowCreateModal(true)}>
              + Create New Test
            </Button>
          </div>

          {/* Search and Filter */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <Input
              type="text"
              placeholder="Search by test title..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input"
            >
              <option value="all">All Status</option>
              <option value="draft">Draft</option>
              <option value="scheduled">Scheduled</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          {/* Tests Table */}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Test</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Duration</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Questions</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Candidates</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredTests.map((test) => (
                  <tr key={test.test_id}>
                    <td className="px-6 py-4">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{test.title}</div>
                        <div className="text-sm text-gray-500">
                          {new Date(test.start_time).toLocaleDateString()}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {test.duration_minutes} min
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`badge ${getStatusBadge(test.status)}`}>
                        {test.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {test.question_count || 0}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {test.candidate_count || 0}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button
                        onClick={() => navigate(`/recruiter/tests/${test.test_id}/questions`)}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        Questions
                      </button>
                      <button
                        onClick={() => openCandidatesModal(test)}
                        className="text-purple-600 hover:text-purple-900"
                      >
                        Candidates
                      </button>
                      <button
                        onClick={() => openEditModal(test)}
                        className="text-primary-600 hover:text-primary-900"
                      >
                        Edit
                      </button>
                      {['scheduled', 'active'].includes(test.status) && (
                        <button
                          onClick={() => openMonitoringModal(test)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          📊 Monitor
                        </button>
                      )}

                      <Button
                        onClick={() => navigate(`/recruiter/reports/${test.test_id}`)}
                        variant="outline"
                        size="sm"
                      >
                        📊 View Report
                      </Button>

                      {test.status === 'draft' && test.question_count > 0 && (
                        <button
                          onClick={() => handlePublishTest(test.test_id)}
                          className="text-secondary-600 hover:text-secondary-900"
                        >
                          Publish
                        </button>
                      )}
                      {test.status === 'completed' && !test.show_results_immediately && (
                        <button
                          onClick={() => handleReleaseResults(test.test_id)}
                          className="text-green-600 hover:text-green-900 font-medium"
                          title="Release results to candidates"
                        >
                          🔓 Release Results
                        </button>
                      )}
                      <button
                        onClick={() => openDeleteModal(test)}
                        className="text-red-600 hover:text-red-900"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredTests.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                No tests found
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Create Test Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create New Test"
      >
        <form onSubmit={handleCreateTest} className="space-y-4">
          <Input
            label="Test Title"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="e.g., JavaScript Developer Assessment"
            required
          />
          
          <Input
            label="Duration (minutes)"
            type="number"
            value={formData.duration_minutes}
            onChange={(e) => setFormData({ ...formData, duration_minutes: parseInt(e.target.value) })}
            min="1"
            max="600"
            required
          />
          
          <div>
            <Input
              label="Questions per Candidate (optional)"
              type="number"
              value={formData.questions_per_candidate}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  questions_per_candidate: e.target.value === '' ? '' : parseInt(e.target.value),
                })
              }
              min="1"
              placeholder="Leave blank = show all questions"
            />
            <p className="text-xs text-gray-500 mt-1">
              Only applies to tests <strong>without sections</strong>. For section-based tests,
              set "questions to pick" per section in the question editor instead.
            </p>
          </div>

          <Input
            label="Start Time"
            type="datetime-local"
            value={formData.start_time}
            onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
            required
          />
          
          <Input
            label="End Time"
            type="datetime-local"
            value={formData.end_time}
            onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
            required
          />

          <div className="space-y-2">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={formData.enable_webcam}
                onChange={(e) => setFormData({ ...formData, enable_webcam: e.target.checked })}
                className="rounded border-gray-300"
              />
              <span className="text-sm text-gray-700">Enable Webcam Monitoring</span>
            </label>
            
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={formData.enable_second_camera}
                onChange={(e) => setFormData({ ...formData, enable_second_camera: e.target.checked })}
                className="rounded border-gray-300"
              />
              <span className="text-sm text-gray-700">Enable Second Camera (Mobile)</span>
            </label>

            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={formData.enable_tab_switch_detection}
                onChange={(e) => setFormData({ ...formData, enable_tab_switch_detection: e.target.checked })}
                className="rounded border-gray-300"
              />
              <span className="text-sm text-gray-700">Detect Tab Switching</span>
            </label>

            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={formData.enable_location_tracking}
                onChange={(e) => setFormData({ ...formData, enable_location_tracking: e.target.checked })}
                className="rounded border-gray-300"
              />
              <span className="text-sm text-gray-700">Enable Location Verification</span>
            </label>

            {/* Location fields — shown only when location tracking is enabled */}
            {formData.enable_location_tracking && (
              <div className="mt-3 p-4 bg-blue-50 border border-blue-200 rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-blue-800">📍 Allowed Location</p>
                  <button
                    type="button"
                    onClick={useCurrentLocation}
                    disabled={fetchingLocation}
                    className="text-xs bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 disabled:opacity-50"
                  >
                    {fetchingLocation ? 'Getting...' : '📡 Use My Location'}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-blue-700 mb-1">Latitude</label>
                    <input
                      type="number"
                      step="0.000001"
                      placeholder="e.g. 26.712345"
                      value={formData.allowed_latitude}
                      onChange={(e) => setFormData({ ...formData, allowed_latitude: e.target.value })}
                      className="w-full border border-blue-300 rounded px-2 py-1 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-blue-700 mb-1">Longitude</label>
                    <input
                      type="number"
                      step="0.000001"
                      placeholder="e.g. 88.123456"
                      value={formData.allowed_longitude}
                      onChange={(e) => setFormData({ ...formData, allowed_longitude: e.target.value })}
                      className="w-full border border-blue-300 rounded px-2 py-1 text-sm"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-blue-700 mb-1">
                    Allowed Radius: <strong>{formData.allowed_radius}m</strong>
                  </label>
                  <input
                    type="range"
                    min="100"
                    max="5000"
                    step="100"
                    value={formData.allowed_radius}
                    onChange={(e) => setFormData({ ...formData, allowed_radius: parseInt(e.target.value) })}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-blue-600 mt-1">
                    <span>100m</span><span>5000m</span>
                  </div>
                </div>
              </div>
            )}


            {/* Results visibility */}
            <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg">
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={formData.show_results_immediately}
                  onChange={(e) => setFormData({ ...formData, show_results_immediately: e.target.checked })}
                  className="rounded border-gray-300"
                />
                <div>
                  <span className="text-sm font-medium text-green-800">Show Results Immediately</span>
                  <p className="text-xs text-green-600 mt-0.5">
                    {formData.show_results_immediately
                      ? 'Candidates will see their score right after submitting'
                      : 'Results will be hidden until you manually release them'}
                  </p>
                </div>
              </label>
            </div>
          </div>

          <div className="flex space-x-3">
            <Button type="submit" fullWidth>Create Test</Button>
            <Button 
              type="button" 
              variant="outline" 
              fullWidth 
              onClick={() => setShowCreateModal(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Test Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Test"
      >
        <form onSubmit={handleEditTest} className="space-y-4">
          <Input
            label="Test Title"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            required
          />
          
          <Input
            label="Duration (minutes)"
            type="number"
            value={formData.duration_minutes}
            onChange={(e) => setFormData({ ...formData, duration_minutes: parseInt(e.target.value) })}
            min="1"
            max="600"
            required
          />
          
          <Input
            label="Start Time"
            type="datetime-local"
            value={formData.start_time}
            onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
            required
          />
          
          <Input
            label="End Time"
            type="datetime-local"
            value={formData.end_time}
            onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
            required
          />

          <div className="flex space-x-3">
            <Button type="submit" fullWidth>Update Test</Button>
            <Button 
              type="button" 
              variant="outline" 
              fullWidth 
              onClick={() => setShowEditModal(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Confirm Delete"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-gray-600">
            Are you sure you want to delete <strong>{selectedTest?.title}</strong>? 
            This will also delete all questions and cannot be undone.
          </p>
          <div className="flex space-x-3">
            <Button variant="danger" fullWidth onClick={handleDeleteTest}>
              Delete
            </Button>
            <Button 
              variant="outline" 
              fullWidth 
              onClick={() => setShowDeleteModal(false)}
            >
              Cancel
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showCandidatesModal}
        onClose={() => setShowCandidatesModal(false)}
        title={`Manage Candidates - ${selectedTestForCandidates?.title}`}
        size="xl"
      >
        {loadingCandidates ? (
          <div className="text-center py-8">
            <div className="spinner mx-auto mb-4"></div>
            <p className="text-gray-600">Loading candidates...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Assigned Candidates */}
            <div>
              <h3 className="text-lg font-semibold mb-3">
                Assigned Candidates ({assignedCandidates.length})
              </h3>

              {assignedCandidates.length === 0 ? (
                <p className="text-sm text-gray-500">No candidates assigned</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {assignedCandidates.map((candidate) => (
                    <div
                      key={candidate.candidate_id}
                      className="flex justify-between items-center p-3 bg-primary-50 rounded"
                    >
                      <div>
                        <p className="font-medium">{candidate.full_name}</p>
                        <p className="text-sm text-gray-600">{candidate.email}</p>
                      </div>

                      {!candidate.started_at && (
                        <button
                          onClick={() => handleRemoveCandidate(candidate.candidate_id)}
                          className="text-red-600"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <hr />

            {/* Available Candidates */}
            <div>
              <h3 className="text-lg font-semibold mb-3">Assign New Candidates</h3>

              <div className="space-y-2 max-h-64 overflow-y-auto">
                {availableCandidates
                  .filter(
                    (c) => !assignedCandidates.find((ac) => ac.candidate_id === c.user_id)
                  )
                  .map((candidate) => (
                    <div
                      key={candidate.user_id}
                      onClick={() => toggleCandidateSelection(candidate.user_id)}
                      className={`p-3 border rounded cursor-pointer ${
                        selectedCandidateIds.includes(candidate.user_id)
                          ? 'bg-primary-50 border-primary-500'
                          : ''
                      }`}
                    >
                      <p className="font-medium">{candidate.full_name}</p>
                      <p className="text-sm text-gray-600">{candidate.email}</p>
                    </div>
                  ))}
              </div>
            </div>

            <div className="flex space-x-3 pt-4">
              <Button onClick={handleAssignCandidates} fullWidth>
                Assign ({selectedCandidateIds.length})
              </Button>
              <Button
                variant="outline"
                fullWidth
                onClick={() => setShowCandidatesModal(false)}
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* ← ADD THIS MONITORING MODAL */}
      {showMonitoringModal && selectedTestForMonitoring && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg w-full max-w-7xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Live Monitoring</h2>
                <p className="text-sm text-gray-600">{selectedTestForMonitoring.test_title}</p>
              </div>
              <button
                onClick={() => {
                  setShowMonitoringModal(false);
                  setSelectedTestForMonitoring(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6">
              <MonitoringPanel testId={selectedTestForMonitoring.test_id} />
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default RecruiterDashboard;