import { Typography } from "@mui/material";
import { toast } from "react-toastify";
import type {
  AdminStockReason,
  IAdminProduct,
} from "../../../app/models/admin";
import StockLabel from "../../../app/shared/components/StockLabel";
import { quantityField } from "../../../lib/schemas/productSchema";
import { describeSave } from "../../../lib/stock";
import { useUpdateStockMutation } from "../adminApi";
import InlineEditor from "./InlineEditor";
import ReasonSelect from "./ReasonSelect";

type Props = {
  product: IAdminProduct;
};

export default function StockEditor({ product }: Props) {
  const { id, name, quantityInStock, lowStockLevel } = product;
  const [updateStock] = useUpdateStockMutation();

  const handleSave = async (
    wanted: number,
    loaded: string,
    form: FormData,
  ) => {
    const saved = await updateStock({
      id,
      quantityInStock: wanted,
      loadedQuantity: Number(loaded),
      stockReason: form.get("reason") as AdminStockReason,
    }).unwrap();
    toast.success(describeSave(name, wanted, saved.quantityInStock));
  };

  return (
    <InlineEditor
      label={`stock of ${name}`}
      text={String(quantityInStock)}
      schema={quantityField}
      onSave={handleSave}
      extra={
        <ReasonSelect
          name="reason"
          label="Reason"
          size="small"
          sx={{ mt: 1.25, width: 168 }}
        />
      }
    >
      <span>
        <StockLabel
          stock={quantityInStock}
          lowLevel={lowStockLevel}
        />
        {lowStockLevel !== null && (
          <Typography
            component="span"
            variant="body2"
            color="text.secondary"
            sx={{ display: "block", textAlign: "left" }}
          >
            Low at {lowStockLevel}
          </Typography>
        )}
      </span>
    </InlineEditor>
  );
}
