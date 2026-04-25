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
import * as sectionApi from '../../api/sectionApi';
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

  const [test, setTest] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);

  const [showMCQModal, setShowMCQModal] = useState(false);
  const [showCodingModal, setShowCodingModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [activeLanguageTab, setActiveLanguageTab] = useState(null);

  const [showSectionModal, setShowSectionModal] = useState(false);
  const [showDeleteSectionModal, setShowDeleteSectionModal] = useState(false);
  const [selectedSection, setSelectedSection] = useState(null);
  const [sectionForm, setSectionForm] = useState({ title: '', description: '', questions_to_pick: '', time_limit_minutes: '' });

  const [mcqForm, setMcqForm] = useState({ question_text: '', option_a: '', option_b: '', option_c: '', option_d: '', correct_option: 'a', marks: 1, difficulty: 'medium', section_id: '' });
  const [codingForm, setCodingForm] = useState({ question_text: '', supported_languages: [], initial_codes: {}, test_cases: [{ input: '', expected_output: '', is_hidden: false }], marks: 5, difficulty: 'medium', section_id: '' });

  const toggleLanguage = (langValue) => {
    const currentLangs = codingForm.supported_languages || [];
    const currentCodes = codingForm.initial_codes || {};
    if (currentLangs.includes(langValue)) {
      const newLangs = currentLangs.filter(l => l !== langValue);
      const newCodes = { ...currentCodes };
      delete newCodes[langValue];
      setCodingForm({ ...codingForm, supported_languages: newLangs, initial_codes: newCodes });
      if (activeLanguageTab === langValue) setActiveLanguageTab(newLangs[0] || null);
    } else {
      const lang = AVAILABLE_LANGUAGES.find(l => l.value === langValue);
      const newCodes = { ...currentCodes, [langValue]: lang.starter, [`_driver_${langValue}`]: lang.driver || '' };
      setCodingForm({ ...codingForm, supported_languages: [...currentLangs, langValue], initial_codes: newCodes });
      if (!activeLanguageTab) setActiveLanguageTab(langValue);
    }
  };
  const updateInitialCode = (lv, code) => setCodingForm({ ...codingForm, initial_codes: { ...codingForm.initial_codes, [lv]: code } });
  const updateDriverCode = (lv, code) => setCodingForm({ ...codingForm, initial_codes: { ...codingForm.initial_codes, [`_driver_${lv}`]: code } });

  useEffect(() => { loadData(); }, [testId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [testRes, questionsRes, sectionsRes] = await Promise.all([
        testApi.getTestById(testId),
        questionApi.getTestQuestions(testId),
        sectionApi.getSections(testId),
      ]);
      setTest(testRes.data.test);
      setQuestions(questionsRes.data.questions);
      setSections(sectionsRes.data.sections || []);
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to load data' });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSection = async (e) => {
    e.preventDefault();
    try {
      await sectionApi.createSection(testId, {
        title: sectionForm.title,
        description: sectionForm.description || undefined,
        questions_to_pick: sectionForm.questions_to_pick ? parseInt(sectionForm.questions_to_pick) : null,
        time_limit_minutes: sectionForm.time_limit_minutes ? parseInt(sectionForm.time_limit_minutes) : null,
      });
      setAlert({ type: 'success', message: 'Section created!' });
      setShowSectionModal(false);
      setSectionForm({ title: '', description: '', questions_to_pick: '', time_limit_minutes: '' });
      loadData();
    } catch (error) {
      setAlert({ type: 'error', message: error.response?.data?.message || 'Failed to create section' });
    }
  };

  const handleDeleteSection = async () => {
    try {
      await sectionApi.deleteSection(selectedSection.section_id);
      setAlert({ type: 'success', message: 'Section deleted. Its questions are now unsectioned.' });
      setShowDeleteSectionModal(false);
      setSelectedSection(null);
      loadData();
    } catch (error) {
      setAlert({ type: 'error', message: error.response?.data?.message || 'Failed to delete section' });
    }
  };

  const handleCreateMCQ = async (e) => {
    e.preventDefault();
    try {
      await questionApi.createMCQQuestion({ ...mcqForm, test_id: parseInt(testId), section_id: mcqForm.section_id ? parseInt(mcqForm.section_id) : null });
      setAlert({ type: 'success', message: 'MCQ question added!' });
      setShowMCQModal(false);
      resetMCQForm();
      loadData();
    } catch (error) {
      setAlert({ type: 'error', message: error.response?.data?.message || 'Failed to add question' });
    }
  };

  const handleCreateCoding = async (e) => {
    e.preventDefault();
    if (!codingForm.supported_languages || codingForm.supported_languages.length === 0) {
      setAlert({ type: 'error', message: 'Please select at least one programming language' });
      return;
    }
    try {
      await questionApi.createCodingQuestion({ ...codingForm, test_id: parseInt(testId), section_id: codingForm.section_id ? parseInt(codingForm.section_id) : null });
      setAlert({ type: 'success', message: 'Coding question added!' });
      setShowCodingModal(false);
      resetCodingForm();
      loadData();
    } catch (error) {
      setAlert({ type: 'error', message: error.response?.data?.message || 'Failed to add question' });
    }
  };

  const handleDeleteQuestion = async () => {
    try {
      await questionApi.deleteQuestion(selectedQuestion.question_id);
      setAlert({ type: 'success', message: 'Question deleted!' });
      setShowDeleteModal(false);
      setSelectedQuestion(null);
      loadData();
    } catch (error) {
      setAlert({ type: 'error', message: error.response?.data?.message || 'Failed to delete question' });
    }
  };

  const addTestCase = () => setCodingForm({ ...codingForm, test_cases: [...codingForm.test_cases, { input: '', expected_output: '', is_hidden: false }] });
  const removeTestCase = (i) => setCodingForm({ ...codingForm, test_cases: codingForm.test_cases.filter((_, idx) => idx !== i) });
  const resetMCQForm = () => setMcqForm({ question_text: '', option_a: '', option_b: '', option_c: '', option_d: '', correct_option: 'a', marks: 1, difficulty: 'medium', section_id: '' });
  const resetCodingForm = () => { setCodingForm({ question_text: '', supported_languages: [], initial_codes: {}, test_cases: [{ input: '', expected_output: '', is_hidden: false }], marks: 5, difficulty: 'medium', section_id: '' }); setActiveLanguageTab(null); };
  const openDeleteModal = (q) => { setSelectedQuestion(q); setShowDeleteModal(true); };
  const getDifficultyBadge = (d) => ({ easy: 'badge-success', medium: 'badge-warning', hard: 'badge-danger' }[d] || 'badge-secondary');

  const questionsGrouped = () => {
    if (sections.length === 0) return [{ section: null, questions }];
    const groups = sections.map(s => ({ section: s, questions: questions.filter(q => q.section_id === s.section_id) }));
    const unsectioned = questions.filter(q => !q.section_id);
    if (unsectioned.length > 0) groups.push({ section: null, questions: unsectioned });
    return groups;
  };

  const SectionSelect = ({ value, onChange }) => sections.length > 0 ? (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">Section (optional)</label>
      <select value={value} onChange={onChange} className="input">
        <option value="">— No section —</option>
        {sections.map(s => <option key={s.section_id} value={s.section_id}>{s.title}</option>)}
      </select>
    </div>
  ) : null;

  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="spinner mx-auto"></div></div>;
  if (!test) return <div className="min-h-screen flex items-center justify-center"><Button onClick={() => navigate('/recruiter/dashboard')}>Back to Dashboard</Button></div>;

  const mcqCount = questions.filter(q => q.question_type === 'mcq').length;
  const codingCount = questions.filter(q => q.question_type === 'coding').length;
  const totalMarks = questions.reduce((sum, q) => sum + q.marks, 0);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="container-custom py-6">
          <div className="flex justify-between items-center mb-4">
            <div>
              <Button variant="outline" onClick={() => navigate('/recruiter/dashboard')} className="mb-2">← Back to Tests</Button>
              <h1 className="text-3xl font-bold text-gray-900">{test.title}</h1>
              <p className="mt-1 text-sm text-gray-600">Manage questions for this test</p>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
            <div className="bg-primary-50 rounded-lg p-4"><p className="text-sm text-primary-600 font-medium">Total Questions</p><p className="text-2xl font-bold text-primary-900">{questions.length}</p></div>
            <div className="bg-blue-50 rounded-lg p-4"><p className="text-sm text-blue-600 font-medium">MCQ</p><p className="text-2xl font-bold text-blue-900">{mcqCount}</p></div>
            <div className="bg-purple-50 rounded-lg p-4"><p className="text-sm text-purple-600 font-medium">Coding</p><p className="text-2xl font-bold text-purple-900">{codingCount}</p></div>
            <div className="bg-secondary-50 rounded-lg p-4"><p className="text-sm text-secondary-600 font-medium">Total Marks</p><p className="text-2xl font-bold text-secondary-900">{totalMarks}</p></div>
          </div>
        </div>
      </header>

      <main className="container-custom py-12">
        {alert && <div className="mb-6"><Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} /></div>}

        {/* Sections panel */}
        <div className="card mb-6">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Sections</h2>
              <p className="text-sm text-gray-500 mt-0.5">Optional — group questions into named sections. Leave empty for a flat list.</p>
            </div>
            <Button variant="outline" onClick={() => setShowSectionModal(true)}>+ Add Section</Button>
          </div>
          {sections.length === 0 ? (
            <p className="text-sm text-gray-400 italic">No sections — all questions shown as a flat list.</p>
          ) : (
            <div className="space-y-2">
              {sections.map((s, i) => {
                const sqCount = questions.filter(q => q.section_id === s.section_id).length;
                return (
                  <div key={s.section_id} className="flex items-center justify-between border border-gray-200 rounded-lg px-4 py-3 bg-gray-50">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-gray-400 w-5">{i + 1}</span>
                      <div>
                        <p className="font-medium text-gray-900">{s.title}</p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {sqCount} question{sqCount !== 1 ? 's' : ''}
                          {s.questions_to_pick ? ` · picks ${s.questions_to_pick} randomly per candidate` : ' · all questions shown'}
                          {s.time_limit_minutes ? ` · ${s.time_limit_minutes} min limit` : ''}
                        </p>
                      </div>
                    </div>
                    <button onClick={() => { setSelectedSection(s); setShowDeleteSectionModal(true); }} className="text-red-400 hover:text-red-600 ml-4">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Add question buttons */}
        <div className="card mb-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-900">Add Questions</h2>
            <div className="flex space-x-3">
              <Button onClick={() => setShowMCQModal(true)}>+ Add MCQ</Button>
              <Button variant="secondary" onClick={() => setShowCodingModal(true)}>+ Add Coding</Button>
            </div>
          </div>
        </div>

        {/* Questions list grouped by section */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Questions</h2>
          {questions.length === 0 ? (
            <div className="text-center py-12">
              <p className="mt-4 text-gray-600">No questions added yet</p>
              <p className="mt-2 text-sm text-gray-500">Click the buttons above to add MCQ or Coding questions</p>
            </div>
          ) : (
            <div className="space-y-6">
              {questionsGrouped().map(({ section, questions: qs }) => (
                <div key={section?.section_id ?? 'unsectioned'}>
                  {section && (
                    <div className="flex items-center gap-3 mb-3">
                      <span className="text-sm font-semibold text-primary-700 bg-primary-50 border border-primary-200 rounded-full px-3 py-0.5">{section.title}</span>
                      {section.questions_to_pick && <span className="text-xs text-gray-500">picks {section.questions_to_pick} of {qs.length} per candidate</span>}
                    </div>
                  )}
                  {sections.length > 0 && !section && qs.length > 0 && <div className="mb-3"><span className="text-sm font-semibold text-gray-400 italic">Unsectioned</span></div>}
                  <div className="space-y-3">
                    {qs.map((q) => (
                      <div key={q.question_id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <span className="text-sm font-medium text-gray-500">Q{q.question_number}</span>
                              <span className={`badge ${q.question_type === 'mcq' ? 'badge-info' : 'badge-secondary'}`}>{q.question_type.toUpperCase()}</span>
                              <span className={`badge ${getDifficultyBadge(q.difficulty)}`}>{q.difficulty}</span>
                              <span className="text-sm text-gray-500">{q.marks} marks</span>
                            </div>
                            <p className="text-gray-900 font-medium mb-2">{q.question_text}</p>
                            {q.question_type === 'mcq' && (
                              <div className="grid grid-cols-2 gap-2 mt-2 text-sm">
                                {['a','b','c','d'].map(opt => (
                                  <div key={opt} className={`p-2 rounded ${q.correct_option === opt ? 'bg-green-50 border border-green-200' : 'bg-gray-50'}`}>
                                    {opt.toUpperCase()}. {q[`option_${opt}`]}
                                  </div>
                                ))}
                              </div>
                            )}
                            {q.question_type === 'coding' && (
                              <div className="mt-2 text-sm text-gray-600 space-y-1">
                                <p><strong>Languages:</strong>{' '}{q.supported_languages?.map(l => <span key={l} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800 mr-1">{l.toUpperCase()}</span>)}</p>
                                <p><strong>Test Cases:</strong> {q.test_cases?.length || 0}</p>
                              </div>
                            )}
                          </div>
                          <button onClick={() => openDeleteModal(q)} className="text-red-600 hover:text-red-900 ml-4">
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Create Section Modal */}
      <Modal isOpen={showSectionModal} onClose={() => setShowSectionModal(false)} title="Add Section" size="md">
        <form onSubmit={handleCreateSection} className="space-y-4">
          <Input label="Section Title *" value={sectionForm.title} onChange={e => setSectionForm({ ...sectionForm, title: e.target.value })} placeholder="e.g., Data Structures, SQL, Aptitude" required />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description (optional)</label>
            <textarea value={sectionForm.description} onChange={e => setSectionForm({ ...sectionForm, description: e.target.value })} className="input" rows="2" placeholder="Brief description shown to candidate..." />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Input label="Questions to pick per candidate" type="number" min="1" value={sectionForm.questions_to_pick} onChange={e => setSectionForm({ ...sectionForm, questions_to_pick: e.target.value })} placeholder="Leave blank = all" />
              <p className="text-xs text-gray-400 mt-1">Leave blank to show all questions.</p>
            </div>
            <div>
              <Input label="Section time limit (minutes)" type="number" min="1" value={sectionForm.time_limit_minutes} onChange={e => setSectionForm({ ...sectionForm, time_limit_minutes: e.target.value })} placeholder="Leave blank = no limit" />
              <p className="text-xs text-gray-400 mt-1">Leave blank to use the overall timer.</p>
            </div>
          </div>
          <div className="flex space-x-3 pt-2">
            <Button type="submit" fullWidth>Create Section</Button>
            <Button type="button" variant="outline" fullWidth onClick={() => setShowSectionModal(false)}>Cancel</Button>
          </div>
        </form>
      </Modal>

      {/* Delete Section Modal */}
      <Modal isOpen={showDeleteSectionModal} onClose={() => setShowDeleteSectionModal(false)} title="Delete Section" size="sm">
        <div className="space-y-4">
          <p className="text-gray-600">Delete section <strong>{selectedSection?.title}</strong>? Its questions will remain but become unsectioned.</p>
          <div className="flex space-x-3">
            <Button variant="danger" fullWidth onClick={handleDeleteSection}>Delete</Button>
            <Button variant="outline" fullWidth onClick={() => setShowDeleteSectionModal(false)}>Cancel</Button>
          </div>
        </div>
      </Modal>

      {/* MCQ Modal */}
      <Modal isOpen={showMCQModal} onClose={() => setShowMCQModal(false)} title="Add MCQ Question" size="lg">
        <form onSubmit={handleCreateMCQ} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Question Text</label>
            <textarea value={mcqForm.question_text} onChange={e => setMcqForm({ ...mcqForm, question_text: e.target.value })} className="input" rows="3" placeholder="Enter your question..." required />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label="Option A" value={mcqForm.option_a} onChange={e => setMcqForm({ ...mcqForm, option_a: e.target.value })} required />
            <Input label="Option B" value={mcqForm.option_b} onChange={e => setMcqForm({ ...mcqForm, option_b: e.target.value })} required />
            <Input label="Option C" value={mcqForm.option_c} onChange={e => setMcqForm({ ...mcqForm, option_c: e.target.value })} required />
            <Input label="Option D" value={mcqForm.option_d} onChange={e => setMcqForm({ ...mcqForm, option_d: e.target.value })} required />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Correct Option</label>
              <select value={mcqForm.correct_option} onChange={e => setMcqForm({ ...mcqForm, correct_option: e.target.value })} className="input">
                <option value="a">Option A</option><option value="b">Option B</option><option value="c">Option C</option><option value="d">Option D</option>
              </select>
            </div>
            <Input label="Marks" type="number" value={mcqForm.marks} onChange={e => setMcqForm({ ...mcqForm, marks: parseInt(e.target.value) })} min="1" required />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Difficulty</label>
              <select value={mcqForm.difficulty} onChange={e => setMcqForm({ ...mcqForm, difficulty: e.target.value })} className="input">
                <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
              </select>
            </div>
          </div>
          <SectionSelect value={mcqForm.section_id} onChange={e => setMcqForm({ ...mcqForm, section_id: e.target.value })} />
          <div className="flex space-x-3 pt-4">
            <Button type="submit" fullWidth>Add Question</Button>
            <Button type="button" variant="outline" fullWidth onClick={() => setShowMCQModal(false)}>Cancel</Button>
          </div>
        </form>
      </Modal>

      {/* Coding Modal */}
      <Modal isOpen={showCodingModal} onClose={() => setShowCodingModal(false)} title="Add Coding Question" size="xl">
        <form onSubmit={handleCreateCoding} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Question Text</label>
            <textarea value={codingForm.question_text} onChange={e => setCodingForm({ ...codingForm, question_text: e.target.value })} className="input" rows="3" placeholder="Describe the coding problem..." required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Marks" type="number" value={codingForm.marks} onChange={e => setCodingForm({ ...codingForm, marks: parseInt(e.target.value) })} min="1" required />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Difficulty</label>
              <select value={codingForm.difficulty} onChange={e => setCodingForm({ ...codingForm, difficulty: e.target.value })} className="input">
                <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
              </select>
            </div>
          </div>
          <SectionSelect value={codingForm.section_id} onChange={e => setCodingForm({ ...codingForm, section_id: e.target.value })} />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Supported Languages * (select at least one)</label>
            <div className="grid grid-cols-5 gap-2">
              {AVAILABLE_LANGUAGES.map((lang) => {
                const isSelected = (codingForm.supported_languages || []).includes(lang.value);
                return (
                  <button key={lang.value} type="button" onClick={() => toggleLanguage(lang.value)}
                    className={`px-3 py-2 rounded-lg border-2 text-sm font-medium transition-all ${isSelected ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'}`}>
                    <div className="text-center"><div className="text-xs font-bold">{lang.icon}</div><div className="text-xs">{lang.label}</div></div>
                  </button>
                );
              })}
            </div>
          </div>
          {codingForm.supported_languages && codingForm.supported_languages.length > 0 && (
            <div className="space-y-3">
              <div className="flex space-x-1 border-b border-gray-200">
                {codingForm.supported_languages.map((lv) => {
                  const lang = AVAILABLE_LANGUAGES.find(l => l.value === lv);
                  return (
                    <button key={lv} type="button" onClick={() => setActiveLanguageTab(lv)}
                      className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${activeLanguageTab === lv ? 'bg-white text-primary-600 border-b-2 border-primary-600' : 'text-gray-600 hover:text-gray-900'}`}>
                      {lang.icon} {lang.label}
                    </button>
                  );
                })}
              </div>
              {activeLanguageTab && (() => {
                const lang = AVAILABLE_LANGUAGES.find(l => l.value === activeLanguageTab);
                return (
                  <div className="space-y-3">
                    <div className="border border-gray-200 rounded-lg p-3 bg-gray-50">
                      <div className="mb-2 flex justify-between items-center">
                        <span className="text-xs font-semibold text-gray-700">Template Code <span className="font-normal text-gray-500">(shown to candidate)</span></span>
                        <button type="button" onClick={() => updateInitialCode(activeLanguageTab, lang.starter)} className="text-xs text-primary-600">Reset</button>
                      </div>
                      <textarea value={codingForm.initial_codes[activeLanguageTab] || ''} onChange={e => updateInitialCode(activeLanguageTab, e.target.value)} className="input font-mono text-sm" rows="8" style={{ fontFamily: 'monospace', fontSize: '13px' }} />
                    </div>
                    <div className="border border-orange-200 rounded-lg p-3 bg-orange-50">
                      <div className="mb-2 flex justify-between items-center">
                        <span className="text-xs font-semibold text-orange-700">Driver Code <span className="font-normal text-orange-600">(hidden — calls function, prints result)</span></span>
                        <button type="button" onClick={() => updateDriverCode(activeLanguageTab, lang.driver || '')} className="text-xs text-orange-600">Reset</button>
                      </div>
                      <textarea value={codingForm.initial_codes[`_driver_${activeLanguageTab}`] || ''} onChange={e => updateDriverCode(activeLanguageTab, e.target.value)} className="w-full border border-orange-300 rounded-lg p-2 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-white" rows="8" style={{ fontFamily: 'monospace', fontSize: '13px' }} />
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-sm font-medium text-gray-700">Test Cases *</label>
              <button type="button" onClick={addTestCase} className="text-sm text-primary-600 hover:text-primary-700">+ Add Test Case</button>
            </div>
            {codingForm.test_cases.map((tc, index) => (
              <div key={index} className="border border-gray-200 rounded-lg p-4 mb-3">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-gray-700">Test Case {index + 1}</span>
                  {codingForm.test_cases.length > 1 && <button type="button" onClick={() => removeTestCase(index)} className="text-sm text-red-600">Remove</button>}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Input label="Input" value={tc.input} onChange={e => { const t=[...codingForm.test_cases]; t[index].input=e.target.value; setCodingForm({...codingForm,test_cases:t}); }} placeholder="e.g., [1,2,3]" required />
                  <Input label="Expected Output" value={tc.expected_output} onChange={e => { const t=[...codingForm.test_cases]; t[index].expected_output=e.target.value; setCodingForm({...codingForm,test_cases:t}); }} placeholder="e.g., 6" required />
                </div>
              </div>
            ))}
          </div>
          <div className="flex space-x-3 pt-4">
            <Button type="submit" fullWidth>Add Question</Button>
            <Button type="button" variant="outline" fullWidth onClick={() => { setShowCodingModal(false); resetCodingForm(); }}>Cancel</Button>
          </div>
        </form>
      </Modal>

      {/* Delete Question Modal */}
      <Modal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)} title="Confirm Delete" size="sm">
        <div className="space-y-4">
          <p className="text-gray-600">Are you sure you want to delete this question? This cannot be undone.</p>
          <div className="flex space-x-3">
            <Button variant="danger" fullWidth onClick={handleDeleteQuestion}>Delete</Button>
            <Button variant="outline" fullWidth onClick={() => setShowDeleteModal(false)}>Cancel</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default TestQuestions;