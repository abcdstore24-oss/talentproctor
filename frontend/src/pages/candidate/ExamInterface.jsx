/**
 * ExamInterface.jsx - FIXED
 * Fixes: assignment undefined, timer calculation, visited indicator
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import * as examApi from '../../api/examApi';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';
import CodeEditor from '../../components/exam/CodeEditor';
import { useSocket } from '../../context/SocketContext';
import * as monitoringApi from '../../api/monitoringApi';
import WebcamCapture from '../../components/exam/WebcamCapture';
import ProctoringWarning from '../../components/exam/ProctoringWarning';
import ProctoringStats from '../../components/exam/ProctoringStats';
import WebcamPreview from '../../components/exam/WebcamPreview';

const ExamInterface = () => {
  const { testId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { emitProctoringEvent, sendHeartbeat, on, off } = useSocket();

  // State
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);
  const [test, setTest] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [sections, setSections] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [visitedQuestions, setVisitedQuestions] = useState(new Set([0])); // Track visited
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [autoSubmitting, setAutoSubmitting] = useState(false);
  const [autoSaving, setAutoSaving] = useState(false);
  const [assignment, setAssignment] = useState(null);
  const [proctoringEnabled, setProctoringEnabled] = useState(true);
  const [proctoringWarning, setProctoringWarning] = useState(null);
  const [proctoringStats, setProctoringStats] = useState({
    tabSwitches: 0,
    windowBlurs: 0,
    copyPaste: 0,
    totalViolations: 0,
  });
  const [webcamActive, setWebcamActive] = useState(false);
  const [executionResults, setExecutionResults] = useState({}); // keyed by questionId
  const [runningCode, setRunningCode] = useState(false);
  const [timeExpired, setTimeExpired] = useState(false);

  const autoSaveTimeoutRef = useRef(null);
  const timerIntervalRef = useRef(null);
  const webcamStopRef = useRef(null);        // direct handle to stop WebcamCapture instantly
  const webcamPreviewStopRef = useRef(null); // direct handle to stop WebcamPreview instantly

  // Load exam data
  useEffect(() => {
    loadExamData();
    return () => {
      clearInterval(timerIntervalRef.current);
      clearTimeout(autoSaveTimeoutRef.current);
    };
  }, [testId]);

  const loadExamData = async () => {
    try {
      setLoading(true);

      // Get data from navigation state or fetch from API
      let examData;
      if (location.state?.test && location.state?.questions) {
        examData = location.state;
      } else {
        const response = await examApi.getExamSession(testId);
        examData = response.data;
      }

      // ✅ FIX: Check if data exists
      if (!examData || !examData.test) {
        throw new Error('Test data not found');
      }

      if (!examData.assignment) {
        throw new Error('Assignment not found. Please start the test from pre-exam checks.');
      }

      if (!examData.assignment.started_at) {
        throw new Error('Test not started. Please complete pre-exam verification first.');
      }

      setTest(examData.test);
      setQuestions(examData.questions || []);
      setSections(examData.sections || []);
      setAssignment(examData.assignment);

      // Load existing answers
      const answerMap = {};
      if (examData.answers) {
        examData.answers.forEach((ans) => {
          answerMap[ans.question_id] = {
            selectedOption: ans.selected_option,
            codeAnswer: ans.code_answer,
            selectedLanguage: ans.selected_language,
          };
        });
      }
      setAnswers(answerMap);

      // ✅ FIX: Calculate time remaining with null checks
      if (examData.assignment.started_at && examData.test.duration_minutes) {
        const startTime = new Date(examData.assignment.started_at);
        const durationMs = examData.test.duration_minutes * 60 * 1000;
        const personalEnd = new Date(startTime.getTime() + durationMs);
        const testWindowEnd = new Date(examData.test.end_time);
        const effectiveEnd = personalEnd < testWindowEnd ? personalEnd : testWindowEnd;
        const now = new Date();
        const remaining = Math.max(0, Math.floor((effectiveEnd - now) / 1000));
        setTimeRemaining(remaining);

        // Start timer
        startTimer();
      } else {
        setAlert({
          type: 'error',
          message: 'Unable to calculate test duration',
        });
      }
    } catch (error) {
      console.error('Load exam data error:', error);
      setAlert({
        type: 'error',
        message: error.message || error.response?.data?.message || 'Failed to load exam',
      });
      
      // Redirect to pre-exam after 3 seconds
      setTimeout(() => {
        navigate(`/candidate/tests/${testId}/pre-exam`);
      }, 3000);
    } finally {
      setLoading(false);
    }
  };

  const logProctoringEvent = async (eventType, eventDescription, severity = 'medium') => {
    try {
      // Log to backend
      await monitoringApi.logEvent({
        testId: parseInt(testId),
        eventType,
        eventDescription,
        severity,
      });

      // Emit via socket
      emitProctoringEvent({
        testId: parseInt(testId),
        eventType,
        eventDescription,
        severity,
      });

      // Update local stats and capture the fresh counts in the same operation.
      // Reading proctoringStats directly here would give a stale closure value,
      // so we capture the updated state from inside the updater function.
      let updatedStats;
      setProctoringStats(prev => {
        const newStats = { ...prev };
        if (eventType === 'tab_switch') newStats.tabSwitches += 1;
        else if (eventType === 'window_blur') newStats.windowBlurs += 1;
        else if (eventType === 'copy_attempt' || eventType === 'paste_attempt') newStats.copyPaste += 1;
        newStats.totalViolations = newStats.tabSwitches + newStats.windowBlurs + newStats.copyPaste;
        updatedStats = newStats;
        return newStats;
      });

      const maxTabSwitches = test?.max_tab_switches || 3;

      const warningMessages = {
        tab_switch: {
          title: '⚠️ Tab Switch Detected',
          message: 'You switched tabs or minimized the window. This activity is being monitored.',
          count: `Tab switches: ${updatedStats?.tabSwitches ?? 0}/${maxTabSwitches}`,
        },
        window_blur: {
          title: '⚠️ Window Focus Lost',
          message: 'The exam window lost focus. Please stay focused on the test.',
          count: `Window blurs: ${updatedStats?.windowBlurs ?? 0}`,
        },
        copy_attempt: {
          title: '🚨 Copy Attempt Detected',
          message: 'Copying content is not allowed during the exam.',
          count: `Copy/Paste attempts: ${updatedStats?.copyPaste ?? 0}`,
        },
        paste_attempt: {
          title: '🚨 Paste Attempt Detected',
          message: 'Pasting content is not allowed during the exam.',
          count: `Copy/Paste attempts: ${updatedStats?.copyPaste ?? 0}`,
        },
        right_click: {
          title: 'ℹ️ Right-Click Disabled',
          message: 'Right-click is disabled during the exam.',
          count: null,
        },
        fullscreen_exit: {
          title: '⚠️ Fullscreen Exited',
          message: 'Please return to fullscreen mode.',
          count: null,
        },
      };

      const warning = warningMessages[eventType];
      if (warning) {
        setProctoringWarning({ ...warning, severity });
      }

      // Auto-submit when tab switch limit is hit
      // The max_tab_switches field is stored in the tests table and returned with the test object.
      if (
        eventType === 'tab_switch' &&
        updatedStats &&
        updatedStats.tabSwitches >= maxTabSwitches
      ) {
        console.warn(`⛔ Tab switch limit reached (${updatedStats.tabSwitches}/${maxTabSwitches}). Auto-submitting.`);
        setProctoringWarning({
          title: '⛔ Exam Auto-Submitted',
          message: `You exceeded the maximum number of tab switches (${maxTabSwitches}). Your exam has been automatically submitted.`,
          count: null,
          severity: 'critical',
        });
        setTimeout(() => handleAutoSubmit(), 2000);
      }

      console.log(`📊 Proctoring event logged: ${eventType}`);
    } catch (error) {
      console.error('Failed to log proctoring event:', error);
    }
  };

  const handleWebcamReady = () => {
    setWebcamActive(true);
  };

  // 1. Tab Switch Detection
  useEffect(() => {
    if (!test || !proctoringEnabled) return;
  
    const handleVisibilityChange = () => {
      if (document.hidden) {
        logProctoringEvent(
          'tab_switch',
          'Candidate switched tabs or minimized window',
          'medium'
        );
      }
    };
  
    document.addEventListener('visibilitychange', handleVisibilityChange);
  
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [test, proctoringEnabled, testId]);
  
  // 2. Window Blur Detection
  useEffect(() => {
    if (!test || !proctoringEnabled) return;
  
    const handleWindowBlur = () => {
      logProctoringEvent(
        'window_blur',
        'Window lost focus - candidate may have switched applications',
        'medium'
      );
    };
  
    window.addEventListener('blur', handleWindowBlur);
  
    return () => {
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [test, proctoringEnabled, testId]);
  
  // 3. Copy/Paste Detection
  useEffect(() => {
    if (!test || !proctoringEnabled) return;
  
    const handleCopy = (e) => {
      logProctoringEvent(
        'copy_attempt',
        'Candidate attempted to copy content',
        'high'
      );
    };
  
    const handlePaste = (e) => {
      logProctoringEvent(
        'paste_attempt',
        'Candidate attempted to paste content',
        'high'
      );
    };
  
    document.addEventListener('copy', handleCopy);
    document.addEventListener('paste', handlePaste);
  
    return () => {
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('paste', handlePaste);
    };
  }, [test, proctoringEnabled, testId]);
  
  // 4. Right-Click Detection
  useEffect(() => {
    if (!test || !proctoringEnabled) return;
  
    const handleContextMenu = (e) => {
      e.preventDefault();
      logProctoringEvent(
        'right_click',
        'Candidate attempted to right-click',
        'low'
      );
    };
  
    document.addEventListener('contextmenu', handleContextMenu);
  
    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [test, proctoringEnabled, testId]);
  
  // 5. Fullscreen Exit Detection
  useEffect(() => {
    if (!test || !proctoringEnabled) return;
  
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        logProctoringEvent(
          'fullscreen_exit',
          'Candidate exited fullscreen mode',
          'medium'
        );
      }
    };
  
    document.addEventListener('fullscreenchange', handleFullscreenChange);
  
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [test, proctoringEnabled, testId]);
  
  // 6. Heartbeat (Keep-Alive)
  useEffect(() => {
    if (!test || !proctoringEnabled) return;
  
    // Send heartbeat every 10 seconds
    const heartbeatInterval = setInterval(() => {
      sendHeartbeat(testId);
    }, 10000);
  
    return () => {
      clearInterval(heartbeatInterval);
    };
  }, [test, proctoringEnabled, testId, sendHeartbeat]);
  

  // 7. Secondary camera disconnect warning
  useEffect(() => {
    if (!test) return;

    const handleSecondaryCameraStatus = (data) => {
      if (data.status === 'disconnected') {
        setProctoringWarning({
          title: '📱 Second Camera Disconnected',
          message: 'Your second camera has disconnected. Please reconnect it to avoid violations.',
          severity: 'high',
          count: null,
        });
        logProctoringEvent(
          'suspicious_activity',
          'Second camera disconnected during exam',
          'high'
        );
      } else if (data.status === 'connected') {
        // Clear warning if it was a disconnect warning
        setProctoringWarning(null);
      }
    };

    on('secondary_camera_status', handleSecondaryCameraStatus);
    return () => off('secondary_camera_status', handleSecondaryCameraStatus);
  }, [test, testId]);

  const startTimer = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }
    
    timerIntervalRef.current = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timerIntervalRef.current);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes
      .toString()
      .padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const currentQuestion = questions[currentQuestionIndex];

  const handleAnswerChange = useCallback(
    (questionId, answerData) => {
      setAnswers((prev) => ({
        ...prev,
        [questionId]: {
          ...prev[questionId],
          ...answerData,
        },
      }));

      // Trigger auto-save
      triggerAutoSave(questionId, answerData);
    },
    []
  );

  const triggerAutoSave = (questionId, answerData) => {
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
    }

    autoSaveTimeoutRef.current = setTimeout(() => {
      saveAnswerToBackend(questionId, answerData);
    }, 2000);
  };

  const saveAnswerToBackend = async (questionId, answerData) => {
    if (timeExpired) return; // don't save after time is up
    try {
      setAutoSaving(true);

      await examApi.saveAnswer(testId, questionId, {
        selectedOption: answerData.selectedOption,
        codeAnswer: answerData.codeAnswer,
        selectedLanguage: answerData.selectedLanguage,
        timeSpent: 0,
      });

      setAutoSaving(false);
    } catch (error) {
      console.error('Auto-save error:', error);
      setAutoSaving(false);
    }
  };

  const handleMCQSelection = (option) => {
    handleAnswerChange(currentQuestion.question_id, {
      selectedOption: option,
    });
  };

  const handleCodeChange = (code) => {
    handleAnswerChange(currentQuestion.question_id, {
      codeAnswer: code,
    });
  };

  const handleLanguageChange = (language) => {
    // Clear run results when language changes
    const qId = questions[currentQuestionIndex]?.question_id;
    if (qId) {
      setExecutionResults(prev => {
        const next = { ...prev };
        delete next[qId];
        return next;
      });
    }
    handleAnswerChange(currentQuestion.question_id, {
      selectedLanguage: language,
    });
  };

  const goToQuestion = (index) => {
    setCurrentQuestionIndex(index);
    // ✅ FIX: Mark as visited
    setVisitedQuestions((prev) => new Set([...prev, index]));
  };

  const nextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      const newIndex = currentQuestionIndex + 1;
      setCurrentQuestionIndex(newIndex);
      // ✅ FIX: Mark as visited
      setVisitedQuestions((prev) => new Set([...prev, newIndex]));
    }
  };

  const previousQuestion = () => {
    if (currentQuestionIndex > 0) {
      const newIndex = currentQuestionIndex - 1;
      setCurrentQuestionIndex(newIndex);
      // ✅ FIX: Mark as visited
      setVisitedQuestions((prev) => new Set([...prev, newIndex]));
    }
  };

  const isQuestionAnswered = (questionId) => {
    const answer = answers[questionId];
    if (!answer) return false;
    return answer.selectedOption || answer.codeAnswer;
  };

  // ✅ NEW: Check if question is visited
  const isQuestionVisited = (index) => {
    return visitedQuestions.has(index);
  };

  const getAnsweredCount = () => {
    return questions.filter((q) => isQuestionAnswered(q.question_id)).length;
  };

  const handleSubmitClick = () => {
    const unanswered = questions.length - getAnsweredCount();
    if (unanswered > 0) {
      if (!window.confirm(`You have ${unanswered} unanswered questions. Are you sure you want to submit?`)) {
        return;
      }
    }
    setShowSubmitModal(true);
  };

  const handleAutoSubmit = async () => {
    // Stop BOTH camera streams instantly — no waiting for React re-render
    if (webcamStopRef.current) webcamStopRef.current();
    if (webcamPreviewStopRef.current) webcamPreviewStopRef.current();
    setTimeExpired(true);
    setProctoringEnabled(false);
    setWebcamActive(false);
    setAutoSubmitting(true); // show overlay modal
    await handleSubmitTest();
  };

  const handleSubmitTest = async () => {
    // Stop BOTH camera streams instantly — no waiting for React re-render
    if (webcamStopRef.current) webcamStopRef.current();
    if (webcamPreviewStopRef.current) webcamPreviewStopRef.current();
    setProctoringEnabled(false);
    setWebcamActive(false);
    try {
      setSubmitting(true);

      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }

      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }

      const response = await examApi.submitTest(testId);
      const { show_results_immediately, assignment_id } = response.data;

      const successMsg = show_results_immediately
        ? 'Test submitted! Redirecting to your results...'
        : 'Test submitted! Results will be available once released by the recruiter.';

      setAlert({ type: 'success', message: successMsg });

      setTimeout(() => {
        if (show_results_immediately) {
          navigate(`/candidate/results/${assignment_id || assignment.assignment_id}`);
        } else {
          navigate('/candidate/dashboard');
        }
      }, 3000);
    } catch (error) {
      console.error('Submit test error:', error);
      setAlert({
        type: 'error',
        message: error.response?.data?.message || 'Failed to submit test',
      });
      setSubmitting(false);
      setShowSubmitModal(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600">Loading exam...</p>
        </div>
      </div>
    );
  }

  if (!test || questions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Unable to load exam</p>
          <Button onClick={() => navigate('/candidate/dashboard')}>
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }


  // ── Run Code against visible test cases ──────────────────────────────────
  const handleRunCode = async () => {
    const question = questions[currentQuestionIndex];
    if (!question || question.question_type !== 'coding') return;

    const currentAnswer = answers[question.question_id];
    if (!currentAnswer?.codeAnswer?.trim()) {
      setAlert({ type: 'error', message: 'Please write some code before running' });
      return;
    }
    if (!currentAnswer?.selectedLanguage) {
      setAlert({ type: 'error', message: 'Please select a language first' });
      return;
    }

    setRunningCode(true);
    setExecutionResults(prev => ({ ...prev, [question.question_id]: { running: true } }));

    try {
      const response = await examApi.runCode(
        question.question_id,
        currentAnswer.codeAnswer,
        currentAnswer.selectedLanguage,
        testId
      );

      if (response.success) {
        setExecutionResults(prev => ({
          ...prev,
          [question.question_id]: { running: false, ...response.data },
        }));
      }
    } catch (error) {
      const message = error.response?.data?.message || 'Execution failed';
      setExecutionResults(prev => ({
        ...prev,
        [question.question_id]: { running: false, error: message },
      }));
      setAlert({ type: 'error', message });
    } finally {
      setRunningCode(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header with Timer */}
      <header className="bg-white shadow-sm border-b sticky top-0 z-50">
        <div className="container-custom py-2 md:py-4">
          {/* Mobile header: compact single row */}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h1 className="text-base md:text-xl font-bold text-gray-900 truncate">
                {test.test_title}
              </h1>
              <p className="text-xs md:text-sm text-gray-600">
                Q {currentQuestionIndex + 1}/{questions.length}
                {autoSaving && (
                  <span className="ml-2 text-gray-400">
                    <span className="inline-block animate-pulse">●</span> Saving...
                  </span>
                )}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-center">
                <div
                  className={`text-lg md:text-2xl font-mono font-bold leading-none ${
                    timeRemaining < 300 ? 'text-red-600' : 'text-gray-900'
                  }`}
                >
                  {formatTime(timeRemaining)}
                </div>
                <p className="text-xs text-gray-500 hidden md:block">Time Remaining</p>
              </div>

              <Button
                onClick={handleSubmitClick}
                variant="primary"
                disabled={submitting}
                className="text-sm px-3 py-1.5 md:px-4 md:py-2"
              >
                Submit
              </Button>
            </div>
          </div>
        </div>
      </header>

      {alert && (
        <div className="container-custom mt-4">
          <Alert
            type={alert.type}
            message={alert.message}
            onClose={() => setAlert(null)}
          />
        </div>
      )}

      <div className="container-custom py-6 pb-48 md:pt-20 md:pb-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Question Panel */}
          <div className="col-span-1 md:col-span-9 order-2 md:order-1">
            <div className="card">
              {/* Section breadcrumb — only shown when test has sections */}
              {sections.length > 0 && currentQuestion.section_id && (() => {
                const sec = sections.find(s => s.section_id === currentQuestion.section_id);
                return sec ? (
                  <div className="mb-4 flex items-center gap-2">
                    <span className="text-xs font-semibold text-primary-700 bg-primary-50 border border-primary-200 rounded-full px-3 py-0.5">
                      {sec.title}
                    </span>
                    {sec.description && (
                      <span className="text-xs text-gray-400">{sec.description}</span>
                    )}
                  </div>
                ) : null;
              })()}
              <div className="border-b pb-4 mb-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-600">
                    Question {currentQuestion.question_number}
                  </span>
                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        currentQuestion.question_type === 'mcq'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-purple-100 text-purple-800'
                      }`}
                    >
                      {currentQuestion.question_type === 'mcq' ? 'MCQ' : 'Coding'}
                    </span>
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                      {currentQuestion.marks} {currentQuestion.marks === 1 ? 'mark' : 'marks'}
                    </span>
                  </div>
                </div>
                <h2 className="text-lg font-medium text-gray-900">
                  {currentQuestion.question_text}
                </h2>
              </div>

              {/* MCQ Options */}
              {currentQuestion.question_type === 'mcq' && (
                <div className="space-y-3">
                  {['a', 'b', 'c', 'd'].map((option) => (
                    <label
                      key={option}
                      className={`flex items-start p-4 border rounded-lg cursor-pointer transition-colors ${
                        answers[currentQuestion.question_id]?.selectedOption === option
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-300 hover:border-primary-300 hover:bg-gray-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`question-${currentQuestion.question_id}`}
                        value={option}
                        checked={answers[currentQuestion.question_id]?.selectedOption === option}
                        onChange={() => handleMCQSelection(option)}
                        className="mt-1 mr-3"
                      />
                      <div className="flex-1">
                        <span className="font-medium text-gray-900 mr-2">{option}.</span>
                        <span className="text-gray-700">
                          {currentQuestion[`option_${option.toLowerCase()}`]}
                        </span>
                      </div>
                    </label>
                  ))}
                </div>
              )}

              {/* Coding Question */}
              {currentQuestion.question_type === 'coding' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select Language
                    </label>
                    <select
                      value={answers[currentQuestion.question_id]?.selectedLanguage || ''}
                      onChange={(e) => handleLanguageChange(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    >
                      <option value="">Choose a language</option>
                      {currentQuestion.supported_languages?.map((lang) => (
                        <option key={lang} value={lang}>
                          {lang.charAt(0).toUpperCase() + lang.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <CodeEditor
                    value={answers[currentQuestion.question_id]?.codeAnswer || ''}
                    language={answers[currentQuestion.question_id]?.selectedLanguage || 'javascript'}
                    onChange={handleCodeChange}
                    initialCode={(() => {
                      const lang = answers[currentQuestion.question_id]?.selectedLanguage;
                      if (!lang || !currentQuestion.initial_codes) return undefined;
                      // Never expose _driver_ keys to candidate
                      const code = currentQuestion.initial_codes[lang];
                      return (typeof code === 'string' && !lang.startsWith('_driver_')) ? code : undefined;
                    })()}
                  />

                  {/* Run Code Button */}
                  <div className="flex items-center justify-between mt-3">
                    <button
                      onClick={handleRunCode}
                      disabled={runningCode}
                      className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition-colors"
                    >
                      {runningCode ? (
                        <>
                          <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                          </svg>
                          <span>Running...</span>
                        </>
                      ) : (
                        <>
                          <span>▶</span>
                          <span>Run Code</span>
                        </>
                      )}
                    </button>
                    <span className="text-xs text-gray-500">
                      Runs against visible test cases only
                    </span>
                  </div>

                  {/* Test Cases + Execution Results */}
                  {currentQuestion.test_cases && currentQuestion.test_cases.length > 0 && (
                    <div className="mt-4">
                      <h3 className="text-sm font-medium text-gray-700 mb-2">Test Cases</h3>
                      <div className="space-y-2">
                        {currentQuestion.test_cases.map((tc, idx) => {
                          const execResult = executionResults[currentQuestion.question_id];
                          const tcResult = execResult?.results?.[idx];
                          return (
                            <div
                              key={idx}
                              className={`p-3 rounded border text-sm transition-colors ${
                                tcResult
                                  ? tcResult.passed
                                    ? 'bg-green-50 border-green-300'
                                    : 'bg-red-50 border-red-300'
                                  : 'bg-gray-50 border-gray-200'
                              }`}
                            >
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-medium text-gray-700">
                                  Test Case {idx + 1}
                                  {tc.is_hidden && (
                                    <span className="ml-2 text-xs bg-gray-200 text-gray-600 px-1 rounded">hidden</span>
                                  )}
                                </span>
                                {tcResult && (
                                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                                    tcResult.passed
                                      ? 'bg-green-100 text-green-800'
                                      : 'bg-red-100 text-red-800'
                                  }`}>
                                    {tcResult.passed ? '✓ Passed' : tcResult.timedOut ? '⏱ TLE' : '✗ Failed'}
                                  </span>
                                )}
                              </div>

                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <span className="text-gray-500 text-xs">Input:</span>
                                  <pre className="mt-1 text-gray-900 text-xs bg-white p-1 rounded border overflow-x-auto">{tc.input || '(none)'}</pre>
                                </div>
                                {!tc.is_hidden && (
                                  <div>
                                    <span className="text-gray-500 text-xs">Expected:</span>
                                    <pre className="mt-1 text-gray-900 text-xs bg-white p-1 rounded border overflow-x-auto">{tc.expected_output}</pre>
                                  </div>
                                )}
                              </div>

                              {/* Show actual output or error after running */}
                              {tcResult && !tcResult.passed && (
                                <div className="mt-2 space-y-1">
                                  {/* Actual output (if any) */}
                                  {tcResult.actualOutput && (
                                    <div>
                                      <span className="text-gray-500 text-xs">Your Output:</span>
                                      <pre className="mt-1 text-xs bg-white p-1 rounded border text-red-700 overflow-x-auto">
                                        {tcResult.actualOutput}
                                      </pre>
                                    </div>
                                  )}
                                  {/* Stderr / error (syntax errors, runtime errors) */}
                                  {tcResult.stderr && (
                                    <div>
                                      <span className="text-red-600 text-xs font-semibold">Error:</span>
                                      <pre className="mt-1 text-xs bg-red-900 text-red-100 p-2 rounded overflow-x-auto whitespace-pre-wrap">
                                        {tcResult.stderr}
                                      </pre>
                                    </div>
                                  )}
                                  {/* TLE */}
                                  {tcResult.timedOut && (
                                    <div className="text-xs text-orange-700 font-medium">
                                      ⏱ Time Limit Exceeded (10 seconds)
                                    </div>
                                  )}
                                  {/* No output at all */}
                                  {!tcResult.actualOutput && !tcResult.stderr && !tcResult.timedOut && (
                                    <div className="text-xs text-gray-500 italic">(no output)</div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Summary bar after running */}
                      {executionResults[currentQuestion.question_id]?.results && (
                        <div className={`mt-3 p-3 rounded-lg text-sm font-medium text-center ${
                          executionResults[currentQuestion.question_id].allPassed
                            ? 'bg-green-100 text-green-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {executionResults[currentQuestion.question_id].passedCount}/
                          {executionResults[currentQuestion.question_id].totalCount} test cases passed
                          {executionResults[currentQuestion.question_id].allPassed ? ' 🎉' : ''}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-between mt-8 pt-6 border-t">
                <Button
                  onClick={previousQuestion}
                  disabled={currentQuestionIndex === 0}
                  variant="outline"
                >
                  ← Previous
                </Button>
                <Button
                  onClick={nextQuestion}
                  disabled={currentQuestionIndex === questions.length - 1}
                >
                  Next →
                </Button>
              </div>
            </div>
          </div>

          {/* Question Navigation Panel */}
          <div className="col-span-1 md:col-span-3 order-1 md:order-2">
            <div className="card md:sticky md:top-24">
              {/* Header row - stats inline on mobile */}
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium text-gray-900">Navigator</h3>
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-green-600 font-medium">
                    ✓ {getAnsweredCount()}/{questions.length}
                  </span>
                  <span className="text-red-600 font-medium">
                    ✗ {questions.length - getAnsweredCount()}
                  </span>
                </div>
              </div>

              {/* Question buttons — grouped by section if sections exist */}
              {sections.length > 0 ? (
                <div className="space-y-3">
                  {sections.map(section => {
                    const sectionQs = questions
                      .map((q, idx) => ({ q, idx }))
                      .filter(({ q }) => q.section_id === section.section_id);
                    if (sectionQs.length === 0) return null;
                    return (
                      <div key={section.section_id}>
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 truncate">
                          {section.title}
                        </p>
                        <div className="grid grid-cols-6 md:grid-cols-4 gap-1.5 md:gap-2">
                          {sectionQs.map(({ q, idx }) => {
                            const isAnswered = isQuestionAnswered(q.question_id);
                            const isCurrent = idx === currentQuestionIndex;
                            const isVisited = isQuestionVisited(idx);
                            return (
                              <button
                                key={q.question_id}
                                onClick={() => goToQuestion(idx)}
                                className={`
                                  w-full aspect-square rounded text-xs font-medium transition-colors
                                  ${isCurrent
                                    ? 'bg-primary-600 text-white ring-2 ring-primary-600 ring-offset-1'
                                    : isAnswered
                                    ? 'bg-green-100 text-green-800 hover:bg-green-200'
                                    : isVisited
                                    ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                  }
                                `}
                              >
                                {idx + 1}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                  {/* Unsectioned questions (shouldn't exist if sections are set up correctly) */}
                  {(() => {
                    const unsectioned = questions
                      .map((q, idx) => ({ q, idx }))
                      .filter(({ q }) => !q.section_id);
                    if (unsectioned.length === 0) return null;
                    return (
                      <div>
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Other</p>
                        <div className="grid grid-cols-6 md:grid-cols-4 gap-1.5 md:gap-2">
                          {unsectioned.map(({ q, idx }) => {
                            const isAnswered = isQuestionAnswered(q.question_id);
                            const isCurrent = idx === currentQuestionIndex;
                            const isVisited = isQuestionVisited(idx);
                            return (
                              <button key={q.question_id} onClick={() => goToQuestion(idx)}
                                className={`w-full aspect-square rounded text-xs font-medium transition-colors ${isCurrent ? 'bg-primary-600 text-white ring-2 ring-primary-600 ring-offset-1' : isAnswered ? 'bg-green-100 text-green-800 hover:bg-green-200' : isVisited ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                              >
                                {idx + 1}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              ) : (
                /* Flat list — original behaviour when no sections defined */
                <div className="grid grid-cols-6 md:grid-cols-4 gap-1.5 md:gap-2">
                  {questions.map((q, idx) => {
                    const isAnswered = isQuestionAnswered(q.question_id);
                    const isCurrent = idx === currentQuestionIndex;
                    const isVisited = isQuestionVisited(idx);
                    return (
                      <button
                        key={q.question_id}
                        onClick={() => goToQuestion(idx)}
                        className={`
                          w-full aspect-square rounded text-xs font-medium transition-colors
                          ${isCurrent
                            ? 'bg-primary-600 text-white ring-2 ring-primary-600 ring-offset-1'
                            : isAnswered
                            ? 'bg-green-100 text-green-800 hover:bg-green-200'
                            : isVisited
                            ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }
                        `}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Legend */}
              <div className="mt-3 flex flex-wrap md:flex-col gap-x-3 gap-y-1 md:gap-y-2">
                {[
                  { color: 'bg-green-100 border-green-300', label: 'Answered' },
                  { color: 'bg-yellow-100 border-yellow-300', label: 'Visited' },
                  { color: 'bg-gray-100 border-gray-300', label: 'Not Visited' },
                  { color: 'bg-primary-600 border-primary-700', label: 'Current' },
                ].map(({ color, label }) => (
                  <div key={label} className="flex items-center gap-1.5">
                    <div className={`w-3 h-3 md:w-4 md:h-4 ${color} border rounded flex-shrink-0`}></div>
                    <span className="text-gray-600 text-xs">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Auto-Submit Overlay — shown when timer runs out */}
      {autoSubmitting && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-8 max-w-sm w-full mx-4 text-center shadow-2xl">
            <div className="text-5xl mb-4">⏰</div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Time's Up!</h3>
            <p className="text-gray-600 mb-6">Your test is being submitted automatically. Please wait...</p>
            <div className="flex justify-center">
              <div className="animate-spin w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full" />
            </div>
          </div>
        </div>
      )}

      {/* Submit Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Submit Test?</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to submit? You cannot change your answers after submission.
            </p>
            <div className="flex space-x-3">
              <Button
                onClick={handleSubmitTest}
                loading={submitting}
                fullWidth
              >
                Yes, Submit
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowSubmitModal(false)}
                disabled={submitting}
                fullWidth
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}



      <ProctoringWarning
        warning={proctoringWarning}
        onClose={() => setProctoringWarning(null)}
      />
 
      {/* Proctoring Stats Widget */}
      {proctoringEnabled && test && (
        <ProctoringStats
          stats={proctoringStats}
          test={test}
          webcamActive={webcamActive}
        />
      )}
 
      {/* Webcam Preview */}
      {test?.enable_webcam && proctoringEnabled && (
        <WebcamPreview enabled={proctoringEnabled} stopRef={webcamPreviewStopRef} />
      )}
 
      {/* Webcam Capture (existing) */}
      {test?.enable_webcam && (
        <WebcamCapture
          testId={testId}
          captureInterval={30000}
          enabled={proctoringEnabled}
          onReady={handleWebcamReady}
          stopRef={webcamStopRef}
        />
      )}
    </div>
  );
};

export default ExamInterface;