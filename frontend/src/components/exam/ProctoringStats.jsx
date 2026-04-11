/**
 * ProctoringStats Component - COMPACT & NON-OVERLAPPING
 * Desktop: Top bar (full width, thin)
 * Mobile: Bottom bar (compact)
 */

const ProctoringStats = ({ stats, test, webcamActive }) => {
  if (!test) return null;

  const getStatusColor = () => {
    if (stats.tabSwitches >= (test.max_tab_switches || 3)) return 'text-red-600';
    if (stats.tabSwitches >= (test.max_tab_switches || 3) * 0.7) return 'text-orange-600';
    if (stats.totalViolations > 5) return 'text-yellow-600';
    return 'text-green-600';
  };

  const getStatusText = () => {
    if (stats.tabSwitches >= (test.max_tab_switches || 3)) return 'Critical';
    if (stats.tabSwitches >= (test.max_tab_switches || 3) * 0.7) return 'Warning';
    if (stats.totalViolations > 5) return 'Caution';
    return 'Normal';
  };

  return (
    <>
      {/* Desktop: Thin top bar (doesn't overlap content) */}
      <div className="hidden md:block fixed top-[80px] left-0 right-0 z-30 bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-300 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-2">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-1">
              <span className="font-bold text-gray-700 mr-4">📊 Proctoring:</span>
              
              <span className={webcamActive ? 'text-green-600 font-semibold' : 'text-red-600 font-semibold'}>
                📹 {webcamActive ? 'Active' : 'Inactive'}
              </span>

              {test.enable_tab_monitoring && (
                <>
                  <span className="text-gray-400 mx-2">|</span>
                  <span className={stats.tabSwitches >= (test.max_tab_switches || 3) * 0.7 ? 'text-orange-600 font-semibold' : 'text-gray-700'}>
                    🔄 Tab: {stats.tabSwitches}/{test.max_tab_switches || 3}
                  </span>
                </>
              )}

              {test.enable_window_blur_detection && (
                <>
                  <span className="text-gray-400 mx-2">|</span>
                  <span className="text-gray-700">
                    👁️ Blur: {stats.windowBlurs}
                  </span>
                </>
              )}

              <span className="text-gray-400 mx-2">|</span>
              <span className="text-gray-700">
                📋 Copy/Paste: {stats.copyPaste}
              </span>

              <span className="text-gray-400 mx-2">|</span>
              <span className="text-gray-700">
                Total: {stats.totalViolations}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-gray-600 text-xs">Status:</span>
              <span className={`font-bold ${getStatusColor()}`}>
                {getStatusText()}
              </span>
            </div>
          </div>

          {/* Warning bar */}
          {stats.tabSwitches >= (test.max_tab_switches || 3) && (
            <div className="mt-1 py-1 px-3 bg-red-50 border border-red-200 rounded text-xs text-red-800">
              ⚠️ Maximum tab switches reached! Further violations may result in test termination.
            </div>
          )}
        </div>
      </div>

      {/* Mobile: Bottom bar (compact, above webcam) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 shadow-lg">
        <div className="px-3 py-2">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center space-x-2">
              <span className={webcamActive ? 'text-green-600 font-semibold' : 'text-red-600 font-semibold'}>
                📹
              </span>
              {test.enable_tab_monitoring && (
                <span className={stats.tabSwitches >= (test.max_tab_switches || 3) * 0.7 ? 'text-orange-600 font-semibold' : 'text-gray-700'}>
                  🔄 {stats.tabSwitches}/{test.max_tab_switches || 3}
                </span>
              )}
              <span className="text-gray-700">👁️ {stats.windowBlurs}</span>
              <span className="text-gray-700">📋 {stats.copyPaste}</span>
            </div>
            <span className={`font-bold ${getStatusColor()}`}>
              {getStatusText()}
            </span>
          </div>
        </div>
      </div>
    </>
  );
};

export default ProctoringStats;