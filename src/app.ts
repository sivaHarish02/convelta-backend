import cors from "cors";
import express from "express";
import compression from "compression";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import convertRoutes from "./routes/convert.routes";
import downloadRoutes from "./routes/download.routes";
import { errorHandler, notFoundHandler } from "./middlewares/error.middleware";

const app = express();

app.use(
    cors({
        origin: "*", // Allow all origins to fix CORS issues on public APIs
        credentials: false
    })
);
app.use(helmet());

// Rate limiting middleware
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per `window` (here, per 15 minutes)
    message: {
        success: false,
        message: "Too many requests from this IP, please try again after 15 minutes",
    },
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

// Apply the rate limiting middleware to API calls
app.use("/api/", apiLimiter);

app.use(compression());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

app.get("/health", (_req, res) => {
    return res.status(200).json({ success: true, message: "Convelta server is healthy" });
});

app.use("/api/convert", convertRoutes);
app.use("/downloads", downloadRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
