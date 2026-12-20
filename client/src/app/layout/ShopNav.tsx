import { ExpandMore } from "@mui/icons-material";
import { Box, Button, Menu, MenuItem } from "@mui/material";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useFittingCount } from "../../lib/hooks/useFittingCount";

type Props = {
  // Without a type, the link shows every product
  links: { title: string; type?: string }[];
  onOpen: (type?: string) => void;
};

const linkStyles = { px: 1.75, fontWeight: 600, flexShrink: 0 };
const titleStyles = {
  maxWidth: 200,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
} as const;

/** The links in the top bar. Those that don't fit move to a "More" menu. */
export default function ShopNav({ links, onOpen }: Props) {
  const { rowRef, copyRef, count } = useFittingCount();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const hidden = links.slice(count);

  return (
    <Box
      ref={rowRef}
      component="nav"
      aria-label="Shop"
      sx={{
        position: "relative",
        display: { xs: "none", md: "flex" },
        flex: "1 1 0",
        minWidth: 0,
        gap: 0.5,
      }}
    >
      {/* Only for measuring */}
      <Box
        inert
        sx={{
          position: "absolute",
          width: 0,
          height: 0,
          overflow: "hidden",
          visibility: "hidden",
        }}
      >
        <Box
          ref={copyRef}
          sx={{ display: "flex", gap: 0.5, width: "max-content" }}
        >
          {links.map(({ title }) => (
            <Button
              key={title}
              sx={linkStyles}
            >
              <Box sx={titleStyles}>{title}</Box>
            </Button>
          ))}
          <Button
            endIcon={<ExpandMore />}
            sx={linkStyles}
          >
            More
          </Button>
        </Box>
      </Box>

      {links.slice(0, count).map(({ title, type }) => (
        <Button
          key={title}
          component={Link}
          to="/catalog"
          viewTransition
          color="inherit"
          onClick={() => onOpen(type)}
          sx={linkStyles}
        >
          <Box sx={titleStyles}>{title}</Box>
        </Button>
      ))}
      {hidden.length > 0 && (
        <Button
          color="inherit"
          endIcon={<ExpandMore />}
          aria-haspopup="menu"
          aria-expanded={!!anchor}
          onClick={(e) => setAnchor(e.currentTarget)}
          sx={linkStyles}
        >
          More
        </Button>
      )}
      <Menu
        anchorEl={anchor}
        open={!!anchor && hidden.length > 0}
        onClose={() => setAnchor(null)}
      >
        {hidden.map(({ title, type }) => (
          <MenuItem
            key={title}
            component={Link}
            to="/catalog"
            viewTransition
            onClick={() => {
              setAnchor(null);
              onOpen(type);
            }}
          >
            {title}
          </MenuItem>
        ))}
      </Menu>
    </Box>
  );
}
