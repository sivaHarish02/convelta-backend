import cors from "cors";
import express from "express";
import compression from "compression";
import convertRoutes from "./routes/convert.routes";
import downloadRoutes from "./routes/download.routes";
import { errorHandler, notFoundHandler } from "./middlewares/error.middleware";

const app = express();

app.use(
    cors({
        origin: (origin, callback) => {
            const clientUrls = (process.env.CLIENT_URL || "http://localhost:5173").split(",").map(url => url.trim());
            
            // Allow requests with no origin (like mobile apps or curl requests)
            if (!origin) return callback(null, true);
            
            if (clientUrls.includes(origin)) {
                return callback(null, true);
            }
            
            return callback(new Error("CORS validation failed for origin " + origin), false);
        },
        credentials: true
    })
);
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
