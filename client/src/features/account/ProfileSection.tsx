import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, Box, Button, TextField } from "@mui/material";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import type { User } from "../../app/models/user";
import { getErrorMessage } from "../../lib/getErrorMessage";
import { nameSchema, type NameSchema } from "../../lib/schemas/accountSchemas";
import { useUpdateProfileMutation } from "./accountApi";
import AccountSection from "./AccountSection";

export default function ProfileSection({ user }: { user: User }) {
  const [updateProfile, { isLoading, error }] = useUpdateProfileMutation();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<NameSchema>({
    mode: "onTouched",
    resolver: zodResolver(nameSchema),
    defaultValues: { name: user.name ?? "" },
  });

  const onSubmit = async (data: NameSchema) => {
    try {
      await updateProfile(data).unwrap();
      reset(data);
      toast.success("Your name is saved");
    } catch {
      // Shown above the fields
    }
  };

  return (
    <AccountSection title="About you">
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        sx={{ display: "grid", gap: 2.5, mt: 2.5 }}
      >
        {error && !isLoading && (
          <Alert severity="error">
            {getErrorMessage(error, "Your name isn't saved. Please try again.")}
          </Alert>
        )}
        <TextField
          fullWidth
          label="Your name"
          autoComplete="name"
          {...register("name")}
          error={!!errors.name}
          helperText={errors.name?.message}
        />
        <TextField
          fullWidth
          disabled
          label="Email"
          value={user.email}
          helperText="Your orders belong to this email, so it can't be changed."
        />
        <Button
          type="submit"
          variant="contained"
          loading={isLoading}
          disabled={!isDirty}
          sx={{ justifySelf: "start" }}
        >
          Save name
        </Button>
      </Box>
    </AccountSection>
  );
}
