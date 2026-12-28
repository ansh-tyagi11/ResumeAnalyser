import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        minlength: 1,
        maxlength: 255,
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        maxlength: 255,
    },
    password: {
        type: String,
        required: true,
    },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpiresAt: { type: Date, select: false },
    targetRole: {
        type: String
    },
    experienceLevel: {
        type: String,
        enum: ['Student', 'Entry Level', 'Mid Level', 'Senior']
    }
}, {
    timestamps: true,
});

const User = mongoose.model("User", userSchema);
export default User;
