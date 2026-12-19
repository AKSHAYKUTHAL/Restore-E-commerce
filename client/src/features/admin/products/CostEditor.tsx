import { Typography } from "@mui/material";
import { toast } from "react-toastify";
import type { IAdminProduct } from "../../../app/models/admin";
import { costPriceField } from "../../../lib/schemas/productSchema";
import { currencyFormat, toDollars } from "../../../lib/util";
import { useUpdateCostPriceMutation } from "../adminApi";
import InlineEditor from "./InlineEditor";

type Props = {
  product: IAdminProduct;
};

/** What the shop pays for a product. Saving an empty field removes it. */
export default function CostEditor({ product }: Props) {
  const { id, name, costPrice } = product;
  const [updateCostPrice] = useUpdateCostPriceMutation();

  const handleSave = async (newCost?: number) => {
    await updateCostPrice({ id, costPrice: newCost ?? null }).unwrap();
    toast.success(`The cost price of ${name} is saved`);
  };

  return (
    <InlineEditor
      label={`cost price of ${name}`}
      text={toDollars(costPrice)}
      schema={costPriceField}
      onSave={handleSave}
      inDollars
    >
      <Typography
        component="span"
        variant="body2"
        color={costPrice === null ? "text.secondary" : undefined}
      >
        {costPrice === null ? "Not set" : currencyFormat(costPrice)}
      </Typography>
    </InlineEditor>
  );
}
