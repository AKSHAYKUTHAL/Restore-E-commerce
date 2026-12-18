import { Alert, Button } from "@mui/material";
import { Link } from "react-router-dom";
import type { Problem } from "../../lib/checkoutProblem";

type Props = {
  problem: Problem;
  onRetry?: () => void;
};

export default function CheckoutProblem({
  problem: { message, link },
  onRetry,
}: Props) {
  return (
    <Alert
      severity="error"
      sx={{ mb: 2.5 }}
      action={
        link ? (
          <Button
            component={Link}
            to={link.to}
            state={link.state}
            color="inherit"
            size="small"
          >
            {link.label}
          </Button>
        ) : (
          onRetry && (
            <Button
              color="inherit"
              size="small"
              onClick={onRetry}
            >
              Try again
            </Button>
          )
        )
      }
    >
      {message}
    </Alert>
  );
}
