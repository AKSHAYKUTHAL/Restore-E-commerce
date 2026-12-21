import {
  VisibilityOffOutlined,
  VisibilityOutlined,
} from "@mui/icons-material";
import {
  IconButton,
  InputAdornment,
  TextField,
  type TextFieldProps,
} from "@mui/material";
import { useState } from "react";

/** A password, which a button can show. */
export default function PasswordField(props: TextFieldProps) {
  const [isShown, setIsShown] = useState(false);

  return (
    <TextField
      fullWidth
      {...props}
      type={isShown ? "text" : "password"}
      slotProps={{
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                edge="end"
                aria-label={isShown ? "Hide the password" : "Show the password"}
                // Keeps the cursor in the field
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setIsShown(!isShown)}
              >
                {isShown ? <VisibilityOffOutlined /> : <VisibilityOutlined />}
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}
