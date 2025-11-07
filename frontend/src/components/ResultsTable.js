import React, { useState } from 'react';
import './ResultsTable.css';
import ProcessLog from './ProcessLog';

function ResultsTable({ results, onReset }) {
  const [activeTab, setActiveTab] = useState('translated'); // 'translated' or 'notTranslated'
  const [showProcessLog, setShowProcessLog] = useState(true);

  const { translated, notTranslated } = results.results;
  const { totalFiles, translated: translatedCount, notTranslated: notTranslatedCount } = results.summary;
  const processLog = results.processLog || [];

  return (
    <div className="results-container">
      <div className="results-header">
        <h2>Comparison Results</h2>
        <button onClick={onReset} className="new-comparison-button">
          New Comparison
        </button>
      </div>

      <div className="summary-cards">
        <div className="summary-card total">
          <div className="summary-label">Total Files</div>
          <div className="summary-value">{totalFiles}</div>
        </div>
        <div className="summary-card ok">
          <div className="summary-label">Translated (OK)</div>
          <div className="summary-value">{translatedCount}</div>
        </div>
        <div className="summary-card ng">
          <div className="summary-label">Not Translated (NG)</div>
          <div className="summary-value">{notTranslatedCount}</div>
        </div>
      </div>

      {processLog.length > 0 && (
        <div className="process-log-toggle">
          <button
            onClick={() => setShowProcessLog(!showProcessLog)}
            className="toggle-button"
          >
            {showProcessLog ? '▼' : '▶'} {showProcessLog ? 'Hide' : 'Show'} Comparison Process
          </button>
        </div>
      )}

      {showProcessLog && processLog.length > 0 && (
        <ProcessLog processLog={processLog} />
      )}

      {processLog.length === 0 && (
        <div className="no-process-log">
          <p>No process log available. Check browser console for details.</p>
        </div>
      )}

      <div className="tabs">
        <button
          className={`tab ${activeTab === 'translated' ? 'active' : ''}`}
          onClick={() => setActiveTab('translated')}
        >
          Translated (OK) - {translatedCount}
        </button>
        <button
          className={`tab ${activeTab === 'notTranslated' ? 'active' : ''}`}
          onClick={() => setActiveTab('notTranslated')}
        >
          Not Translated (NG) - {notTranslatedCount}
        </button>
      </div>

      <div className="table-container">
        <table className="results-table">
          <thead>
            <tr>
              <th>Status</th>
              <th>File Path</th>
              <th>English Content</th>
              <th>Translated Content</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {(activeTab === 'translated' ? translated : notTranslated).map((item, index) => (
              <tr key={index}>
                <td>
                  <span className={`status-badge ${item.status === 'OK' ? 'ok' : 'ng'}`}>
                    {item.status}
                  </span>
                </td>
                <td className="file-path">{item.file}</td>
                <td className="content-cell">{item.english}</td>
                <td className="content-cell">{item.translated}</td>
                <td className="details-cell">
                  {item.imageNumber !== null && (
                    <div className="detail-item image-number">
                      <strong>Image #:</strong> {item.imageNumber}
                    </div>
                  )}
                  {item.englishWordCount !== undefined && (
                    <div className="detail-item">
                      <strong>English:</strong> {item.englishWordCount} words
                    </div>
                  )}
                  {item.translatedWordCount !== undefined && (
                    <div className="detail-item">
                      <strong>Translated:</strong> {item.translatedWordCount} words
                    </div>
                  )}
                  {item.matchingWords !== undefined && (
                    <div className="detail-item">
                      <strong>Matching (position):</strong> {item.matchingWords} words
                    </div>
                  )}
                  {item.englishWordsInTranslated !== undefined && (
                    <div className="detail-item">
                      <strong>English words found:</strong> {item.englishWordsInTranslated} words
                    </div>
                  )}
                  {item.similarity && (
                    <div className="detail-item">
                      <strong>Similarity:</strong> {item.similarity}%
                    </div>
                  )}
                  {item.englishWordsFoundRatio && (
                    <div className={`detail-item ${parseFloat(item.englishWordsFoundRatio) > 80 ? 'warning' : ''}`}>
                      <strong>English words ratio:</strong> {item.englishWordsFoundRatio}%
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {(activeTab === 'translated' ? translated : notTranslated).length === 0 && (
          <div className="empty-state">
            No {activeTab === 'translated' ? 'translated' : 'not translated'} files found.
          </div>
        )}
      </div>
    </div>
  );
}

export default ResultsTable;

