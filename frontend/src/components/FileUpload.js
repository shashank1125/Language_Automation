import React, { useState } from 'react';
import './FileUpload.css';

function FileUpload({ onCompare, loading, error }) {
  const [englishFile, setEnglishFile] = useState(null);
  const [translatedFile, setTranslatedFile] = useState(null);
  const [englishFileName, setEnglishFileName] = useState('');
  const [translatedFileName, setTranslatedFileName] = useState('');

  const handleEnglishFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setEnglishFile(file);
      setEnglishFileName(file.name);
    }
  };

  const handleTranslatedFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setTranslatedFile(file);
      setTranslatedFileName(file.name);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (englishFile && translatedFile) {
      onCompare(englishFile, translatedFile);
    }
  };

  const handleReset = () => {
    setEnglishFile(null);
    setTranslatedFile(null);
    setEnglishFileName('');
    setTranslatedFileName('');
  };

  return (
    <div className="file-upload-container">
      <form onSubmit={handleSubmit} className="upload-form">
        <div className="upload-section">
          <h2>Upload English Folder (ZIP)</h2>
          <div className="file-input-wrapper">
            <label htmlFor="english-file" className="file-label">
              <span className="file-label-text">
                {englishFileName || 'Choose English ZIP file'}
              </span>
              <span className="file-label-button">Browse</span>
            </label>
            <input
              id="english-file"
              type="file"
              accept=".zip"
              onChange={handleEnglishFileChange}
              disabled={loading}
              className="file-input"
            />
          </div>
        </div>

        <div className="upload-section">
          <h2>Upload Translated Folder (ZIP)</h2>
          <div className="file-input-wrapper">
            <label htmlFor="translated-file" className="file-label">
              <span className="file-label-text">
                {translatedFileName || 'Choose Translated ZIP file'}
              </span>
              <span className="file-label-button">Browse</span>
            </label>
            <input
              id="translated-file"
              type="file"
              accept=".zip"
              onChange={handleTranslatedFileChange}
              disabled={loading}
              className="file-input"
            />
          </div>
        </div>

        {error && (
          <div className="error-message">
            <strong>Error:</strong> {error}
          </div>
        )}

        <div className="button-group">
          <button
            type="submit"
            disabled={!englishFile || !translatedFile || loading}
            className="submit-button"
          >
            {loading ? 'Comparing...' : 'Compare Translations'}
          </button>
          {(englishFile || translatedFile) && !loading && (
            <button
              type="button"
              onClick={handleReset}
              className="reset-button"
            >
              Reset
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

export default FileUpload;

