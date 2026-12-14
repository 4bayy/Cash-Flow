//  PDF upload API
// The API will:
// 1. Accept a PDF through multipart/form-data.
// 2. Validate the file type and size.
// 3. Reject invalid or password-protected PDFs.
// 4. Send the PDF to Gemini.
// 5. Ask Gemini to extract transactions.
// 6. Return structured JSON.

import { NextRequest, NextResponse } from "next/server";
import {GoogleGenAI } from "@google/genai";

const MAX_SIZE = 5 * 1024 * 1024; // 5 MB


export async function POST(req: NextRequest) {

    // debugger
    try {
     console.log("call reached here");
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'No file uploaded. Use field name "file".' },
        { status: 400 }
      );
    }
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json(
        { error: "Only .pdf files are allowed." },
        { status: 400 }
      );
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: "File too large (max 5 MB)." },
        { status: 413 }
      );
    }
     const buffer = Buffer.from(await file.arrayBuffer());

    // Verify PDF signature
    if (buffer.subarray(0, 5).toString() !== "%PDF-") {
      return NextResponse.json(
        { error: "Invalid PDF file." },
        { status: 400 }
      );
    }
      if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_MODEL) {
      return NextResponse.json(
        { error: "Gemini configuration is missing." },
        { status: 500 }
      );
    }
    // ---------- AI ---------- 
    const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY!,
    });

     // Convert PDF into Base64
    const base64Pdf = buffer.toString("base64");

    const prompt = `
      Analyze the uploaded bank statement.

      Extract all transactions with:
      - Transaction date
      - Description
      - Merchant
      - Debit amount
      - Credit amount
      - Balance

      Categorize expenses into appropriate categories.

      Do not invent missing information.
      Do not count transfers as expenses.
      Clearly identify refunds and uncertain transactions.

      Return the extracted transactions and a concise
      monthly financial summary and return as json format.
    `;

    // Send PDF directly to Gemini
    const response = await  ai.models.generateContent({
      model: process.env.GEMINI_MODEL,
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: "application/pdf",
                data: base64Pdf,
              },
            },
            {
              text: prompt,
            },
          ],
        },
      ],
    });
//    console.log(response);

    if (!response.text) {
      return NextResponse.json({ error: "Empty response from Gemini" }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      filename: file.name,
      analysis: response.text,
    });
        
    } catch (error) {
        console.error("Statement analysis failed:", error);
        return NextResponse.json(
          { error: "Failed to analyze the statement." },
          { status: 500 }
        );
    }
} 