/**
 * CandidateResults.jsx
 * Shows test results to candidate after submission
 */

import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import * as reportsApi from '../../api/reportsApi';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';

const CandidateResults = () => {
  const { assignmentId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState(null);
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    loadResults();
  }, [assignmentId]);

  const loadResults = async () => {
    try {
      setLoading(true);
      const response = await reportsApi.getCandidateResult(assignmentId);
      setResult(response.data);
    } catch (error) {
      console.error('Load results error:', error);
      setAlert({
        type: 'error',
        message: error.response?.data?.message || 'Failed to load results',
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your results...</p>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Results not found</p>
          <Button onClick={() => navigate('/candidate/dashboard')}>
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  const { assignment, statistics, proctoring } = result;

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
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-r from-primary-500 to-primary-600 text-white text-4xl mb-4">
            {assignment.passed ? '🎉' : '📝'}
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Test {assignment.passed ? 'Completed Successfully!' : 'Completed'}
          </h1>
          <p className="text-gray-600">{assignment.testTitle}</p>
        </div>

        {/* Score Card */}
        <div className="card max-w-4xl mx-auto mb-6">
          <div className="text-center py-8">
            <div className="mb-6">
              <div className="text-6xl font-bold text-gray-900 mb-2">
                {assignment.percentage}%
              </div>
              <div className="text-xl text-gray-600">
                {assignment.score} / {assignment.totalMarks} marks
              </div>
            </div>

            <div className={`inline-block px-6 py-3 rounded-full font-semibold text-lg ${
              assignment.passed
                ? 'bg-green-100 text-green-800'
                : 'bg-red-100 text-red-800'
            }`}>
              {assignment.passed ? '✅ Passed' : '❌ Not Passed'}
            </div>
          </div>

          {/* Performance Breakdown */}
          <div className="border-t pt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              📊 Performance Breakdown
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Overall */}
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="text-sm text-gray-600 mb-1">Overall Accuracy</div>
                <div className="text-2xl font-bold text-gray-900">
                  {statistics.accuracy}%
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {statistics.correctAnswers}/{statistics.totalQuestions} correct
                </div>
              </div>

              {/* MCQ */}
              {statistics.mcq.total > 0 && (
                <div className="bg-blue-50 rounded-lg p-4">
                  <div className="text-sm text-gray-600 mb-1">MCQ Questions</div>
                  <div className="text-2xl font-bold text-blue-900">
                    {statistics.mcq.accuracy}%
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    {statistics.mcq.correct}/{statistics.mcq.total} correct
                  </div>
                </div>
              )}

              {/* Coding */}
              {statistics.coding.total > 0 && (
                <div className="bg-purple-50 rounded-lg p-4">
                  <div className="text-sm text-gray-600 mb-1">Coding Questions</div>
                  <div className="text-2xl font-bold text-purple-900">
                    {statistics.coding.accuracy}%
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    {statistics.coding.correct}/{statistics.coding.total} correct
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Proctoring Summary */}
          <div className="border-t pt-6 mt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              🛡️ Proctoring Summary
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">
                  {proctoring.tabSwitches}
                </div>
                <div className="text-xs text-gray-600">Tab Switches</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">
                  {proctoring.windowBlurs}
                </div>
                <div className="text-xs text-gray-600">Window Blurs</div>
              </div>
              <div className="text-center">
                <div className={`text-2xl font-bold ${
                  proctoring.status === 'Normal' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {proctoring.status}
                </div>
                <div className="text-xs text-gray-600">Status</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">
                  {Object.values(proctoring.violations || {}).reduce((a, b) => a + b, 0)}
                </div>
                <div className="text-xs text-gray-600">Total Events</div>
              </div>
            </div>
          </div>
        </div>

        {/* Question-wise Results */}
        <div className="card max-w-4xl mx-auto mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            📝 Question-wise Results
          </h3>
          <div className="space-y-3">
            {result.answers.map((answer, index) => (
              <div
                key={answer.questionId}
                className={`p-4 rounded-lg border-l-4 ${
                  answer.isCorrect
                    ? 'bg-green-50 border-green-500'
                    : 'bg-red-50 border-red-500'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="font-semibold text-gray-900">
                        Question {index + 1}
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
                    <p className="text-sm text-gray-700 mb-2">{answer.questionText}</p>
                    {answer.questionType === 'mcq' && (
                      <div className="text-sm">
                        <span className="text-gray-600">Your answer: </span>
                        <span className={answer.isCorrect ? 'text-green-700 font-medium' : 'text-red-700 font-medium'}>
                          {answer.selectedOption?.toUpperCase() || 'Not answered'}
                        </span>
                        {!answer.isCorrect && answer.correctOption && (
                          <>
                            <span className="text-gray-600 ml-4">Correct answer: </span>
                            <span className="text-green-700 font-medium">
                              {answer.correctOption.toUpperCase()}
                            </span>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="ml-4">
                    {answer.isCorrect ? (
                      <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center text-white">
                        ✓
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-red-500 flex items-center justify-center text-white">
                        ✗
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="text-center">
          <Button
            onClick={() => navigate('/candidate/dashboard')}
            variant="primary"
            size="lg"
          >
            Back to Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
};

export default CandidateResults;
