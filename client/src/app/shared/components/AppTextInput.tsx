import { TextField, type TextFieldProps } from "@mui/material";
import {
  useController,
  type FieldPath,
  type FieldValues,
  type UseControllerProps,
} from "react-hook-form";

type Props<T extends FieldValues, Output> = {
  label: string;
} & UseControllerProps<T, FieldPath<T>, Output> &
  TextFieldProps;

export default function AppTextInput<T extends FieldValues, Output>(
  props: Props<T, Output>,
) {
  const { fieldState, field } = useController({ ...props });

  return (
    <TextField
      {...props}
      {...field}
      multiline={props.multiline}
      rows={props.rows}
      type={props.type}
      fullWidth
      value={field.value ?? ""}
      variant="outlined"
      error={!!fieldState.error}
      helperText={fieldState.error?.message ?? props.helperText}
    />
  );
}
