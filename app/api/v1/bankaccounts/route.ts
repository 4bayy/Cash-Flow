import prismaConfig from "@/prisma.config";
import { NextResponse } from "next/server";

export async  function  GET()
{
     try {
          
      return NextResponse.json({
      success: true,
      message:" API Server side calll reached"
    });
          
     } catch (error) {
      
      return NextResponse.json(
      { message: "Failed to fetch transactions" },
      { status: 500 }
    );
     }
     // check auth
     
}