import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, Box, Button } from "@mui/material";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "react-toastify";
import PasswordField from "../../app/shared/components/PasswordField";
import { getErrorMessage } from "../../lib/getErrorMessage";
import {
  passwordSchema,
  type PasswordSchema,
} from "../../lib/schemas/accountSchemas";
import { useChangePasswordMutation } from "./accountApi";
import AccountSection from "./AccountSection";
import PasswordRules from "./PasswordRules";

export default function PasswordSection({ email }: { email: string }) {
  const [changePassword, { isLoading, error }] = useChangePasswordMutation();
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PasswordSchema>({
    mode: "onTouched",
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "" },
  });
  const newPassword = useWatch({ control, name: "newPassword" });

  const onSubmit = async (data: PasswordSchema) => {
    try {
      await changePassword(data).unwrap();
      reset();
      toast.success("Your password is changed");
    } catch {
      // Shown above the fields
    }
  };

  return (
    <AccountSection
      title="Password"
      description="Changing it also signs you out on your other devices, within half an hour."
    >
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        sx={{ display: "grid", gap: 2.5, mt: 2.5 }}
      >
        {error && !isLoading && (
          <Alert severity="error">
            {getErrorMessage(
              error,
              "Your password isn't changed. Please try again.",
            )}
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
          label="Current password"
          autoComplete="current-password"
          {...register("currentPassword")}
          error={!!errors.currentPassword}
          helperText={errors.currentPassword?.message}
        />
        <PasswordField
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
          loading={isLoading}
          sx={{ justifySelf: "start" }}
        >
          Change password
        </Button>
      </Box>
    </AccountSection>
  );
}
