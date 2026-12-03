import { NextRequest, NextResponse } from "next/server";
import Papa from "papaparse";

const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

export async function POST(req: NextRequest) {
  try {
    // debugger;
    console.log("call reached here");
    const form = await req.formData();
    const file = form.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'No file uploaded. Use field name "file".' },
        { status: 400 }
      );
    }
    if (!file.name.toLowerCase().endsWith(".csv")) {
      return NextResponse.json(
        { error: "Only .csv files are allowed." },
        { status: 400 }
      );
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: "File too large (max 5 MB)." },
        { status: 413 }
      );
    }

    // const result = Papa.parse<Record<string, string>>(csvText, {
    //   header: true,
    //   skipEmptyLines: "greedy",
    //   transformHeader: (header) => header.trim(),
    // });

    // if (result.errors.length > 0) {
    //   return NextResponse.json(
    //     {
    //       success: false,
    //       message: "CSV parsing failed",
    //       errors: result.errors.map((error) => ({
    //         row: error.row,
    //         message: error.message,
    //       })),
    //     },
    //     { status: 400 }
    //   );
    // }

    console.log("Received file:", file instanceof File ? file.name : file);

    return NextResponse.json({
      success: true,
      fileName: file instanceof File ? file.name : null,
    });

    // return NextResponse.json({
    //   message: "CSV processed",
    //   count: records.length,
    //   records,
    // });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `Invalid CSV: ${message}` },
      { status: 422 }
    );
  }
}