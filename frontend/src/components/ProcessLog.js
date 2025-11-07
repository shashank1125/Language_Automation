import React from 'react';
import './ProcessLog.css';

function ProcessLog({ processLog }) {
  if (!processLog || processLog.length === 0) {
    return null;
  }

  // Group logs by step
  const groupedLogs = {
    Extract: [],
    Read: [],
    OCR: [],
    Compare: [],
    Error: []
  };

  processLog.forEach(log => {
    if (groupedLogs[log.step]) {
      groupedLogs[log.step].push(log);
    }
  });

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return '✅';
      case 'processing':
        return '⏳';
      case 'failed':
        return '❌';
      case 'skipped':
        return '⏭️';
      default:
        return '📄';
    }
  };

  return (
    <div className="process-log-container">
      <h3>Comparison Process</h3>
      <div className="process-steps">
        {Object.entries(groupedLogs).map(([step, logs]) => {
          if (logs.length === 0) return null;
          
          return (
            <div key={step} className="process-step">
              <h4 className={`step-header step-${step.toLowerCase()}`}>
                {step === 'OCR' && '🔍'} {step}
                <span className="step-count">({logs.length})</span>
              </h4>
              <div className="step-logs">
                {logs.slice(0, 10).map((log, index) => (
                  <div key={index} className={`log-entry log-${log.status}`}>
                    <span className="log-icon">{getStatusIcon(log.status)}</span>
                    <span className="log-content">
                      {log.file && (
                        <span className="log-file">{log.file}</span>
                      )}
                      {log.message && (
                        <span className="log-message">{log.message}</span>
                      )}
                      {log.wordsFound !== undefined && (
                        <span className="log-detail">Words: {log.wordsFound}</span>
                      )}
                      {log.similarity && (
                        <span className="log-detail">Similarity: {log.similarity}%</span>
                      )}
                      {log.result && (
                        <span className={`log-result log-result-${log.result}`}>
                          Result: {log.result}
                        </span>
                      )}
                      {log.error && (
                        <span className="log-error">Error: {log.error}</span>
                      )}
                    </span>
                  </div>
                ))}
                {logs.length > 10 && (
                  <div className="log-more">... and {logs.length - 10} more</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default ProcessLog;

