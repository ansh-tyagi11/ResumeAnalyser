import Resume from "../models/resume.model.js"

export const uploadResume = async ({ userId, title, originalFileName, fileUrl, fileType, fileSize, score, lastAnalyzed }) => {

    const upload = await Resume.create({ userId, title, originalFileName, fileUrl, fileType, fileSize, score, lastAnalyzed });

    return { id: upload._id };
}

export const deleteResume = async (id, userId) => {
    const result = await Resume.deleteOne({ _id: id, userId });

    if (result.deletedCount === 0) {
        return { success: false, message: "Unable to delete the resume" };
    }

    return { success: true, message: "Deleted successfully" };
}
