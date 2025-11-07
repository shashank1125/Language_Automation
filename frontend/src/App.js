import React, { useState } from 'react';
import './App.css';
import FileUpload from './components/FileUpload';
import ResultsTable from './components/ResultsTable';

function App() {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleComparison = async (englishFile, translatedFile) => {
    setLoading(true);
    setError(null);
    setResults(null);

    try {
      console.log('[FRONTEND] Starting comparison...');
      console.log('[FRONTEND] English file:', englishFile.name, englishFile.size, 'bytes');
      console.log('[FRONTEND] Translated file:', translatedFile.name, translatedFile.size, 'bytes');

      const formData = new FormData();
      formData.append('englishFolder', englishFile);
      formData.append('translatedFolder', translatedFile);

      const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
      console.log('[FRONTEND] Sending request to:', `${API_URL}/api/compare`);
      
      const response = await fetch(`${API_URL}/api/compare`, {
        method: 'POST',
        body: formData,
      });

      console.log('[FRONTEND] Response status:', response.status, response.statusText);

      if (!response.ok) {
        let errorMessage = 'Failed to compare files';
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
          console.error('[FRONTEND] Error response:', errorData);
        } catch (e) {
          errorMessage = `Server error: ${response.status} ${response.statusText}`;
          console.error('[FRONTEND] Failed to parse error response:', e);
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      console.log('[FRONTEND] Received data:', data);
      console.log('[FRONTEND] Results summary:', data.summary);
      console.log('[FRONTEND] Process log entries:', data.processLog?.length || 0);
      
      if (!data.results || (!data.results.translated && !data.results.notTranslated)) {
        console.warn('[FRONTEND] No results found in response');
      }
      
      setResults(data);
    } catch (err) {
      console.error('[FRONTEND] Comparison error:', err);
      setError(err.message);
      // Keep results null so user can try again
      setResults(null);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setResults(null);
    setError(null);
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Translation Comparison Tool</h1>
        <p>Upload English and Translated zip folders to compare translations</p>
      </header>

      <main className="App-main">
        {!results ? (
          <FileUpload
            onCompare={handleComparison}
            loading={loading}
            error={error}
          />
        ) : (
          <ResultsTable
            results={results}
            onReset={handleReset}
          />
        )}
      </main>
    </div>
  );
}

export default App;

