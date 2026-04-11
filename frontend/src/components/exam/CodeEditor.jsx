/**
 * Code Editor Component
 * Simple code editor with syntax highlighting and line numbers
 */

import { useEffect, useRef } from 'react';

const CodeEditor = ({ value, language, onChange, initialCode }) => {
  const textareaRef = useRef(null);

  // Set initial code when language changes
  useEffect(() => {
    if (initialCode && !value) {
      onChange(initialCode);
    }
  }, [language, initialCode]);

  const handleChange = (e) => {
    onChange(e.target.value);
  };

  const handleTab = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      const newValue = value.substring(0, start) + '  ' + value.substring(end);
      onChange(newValue);
      
      // Set cursor position after tab
      setTimeout(() => {
        textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 2;
      }, 0);
    }
  };

  return (
    <div className="border border-gray-300 rounded-lg overflow-hidden">
      {/* Editor Header */}
      <div className="bg-gray-100 border-b border-gray-300 px-4 py-2 flex items-center justify-between">
        <span className="text-sm font-medium text-gray-700">
          {language ? `${language.charAt(0).toUpperCase() + language.slice(1)}` : 'Code Editor'}
        </span>
        <span className="text-xs text-gray-500">
          {value?.split('\n').length || 0} lines
        </span>
      </div>

      {/* Editor Area */}
      <div className="relative">
        <textarea
          ref={textareaRef}
          value={value || ''}
          onChange={handleChange}
          onKeyDown={handleTab}
          className="w-full h-96 p-4 font-mono text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary-500"
          placeholder={`// Write your ${language || 'code'} here...\n// Use Tab for indentation`}
          spellCheck={false}
        />
      </div>

      {/* Editor Footer */}
      <div className="bg-gray-50 border-t border-gray-300 px-4 py-2">
        <p className="text-xs text-gray-600">
          Tip: Use Tab for indentation, Ctrl+Enter to run (coming soon)
        </p>
      </div>
    </div>
  );
};

export default CodeEditor;
