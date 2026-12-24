import mongoose from 'mongoose';
import { resumeMetadataSchema } from '../validations/resume.validation.js';
import { uploadResume, deleteResume } from '../services/resume.services.js';
import { analyzeResume as requestResumeAnalysis, matchJob } from '../services/llmService.js';
import Resume from '../models/resume.model.js';
import Analysis from '../models/analysis.model.js';
import JobMatch from '../models/jobmatch.model.js';
import extractPdfText from '../utils/pdfparser.js';
import History from '../models/history.model.js';

const markHistoryFailed = async (history, userId, resumeId) => {
    if (!history?._id) return;

    await History.updateOne(
        { _id: history._id, userId, resumeId },
        {
            $set: {
                status: 'Failed',
                analysisDate: new Date(),
            },
        },
    );
};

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
    let history;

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

        history = await History.create({
            userId,
            resumeId,
            resumeName: resume.title,
            status: 'Processing',
            analysisType: "Resume Analysis",
        });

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
            await markHistoryFailed(history, userId, resumeId);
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

        await History.updateOne({ _id: history._id, userId, resumeId }, {
            $set: { score: analysis.overallScore, status: 'Completed', analysisDate: analysis.completedAt },
        });

        return res.status(201).json({ analysis, message: 'Resume analysis completed successfully' });
    } catch (error) {
        await markHistoryFailed(history, req.user?.id, req.params?.id).catch(() => { });
        next(error);
    }
}

export const jobMatchController = async (req, res, next) => {
    let history;

    try {
        const userId = req.user.id;
        const { resumeId } = req.body;
        const jobDescription = typeof req.body?.jobDescription === 'string'
            ? req.body.jobDescription.trim()
            : '';

        if (!jobDescription) {
            return res.status(400).json({ error: 'A job description is required' });
        }

        if (!mongoose.isObjectIdOrHexString(resumeId)) {
            return res.status(400).json({ error: 'A valid resumeId is required' })
        }

        const resume = await Resume.findOne({ _id: resumeId, userId });
        if (!resume) return res.status(400).json({ error: 'Resume not found' });
        if (resume.fileType != 'pdf') {
            return res.status(400).json({ error: 'We could not extract readable text from this PDF. Try uploading a text based PDF.' });
        }

        history = await History.create({
            userId,
            resumeId,
            resumeName: resume.title,
            analysisType: "Job Match",
            status: "Processing"
        });

        const resumeText = await extractPdfText(resume.secureUrl || resume.fileUrl);
        if (!resumeText?.trim()) {
            await markHistoryFailed(history, userId, resumeId);
            return res.status(422).json({ error: 'We could not extract readable text from this PDF. Try uploading a text based PDF.' });
        }
        const matchResult = await matchJob({ resumeText, jobDescription });
        const update = matchResult?.update;
        if (!update) {
            throw new Error('Job match service returned no analysis update');
        }

        const jobMatch = await JobMatch.create({
            userId,
            resumeId,
            job: {
                title: update["job.title"] || "",
                company: update["job.company"] || "",
                location: update["job.location"] || "",
                jobType: update["job.jobType"] || "other",
                description: jobDescription,
            },
            status: update.status || "completed",
            overallScore: update.overallScore,
            dimensions: update.dimensions,
            matchedSkills: update.matchedSkills,
            missingSkills: update.missingSkills,
            matchedRequirements: update.matchedRequirements,
            missingRequirements: update.missingRequirements,
            summary: update.summary,
            recommendations: update.recommendations,
            modelName: update.modelName,
            completedAt: update.completedAt,
        });

        await History.updateOne({ _id: history._id, userId, resumeId }, {
            $set: {
                jobMatchId: jobMatch._id,
                score: update.overallScore ?? 0,
                status: 'Completed',
                analysisDate: update.completedAt || new Date(),
            },
        });

        return res.status(200).json({ response: update });
    } catch (error) {
        await markHistoryFailed(history, req.user?.id, req.body?.resumeId).catch(() => { });
        next(error);
    }
}
