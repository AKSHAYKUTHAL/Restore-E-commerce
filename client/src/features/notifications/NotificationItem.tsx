import {
  CheckCircleOutline,
  CreditCardOff,
  CurrencyExchange,
  LocalShippingOutlined,
  LockOutlined,
  MailOutline,
  NotificationsNone,
  RateReviewOutlined,
  ChatBubbleOutline,
  RemoveShoppingCart,
  ReportProblemOutlined,
  ShoppingBagOutlined,
  TaskAlt,
  TimerOffOutlined,
  TrendingDown,
  Inventory2Outlined,
  AssignmentReturnOutlined,
} from "@mui/icons-material";
import { Box, ButtonBase, Typography, type SvgIconProps } from "@mui/material";
import type { ComponentType } from "react";
import { Link } from "react-router-dom";
import type { AppNotification } from "../../app/models/notification";
import { timeAgo } from "../../lib/dates";
import { useMarkReadMutation } from "./notificationsApi";

type Tone = "good" | "problem" | "plain";

const looks: Record<string, { icon: ComponentType<SvgIconProps>; tone: Tone }> =
  {
    OrderConfirmed: { icon: CheckCircleOutline, tone: "good" },
    PaymentFailed: { icon: CreditCardOff, tone: "problem" },
    OrderShipped: { icon: LocalShippingOutlined, tone: "plain" },
    OrderDelivered: { icon: TaskAlt, tone: "good" },
    OrderRefunded: { icon: CurrencyExchange, tone: "plain" },
    PasswordChanged: { icon: LockOutlined, tone: "plain" },
    NewOrder: { icon: ShoppingBagOutlined, tone: "good" },
    CheckPayment: { icon: ReportProblemOutlined, tone: "problem" },
    FailedPayment: { icon: CreditCardOff, tone: "problem" },
    LowStock: { icon: TrendingDown, tone: "plain" },
    OutOfStock: { icon: RemoveShoppingCart, tone: "problem" },
    EmailFailed: { icon: MailOutline, tone: "problem" },
    OrderReleased: { icon: TimerOffOutlined, tone: "plain" },
    NewReview: { icon: RateReviewOutlined, tone: "plain" },
    ReviewReply: { icon: ChatBubbleOutline, tone: "plain" },
    BackInStock: { icon: Inventory2Outlined, tone: "good" },
    ReturnUpdate: { icon: AssignmentReturnOutlined, tone: "plain" },
    ReturnRequested: { icon: AssignmentReturnOutlined, tone: "plain" },
  };

const toneColors: Record<Tone, string> = {
  good: "success.main",
  problem: "error.main",
  plain: "primary.main",
};

type Props = {
  notification: AppNotification;
  // Such as closing the bell
  onOpen?: () => void;
};

/** One notification. Opening it marks it as read. */
export default function NotificationItem({ notification, onOpen }: Props) {
  const [markRead] = useMarkReadMutation();
  const { icon: Icon, tone } = looks[notification.kind] ?? {
    icon: NotificationsNone,
    tone: "plain",
  };

  const open = () => {
    if (!notification.isRead) markRead(notification.id);
    onOpen?.();
  };

  return (
    <ButtonBase
      {...(notification.link
        ? { component: Link, to: notification.link }
        : { component: "div" })}
      onClick={open}
      sx={{
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "flex-start",
        gap: 1.5,
        width: "100%",
        px: 2,
        py: 1.5,
        textAlign: "left",
        color: "text.primary",
        textDecoration: "none",
        bgcolor: notification.isRead ? undefined : "action.hover",
        transition: "background-color .2s",
        "&:hover": { bgcolor: "action.selected" },
      }}
    >
      <Box
        sx={{
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
          width: 36,
          height: 36,
          borderRadius: "50%",
          color: toneColors[tone],
          bgcolor: "background.default",
        }}
      >
        <Icon fontSize="small" />
      </Box>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography
          sx={{
            fontWeight: notification.isRead ? 500 : 700,
            lineHeight: 1.35,
            overflowWrap: "anywhere",
          }}
        >
          {notification.title}
        </Typography>
        {notification.text && (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 0.25, overflowWrap: "anywhere" }}
          >
            {notification.text}
          </Typography>
        )}
        <Typography
          variant="caption"
          color="text.secondary"
          component="time"
          dateTime={notification.createdAt}
          title={new Date(notification.createdAt).toLocaleString()}
          sx={{ display: "block", mt: 0.5 }}
        >
          {timeAgo(notification.createdAt)}
        </Typography>
      </Box>
      {!notification.isRead && (
        <Box
          role="img"
          aria-label="Unread"
          sx={{
            flexShrink: 0,
            width: 9,
            height: 9,
            mt: 0.75,
            borderRadius: "50%",
            bgcolor: "error.main",
          }}
        />
      )}
    </ButtonBase>
  );
}
