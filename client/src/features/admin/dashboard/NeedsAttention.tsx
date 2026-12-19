import {
  CheckCircleOutline,
  ChevronRight,
  ErrorOutline,
  WarningAmber,
} from "@mui/icons-material";
import { Box, Paper, Skeleton, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import type { Attention } from "../../../app/models/admin";
import LoadError from "../../../app/shared/components/LoadError";
import { useFetchAttentionQuery } from "../adminApi";

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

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
  ].filter((issue) => issue.count > 0);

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
          height={96}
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
          gridTemplateColumns: "repeat(auto-fill, minmax(min(340px, 100%), 1fr))",
          columnGap: 4,
        }}
      >
        {issues.map(({ text, to, isUrgent }) => (
          <li key={to}>
            <Box
              component={Link}
              to={to}
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1.5,
                p: 1.25,
                mx: -1.25,
                borderRadius: 2,
                color: "inherit",
                fontWeight: 600,
                textDecoration: "none",
                "&:hover": { bgcolor: "action.hover" },
              }}
            >
              {isUrgent ? (
                <ErrorOutline color="error" />
              ) : (
                <WarningAmber color="warning" />
              )}
              <Box sx={{ flexGrow: 1 }}>{text}</Box>
              <ChevronRight sx={{ color: "text.secondary" }} />
            </Box>
          </li>
        ))}
      </Box>
    );
  };

  return (
    <Paper
      elevation={0}
      component="section"
      sx={{ p: { xs: 2.5, md: 4 }, borderRadius: 3 }}
    >
      <Typography
        variant="h5"
        component="h2"
        sx={{ mb: 1.5 }}
      >
        Needs attention
      </Typography>
      {renderIssues()}
    </Paper>
  );
}
