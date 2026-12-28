import mongoose from "mongoose";

let connectionPromise;

const connectDB = async () => {
    if (mongoose.connection.readyState === 1) return mongoose;
    if (!process.env.MONGO_URI) {
        throw new Error('MONGO_URI is not configured');
    }

    if (!connectionPromise || mongoose.connection.readyState === 0) {
        connectionPromise = mongoose.connect(process.env.MONGO_URI, {
            maxPoolSize: 10,
            serverSelectionTimeoutMS: 10_000,
        }).catch((error) => {
            connectionPromise = undefined;
            throw error;
        });
    }

    await connectionPromise;
    return mongoose;
}

export default connectDB;
