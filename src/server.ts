import dotenv from "dotenv";
import app from "./app";
import { ensureWorkingDirectories } from "./utils/fileHelpers";

dotenv.config();

const PORT = Number(process.env.PORT) || 5000;

const startServer = async (): Promise<void> => {
    await ensureWorkingDirectories();

    app.listen(PORT, () => {
        const serverUrl = process.env.SERVER_URL || `http://localhost:${PORT}`;
        console.log(`Convelta backend running at ${serverUrl}`);
    });
};

startServer().catch((error: unknown) => {
    console.error("Failed to start server", error);
    process.exit(1);
});
