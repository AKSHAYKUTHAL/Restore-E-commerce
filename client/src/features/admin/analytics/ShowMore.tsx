import { Button } from "@mui/material";

type Props = {
  total: number;
  isOpen: boolean;
  onToggle: () => void;
};

/** Under a list that starts with its first items only. */
export default function ShowMore({ total, isOpen, onToggle }: Props) {
  return (
    <Button
      color="inherit"
      variant="outlined"
      aria-expanded={isOpen}
      onClick={onToggle}
      sx={{ mt: 2 }}
    >
      {isOpen ? "Show fewer" : `Show all ${total}`}
    </Button>
  );
}
