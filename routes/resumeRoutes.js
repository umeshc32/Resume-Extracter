import express from "express";
import multer from "multer";
import { uploadResume } from "../controllers/resumeController.js";

const router = express.Router();

// Limit upload size to 2MB
const upload = multer({
  limits: { fileSize: 2 * 1024 * 1024 },
});

router.post("/upload", upload.single("resume"), uploadResume);

export default router;
