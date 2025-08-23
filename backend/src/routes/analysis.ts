import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { AnalysisController } from '../controllers/analysisController';
import { manualController } from '../controllers/manualController';
import { FileUploadError } from '../utils/errorHandler';

const router = Router();
const analysisController = new AnalysisController();

const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 15);
    const extension = path.extname(file.originalname);
    const filename = `${timestamp}-${randomString}${extension}`;
    cb(null, filename);
  }
});

const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedExtensions = ['.xlsx', '.xls'];
  const fileExtension = path.extname(file.originalname).toLowerCase();
  
  if (allowedExtensions.includes(fileExtension)) {
    cb(null, true);
  } else {
    cb(new FileUploadError('Excelファイル(.xlsx, .xls)のみアップロード可能です'));
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
    files: 1
  }
});

const cleanupTempFile = (req: any, res: any, next: any) => {
  const originalSend = res.send.bind(res);
  
  res.send = (body: any) => {
    if (req.file && req.file.path) {
      fs.unlink(req.file.path, (err) => {
        if (err) {
          console.warn(`Failed to delete temp file: ${req.file.path}`, err);
        }
      });
    }
    return originalSend(body);
  };
  
  next();
};

router.get('/status', analysisController.getAnalysisStatus);
router.get('/ai/status', analysisController.getAIStatus);

router.post('/upload', 
  upload.single('excelFile'),
  cleanupTempFile,
  analysisController.uploadAndAnalyze
);

router.post('/enhance', analysisController.enhanceDescriptions);

router.post('/generate-manual', manualController.generateManual);
router.get('/manual-template', manualController.getManualTemplate);
router.get('/manual-status/:analysisId', manualController.getManualStatus);

export default router;