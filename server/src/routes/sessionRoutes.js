import { Router } from 'express';
import multer from 'multer';
import { verifyToken } from '../middleware/auth.js';
import {
  createAndAnalyzeSession,
  listMySessions,
  getSessionById,
  deleteSession,
  submitQuestionAnswer,
} from '../controllers/sessionController.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max PDF
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are supported for resume upload.'));
    }
  },
});

// All session routes require a valid JWT
router.use(verifyToken);

router.post('/analyze', upload.single('resumePdf'), createAndAnalyzeSession);
router.get('/', listMySessions);
router.get('/:id', getSessionById);
router.delete('/:id', deleteSession);
router.post('/:id/answer', submitQuestionAnswer);

export default router;
