
import mongoose from "mongoose";

export const connectDB = async () => {
    const uri = process.env.MONGODB_URI;

    if (!uri) {
        throw new Error("MONGODB_URI is not defined in .env");
    }

    mongoose.set("strictQuery", true);

    try {
        const conn = await mongoose.connect(uri, {
            serverSelectionTimeoutMS: 15000,
        });

        console.log(
            `MongoDB connected: ${conn.connection.host}/${conn.connection.name}`
        );

        return conn;
    } catch (error) {
        console.error("MongoDB connection failed:", error.message);

        // Show underlying errors for each Atlas server
        if (error.reason?.servers) {
            for (const [address, server] of error.reason.servers) {
                console.error(`\nServer: ${address}`);
                console.error("Underlying error:", server.error?.message);
                console.error("Error code:", server.error?.code);
            }
        }

        throw error;
    }
};
