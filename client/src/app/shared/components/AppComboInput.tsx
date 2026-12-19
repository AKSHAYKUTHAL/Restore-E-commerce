import { Autocomplete, TextField } from "@mui/material";
import {
  useController,
  type FieldPath,
  type FieldValues,
  type UseControllerProps,
} from "react-hook-form";

type Props<T extends FieldValues, Output> = {
  label: string;
  items: string[];
} & UseControllerProps<T, FieldPath<T>, Output>;

/** Choose one of the items, or type a new one. */
export default function AppComboInput<T extends FieldValues, Output>({
  label,
  items,
  ...controller
}: Props<T, Output>) {
  const { fieldState, field } = useController(controller);
  const text: string = field.value ?? "";
  const typed = text.trim().toLowerCase();
  const isNew =
    typed !== "" && !items.some((item) => item.toLowerCase() === typed);

  return (
    <Autocomplete
      freeSolo
      options={items}
      inputValue={text}
      onInputChange={(_, value) => field.onChange(value)}
      // With an existing one filled in, show the others to switch to
      filterOptions={(options) =>
        isNew
          ? options.filter((item) => item.toLowerCase().includes(typed))
          : options
      }
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          inputRef={field.ref}
          onBlur={field.onBlur}
          error={!!fieldState.error}
          helperText={
            fieldState.error?.message ??
            (isNew ? `New ${label.toLowerCase()}` : undefined)
          }
        />
      )}
    />
  );
}
