import { ArrowForward } from "@mui/icons-material";
import { Box, Button, Skeleton, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import { useOpenCategory } from "../../lib/hooks/useOpenCategory";
import { useFetchCategoriesQuery } from "../catalog/catalogApi";
import FeaturedRail from "./FeaturedRail";
import SlopeHero from "./SlopeHero";

export default function HomePage() {
  const openCategory = useOpenCategory();
  const { data: categories = [], isLoading } = useFetchCategoriesQuery();

  return (
    <>
      <SlopeHero />

      <Box sx={{ px: "var(--gutter)", py: { xs: 8, md: 14 } }}>
        {(isLoading || categories.length > 0) && (
          <>
            <Typography
              variant="h2"
              className="reveal"
              sx={{ mb: 4 }}
            >
              Kitted out, head to toe
            </Typography>
            <div className="panels">
              {isLoading &&
                [1, 2, 3, 4].map((x) => (
                  <Skeleton
                    key={x}
                    variant="rectangular"
                    className="panel"
                  />
                ))}
              {categories.map(({ name, pictureUrl }) => (
                <Link
                  key={name}
                  className="panel"
                  to="/catalog"
                  viewTransition
                  onClick={() => openCategory(name)}
                >
                  <img
                    src={pictureUrl}
                    alt=""
                    loading="lazy"
                  />
                  <span className="panel__label">
                    <span>{name}</span>
                    <ArrowForward />
                  </span>
                </Link>
              ))}
            </div>
          </>
        )}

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
