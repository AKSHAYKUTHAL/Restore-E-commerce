/** A type of product, with a photo of one of them. */
export type Category = { name: string; pictureUrl: string };

/** A product as shoppers see it. */
export interface IProduct {
  id: number;
  name: string;
  description: string;
  // What it costs right now
  price: number;
  // Only during a sale
  originalPrice?: number | null;
  saleEnd?: string | null;
  // The main photo
  pictureUrl: string;
  morePhotos: string[];
  type: string;
  brand: string;
  quantityInStock: number;
  isNew?: boolean;
}

/** Chosen by an admin, or else the most expensive products. */
export type HomeProducts = { isChosen: boolean; products: IProduct[] };

export type ProductFilters = {
  brands: string[];
  types: string[];
  hasSales: boolean;
};
