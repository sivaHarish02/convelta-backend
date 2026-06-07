# Convelta Backend

Backend API for the **Convelta** project.

## Tech Stack

- Node.js
- Express.js
- TypeScript
- Multer
- xlsx
- papaparse
- sharp
- pdf-lib
- cors
- dotenv
- fs-extra

## Base URL

- `http://10.21.151.248:5000`

## Setup

1. Open terminal inside `server/`.
2. Install dependencies:
   - `npm install`
3. Create `.env` file (optional):

```env
PORT=5000
BASE_URL=http://10.21.151.248:5000
NODE_ENV=development
```

4. Run development server:
   - `npm run dev`

## Build and Start

- Build: `npm run build`
- Start production build: `npm start`

## Folder Structure

```txt
server/
  package.json
  tsconfig.json
  src/
    server.ts
    app.ts
    routes/
      convert.routes.ts
      download.routes.ts
    controllers/
      convert.controller.ts
    services/
      dataConverter.service.ts
      imageConverter.service.ts
      documentConverter.service.ts
    middlewares/
      upload.middleware.ts
      error.middleware.ts
    utils/
      fileHelpers.ts
      cleanup.ts
      response.ts
  uploads/
  outputs/
```

## API Endpoints

### Conversion Endpoints

- `POST /api/convert/json-to-excel`
- `POST /api/convert/excel-to-json`
- `POST /api/convert/csv-to-json`
- `POST /api/convert/json-formatter`
- `POST /api/convert/jpg-to-png`
- `POST /api/convert/png-to-jpg`
- `POST /api/convert/webp-to-png`
- `POST /api/convert/png-to-webp`
- `POST /api/convert/image-to-pdf`
- `POST /api/convert/text-to-pdf`

### Download Endpoint

- `GET /downloads/:filename`

This route serves converted files directly from `server/outputs` using `res.download(filePath)`.

## Upload Rules and Validation

- Max file size: `10MB`
- Empty file not allowed
- Unsupported file type not allowed
- Corrupted file returns friendly error
- Uploaded source files are deleted after conversion
- Output files are retained for later frontend download

## Allowed Input Formats

- `json-to-excel`: pasted JSON or `.json`
- `excel-to-json`: `.xlsx`, `.xls`
- `csv-to-json`: `.csv`
- `jpg-to-png`: `.jpg`, `.jpeg`
- `png-to-jpg`: `.png`
- `webp-to-png`: `.webp`
- `png-to-webp`: `.png`
- `image-to-pdf`: `.jpg`, `.jpeg`, `.png`
- `text-to-pdf`: pasted text

## Success Response Shape

```json
{
  "success": true,
  "message": "File converted successfully",
  "data": {
    "fileName": "converted-file-name.xlsx",
    "downloadUrl": "http://10.21.151.248:5000/downloads/converted-file-name.xlsx",
    "preview": [],
    "mimeType": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  }
}
```

## Error Response Shape

```json
{
  "success": false,
  "message": "Clear user friendly error message",
  "error": "Technical error only in development"
}
```
