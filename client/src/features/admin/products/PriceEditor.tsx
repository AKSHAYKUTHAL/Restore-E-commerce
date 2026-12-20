import { Box, Typography } from "@mui/material";
import { toast } from "react-toastify";
import type { IAdminProduct } from "../../../app/models/admin";
import { showDay } from "../../../lib/dates";
import { getSale } from "../../../lib/merchandising";
import { priceField } from "../../../lib/schemas/productSchema";
import { currencyFormat, toDollars } from "../../../lib/util";
import { useUpdatePriceMutation } from "../adminApi";
import InlineEditor from "./InlineEditor";

type Props = {
  product: IAdminProduct;
};

export default function PriceEditor({ product }: Props) {
  const { id, name, price, isOnSale } = product;
  const [updatePrice] = useUpdatePriceMutation();

  const handleSave = async (newPrice: number) => {
    await updatePrice({ id, price: newPrice }).unwrap();
    toast.success(`${name} now costs ${currencyFormat(newPrice)}`);
  };

  const sale = getSale(product);
  const dates = [
    sale?.start && !isOnSale && `from ${showDay(sale.start)}`,
    sale?.end && `until ${showDay(sale.end)}`,
  ].filter((x) => typeof x === "string");

  return (
    <>
      <InlineEditor
        label={`price of ${name}`}
        text={toDollars(price)}
        schema={priceField}
        onSave={handleSave}
        inDollars
      >
        <Typography
          component="span"
          variant="body2"
        >
          {currencyFormat(price)}
        </Typography>
      </InlineEditor>
      {sale && (
        <Typography
          variant="body2"
          sx={{ color: isOnSale ? undefined : "text.secondary" }}
        >
          <Box
            component="span"
            sx={{ fontWeight: 700 }}
          >
            {isOnSale ? "Sale" : "Planned sale"} {currencyFormat(sale.price)}
          </Box>
          {dates.map((text) => (
            <Box
              key={text}
              component="span"
              sx={{
                display: "block",
                color: "text.secondary",
                whiteSpace: "nowrap",
              }}
            >
              {text}
            </Box>
          ))}
        </Typography>
      )}
    </>
  );
}
