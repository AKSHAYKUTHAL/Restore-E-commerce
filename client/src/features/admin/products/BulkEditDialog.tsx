import {
  AttachMoney,
  BookmarkBorder,
  CategoryOutlined,
  Check,
  Inventory2Outlined,
  LocalOfferOutlined,
  NotificationsNone,
  ReceiptLongOutlined,
  VisibilityOutlined,
  type SvgIconComponent,
} from "@mui/icons-material";
import {
  Autocomplete,
  Box,
  Button,
  ButtonBase,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Skeleton,
  TextField,
  Typography,
  useMediaQuery,
  type Theme,
} from "@mui/material";
import { Fragment, useState } from "react";
import type { AdminStockReason } from "../../../app/models/admin";
import LoadError from "../../../app/shared/components/LoadError";
import {
  applyEdit,
  checkAmount,
  needsAmount,
  noEdit,
  type AmountAction,
  type BulkEdit,
} from "../../../lib/bulkEdit";
import {
  countProducts,
  createNameFinder,
  describeSaved,
  reviewProduct,
} from "../../../lib/productChanges";
import { LOW_STOCK } from "../../../lib/stock";
import { withReason } from "../../../lib/stockReasons";
import {
  useFetchAllProductsQuery,
  useFetchProductFiltersQuery,
} from "../adminApi";
import { allProducts } from "./allProducts";
import ReasonSelect from "./ReasonSelect";
import ReviewList from "./ReviewList";
import { useSaveChanges } from "./useSaveChanges";

type Props = {
  ids: number[];
  onSaved: () => void;
  onClose: () => void;
};

type AmountField = "price" | "sale" | "costPrice" | "stock" | "lowStockLevel";
type ActionOption = { value: AmountAction; label: string };

const moneyActions: ActionOption[] = [
  { value: "set", label: "Set to $" },
  { value: "upPercent", label: "Increase by %" },
  { value: "downPercent", label: "Decrease by %" },
  { value: "up", label: "Increase by $" },
  { value: "down", label: "Decrease by $" },
];

const saleActions: ActionOption[] = [
  { value: "downPercent", label: "% off the price" },
  { value: "down", label: "$ off the price" },
  { value: "set", label: "Set to $" },
  { value: "clear", label: "End the sale" },
];

const stockActions: ActionOption[] = [
  { value: "set", label: "Set to" },
  { value: "up", label: "Add" },
  { value: "down", label: "Subtract" },
];

const levelActions: ActionOption[] = [
  { value: "set", label: "Set to" },
  { value: "clear", label: `Back to the usual ${LOW_STOCK}` },
];

const wholeNumbers: AmountField[] = ["stock", "lowStockLevel"];

const amountFields: {
  key: AmountField;
  label: string;
  actions: ActionOption[];
}[] = [
  { key: "price", label: "Price", actions: moneyActions },
  { key: "sale", label: "Sale", actions: saleActions },
  { key: "costPrice", label: "Cost price", actions: moneyActions },
  { key: "stock", label: "Stock", actions: stockActions },
  { key: "lowStockLevel", label: "Low-stock level", actions: levelActions },
];

type FieldKey = Exclude<keyof BulkEdit, "publishAt">;

const fieldChoices: { key: FieldKey; label: string; icon: SvgIconComponent }[] =
  [
    { key: "price", label: "Price", icon: AttachMoney },
    { key: "sale", label: "Sale", icon: LocalOfferOutlined },
    { key: "costPrice", label: "Cost price", icon: ReceiptLongOutlined },
    { key: "stock", label: "Stock", icon: Inventory2Outlined },
    { key: "lowStockLevel", label: "Low-stock level", icon: NotificationsNone },
    { key: "brand", label: "Brand", icon: BookmarkBorder },
    { key: "type", label: "Type", icon: CategoryOutlined },
    { key: "status", label: "Visibility", icon: VisibilityOutlined },
  ];

// What a field starts with once it is chosen
const firstEdit: BulkEdit = {
  ...noEdit,
  price: { action: "upPercent", amount: "" },
  sale: { action: "downPercent", amount: "", start: "", end: "" },
  costPrice: { action: "set", amount: "" },
  stock: { action: "up", amount: "" },
  lowStockLevel: { action: "set", amount: "" },
  status: "Live",
};

export default function BulkEditDialog({ ids, onSaved, onClose }: Props) {
  const [edit, setEdit] = useState<BulkEdit>(noEdit);
  const [shown, setShown] = useState<FieldKey[]>([]);
  const [reason, setReason] = useState<AdminStockReason>("Changed");
  const { data, isFetching, isError, refetch } = useFetchAllProductsQuery(
    allProducts,
    { refetchOnMountOrArgChange: true },
  );
  const { data: filters } = useFetchProductFiltersQuery();
  const { save, isSaving } = useSaveChanges();
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down("sm"));

  // What is taken away again must not be saved, so it starts over
  const toggle = (key: FieldKey) => {
    const isShown = shown.includes(key);
    setShown(isShown ? shown.filter((x) => x !== key) : [...shown, key]);
    setEdit({ ...edit, [key]: (isShown ? noEdit : firstEdit)[key] });
  };

  const checkField = (key: AmountField) =>
    checkAmount(edit[key], wholeNumbers.includes(key));

  const products = data?.filter((x) => ids.includes(x.id)) ?? [];
  const findName = createNameFinder(data ?? []);
  const reviews = products.map((product) =>
    reviewProduct(product, applyEdit(product, edit), findName),
  );
  const changes = reviews.flatMap((x) => x.change ?? []);
  const problems = reviews.filter((x) => x.errors.length > 0).length;
  const hasWrongAmount = amountFields.some(({ key }) => checkField(key));

  const canSave = changes.length > 0 && problems === 0 && !hasWrongAmount;

  // A cost that isn't known can't go up or down
  const withoutCost = ["keep", "set"].includes(edit.costPrice.action)
    ? 0
    : products.filter((x) => x.costPrice === null).length;

  const handleSave = async () => {
    const isSaved = await save(
      withReason(changes, reason),
      describeSaved(changes.length),
    );
    if (isSaved) onSaved();
  };

  const renderAmount = ({ key, label, actions }: (typeof amountFields)[0]) => {
    const { action, amount } = edit[key];
    const problem = checkField(key);

    return (
      <Box
        key={key}
        sx={{ display: "flex", gap: 1.5 }}
      >
        <TextField
          select
          label={label}
          value={action}
          onChange={(e) =>
            setEdit({
              ...edit,
              [key]: { ...edit[key], action: e.target.value as AmountAction },
            })
          }
          sx={{ flex: "1 1 0" }}
        >
          {actions.map((x) => (
            <MenuItem
              key={x.value}
              value={x.value}
            >
              {x.label}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label="Amount"
          value={amount}
          disabled={!needsAmount(action)}
          onChange={(e) =>
            setEdit({ ...edit, [key]: { ...edit[key], amount: e.target.value } })
          }
          error={!!problem}
          helperText={problem}
          slotProps={{
            htmlInput: {
              "aria-label": `${label} amount`,
              inputMode: wholeNumbers.includes(key) ? "numeric" : "decimal",
            },
          }}
          sx={{ flex: "1 1 0" }}
        />
      </Box>
    );
  };

  const renderName = (
    key: "brand" | "type",
    label: string,
    items: string[] = [],
  ) => (
    <Autocomplete
      freeSolo
      options={items}
      inputValue={edit[key]}
      onInputChange={(_, value) => setEdit({ ...edit, [key]: value })}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          placeholder="Choose one, or type a new one"
          slotProps={{
            inputLabel: { ...params.InputLabelProps, shrink: true },
          }}
        />
      )}
      sx={{ flex: "1 1 0" }}
    />
  );

  const renderDate = (
    label: string,
    value: string,
    onChange: (value: string) => void,
    helperText?: string,
  ) => (
    <TextField
      type="datetime-local"
      label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      helperText={helperText}
      slotProps={{ inputLabel: { shrink: true } }}
      sx={{ flex: "1 1 0" }}
    />
  );

  const renderField = (key: keyof BulkEdit) => {
    const amountField = amountFields.find((x) => x.key === key);

    if (key === "brand") return renderName("brand", "Brand", filters?.brands);
    if (key === "type") return renderName("type", "Type", filters?.types);
    if (key === "status")
      return (
        <Box sx={{ display: "flex", gap: 1.5 }}>
          <TextField
            select
            label="Status"
            value={edit.status}
            onChange={(e) => setEdit({ ...edit, status: e.target.value })}
            sx={{ flex: "1 1 0" }}
          >
            <MenuItem value="Live">In the shop</MenuItem>
            <MenuItem value="Draft">Draft</MenuItem>
            <MenuItem value="Scheduled">In the shop from a date</MenuItem>
          </TextField>
          {edit.status === "Scheduled" &&
            renderDate("Goes into the shop", edit.publishAt, (publishAt) =>
              setEdit({ ...edit, publishAt }),
            )}
        </Box>
      );

    return (
      <>
        {amountField && renderAmount(amountField)}
        {key === "sale" && needsAmount(edit.sale.action) && (
          <Box sx={{ display: "flex", gap: 1.5 }}>
            {renderDate(
              "Sale starts",
              edit.sale.start,
              (start) => setEdit({ ...edit, sale: { ...edit.sale, start } }),
              "Empty means at once.",
            )}
            {renderDate(
              "Sale ends",
              edit.sale.end,
              (end) => setEdit({ ...edit, sale: { ...edit.sale, end } }),
              "Empty means until you end it.",
            )}
          </Box>
        )}
        {key === "stock" && (
          <ReasonSelect
            value={reason}
            onReasonChange={setReason}
          />
        )}
      </>
    );
  };

  const renderReview = () => {
    if (isError && !isFetching)
      return (
        <LoadError
          message="Your products didn't load"
          onRetry={refetch}
        />
      );

    if (!data)
      return (
        <Skeleton
          variant="rounded"
          height={120}
        />
      );

    return (
      <>
        {withoutCost > 0 && (
          <Typography
            color="text.secondary"
            sx={{ mb: 1.5 }}
          >
            {countProducts(withoutCost)} without a cost price will stay that
            way.
          </Typography>
        )}
        {problems > 0 && (
          <Typography
            color="error"
            role="alert"
            sx={{ mb: 1.5 }}
          >
            This isn't possible for {countProducts(problems)}. Nothing is saved
            until every product is right.
          </Typography>
        )}
        {changes.length > 0 || problems > 0 ? (
          <ReviewList reviews={reviews} />
        ) : (
          <Typography color="text.secondary">
            Fill in what to change, and you'll see the new values here.
          </Typography>
        )}
      </>
    );
  };

  return (
    <Dialog
      open
      onClose={isSaving ? undefined : onClose}
      fullWidth
      maxWidth="sm"
      fullScreen={isPhone}
      aria-labelledby="bulk-title"
      slotProps={{ paper: { sx: { borderRadius: isPhone ? 0 : 3, p: 1 } } }}
    >
      <DialogTitle
        id="bulk-title"
        variant="h5"
      >
        Change {countProducts(data ? products.length : ids.length)}
      </DialogTitle>
      <DialogContent>
        <Typography
          id="bulk-fields"
          sx={{ mb: 1, fontWeight: 600 }}
        >
          What do you want to change?
        </Typography>
        <Box
          role="group"
          aria-labelledby="bulk-fields"
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "repeat(2, minmax(0, 1fr))",
              sm: "repeat(4, minmax(0, 1fr))",
            },
            gap: 1,
          }}
        >
          {fieldChoices.map(({ key, label, icon: Icon }) => {
            const isShown = shown.includes(key);
            return (
              <ButtonBase
                key={key}
                aria-pressed={isShown}
                onClick={() => toggle(key)}
                sx={{
                  justifyContent: "flex-start",
                  gap: 1,
                  px: 1.25,
                  py: 1.1,
                  borderRadius: "10px",
                  border: 1,
                  borderColor: isShown ? "text.primary" : "divider",
                  bgcolor: isShown ? "action.selected" : undefined,
                  font: "inherit",
                  fontSize: ".92rem",
                  fontWeight: 600,
                  textAlign: "left",
                  "& svg": {
                    fontSize: 19,
                    color: isShown ? "text.primary" : "text.secondary",
                  },
                  "&:hover": { bgcolor: "action.hover" },
                }}
              >
                {isShown ? <Check /> : <Icon />}
                {label}
              </ButtonBase>
            );
          })}
        </Box>
        <Box sx={{ display: "grid", gap: 2, my: 3 }}>
          {fieldChoices.map(
            ({ key }) =>
              shown.includes(key) && (
                <Fragment key={key}>{renderField(key)}</Fragment>
              ),
          )}
        </Box>
        {renderReview()}
      </DialogContent>
      <DialogActions>
        <Button
          color="inherit"
          disabled={isSaving}
          onClick={onClose}
        >
          Cancel
        </Button>
        <Button
          variant="contained"
          disabled={isSaving || isFetching || !canSave}
          onClick={handleSave}
        >
          {isSaving
            ? "Saving…"
            : canSave
              ? `Save ${countProducts(changes.length)}`
              : "Save"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
