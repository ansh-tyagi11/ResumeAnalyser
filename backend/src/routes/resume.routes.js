import express from 'express';
import { uploadResumeController, getResumesController, getResumesByIdController, deleteResumeController } from '../controllers/resume.controller.js'

const resumeRoutes = express.Router();

resumeRoutes.post('/upload', uploadResumeController);
resumeRoutes.get('/getResume', getResumesController);
resumeRoutes.get('/getResumesById/:id', getResumesByIdController);
resumeRoutes.delete('/deleteResume/:id', deleteResumeController);

export default resumeRoutes;
