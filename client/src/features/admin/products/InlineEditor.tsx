import { Check, Close, Edit } from "@mui/icons-material";
import {
  Box,
  ButtonBase,
  IconButton,
  InputAdornment,
  TextField,
} from "@mui/material";
import { useState, type FormEvent, type ReactNode } from "react";
import type { z } from "zod";

type Props<Value> = {
  // What is edited, such as "price of Green Hat"
  label: string;
  // What the field starts with
  text: string;
  schema: z.ZodType<Value, string>;
  // Also gets the text the field started with, and the form with any extra fields.
  // Rejects when saving failed, after which the field stays open
  onSave: (
    value: Value,
    startText: string,
    form: FormData,
  ) => Promise<unknown>;
  inDollars?: boolean;
  // More fields, below this one
  extra?: ReactNode;
  // How the value looks while it isn't edited
  children: ReactNode;
};

/** A value in a list, which turns into a small form when clicked. */
export default function InlineEditor<Value>({
  label,
  text,
  schema,
  onSave,
  inDollars = false,
  extra,
  children,
}: Props<Value>) {
  const [draft, setDraft] = useState<{ text: string; start: string }>();
  const [isSaving, setIsSaving] = useState(false);

  if (!draft)
    return (
      <ButtonBase
        aria-label={`Change ${label}, now ${text || "not set"}`}
        onClick={() => setDraft({ text, start: text })}
        sx={{
          gap: 1,
          px: 1,
          py: 0.75,
          mx: -1,
          borderRadius: 2,
          font: "inherit",
          "& svg": { fontSize: 16, color: "text.secondary" },
          // With a mouse, the pencil only shows for the row that is pointed at
          "@media (hover: hover)": {
            "& svg": { opacity: 0, transition: "opacity .15s" },
            "tr:hover & svg, li:hover & svg, &:focus-visible svg": {
              opacity: 1,
            },
          },
          "&:hover": { bgcolor: "action.hover" },
        }}
      >
        {children}
        <Edit />
      </ButtonBase>
    );

  const result = schema.safeParse(draft.text);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!result.success || isSaving) return;
    if (draft.text.trim() === draft.start) return setDraft(undefined);

    const form = new FormData(event.currentTarget);
    setIsSaving(true);
    try {
      await onSave(result.data, draft.start, form);
      setDraft(undefined);
    } catch {
      // The API's message is already shown, and what was typed stays for another try
    }
    setIsSaving(false);
  };

  return (
    <Box
      component="form"
      noValidate
      onSubmit={handleSubmit}
      onKeyDown={(e) => e.key === "Escape" && setDraft(undefined)}
      sx={{ display: "inline-block" }}
    >
      <Box sx={{ display: "flex", alignItems: "flex-start" }}>
        <TextField
          size="small"
          autoFocus
          value={draft.text}
          onChange={(e) => setDraft({ ...draft, text: e.target.value })}
          onFocus={(e) => e.target.select()}
          error={!result.success}
          helperText={result.error?.issues[0].message}
          slotProps={{
            htmlInput: {
              "aria-label": label,
              inputMode: inDollars ? "decimal" : "numeric",
            },
            input: inDollars
              ? {
                  startAdornment: (
                    <InputAdornment position="start">$</InputAdornment>
                  ),
                }
              : undefined,
            formHelperText: { sx: { mx: 0.5 } },
          }}
          sx={{ width: inDollars ? 124 : 92 }}
        />
        <IconButton
          type="submit"
          aria-label={`Save ${label}`}
          color="success"
          disabled={!result.success || isSaving}
        >
          <Check />
        </IconButton>
        <IconButton
          aria-label="Cancel"
          onClick={() => setDraft(undefined)}
          sx={{ ml: -0.5 }}
        >
          <Close />
        </IconButton>
      </Box>
      {extra}
    </Box>
  );
}
