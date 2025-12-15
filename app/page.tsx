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

      const data: AnalysisResult = await res.json();

      // Focus on a single primary technical device and only key controls.
      const primary = data.objects?.[0];
      if (primary) {
        const filteredDetails =
          primary.details?.filter((detail) =>
            /power|volume|netflix/i.test(detail.label),
          ) ?? [];

        const simplified: AnalysisResult = {
          objects: [
            {
              ...primary,
              details: filteredDetails,
            },
          ],
        };

        setAnalysis(simplified);
        setRawJson(JSON.stringify(simplified, null, 2));
      } else {
        setAnalysis(data);
        setRawJson(JSON.stringify(data, null, 2));
      }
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
        width: "100vw",
        margin: 0,
        padding: 0,
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#050607",
        color: "#f5f5f5",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* Header overlay */}
      <header
        style={{
          position: "absolute",
          top: 16,
          left: 20,
          zIndex: 20,
          fontSize: "0.8rem",
          letterSpacing: 2,
          textTransform: "uppercase",
          opacity: 0.9,
        }}
      >
        GPT-5.2 Vision
      </header>

      <section
        style={{
          position: "relative",
          flex: 1,
          width: "100%",
          overflow: "hidden",
          display: "flex",
          alignItems: "stretch",
          justifyContent: "center",
        }}
      >
        {/* Live camera feed / captured frame */}
        <div
          style={{
            position: "relative",
            flex: 1,
            maxWidth: "100%",
          }}
        >
          {!capturedImage ? (
            <Webcam
              audio={false}
              ref={webcamRef}
              screenshotFormat="image/jpeg"
              screenshotQuality={0.6}
              style={{
                width: "100%",
                height: "100vh",
                objectFit: "cover",
                backgroundColor: "#000",
              }}
              videoConstraints={{
                width: 320,
                height: 240,
                facingMode: "environment",
              }}
            />
          ) : (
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
          )}

          {/* Go / Capture button overlay */}
          <button
            onClick={handleCapture}
            disabled={isAnalyzing}
            style={{
              position: "absolute",
              left: "50%",
              bottom: 32,
              transform: "translateX(-50%)",
              padding: "0.7rem 1.8rem",
              borderRadius: "999px",
              border: "1px solid rgba(255,255,255,0.4)",
              backgroundColor: "rgba(0,0,0,0.75)",
              color: "#f5f5f5",
              fontWeight: 500,
              fontSize: "0.9rem",
              letterSpacing: 1,
              textTransform: "uppercase",
              cursor: "pointer",
              backdropFilter: "blur(10px)",
              opacity: isAnalyzing ? 0.7 : 1,
            }}
          >
            {isAnalyzing ? "Analyzing..." : "Go"}
          </button>

          {error && (
            <p
              style={{
                position: "absolute",
                left: 20,
                bottom: 24,
                fontSize: "0.8rem",
                color: "#ff7b7b",
              }}
            >
              {error}
            </p>
          )}
        </div>
      </section>

      {/* Compact JSON debug bar */}
      <section
        style={{
          width: "100%",
          maxHeight: "180px",
          backgroundColor: "rgba(0,0,0,0.9)",
          borderTop: "1px solid #151515",
          padding: "0.5rem 1rem",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            fontSize: "0.7rem",
            textTransform: "uppercase",
            letterSpacing: 1.5,
            marginBottom: "0.25rem",
            opacity: 0.7,
          }}
        >
          Raw GPT-5.2 JSON
        </div>
        <pre
          style={{
            width: "100%",
            maxHeight: "140px",
            overflow: "auto",
            margin: 0,
            fontSize: "0.7rem",
            lineHeight: 1.4,
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
            color: "#e0e0e0",
          }}
        >
          {rawJson || "// JSON output from GPT-5.2 will appear here after analysis."}
        </pre>
      </section>
    </main>
  );
}

