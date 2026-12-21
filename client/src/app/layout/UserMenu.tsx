import {
  Box,
  IconButton,
  Menu,
  Fade,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Typography,
} from "@mui/material";
import { useState } from "react";
import type { User } from "../models/user";
import { BarChart, History, Logout, PersonOutline } from "@mui/icons-material";
import { useLogoutMutation } from "../../features/account/accountApi";
import { Link } from "react-router-dom";

type Props = {
  user: User;
};

export default function UserMenu({ user }: Props) {
  const [logout] = useLogoutMutation();

  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);
  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };
  const handleClose = () => {
    setAnchorEl(null);
  };

  return (
    <div>
      <IconButton
        id="account-button"
        color="inherit"
        onClick={handleClick}
        aria-label="Account menu"
        aria-haspopup="true"
        aria-expanded={open}
      >
        <PersonOutline />
      </IconButton>
      <Menu
        id="fade-menu"
        slotProps={{
          list: {
            "aria-labelledby": "account-button",
          },
        }}
        slots={{ transition: Fade }}
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        onClick={handleClose}
      >
        <Box sx={{ px: 2, py: 1 }}>
          {user.name && (
            <Typography sx={{ fontWeight: 700 }}>Hi, {user.name}</Typography>
          )}
          <Typography
            variant="body2"
            color="text.secondary"
          >
            {user.email}
          </Typography>
        </Box>
        <Divider sx={{ mb: 1 }} />

        <MenuItem
          component={Link}
          to="/account"
        >
          <ListItemIcon>
            <PersonOutline />
          </ListItemIcon>
          <ListItemText>Your account</ListItemText>
        </MenuItem>

        <MenuItem
          component={Link}
          to="/orders"
        >
          <ListItemIcon>
            <History />
          </ListItemIcon>
          <ListItemText>My Orders</ListItemText>
        </MenuItem>

        {user.roles.includes("Admin") && (
          <MenuItem
            component={Link}
            to="/admin"
          >
            <ListItemIcon>
              <BarChart />
            </ListItemIcon>
            <ListItemText>Admin</ListItemText>
          </MenuItem>
        )}

        <Divider />

        <MenuItem onClick={logout}>
          <ListItemIcon>
            <Logout />
          </ListItemIcon>
          <ListItemText>Logout</ListItemText>
        </MenuItem>
      </Menu>
    </div>
  );
}
