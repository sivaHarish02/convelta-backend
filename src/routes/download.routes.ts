import { Router } from "express";
import fs from "fs-extra";
import path from "path";
import { AppError } from "../middlewares/error.middleware";
import { OUTPUTS_DIR } from "../utils/fileHelpers";

const router = Router();

router.get("/:filename", async (req, res, next) => {
    try {
        const safeName = path.basename(req.params.filename);
        const filePath = path.join(OUTPUTS_DIR, safeName);

        const exists = await fs.pathExists(filePath);
        if (!exists) {
            throw new AppError("Requested file does not exist.", 404);
        }

        res.setHeader("Cache-Control", "public, max-age=31536000");
        return res.download(filePath);
    } catch (error) {
        return next(error);
    }
});

export default router;
