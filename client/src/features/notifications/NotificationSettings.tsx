import {
  Box,
  FormControlLabel,
  Skeleton,
  Switch,
  Typography,
} from "@mui/material";
import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import type { NotificationKind } from "../../app/models/notification";
import {
  setDeviceChoice,
  useDeviceChoice,
  type DeviceChoice,
} from "../../lib/notificationDevice";
import AccountSection from "../account/AccountSection";
import {
  useFetchNotificationSettingsQuery,
  useUpdateNotificationSettingsMutation,
} from "./notificationsApi";

const deviceChoices: {
  choice: DeviceChoice;
  label: string;
  description: string;
}[] = [
  {
    choice: "sound",
    label: "Play a soft sound",
    description: "When a new one comes in while the shop is open",
  },
  {
    choice: "tabCount",
    label: "Show the count in the tab",
    description: "Such as (2) Re-Store, so you see it from other tabs",
  },
];

type ChoiceProps = {
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
};

function Choice({
  label,
  description,
  checked,
  disabled,
  onChange,
}: ChoiceProps) {
  return (
    <FormControlLabel
      labelPlacement="start"
      disabled={disabled}
      control={
        <Switch
          checked={checked}
          onChange={(_, value) => onChange(value)}
        />
      }
      label={
        <>
          <Typography sx={{ fontWeight: 600 }}>{label}</Typography>
          <Typography
            variant="body2"
            color="text.secondary"
          >
            {description}
          </Typography>
        </>
      }
      sx={{ justifyContent: "space-between", gap: 2, mx: 0, py: 0.75 }}
    />
  );
}

function DeviceChoiceSwitch({
  choice,
  label,
  description,
}: (typeof deviceChoices)[number]) {
  const isOn = useDeviceChoice(choice);
  return (
    <Choice
      label={label}
      description={description}
      checked={isOn}
      onChange={(value) => setDeviceChoice(choice, value)}
    />
  );
}

function Heading({ children }: { children: string }) {
  return (
    <Typography
      variant="overline"
      color="text.secondary"
      component="h3"
      sx={{ display: "block", mt: 2.5, mb: 0.5, fontWeight: 700 }}
    >
      {children}
    </Typography>
  );
}

/** Which notifications this user gets, and how this browser shows them. */
export default function NotificationSettings() {
  const { data } = useFetchNotificationSettingsQuery();
  const [update] = useUpdateNotificationSettingsMutation();
  const { hash } = useLocation();
  const section = useRef<HTMLDivElement>(null);
  const isLoaded = Boolean(data);

  // The bell links here. The page is only long enough to scroll to once this has loaded
  useEffect(() => {
    if (hash === "#notifications" && isLoaded)
      section.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hash, isLoaded]);

  const toggle = (kind: string, isOn: boolean) => {
    if (!data) return;
    const muted = isOn
      ? data.muted.filter((x) => x !== kind)
      : [...data.muted, kind];
    update({ muted });
  };

  const renderKinds = (title: string, kinds: NotificationKind[]) =>
    kinds.length > 0 && (
      <>
        <Heading>{title}</Heading>
        {kinds.map((kind) => (
          <Choice
            key={kind.name}
            label={kind.label}
            description={kind.description}
            checked={kind.isAlwaysOn || !data?.muted.includes(kind.name)}
            disabled={kind.isAlwaysOn}
            onChange={(value) => toggle(kind.name, value)}
          />
        ))}
      </>
    );

  return (
    <Box
      ref={section}
      id="notifications"
      sx={{ scrollMarginTop: 96 }}
    >
      <AccountSection
        title="Notifications"
        description="What shows up in the bell at the top."
      >
        {data ? (
          <Box sx={{ display: "grid" }}>
            {renderKinds(
              "Your orders and account",
              data.kinds.filter((x) => !x.forAdmins),
            )}
            {renderKinds(
              "Running the shop",
              data.kinds.filter((x) => x.forAdmins),
            )}
            <Heading>On this device</Heading>
            {deviceChoices.map((x) => (
              <DeviceChoiceSwitch
                key={x.choice}
                {...x}
              />
            ))}
          </Box>
        ) : (
          <Skeleton
            variant="rounded"
            height={360}
            sx={{ mt: 2.5 }}
          />
        )}
      </AccountSection>
    </Box>
  );
}
