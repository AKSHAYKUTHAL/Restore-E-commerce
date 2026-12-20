import { Button, Paper, Typography } from "@mui/material";

type Props = {
  count: number;
  // How many match the filters, on all pages together
  total: number;
  isDeletedView: boolean;
  isBusy: boolean;
  onSelectAll: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onRestore: () => void;
  onClear: () => void;
};

/** What can be done with the ticked products. Stays in sight while scrolling. */
export default function SelectionBar({
  count,
  total,
  isDeletedView,
  isBusy,
  onSelectAll,
  onEdit,
  onDelete,
  onRestore,
  onClear,
}: Props) {
  return (
    <Paper
      role="region"
      aria-label="Selected products"
      elevation={8}
      sx={{
        position: "sticky",
        bottom: 16,
        zIndex: 2,
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        columnGap: 1,
        width: "fit-content",
        maxWidth: "100%",
        mx: "auto",
        px: 2,
        py: 1,
        borderRadius: 3,
        "& .MuiButton-root": { px: 1.75 },
      }}
    >
      <Typography
        role="status"
        sx={{ fontWeight: 700, mr: 1 }}
      >
        {count} selected
      </Typography>
      {count < total && (
        <Button
          color="inherit"
          disabled={isBusy}
          onClick={onSelectAll}
        >
          Select all {total}
        </Button>
      )}
      <Button
        color="inherit"
        onClick={onClear}
      >
        Clear
      </Button>
      {isDeletedView ? (
        <Button
          variant="contained"
          disabled={isBusy}
          onClick={onRestore}
        >
          Restore selected
        </Button>
      ) : (
        <>
          <Button
            variant="contained"
            disabled={isBusy}
            onClick={onEdit}
          >
            Change
          </Button>
          <Button
            color="error"
            disabled={isBusy}
            onClick={onDelete}
          >
            Delete selected
          </Button>
        </>
      )}
    </Paper>
  );
}
