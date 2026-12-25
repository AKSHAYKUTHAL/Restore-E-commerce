import { Add } from "@mui/icons-material";
import { LoadingButton } from "@mui/lab";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  InputAdornment,
  Paper,
  Skeleton,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { Fragment, useState, type FormEvent } from "react";
import {
  describeSaving,
  type DiscountCode,
  type DiscountStatus,
} from "../../../app/models/discounts";
import LoadError from "../../../app/shared/components/LoadError";
import { showDay } from "../../../lib/dates";
import { getErrorMessage } from "../../../lib/getErrorMessage";
import { currencyFormat } from "../../../lib/util";
import PageHeader from "../components/PageHeader";
import ViewTabs from "../components/ViewTabs";
import {
  useCreateDiscountMutation,
  useFetchDiscountsQuery,
  useSetDiscountActiveMutation,
} from "./discountsApi";

type View = "" | "Active" | "NotActive";

const statusChips: Record<
  DiscountStatus,
  { label: string; color: "success" | "default" | "warning" }
> = {
  Active: { label: "Active", color: "success" },
  Off: { label: "Turned off", color: "default" },
  Expired: { label: "Expired", color: "default" },
  UsedUp: { label: "Used up", color: "warning" },
};

/** Voucher codes customers type at checkout. They are kept in Stripe. */
export default function DiscountsPage() {
  const { data, isLoading, isFetching, isError, error, refetch } =
    useFetchDiscountsQuery();
  const [view, setView] = useState<View>("");
  const [isCreating, setIsCreating] = useState(false);

  const active = data?.filter((x) => x.status === "Active") ?? [];
  const shown =
    view === "Active"
      ? active
      : view === "NotActive"
        ? (data?.filter((x) => x.status !== "Active") ?? [])
        : (data ?? []);

  const renderList = () => {
    if (isLoading)
      return [1, 2, 3].map((x) => (
        <Skeleton
          key={x}
          variant="rounded"
          height={72}
          sx={{ m: 2 }}
        />
      ));

    if (isError || !data)
      return (
        <Box sx={{ p: 3 }}>
          <LoadError
            message={getErrorMessage(error, "The codes couldn't be loaded")}
            onRetry={refetch}
          />
        </Box>
      );

    if (shown.length === 0)
      return (
        <Box sx={{ px: 3, pt: 1, pb: 4 }}>
          <Typography variant="h5">
            {data.length === 0 ? "No codes yet" : "Nothing here"}
          </Typography>
          {data.length === 0 && (
            <Typography
              color="text.secondary"
              sx={{ mt: 0.5 }}
            >
              Make one, for example SAVE10 for 10% off.
            </Typography>
          )}
        </Box>
      );

    return (
      <Box
        component="ul"
        aria-busy={isFetching}
        sx={{
          listStyle: "none",
          m: 0,
          p: 0,
          opacity: isFetching ? 0.6 : 1,
          transition: "opacity .2s",
        }}
      >
        {shown.map((code, i) => (
          <Fragment key={code.id}>
            {i > 0 && <Divider component="li" />}
            <CodeRow code={code} />
          </Fragment>
        ))}
      </Box>
    );
  };

  return (
    <>
      <PageHeader
        title="Discount codes"
        description="Codes customers type at checkout. They are kept in your Stripe account."
      >
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setIsCreating(true)}
        >
          New code
        </Button>
      </PageHeader>
      <Paper
        elevation={0}
        sx={{ borderRadius: 3, overflow: "clip" }}
      >
        <ViewTabs
          label="Discount codes"
          value={view}
          options={[
            { value: "", label: "All", count: data?.length },
            { value: "Active", label: "Active", count: data && active.length },
            {
              value: "NotActive",
              label: "Not active",
              count: data && data.length - active.length,
            },
          ]}
          onChange={setView}
        />
        {renderList()}
      </Paper>

      {isCreating && <CreateCodeDialog onClose={() => setIsCreating(false)} />}
    </>
  );
}

function CodeRow({ code }: { code: DiscountCode }) {
  const [setActive, { isLoading }] = useSetDiscountActiveMutation();
  // A status this page doesn't know shows as it comes
  const chip = statusChips[code.status] ?? {
    label: String(code.status),
    color: "default",
  };
  const rules = [
    code.minimumAmount ? `Spend ${currencyFormat(code.minimumAmount)}+` : null,
    code.firstOrderOnly ? "First order only" : null,
    code.expiresAt ? `Ends ${showDay(code.expiresAt)}` : "No end date",
  ].filter(Boolean);

  return (
    <Box
      component="li"
      sx={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        columnGap: 3,
        rowGap: 1,
        px: { xs: 2, sm: 3 },
        py: 2,
      }}
    >
      <Box sx={{ flex: "1 1 260px", minWidth: 0 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Typography
            sx={{
              fontWeight: 800,
              fontFamily: "monospace",
              fontSize: "1.05rem",
              letterSpacing: ".04em",
            }}
          >
            {code.code}
          </Typography>
          <Chip
            size="small"
            label={chip.label}
            color={chip.color}
            variant={code.status === "Active" ? "filled" : "outlined"}
          />
        </Box>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mt: 0.25 }}
        >
          <Box
            component="strong"
            sx={{ color: "text.primary" }}
          >
            {describeSaving(code)}
          </Box>
          {" · "}
          {rules.join(" · ")}
        </Typography>
      </Box>
      <Box sx={{ flex: "0 0 auto", minWidth: 150 }}>
        <Typography sx={{ fontVariantNumeric: "tabular-nums" }}>
          Used {code.uses}
          {code.maxUses ? ` of ${code.maxUses}` : ""}
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
        >
          {currencyFormat(code.discountGiven)} off orders
        </Typography>
      </Box>
      <LoadingButton
        color={code.isActive ? "inherit" : "primary"}
        loading={isLoading}
        onClick={() => setActive({ id: code.id, isActive: !code.isActive })}
        sx={{ flex: "0 0 auto", minWidth: 96 }}
      >
        {code.isActive ? "Turn off" : "Turn on"}
      </LoadingButton>
    </Box>
  );
}

// "12.5" as cents, or null when empty
const toCents = (value: string) =>
  value.trim() === "" ? null : Math.round(Number(value) * 100);

function CreateCodeDialog({ onClose }: { onClose: () => void }) {
  const [code, setCode] = useState("");
  const [kind, setKind] = useState<"percent" | "amount">("percent");
  const [value, setValue] = useState("");
  const [minimum, setMinimum] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [endDate, setEndDate] = useState("");
  const [firstOrderOnly, setFirstOrderOnly] = useState(false);
  const [create, { isLoading, error }] = useCreateDiscountMutation();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await create({
        code: code.trim(),
        percentOff: kind === "percent" ? Number(value) : null,
        amountOff: kind === "amount" ? toCents(value) : null,
        minimumAmount: toCents(minimum),
        maxUses: maxUses.trim() === "" ? null : Number(maxUses),
        // It works until the end of the chosen day, in this computer's time
        expiresAt: endDate
          ? new Date(`${endDate}T23:59:59`).toISOString()
          : null,
        firstOrderOnly,
      }).unwrap();
      onClose();
    } catch {
      // Shown in the dialog
    }
  };

  return (
    <Dialog
      open
      onClose={isLoading ? undefined : onClose}
      fullWidth
      maxWidth="xs"
      slotProps={{ paper: { component: "form", onSubmit: submit } }}
    >
      <DialogTitle>New discount code</DialogTitle>
      <DialogContent sx={{ display: "grid", gap: 2.5, pt: "8px !important" }}>
        <TextField
          label="Code"
          placeholder="SAVE10"
          value={code}
          onChange={(e) =>
            setCode(e.target.value.toUpperCase().replace(/\s/g, ""))
          }
          required
          autoFocus
          helperText="3 to 20 letters, numbers, - or _"
          slotProps={{
            htmlInput: {
              maxLength: 20,
              pattern: "[A-Z0-9_\\-]{3,20}",
              style: { fontFamily: "monospace", letterSpacing: ".04em" },
            },
          }}
        />
        <Box sx={{ display: "flex", gap: 1.5, alignItems: "flex-start" }}>
          <ToggleButtonGroup
            exclusive
            size="small"
            value={kind}
            onChange={(_, next) => next && setKind(next)}
            aria-label="Kind of discount"
            sx={{ height: 56 }}
          >
            <ToggleButton
              value="percent"
              sx={{ px: 2 }}
            >
              %
            </ToggleButton>
            <ToggleButton
              value="amount"
              sx={{ px: 2 }}
            >
              $
            </ToggleButton>
          </ToggleButtonGroup>
          <TextField
            label={kind === "percent" ? "Percentage off" : "Amount off"}
            type="number"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            required
            fullWidth
            slotProps={{
              htmlInput:
                kind === "percent"
                  ? { min: 0.01, max: 100, step: 0.01 }
                  : { min: 0.01, step: 0.01 },
              input: {
                [kind === "percent" ? "endAdornment" : "startAdornment"]: (
                  <InputAdornment
                    position={kind === "percent" ? "end" : "start"}
                  >
                    {kind === "percent" ? "%" : "$"}
                  </InputAdornment>
                ),
              },
            }}
          />
        </Box>
        <TextField
          label="Minimum spend (optional)"
          type="number"
          value={minimum}
          onChange={(e) => setMinimum(e.target.value)}
          helperText="Before delivery. Below it the code gives nothing."
          slotProps={{
            htmlInput: { min: 0, step: 0.01 },
            input: {
              startAdornment: (
                <InputAdornment position="start">$</InputAdornment>
              ),
            },
          }}
        />
        <TextField
          label="Usage limit (optional)"
          type="number"
          value={maxUses}
          onChange={(e) => setMaxUses(e.target.value)}
          helperText="How many orders can use it, from all customers"
          slotProps={{ htmlInput: { min: 1, step: 1 } }}
        />
        <TextField
          label="Last day (optional)"
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          helperText="It works until the end of this day"
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <FormControlLabel
          control={
            <Checkbox
              checked={firstOrderOnly}
              onChange={(e) => setFirstOrderOnly(e.target.checked)}
            />
          }
          label="Only for a customer's first order"
        />
        <Typography
          variant="body2"
          color="text.secondary"
        >
          Stripe doesn't let a code change later. To change one, turn it off and
          make a new code.
        </Typography>
        {error && (
          <Alert severity="error">
            {getErrorMessage(error, "The code couldn't be made")}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button
          color="inherit"
          disabled={isLoading}
          onClick={onClose}
        >
          Cancel
        </Button>
        <LoadingButton
          type="submit"
          variant="contained"
          loading={isLoading}
        >
          Make code
        </LoadingButton>
      </DialogActions>
    </Dialog>
  );
}
