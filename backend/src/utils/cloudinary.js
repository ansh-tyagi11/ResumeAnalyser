import '../config/loadEnv.js';
import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_NAME,
    api_key: process.env.CLOUDINARY_KEY,
    api_secret: process.env.CLOUDINARY_SECRET,
});

export function uploadToCloudinary(buffer) {
    console.log("uploadToCloudinary called");

    return new Promise((resolve, reject) => {

        const stream = cloudinary.uploader.upload_stream(
            {
                resource_type: "raw",
                folder: "resumes",
            },
            (error, result) => {

                console.log("Cloudinary callback fired");

                if (error) {
                    return reject(error);
                }
                resolve(result);
            }
        );

        stream.on("error", (error) => {
            reject(error);
        });

        stream.end(buffer);
    });
}

export async function deleteFromCloudinary(public_id) {
    return new Promise((resolve, reject) => {
        cloudinary.uploader.destroy(
            public_id,
            {
                resource_type: "raw",
            }, (error, result) => {
                if (error) reject(error);
                resolve(result);
            }
        );
    })
}
