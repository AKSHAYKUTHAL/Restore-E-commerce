import { zodResolver } from "@hookform/resolvers/zod";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  TextField,
} from "@mui/material";
import { useForm, useWatch } from "react-hook-form";
import PasswordField from "../../app/shared/components/PasswordField";
import { getErrorMessage } from "../../lib/getErrorMessage";
import {
  registerSchema,
  type RegisterSchema,
} from "../../lib/schemas/accountSchemas";
import { useRegisterMutation, useUserInfoQuery } from "./accountApi";
import PasswordRules from "./PasswordRules";
import { useAuthEmail } from "./useAuthEmail";

export default function RegisterForm() {
  const { email, setEmail } = useAuthEmail();
  const [createAccount, { isLoading, error }] = useRegisterMutation();
  // A new account is signed in at once, and GuestOnly then takes them onwards
  const { isFetching } = useUserInfoQuery();

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterSchema>({
    mode: "onTouched",
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email, password: "", rememberMe: true },
  });
  const password = useWatch({ control, name: "password" });

  return (
    <Box
      component="form"
      noValidate
      onSubmit={handleSubmit((data) => void createAccount(data))}
      sx={{ display: "grid", gap: 2.5 }}
    >
      {error && !isLoading && (
        <Alert severity="error">
          {getErrorMessage(
            error,
            "Creating your account didn't work. Please try again.",
          )}
        </Alert>
      )}
      <TextField
        fullWidth
        label="Your name"
        autoComplete="name"
        autoFocus
        {...register("name")}
        error={!!errors.name}
        helperText={errors.name?.message}
      />
      <TextField
        fullWidth
        label="Email"
        type="email"
        autoComplete="username"
        {...register("email", { onChange: (e) => setEmail(e.target.value) })}
        error={!!errors.email}
        helperText={errors.email?.message}
      />
      <PasswordField
        label="Password"
        autoComplete="new-password"
        {...register("password")}
        error={!!errors.password}
        helperText={errors.password?.message}
      />
      <PasswordRules password={password} />
      <FormControlLabel
        control={
          <Checkbox
            defaultChecked
            {...register("rememberMe")}
          />
        }
        label="Keep me signed in on this device"
        sx={{ my: -0.5 }}
      />
      <Button
        type="submit"
        variant="contained"
        size="large"
        loading={isLoading || isFetching}
      >
        Create account
      </Button>
    </Box>
  );
}
