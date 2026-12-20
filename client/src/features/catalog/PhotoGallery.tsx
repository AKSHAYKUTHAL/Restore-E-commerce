import { Box, ButtonBase, useMediaQuery, type Theme } from "@mui/material";
import { useState, type PointerEvent, type RefObject } from "react";
import PhotoStrip from "./PhotoStrip";
import PhotoViewer from "./PhotoViewer";

type Props = {
  photos: string[];
  name: string;
  // The photo that is in sight
  photoRef: RefObject<HTMLImageElement | null>;
};

/** Photos to zoom into with a mouse, to swipe on phones, and to open full screen. */
export default function PhotoGallery({ photos, name, photoRef }: Props) {
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down("md"));
  const [chosen, setIndex] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  // There can be fewer after an admin changed the photos
  const index = Math.min(chosen, photos.length - 1);

  const handleZoom = (event: PointerEvent<HTMLDivElement>) => {
    const { style } = event.currentTarget;
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 100;
    const y = ((event.clientY - box.top) / box.height) * 100;
    style.setProperty("--mx", `${x}%`);
    style.setProperty("--my", `${y}%`);
  };

  return (
    <>
      <div
        className="zoom"
        onPointerMove={handleZoom}
        style={{ viewTransitionName: "product-image" }}
      >
        {isPhone ? (
          <PhotoStrip
            photos={photos}
            index={index}
            onChange={setIndex}
            label={name}
            fit="cover"
            photoRef={photoRef}
            onOpen={() => setIsOpen(true)}
          />
        ) : (
          <ButtonBase
            disableRipple
            aria-label="Show the photo full screen"
            onClick={() => setIsOpen(true)}
            sx={{ width: "100%", height: "100%", cursor: "zoom-in" }}
          >
            <img
              ref={photoRef}
              src={photos[index]}
              alt={name}
            />
          </ButtonBase>
        )}
      </div>
      {photos.length > 1 && (
        <Box
          role="group"
          aria-label="Photos"
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
            gap: { xs: 1, sm: 1.5 },
            mt: 1.5,
          }}
        >
          {photos.map((url, i) => (
            <ButtonBase
              key={url}
              aria-label={`Photo ${i + 1} of ${photos.length}`}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
              sx={{
                aspectRatio: "1",
                overflow: "hidden",
                borderRadius: 2,
                border: 3,
                borderColor:
                  i === index ? "text.primary" : "transparent",
                "& img": {
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                },
              }}
            >
              <img
                src={url}
                alt=""
              />
            </ButtonBase>
          ))}
        </Box>
      )}
      {isOpen && (
        <PhotoViewer
          photos={photos}
          index={index}
          name={name}
          onChange={setIndex}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
