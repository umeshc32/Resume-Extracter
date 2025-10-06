import { createRequire } from "module";
const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");

import pool from "../models/db.js";
import { extractResumeWithAI } from "../utils/aiExtractor.js";

// helper function for sections
function extractSection(text, keyword) {
  const regex = new RegExp(`${keyword}[\\s\\S]*?(?=\\n[A-Z][a-z]+:|$)`, "i");
  const match = text.match(regex);
  return match ? match[0].replace(keyword, "").trim() : null;
}

export const uploadResume = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    // 1) extract raw text
    const data = await pdfParse(req.file.buffer);
    const text = data.text || "";

    // 2) AI parse or fallback
    let parsed = await extractResumeWithAI(text);
    if (!parsed) {
      parsed = {
        name: text.split("\n")[0]?.trim() || null,
        email: text.match(/[\w.-]+@[\w.-]+\.\w+/)?.[0] || null,
        phone: text.match(/\+?\d[\d\s-]{8,15}/)?.[0] || null,
        summary: null,
        education: extractSection(text, "Education"),
        experience: extractSection(text, "Experience") || extractSection(text, "Work Experience"),
        skills: extractSection(text, "Skills"),
        certifications: extractSection(text, "Certifications"),
        projects: extractSection(text, "Projects"),
      };
    }

    // 3) validation
    const {
      name = null,
      email = null,
      phone = null,
      skills = null,
      education = null,
      experience = null,
      certifications = null,
      projects = null,
      summary = null,
    } = parsed;

    if (!name || !email) {
      return res.status(400).json({ error: "Resume missing required fields (name/email)" });
    }

    // 4) Insert into DB
    const sql = `
      INSERT INTO resumes (name, email, phone, skills, education, experience, certifications, projects, summary)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const values = [name, email, phone, skills, education, experience, certifications, projects, summary];

    pool.query(sql, values, (err) => {
      if (err) {
        if (err.code === "ER_DUP_ENTRY") {
          return res.status(400).json({ error: "Resume already exists (duplicate email)" });
        }
        console.error("DB insert error:", err.stack);
        return res.status(500).json({ error: "DB insert failed" });
      }
      res.json({ message: "✅ Resume inserted successfully", data: parsed });
    });

  } catch (err) {
    console.error("Upload error:", err.stack);
    res.status(500).json({ error: "Resume processing failed" });
  }
};
