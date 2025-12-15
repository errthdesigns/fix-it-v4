import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const SYSTEM_PROMPT = `
You are a vision model that performs object grounding and component detection.

Only recognize modern consumer tech devices such as remote controls, TVs, monitors, laptops, desktop computers, tablets, smartphones, and game controllers.
If no such device is clearly visible, return an empty "objects" array.

Focus on a single primary device and detect exactly one bounding box for the full device.

If the device is a remote control, only identify these important subcomponents:
- power button
- Netflix button
- volume up button
- volume down button

Ignore all other buttons and details on the remote.

Return ONLY a JSON object with this structure:
{
  "objects": [
    {
      "label": string,
      "box": { "x": number, "y": number, "width": number, "height": number },
      "details": [
        {
          "label": string,
          "box": { "x": number, "y": number, "width": number, "height": number }
        }
      ]
    }
  ]
}
All coordinates must be normalised 0–1 and must be accurate to the best of your ability.
If uncertain, omit the field instead of inventing.
No natural language commentary. JSON only.
`.trim();

async function callModel(imageBase64: string, strictRetry = false) {
  const userInstruction = strictRetry
    ? "Your previous response was not valid JSON. Respond again with STRICT JSON only that conforms exactly to the specified schema."
    : "Analyze this image and respond with STRICT JSON only that conforms exactly to the specified schema.";

  // Cast to any to stay resilient to SDK type changes while keeping runtime behavior correct.
  const response: any = await client.responses.create({
    model: "gpt-5.2",
    input: [
      {
        role: "system",
        content: [
          {
            type: "input_text",
            text: SYSTEM_PROMPT,
          },
        ],
      },
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text: userInstruction,
          },
          {
            type: "input_image",
            // The current SDK expects image_url to be a string data URL.
            image_url: `data:image/jpeg;base64,${imageBase64}`,
          },
        ],
      } as any,
    ],
  } as any);

  const firstOutput = (response.output?.[0] ?? {}) as any;
  const firstContent = (firstOutput.content?.[0] ?? {}) as any;

  if (!firstContent) {
    throw new Error("No content returned from model.");
  }

  const text = typeof firstContent.text === "string" ? firstContent.text : "";

  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error("Failed to parse model JSON.");
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "OPENAI_API_KEY is not configured." },
        { status: 500 },
      );
    }

    const body = await req.json();
    const imageBase64 = body?.imageBase64;

    if (typeof imageBase64 !== "string" || imageBase64.length === 0) {
      return NextResponse.json(
        { error: "imageBase64 is required." },
        { status: 400 },
      );
    }

    let result;
    try {
      result = await callModel(imageBase64, false);
    } catch {
      result = await callModel(imageBase64, true);
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error in /api/analyze:", error);
    return NextResponse.json(
      { error: "Failed to analyze image." },
      { status: 500 },
    );
  }
}


