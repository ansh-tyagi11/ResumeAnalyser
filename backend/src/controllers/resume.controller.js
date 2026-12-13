import mongoose from 'mongoose';
import { resumeMetadataSchema } from '../validations/resume.validation.js';
import { uploadResume, deleteResume } from '../services/resume.services.js';
import Resume from '../models/resume.model.js';
import Analysis from '../models/analysis.model.js';

export const uploadResumeController = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: "Choose a resume file to upload" });
        }

        const userId = req.user.id;
        const originalFileName = req.file.originalname;

        const metadata = resumeMetadataSchema.safeParse({
            userId,
            title: originalFileName.replace(/\.[^.]+$/, ''),
            originalFileName,
            fileType: originalFileName.split('.').pop().toLowerCase(),
            fileSize: req.file.size,
        });

        if (!metadata.success) {
            return res.status(400).json({
                error: "Resume details are invalid",
                details: metadata.error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
            });
        }

        const resume = await uploadResume({ ...metadata.data, buffer: req.file.buffer });
        return res.status(201).json({ message: "Resume uploaded successfully", resume });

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

export const getResumeAnalysisController = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const resumeId = req.params.id;

        if (!mongoose.isObjectIdOrHexString(resumeId)) {
            return res.status(400).json({ error: 'A valid resumeId is required' });
        }

        const resume = await Resume.findOne({ _id: resumeId, userId }).select('_id').lean();
        if (!resume) return res.status(404).json({ error: 'Resume not found' });

        const analysis = await Analysis.findOne({ resumeId, userId })
            .sort({ createdAt: -1 })
            .lean();

        if (!analysis) return res.status(404).json({ error: 'No analysis found for this resume' });
        return res.status(200).json({ analysis, message: 'Resume analysis fetched successfully' });
    } catch (error) {
        next(error);
    }
};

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
