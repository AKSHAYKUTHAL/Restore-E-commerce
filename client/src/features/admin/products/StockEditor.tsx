import { toast } from "react-toastify";
import type { IAdminProduct } from "../../../app/models/admin";
import StockLabel from "../../../app/shared/components/StockLabel";
import { quantityField } from "../../../lib/schemas/productSchema";
import { describeSave } from "../../../lib/stock";
import { useUpdateStockMutation } from "../adminApi";
import InlineEditor from "./InlineEditor";

type Props = {
  product: IAdminProduct;
};

export default function StockEditor({ product }: Props) {
  const { id, name, quantityInStock } = product;
  const [updateStock] = useUpdateStockMutation();

  const handleSave = async (wanted: number, loaded: string) => {
    const saved = await updateStock({
      id,
      quantityInStock: wanted,
      loadedQuantity: Number(loaded),
    }).unwrap();
    toast.success(describeSave(name, wanted, saved.quantityInStock));
  };

  return (
    <InlineEditor
      label={`stock of ${name}`}
      text={String(quantityInStock)}
      schema={quantityField}
      onSave={handleSave}
    >
      <StockLabel stock={quantityInStock} />
    </InlineEditor>
  );
}
