/**
 * ProctoringWarning Component - FIXED for Mobile
 * Responsive positioning, works on all screen sizes
 */

import { useEffect } from 'react';

const ProctoringWarning = ({ warning, onClose }) => {
  useEffect(() => {
    if (warning) {
      // Auto-close after 5 seconds
      const timer = setTimeout(() => {
        onClose();
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [warning, onClose]);

  if (!warning) return null;

  const getSeverityColor = () => {
    switch (warning.severity) {
      case 'critical':
        return 'bg-red-50 border-red-500 text-red-900';
      case 'high':
        return 'bg-orange-50 border-orange-500 text-orange-900';
      case 'medium':
        return 'bg-yellow-50 border-yellow-500 text-yellow-900';
      default:
        return 'bg-blue-50 border-blue-500 text-blue-900';
    }
  };

  const getIcon = () => {
    switch (warning.severity) {
      case 'critical':
        return '🚨';
      case 'high':
        return '⚠️';
      case 'medium':
        return '⚡';
      default:
        return 'ℹ️';
    }
  };

  return (
    <div className="fixed top-4 left-4 right-4 md:left-auto md:right-4 z-50 max-w-md mx-auto md:mx-0 animate-slide-in">
      <div className={`border-l-4 rounded-lg shadow-lg p-3 md:p-4 ${getSeverityColor()}`}>
        <div className="flex items-start">
          <span className="text-xl md:text-2xl mr-2 md:mr-3">{getIcon()}</span>
          <div className="flex-1 min-w-0">
            <h4 className="font-bold text-sm md:text-base mb-1">{warning.title}</h4>
            <p className="text-xs md:text-sm">{warning.message}</p>
            {warning.count && (
              <p className="text-xs mt-1 md:mt-2 font-semibold">
                {warning.count}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="ml-2 md:ml-4 text-gray-400 hover:text-gray-600 flex-shrink-0"
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProctoringWarning;