import { Box, Link as MuiLink, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { shopInfo } from "../../lib/shopInfo";
import { currencyFormat } from "../../lib/util";

const {
  deliveryFee,
  freeDeliveryOver,
  deliveryTime,
  returnDays,
  email,
  openingHours,
} = shopInfo;

const questions = [
  {
    question: "How can I pay?",
    answer:
      "By credit or debit card. Our payment provider Stripe handles the payment, so we never see your card number.",
  },
  {
    question: "Where do I enter a voucher code?",
    answer:
      "At checkout, under your order. It also works on products that are on sale.",
  },
  {
    question: "Why is my order awaiting payment?",
    answer:
      "The payment wasn't finished. Orders that aren't paid are cancelled after about 30 minutes, and you aren't charged.",
  },
  {
    question: "Where are my favourites kept?",
    answer:
      "In this browser. You don't need an account, but they don't show up on your other devices.",
  },
];

type SectionProps = { id: string; title: string; children: ReactNode };

function Section({ id, title, children }: SectionProps) {
  return (
    <Box
      component="section"
      id={id}
      // Keeps the title clear of the top bar
      sx={{ scrollMarginTop: 100, "& p": { lineHeight: 1.65 } }}
    >
      <Typography
        variant="h4"
        component="h2"
        sx={{ mb: 1.5 }}
      >
        {title}
      </Typography>
      {children}
    </Box>
  );
}

export default function HelpPage() {
  return (
    <Box sx={{ display: "grid", gap: 7, maxWidth: 760 }}>
      <Typography
        variant="h2"
        component="h1"
      >
        Help and contact
      </Typography>

      <Section
        id="delivery"
        title="Delivery"
      >
        <Typography>
          Your order arrives in {deliveryTime}. Delivery costs{" "}
          {currencyFormat(deliveryFee)}, and is free on orders over{" "}
          {currencyFormat(freeDeliveryOver)}. Once it is on its way, you can
          follow it in{" "}
          <MuiLink
            component={Link}
            to="/orders"
          >
            your orders
          </MuiLink>
          .
        </Typography>
      </Section>

      <Section
        id="returns"
        title="Returns"
      >
        <Typography>
          You can send unused products back within {returnDays} days of
          delivery. Open the order in{" "}
          <MuiLink
            component={Link}
            to="/orders"
          >
            your orders
          </MuiLink>{" "}
          and choose Return items. We'll email you how to send them. After we
          refund you, it can take 5 to 10 days before the money is on your card.
        </Typography>
      </Section>

      <Section
        id="questions"
        title="Questions"
      >
        <Box
          component="dl"
          sx={{ m: 0, display: "grid", gap: 2.5 }}
        >
          {questions.map(({ question, answer }) => (
            <div key={question}>
              <Typography
                component="dt"
                sx={{ fontWeight: 700 }}
              >
                {question}
              </Typography>
              <Typography
                component="dd"
                color="text.secondary"
                sx={{ m: 0, lineHeight: 1.65 }}
              >
                {answer}
              </Typography>
            </div>
          ))}
        </Box>
      </Section>

      <Section
        id="contact"
        title="Contact"
      >
        <Typography>
          Write to <MuiLink href={`mailto:${email}`}>{email}</MuiLink>. We
          answer {openingHours}.
        </Typography>
      </Section>
    </Box>
  );
}
