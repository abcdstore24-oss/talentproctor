/**
 * Test Questions Management Page
 * View, add, edit, delete questions for a test
 * Updated for new schema (supported_languages and initial_codes only)
 */

import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import * as testApi from '../../api/testApi';
import * as questionApi from '../../api/questionApi';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';

const AVAILABLE_LANGUAGES = [
  {
    value: 'python',
    label: 'Python',
    icon: 'PY',
    // Template shown to candidate (function signature only)
    starter: `def functionName(param):
    # Write your solution here
    pass`,
    // Driver code (hidden from candidate) — calls function, prints result
    // __RAW_INPUT__ is auto-injected as the test case input string
    driver: `import json as _json

# Parse input and call your function
_input = _json.loads(__RAW_INPUT__)
_result = functionName(_input)   # ← replace 'functionName' with your function name

# Print result
if isinstance(_result, (list, dict)):
    print(_json.dumps(_result))
elif _result is None:
    print('null')
else:
    print(_result)`,
  },
  {
    value: 'javascript',
    label: 'JavaScript',
    icon: 'JS',
    starter: `var functionName = function(param) {
    // Write your solution here
};`,
    // __RAW_INPUT__ is auto-injected as the test case input string
    driver: `// Parse input and call your function
const _input = JSON.parse(__RAW_INPUT__);
const _result = functionName(_input);   // ← replace 'functionName' with your function name

// Print result
if (_result === null || _result === undefined) {
    console.log('null');
} else if (typeof _result === 'object') {
    console.log(JSON.stringify(_result));
} else {
    console.log(String(_result));
}`,
  },
  {
    value: 'java',
    label: 'Java',
    icon: 'JV',
    // For Java: __INPUT__ placeholder is replaced directly in the template
    // Driver field is left empty — main() in template handles everything
    starter: `import java.util.*;
import java.util.Arrays;

// Class MUST be named Solution
public class Solution {

    // Candidate writes this function
    public int[] functionName(int[] nums) {
        // Write your solution here
        return null;
    }

    public static void main(String[] args) {
        Solution sol = new Solution();
        // __INPUT__ will be replaced with actual test case input at runtime
        // Example: int[] nums = {__INPUT__};
        // int[] result = sol.functionName(nums);
        // System.out.println(Arrays.toString(result));
    }
}`,
    driver: ``,  // Empty — main() in template handles I/O
  },
  {
    value: 'cpp',
    label: 'C++',
    icon: 'C++',
    // For C++: __INPUT__ placeholder is replaced directly in template
    starter: `#include <bits/stdc++.h>
using namespace std;

// Candidate writes this function
vector<int> functionName(vector<int>& nums) {
    // Write your solution here
    return {};
}

int main() {
    // __INPUT__ will be replaced with actual test case input at runtime
    // Example: vector<int> nums = {__INPUT__};
    // auto result = functionName(nums);
    // for(auto x: result) cout << x << " ";
    return 0;
}`,
    driver: ``,  // Empty — main() in template handles I/O
  },
];

const TestQuestions = () => {
  const { testId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  // State
  const [test, setTest] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);
  
  // Modals
  const [showMCQModal, setShowMCQModal] = useState(false);
  const [showCodingModal, setShowCodingModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  
  // Active language tab for coding modal
  const [activeLanguageTab, setActiveLanguageTab] = useState(null);
  
  // MCQ Form
  const [mcqForm, setMcqForm] = useState({
    question_text: '',
    option_a: '',
    option_b: '',
    option_c: '',
    option_d: '',
    correct_option: 'a',
    marks: 1,
    difficulty: 'medium',
  });
  
  // Coding Form
  const [codingForm, setCodingForm] = useState({
    question_text: '',
    supported_languages: [],
    initial_codes: {}, // Object: { javascript: "code...", python: "code..." }
    test_cases: [{ input: '', expected_output: '', is_hidden: false }],
    marks: 5,
    difficulty: 'medium',
  });

  // Language toggle function
  const toggleLanguage = (langValue) => {
    const currentLangs = codingForm.supported_languages || [];
    const currentCodes = codingForm.initial_codes || {};
    
    if (currentLangs.includes(langValue)) {
      // Remove language
      const newLangs = currentLangs.filter(l => l !== langValue);
      const newCodes = { ...currentCodes };
      delete newCodes[langValue];
      
      setCodingForm({
        ...codingForm,
        supported_languages: newLangs,
        initial_codes: newCodes,
      });
      
      // If removed active tab, switch to first available
      if (activeLanguageTab === langValue) {
        setActiveLanguageTab(newLangs[0] || null);
      }
    } else {
      // Add language with default starter code + driver code
      const lang = AVAILABLE_LANGUAGES.find(l => l.value === langValue);
      const newCodes = {
        ...currentCodes,
        [langValue]: lang.starter,
        [`_driver_${langValue}`]: lang.driver || '',
      };
      
      setCodingForm({
        ...codingForm,
        supported_languages: [...currentLangs, langValue],
        initial_codes: newCodes,
      });
      
      // Set as active tab if first language
      if (!activeLanguageTab) {
        setActiveLanguageTab(langValue);
      }
    }
  };

  // Update initial code (template shown to candidate) for specific language
  const updateInitialCode = (langValue, code) => {
    setCodingForm({
      ...codingForm,
      initial_codes: {
        ...codingForm.initial_codes,
        [langValue]: code,
      },
    });
  };

  // Update driver code (hidden from candidate) for specific language
  const updateDriverCode = (langValue, code) => {
    setCodingForm({
      ...codingForm,
      initial_codes: {
        ...codingForm.initial_codes,
        [`_driver_${langValue}`]: code,
      },
    });
  };

  // Load test and questions
  useEffect(() => {
    loadData();
  }, [testId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [testRes, questionsRes] = await Promise.all([
        testApi.getTestById(testId),
        questionApi.getTestQuestions(testId),
      ]);
      setTest(testRes.data.test);
      setQuestions(questionsRes.data.questions);
    } catch (error) {
      console.error('Load data error:', error);
      setAlert({ type: 'error', message: 'Failed to load data' });
    } finally {
      setLoading(false);
    }
  };

  // Create MCQ question
  const handleCreateMCQ = async (e) => {
    e.preventDefault();
    try {
      await questionApi.createMCQQuestion({
        ...mcqForm,
        test_id: parseInt(testId),
      });
      setAlert({ type: 'success', message: 'MCQ question added successfully!' });
      setShowMCQModal(false);
      resetMCQForm();
      loadData();
    } catch (error) {
      setAlert({ 
        type: 'error', 
        message: error.response?.data?.message || 'Failed to add question' 
      });
    }
  };

  // Create coding question
  const handleCreateCoding = async (e) => {
    e.preventDefault();
    
    // Validate at least one language selected
    if (!codingForm.supported_languages || codingForm.supported_languages.length === 0) {
      setAlert({
        type: 'error',
        message: 'Please select at least one programming language'
      });
      return;
    }
    
    try {
      await questionApi.createCodingQuestion({
        ...codingForm,
        test_id: parseInt(testId),
      });
      setAlert({ type: 'success', message: 'Coding question added successfully!' });
      setShowCodingModal(false);
      resetCodingForm();
      loadData();
    } catch (error) {
      setAlert({ 
        type: 'error', 
        message: error.response?.data?.message || 'Failed to add question' 
      });
    }
  };

  // Delete question
  const handleDeleteQuestion = async () => {
    try {
      await questionApi.deleteQuestion(selectedQuestion.question_id);
      setAlert({ type: 'success', message: 'Question deleted successfully!' });
      setShowDeleteModal(false);
      setSelectedQuestion(null);
      loadData();
    } catch (error) {
      setAlert({ 
        type: 'error', 
        message: error.response?.data?.message || 'Failed to delete question' 
      });
    }
  };

  // Add test case
  const addTestCase = () => {
    setCodingForm({
      ...codingForm,
      test_cases: [...codingForm.test_cases, { input: '', expected_output: '', is_hidden: false }],
    });
  };

  // Remove test case
  const removeTestCase = (index) => {
    const newTestCases = codingForm.test_cases.filter((_, i) => i !== index);
    setCodingForm({ ...codingForm, test_cases: newTestCases });
  };

  const resetMCQForm = () => {
    setMcqForm({
      question_text: '',
      option_a: '',
      option_b: '',
      option_c: '',
      option_d: '',
      correct_option: 'a',
      marks: 1,
      difficulty: 'medium',
    });
  };

  const resetCodingForm = () => {
    setCodingForm({
      question_text: '',
      supported_languages: [],
      initial_codes: {},
      test_cases: [{ input: '', expected_output: '', is_hidden: false }],
      marks: 5,
      difficulty: 'medium',
    });
    setActiveLanguageTab(null);
  };
  
  const openDeleteModal = (question) => {
    setSelectedQuestion(question);
    setShowDeleteModal(true);
  };

  const getDifficultyBadge = (difficulty) => {
    const badges = {
      easy: 'badge-success',
      medium: 'badge-warning',
      hard: 'badge-danger',
    };
    return badges[difficulty] || 'badge-secondary';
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

  if (!test) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Test not found</p>
          <Button onClick={() => navigate('/recruiter/dashboard')} className="mt-4">
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  const mcqCount = questions.filter(q => q.question_type === 'mcq').length;
  const codingCount = questions.filter(q => q.question_type === 'coding').length;
  const totalMarks = questions.reduce((sum, q) => sum + q.marks, 0);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="container-custom py-6">
          <div className="flex justify-between items-center mb-4">
            <div>
              <Button 
                variant="outline" 
                onClick={() => navigate('/recruiter/dashboard')}
                className="mb-2"
              >
                ← Back to Tests
              </Button>
              <h1 className="text-3xl font-bold text-gray-900">{test.title}</h1>
              <p className="mt-1 text-sm text-gray-600">
                Manage questions for this test
              </p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
            <div className="bg-primary-50 rounded-lg p-4">
              <p className="text-sm text-primary-600 font-medium">Total Questions</p>
              <p className="text-2xl font-bold text-primary-900">{questions.length}</p>
            </div>
            <div className="bg-blue-50 rounded-lg p-4">
              <p className="text-sm text-blue-600 font-medium">MCQ Questions</p>
              <p className="text-2xl font-bold text-blue-900">{mcqCount}</p>
            </div>
            <div className="bg-purple-50 rounded-lg p-4">
              <p className="text-sm text-purple-600 font-medium">Coding Questions</p>
              <p className="text-2xl font-bold text-purple-900">{codingCount}</p>
            </div>
            <div className="bg-secondary-50 rounded-lg p-4">
              <p className="text-sm text-secondary-600 font-medium">Total Marks</p>
              <p className="text-2xl font-bold text-secondary-900">{totalMarks}</p>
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

        {/* Add Question Buttons */}
        <div className="card mb-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-900">Add Questions</h2>
            <div className="flex space-x-3">
              <Button onClick={() => setShowMCQModal(true)}>
                + Add MCQ Question
              </Button>
              <Button variant="secondary" onClick={() => setShowCodingModal(true)}>
                + Add Coding Question
              </Button>
            </div>
          </div>
        </div>

        {/* Questions List */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Questions</h2>

          {questions.length === 0 ? (
            <div className="text-center py-12">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p className="mt-4 text-gray-600">No questions added yet</p>
              <p className="mt-2 text-sm text-gray-500">Click the buttons above to add MCQ or Coding questions</p>
            </div>
          ) : (
            <div className="space-y-4">
              {questions.map((q, index) => (
                <div key={q.question_id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <span className="text-sm font-medium text-gray-500">Q{index + 1}</span>
                        <span className={`badge ${q.question_type === 'mcq' ? 'badge-info' : 'badge-secondary'}`}>
                          {q.question_type.toUpperCase()}
                        </span>
                        <span className={`badge ${getDifficultyBadge(q.difficulty)}`}>
                          {q.difficulty}
                        </span>
                        <span className="text-sm text-gray-500">{q.marks} marks</span>
                      </div>
                      <p className="text-gray-900 font-medium mb-2">{q.question_text}</p>
                      
                      {q.question_type === 'mcq' && (
                        <div className="grid grid-cols-2 gap-2 mt-2 text-sm">
                          <div className={`p-2 rounded ${q.correct_option === 'a' ? 'bg-green-50 border border-green-200' : 'bg-gray-50'}`}>
                            A. {q.option_a}
                          </div>
                          <div className={`p-2 rounded ${q.correct_option === 'b' ? 'bg-green-50 border border-green-200' : 'bg-gray-50'}`}>
                            B. {q.option_b}
                          </div>
                          <div className={`p-2 rounded ${q.correct_option === 'c' ? 'bg-green-50 border border-green-200' : 'bg-gray-50'}`}>
                            C. {q.option_c}
                          </div>
                          <div className={`p-2 rounded ${q.correct_option === 'd' ? 'bg-green-50 border border-green-200' : 'bg-gray-50'}`}>
                            D. {q.option_d}
                          </div>
                        </div>
                      )}

                      {q.question_type === 'coding' && (
                        <div className="mt-2 text-sm text-gray-600 space-y-1">
                          <p>
                            <strong>Languages:</strong>{' '}
                            {q.supported_languages && q.supported_languages.length > 0 ? (
                              <span className="inline-flex flex-wrap gap-1">
                                {q.supported_languages.map((lang) => (
                                  <span
                                    key={lang}
                                    className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800"
                                  >
                                    {lang.toUpperCase()}
                                  </span>
                                ))}
                              </span>
                            ) : (
                              <span className="text-gray-400">No languages specified</span>
                            )}
                          </p>
                          <p><strong>Test Cases:</strong> {q.test_cases?.length || 0}</p>
                          {q.initial_codes && Object.keys(q.initial_codes).filter(k => !k.startsWith('_driver_')).length > 0 && (
                            <p>
                              <strong>Has Starter Code:</strong>{' '}
                              {Object.keys(q.initial_codes).filter(k => !k.startsWith('_driver_')).map(k => k.toUpperCase()).join(', ')}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                    
                    <button
                      onClick={() => openDeleteModal(q)}
                      className="text-red-600 hover:text-red-900 ml-4"
                    >
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* MCQ Modal */}
      <Modal
        isOpen={showMCQModal}
        onClose={() => setShowMCQModal(false)}
        title="Add MCQ Question"
        size="lg"
      >
        <form onSubmit={handleCreateMCQ} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Question Text</label>
            <textarea
              value={mcqForm.question_text}
              onChange={(e) => setMcqForm({ ...mcqForm, question_text: e.target.value })}
              className="input"
              rows="3"
              placeholder="Enter your question..."
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Option A"
              value={mcqForm.option_a}
              onChange={(e) => setMcqForm({ ...mcqForm, option_a: e.target.value })}
              required
            />
            <Input
              label="Option B"
              value={mcqForm.option_b}
              onChange={(e) => setMcqForm({ ...mcqForm, option_b: e.target.value })}
              required
            />
            <Input
              label="Option C"
              value={mcqForm.option_c}
              onChange={(e) => setMcqForm({ ...mcqForm, option_c: e.target.value })}
              required
            />
            <Input
              label="Option D"
              value={mcqForm.option_d}
              onChange={(e) => setMcqForm({ ...mcqForm, option_d: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Correct Option</label>
              <select
                value={mcqForm.correct_option}
                onChange={(e) => setMcqForm({ ...mcqForm, correct_option: e.target.value })}
                className="input"
              >
                <option value="a">Option A</option>
                <option value="b">Option B</option>
                <option value="c">Option C</option>
                <option value="d">Option D</option>
              </select>
            </div>

            <Input
              label="Marks"
              type="number"
              value={mcqForm.marks}
              onChange={(e) => setMcqForm({ ...mcqForm, marks: parseInt(e.target.value) })}
              min="1"
              max="100"
              required
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Difficulty</label>
              <select
                value={mcqForm.difficulty}
                onChange={(e) => setMcqForm({ ...mcqForm, difficulty: e.target.value })}
                className="input"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          <div className="flex space-x-3 pt-4">
            <Button type="submit" fullWidth>Add Question</Button>
            <Button 
              type="button" 
              variant="outline" 
              fullWidth 
              onClick={() => setShowMCQModal(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Modal>

      {/* Coding Modal */}
      <Modal
        isOpen={showCodingModal}
        onClose={() => setShowCodingModal(false)}
        title="Add Coding Question"
        size="xl"
      >
        <form onSubmit={handleCreateCoding} className="space-y-4">
          {/* Question Text */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Question Text</label>
            <textarea
              value={codingForm.question_text}
              onChange={(e) => setCodingForm({ ...codingForm, question_text: e.target.value })}
              className="input"
              rows="3"
              placeholder="Describe the coding problem..."
              required
            />
          </div>

          {/* Marks and Difficulty */}
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Marks"
              type="number"
              value={codingForm.marks}
              onChange={(e) => setCodingForm({ ...codingForm, marks: parseInt(e.target.value) })}
              min="1"
              max="100"
              required
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Difficulty</label>
              <select
                value={codingForm.difficulty}
                onChange={(e) => setCodingForm({ ...codingForm, difficulty: e.target.value })}
                className="input"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          {/* Language Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Supported Languages * (Select at least one)
            </label>
            <div className="grid grid-cols-5 gap-2">
              {AVAILABLE_LANGUAGES.map((lang) => {
                const isSelected = (codingForm.supported_languages || []).includes(lang.value);
                return (
                  <button
                    key={lang.value}
                    type="button"
                    onClick={() => toggleLanguage(lang.value)}
                    className={`
                      px-3 py-2 rounded-lg border-2 text-sm font-medium transition-all
                      ${
                        isSelected
                          ? 'border-primary-500 bg-primary-50 text-primary-700'
                          : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'
                      }
                    `}
                  >
                    <div className="text-center">
                      <div className="text-xs font-bold">{lang.icon}</div>
                      <div className="text-xs">{lang.label}</div>
                    </div>
                  </button>
                );
              })}
            </div>
            {codingForm.supported_languages && codingForm.supported_languages.length === 0 && (
              <p className="mt-1 text-sm text-red-600">Please select at least one language</p>
            )}
          </div>

          {/* Code Editors Per Language (Template + Driver) */}
          {codingForm.supported_languages && codingForm.supported_languages.length > 0 && (
            <div className="space-y-3">
              {/* Language Tabs */}
              <div className="flex space-x-1 border-b border-gray-200">
                {codingForm.supported_languages.map((langValue) => {
                  const lang = AVAILABLE_LANGUAGES.find(l => l.value === langValue);
                  const isActive = activeLanguageTab === langValue;
                  return (
                    <button
                      key={langValue}
                      type="button"
                      onClick={() => setActiveLanguageTab(langValue)}
                      className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                        isActive
                          ? 'bg-white text-primary-600 border-b-2 border-primary-600'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      {lang.icon} {lang.label}
                    </button>
                  );
                })}
              </div>

              {/* Editors for Active Language */}
              {activeLanguageTab && (() => {
                const lang = AVAILABLE_LANGUAGES.find(l => l.value === activeLanguageTab);
                return (
                  <div className="space-y-3">
                    {/* Template Code (shown to candidate) */}
                    <div className="border border-gray-200 rounded-lg p-3 bg-gray-50">
                      <div className="mb-2 flex justify-between items-center">
                        <span className="text-xs font-semibold text-gray-700">
                          📄 Template Code <span className="font-normal text-gray-500">(shown to candidate)</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => updateInitialCode(activeLanguageTab, lang.starter)}
                          className="text-xs text-primary-600 hover:text-primary-700"
                        >
                          Reset to default
                        </button>
                      </div>
                      <textarea
                        value={codingForm.initial_codes[activeLanguageTab] || ''}
                        onChange={(e) => updateInitialCode(activeLanguageTab, e.target.value)}
                        className="input font-mono text-sm"
                        rows="8"
                        placeholder="Function signature/template shown to candidate..."
                        style={{ fontFamily: 'monospace', fontSize: '13px' }}
                      />
                    </div>

                    {/* Driver Code (hidden from candidate) */}
                    <div className="border border-orange-200 rounded-lg p-3 bg-orange-50">
                      <div className="mb-2 flex justify-between items-center">
                        <span className="text-xs font-semibold text-orange-700">
                          ⚙️ Driver Code <span className="font-normal text-orange-600">(hidden — calls function, prints result)</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => updateDriverCode(activeLanguageTab, lang.driver || '')}
                          className="text-xs text-orange-600 hover:text-orange-700"
                        >
                          Reset to default
                        </button>
                      </div>
                      <textarea
                        value={codingForm.initial_codes[`_driver_${activeLanguageTab}`] || ''}
                        onChange={(e) => updateDriverCode(activeLanguageTab, e.target.value)}
                        className="w-full border border-orange-300 rounded-lg p-2 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-white"
                        rows="8"
                        placeholder={
                          activeLanguageTab === 'java' || activeLanguageTab === 'cpp'
                            ? 'Leave empty for Java/C++ — use __INPUT__ in the template above instead'
                            : 'Driver code that calls your function and prints result...'
                        }
                        style={{ fontFamily: 'monospace', fontSize: '13px' }}
                      />
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Test Cases */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-sm font-medium text-gray-700">Test Cases *</label>
              <button
                type="button"
                onClick={addTestCase}
                className="text-sm text-primary-600 hover:text-primary-700"
              >
                + Add Test Case
              </button>
            </div>

            {codingForm.test_cases.map((tc, index) => (
              <div key={index} className="border border-gray-200 rounded-lg p-4 mb-3">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-gray-700">Test Case {index + 1}</span>
                  {codingForm.test_cases.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeTestCase(index)}
                      className="text-sm text-red-600 hover:text-red-700"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Input"
                    value={tc.input}
                    onChange={(e) => {
                      const newTestCases = [...codingForm.test_cases];
                      newTestCases[index].input = e.target.value;
                      setCodingForm({ ...codingForm, test_cases: newTestCases });
                    }}
                    placeholder="e.g., [1, 2, 3]"
                    required
                  />
                  <Input
                    label="Expected Output"
                    value={tc.expected_output}
                    onChange={(e) => {
                      const newTestCases = [...codingForm.test_cases];
                      newTestCases[index].expected_output = e.target.value;
                      setCodingForm({ ...codingForm, test_cases: newTestCases });
                    }}
                    placeholder="e.g., 6"
                    required
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Submit Buttons */}
          <div className="flex space-x-3 pt-4">
            <Button type="submit" fullWidth>Add Question</Button>
            <Button 
              type="button" 
              variant="outline" 
              fullWidth 
              onClick={() => {
                setShowCodingModal(false);
                resetCodingForm();
              }}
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
            Are you sure you want to delete this question? This action cannot be undone.
          </p>
          <div className="flex space-x-3">
            <Button variant="danger" fullWidth onClick={handleDeleteQuestion}>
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
    </div>
  );
};

export default TestQuestions;