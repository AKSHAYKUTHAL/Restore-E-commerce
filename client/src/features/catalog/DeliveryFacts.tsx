import { LocalShippingOutlined, ReplayOutlined } from "@mui/icons-material";
import { Box, Link as MuiLink } from "@mui/material";
import { Link } from "react-router-dom";
import { shopInfo } from "../../lib/shopInfo";
import { currencyFormat } from "../../lib/util";

const { deliveryFee, freeDeliveryOver, deliveryTime, returnDays } = shopInfo;

const facts = [
  {
    icon: LocalShippingOutlined,
    text: `Delivery in ${deliveryTime} for ${currencyFormat(deliveryFee)}, free on orders over ${currencyFormat(freeDeliveryOver)}.`,
    link: { label: "Delivery", to: "/contacts#delivery" },
  },
  {
    icon: ReplayOutlined,
    text: `Changed your mind? Send it back within ${returnDays} days.`,
    link: { label: "Returns", to: "/contacts#returns" },
  },
];

/** What customers ask before they order. */
export default function DeliveryFacts() {
  return (
    <Box
      component="ul"
      sx={{ display: "grid", gap: 1.5, listStyle: "none", m: 0, mt: 3, p: 0 }}
    >
      {facts.map(({ icon: Icon, text, link }) => (
        <Box
          key={link.to}
          component="li"
          sx={{ display: "flex", gap: 1.5 }}
        >
          <Icon
            fontSize="small"
            sx={{ mt: 0.25, color: "text.secondary" }}
          />
          <span>
            {text}{" "}
            <MuiLink
              component={Link}
              to={link.to}
              color="inherit"
            >
              {link.label}
            </MuiLink>
          </span>
        </Box>
      ))}
    </Box>
  );
}
