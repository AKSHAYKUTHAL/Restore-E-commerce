import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, Box, Button } from "@mui/material";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "react-toastify";
import PasswordField from "../../app/shared/components/PasswordField";
import { getErrorMessage } from "../../lib/getErrorMessage";
import {
  firstPasswordSchema,
  passwordSchema,
  type PasswordSchema,
} from "../../lib/schemas/accountSchemas";
import { useChangePasswordMutation } from "./accountApi";
import AccountSection from "./AccountSection";
import PasswordRules from "./PasswordRules";

type Props = {
  email: string;
  // Accounts made with Google choose their first password, without a current one
  hasPassword: boolean;
};

export default function PasswordSection({ email, hasPassword }: Props) {
  const [changePassword, { isLoading, error }] = useChangePasswordMutation();
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PasswordSchema>({
    mode: "onTouched",
    resolver: zodResolver(hasPassword ? passwordSchema : firstPasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "" },
  });
  const newPassword = useWatch({ control, name: "newPassword" });

  const onSubmit = async (data: PasswordSchema) => {
    try {
      await changePassword(data).unwrap();
      reset();
      toast.success(
        hasPassword ? "Your password is changed" : "Your password is saved",
      );
    } catch {
      // Shown above the fields
    }
  };

  return (
    <AccountSection
      title="Password"
      description={
        hasPassword
          ? "Changing it also signs you out on your other devices, within half an hour."
          : "You sign in with Google. Choose a password to also sign in with your email."
      }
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
        {hasPassword && (
          <PasswordField
            label="Current password"
            autoComplete="current-password"
            {...register("currentPassword")}
            error={!!errors.currentPassword}
            helperText={errors.currentPassword?.message}
          />
        )}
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
          {hasPassword ? "Change password" : "Save password"}
        </Button>
      </Box>
    </AccountSection>
  );
}
