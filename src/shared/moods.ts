export type MoodId =
  | 'joyful'
  | 'happy'
  | 'peaceful'
  | 'sad'
  | 'hurt'
  | 'angry'
  | 'anxious'
  | 'tired'
  | 'grateful'
  | 'lonely'
  | 'uncertain';

export interface MoodDefinition {
  id: MoodId;
  emoji: string;
  label: string;
  valence: number;
  tintLight: string;
  tintDark: string;
  dotColor: string;
}

export const MOOD_LIST: MoodDefinition[] = [
  { id: 'joyful', emoji: '😊', label: 'Vui vẻ', valence: 4.5, tintLight: '#EDF3E8', tintDark: '#263022', dotColor: '#7B996B' },
  { id: 'happy', emoji: '🥰', label: 'Hạnh phúc', valence: 5, tintLight: '#F6ECE9', tintDark: '#352623', dotColor: '#C9897B' },
  { id: 'peaceful', emoji: '😌', label: 'Bình yên', valence: 4.2, tintLight: '#EAF0EC', tintDark: '#222C28', dotColor: '#8CA597' },
  { id: 'sad', emoji: '😔', label: 'Buồn', valence: 2, tintLight: '#E8ECF1', tintDark: '#222831', dotColor: '#7B8FA6' },
  { id: 'hurt', emoji: '😢', label: 'Tổn thương', valence: 1.5, tintLight: '#EFE9EE', tintDark: '#2D242C', dotColor: '#9E7D96' },
  { id: 'angry', emoji: '😡', label: 'Tức giận', valence: 1.8, tintLight: '#F4E8E6', tintDark: '#332321', dotColor: '#B87166' },
  { id: 'anxious', emoji: '😰', label: 'Lo lắng', valence: 2.2, tintLight: '#F2EEE5', tintDark: '#2E2B21', dotColor: '#B59E6E' },
  { id: 'tired', emoji: '😴', label: 'Mệt mỏi', valence: 2.5, tintLight: '#ECEAE6', tintDark: '#282724', dotColor: '#968F85' },
  { id: 'grateful', emoji: '❤️', label: 'Biết ơn', valence: 4.8, tintLight: '#F5EAE8', tintDark: '#332423', dotColor: '#C27D76' },
  { id: 'lonely', emoji: '🌧️', label: 'Cô đơn', valence: 1.9, tintLight: '#E7ECEF', tintDark: '#21272B', dotColor: '#7A8E99' },
  { id: 'uncertain', emoji: '🤍', label: 'Không rõ cảm xúc', valence: 3, tintLight: '#EFECE7', tintDark: '#2B2926', dotColor: '#A8A196' },
];

export const MOOD_MAP: Record<MoodId, MoodDefinition> = MOOD_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<MoodId, MoodDefinition>
);

export const DAILY_QUOTES: { text: string; author: string }[] = [
  { text: 'Viết vài dòng trước khi đi ngủ giúp đầu óc nhẹ hơn hẳn sau một ngày nhiều việc.', author: 'Ghi chú nhỏ' },
  { text: 'Không phải ngày nào cũng cần làm điều lớn lao, đôi khi hoàn thành trọn vẹn một ngày bình thường đã là đủ.', author: 'Ghi chú nhỏ' },
  { text: 'Khi thấy rối, thử viết hết những gì đang nghĩ ra giấy xem mọi chuyện rõ ràng hơn không.', author: 'Ghi chú nhỏ' },
  { text: 'Có những chuyện khó nói thành lời, nhưng viết ra cho riêng mình đọc lại thấy dễ thở hơn.', author: 'Ghi chú nhỏ' },
  { text: 'Giữ lại một chút kỷ niệm nhỏ mỗi ngày, sau này đọc lại sẽ thấy mình đã đi qua nhiều thế nào.', author: 'Ghi chú nhỏ' },
  { text: 'Hôm nay mệt thì nghỉ sớm một chút, ngày mai mọi thứ lại bắt đầu tiếp.', author: 'Ghi chú nhỏ' },
  { text: 'Ghi lại cả những ngày vui lẫn những ngày chông chênh để nhớ mình đã từng cảm thấy gì.', author: 'Ghi chú nhỏ' },
  { text: 'Đọc lại nhật ký cũ đôi khi giống như nói chuyện với chính mình của vài tháng trước.', author: 'Ghi chú nhỏ' },
];

export function getQuoteForDate(date = new Date()): { text: string; author: string } {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
  return DAILY_QUOTES[dayOfYear % DAILY_QUOTES.length];
}

export const SUGGESTED_TAGS = [
  'Suy tư',
  'Công việc',
  'Gia đình',
  'Tình cảm',
  'Sức khỏe',
  'Biết ơn',
  'Buổi sáng',
  'Đêm muộn',
  'Kỷ niệm',
];

export type UserRole = 'member' | 'admin';
export type UserStatus = 'active' | 'locked';
export type PostVisibility = 'public' | 'private' | 'draft';

export type FontOptionId = 'be-vietnam' | 'lora' | 'playfair' | 'jakarta';

export interface ReadingPreferences {
  fontFamily: FontOptionId;
  fontSize: number; // 14..22
  lineHeight: number; // 1.5 | 1.75 | 2.0
  maxWidth: 'narrow' | 'medium' | 'wide';
  readableMode: boolean;
}

export const DEFAULT_READING_PREFS: ReadingPreferences = {
  fontFamily: 'be-vietnam',
  fontSize: 16,
  lineHeight: 1.75,
  maxWidth: 'medium',
  readableMode: false,
};

export const FONT_OPTIONS: { id: FontOptionId; label: string; css: string }[] = [
  { id: 'be-vietnam', label: 'Be Vietnam Pro (Mặc định)', css: "'Be Vietnam Pro', system-ui, sans-serif" },
  { id: 'lora', label: 'Lora (Chữ có chân)', css: "'Lora', Georgia, serif" },
  { id: 'playfair', label: 'Playfair Display (Cổ điển)', css: "'Playfair Display', Georgia, serif" },
  { id: 'jakarta', label: 'Plus Jakarta Sans (Gọn mắt)', css: "'Plus Jakarta Sans', system-ui, sans-serif" },
];

export interface MediaAttachment {
  id: string;
  originalName: string;
  mimeType: string;
}

export interface DiaryEntry {
  id: string;
  userId: string;
  title: string;
  content: string;
  entryDate: string;
  moods: MoodId[];
  tags: string[];
  images: MediaAttachment[];
  voiceRecordingId: string | null;
  visibility: PostVisibility;
  isPrivate: boolean;
  isFavorite: boolean;
  isFeatured?: boolean;
  hiddenByAdmin?: boolean;
  likesCount?: number;
  commentsCount?: number;
  wordCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PublicAuthorSummary {
  id: string;
  displayName: string;
  avatarId: string | null;
  bio: string;
  joinedAt: string;
}

export interface CommunityPost extends DiaryEntry {
  author: PublicAuthorSummary;
  likedByMe: boolean;
  bookmarkedByMe: boolean;
  likesCount: number;
  commentsCount: number;
}

export interface PostComment {
  id: string;
  entryId: string;
  userId: string;
  content: string;
  createdAt: string;
  likesCount: number;
  likedByMe: boolean;
  author: {
    id: string;
    displayName: string;
    avatarId: string | null;
  };
}

export interface PublicProfileData {
  id: string;
  displayName: string;
  avatarId: string | null;
  bio: string;
  joinedAt: string;
  publicPostCount: number;
  followersCount: number;
  followingCount: number;
  isFollowing: boolean;
  posts: CommunityPost[];
}

export interface DiaryDraft {
  editingEntryId: string | null;
  title: string;
  content: string;
  entryDate: string;
  moods: MoodId[];
  tags: string[];
  images: MediaAttachment[];
  visibility: PostVisibility;
  isPrivate: boolean;
  updatedAt: string;
}

export interface VoiceRecording {
  id: string;
  userId: string;
  title: string;
  transcript: string;
  mimeType: string;
  durationSeconds: number;
  moods: MoodId[];
  recordedDate: string;
  diaryEntryId: string | null;
  createdAt: string;
}

export interface SitePlaylist {
  id: string;
  name: string;
  description: string;
  sortOrder: number;
  createdAt: string;
}

export interface SiteMusicTrack {
  id: string;
  title: string;
  artist: string;
  playlistId: string | null;
  coverMediaId: string | null;
  mimeType: string;
  sizeBytes: number;
  durationSeconds: number;
  audioUrl?: string | null;
  sortOrder: number;
  isEnabled: boolean;
  isDefault: boolean;
  createdAt: string;
}

export interface MusicTrack {
  id: string;
  userId: string;
  title: string;
  artist: string;
  mimeType: string;
  sizeBytes: number;
  durationSeconds: number;
  createdAt: string;
}

export type ThemePresetId = 'cream-minimal' | 'sage-green' | 'soft-pink' | 'midnight-blue' | 'warm-beige';

export interface SiteAppearanceConfig {
  preset: ThemePresetId;
  primaryColor: string;
  bgColor: string;
  textColor: string;
  buttonColor: string;
  cardColor: string;
  borderColor: string;
  defaultFont: FontOptionId;
  useSharedBg: boolean;
  homeBgType: 'default' | 'solid' | 'gradient' | 'image';
  homeBgValue: string;
  homeBgMediaId: string | null;
  communityBgType: 'default' | 'solid' | 'gradient' | 'image';
  communityBgValue: string;
  communityBgMediaId: string | null;
  overlayOpacity: number; // 0..0.85
  bgBrightness: number; // 50..130
  bgBlur?: number; // 0..12
}

export interface SiteBrandingConfig {
  siteName: string;
  slogan: string;
  heroGreeting: string;
  heroDescription: string;
  logoMediaId: string | null;
}

export const THEME_PRESETS: Record<
  ThemePresetId,
  {
    label: string;
    primaryColor: string;
    bgColor: string;
    textColor: string;
    buttonColor: string;
    cardColor: string;
    borderColor: string;
    isDark?: boolean;
  }
> = {
  'cream-minimal': {
    label: 'Kem sáng',
    primaryColor: '#5B6E52',
    bgColor: '#FAF8F3',
    textColor: '#2F2D2A',
    buttonColor: '#5B6E52',
    cardColor: '#FFFFFF',
    borderColor: '#E5DED4',
  },
  'sage-green': {
    label: 'Xanh lá dịu',
    primaryColor: '#4D6447',
    bgColor: '#F1F5EE',
    textColor: '#263024',
    buttonColor: '#4D6447',
    cardColor: '#FAFDF8',
    borderColor: '#D6E0D0',
  },
  'soft-pink': {
    label: 'Hồng nhạt',
    primaryColor: '#9E6166',
    bgColor: '#FBF5F5',
    textColor: '#36292A',
    buttonColor: '#9E6166',
    cardColor: '#FFFFFF',
    borderColor: '#EEDCDC',
  },
  'midnight-blue': {
    label: 'Xanh tối',
    primaryColor: '#7FA3C9',
    bgColor: '#131A26',
    textColor: '#E9EEF6',
    buttonColor: '#4E6E91',
    cardColor: '#1B2433',
    borderColor: '#2D3A4F',
    isDark: true,
  },
  'warm-beige': {
    label: 'Be ấm',
    primaryColor: '#7A6552',
    bgColor: '#F4EDE3',
    textColor: '#332B24',
    buttonColor: '#7A6552',
    cardColor: '#FCF9F4',
    borderColor: '#E2D6C5',
  },
};

export const DEFAULT_APPEARANCE: SiteAppearanceConfig = {
  preset: 'cream-minimal',
  primaryColor: '#5B6E52',
  bgColor: '#FAF8F3',
  textColor: '#2F2D2A',
  buttonColor: '#5B6E52',
  cardColor: '#FFFFFF',
  borderColor: '#E5DED4',
  defaultFont: 'be-vietnam',
  useSharedBg: true,
  homeBgType: 'default',
  homeBgValue: '',
  homeBgMediaId: null,
  communityBgType: 'default',
  communityBgValue: '',
  communityBgMediaId: null,
  overlayOpacity: 0.25,
  bgBrightness: 100,
  bgBlur: 0,
};

export const DEFAULT_BRANDING: SiteBrandingConfig = {
  siteName: 'Góc Riêng',
  slogan: 'Viết cho mình, sẻ chia cùng mọi người.',
  heroGreeting: 'Hôm nay của bạn thế nào?',
  heroDescription: 'Nơi ghi lại nhật ký hằng ngày, theo dõi tâm trạng và chia sẻ câu chuyện khi bạn muốn.',
  logoMediaId: null,
};

export type NotificationType = 'post_like' | 'comment_like' | 'post_bookmark' | 'comment' | 'follow';

export interface NotificationPreferences {
  inAppEnabled: boolean;
  postLikes: boolean;
  commentLikes: boolean;
  postBookmarks: boolean;
  comments?: boolean;
  soundEnabled: boolean;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  inAppEnabled: true,
  postLikes: true,
  commentLikes: true,
  postBookmarks: true,
  comments: true,
  soundEnabled: true,
};

export interface AppNotification {
  id: string;
  recipientId: string;
  actorId: string;
  type: NotificationType;
  entryId: string | null;
  commentId: string | null;
  postTitle: string;
  commentExcerpt: string;
  isRead: boolean;
  createdAt: string;
  actor: {
    id: string;
    displayName: string;
    avatarId: string | null;
  };
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  avatarId: string | null;
  bio: string;
  role: UserRole;
  status: UserStatus;
  theme: 'light' | 'dark';
  readingPrefs: ReadingPreferences;
  notificationPrefs: NotificationPreferences;
  createdAt: string;
}
