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
        width: "100%",
        height: "100%",
        overflow: "hidden",
        borderRadius: "16px",
        border: "1px solid rgba(255,255,255,0.1)",
      }}
    >
      <img
        src={imageSrc}
        alt="Captured frame"
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          objectFit: "cover",
        }}
      />

      {data.objects?.map((obj, index) => {
        const mainBox = toPixelBox(obj.box);
        return (
          <React.Fragment key={`object-${index}`}>
            {mainBox && (
              <>
                <div
                  style={{
                    position: "absolute",
                    border: "1.5px solid #ffffff",
                    boxSizing: "border-box",
                    pointerEvents: "none",
                    ...mainBox,
                  }}
                />
                {/* Label outside the box with a small connector line */}
                <div
                  style={{
                    position: "absolute",
                    left: mainBox.left,
                    top: `calc(${mainBox.top} - 28px)`,
                    transform: "translateY(-4px)",
                    backgroundColor: "rgba(0, 0, 0, 0.8)",
                    color: "#fff",
                    padding: "4px 10px",
                    fontSize: "0.75rem",
                    letterSpacing: 0.2,
                    borderRadius: "12px",
                    whiteSpace: "nowrap",
                  }}
                >
                  {obj.label}
                  <div
                    style={{
                      position: "absolute",
                      left: "12px",
                      bottom: -4,
                      width: "1px",
                      height: "6px",
                      backgroundColor: "#ffffff",
                    }}
                  />
                </div>
              </>
            )}

            {obj.details?.map((detail, detailIndex) => {
              const detailBox = toPixelBox(detail.box);
              if (!detailBox) return null;
              return (
                <div
                  key={`detail-${index}-${detailIndex}`}
                  style={{
                    position: "absolute",
                    border: "1px dashed rgba(255, 255, 255, 0.9)",
                    boxSizing: "border-box",
                    pointerEvents: "none",
                    ...detailBox,
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      left: detailBox.left,
                      top: `calc(${detailBox.top} - 22px)`,
                      transform: "translateY(-4px)",
                      backgroundColor: "rgba(0, 0, 0, 0.8)",
                      color: "#fff",
                      padding: "3px 8px",
                      fontSize: "0.7rem",
                      borderRadius: "10px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {detail.label}
                    <div
                      style={{
                        position: "absolute",
                        left: "10px",
                        bottom: -4,
                        width: "1px",
                        height: "5px",
                        backgroundColor: "#ffffff",
                      }}
                    />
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


