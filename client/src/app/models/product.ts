/** A type of product, with a photo of one of them. */
export type Category = { name: string; pictureUrl: string };

export interface IProduct {
  id: number;
  name: string;
  description: string;
  price: number;
  pictureUrl: string;
  type: string;
  brand: string;
  quantityInStock: number;
}
