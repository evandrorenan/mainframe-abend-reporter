const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());

// Ensure uploads directory exists
const uploadDir = 'uploads';
if (!fs.existsSync(uploadDir)){
    fs.mkdirSync(uploadDir);
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
      cb(null, uploadDir)
    },
    filename: function (req, file, cb) {
      cb(null, file.fieldname + '-' + Date.now() + path.extname(file.originalname))
    }
});

const upload = multer({ storage: storage });

const jobs = {};

// POST /analyze
app.post('/api/analyze', upload.fields([{ name: 'sysdump', maxCount: 1 }, { name: 'report', maxCount: 1 }]), (req, res) => {
    console.log('Received analysis request');
    if (!req.files || !req.files['sysdump'] || !req.files['report']) {
        return res.status(400).send('Missing files');
    }

    const jobId = 'job-' + Date.now();
    jobs[jobId] = {
        id: jobId,
        status: 'QUEUED',
        startTime: Date.now()
    };

    // Simulate processing
    setTimeout(() => {
        jobs[jobId].status = 'PROCESSING';
        console.log(`Job ${jobId} is PROCESSING`);
    }, 2000);

    setTimeout(() => {
        jobs[jobId].status = 'COMPLETED';
        console.log(`Job ${jobId} is COMPLETED`);
    }, 5000);

    res.status(202).json({ jobId: jobId });
});

// GET /jobs/:jobId/status
app.get('/api/jobs/:jobId/status', (req, res) => {
    const jobId = req.params.jobId;
    const job = jobs[jobId];

    if (!job) {
        return res.status(404).send('Job not found');
    }

    res.json({
        status: job.status,
        message: `Job is ${job.status}`
    });
});

// GET /jobs/:jobId/source
app.get('/api/jobs/:jobId/source', (req, res) => {
    // Generate dummy source code
    const lines = [];
    for (let i = 1; i <= 600; i++) {
        let content = `000${i.toString().padStart(3, '0')}  MOVE 'TEST' TO WS-VAR-${i}.`;
        if (i === 105) {
            content = `000${i}  COMPUTE WS-TOTAL = WS-VAL1 / WS-VAL2.  *> ABEND HERE`;
        }
        lines.push({ lineNumber: i, content: content });
    }
    res.json({ lines: lines, totalLines: 600 });
});

// GET /jobs/:jobId/variables
app.get('/api/jobs/:jobId/variables', (req, res) => {
    const parentId = req.query.parentId;

    if (parentId) {
        // Return children
        res.json({
            variables: [
                { id: parentId + '-child1', name: 'WS-CHILD-1', type: 'PIC X(10)', value: 'CHILD DATA', hasChildren: false, isInvalid: false },
                { id: parentId + '-child2', name: 'WS-CHILD-2', type: 'PIC 9(5)', value: '12345', hasChildren: false, isInvalid: false }
            ],
            totalVariables: 2
        });
    } else {
        // Return root variables
        res.json({
            variables: [
                { id: 'var1', name: 'WS-GROUP-1', type: 'GROUP', value: '', hasChildren: true, isInvalid: false },
                { id: 'var2', name: 'WS-VAL1', type: 'PIC 9(3)', value: '100', hasChildren: false, isInvalid: false },
                { id: 'var3', name: 'WS-VAL2', type: 'PIC 9(3)', value: '000', hasChildren: false, isInvalid: true }, // Invalid/Cause of div by zero
                { id: 'var4', name: 'WS-TOTAL', type: 'PIC 9(5)', value: '00000', hasChildren: false, isInvalid: false }
            ],
            totalVariables: 4
        });
    }
});

// GET /jobs/:jobId/variables/:varId
app.get('/api/jobs/:jobId/variables/:varId', (req, res) => {
    res.json({
        id: req.params.varId,
        name: 'VAR-' + req.params.varId,
        type: 'PIC X(100)',
        value: 'FULL CONTENT OF VARIABLE ' + req.params.varId + ' '.repeat(50),
        isTruncated: false,
        hasChildren: false,
        isInvalid: false
    });
});

// GET /jobs/:jobId/annotations
app.get('/api/jobs/:jobId/annotations', (req, res) => {
    res.json([
        { lineNumber: 105, message: 'Abend S0C7 (Data Exception)', type: 'ERROR' },
        { lineNumber: 105, message: 'Invalid decimal data in WS-VAL2', type: 'WARNING', variableId: 'var3' }
    ]);
});

app.listen(port, () => {
    console.log(`Mock backend listening at http://localhost:${port}`);
});
