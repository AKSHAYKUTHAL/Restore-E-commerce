import { UploadFile } from "@mui/icons-material";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Skeleton,
  Typography,
  useMediaQuery,
  type Theme,
} from "@mui/material";
import { format } from "date-fns";
import { useMemo, useRef, useState, type ChangeEvent } from "react";
import type { AdminStockReason } from "../../../app/models/admin";
import LoadError from "../../../app/shared/components/LoadError";
import { decodeText, parseCsv } from "../../../lib/csv";
import { countProducts, describeSaved } from "../../../lib/productChanges";
import { reviewSheet } from "../../../lib/productSheet";
import { withReason } from "../../../lib/stockReasons";
import { useFetchAllProductsQuery } from "../adminApi";
import { allProducts, deletedProducts } from "./allProducts";
import ReasonSelect from "./ReasonSelect";
import ReviewList from "./ReviewList";
import { useBrokenPhotos } from "./useBrokenPhotos";
import { useSaveChanges } from "./useSaveChanges";

type Props = {
  onClose: () => void;
};

type ChosenFile = {
  name: string;
  savedAt: number;
  rows?: string[][];
  problem?: string;
};

const always = { refetchOnMountOrArgChange: true };

async function readFile(file: File): Promise<ChosenFile> {
  const { name, lastModified: savedAt } = file;
  try {
    const bytes = await file.arrayBuffer();
    const [first, second] = new Uint8Array(bytes);
    // Excel's own files are zip files, which start with "PK"
    if (first === 0x50 && second === 0x4b)
      return {
        name,
        savedAt,
        problem:
          "This is an Excel workbook. In Excel, choose Save As and then CSV UTF-8, and choose that file here.",
      };
    return { name, savedAt, rows: parseCsv(decodeText(bytes)) };
  } catch {
    return {
      name,
      savedAt,
      problem:
        "This file can't be read. If it is open in Excel, close it there first.",
    };
  }
}

export default function ImportDialog({ onClose }: Props) {
  const [file, setFile] = useState<ChosenFile>();
  const [reason, setReason] = useState<AdminStockReason>("Import");
  const input = useRef<HTMLInputElement>(null);
  const available = useFetchAllProductsQuery(allProducts, always);
  const deleted = useFetchAllProductsQuery(deletedProducts, always);
  const { save, isSaving } = useSaveChanges();
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down("sm"));

  const isFetching = available.isFetching || deleted.isFetching;
  const isError = available.isError || deleted.isError;

  const result = useMemo(
    () =>
      file?.rows && available.data && deleted.data
        ? reviewSheet(file.rows, [...available.data, ...deleted.data])
        : undefined,
    [file, available.data, deleted.data],
  );
  const problem =
    file?.problem ??
    (result && "problem" in result ? result.problem : undefined);
  const readable = result && "reviews" in result ? result.reviews : [];
  const { isChecking, broken } = useBrokenPhotos(
    readable.flatMap((x) => x.change?.photos ?? []),
  );
  const reviews = readable.map((review) => {
    const missing = review.change?.photos?.filter((x) => broken.includes(x));
    return missing?.length
      ? {
          ...review,
          errors: missing.map((x) => `This photo doesn't load: ${x}`),
          change: undefined,
        }
      : review;
  });
  const changes = reviews.flatMap((x) => x.change ?? []);
  const wrongRows = reviews.filter((x) => x.errors.length > 0).length;
  const unchanged = reviews.length - changes.length - wrongRows;
  const added = changes.filter((x) => x.id === undefined).length;
  const changed = changes.length - added;
  const canSave = changes.length > 0 && wrongRows === 0 && !isChecking;

  const handleChoose = async (event: ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0];
    if (!chosen) return;
    const content = await readFile(chosen);
    setFile(content);
    // Otherwise choosing the same file again, after correcting it, does nothing
    if (input.current) input.current.value = "";
  };

  const handleSave = async () => {
    const isSaved = await save(
      withReason(changes, reason),
      describeSaved(changes.length),
    );
    if (isSaved) onClose();
  };

  const renderSummary = () => {
    if (wrongRows > 0)
      return (
        <Typography
          color="error"
          role="alert"
          sx={{ mb: 1.5 }}
        >
          {wrongRows === 1 ? "1 row has" : `${wrongRows} rows have`} a problem.
          Correct your file and choose it again. Nothing is saved until every
          row is right.
        </Typography>
      );

    if (changes.length === 0)
      return (
        <>
          <Typography sx={{ mb: 1 }}>
            There is nothing to change: this file is the same as your shop.
          </Typography>
          <Typography color="text.secondary">
            Did you save the file after changing it? It was last saved on{" "}
            {format(file?.savedAt ?? 0, "d MMM yyyy 'at' HH:mm:ss")}. Save it
            again, and then choose it here.
          </Typography>
        </>
      );

    return (
      <Typography sx={{ mb: 1.5 }}>
        {[
          added > 0 && `${countProducts(added)} will be added`,
          changed > 0 && `${countProducts(changed)} will change`,
          unchanged > 0 && `${countProducts(unchanged)} will stay the same`,
        ]
          .filter(Boolean)
          .join(", ")}
        .
      </Typography>
    );
  };

  const renderResult = () => {
    if (isError && !isFetching)
      return (
        <LoadError
          message="Your products didn't load"
          onRetry={() => {
            available.refetch();
            deleted.refetch();
          }}
        />
      );

    if (problem)
      return (
        <Typography
          color="error"
          role="alert"
        >
          {problem}
        </Typography>
      );

    if (!result)
      return (
        <Skeleton
          variant="rounded"
          height={120}
        />
      );

    return (
      <>
        {renderSummary()}
        {(wrongRows > 0 || changes.length > 0) && (
          <ReviewList reviews={reviews} />
        )}
        {canSave && changes.some((x) => x.id !== undefined && x.quantityInStock !== undefined) && (
          <ReasonSelect
            fullWidth
            fallback="Import"
            value={reason}
            onReasonChange={setReason}
            sx={{ mt: 2.5 }}
          />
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
      aria-labelledby="import-title"
      slotProps={{ paper: { sx: { borderRadius: isPhone ? 0 : 3, p: 1 } } }}
    >
      <DialogTitle
        id="import-title"
        variant="h5"
      >
        Import products
      </DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ mb: 2 }}>
          Export your products, change the file in Excel, and choose it here.
          To add new products, add rows without an ID. You see every change
          before it is saved. Use each export once, and make a new one for your
          next changes.
        </DialogContentText>
        <Button
          variant="outlined"
          color="inherit"
          startIcon={<UploadFile />}
          disabled={isSaving}
          onClick={() => input.current?.click()}
          sx={{ mb: 2 }}
        >
          {file ? "Choose another file" : "Choose a file"}
        </Button>
        <input
          ref={input}
          type="file"
          accept=".csv,.tsv,.txt,.xlsx"
          aria-label="Products file"
          hidden
          onChange={handleChoose}
        />
        {file && (
          <>
            <Typography
              color="text.secondary"
              sx={{ mb: 1.5, overflowWrap: "anywhere" }}
            >
              {file.name}
            </Typography>
            {renderResult()}
          </>
        )}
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
              : isChecking
                ? "Checking photos…"
                : "Save"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
