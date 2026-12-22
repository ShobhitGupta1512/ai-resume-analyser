/**
 * middleware/errorHandler.js
 * 404 and global error handling. Mount both after all routes.
 */

export function notFound(req, res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  next(error);
}

export default function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const isDevelopment = (process.env.NODE_ENV || "development") === "development";
  const isProduction  = process.env.NODE_ENV === "production";

  let status  = err.status || err.statusCode || 500;
  let message = err.message || "Internal server error";

  if (err.name === "MulterError") {
    status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
  } else if (err.name === "ValidationError") {
    status = 400;
  } else if (err.name === "CastError") {
    status  = 400;
    message = `Invalid ${err.path}.`;
  } else if (err.code === 11000) {
    status  = 409;
    message = "That record already exists.";
  } else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    status  = 401;
    message = "Invalid or expired token.";
  }

  console.error(`❌ [${status}] ${req.method} ${req.originalUrl} —`, err.message);
  if (isDevelopment && status >= 500) console.error(err.stack);

  // Do not expose internal error details to users in production
  if (status >= 500 && isProduction) message = "Internal server error";

  res.status(status).json({
    success: false,
    error:   message,
    ...(isDevelopment && status >= 500 && { stack: err.stack }),
  });
}