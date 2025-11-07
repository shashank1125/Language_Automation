# Translation Comparison Process Explained

This document explains in detail how the translation comparison tool works.

## Overview

The tool compares English content with translated content to identify which files have been properly translated. It uses **word-by-word comparison** for accurate results and supports both text files and images (via OCR).

## Step-by-Step Process

### 1. File Upload & Extraction

```
User uploads ZIP files
    ↓
Backend receives files
    ↓
Extract ZIP files to temporary directories
```

- English ZIP → `extracted/english-{timestamp}/`
- Translated ZIP → `extracted/translated-{timestamp}/`

### 2. File Reading & OCR Processing

For each file in the extracted directories:

#### Text Files (.txt, .json, .xml, .csv, .md, .html)
```
Read file content directly
    ↓
Extract text content
    ↓
Count words
```

#### Image Files (.png, .jpg, .jpeg, .bmp, .gif, .tiff, .webp)
```
Detect image file
    ↓
Run OCR (Tesseract.js)
    ↓
Extract text from image
    ↓
Count words found
```

**OCR Process:**
- Uses Tesseract.js OCR engine
- Processes each image to extract text
- Shows progress percentage during processing
- Logs number of words found in each image

### 3. Word-by-Word Comparison

For each matching file path:

```
Get English content
    ↓
Get Translated content
    ↓
Tokenize both texts into words
    ↓
Normalize words (lowercase, remove punctuation)
    ↓
Compare word-by-word
    ↓
Calculate similarity percentage
```

#### Tokenization Process:
1. Convert to lowercase
2. Remove punctuation (replace with spaces)
3. Normalize whitespace (multiple spaces → single space)
4. Split into word array
5. Filter out empty strings

#### Comparison Logic:
```javascript
// Example:
English: "Hello World"
Translated: "Bonjour le monde"

English words: ["hello", "world"]
Translated words: ["bonjour", "le", "monde"]

Matching words: 0 (no matches)
Similarity: 0% (completely different = translated ✓)
```

```javascript
// Example:
English: "Hello World"
Translated: "Hello World"

English words: ["hello", "world"]
Translated words: ["hello", "world"]

Matching words: 2 (all match)
Similarity: 100% (identical = not translated ✗)
```

### 4. Classification

Files are classified based on similarity:

#### OK (Translated) - ✅
- Similarity < 95%
- OR word counts differ significantly
- OR word sequences differ

**Example:**
- English: "Welcome to our website"
- Translated: "Bienvenue sur notre site web"
- Similarity: 0% → **OK**

#### NG (Not Translated) - ❌
- Similarity > 95%
- OR identical word sequences
- OR English content equals translated content

**Example:**
- English: "Welcome to our website"
- Translated: "Welcome to our website"
- Similarity: 100% → **NG**

### 5. Results Display

Results include:

#### Summary Cards:
- **Total Files**: All files compared
- **Translated (OK)**: Files that are properly translated
- **Not Translated (NG)**: Files that need translation

#### Detailed Table:
- **Status**: OK or NG badge
- **File Path**: Relative path within ZIP
- **English Content**: Preview of English text
- **Translated Content**: Preview of translated text
- **Details**:
  - English word count
  - Translated word count
  - Matching words count
  - Similarity percentage

#### Process Log:
Shows the complete comparison process:
- **Extract**: ZIP extraction status
- **Read**: Text file reading status
- **OCR**: Image processing status with word counts
- **Compare**: Comparison results with similarity scores
- **Error**: Any errors encountered

## Accuracy Features

### Word-by-Word Analysis
- Compares each word position
- Accounts for word order differences
- Handles punctuation variations

### Similarity Calculation
```
Similarity = (Matching Words / Max(English Words, Translated Words)) × 100
```

### Edge Cases Handled:
1. **Missing Files**: If file exists in one ZIP but not the other
2. **Empty Files**: If content is empty in one or both files
3. **Different Word Counts**: Handles when translations have different word counts
4. **Punctuation**: Normalized for fair comparison
5. **Case Sensitivity**: Case-insensitive comparison

## Example Scenarios

### Scenario 1: Properly Translated
```
English: "Click here to continue"
Translated: "Cliquez ici pour continuer"

Words: ["click", "here", "to", "continue"] vs ["cliquez", "ici", "pour", "continuer"]
Matching: 0/4
Similarity: 0%
Result: OK (Translated) ✅
```

### Scenario 2: Not Translated
```
English: "Click here to continue"
Translated: "Click here to continue"

Words: ["click", "here", "to", "continue"] vs ["click", "here", "to", "continue"]
Matching: 4/4
Similarity: 100%
Result: NG (Not Translated) ❌
```

### Scenario 3: Partial Translation
```
English: "Welcome to our website"
Translated: "Welcome to notre site"

Words: ["welcome", "to", "our", "website"] vs ["welcome", "to", "notre", "site"]
Matching: 2/4
Similarity: 50%
Result: OK (Translated) ✅
```

### Scenario 4: Image with OCR
```
English Image: Contains text "Hello World"
Translated Image: Contains text "Bonjour le monde"

OCR extracts:
- English: "Hello World" → ["hello", "world"]
- Translated: "Bonjour le monde" → ["bonjour", "le", "monde"]

Matching: 0/3
Similarity: 0%
Result: OK (Translated) ✅
```

## Performance Considerations

- **OCR Processing**: Can be slower for images (depends on image size and complexity)
- **Large Files**: Word-by-word comparison handles large files efficiently
- **Progress Tracking**: Process log shows real-time progress
- **Memory Management**: Files are cleaned up after processing

## Troubleshooting

### "No image found" or "Not translated" errors:
1. **Check file paths**: Ensure files have matching paths in both ZIPs
2. **Check file types**: Verify images are in supported formats
3. **Check OCR quality**: Poor quality images may not extract text correctly
4. **Check similarity threshold**: Files with >95% similarity are marked as NG

### Improving OCR accuracy:
- Use high-quality images
- Ensure text is clear and readable
- Avoid heavily stylized fonts
- Use appropriate image resolution (300 DPI recommended)

