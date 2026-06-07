import cors from "cors";
import express from "express";
import compression from "compression";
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
