import express from 'express';
import { uploadResumeController, getResumesController, getResumesByIdController, getResumeAnalysisController, deleteResumeController, analysisResumeController, jobMatchController } from '../controllers/resume.controller.js'
import { upload } from '../middlewares/multer.js';

const resumeRoutes = express.Router();

resumeRoutes.post('/upload', upload.single("resume"), uploadResumeController);
resumeRoutes.get('/getResume', getResumesController);
resumeRoutes.get('/getResumesById/:id', getResumesByIdController);
resumeRoutes.get('/:id/analysis', getResumeAnalysisController);
resumeRoutes.delete('/deleteResume/:id', deleteResumeController);
resumeRoutes.post('/analyze/:id', analysisResumeController);
resumeRoutes.post('/jobMatch', jobMatchController);

export default resumeRoutes;
