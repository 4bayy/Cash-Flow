import { checkGeminiHealth } from "@/lib/gemini-health";
import { NextResponse , NextRequest } from "next/server";

export async function GET() {
    const result  = await checkGeminiHealth();  
     return NextResponse.json(result, {
    status: result.available ? 200 : 503,
    });
}