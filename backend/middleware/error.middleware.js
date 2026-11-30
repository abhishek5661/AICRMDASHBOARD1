import { ApiError } from "../utils/ApiError.js"

/**404 handler for unmatched routes. */
export const notFound = (req, res, next) => {
    next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || "Internal server error";

    if (err.name === "CastError") {
        statusCode = 400;
        message = `Invalid ${err.path}: ${err.value}`;
    }

    if (err.code === 11000) {
        statusCode = 409;
        const field = Object.keys(err.keyValue || {})[0] || "field";
        message = `A record with that ${field} already exists`;
    }

    if (err.name === "ValidationError") {
        statusCode = 400;
        message = Object.values(err.errors || {})
            .map((error) => error.message)
            .join(", ");
    }

    const isProduction = process.env.NODE_ENV === "production";

    if (isProduction && statusCode === 500) {
        message = "Internal server error";
    } else if (!isProduction && statusCode === 500) {
        console.error("🔥", err);
    }

    res.status(statusCode).json({
        success: false,
        message,
        ...(!isProduction && statusCode === 500 ? { stack: err.stack } : {}),
    });
};
