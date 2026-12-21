import { useOutletContext } from "react-router-dom";

/** What was typed as email, which both tabs share. */
export type AuthEmail = { email: string; setEmail: (email: string) => void };

export const useAuthEmail = () => useOutletContext<AuthEmail>();
