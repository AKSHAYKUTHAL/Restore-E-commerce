import type { Pagination } from "./pagination";

export type Review = {
  id: number;
  rating: number;
  title: string | null;
  text: string | null;
  // Such as "Kim L."
  name: string;
  createdAt: string;
  updatedAt: string | null;
  // The shop's answer
  reply: string | null;
  repliedAt: string | null;
  // Only the writer sees a hidden review
  isHidden: boolean;
  isMine: boolean;
};

export type ReviewSummary = {
  average: number | null;
  count: number;
  // How many gave 1, 2, 3, 4 and 5 stars, in that order
  counts: number[];
};

export type ReviewList = {
  items: Review[];
  pagination: Pagination;
  summary: ReviewSummary;
  mine: Review | null;
  // Signed in, bought it, and hasn't reviewed it yet
  canReview: boolean;
};

export type ReviewOrder = "Newest" | "Highest" | "Lowest";

export type ReviewParams = {
  productId: number;
  orderBy: ReviewOrder;
  // Only reviews with this many stars
  stars: number | null;
  pageSize: number;
};

export type ReviewInput = {
  rating: number;
  title: string;
  text: string;
};

export type AdminReview = {
  id: number;
  productId: number;
  productName: string;
  pictureUrl: string;
  rating: number;
  title: string | null;
  text: string | null;
  name: string;
  email: string | null;
  createdAt: string;
  updatedAt: string | null;
  isHidden: boolean;
  reply: string | null;
  repliedAt: string | null;
};

export type AdminReviewState = "" | "NoReply" | "Hidden";

export type AdminReviewList = {
  items: AdminReview[];
  pagination: Pagination;
  counts: { all: number; noReply: number; hidden: number };
};

export type AdminReviewParams = {
  searchTerm: string;
  stars: string;
  state: AdminReviewState;
  pageNumber: number;
};
