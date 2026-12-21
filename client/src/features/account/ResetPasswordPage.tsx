import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircleOutline } from "@mui/icons-material";
import { Alert, Box, Button, Typography } from "@mui/material";
import { useForm, useWatch } from "react-hook-form";
import { Link, useSearchParams } from "react-router-dom";
import PasswordField from "../../app/shared/components/PasswordField";
import { getErrorMessage } from "../../lib/getErrorMessage";
import {
  resetSchema,
  type ResetSchema,
} from "../../lib/schemas/accountSchemas";
import { useResetPasswordMutation } from "./accountApi";
import { AccountCard } from "./ForgotPasswordPage";
import PasswordRules from "./PasswordRules";

/** Where the link in the email leads. */
export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const email = params.get("email") ?? "";
  const token = params.get("token") ?? "";
  const [resetPassword, { isLoading, isSuccess, error }] =
    useResetPasswordMutation();
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetSchema>({
    mode: "onTouched",
    resolver: zodResolver(resetSchema),
    defaultValues: { newPassword: "" },
  });
  const newPassword = useWatch({ control, name: "newPassword" });

  if (!email || !token)
    return (
      <AccountCard>
        <Typography
          variant="h4"
          component="h1"
        >
          This link isn't complete
        </Typography>
        <Typography sx={{ mt: 1.5 }}>
          Open the link in the email again, or ask for a new one.
        </Typography>
        <Button
          component={Link}
          to="/forgot-password"
          variant="contained"
          sx={{ mt: 3 }}
        >
          Ask for a new link
        </Button>
      </AccountCard>
    );

  if (isSuccess)
    return (
      <AccountCard>
        <CheckCircleOutline sx={{ fontSize: 44, color: "success.main" }} />
        <Typography
          variant="h4"
          component="h1"
          sx={{ mt: 1 }}
        >
          Your password is changed
        </Typography>
        <Typography sx={{ mt: 1.5 }}>
          You can now sign in with your new password.
        </Typography>
        <Button
          component={Link}
          to="/login"
          variant="contained"
          size="large"
          sx={{ mt: 3 }}
        >
          Sign in
        </Button>
      </AccountCard>
    );

  return (
    <AccountCard>
      <Typography
        variant="h4"
        component="h1"
      >
        Choose a new password
      </Typography>
      <Typography
        color="text.secondary"
        sx={{ mt: 1, mb: 3, overflowWrap: "anywhere" }}
      >
        For {email}
      </Typography>
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit(
          (data) => void resetPassword({ ...data, email, token }),
        )}
        sx={{ display: "grid", gap: 2.5 }}
      >
        {error && !isLoading && (
          <Alert
            severity="error"
            action={
              <Button
                component={Link}
                to="/forgot-password"
                color="inherit"
                size="small"
              >
                New link
              </Button>
            }
          >
            {getErrorMessage(error, "That didn't work. Please try again.")}
          </Alert>
        )}
        {/* Tells password managers which account this is about */}
        <input
          hidden
          readOnly
          autoComplete="username"
          value={email}
        />
        <PasswordField
          autoFocus
          label="New password"
          autoComplete="new-password"
          {...register("newPassword")}
          error={!!errors.newPassword}
          helperText={errors.newPassword?.message}
        />
        <PasswordRules password={newPassword} />
        <Button
          type="submit"
          variant="contained"
          size="large"
          loading={isLoading}
        >
          Save new password
        </Button>
      </Box>
    </AccountCard>
  );
}
