import mongoose from 'mongoose';
import { resumeSchema } from '../validations/resume.validation.js';
import { uploadResume, deleteResume } from '../services/resume.services.js';
import Resume from '../models/resume.model.js';

export const uploadResumeController = async (req, res, next) => {
    try {
        const userId = req.user.id;

        const validateResume = resumeSchema.safeParse({ userId, ...req.body });
        if (!validateResume.success) {
            return res.status(400).json({ error: "Validation error" });
        }

        const { title, originalFileName, fileUrl, fileType, fileSize, score, lastAnalyzed } = validateResume.data;

        const resume = await uploadResume({ userId, title, originalFileName, fileUrl, fileType, fileSize, score, lastAnalyzed });

        return res.status(201).json({ message: "Resume uploaded successfully", resumeId: resume.id });

    } catch (error) {
        next(error);
    }
}

export const getResumesController = async (req, res, next) => {
    try {
        const userId = req.user.id;

        const resumes = await Resume.find({ userId }).sort({ createdAt: -1 }).lean();

        return res.status(200).json({ resumes, message: "Resumes fetched successfully" });

    } catch (error) {
        next(error);
    }
}

export const getResumesByIdController = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const resumeId = req.params.id;

        const resume = await Resume.findOne({ _id: resumeId, userId }).lean();

        if (!resume) {
            return res.status(404).json({ error: "Resume not found" });
        }

        return res.status(200).json({ resume, message: "Resume fetched successfully" });
    } catch (error) {
        next(error);
    }
}

export const deleteResumeController = async (req, res, next) => {
    try {
        const userId = req.user.id;
        
        const resumeId = req.params.id;

        if (typeof resumeId !== 'string' || !mongoose.isObjectIdOrHexString(resumeId)) {
            return res.status(400).json({ error: "A valid resumeId is required" });
        }

        const resume = await deleteResume(resumeId, userId);

        if (!resume.success) {
            return res.status(404).json({ error: resume.message });
        }

        return res.status(200).json({ resume, message: "Resume deleted successfully" });
    } catch (error) {
        next(error);
    }
}
