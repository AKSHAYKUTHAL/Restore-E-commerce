import {
  Alert,
  Box,
  Button,
  TextField,
  Typography,
} from "@mui/material";
import { Link, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { loginSchema, type LoginSchema } from "../../lib/schemas/loginSchema";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLoginMutation, useUserInfoQuery } from "./accountApi";
import AuthLayout from "./AuthLayout";

export default function LoginForm() {
  const [login, { isLoading }] = useLoginMutation();
  // Signing in reloads the user, and GuestOnly then takes them onwards
  const { isFetching } = useUserInfoQuery();
  const { state } = useLocation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginSchema>({
    mode: "onTouched",
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginSchema) => {
    try {
      await login(data).unwrap();
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      description="Sign in to check out and follow your orders."
    >
      {state?.from && (
        <Alert
          severity="info"
          sx={{ mb: 3 }}
        >
          {state.signedOut
            ? "You've been signed out. Sign in to continue."
            : "Sign in to continue."}
        </Alert>
      )}
      <Box
        component="form"
        onSubmit={handleSubmit(onSubmit)}
        width="100%"
        display="flex"
        flexDirection="column"
        gap={3}
      >
        <TextField
          fullWidth
          label="Email"
          autoFocus
          {...register("email")}
          error={!!errors.email}
          helperText={errors.email?.message}
        />
        <TextField
          fullWidth
          label="Password"
          type="password"
          {...register("password")}
          error={!!errors.password}
          helperText={errors.password?.message}
        />
        <Button
          disabled={isLoading || isFetching}
          variant="contained"
          size="large"
          type="submit"
        >
          Sign In
        </Button>
        <Typography sx={{ textAlign: "center" }}>
          Don't have an account?
          <Typography
            component={Link}
            to="/register"
            color="primary"
            sx={{ ml: 2 }}
          >
            Sign Up
          </Typography>
        </Typography>
      </Box>
    </AuthLayout>
  );
}
