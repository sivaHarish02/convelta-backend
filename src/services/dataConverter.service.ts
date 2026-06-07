import fs from "fs-extra";
import path from "path";
import Papa from "papaparse";
import XLSX from "xlsx";
import { XMLParser, XMLValidator } from "fast-xml-parser";
import { AppError } from "../middlewares/error.middleware";
import { generateUniqueFileName, getOutputFilePath } from "../utils/fileHelpers";

interface ConversionResult<TPreview = unknown[]> {
    fileName: string;
    outputPath: string;
    downloadUrl: string;
    preview: TPreview;
    mimeType: string;
}

const PREVIEW_LIMIT = 10;

const isRecordObject = (value: unknown): value is Record<string, unknown> => {
    return typeof value === "object" && value !== null && !Array.isArray(value);
};

const normalizeJsonRows = (parsed: unknown): Record<string, unknown>[] => {
    if (Array.isArray(parsed)) {
        if (parsed.length === 0) {
            throw new AppError("JSON data is empty.", 400);
        }

        const hasInvalidRow = parsed.some((item) => !isRecordObject(item));
        if (hasInvalidRow) {
            throw new AppError("JSON array must contain only objects.", 400);
        }

        return parsed as Record<string, unknown>[];
    }

    if (isRecordObject(parsed)) {
        return [parsed as Record<string, unknown>];
    }

    throw new AppError("JSON must be an object or an array of objects.", 400);
};

export const convertJsonToExcel = async (
    jsonText: string,
    downloadUrl: (fileName: string) => string
): Promise<ConversionResult> => {
    try {
        const parsed = JSON.parse(jsonText);
        const rows = normalizeJsonRows(parsed);

        const worksheet = XLSX.utils.json_to_sheet(rows);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");

        const fileName = generateUniqueFileName(".xlsx");
        const outputPath = getOutputFilePath(fileName);

        XLSX.writeFile(workbook, outputPath);

        return {
            fileName,
            outputPath,
            downloadUrl: downloadUrl(fileName),
            preview: rows.slice(0, PREVIEW_LIMIT),
            mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        };
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        const message = error instanceof SyntaxError ? "Invalid JSON format." : "Failed to convert JSON to Excel.";
        throw new AppError(message, 400);
    }
};

export const convertExcelToJson = async (
    excelPath: string,
    downloadUrl: (fileName: string) => string
): Promise<ConversionResult> => {
    try {
        const workbook = XLSX.readFile(excelPath);
        const firstSheetName = workbook.SheetNames[0];

        if (!firstSheetName) {
            throw new AppError("Excel file has no sheets to convert.", 400);
        }

        const worksheet = workbook.Sheets[firstSheetName];
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { defval: null });

        if (rows.length === 0) {
            throw new AppError("Excel file has no rows to convert.", 400);
        }

        const fileName = generateUniqueFileName(".json");
        const outputPath = getOutputFilePath(fileName);

        await fs.writeFile(outputPath, JSON.stringify(rows, null, 2), "utf8");

        return {
            fileName,
            outputPath,
            downloadUrl: downloadUrl(fileName),
            preview: rows.slice(0, PREVIEW_LIMIT),
            mimeType: "application/json"
        };
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        throw new AppError("Unable to read this Excel file. It may be corrupted.", 400);
    }
};

export const convertCsvToJson = async (
    csvPath: string,
    downloadUrl: (fileName: string) => string
): Promise<ConversionResult> => {
    try {
        const csvText = await fs.readFile(csvPath, "utf8");

        const parsed = Papa.parse<Record<string, unknown>>(csvText, {
            header: true,
            skipEmptyLines: true
        });

        if (parsed.errors.length > 0) {
            throw new AppError("CSV file is invalid or corrupted.", 400);
        }

        const rows = parsed.data;
        if (!rows.length) {
            throw new AppError("CSV file is empty.", 400);
        }

        const fileName = generateUniqueFileName(".json");
        const outputPath = getOutputFilePath(fileName);

        await fs.writeFile(outputPath, JSON.stringify(rows, null, 2), "utf8");

        return {
            fileName,
            outputPath,
            downloadUrl: downloadUrl(fileName),
            preview: rows.slice(0, PREVIEW_LIMIT),
            mimeType: "application/json"
        };
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        throw new AppError("Unable to parse this CSV file.", 400);
    }
};

export const formatJsonText = async (
    jsonText: string,
    downloadUrl: (fileName: string) => string
): Promise<{
    formattedJson: string;
    fileName: string;
    downloadUrl: string;
    mimeType: string;
}> => {
    try {
        const parsed = JSON.parse(jsonText);
        const formattedJson = JSON.stringify(parsed, null, 2);

        const fileName = generateUniqueFileName(".json", "formatted");
        const outputPath = getOutputFilePath(fileName);
        await fs.writeFile(outputPath, formattedJson, "utf8");

        return {
            formattedJson,
            fileName,
            downloadUrl: downloadUrl(fileName),
            mimeType: "application/json"
        };
    } catch {
        throw new AppError("Invalid JSON text. Please provide valid JSON.", 400);
    }
};

export const convertJsonToCsv = async (
    jsonText: string,
    downloadUrl: (fileName: string) => string
): Promise<ConversionResult> => {
    try {
        const parsed = JSON.parse(jsonText);
        const rows = normalizeJsonRows(parsed);

        const csvText = Papa.unparse(rows);

        const fileName = generateUniqueFileName(".csv");
        const outputPath = getOutputFilePath(fileName);

        await fs.writeFile(outputPath, csvText, "utf8");

        return {
            fileName,
            outputPath,
            downloadUrl: downloadUrl(fileName),
            preview: rows.slice(0, PREVIEW_LIMIT),
            mimeType: "text/csv"
        };
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }
        const message = error instanceof SyntaxError ? "Invalid JSON format." : "Failed to convert JSON to CSV.";
        throw new AppError(message, 400);
    }
};

export const convertCsvToExcel = async (
    csvPath: string,
    downloadUrl: (fileName: string) => string
): Promise<ConversionResult> => {
    try {
        const csvText = await fs.readFile(csvPath, "utf8");
        const parsed = Papa.parse<Record<string, unknown>>(csvText, {
            header: true,
            skipEmptyLines: true
        });

        if (parsed.errors.length > 0) {
            throw new AppError("Invalid CSV format.", 400);
        }

        const rows = parsed.data;
        if (rows.length === 0) {
            throw new AppError("CSV data is empty.", 400);
        }

        const worksheet = XLSX.utils.json_to_sheet(rows);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");

        const fileName = generateUniqueFileName(".xlsx");
        const outputPath = getOutputFilePath(fileName);

        XLSX.writeFile(workbook, outputPath);

        return {
            fileName,
            outputPath,
            downloadUrl: downloadUrl(fileName),
            preview: rows.slice(0, PREVIEW_LIMIT),
            mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        };
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }
        throw new AppError("Failed to convert CSV to Excel.", 400);
    }
};

export const convertExcelToCsv = async (
    excelPath: string,
    downloadUrl: (fileName: string) => string
): Promise<ConversionResult> => {
    try {
        const workbook = XLSX.readFile(excelPath);
        const firstSheetName = workbook.SheetNames[0];

        if (!firstSheetName) {
            throw new AppError("Excel file has no sheets to convert.", 400);
        }

        const worksheet = workbook.Sheets[firstSheetName];
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { defval: null });

        if (rows.length === 0) {
            throw new AppError("Excel file has no rows to convert.", 400);
        }

        const csvText = Papa.unparse(rows);

        const fileName = generateUniqueFileName(".csv");
        const outputPath = getOutputFilePath(fileName);

        await fs.writeFile(outputPath, csvText, "utf8");

        return {
            fileName,
            outputPath,
            downloadUrl: downloadUrl(fileName),
            preview: rows.slice(0, PREVIEW_LIMIT),
            mimeType: "text/csv"
        };
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }
        throw new AppError("Failed to convert Excel to CSV. File may be corrupted.", 400);
    }
};

export const convertXmlToJson = async (
    xmlText: string,
    downloadUrl: (fileName: string) => string
): Promise<{
    fileName: string;
    outputPath: string;
    downloadUrl: string;
    preview: string;
    mimeType: string;
}> => {
    try {
        if (!xmlText.trim()) {
            throw new AppError("XML content is required.", 400);
        }

        const validation = XMLValidator.validate(xmlText);
        if (validation !== true) {
            const errorMsg = (validation as any)?.err?.msg || "Invalid XML format.";
            throw new AppError(errorMsg, 400);
        }

        const parser = new XMLParser({
            ignoreAttributes: false
        });
        const jsonObj = parser.parse(xmlText);
        const formattedJson = JSON.stringify(jsonObj, null, 2);

        const fileName = generateUniqueFileName(".json");
        const outputPath = getOutputFilePath(fileName);

        await fs.writeFile(outputPath, formattedJson, "utf8");

        return {
            fileName,
            outputPath,
            downloadUrl: downloadUrl(fileName),
            preview: formattedJson,
            mimeType: "application/json"
        };
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }
        throw new AppError(`Failed to convert XML to JSON. ${(error as Error).message || error}`, 400);
    }
};

interface CleanWhatsAppContactsResult {
    fileName: string;
    outputPath: string;
    downloadUrl: string;
    preview: unknown[];
    mimeType: string;
    summary: {
        totalRows: number;
        validNumbers: number;
        invalidNumbers: number;
        duplicatesRemoved: number;
    };
}

export const cleanWhatsAppContacts = async (
    filePath: string,
    mobileColumn: string | undefined,
    countryCode = "91",
    removeDuplicates = true,
    downloadUrl: (fileName: string) => string
): Promise<CleanWhatsAppContactsResult> => {
    try {
        const extension = path.extname(filePath).toLowerCase();
        let rawRows: Record<string, any>[] = [];

        if (extension === ".xlsx" || extension === ".xls") {
            const workbook = XLSX.readFile(filePath);
            const firstSheetName = workbook.SheetNames[0];
            if (!firstSheetName) {
                throw new AppError("Excel file has no sheets.", 400);
            }
            const worksheet = workbook.Sheets[firstSheetName];
            rawRows = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet, { defval: "" });
        } else if (extension === ".csv") {
            const csvText = await fs.readFile(filePath, "utf8");
            const parsed = Papa.parse<Record<string, any>>(csvText, {
                header: true,
                skipEmptyLines: true
            });
            if (parsed.errors.length > 0) {
                throw new AppError("Invalid CSV format.", 400);
            }
            rawRows = parsed.data;
        } else {
            throw new AppError("Unsupported file format. Please upload an Excel or CSV file.", 400);
        }

        if (rawRows.length === 0) {
            throw new AppError("File is empty or has no data rows.", 400);
        }

        // Auto detect mobile column if not provided
        let selectedCol = mobileColumn?.trim() || "";
        const possibleNames = ["mobile", "phone", "contact", "whatsapp", "number", "mobilenumber", "phonenumber"];
        const keys = Object.keys(rawRows[0]);

        if (!selectedCol) {
            // Check exact or normalized case-insensitive match
            for (const key of keys) {
                const normalizedKey = key.toLowerCase().replace(/[\s\-_]/g, "");
                if (possibleNames.includes(normalizedKey)) {
                    selectedCol = key;
                    break;
                }
            }

            // If still not found, check if a header starts with or contains keywords
            if (!selectedCol) {
                for (const key of keys) {
                    const normalizedKey = key.toLowerCase();
                    if (normalizedKey.includes("phone") || normalizedKey.includes("mobile") || normalizedKey.includes("number")) {
                        selectedCol = key;
                        break;
                    }
                }
            }
        } else {
            // Verify provided column name exists in headers
            const columnExists = keys.some(key => key.toLowerCase() === selectedCol.toLowerCase());
            if (!columnExists) {
                throw new AppError(`Column "${selectedCol}" not found in headers. Available: ${keys.join(", ")}`, 400);
            }
            // Use the actual header casing from the file
            const matchedKey = keys.find(key => key.toLowerCase() === selectedCol.toLowerCase());
            if (matchedKey) {
                selectedCol = matchedKey;
            }
        }

        if (!selectedCol) {
            throw new AppError("Could not auto-detect mobile column. Please specify the column name manually.", 400);
        }

        let totalRows = rawRows.length;
        let validNumbers = 0;
        let invalidNumbers = 0;
        let duplicatesRemoved = 0;

        const validNumbersSet = new Set<string>();
        const cleanedRows: Record<string, any>[] = [];

        // Clean and validate rows
        for (const row of rawRows) {
            const rawVal = String(row[selectedCol] ?? "").trim();
            
            // Clean number: keep only digits
            let cleaned = rawVal.replace(/\D/g, "");
            
            // Strip leading 91 if present and remainder is 10 digits
            if (cleaned.startsWith("91") && cleaned.length === 12) {
                cleaned = cleaned.slice(2);
            }

            // Indian mobile validation: starts with 6,7,8,9 and exactly 10 digits
            const isValid = cleaned.length === 10 && /^[6789]/.test(cleaned);
            const whatsappNumber = isValid ? `${countryCode}${cleaned}` : "";

            let addRow = true;
            let validationMessage = "Valid";

            if (isValid) {
                if (removeDuplicates) {
                    if (validNumbersSet.has(whatsappNumber)) {
                        duplicatesRemoved++;
                        addRow = false;
                    } else {
                        validNumbersSet.add(whatsappNumber);
                        validNumbers++;
                    }
                } else {
                    validNumbers++;
                }
            } else {
                invalidNumbers++;
                if (rawVal === "") {
                    validationMessage = "Empty phone number";
                } else {
                    validationMessage = `Invalid format (Length: ${cleaned.length})`;
                }
            }

            if (addRow) {
                cleanedRows.push({
                    ...row,
                    cleaned_mobile: cleaned,
                    whatsapp_number: whatsappNumber,
                    is_valid_mobile: isValid ? "Yes" : "No",
                    validation_message: validationMessage
                });
            }
        }

        // Generate Excel output
        const worksheet = XLSX.utils.json_to_sheet(cleanedRows);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Cleaned Contacts");

        const fileName = generateUniqueFileName(".xlsx", "cleaned-whatsapp-contacts");
        const outputPath = getOutputFilePath(fileName);
        XLSX.writeFile(workbook, outputPath);

        return {
            fileName,
            outputPath,
            downloadUrl: downloadUrl(fileName),
            preview: cleanedRows.slice(0, PREVIEW_LIMIT),
            mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            summary: {
                totalRows,
                validNumbers,
                invalidNumbers,
                duplicatesRemoved
            }
        };
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }
        throw new AppError(`Contacts cleaning failed. ${(error as Error).message || error}`, 400);
    }
};

export const convertBase64 = async (
    text: string,
    mode: string,
    downloadUrl: (fileName: string) => string
): Promise<{
    fileName: string;
    outputPath: string;
    downloadUrl: string;
    preview: string;
    mimeType: string;
}> => {
    const trimmedText = text?.trim();
    if (!trimmedText) {
        throw new AppError("Input text is required.", 400);
    }

    let resultText = "";

    if (mode === "encode") {
        resultText = Buffer.from(text, "utf8").toString("base64");
    } else if (mode === "decode") {
        const cleanedStr = trimmedText.replace(/\s/g, "");
        const base64Regex = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
        if (!base64Regex.test(cleanedStr)) {
            throw new AppError("Invalid Base64 format. Base64 strings must only contain A-Z, a-z, 0-9, +, /, and = padding.", 400);
        }
        try {
            resultText = Buffer.from(cleanedStr, "base64").toString("utf8");
        } catch {
            throw new AppError("Failed to decode Base64 string.", 400);
        }
    } else {
        throw new AppError("Invalid conversion mode. Choose 'encode' or 'decode'.", 400);
    }

    const fileName = generateUniqueFileName(".txt");
    const outputPath = getOutputFilePath(fileName);
    await fs.writeFile(outputPath, resultText, "utf8");

    return {
        fileName,
        outputPath,
        downloadUrl: downloadUrl(fileName),
        preview: resultText.length > 500 ? resultText.slice(0, 500) + "\n\n...[content truncated for preview, download file to see full text]" : resultText,
        mimeType: "text/plain"
        };
};

export const convertJsonToSql = async (
    jsonText: string,
    tableName: string,
    sqlType: string,
    insertMode: string,
    includeCreateTable: boolean,
    quoteColumns: boolean,
    downloadUrl: (fileName: string) => string
): Promise<{
    fileName: string;
    outputPath: string;
    downloadUrl: string;
    preview: string;
    mimeType: string;
    sqlText: string;
    rowCount: number;
    columnCount: number;
}> => {
    try {
        const parsed = JSON.parse(jsonText);
        const rows = normalizeJsonRows(parsed);
        const rowCount = rows.length;

        // Collect all unique columns
        const columnSet = new Set<string>();
        rows.forEach(row => {
            Object.keys(row).forEach(key => columnSet.add(key));
        });
        const columns = Array.from(columnSet);
        const columnCount = columns.length;

        if (columnCount === 0) {
            throw new AppError("JSON objects have no properties.", 400);
        }

        const isMySQL = sqlType.toLowerCase() === "mysql";
        const isPostgreSQL = sqlType.toLowerCase() === "postgresql";
        const isSQLite = sqlType.toLowerCase() === "sqlite";

        // Quoting function
        const quoteIdentifier = (ident: string) => {
            if (!quoteColumns) return ident;
            if (isMySQL) return `\`${ident}\``;
            return `"${ident}"`;
        };

        const quotedTableName = quoteIdentifier(tableName);
        const quotedColumns = columns.map(quoteIdentifier).join(", ");

        // Value escaping function
        const escapeValue = (val: unknown): string => {
            if (val === null || val === undefined) return "NULL";
            if (typeof val === "boolean") {
                if (isPostgreSQL) return val ? "TRUE" : "FALSE";
                return val ? "1" : "0";
            }
            if (typeof val === "number") return val.toString();
            if (typeof val === "object") {
                return `'${JSON.stringify(val).replace(/'/g, "''")}'`;
            }
            return `'${String(val).replace(/'/g, "''")}'`;
        };

        let sqlString = "";

        if (includeCreateTable) {
            sqlString += `CREATE TABLE IF NOT EXISTS ${quotedTableName} (\n`;
            
            // Type inference based on first non-null value per column
            const columnTypes = columns.map(col => {
                let inferredType = "TEXT";
                for (const row of rows) {
                    const val = row[col];
                    if (val !== null && val !== undefined) {
                        if (typeof val === "boolean") {
                            inferredType = isMySQL ? "TINYINT(1)" : "BOOLEAN";
                        } else if (typeof val === "number") {
                            inferredType = Number.isInteger(val) ? "INTEGER" : (isPostgreSQL ? "REAL" : "DOUBLE");
                        } else if (typeof val === "object") {
                            inferredType = "TEXT";
                        } else {
                            inferredType = "TEXT";
                        }
                        break;
                    }
                }
                return `  ${quoteIdentifier(col)} ${inferredType}`;
            });

            sqlString += columnTypes.join(",\n");
            sqlString += "\n);\n\n";
        }

        const isBulk = insertMode.toLowerCase() === "bulk insert" || insertMode.toLowerCase() === "bulk";

        if (isBulk) {
            sqlString += `INSERT INTO ${quotedTableName} (${quotedColumns}) VALUES\n`;
            const valueStrings = rows.map(row => {
                const values = columns.map(col => escapeValue(row[col]));
                return `(${values.join(", ")})`;
            });
            sqlString += valueStrings.join(",\n") + ";\n";
        } else {
            rows.forEach(row => {
                const values = columns.map(col => escapeValue(row[col]));
                sqlString += `INSERT INTO ${quotedTableName} (${quotedColumns}) VALUES (${values.join(", ")});\n`;
            });
        }

        const fileName = generateUniqueFileName(".sql", "json-to-sql");
        const outputPath = getOutputFilePath(fileName);
        
        await fs.writeFile(outputPath, sqlString, "utf8");

        return {
            fileName,
            outputPath,
            downloadUrl: downloadUrl(fileName),
            preview: sqlString,
            mimeType: "application/sql",
            sqlText: sqlString,
            rowCount,
            columnCount
        };

    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }
        throw new AppError(`JSON to SQL conversion failed. ${(error as Error).message || error}`, 400);
    }
};
