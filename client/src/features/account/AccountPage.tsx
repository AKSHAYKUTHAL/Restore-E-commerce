import { Box, Button, Skeleton, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import { useUserInfoQuery } from "./accountApi";
import NotificationSettings from "../notifications/NotificationSettings";
import AddressSection from "./AddressSection";
import PasswordSection from "./PasswordSection";
import ProfileSection from "./ProfileSection";

export default function AccountPage() {
  const { data: user } = useUserInfoQuery();

  return (
    <>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "end",
          gap: 2,
          mb: { xs: 3, md: 5 },
        }}
      >
        <Typography
          variant="h2"
          component="h1"
          sx={{ flexGrow: 1 }}
        >
          Your account
        </Typography>
        <Button
          component={Link}
          to="/orders"
          color="inherit"
          variant="outlined"
        >
          Your orders
        </Button>
      </Box>
      {user ? (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "minmax(0, 1fr)",
              md: "repeat(2, minmax(0, 1fr))",
            },
            alignItems: "start",
            gap: 2.5,
          }}
        >
          <Box sx={{ display: "grid", gap: 2.5 }}>
            <ProfileSection user={user} />
            <PasswordSection
              email={user.email}
              hasPassword={user.hasPassword ?? true}
            />
          </Box>
          <Box sx={{ display: "grid", gap: 2.5 }}>
            <AddressSection />
            <NotificationSettings />
          </Box>
        </Box>
      ) : (
        <Skeleton
          variant="rounded"
          height={420}
        />
      )}
    </>
  );
}
