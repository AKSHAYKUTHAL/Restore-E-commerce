import { Box, Checkbox, Typography } from "@mui/material";
import type { IAdminProduct } from "../../../app/models/admin";
import ProductPhoto from "../../../app/shared/components/ProductPhoto";
import StatusLabel from "../../../app/shared/components/StatusLabel";
import StockLabel from "../../../app/shared/components/StockLabel";
import WaitingForStock from "./WaitingForStock";
import { describeStatus } from "../../../lib/merchandising";
import { currencyFormat } from "../../../lib/util";
import { cardList } from "../components/listTable";
import PriceEditor from "./PriceEditor";
import ProductMenu, { type ProductActions } from "./ProductMenu";
import StockEditor from "./StockEditor";

type Props = {
  products: IAdminProduct[];
  // Can include products of other pages
  selected: number[];
  onSelect: (ids: number[]) => void;
  actions: ProductActions;
};

/** The products on screens that are too small for a table. */
export default function ProductCards({
  products,
  selected,
  onSelect,
  actions,
}: Props) {
  return (
    <Box
      component="ul"
      aria-label="Products"
      sx={cardList}
    >
      {products.map((product) => {
        const { id, name, isDeleted } = product;
        return (
          <li key={id}>
            <Box sx={{ display: "flex", gap: 1.5 }}>
              <ProductPhoto
                src={product.pictureUrl}
                size={64}
              />
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography
                  sx={{
                    fontWeight: 700,
                    lineHeight: 1.3,
                    overflowWrap: "anywhere",
                  }}
                >
                  {name}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  {product.brand}, {product.type}
                </Typography>
                {product.status !== "Live" && (
                  <StatusLabel
                    color={product.status === "Draft" ? "neutral" : "info"}
                    label={describeStatus(product.status, product.publishAt)}
                    sx={{ mt: 0.5 }}
                  />
                )}
              </Box>
              <Checkbox
                checked={selected.includes(id)}
                onChange={(e) =>
                  onSelect(
                    e.target.checked
                      ? [...selected, id]
                      : selected.filter((x) => x !== id),
                  )
                }
                inputProps={{ "aria-label": `Select ${name}` }}
                sx={{ alignSelf: "flex-start", mt: -0.75, mr: -1 }}
              />
            </Box>
            <Box
              sx={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                columnGap: 3,
                rowGap: 0.5,
                mt: 1,
              }}
            >
              <div>
                {isDeleted ? (
                  currencyFormat(product.price)
                ) : (
                  <PriceEditor product={product} />
                )}
              </div>
              <Box sx={{ flexGrow: 1 }}>
                {isDeleted ? (
                  <StockLabel stock={product.quantityInStock} />
                ) : (
                  <StockEditor product={product} />
                )}
                <WaitingForStock count={product.waitingForStock} />
              </Box>
              <Box sx={{ whiteSpace: "nowrap", mr: -1 }}>
                <ProductMenu
                  product={product}
                  actions={actions}
                />
              </Box>
            </Box>
          </li>
        );
      })}
    </Box>
  );
}
