# Translation Comparison Tool

A web application that compares English content with translated content to identify which files have been properly translated and which ones still contain untranslated (English) content.

## Features

- 📦 Upload ZIP folders containing English and translated files
- 🔍 Automatic comparison of file contents
- ✅ **OK Status**: Files that are translated (English ≠ Translated)
- ❌ **NG Status**: Files that are not translated (English = Translated)
- 📊 Tabular display of results with separate tabs for translated and not translated files
- 📈 Summary statistics showing total files, translated count, and not translated count

## Technology Stack

- **Backend**: Node.js + Express
- **Frontend**: React
- **File Handling**: Multer (uploads), Adm-Zip (extraction)

## Quick Start

See [HOW_TO_RUN.md](./HOW_TO_RUN.md) for detailed instructions.

### Quick Commands

**Backend:**
```bash
cd backend
npm install
npm start
```

**Frontend:**
```bash
cd frontend
npm install
npm start
```

## How It Works

1. User uploads two ZIP files:
   - English folder (ZIP)
   - Translated folder (ZIP)

2. Backend extracts both ZIP files and reads text content from:
   - `.txt`, `.json`, `.xml`, `.csv`, `.md`, `.html` files
   - Files without extensions (treated as text)

3. Files are matched by their relative path within the ZIP archive

4. Content comparison (word-by-word):
   - Text is tokenized into individual words
   - Words are normalized (lowercase, punctuation removed)
   - Each word position is compared
   - Similarity percentage is calculated
   - **OK (Translated)**: Similarity < 95% (content differs)
   - **NG (Not Translated)**: Similarity > 95% (content matches)

5. Results are displayed in a table format with:
   - File path
   - English content preview
   - Translated content preview
   - Status badge (OK/NG)
   - Detailed metrics (word counts, similarity percentage, matching words)
   - Process log showing OCR progress and comparison steps

## Supported File Types

### Text Files:
- Text files (`.txt`)
- JSON files (`.json`)
- XML files (`.xml`)
- CSV files (`.csv`)
- Markdown files (`.md`)
- HTML files (`.html`)
- Files without extensions

### Image Files (with OCR):
- PNG images (`.png`)
- JPEG images (`.jpg`, `.jpeg`)
- BMP images (`.bmp`)
- GIF images (`.gif`)
- TIFF images (`.tiff`)
- WebP images (`.webp`)

**Note:** Image files are processed using OCR (Optical Character Recognition) to extract text before comparison. The tool uses **word-by-word comparison** for accurate results.

## API Documentation

### POST `/api/compare`

Compare English and translated ZIP folders.

**Request:**
- Content-Type: `multipart/form-data`
- Fields:
  - `englishFolder`: ZIP file (max 100MB)
  - `translatedFolder`: ZIP file (max 100MB)

**Response:**
```json
{
  "success": true,
  "results": {
    "translated": [
      {
        "file": "path/to/file.txt",
        "english": "Hello World",
        "translated": "Bonjour le monde",
        "status": "OK"
      }
    ],
    "notTranslated": [
      {
        "file": "path/to/file2.txt",
        "english": "Hello",
        "translated": "Hello",
        "status": "NG"
      }
    ]
  },
  "summary": {
    "totalFiles": 2,
    "translated": 1,
    "notTranslated": 1
  }
}
```

### GET `/api/health`

Health check endpoint.

**Response:**
```json
{
  "status": "OK",
  "message": "Translation Comparison API is running"
}
```

## Project Structure

```
LMT/
├── backend/
│   ├── server.js          # Express server and API endpoints
│   ├── package.json       # Backend dependencies
│   ├── uploads/           # Temporary upload storage
│   └── extracted/         # Temporary extraction directory
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── App.js         # Main application component
│   │   ├── components/
│   │   │   ├── FileUpload.js    # File upload component
│   │   │   └── ResultsTable.js  # Results display component
│   │   └── index.js       # React entry point
│   └── package.json       # Frontend dependencies
├── README.md              # This file
└── HOW_TO_RUN.md          # Detailed run instructions
```

## Configuration

### Backend Port

Default: `5000`

To change, set environment variable:
```bash
PORT=5001 npm start
```

Or modify `backend/server.js`:
```javascript
const PORT = process.env.PORT || 5000;
```

### Frontend API URL

Default: `http://localhost:5000`

To change, modify `frontend/src/App.js`:
```javascript
const response = await fetch('http://your-backend-url/api/compare', {
  // ...
});
```

## Notes

- Files are automatically cleaned up after processing
- Comparison is case-insensitive
- Only text-based files are processed
- Files are matched by relative path within ZIP archives
- Maximum file upload size: 100MB per ZIP file

## License

ISC

