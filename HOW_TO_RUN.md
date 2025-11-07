# How to Run Translation Comparison Tool

This application consists of a backend API server and a React frontend. Follow these steps to run the application.

## Prerequisites

- Node.js (v14 or higher)
- npm (v6 or higher) or yarn

## Step 1: Install Backend Dependencies

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

## Step 2: Start Backend Server

1. Start the backend server:
```bash
npm start
```

   Or for development with auto-reload:
```bash
npm run dev
```

2. The backend server will start on `http://localhost:5000`
3. You should see: `Server is running on port 5000`

## Step 3: Install Frontend Dependencies

1. Open a new terminal window
2. Navigate to the frontend directory:
```bash
cd frontend
```

3. Install dependencies:
```bash
npm install
```

## Step 4: Start Frontend Application

1. Start the React development server:
```bash
npm start
```

2. The frontend will automatically open in your browser at `http://localhost:3000`
3. If it doesn't open automatically, navigate to `http://localhost:3000` manually

## Step 5: Using the Application

1. **Prepare your ZIP files:**
   - Create a ZIP file containing your English language files (text files, JSON, XML, etc.)
   - Create a ZIP file containing your translated language files
   - Ensure both ZIP files have similar file structures

2. **Upload files:**
   - Click "Browse" to select the English ZIP file
   - Click "Browse" to select the Translated ZIP file
   - Click "Compare Translations" button

3. **View results:**
   - The results page will show:
     - Summary cards with total files, translated (OK), and not translated (NG) counts
     - Two tabs: "Translated (OK)" and "Not Translated (NG)"
     - A table showing file paths, English content, and translated content
   - Files marked as "OK" have different content (translated)
   - Files marked as "NG" have identical content (not translated)

## API Endpoints

### POST `/api/compare`
- **Description:** Compares English and translated ZIP folders
- **Request:** Multipart form data with:
  - `englishFolder`: ZIP file containing English files
  - `translatedFolder`: ZIP file containing translated files
- **Response:** JSON with comparison results

### GET `/api/health`
- **Description:** Health check endpoint
- **Response:** `{ status: 'OK', message: '...' }`

## Troubleshooting

### Backend Issues

1. **Port 5000 already in use:**
   - Change the PORT in `backend/server.js` or set environment variable:
   ```bash
   PORT=5001 npm start
   ```

2. **File upload fails:**
   - Ensure ZIP files are not corrupted
   - Check file size (max 100MB)
   - Verify ZIP files contain supported files:
     - Text files: .txt, .json, .xml, .csv, .md, .html
     - Image files: .png, .jpg, .jpeg, .bmp, .gif, .tiff, .webp (processed with OCR)

### Frontend Issues

1. **Cannot connect to backend:**
   - Ensure backend is running on port 5000
   - Check if CORS is enabled (should be by default)
   - If backend is on different port, update API URL in `frontend/src/App.js`

2. **Port 3000 already in use:**
   - React will automatically suggest using a different port
   - Or set PORT environment variable:
   ```bash
   PORT=3001 npm start
   ```

## Project Structure

```
LMT/
├── backend/
│   ├── server.js          # Express server
│   ├── package.json       # Backend dependencies
│   ├── uploads/           # Temporary upload storage (auto-created)
│   └── extracted/         # Temporary extraction directory (auto-created)
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── App.js         # Main app component
│   │   ├── App.css
│   │   ├── index.js       # Entry point
│   │   ├── index.css
│   │   └── components/
│   │       ├── FileUpload.js
│   │       ├── FileUpload.css
│   │       ├── ResultsTable.js
│   │       └── ResultsTable.css
│   └── package.json       # Frontend dependencies
└── HOW_TO_RUN.md          # This file
```

## How Comparison Works

### Process Flow:
1. **Extract ZIP files** - Both English and Translated ZIP files are extracted
2. **Read Files** - Text files are read directly, image files are processed with OCR
3. **OCR Processing** - Images are scanned to extract text using Tesseract.js
4. **Word-by-Word Comparison** - Each file's content is:
   - Tokenized into individual words
   - Normalized (lowercase, punctuation removed)
   - Compared word-by-word position
   - Similarity percentage calculated
5. **Classification**:
   - **OK (Translated)**: Similarity < 95% or significant word differences
   - **NG (Not Translated)**: Similarity > 95% or identical word sequences

### Comparison Accuracy:
- **Word-by-word analysis** for precise matching
- **Similarity percentage** shows how much content matches
- **Word count** comparison for each file
- **Matching words** count shows exact matches

## Notes

- Uploaded files are automatically cleaned up after 1 minute
- The comparison is case-insensitive and punctuation-insensitive
- Text files and images (via OCR) are both supported
- Files are matched by their relative path within the ZIP archive
- If a file exists in one ZIP but not the other, it's marked accordingly
- OCR processing may take longer for images - progress is shown in the process log

## Development

For development, you can use:
- Backend: `npm run dev` (requires nodemon)
- Frontend: `npm start` (includes hot-reload)

