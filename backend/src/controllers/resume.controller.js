import mongoose from 'mongoose';
import { resumeMetadataSchema } from '../validations/resume.validation.js';
import { uploadResume, deleteResume } from '../services/resume.services.js';
import { analyzeResume as requestResumeAnalysis, matchJob } from '../services/llmService.js';
import Resume from '../models/resume.model.js';
import Analysis from '../models/analysis.model.js';
import extractPdfText from '../utils/pdfparser.js';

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

export const analysisResumeController = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const resumeId = req.params.id;

        if (!mongoose.isObjectIdOrHexString(resumeId)) {
            return res.status(400).json({ error: 'A valid resumeId is required' });
        }

        const resume = await Resume.findOne({ _id: resumeId, userId }).lean();
        if (!resume) return res.status(404).json({ error: 'Resume not found' });
        if (resume.fileType !== 'pdf') {
            return res.status(415).json({ error: 'Resume analysis currently supports PDF files only.' });
        }

        const resumeSource = resume.secureUrl || resume.fileUrl;
        let resumeText;
        try {
            const response = await fetch(resumeSource);
            if (!response.ok) throw new Error(`Unable to download PDF (${response.status})`);
            const pdfBuffer = Buffer.from(await response.arrayBuffer());
            resumeText = await extractPdfText(pdfBuffer);
        } catch {
            // Support extractPdfText implementations that accept a URL or local path.
            resumeText = await extractPdfText(resumeSource);
        }
        if (!resumeText?.trim()) {
            return res.status(422).json({ error: 'We could not extract readable text from this PDF. Try uploading a text based PDF.' });
        }

        const requestedTargetRole = typeof req.body?.targetRole === 'string'
            ? req.body.targetRole.trim().slice(0, 100)
            : '';
        const { update } = await requestResumeAnalysis({
            resumeText,
            targetRole: requestedTargetRole || 'Software developer',
        });
        const analysis = await Analysis.create({
            userId,
            resumeId,
            ...update,
        });
        await Resume.updateOne({ _id: resumeId, userId }, {
            $set: { score: analysis.overallScore, lastAnalyzed: analysis.completedAt },
        });

        return res.status(201).json({ analysis, message: 'Resume analysis completed successfully' });
    } catch (error) {
        next(error);
    }
}

export const jobMatchController = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { resumeId, jobDescription } = req.body;

        jobDescription.trim();

        if (!mongoose.isObjectIdOrHexString(resumeId)) {
            return res.status(400).json({ error: 'A valid resumeId is required' })
        }

        const resume = await Resume.findOne({ _id: resumeId, userId });
        if (!resume) return res.status(400).json({ error: 'Resume not found' });
        if (resume.fileType != 'pdf') {
            return res.status(400).json({ error: 'We could not extract readable text from this PDF. Try uploading a text based PDF.' });
        }

        const resumeText = await extractPdfText(resume.secureUrl || resume.fileUrl);
        // console.log(resumeText);
        if (!resumeText?.trim()) {
            return res.status(422).json({ error: 'We could not extract readable text from this PDF. Try uploading a text based PDF.' });
        }
        const matchResult = await matchJob({ resumeText, jobDescription });
        const response = matchResult?.response ?? matchResult;

        console.log(matchResult);

        return res.status(200).json({ response });
    } catch (error) {
        next(error);
    }
}
