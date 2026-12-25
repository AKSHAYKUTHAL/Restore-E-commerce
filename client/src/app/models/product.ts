/** A type of product, with a photo of one of them. */
export type Category = { name: string; pictureUrl: string; count: number };

/** One of the colours that a model comes in, each of which is its own product. */
export type ProductColour = {
  id: number;
  name: string;
  colour: string | null;
  pictureUrl: string;
};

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
  colour?: string | null;
  // The average of the reviews, from 1 to 5. Null without reviews
  rating?: number | null;
  reviewCount?: number;
  // With this one. Empty when there is only one
  colours?: ProductColour[];
}

/** Chosen by an admin, or else the most expensive products. */
export type HomeProducts = { isChosen: boolean; products: IProduct[] };

export type ProductFilters = {
  brands: string[];
  types: string[];
  hasSales: boolean;
  brandCounts: FilterCount[];
  typeCounts: FilterCount[];
  saleCount: number;
  // Of everything in the shop, in cents
  minPrice: number;
  maxPrice: number;
};

export type FilterCount = { name: string; count: number };
