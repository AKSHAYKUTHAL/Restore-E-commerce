import { CheckCircleOutline } from "@mui/icons-material";
import { Box, Paper, Skeleton, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import type { Attention } from "../../../app/models/admin";
import LoadError from "../../../app/shared/components/LoadError";
import { useFetchAttentionQuery } from "../adminApi";

// What comes after the number
const plural = (count: number, one: string, many: string) =>
  count === 1 ? one : many;

const getIssues = (data: Attention) =>
  [
    {
      count: data.paymentMismatches,
      text: `${plural(data.paymentMismatches, "payment doesn't", "payments don't")} match the order total`,
      to: "/admin/orders?status=PaymentMismatch",
      isUrgent: true,
    },
    {
      count: data.toShip,
      text: `${plural(data.toShip, "paid order is", "paid orders are")} waiting to be shipped`,
      to: "/admin/orders?status=PaymentReceived",
    },
    {
      count: data.outOfStock,
      text: `${plural(data.outOfStock, "product is", "products are")} out of stock`,
      to: "/admin/products?view=Out",
      isUrgent: true,
    },
    {
      count: data.lowStock,
      text: `${plural(data.lowStock, "product is", "products are")} running low`,
      to: "/admin/products?view=Low",
    },
    {
      count: data.failedPayments,
      text: `${plural(data.failedPayments, "order wasn't", "orders weren't")} paid in the last 7 days`,
      to: "/admin/orders?status=PaymentFailed&days=7",
    },
    {
      count: data.withoutCost,
      text: `${plural(data.withoutCost, "product has", "products have")} no cost price`,
      to: "/admin/products?view=NoCost",
    },
  ]
    .filter((issue) => issue.count > 0)
    // The urgent ones first
    .sort((a, b) => Number(!!b.isUrgent) - Number(!!a.isUrgent));

/** Things to act on now, whatever period the sales are about. */
export default function NeedsAttention() {
  const { data, isLoading, refetch } = useFetchAttentionQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  const renderIssues = () => {
    if (isLoading)
      return (
        <Skeleton
          variant="rounded"
          height={92}
          sx={{ borderRadius: 3 }}
        />
      );

    if (!data)
      return (
        <LoadError
          message="This didn't load"
          onRetry={refetch}
        />
      );

    const issues = getIssues(data);

    if (issues.length === 0)
      return (
        <Box sx={{ display: "flex", gap: 1.5 }}>
          <CheckCircleOutline color="success" />
          <Typography>Stock, payments and orders are all in order.</Typography>
        </Box>
      );

    return (
      <Box
        component="ul"
        sx={{
          listStyle: "none",
          p: 0,
          m: 0,
          display: "grid",
          gridTemplateColumns: {
            xs: "repeat(2, minmax(0, 1fr))",
            sm: "repeat(auto-fit, minmax(158px, 1fr))",
          },
          gap: { xs: 1.5, md: 2 },
        }}
      >
        {issues.map(({ count, text, to, isUrgent }) => (
          <li key={to}>
            <Paper
              component={Link}
              to={to}
              elevation={0}
              sx={{
                display: "block",
                height: "100%",
                px: 2,
                py: 1.5,
                borderRadius: 3,
                color: "inherit",
                lineHeight: 1.35,
                textDecoration: "none",
                transition: "box-shadow .2s",
                "&:hover": {
                  boxShadow: "0 14px 28px -18px rgb(4 16 40 / .7)",
                },
              }}
            >
              <Box
                component="span"
                sx={{
                  display: "block",
                  fontSize: "1.5rem",
                  fontWeight: 800,
                  color: isUrgent ? "error.main" : "warning.main",
                }}
              >
                {count}
              </Box>{" "}
              <Box
                component="span"
                sx={{ fontSize: ".92rem", fontWeight: 600 }}
              >
                {text}
              </Box>
            </Paper>
          </li>
        ))}
      </Box>
    );
  };

  return (
    <section aria-labelledby="attention-title">
      <Typography
        id="attention-title"
        variant="h6"
        component="h2"
        sx={{ mb: 1.25 }}
      >
        Needs attention
      </Typography>
      {renderIssues()}
    </section>
  );
}
