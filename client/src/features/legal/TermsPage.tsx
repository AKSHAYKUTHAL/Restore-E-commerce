import { Link as MuiLink, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import { shopInfo } from "../../lib/shopInfo";
import LegalPage, { LegalSection } from "./LegalPage";

const { shopName, email, returnDays, deliveryTime } = shopInfo;

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of service"
      intro={
        <>
          These are the rules for buying from {shopName}. By placing an order or
          creating an account, you agree to them.
        </>
      }
    >
      <LegalSection title="Your account">
        <Typography>
          Keep your password to yourself. You are responsible for what is done
          with your account. If you think someone else has used it, change your
          password and tell us.
        </Typography>
      </LegalSection>

      <LegalSection title="Prices and payment">
        <ul>
          <li>Prices are in US dollars and include any discount shown.</li>
          <li>
            Your order is confirmed once the payment has gone through. Orders
            that aren't paid are cancelled after about 30 minutes.
          </li>
          <li>
            If a price on the site is clearly wrong, we may cancel the order and
            refund you in full.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Voucher codes">
        <Typography>
          One code can be used per order. A code can have a minimum spend, an
          end date or a limit on how often it can be used. It can't be swapped
          for cash.
        </Typography>
      </LegalSection>

      <LegalSection title="Delivery">
        <Typography>
          Orders usually arrive in {deliveryTime}. If an order is late or
          arrives damaged, contact us and we will put it right.
        </Typography>
      </LegalSection>

      <LegalSection title="Returns">
        <Typography>
          You can return unused products within {returnDays} days of delivery.
          See{" "}
          <MuiLink
            component={Link}
            to="/contacts#returns"
          >
            how returns work
          </MuiLink>
          .
        </Typography>
      </LegalSection>

      <LegalSection title="Reviews">
        <Typography>
          Reviews must be honest and about the product. We may remove reviews
          that are rude, off-topic or advertising.
        </Typography>
      </LegalSection>

      <LegalSection title="Our responsibility">
        <Typography>
          We are responsible for the products we sell being as described. We are
          not responsible for losses we could not have foreseen. Nothing here
          takes away your rights under consumer law.
        </Typography>
      </LegalSection>

      <LegalSection title="Changes and contact">
        <Typography>
          If we change these terms, we update the date at the top of this page.
          Questions? Write to{" "}
          <MuiLink href={`mailto:${email}`}>{email}</MuiLink>. Read how we
          handle your data in our{" "}
          <MuiLink
            component={Link}
            to="/privacy"
          >
            privacy policy
          </MuiLink>
          .
        </Typography>
      </LegalSection>
    </LegalPage>
  );
}
