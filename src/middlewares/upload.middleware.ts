import multer from "multer";
import path from "path";
import { UPLOADS_DIR } from "../utils/fileHelpers";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

const storage = multer.diskStorage({
    destination: (_req, _file, callback) => {
        callback(null, UPLOADS_DIR);
    },
    filename: (_req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();
        const safeBaseName = path
            .basename(file.originalname, extension)
            .replace(/[^a-zA-Z0-9_-]/g, "-")
            .slice(0, 50);
        const timestamp = Date.now();
        callback(null, `${safeBaseName || "upload"}-${timestamp}${extension}`);
    }
});

const upload = multer({
    storage,
    limits: {
        fileSize: MAX_FILE_SIZE_BYTES
    }
});

export const uploadSingle = upload.single("file");
export const uploadMultiple = upload.array("files", 20);
