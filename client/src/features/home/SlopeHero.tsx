import { Button, Typography } from "@mui/material";
import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useOpenCategory } from "../../lib/hooks/useOpenCategory";
import { startSlope } from "./slopeAnimation";

export default function SlopeHero() {
  const section = useRef<HTMLElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const tracks = useRef<HTMLCanvasElement>(null);
  const rider = useRef<HTMLCanvasElement>(null);
  const openCategory = useOpenCategory();

  useEffect(
    () =>
      startSlope(
        section.current!,
        photo.current!,
        tracks.current!,
        rider.current!,
      ),
    [],
  );

  return (
    <section
      className="slope"
      ref={section}
    >
      <img
        className="slope__photo"
        ref={photo}
        src="/images/slope.webp"
        alt="Untouched snow under a deep blue sky"
      />
      <canvas
        className="slope__tracks"
        ref={tracks}
        aria-hidden
      />
      <canvas
        className="slope__rider"
        ref={rider}
        aria-hidden
      />

      <div className="slope__copy">
        <Typography variant="h1">
          <span>Draw</span> <span>your</span> <span>line.</span>
        </Typography>
        <div className="slope__row">
          <Button
            component={Link}
            to="/catalog"
            viewTransition
            onClick={() => openCategory()}
            variant="contained"
            size="large"
          >
            Shop the gear
          </Button>
          <p>
            Boards, boots, gloves and hats. The snow below is yours to ride.
          </p>
        </div>
      </div>
    </section>
  );
}
