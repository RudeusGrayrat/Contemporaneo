export type UserRole = "guest" | "user" | "member" | "creator" | "admin";

export type AccountStatus = "active" | "pending_email" | "suspended" | "deleted";

export type Instrument =
  | "piano"
  | "guitar"
  | "bass"
  | "violin"
  | "voice"
  | "ukulele"
  | "drums"
  | "other";

export type SkillLevel = "beginner" | "intermediate" | "advanced" | "professional";

export type ContentAccess = "free" | "registered" | "premium" | "one_time_purchase";

export type WorkStatus = "draft" | "review" | "published" | "archived";

export type AssetKind =
  | "cover"
  | "score_pdf"
  | "musicxml"
  | "midi"
  | "audio"
  | "video"
  | "tablature"
  | "lyrics_chords"
  | "backing_track";

export type PurchaseStatus = "pending" | "paid" | "failed" | "refunded";

export interface SocialLink {
  id: string;
  label: string;
  url: string;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  roles: UserRole[];
  subscriptionTier: "free" | "plus" | "pro";
  creatorStatus: "none" | "pending" | "active" | "suspended";
  status: AccountStatus;
  bio?: string;
  avatarUrl?: string;
  instruments: Instrument[];
  links: SocialLink[];
  createdAt: string;
  updatedAt: string;
}

export interface MusicWork {
  id: string;
  slug: string;
  title: string;
  composer?: string;
  arrangerId: string;
  summary: string;
  instruments: Instrument[];
  level: SkillLevel;
  access: ContentAccess;
  status: WorkStatus;
  coverUrl?: string;
  priceCents?: number;
  createdAt: string;
  updatedAt: string;
}

export interface WorkAsset {
  id: string;
  workId: string;
  kind: AssetKind;
  label: string;
  url: string;
  isDownloadable: boolean;
  createdAt: string;
}

export interface Comment {
  id: string;
  workId: string;
  authorId: string;
  body: string;
  parentId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Purchase {
  id: string;
  userId: string;
  workId?: string;
  planId?: string;
  status: PurchaseStatus;
  amountCents: number;
  createdAt: string;
}
