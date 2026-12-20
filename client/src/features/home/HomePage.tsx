import { ArrowForward } from "@mui/icons-material";
import { Box, Button, Skeleton, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import { useOpenCategory } from "../../lib/hooks/useOpenCategory";
import { useFetchCategoriesQuery } from "../catalog/catalogApi";
import FeaturedRail from "./FeaturedRail";
import NewRail from "./NewRail";
import SaleRail from "./SaleRail";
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
            <div
              className={
                isLoading || categories.length === 4
                  ? "panels panels--four"
                  : "panels"
              }
            >
              {isLoading &&
                [1, 2, 3, 4].map((x) => (
                  <Skeleton
                    key={x}
                    variant="rectangular"
                    className="panel"
                  />
                ))}
              {categories.map(({ name, pictureUrl, count }) => (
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
                    <span>
                      {name}
                      <small>
                        {count} {count === 1 ? "product" : "products"}
                      </small>
                    </span>
                    <ArrowForward />
                  </span>
                </Link>
              ))}
            </div>
          </>
        )}

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr)",
            gap: { xs: 8, md: 12 },
            mt: { xs: 9, md: 14 },
          }}
        >
          <SaleRail />
          <FeaturedRail />
          <NewRail />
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
