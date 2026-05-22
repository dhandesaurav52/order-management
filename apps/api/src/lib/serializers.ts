import type {
  ChatMessage,
  ChatThread,
  Notification,
  Signal,
  Subscription,
  User,
} from "@prisma/client";

export function isPremiumSubscription(subscription?: Subscription | null) {
  return Boolean(
    subscription &&
      ["PREMIUM", "VIP"].includes(subscription.plan) &&
      ["ACTIVE", "TRIAL"].includes(subscription.status),
  );
}

export function serializeUser(
  user: User & {
    subscription?: Subscription | null;
  },
) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    avatarUrl: user.avatarUrl,
    role: user.role,
    emailVerified: user.emailVerified,
    locale: user.locale,
    timezone: user.timezone,
    referralCode: user.referralCode,
    subscriptionPlan: user.subscription?.plan ?? "FREE",
    subscriptionStatus: user.subscription?.status ?? "INACTIVE",
    isPremium: isPremiumSubscription(user.subscription),
    createdAt: user.createdAt,
    lastSeenAt: user.lastSeenAt,
  };
}

export function serializeSignal(
  signal: Signal & {
    createdBy?: Pick<User, "id" | "fullName">;
    bookmarks?: { userId: string }[];
    likes?: { userId: string }[];
  },
  currentUserId?: string,
) {
  return {
    ...signal,
    createdBy: signal.createdBy,
    bookmarkCount: signal.bookmarks?.length ?? 0,
    likeCount: signal.likes?.length ?? 0,
    isBookmarked: signal.bookmarks?.some((bookmark) => bookmark.userId === currentUserId) ?? false,
    isLiked: signal.likes?.some((like) => like.userId === currentUserId) ?? false,
  };
}

export function serializeNotification(notification: Notification) {
  return {
    ...notification,
    isRead: Boolean(notification.readAt),
  };
}

export function serializeThread(thread: ChatThread & { user?: Pick<User, "id" | "fullName" | "email"> }) {
  return {
    ...thread,
    unreadCount: 0,
    user: thread.user,
  };
}

export function serializeMessage(message: ChatMessage & { sender?: Pick<User, "id" | "fullName" | "email"> }) {
  return {
    ...message,
    sender: message.sender,
  };
}

