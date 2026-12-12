import Resume from "../models/resume.model.js";
import { uploadToCloudinary, deleteFromCloudinary } from "../utils/cloudinary.js";
import { resumeSchema } from "../validations/resume.validation.js";

export const uploadResume = async ({
    userId,
    title,
    originalFileName,
    fileType,
    fileSize,
    buffer
}) => {
    const result = await uploadToCloudinary(buffer);

    if (!result?.secure_url) {
        throw new Error("Cloudinary upload did not return a secure_url");
    }

    const data = resumeSchema.parse({
        userId,
        title,
        originalFileName,
        fileUrl: result.secure_url,
        fileType,
        fileSize,
    });

    const resume = await Resume.create({
        ...data,
        publicUrl: result.public_id,
        secureUrl: result.secure_url,
    });

    return resume;
};

export const deleteResume = async (id, userId) => {
    const resume = await Resume.findOne({ _id: id, userId });

    if (!resume) {
        return { success: false, message: "Resume not found" };
    }

    const cloud = await deleteFromCloudinary(resume.publicUrl);
    if (cloud.result !== "ok" && cloud.result !== "not found") {
        return {
            success: false,
            message: "Failed to delete PDF from Cloudinary",
        };
    }

    const result = await Resume.deleteOne({ _id: id, userId });

    if (result.deletedCount === 0) {
        return { success: false, message: "Unable to delete the resume" };
    }

    return { success: true, message: "Deleted successfully" };
}
