const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const readline = require('readline');
const Dataset = require('../models/Dataset');
const { verifyToken } = require('../middleware/auth');

// Setup storage
const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${uniqueSuffix}-${file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_')}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.csv' || file.mimetype === 'text/csv' || file.mimetype === 'application/vnd.ms-excel') {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are supported'));
    }
  },
});

/**
 * Helper to analyze CSV content
 */
async function analyzeCsv(filePath) {
  const fileStream = fs.createReadStream(filePath);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity,
  });

  let rowCount = 0;
  let headers = [];
  let totalCells = 0;
  let missingCells = 0;
  const previewRows = [];

  for await (const line of rl) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const values = trimmed.split(',').map((v) => v.trim().replace(/^["']|["']$/g, ''));

    if (rowCount === 0) {
      headers = values;
    } else {
      totalCells += headers.length;
      values.forEach((v) => {
        if (v === '' || v.toLowerCase() === 'nan' || v.toLowerCase() === 'null') {
          missingCells++;
        }
      });

      if (previewRows.length < 15) {
        const rowObj = {};
        headers.forEach((h, idx) => {
          rowObj[h] = values[idx] ?? '';
        });
        previewRows.push(rowObj);
      }
    }
    rowCount++;
  }

  const actualRows = Math.max(0, rowCount - 1);
  const qualityScore =
    totalCells > 0 ? Math.max(0, Math.round(((totalCells - missingCells) / totalCells) * 100)) : 100;

  return {
    rowCount: actualRows,
    columnCount: headers.length,
    columns: headers,
    qualityScore,
    previewRows,
  };
}

/**
 * POST /api/datasets/upload
 * Uses multer error-first callback pattern so fileFilter errors are caught properly.
 */
router.post('/upload', verifyToken, (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      // Multer errors (file type, size limit, etc.)
      return res.status(400).json({ error: err.message || 'File upload error.' });
    }
    next();
  });
}, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload a CSV file. Only .csv format is supported.' });
    }

    const { rowCount, columnCount, columns, qualityScore } = await analyzeCsv(req.file.path);

    const dataset = new Dataset({
      userId: req.user._id,
      filename: req.file.filename || req.file.originalname,
      originalName: req.file.originalname,
      fileName: req.file.originalname,
      path: req.file.path,
      filePath: req.file.path,
      rowCount,
      columnCount,
      columns,
      qualityScore,
      status: 'Uploaded',
    });

    await dataset.save();

    res.status(201).json({
      message: 'Dataset uploaded and analyzed successfully',
      dataset,
    });
  } catch (err) {
    console.error('Dataset upload error:', err);
    res.status(500).json({ error: 'Failed to process dataset', details: err.message });
  }
});

/**
 * GET /api/datasets
 */
router.get('/', verifyToken, async (req, res) => {
  try {
    const query = req.user.role === 'Admin' ? {} : { userId: req.user._id };
    const datasets = await Dataset.find(query).sort({ createdAt: -1 }).populate('userId', 'name email companyName');
    res.json(datasets);
  } catch (err) {
    res.status(500).json({ error: 'Error fetching datasets', details: err.message });
  }
});

/**
 * GET /api/datasets/:id
 */
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const dataset = await Dataset.findById(req.params.id);
    if (!dataset) {
      return res.status(404).json({ error: 'Dataset not found' });
    }

    if (req.user.role !== 'Admin' && dataset.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }

    let previewRows = [];
    if (fs.existsSync(dataset.filePath)) {
      const analysis = await analyzeCsv(dataset.filePath);
      previewRows = analysis.previewRows;
    }

    res.json({
      dataset,
      preview: {
        columns: dataset.columns.map((col) => ({
          name: col,
          type: col.toLowerCase().includes('date')
            ? 'date'
            : col.toLowerCase().includes('amount') || col.toLowerCase().includes('price') || col.toLowerCase().includes('revenue') || col.toLowerCase().includes('sales')
            ? 'currency'
            : 'string',
          missingPct: 0,
          sample: previewRows[0]?.[col] || '—',
        })),
        rows: previewRows,
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Error fetching dataset details', details: err.message });
  }
});

/**
 * DELETE /api/datasets/:id
 */
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const dataset = await Dataset.findById(req.params.id);
    if (!dataset) {
      return res.status(404).json({ error: 'Dataset not found' });
    }

    if (req.user.role !== 'Admin' && dataset.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (fs.existsSync(dataset.filePath)) {
      try {
        fs.unlinkSync(dataset.filePath);
      } catch (e) {
        console.warn('Could not remove file on disk:', e.message);
      }
    }

    await Dataset.findByIdAndDelete(req.params.id);
    res.json({ message: 'Dataset deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Error deleting dataset', details: err.message });
  }
});

module.exports = router;

