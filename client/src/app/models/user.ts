export type User = {
  email: string;
  // Null for accounts from before this was asked
  name: string | null;
  roles: string[];
};

export type Address = {
  name: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
};
