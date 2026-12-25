import {
  CheckCircleOutline,
  CurrencyExchange,
  DoNotDisturbOnOutlined,
  Storefront,
} from "@mui/icons-material";
import { LoadingButton } from "@mui/lab";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Paper,
  Skeleton,
  TextField,
  Typography,
} from "@mui/material";
import { Fragment, useState } from "react";
import { Link } from "react-router-dom";
import {
  returnReasons,
  type AdminReturn,
  type ReturnView,
} from "../../../app/models/returns";
import AppPagination from "../../../app/shared/components/AppPagination";
import LoadError from "../../../app/shared/components/LoadError";
import ProductPhoto from "../../../app/shared/components/ProductPhoto";
import { showDay } from "../../../lib/dates";
import { getErrorMessage } from "../../../lib/getErrorMessage";
import { useUrlFilters } from "../../../lib/hooks/useUrlFilters";
import { currencyFormat } from "../../../lib/util";
import ReturnStatusChip from "../../returns/ReturnStatusChip";
import {
  useApproveReturnMutation,
  useFetchAdminReturnsQuery,
  useRefundReturnMutation,
  useRejectReturnMutation,
} from "../../returns/returnsApi";
import ListToolbar from "../components/ListToolbar";
import PageHeader from "../components/PageHeader";
import ViewTabs from "../components/ViewTabs";

const defaults = { search: "", view: "" };

const isView = (value: string): value is ReturnView =>
  ["", "Requested", "Approved", "Done"].includes(value);

/** Customers' requests to send items back: approve, refuse, and refund them. */
export default function AdminReturnsPage() {
  const { filters, pageNumber, setFilters, setPageNumber, reset } =
    useUrlFilters(defaults);
  const view = isView(filters.view) ? filters.view : "";
  const { data, currentData, isLoading, isError, refetch } =
    useFetchAdminReturnsQuery({
      searchTerm: filters.search,
      view,
      pageNumber,
    });
  const [refunding, setRefunding] = useState<AdminReturn | null>(null);

  const renderList = () => {
    if (isLoading)
      return [1, 2, 3].map((x) => (
        <Skeleton
          key={x}
          variant="rounded"
          height={140}
          sx={{ m: 2 }}
        />
      ));

    if (isError || !data)
      return (
        <Box sx={{ p: 3 }}>
          <LoadError
            message="The returns couldn't be loaded"
            onRetry={refetch}
          />
        </Box>
      );

    if (data.items.length === 0)
      return (
        <Box sx={{ px: 3, pt: 1, pb: 4 }}>
          <Typography variant="h5">
            {data.counts.all === 0 ? "No returns yet" : "Nothing here"}
          </Typography>
          {data.counts.all > 0 && (
            <Button
              variant="outlined"
              color="inherit"
              onClick={reset}
              sx={{ mt: 2 }}
            >
              Show all returns
            </Button>
          )}
        </Box>
      );

    return (
      <Box
        aria-busy={!currentData}
        sx={{ opacity: currentData ? 1 : 0.5, transition: "opacity .2s" }}
      >
        {data.items.map((item, i) => (
          <Fragment key={item.return.id}>
            {i > 0 && <Divider />}
            <ReturnRow
              item={item}
              onRefund={() => setRefunding(item)}
            />
          </Fragment>
        ))}
        <Box sx={{ display: "flow-root", px: { xs: 2, sm: 3 } }}>
          <AppPagination
            metadata={data.pagination}
            onPageChange={setPageNumber}
          />
        </Box>
      </Box>
    );
  };

  return (
    <>
      <PageHeader
        title="Returns"
        description="Decide on requests, then refund the items once they're back."
      />
      <Paper
        elevation={0}
        sx={{ borderRadius: 3, overflow: "clip" }}
      >
        <ViewTabs
          label="Returns"
          value={view}
          options={[
            { value: "", label: "All", count: data?.counts.all },
            {
              value: "Requested",
              label: "To decide",
              count: data?.counts.requested,
            },
            {
              value: "Approved",
              label: "Waiting for the parcel",
              count: data?.counts.approved,
            },
            { value: "Done", label: "Done", count: data?.counts.done },
          ]}
          onChange={(value) => setFilters({ view: value })}
        />
        <ListToolbar
          searchLabel="Search by order number or customer"
          search={filters.search}
          onSearch={(search) => setFilters({ search })}
          filters={[]}
          onFilter={setFilters}
        />
        {renderList()}
      </Paper>

      {refunding && (
        <RefundReturnDialog
          item={refunding}
          onClose={() => setRefunding(null)}
        />
      )}
    </>
  );
}

function ReturnRow({
  item,
  onRefund,
}: {
  item: AdminReturn;
  onRefund: () => void;
}) {
  const request = item.return;
  const [deciding, setDeciding] = useState<"approve" | "reject" | null>(null);
  const [answer, setAnswer] = useState("");
  const [approve, approveState] = useApproveReturnMutation();
  const [reject, rejectState] = useRejectReturnMutation();
  const state = deciding === "reject" ? rejectState : approveState;
  const isOpen =
    request.status === "Requested" || request.status === "Approved";
  const reason =
    returnReasons.find((x) => x.value === request.reason)?.label ??
    request.reason;

  const send = async () => {
    try {
      const save = deciding === "reject" ? reject : approve;
      await save({ id: request.id, answer: answer.trim() }).unwrap();
      setDeciding(null);
      setAnswer("");
    } catch {
      // Shown under the field
    }
  };

  return (
    <Box
      component="article"
      sx={{ px: { xs: 2, sm: 3 }, py: 2.5 }}
    >
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 1,
        }}
      >
        <Typography
          component={Link}
          to={`/admin/orders/${request.orderId}`}
          sx={{
            fontWeight: 700,
            color: "text.primary",
            textDecoration: "none",
            "&:hover": { textDecoration: "underline" },
          }}
        >
          Order #{request.orderId}
        </Typography>
        <ReturnStatusChip
          status={request.status}
          forAdmin
        />
      </Box>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ mt: 0.25, overflowWrap: "anywhere" }}
      >
        {item.customerName} ({item.buyerEmail}), asked{" "}
        {showDay(request.createdAt)}
      </Typography>

      <Box
        component="ul"
        sx={{ listStyle: "none", p: 0, my: 1.5, display: "grid", gap: 1 }}
      >
        {request.items.map((line) => (
          <Box
            component="li"
            key={line.orderItemId}
            sx={{ display: "flex", alignItems: "center", gap: 1.5 }}
          >
            <ProductPhoto
              src={line.pictureUrl}
              size={48}
            />
            <Typography sx={{ flexGrow: 1 }}>
              {line.name}
              {line.quantity > 1 && ` × ${line.quantity}`}
            </Typography>
            <Typography
              color="text.secondary"
              sx={{ whiteSpace: "nowrap" }}
            >
              {currencyFormat(line.price * line.quantity)}
            </Typography>
          </Box>
        ))}
      </Box>

      <Typography sx={{ maxWidth: "80ch", overflowWrap: "anywhere" }}>
        <strong>{reason}</strong>
        {request.note && `: “${request.note}”`}
      </Typography>
      {request.status !== "Rejected" && (
        <Typography
          variant="body2"
          sx={{ mt: 0.5 }}
        >
          {request.status === "Refunded"
            ? `Refunded ${currencyFormat(request.refund)}${request.refundedAt ? ` on ${showDay(request.refundedAt)}` : ""}${request.stockReturned ? ", items put back in stock" : ""}`
            : `Refund will be ${currencyFormat(request.refund)}, of the order's ${currencyFormat(item.orderTotal)}`}
        </Typography>
      )}

      {request.answer && (
        <Box
          sx={{
            mt: 1.5,
            p: 1.5,
            borderRadius: 2,
            bgcolor: "action.hover",
            maxWidth: "80ch",
          }}
        >
          <Typography
            variant="body2"
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 0.75,
              fontWeight: 700,
            }}
          >
            <Storefront sx={{ fontSize: 18 }} />
            You told them
            {request.decidedAt && `, ${showDay(request.decidedAt)}`}
          </Typography>
          <Typography
            variant="body2"
            sx={{ mt: 0.5, whiteSpace: "pre-line", overflowWrap: "anywhere" }}
          >
            {request.answer}
          </Typography>
        </Box>
      )}

      {deciding && (
        <Box sx={{ mt: 1.5, maxWidth: "80ch" }}>
          <TextField
            label={
              deciding === "reject"
                ? "Why can't you accept it?"
                : "Anything they should know (optional)"
            }
            placeholder={
              deciding === "reject"
                ? "For example: it has been used on the slopes"
                : "For example: use the label in the box"
            }
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            fullWidth
            multiline
            minRows={2}
            autoFocus
            helperText="The customer gets this by email."
            slotProps={{ htmlInput: { maxLength: 1000 } }}
          />
          {state.error && (
            <Alert
              severity="error"
              sx={{ mt: 1 }}
            >
              {getErrorMessage(
                state.error,
                "That didn't work. Please try again",
              )}
            </Alert>
          )}
          <Box sx={{ display: "flex", gap: 1, mt: 1 }}>
            <LoadingButton
              variant="contained"
              color={deciding === "reject" ? "error" : "primary"}
              loading={state.isLoading}
              disabled={deciding === "reject" && !answer.trim()}
              onClick={send}
            >
              {deciding === "reject" ? "Refuse return" : "Approve return"}
            </LoadingButton>
            <Button
              color="inherit"
              onClick={() => {
                setDeciding(null);
                setAnswer("");
              }}
            >
              Cancel
            </Button>
          </Box>
        </Box>
      )}

      {isOpen && !deciding && (
        <Box
          sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mt: 1, ml: -1 }}
        >
          {request.status === "Requested" && (
            <Button
              startIcon={<CheckCircleOutline />}
              onClick={() => setDeciding("approve")}
            >
              Approve
            </Button>
          )}
          <Button
            startIcon={<CurrencyExchange />}
            onClick={onRefund}
          >
            {request.status === "Approved"
              ? "Items are back: refund"
              : "Refund now"}
          </Button>
          <Button
            color="error"
            startIcon={<DoNotDisturbOnOutlined />}
            onClick={() => setDeciding("reject")}
          >
            Refuse
          </Button>
        </Box>
      )}
    </Box>
  );
}

function RefundReturnDialog({
  item,
  onClose,
}: {
  item: AdminReturn;
  onClose: () => void;
}) {
  const request = item.return;
  // Items that are sent back can usually be sold again. Damaged ones can't
  const [returnStock, setReturnStock] = useState(request.reason !== "Damaged");
  const [refund, { isLoading, error }] = useRefundReturnMutation();

  const confirm = async () => {
    try {
      await refund({ id: request.id, returnStock }).unwrap();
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
    >
      <DialogTitle>Refund {currencyFormat(request.refund)}?</DialogTitle>
      <DialogContent>
        <Typography>
          Stripe gives {currencyFormat(request.refund)} back to{" "}
          {item.customerName}'s card, for the items of order #{request.orderId}.
          This can't be undone.
        </Typography>
        {request.status === "Requested" && (
          <Typography
            color="text.secondary"
            sx={{ mt: 1 }}
          >
            You haven't approved this return, so they don't need to send
            anything back.
          </Typography>
        )}
        <FormControlLabel
          sx={{ mt: 2 }}
          control={
            <Checkbox
              checked={returnStock}
              onChange={(e) => setReturnStock(e.target.checked)}
            />
          }
          label="Put the items back in stock"
        />
        {error && (
          <Alert
            severity="error"
            sx={{ mt: 1 }}
          >
            {getErrorMessage(
              error,
              "The refund didn't go through. Trying again is safe.",
            )}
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
          variant="contained"
          loading={isLoading}
          onClick={confirm}
        >
          Refund {currencyFormat(request.refund)}
        </LoadingButton>
      </DialogActions>
    </Dialog>
  );
}
