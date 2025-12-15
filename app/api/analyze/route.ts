import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const SYSTEM_PROMPT = `
You are a vision model that performs object grounding and component detection.
Identify all major objects in the image.
If an object contains important subcomponents (for example buttons on a remote control), identify them as well.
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

  const response = await client.responses.create({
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
            image_url: {
              url: `data:image/jpeg;base64,${imageBase64}`,
            },
          },
        ],
      },
    ],
    response_format: {
      type: "json_object",
    },
  });

  const firstOutput = response.output[0];
  const firstContent = firstOutput?.content[0];

  if (!firstContent) {
    throw new Error("No content returned from model.");
  }

  // The SDK represents json_object output as a JSON value on the content item.
  // Fallback to text and parse if necessary.
  // @ts-expect-any - tolerate different shapes as the SDK evolves.
  const anyContent: any = firstContent as any;

  if (anyContent.type === "output_json" && anyContent.json) {
    return anyContent.json;
  }

  const text = anyContent.text ?? JSON.stringify(anyContent.json ?? {});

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


