import mongoose from "mongoose";

const historySchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        resumeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Resume",
        },

        resumeName: {
            type: String,
            trim: true,
            maxlength: 200,
            required: true,
        },

        jobMatchId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "JobMatch",
        },

        analysisType: {
            type: String,
            enum: ["Resume Analysis", "Job Match"],
            required: true,
        },

        score: {
            type: Number,
            default: 0,
            min: 0,
            max: 100,
        },

        status: {
            type: String,
            enum: ["Processing", "Completed", "Failed"],
            default: "Completed",
        },

        analysisDate: {
            type: Date,
            default: Date.now,
        },
    },
    { timestamps: true }
);

const History = mongoose.model("History", historySchema);

export default History;
