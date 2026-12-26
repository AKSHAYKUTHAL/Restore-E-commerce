import { Link as MuiLink, Typography } from "@mui/material";
import { shopInfo } from "../../lib/shopInfo";
import LegalPage, { LegalSection } from "./LegalPage";

const { shopName, email } = shopInfo;

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      intro={
        <>
          This page explains what {shopName} keeps about you, why, and who else
          sees it. We only keep what we need to run the shop, and we never sell
          your details.
        </>
      }
    >
      <LegalSection title="What we keep">
        <ul>
          <li>
            <strong>Your account:</strong> your name and email address. Your
            password is stored scrambled, so nobody can read it, not even us.
          </li>
          <li>
            <strong>Google sign-in:</strong> if you sign in with Google, Google
            tells us your name and email address. We never see your Google
            password.
          </li>
          <li>
            <strong>Your orders:</strong> what you bought, the price, the
            delivery address and the order status.
          </li>
          <li>
            <strong>What you write:</strong> product reviews, return requests
            and the reasons you give.
          </li>
          <li>
            <strong>Your choices:</strong> stock alerts you ask for and which
            notifications you have turned off.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Payments">
        <Typography>
          Card payments are handled by Stripe. Your card number goes straight to
          Stripe, so we never see or store it.
        </Typography>
      </LegalSection>

      <LegalSection title="Why we keep it">
        <ul>
          <li>To deliver your orders and handle returns and refunds.</li>
          <li>
            To send emails about your account and orders, such as a welcome
            email, order updates and password resets. We don't send advertising.
          </li>
          <li>To show your reviews on the product pages.</li>
          <li>To keep your account safe and stop misuse of the shop.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Who else sees it">
        <Typography>
          We only share what each service needs to do its job:
        </Typography>
        <ul>
          <li>
            <strong>Stripe</strong> takes the payments.
          </li>
          <li>
            <strong>Brevo</strong> sends our emails.
          </li>
          <li>
            <strong>Microsoft Azure</strong> runs the website and stores the
            data.
          </li>
          <li>
            <strong>Google</strong>, only if you choose to sign in with Google.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Cookies and your browser">
        <Typography>
          We use a cookie to keep you signed in and a cookie to remember your
          cart. Your favourites and the dark mode setting are saved in your
          browser. There are no advertising or tracking cookies.
        </Typography>
      </LegalSection>

      <LegalSection title="How long we keep it">
        <Typography>
          We keep your account until you ask us to delete it. Orders are kept
          for as long as the law requires for our accounts, even after an
          account is deleted.
        </Typography>
      </LegalSection>

      <LegalSection title="Your rights">
        <Typography>
          You can change your name, address and password on your account page.
          To get a copy of your data, or to have your account deleted, write to{" "}
          <MuiLink href={`mailto:${email}`}>{email}</MuiLink>. We will answer
          within 30 days.
        </Typography>
      </LegalSection>

      <LegalSection title="Changes">
        <Typography>
          If we change this policy, we update the date at the top of this page.
        </Typography>
      </LegalSection>
    </LegalPage>
  );
}
