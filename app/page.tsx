"use client";

import { useCallback, useRef, useState } from "react";
import Webcam from "react-webcam";
import { BoundingBoxes, AnalysisResult } from "../components/BoundingBoxes";

export default function Home() {
  const webcamRef = useRef<Webcam | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [rawJson, setRawJson] = useState<string>("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageSize, setImageSize] = useState<{ width: number; height: number }>(
    { width: 640, height: 480 },
  );

  const handleCapture = useCallback(async () => {
    if (!webcamRef.current) return;

    const imageSrc = webcamRef.current.getScreenshot();
    if (!imageSrc) return;

    // imageSrc is a data URL like "data:image/jpeg;base64,...."
    const base64 = imageSrc.split(",")[1];

    setCapturedImage(imageSrc);
    setAnalysis(null);
    setError(null);
    setRawJson("");
    setIsAnalyzing(true);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ imageBase64: base64 }),
      });

      if (!res.ok) {
        const errorBody = await res.json().catch(() => ({}));
        throw new Error(errorBody.error || "Analysis request failed.");
      }

      const data = await res.json();
      setAnalysis(data);
      setRawJson(JSON.stringify(data, null, 2));
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Unknown error occurred.";
      setError(message);
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  const handleImageLoad = useCallback(
    (event: React.SyntheticEvent<HTMLImageElement>) => {
      const { naturalWidth, naturalHeight } = event.currentTarget;
      if (naturalWidth && naturalHeight) {
        setImageSize({ width: naturalWidth, height: naturalHeight });
      }
    },
    [],
  );

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-start",
        padding: "2rem 1rem",
        gap: "1.5rem",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        backgroundColor: "#05060a",
        color: "#f5f5f5",
      }}
    >
      <h1 style={{ fontSize: "1.8rem", fontWeight: 600, marginBottom: "0.5rem" }}>
        GPT-5.2 Vision Object Explainer
      </h1>
      <p
        style={{
          maxWidth: 640,
          textAlign: "center",
          fontSize: "0.95rem",
          color: "#d0d0d0",
        }}
      >
        Capture a frame from your webcam, send it to GPT-5.2 Vision, and see
        detected objects and important sub-components highlighted with bounding
        boxes.
      </p>

      <section
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "1rem",
          width: "100%",
          maxWidth: 900,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: "1.5rem",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "0.75rem",
            }}
          >
            <Webcam
              audio={false}
              ref={webcamRef}
              screenshotFormat="image/jpeg"
              style={{
                width: 400,
                maxWidth: "100%",
                borderRadius: "8px",
                border: "1px solid #333",
                backgroundColor: "#111",
              }}
              videoConstraints={{
                width: 640,
                height: 480,
                facingMode: "environment",
              }}
            />
            <button
              onClick={handleCapture}
              disabled={isAnalyzing}
              style={{
                padding: "0.6rem 1.5rem",
                borderRadius: "999px",
                border: "none",
                cursor: "pointer",
                background:
                  "linear-gradient(135deg, #ff00ff 0%, #00ffff 50%, #ffea00 100%)",
                color: "#000",
                fontWeight: 600,
                fontSize: "0.95rem",
                opacity: isAnalyzing ? 0.7 : 1,
              }}
            >
              {isAnalyzing ? "Analyzing..." : "Capture & Analyze Frame"}
            </button>
            {error && (
              <p style={{ color: "#ff6b6b", fontSize: "0.85rem" }}>{error}</p>
            )}
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            {capturedImage ? (
              <>
                {/* Hidden image to measure natural width/height for normalization */}
                <img
                  src={capturedImage}
                  alt="Captured for measurement"
                  style={{ display: "none" }}
                  onLoad={handleImageLoad}
                />
                <BoundingBoxes
                  imageSrc={capturedImage}
                  data={analysis}
                  imageWidth={imageSize.width}
                  imageHeight={imageSize.height}
                />
              </>
            ) : (
              <p
                style={{
                  color: "#999",
                  fontSize: "0.9rem",
                  maxWidth: 320,
                  textAlign: "center",
                }}
              >
                Capture a frame to see the still image and GPT-5.2 bounding boxes
                here.
              </p>
            )}
          </div>
        </div>
      </section>

      <section
        style={{
          width: "100%",
          maxWidth: 900,
          marginTop: "1rem",
        }}
      >
        <h2
          style={{
            fontSize: "1.1rem",
            fontWeight: 600,
            marginBottom: "0.5rem",
          }}
        >
          Raw GPT-5.2 JSON
        </h2>
        <pre
          style={{
            width: "100%",
            maxHeight: "260px",
            overflow: "auto",
            padding: "0.75rem 1rem",
            borderRadius: "8px",
            backgroundColor: "#0b0c12",
            border: "1px solid #222",
            fontSize: "0.8rem",
            lineHeight: 1.4,
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
          }}
        >
          {rawJson || "// JSON output from GPT-5.2 will appear here after analysis."}
        </pre>
      </section>
    </main>
  );
}

