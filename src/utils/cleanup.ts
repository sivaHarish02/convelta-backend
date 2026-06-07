import fs from "fs-extra";

export const deleteFileIfExists = async (filePath?: string): Promise<void> => {
    if (!filePath) {
        return;
    }

    try {
        const exists = await fs.pathExists(filePath);
        if (exists) {
            await fs.remove(filePath);
        }
    } catch {
        // Ignore cleanup failures to avoid breaking user flow.
    }
};
