import { zodResolver } from "@hookform/resolvers/zod";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  Link as MuiLink,
  TextField,
} from "@mui/material";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import PasswordField from "../../app/shared/components/PasswordField";
import { getErrorMessage } from "../../lib/getErrorMessage";
import { loginSchema, type LoginSchema } from "../../lib/schemas/accountSchemas";
import { useLoginMutation, useUserInfoQuery } from "./accountApi";
import { useAuthEmail } from "./useAuthEmail";

export default function LoginForm() {
  const { email, setEmail } = useAuthEmail();
  const [login, { isLoading, error }] = useLoginMutation();
  // Signing in reloads the user, and GuestOnly then takes them onwards
  const { isFetching } = useUserInfoQuery();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginSchema>({
    mode: "onTouched",
    resolver: zodResolver(loginSchema),
    defaultValues: { email, password: "", rememberMe: true },
  });

  return (
    <Box
      component="form"
      noValidate
      onSubmit={handleSubmit((data) => void login(data))}
      sx={{ display: "grid", gap: 2.5 }}
    >
      {error && !isLoading && (
        <Alert severity="error">
          {getErrorMessage(error, "Signing in didn't work. Please try again.")}
        </Alert>
      )}
      <TextField
        fullWidth
        label="Email"
        type="email"
        autoComplete="username"
        autoFocus={!email}
        {...register("email", { onChange: (e) => setEmail(e.target.value) })}
        error={!!errors.email}
        helperText={errors.email?.message}
      />
      <PasswordField
        label="Password"
        autoComplete="current-password"
        autoFocus={!!email}
        {...register("password")}
        error={!!errors.password}
        helperText={errors.password?.message}
      />
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 2,
          my: -0.5,
        }}
      >
        <FormControlLabel
          control={
            <Checkbox
              defaultChecked
              {...register("rememberMe")}
            />
          }
          label="Keep me signed in"
        />
        <MuiLink
          component={Link}
          to="/forgot-password"
        >
          Forgot your password?
        </MuiLink>
      </Box>
      <Button
        type="submit"
        variant="contained"
        size="large"
        loading={isLoading || isFetching}
      >
        Sign in
      </Button>
    </Box>
  );
}
