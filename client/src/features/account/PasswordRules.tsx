import { Check, RadioButtonUnchecked } from "@mui/icons-material";
import { Box } from "@mui/material";
import { passwordRules } from "../../lib/schemas/accountSchemas";

/** What a new password needs, ticked off while typing. */
export default function PasswordRules({ password }: { password: string }) {
  return (
    <Box
      component="ul"
      aria-label="The password needs"
      sx={{
        display: "grid",
        gridTemplateColumns: { sm: "1fr 1fr" },
        gap: "4px 16px",
        listStyle: "none",
        m: 0,
        p: 0,
        fontSize: ".9rem",
      }}
    >
      {passwordRules.map(({ label, test }) => {
        const isDone = test(password);
        return (
          <Box
            key={label}
            component="li"
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              color: isDone ? "success.main" : "text.secondary",
              fontWeight: isDone ? 600 : 400,
              "& svg": { fontSize: 17 },
            }}
          >
            {isDone ? (
              <Check titleAccess="Done:" />
            ) : (
              <RadioButtonUnchecked titleAccess="Still needed:" />
            )}
            {label}
          </Box>
        );
      })}
    </Box>
  );
}
