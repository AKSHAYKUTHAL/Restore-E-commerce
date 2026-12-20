import type { IOrderItem } from "../../../app/models/order";

export const countItems = (items: IOrderItem[]) => {
  const count = items.reduce((sum, x) => sum + x.quantity, 0);
  return count === 1 ? "1 item" : `${count} items`;
};
