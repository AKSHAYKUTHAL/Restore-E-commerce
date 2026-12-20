import {
  ContentCopy,
  DeleteOutline,
  Edit,
  History,
  MoreVert,
  RestoreFromTrash,
  Storefront,
  Visibility,
  VisibilityOff,
} from "@mui/icons-material";
import {
  Button,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Tooltip,
} from "@mui/material";
import { useState } from "react";
import { Link } from "react-router-dom";
import type { IAdminProduct } from "../../../app/models/admin";

export type ProductActions = {
  onEdit: (product: IAdminProduct) => void;
  onDuplicate: (product: IAdminProduct) => void;
  onDelete: (product: IAdminProduct) => void;
  onHistory: (product: IAdminProduct) => void;
  onRestore: (product: IAdminProduct) => void;
  onStatus: (product: IAdminProduct, status: "Live" | "Draft") => void;
};

type Props = {
  product: IAdminProduct;
  actions: ProductActions;
};

/** What can be done with one product. */
export default function ProductMenu({ product, actions }: Props) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const { name, isDeleted } = product;
  const isLive = product.status === "Live";

  if (isDeleted)
    return (
      <Button
        color="inherit"
        startIcon={<RestoreFromTrash />}
        aria-label={`Restore ${name}`}
        onClick={() => actions.onRestore(product)}
      >
        Restore
      </Button>
    );

  const items = [
    {
      label: isLive ? "Hide from the shop" : "Put in the shop now",
      icon: isLive ? VisibilityOff : Storefront,
      action: () => actions.onStatus(product, isLive ? "Draft" : "Live"),
    },
    {
      label: "Stock history",
      icon: History,
      action: () => actions.onHistory(product),
    },
    {
      label: "Duplicate",
      icon: ContentCopy,
      action: () => actions.onDuplicate(product),
    },
    {
      label: "Delete",
      icon: DeleteOutline,
      action: () => actions.onDelete(product),
    },
  ];

  return (
    <>
      <Tooltip title="Edit">
        <IconButton
          aria-label={`Edit ${name}`}
          onClick={() => actions.onEdit(product)}
        >
          <Edit fontSize="small" />
        </IconButton>
      </Tooltip>
      <Tooltip title="More">
        <IconButton
          aria-label={`More for ${name}`}
          aria-haspopup="menu"
          onClick={(e) => setAnchor(e.currentTarget)}
        >
          <MoreVert fontSize="small" />
        </IconButton>
      </Tooltip>
      <Menu
        open={anchor !== null}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
      >
        <MenuItem
          component={Link}
          to={`/preview/${product.id}`}
        >
          <ListItemIcon>
            <Visibility fontSize="small" />
          </ListItemIcon>
          See as a customer
        </MenuItem>
        {items.map(({ label, icon: Icon, action }) => (
          <MenuItem
            key={label}
            onClick={() => {
              setAnchor(null);
              action();
            }}
          >
            <ListItemIcon>
              <Icon fontSize="small" />
            </ListItemIcon>
            {label}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
