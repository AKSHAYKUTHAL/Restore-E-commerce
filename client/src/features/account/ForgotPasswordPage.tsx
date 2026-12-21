import { zodResolver } from "@hookform/resolvers/zod";
import { MarkEmailReadOutlined } from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Link as MuiLink,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../../lib/getErrorMessage";
import {
  forgotSchema,
  type ForgotSchema,
} from "../../lib/schemas/accountSchemas";
import { useForgotPasswordMutation } from "./accountApi";

/** A small card in the middle, for the steps around a password. */
export function AccountCard({ children }: { children: React.ReactNode }) {
  return (
    <Paper
      elevation={0}
      sx={{
        maxWidth: 520,
        mx: "auto",
        mt: { md: 4 },
        p: { xs: 3, sm: 5 },
        borderRadius: 4,
      }}
    >
      {children}
    </Paper>
  );
}

export default function ForgotPasswordPage() {
  const [sendLink, { isLoading, isSuccess, error, originalArgs }] =
    useForgotPasswordMutation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotSchema>({
    mode: "onTouched",
    resolver: zodResolver(forgotSchema),
  });

  if (isSuccess)
    return (
      <AccountCard>
        <MarkEmailReadOutlined sx={{ fontSize: 44, color: "success.main" }} />
        <Typography
          variant="h4"
          component="h1"
          sx={{ mt: 1 }}
        >
          Check your email
        </Typography>
        <Typography sx={{ mt: 1.5, lineHeight: 1.6 }}>
          If there is an account for <strong>{originalArgs?.email}</strong>, we
          just sent it a link to choose a new password. It can take a minute,
          and it may be in your spam folder.
        </Typography>
        <Button
          component={Link}
          to="/login"
          variant="contained"
          size="large"
          sx={{ mt: 3 }}
        >
          Back to sign in
        </Button>
      </AccountCard>
    );

  return (
    <AccountCard>
      <Typography
        variant="h4"
        component="h1"
      >
        Forgot your password?
      </Typography>
      <Typography
        color="text.secondary"
        sx={{ mt: 1, mb: 3 }}
      >
        Type the email of your account, and we'll send you a link to choose a
        new password.
      </Typography>
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit((data) => void sendLink(data))}
        sx={{ display: "grid", gap: 2.5 }}
      >
        {error && !isLoading && (
          <Alert severity="error">
            {getErrorMessage(error, "That didn't work. Please try again.")}
          </Alert>
        )}
        <TextField
          fullWidth
          autoFocus
          label="Email"
          type="email"
          autoComplete="username"
          {...register("email")}
          error={!!errors.email}
          helperText={errors.email?.message}
        />
        <Button
          type="submit"
          variant="contained"
          size="large"
          loading={isLoading}
        >
          Send the link
        </Button>
        <MuiLink
          component={Link}
          to="/login"
          sx={{ justifySelf: "center" }}
        >
          Back to sign in
        </MuiLink>
      </Box>
    </AccountCard>
  );
}
