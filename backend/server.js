const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');
const AdmZip = require('adm-zip');
const cors = require('cors');
const Tesseract = require('tesseract.js');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'uploads');
    fs.ensureDirSync(uploadDir);
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + '.zip');
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 100 * 1024 * 1024 } // 100MB limit
});

// Utility function to extract zip file
function extractZip(zipPath, extractTo) {
  try {
    const zip = new AdmZip(zipPath);
    zip.extractAllTo(extractTo, true);
    return true;
  } catch (error) {
    console.error('Error extracting zip:', error);
    return false;
  }
}

// Utility function to extract text from image using OCR
async function extractTextFromImage(imagePath) {
  try {
    console.log(`[OCR] Processing image: ${imagePath}`);
    
    // Check if file exists
    if (!fs.existsSync(imagePath)) {
      console.error(`[OCR] Image file does not exist: ${imagePath}`);
      return '';
    }
    
    const { data: { text } } = await Tesseract.recognize(imagePath, 'eng', {
      logger: m => {
        if (m.status === 'recognizing text') {
          console.log(`[OCR] Progress: ${Math.round(m.progress * 100)}%`);
        }
      }
    });
    
    const extractedText = text.trim();
    console.log(`[OCR] Extracted ${extractedText.length} characters from ${imagePath}`);
    console.log(`[OCR] Sample text: "${extractedText.substring(0, 100)}..."`);
    
    return extractedText;
  } catch (error) {
    console.error(`[OCR] Error extracting text from ${imagePath}:`, error);
    console.error(`[OCR] Error details:`, error.message, error.stack);
    return '';
  }
}

// Utility function to extract image number from filename
function extractImageNumber(filename) {
  // Try to find numbers in filename (e.g., "image1.png", "001.jpg", "img_5.png", "screen_10.png")
  // Look for the last number in the filename (most likely the image number)
  const matches = filename.match(/(\d+)/g);
  if (matches && matches.length > 0) {
    // Use the last number found (usually the image number)
    return parseInt(matches[matches.length - 1], 10);
  }
  return null;
}

// Utility function to read text files and images recursively
async function readFiles(dir, fileMap = {}, processLog = [], imageNumberMap = {}) {
  try {
    // Check if directory exists
    if (!fs.existsSync(dir)) {
      console.error(`[READFILES] Directory does not exist: ${dir}`);
      processLog.push({ step: 'Error', file: dir, status: 'failed', error: 'Directory does not exist' });
      return { fileMap, processLog, imageNumberMap };
    }
    
    const files = fs.readdirSync(dir);
    
    // Sort files to maintain consistent order
    files.sort();
    
    console.log(`[READFILES] Reading directory: ${dir}, Found ${files.length} items`);
    if (files.length === 0) {
      console.warn(`[READFILES] WARNING: Directory is empty: ${dir}`);
    }
    
    for (const file of files) {
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);
      
      if (stat.isDirectory()) {
        console.log(`[READFILES] Entering subdirectory: ${filePath}`);
        await readFiles(filePath, fileMap, processLog, imageNumberMap);
      } else {
        const ext = path.extname(file).toLowerCase();
        const relativePath = path.relative(dir, filePath);
        
        console.log(`[READFILES] Processing file: ${file}, Extension: ${ext}, Path: ${relativePath}`);
        
        try {
          // Handle image files with OCR
          if (['.png', '.jpg', '.jpeg', '.bmp', '.gif', '.tiff', '.webp'].includes(ext)) {
            console.log(`[READFILES] Detected image file: ${file}`);
            processLog.push({ step: 'OCR', file: relativePath, status: 'processing' });
            const content = await extractTextFromImage(filePath);
            
            // Extract image number for matching
            const imageNumber = extractImageNumber(file);
            console.log(`[READFILES] Image ${file} -> Number: ${imageNumber}`);
            const key = imageNumber !== null ? `IMAGE_${imageNumber}` : relativePath;
            
            fileMap[key] = {
              content: content,
              originalPath: relativePath,
              imageNumber: imageNumber,
              isImage: true
            };
            
            if (imageNumber !== null) {
              imageNumberMap[imageNumber] = relativePath;
            }
            
            const wordCount = content.split(/\s+/).filter(w => w.length > 0).length;
            console.log(`[READFILES] Extracted ${wordCount} words from image ${file}`);
            
            processLog.push({ 
              step: 'OCR', 
              file: relativePath, 
              status: 'completed',
              imageNumber: imageNumber,
              wordsFound: wordCount
            });
          }
          // Handle text files
          else if (['.txt', '.json', '.xml', '.csv', '.md', '.html'].includes(ext) || !ext) {
            console.log(`[READFILES] Detected text file: ${file}`);
            processLog.push({ step: 'Read', file: relativePath, status: 'processing' });
            const content = fs.readFileSync(filePath, 'utf-8');
            fileMap[relativePath] = {
              content: content.trim(),
              originalPath: relativePath,
              imageNumber: null,
              isImage: false
            };
            const wordCount = content.trim().split(/\s+/).filter(w => w.length > 0).length;
            console.log(`[READFILES] Read ${wordCount} words from text file ${file}`);
            
            processLog.push({ 
              step: 'Read', 
              file: relativePath, 
              status: 'completed',
              wordsFound: wordCount
            });
          } else {
            console.log(`[READFILES] Skipping unsupported file type: ${file} (${ext})`);
          }
        } catch (error) {
          console.error(`[READFILES] Error reading file ${filePath}:`, error);
          processLog.push({ step: 'Error', file: relativePath, status: 'failed', error: error.message });
        }
      }
    }
  } catch (error) {
    console.error(`[READFILES] Error reading directory ${dir}:`, error);
    processLog.push({ step: 'Error', file: dir, status: 'failed', error: error.message });
  }
  
  console.log(`[READFILES] Completed reading ${dir}, Found ${Object.keys(fileMap).length} files`);
  return { fileMap, processLog, imageNumberMap };
}

// Utility function to normalize and tokenize text into words/tokens
function tokenizeText(text) {
  if (!text || text.trim().length === 0) return [];
  
  // Remove punctuation, normalize whitespace, convert to lowercase
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ') // Replace punctuation with space
    .replace(/\s+/g, ' ')     // Normalize whitespace
    .trim()
    .split(/\s+/)              // Split into words
    .filter(word => word.length > 0); // Remove empty strings
}

// Enhanced word comparison - checks if words are the same (case-insensitive)
function wordsAreEqual(word1, word2) {
  return word1.toLowerCase().trim() === word2.toLowerCase().trim();
}

// Utility function to compare content word-by-word
function compareContent(englishFiles, translatedFiles, processLog = []) {
  const results = {
    translated: [], // OK - English ≠ Translated
    notTranslated: [] // NG - English = Translated
  };

  // Create sets of keys (image numbers or file paths)
  const englishKeys = new Set(Object.keys(englishFiles));
  const translatedKeys = new Set(Object.keys(translatedFiles));
  const allKeys = new Set([...englishKeys, ...translatedKeys]);

  console.log(`[COMPARE] Starting comparison of ${allKeys.size} files`);
  console.log(`[COMPARE] English keys: ${englishKeys.size}, Translated keys: ${translatedKeys.size}`);

  allKeys.forEach((key, index) => {
    const englishFileData = englishFiles[key] || null;
    const translatedFileData = translatedFiles[key] || null;
    
    const englishContent = englishFileData ? (englishFileData.content || '') : '';
    const translatedContent = translatedFileData ? (translatedFileData.content || '') : '';
    
    const englishPath = englishFileData ? englishFileData.originalPath : key;
    const translatedPath = translatedFileData ? translatedFileData.originalPath : key;
    const displayPath = englishPath || translatedPath || key;

    processLog.push({ 
      step: 'Compare', 
      file: displayPath, 
      status: 'processing',
      fileNumber: index + 1,
      totalFiles: allKeys.size,
      imageNumber: englishFileData?.imageNumber || translatedFileData?.imageNumber || null
    });

    // Tokenize both texts into words/tokens
    const englishWords = tokenizeText(englishContent);
    const translatedWords = tokenizeText(translatedContent);

    const englishWordCount = englishWords.length;
    const translatedWordCount = translatedWords.length;

    console.log(`[COMPARE] File: ${displayPath} (Key: ${key})`);
    console.log(`[COMPARE] English words: ${englishWordCount}, Translated words: ${translatedWordCount}`);
    console.log(`[COMPARE] English sample: "${englishContent.substring(0, 50)}..."`);
    console.log(`[COMPARE] Translated sample: "${translatedContent.substring(0, 50)}..."`);

    if (englishContent && translatedContent) {
      // Enhanced word-by-word comparison
      let matchingWords = 0;
      let totalComparisons = Math.max(englishWords.length, translatedWords.length);
      
      // Compare each word position - check if words match
      const minLength = Math.min(englishWords.length, translatedWords.length);
      
      for (let i = 0; i < minLength; i++) {
        if (wordsAreEqual(englishWords[i], translatedWords[i])) {
          matchingWords++;
        }
      }
      
      // Also check if any English words appear in translated text (even if position differs)
      let englishWordsInTranslated = 0;
      for (const engWord of englishWords) {
        if (translatedWords.some(transWord => wordsAreEqual(engWord, transWord))) {
          englishWordsInTranslated++;
        }
      }

      // Calculate similarity percentage based on matching words
      const similarity = totalComparisons > 0 
        ? (matchingWords / totalComparisons) * 100 
        : 0;
      
      // Calculate how many English words appear in translated text
      const englishWordsFoundRatio = englishWordCount > 0 
        ? (englishWordsInTranslated / englishWordCount) * 100 
        : 0;

      console.log(`[COMPARE] Matching words (position): ${matchingWords}/${totalComparisons}`);
      console.log(`[COMPARE] English words found in translated: ${englishWordsInTranslated}/${englishWordCount}`);
      console.log(`[COMPARE] Similarity: ${similarity.toFixed(2)}%`);
      console.log(`[COMPARE] English words found ratio: ${englishWordsFoundRatio.toFixed(2)}%`);

      // More aggressive detection: if most English words appear in translated text, it's likely not translated
      // Also check if similarity is high OR if most English words are found in translated
      const isNotTranslated = 
        similarity > 90 ||  // High positional similarity
        (englishWordsFoundRatio > 80 && englishWordCount > 0) || // Most English words found in translated
        (englishWordCount === translatedWordCount && matchingWords === englishWordCount && englishWordCount > 0) || // Perfect match
        (englishContent.toLowerCase().trim() === translatedContent.toLowerCase().trim()); // Exact match

      if (isNotTranslated) {
        // Not translated - English equals translated
        console.log(`[COMPARE] Result: NG (Not Translated) - ${displayPath}`);
        results.notTranslated.push({
          file: displayPath,
          englishPath: englishPath,
          translatedPath: translatedPath,
          imageNumber: englishFileData?.imageNumber || translatedFileData?.imageNumber || null,
          english: englishContent.substring(0, 300) + (englishContent.length > 300 ? '...' : ''),
          translated: translatedContent.substring(0, 300) + (translatedContent.length > 300 ? '...' : ''),
          status: 'NG',
          englishWordCount,
          translatedWordCount,
          matchingWords,
          englishWordsInTranslated,
          similarity: similarity.toFixed(2),
          englishWordsFoundRatio: englishWordsFoundRatio.toFixed(2)
        });
        processLog.push({ 
          step: 'Compare', 
          file: displayPath, 
          status: 'completed',
          result: 'NG',
          similarity: similarity.toFixed(2),
          englishWordsFoundRatio: englishWordsFoundRatio.toFixed(2)
        });
      } else {
        // Translated - English differs from translated
        console.log(`[COMPARE] Result: OK (Translated) - ${displayPath}`);
        results.translated.push({
          file: displayPath,
          englishPath: englishPath,
          translatedPath: translatedPath,
          imageNumber: englishFileData?.imageNumber || translatedFileData?.imageNumber || null,
          english: englishContent.substring(0, 300) + (englishContent.length > 300 ? '...' : ''),
          translated: translatedContent.substring(0, 300) + (translatedContent.length > 300 ? '...' : ''),
          status: 'OK',
          englishWordCount,
          translatedWordCount,
          matchingWords,
          englishWordsInTranslated,
          similarity: similarity.toFixed(2),
          englishWordsFoundRatio: englishWordsFoundRatio.toFixed(2)
        });
        processLog.push({ 
          step: 'Compare', 
          file: displayPath, 
          status: 'completed',
          result: 'OK',
          similarity: similarity.toFixed(2),
          englishWordsFoundRatio: englishWordsFoundRatio.toFixed(2)
        });
      }
    } else if (englishContent && !translatedContent) {
      // English exists but translated doesn't
      console.log(`[COMPARE] Result: NG (Missing Translation) - ${displayPath}`);
      results.notTranslated.push({
        file: displayPath,
        englishPath: englishPath,
        translatedPath: 'Missing',
        imageNumber: englishFileData?.imageNumber || null,
        english: englishContent.substring(0, 300) + (englishContent.length > 300 ? '...' : ''),
        translated: 'Missing',
        status: 'NG',
        englishWordCount: englishWords.length,
        translatedWordCount: 0,
        matchingWords: 0,
        englishWordsInTranslated: 0,
        similarity: '0.00',
        englishWordsFoundRatio: '0.00'
      });
      processLog.push({ 
        step: 'Compare', 
        file: displayPath, 
        status: 'completed',
        result: 'NG',
        reason: 'Missing translation'
      });
    } else if (!englishContent && translatedContent) {
      // Translated exists but English doesn't
      console.log(`[COMPARE] Result: OK (New Translation) - ${displayPath}`);
      results.translated.push({
        file: displayPath,
        englishPath: 'Missing',
        translatedPath: translatedPath,
        imageNumber: translatedFileData?.imageNumber || null,
        english: 'Missing',
        translated: translatedContent.substring(0, 300) + (translatedContent.length > 300 ? '...' : ''),
        status: 'OK',
        englishWordCount: 0,
        translatedWordCount: translatedWords.length,
        matchingWords: 0,
        englishWordsInTranslated: 0,
        similarity: '0.00',
        englishWordsFoundRatio: '0.00'
      });
      processLog.push({ 
        step: 'Compare', 
        file: displayPath, 
        status: 'completed',
        result: 'OK',
        reason: 'New translation'
      });
    } else {
      // Both empty
      processLog.push({ 
        step: 'Compare', 
        file: displayPath, 
        status: 'skipped',
        reason: 'Both files empty'
      });
    }
  });

  console.log(`[COMPARE] Comparison complete: ${results.translated.length} OK, ${results.notTranslated.length} NG`);
  return results;
}

// API endpoint to compare uploaded folders
app.post('/api/compare', upload.fields([
  { name: 'englishFolder', maxCount: 1 },
  { name: 'translatedFolder', maxCount: 1 }
]), async (req, res) => {
  try {
    if (!req.files || !req.files.englishFolder || !req.files.translatedFolder) {
      return res.status(400).json({ error: 'Please upload both English and Translated zip files' });
    }

    const englishZipPath = req.files.englishFolder[0].path;
    const translatedZipPath = req.files.translatedFolder[0].path;

    // Create extraction directories
    const englishExtractDir = path.join(__dirname, 'extracted', 'english-' + Date.now());
    const translatedExtractDir = path.join(__dirname, 'extracted', 'translated-' + Date.now());

    fs.ensureDirSync(englishExtractDir);
    fs.ensureDirSync(translatedExtractDir);

    // Extract zip files
    console.log('[PROCESS] Extracting ZIP files...');
    const englishExtracted = extractZip(englishZipPath, englishExtractDir);
    const translatedExtracted = extractZip(translatedZipPath, translatedExtractDir);

    if (!englishExtracted || !translatedExtracted) {
      return res.status(500).json({ error: 'Failed to extract zip files' });
    }
    console.log('[PROCESS] ZIP files extracted successfully');

    // Process log for tracking
    const allProcessLog = [];
    allProcessLog.push({ step: 'Extract', status: 'completed', message: 'ZIP files extracted' });

    // Read all files (text and images) from both directories
    console.log('[PROCESS] Reading English files...');
    allProcessLog.push({ step: 'Read', status: 'processing', folder: 'English' });
    
    const englishProcessLog = [];
    const englishResult = await readFiles(englishExtractDir, {}, englishProcessLog, {});
    const englishFiles = englishResult.fileMap;
    
    console.log(`[PROCESS] Found ${Object.keys(englishFiles).length} English files`);
    console.log(`[PROCESS] English file keys:`, Object.keys(englishFiles));
    console.log(`[PROCESS] English image numbers:`, Object.keys(englishResult.imageNumberMap || {}));
    
    // Log sample of English files
    if (Object.keys(englishFiles).length > 0) {
      const sampleKey = Object.keys(englishFiles)[0];
      console.log(`[PROCESS] Sample English file: ${sampleKey}`, JSON.stringify(englishFiles[sampleKey], null, 2));
    } else {
      console.warn(`[PROCESS] WARNING: No English files found in ${englishExtractDir}`);
      // List what's actually in the directory
      try {
        const dirContents = fs.readdirSync(englishExtractDir);
        console.log(`[PROCESS] Directory contents:`, dirContents);
      } catch (e) {
        console.error(`[PROCESS] Cannot read directory:`, e);
      }
    }

    console.log('[PROCESS] Reading Translated files...');
    allProcessLog.push({ step: 'Read', status: 'processing', folder: 'Translated' });
    
    const translatedProcessLog = [];
    const translatedResult = await readFiles(translatedExtractDir, {}, translatedProcessLog, {});
    const translatedFiles = translatedResult.fileMap;
    
    console.log(`[PROCESS] Found ${Object.keys(translatedFiles).length} Translated files`);
    console.log(`[PROCESS] Translated file keys:`, Object.keys(translatedFiles));
    console.log(`[PROCESS] Translated image numbers:`, Object.keys(translatedResult.imageNumberMap || {}));
    
    // Log sample of Translated files
    if (Object.keys(translatedFiles).length > 0) {
      const sampleKey = Object.keys(translatedFiles)[0];
      console.log(`[PROCESS] Sample Translated file: ${sampleKey}`, JSON.stringify(translatedFiles[sampleKey], null, 2));
    } else {
      console.warn(`[PROCESS] WARNING: No Translated files found in ${translatedExtractDir}`);
      // List what's actually in the directory
      try {
        const dirContents = fs.readdirSync(translatedExtractDir);
        console.log(`[PROCESS] Directory contents:`, dirContents);
      } catch (e) {
        console.error(`[PROCESS] Cannot read directory:`, e);
      }
    }
    
    // Merge process logs
    allProcessLog.push(...englishProcessLog);
    allProcessLog.push(...translatedProcessLog);
    
    // Check if we have any files to compare
    if (Object.keys(englishFiles).length === 0 && Object.keys(translatedFiles).length === 0) {
      return res.status(400).json({ 
        error: 'No files found in uploaded ZIP files. Please ensure your ZIP files contain images (.png, .jpg, etc.) or text files (.txt, .json, etc.)',
        processLog: allProcessLog
      });
    }

    // Compare content word-by-word
    console.log('[PROCESS] Starting word-by-word comparison...');
    console.log(`[PROCESS] Comparing ${Object.keys(englishFiles).length} English files with ${Object.keys(translatedFiles).length} Translated files`);
    allProcessLog.push({ step: 'Compare', status: 'processing', message: 'Starting comparison' });
    const comparisonResults = compareContent(englishFiles, translatedFiles, allProcessLog);
    
    console.log(`[PROCESS] Comparison complete:`);
    console.log(`[PROCESS] - Translated (OK): ${comparisonResults.translated.length}`);
    console.log(`[PROCESS] - Not Translated (NG): ${comparisonResults.notTranslated.length}`);
    console.log(`[PROCESS] - Total: ${comparisonResults.translated.length + comparisonResults.notTranslated.length}`);

    // Cleanup extracted files
    setTimeout(() => {
      fs.removeSync(englishExtractDir);
      fs.removeSync(translatedExtractDir);
      fs.removeSync(englishZipPath);
      fs.removeSync(translatedZipPath);
    }, 60000); // Cleanup after 1 minute

    // Return results with process log
    const responseData = {
      success: true,
      results: comparisonResults,
      summary: {
        totalFiles: comparisonResults.translated.length + comparisonResults.notTranslated.length,
        translated: comparisonResults.translated.length,
        notTranslated: comparisonResults.notTranslated.length
      },
      processLog: allProcessLog // Include process log for visibility
    };
    
    console.log(`[PROCESS] Sending response with ${allProcessLog.length} process log entries`);
    console.log(`[PROCESS] Response summary:`, responseData.summary);
    
    res.json(responseData);

  } catch (error) {
    console.error('Error processing comparison:', error);
    res.status(500).json({ error: 'Internal server error: ' + error.message });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Translation Comparison API is running' });
  console.log("Hi");
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
});

