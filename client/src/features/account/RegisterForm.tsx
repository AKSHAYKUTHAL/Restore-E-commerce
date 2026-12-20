import { useForm } from "react-hook-form";
import { useRegisterMutation } from "./accountApi";
import AuthLayout from "./AuthLayout";
import {
  registerSchema,
  type RegisterSchema,
} from "../../lib/schemas/registerSchema";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Box,
  Typography,
  TextField,
  Button,
} from "@mui/material";
import { Link } from "react-router-dom";

export default function RegisterForm() {
  const [registerUser] = useRegisterMutation();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isValid, isSubmitting },
  } = useForm<RegisterSchema>({
    mode: "onTouched",
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data: RegisterSchema) => {
    try {
      await registerUser(data).unwrap();
    } catch (error) {
      const apiError = error as { message: string };
      if (apiError.message && typeof apiError.message === "string") {
        const errorArray = apiError.message.split(",");

        errorArray.forEach((e) => {
          if (e.includes("Password")) {
            setError("password", { message: e });
          } else if (e.includes("Email")) {
            setError("email", { message: e });
          }
        });
      }
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      description="You need one to check out and follow your orders."
    >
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
          disabled={isSubmitting || !isValid}
          variant="contained"
          size="large"
          type="submit"
        >
          Register
        </Button>
        <Typography sx={{ textAlign: "center" }}>
          Already have an account?
          <Typography
            component={Link}
            to="/login"
            color="primary"
            sx={{ ml: 2 }}
          >
            Sign in here
          </Typography>
        </Typography>
      </Box>
    </AuthLayout>
  );
}
