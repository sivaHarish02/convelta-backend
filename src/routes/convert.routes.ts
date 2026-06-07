import { Router } from "express";
import {
    csvToJson,
    excelToJson,
    imageToPdf,
    jpgToPng,
    jpgToWebp,
    jsonFormatter,
    jsonToExcel,
    pngToJpg,
    pngToWebp,
    textToPdf,
    webpToPng,
    imageCompressor,
    imageResizer,
    imagesToPdf,
    pdfToJpg,
    jsonToCsv,
    csvToExcel,
    excelToCsv,
    xmlToJson,
    whatsappContactCleaner,
    base64EncodeDecode,
    batchImageCompressor,
    jsonToDartModel,
    svgConverter,
    anyImageConverter,
    jsonToSql
} from "../controllers/convert.controller";
import { uploadSingle, uploadMultiple } from "../middlewares/upload.middleware";

const router = Router();

router.post("/json-to-excel", uploadSingle, jsonToExcel);
router.post("/excel-to-json", uploadSingle, excelToJson);
router.post("/csv-to-json", uploadSingle, csvToJson);
router.post("/json-formatter", jsonFormatter);
router.post("/json-to-csv", uploadSingle, jsonToCsv);
router.post("/csv-to-excel", uploadSingle, csvToExcel);
router.post("/excel-to-csv", uploadSingle, excelToCsv);
router.post("/xml-to-json", uploadSingle, xmlToJson);
router.post("/json-to-sql", uploadSingle, jsonToSql);

router.post("/jpg-to-png", uploadSingle, jpgToPng);
router.post("/jpg-to-webp", uploadSingle, jpgToWebp);
router.post("/png-to-jpg", uploadSingle, pngToJpg);
router.post("/webp-to-png", uploadSingle, webpToPng);
router.post("/png-to-webp", uploadSingle, pngToWebp);
router.post("/image-to-pdf", uploadSingle, imageToPdf);
router.post("/text-to-pdf", textToPdf);
router.post("/image-compressor", uploadSingle, imageCompressor);
router.post("/batch-image-compressor", uploadMultiple, batchImageCompressor);
router.post("/image-resizer", uploadSingle, imageResizer);
router.post("/images-to-pdf", uploadMultiple, imagesToPdf);
router.post("/pdf-to-jpg", uploadSingle, pdfToJpg);
router.post("/whatsapp-contact-cleaner", uploadSingle, whatsappContactCleaner);
router.post("/base64-encode-decode", base64EncodeDecode);
router.post("/json-to-dart-model", jsonToDartModel);
router.post("/svg-converter", uploadSingle, svgConverter);
router.post("/any-image-converter", uploadSingle, anyImageConverter);

export default router;
