import { Typography } from "@mui/material";
import { toast } from "react-toastify";
import type { IAdminProduct } from "../../../app/models/admin";
import { priceField } from "../../../lib/schemas/productSchema";
import { currencyFormat, toDollars } from "../../../lib/util";
import { useUpdatePriceMutation } from "../adminApi";
import InlineEditor from "./InlineEditor";

type Props = {
  product: IAdminProduct;
};

export default function PriceEditor({ product }: Props) {
  const { id, name, price } = product;
  const [updatePrice] = useUpdatePriceMutation();

  const handleSave = async (newPrice: number) => {
    await updatePrice({ id, price: newPrice }).unwrap();
    toast.success(`${name} now costs ${currencyFormat(newPrice)}`);
  };

  return (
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
  );
}
