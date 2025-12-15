import React from "react";

export type Box = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type Detail = {
  label: string;
  box?: Box;
};

export type LabeledObject = {
  label: string;
  box?: Box;
  details?: Detail[];
};

export type AnalysisResult = {
  objects?: LabeledObject[];
};

type BoundingBoxesProps = {
  imageSrc: string;
  data: AnalysisResult | null;
  imageWidth: number;
  imageHeight: number;
};

export const BoundingBoxes: React.FC<BoundingBoxesProps> = ({
  imageSrc,
  data,
  imageWidth,
  imageHeight,
}) => {
  if (!data || !data.objects || data.objects.length === 0) {
    return null;
  }

  const toPixelBox = (box: Box | undefined) => {
    if (!box) return null;
    return {
      left: `${box.x * imageWidth}px`,
      top: `${box.y * imageHeight}px`,
      width: `${box.width * imageWidth}px`,
      height: `${box.height * imageHeight}px`,
    };
  };

  return (
    <div
      style={{
        position: "relative",
        display: "inline-block",
        marginTop: "1rem",
      }}
    >
      <img
        src={imageSrc}
        alt="Captured frame"
        style={{
          display: "block",
          maxWidth: "100%",
          height: "auto",
        }}
      />

      {data.objects?.map((obj, index) => {
        const mainBox = toPixelBox(obj.box);
        return (
          <React.Fragment key={`object-${index}`}>
            {mainBox && (
              <div
                style={{
                  position: "absolute",
                  border: "2px solid #ff00ff",
                  boxSizing: "border-box",
                  pointerEvents: "none",
                  ...mainBox,
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: "-1.5rem",
                    left: 0,
                    backgroundColor: "rgba(0, 0, 0, 0.7)",
                    color: "#fff",
                    padding: "2px 6px",
                    fontSize: "0.75rem",
                    borderRadius: "3px",
                  }}
                >
                  {obj.label}
                </div>
              </div>
            )}

            {obj.details?.map((detail, detailIndex) => {
              const detailBox = toPixelBox(detail.box);
              if (!detailBox) return null;
              return (
                <div
                  key={`detail-${index}-${detailIndex}`}
                  style={{
                    position: "absolute",
                    border: "2px dashed #00ffff",
                    boxSizing: "border-box",
                    pointerEvents: "none",
                    ...detailBox,
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      top: "-1.5rem",
                      left: 0,
                      backgroundColor: "rgba(0, 0, 0, 0.7)",
                      color: "#fff",
                      padding: "2px 6px",
                      fontSize: "0.7rem",
                      borderRadius: "3px",
                    }}
                  >
                    {detail.label}
                  </div>
                </div>
              );
            })}
          </React.Fragment>
        );
      })}
    </div>
  );
};


