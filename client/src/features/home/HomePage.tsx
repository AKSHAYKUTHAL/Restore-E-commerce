import { ArrowForward } from "@mui/icons-material";
import { Box, Button, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import { categories } from "../../lib/categories";
import { useOpenCategory } from "../../lib/hooks/useOpenCategory";
import FeaturedRail from "./FeaturedRail";
import SlopeHero from "./SlopeHero";

export default function HomePage() {
  const openCategory = useOpenCategory();

  return (
    <>
      <SlopeHero />

      <Box sx={{ px: "var(--gutter)", py: { xs: 8, md: 14 } }}>
        <Typography
          variant="h2"
          className="reveal"
          sx={{ mb: 4 }}
        >
          Kitted out, head to toe
        </Typography>
        <div className="panels">
          {categories.map(({ name, image }) => (
            <Link
              key={name}
              className="panel"
              to="/catalog"
              viewTransition
              onClick={() => openCategory(name)}
            >
              <img
                src={image}
                alt=""
                loading="lazy"
              />
              <span className="panel__label">
                {name}
                <ArrowForward />
              </span>
            </Link>
          ))}
        </div>

        <Box sx={{ mt: { xs: 9, md: 16 } }}>
          <FeaturedRail />
        </Box>
      </Box>

      <section className="air">
        <img
          src="/images/air.webp"
          alt="Snowboarder upside down in mid-air against the sun"
          loading="lazy"
        />
        <div className="air__copy">
          <Typography variant="h2">Over $100, delivery is on us</Typography>
          <Button
            component={Link}
            to="/catalog"
            viewTransition
            onClick={() => openCategory()}
            variant="contained"
            size="large"
            sx={{ mt: 4 }}
          >
            Find your setup
          </Button>
        </div>
      </section>
    </>
  );
}
