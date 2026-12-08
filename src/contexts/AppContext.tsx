import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { CheckCircle2, AlertCircle, Info, WifiOff, X } from 'lucide-react';
import { auth, getFriendlyFirebaseErrorMessage, googleProvider } from '../lib/firebase';
import { fetchChunkedAudioBlobUrl } from '../lib/firebaseMedia';
import {
  checkHasAnyAdmin,
  deleteNotificationDoc,
  fetchPublicMusicOnce,
  fetchSiteSettingsOnce,
  fetchUserNotificationsOnce,
  markAllNotificationsReadDocs,
  markNotificationReadDoc,
  subscribePublicFeedSignal,
  subscribePublicMusicTracks,
  subscribeSiteSettings,
  subscribeUserNotifications,
  syncAuthenticatedUser,
  updateMyProfile,
} from '../lib/firebaseService';
import {
  DEFAULT_APPEARANCE,
  DEFAULT_BRANDING,
  DEFAULT_NOTIFICATION_PREFS,
  DEFAULT_READING_PREFS,
  FONT_OPTIONS,
  THEME_PRESETS,
  type AppNotification,
  type NotificationPreferences,
  type ReadingPreferences,
  type SiteAppearanceConfig,
  type SiteBrandingConfig,
  type SiteMusicTrack,
  type SitePlaylist,
  type UserProfile,
} from '../shared/moods';

export type PageId =
  | 'home'
  | 'community'
  | 'diary'
  | 'voice'
  | 'dashboard'
  | 'memories'
  | 'profile'
  | 'account'
  | 'admin'
  | 'forgot-password';

export type RepeatMode = 'off' | 'all' | 'one';

interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface ConfirmOptions {
  title: string;
  description: string;
  confirmLabel?: string;
  dangerous?: boolean;
  onConfirm: () => Promise<void> | void;
}

interface AppContextValue {
  user: UserProfile | null;
  authLoading: boolean;
  hasAdmin: boolean;
  currentPage: PageId;
  navigate: (
    page: PageId,
    opts?: { editEntryId?: string | null; prefillDate?: string | null; profileUserId?: string | null }
  ) => void;
  editEntryId: string | null;
  setEditEntryId: (id: string | null) => void;
  prefillDate: string | null;
  setPrefillDate: (date: string | null) => void;
  profileUserId: string | null;
  authModalOpen: boolean;
  authModalReason: string | null;
  authModalInitialMode: 'login' | 'register';
  openAuthModal: (reason?: string, mode?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  avatarModalOpen: boolean;
  openAvatarModal: () => void;
  closeAvatarModal: () => void;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  updateUserState: (user: UserProfile) => void;
  refreshMe: () => Promise<void>;
  toggleTheme: () => Promise<void>;
  readingPrefs: ReadingPreferences;
  updateReadingPrefs: (prefs: ReadingPreferences) => Promise<void>;
  readingPanelOpen: boolean;
  setReadingPanelOpen: (open: boolean) => void;
  guestTheme: 'light' | 'dark';
  toggleGuestOrUserTheme: () => Promise<void>;
  appearance: SiteAppearanceConfig;
  branding: SiteBrandingConfig;
  refreshSiteConfig: (opts?: { throwOnError?: boolean }) => Promise<void>;
  sitePlaylists: SitePlaylist[];
  siteTracks: SiteMusicTrack[];
  refreshSiteMusic: (opts?: { throwOnError?: boolean }) => Promise<void>;
  currentTrack: SiteMusicTrack | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  repeatMode: RepeatMode;
  isShuffle: boolean;
  playTrack: (trackId: string) => void;
  togglePlay: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  seekTo: (time: number) => void;
  setVolume: (vol: number) => void;
  cycleRepeatMode: () => void;
  toggleShuffle: () => void;
  notifications: AppNotification[];
  unreadNotificationCount: number;
  notificationsLoading: boolean;
  refreshNotifications: (opts?: { silent?: boolean; throwOnError?: boolean }) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  updateNotificationPrefs: (prefs: NotificationPreferences) => Promise<void>;
  pendingPostTarget: { postId: string; commentId?: string | null } | null;
  openCommunityPost: (postId: string, commentId?: string | null) => void;
  clearPendingPostTarget: () => void;
  communityVersion: number;
  musicVersion: number;
  siteVersion: number;
  profileVersion: number;
  isOnline: boolean;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  confirmAction: (opts: ConfirmOptions) => void;
}

const LOCAL_READING_KEY = 'gocrieng_reading_prefs';
const LOCAL_THEME_KEY = 'gocrieng_guest_theme';

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

function getStoredGuestReadingPrefs(): ReadingPreferences {
  try {
    const raw = localStorage.getItem(LOCAL_READING_KEY);
    if (!raw) return { ...DEFAULT_READING_PREFS };
    const parsed = JSON.parse(raw) as Partial<ReadingPreferences>;
    return {
      ...DEFAULT_READING_PREFS,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_READING_PREFS };
  }
}

function playGentleNotificationChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(523.25, now);
    osc2.frequency.setValueAtTime(659.25, now + 0.08);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc1.stop(now + 0.18);
    osc2.start(now + 0.08);
    osc2.stop(now + 0.38);
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 500);
  } catch {
    // Ignore unsupported AudioContext
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [hasAdmin, setHasAdmin] = useState(true);

  const [currentPage, setCurrentPage] = useState<PageId>('home');
  const [editEntryId, setEditEntryId] = useState<string | null>(null);
  const [prefillDate, setPrefillDate] = useState<string | null>(null);
  const [profileUserId, setProfileUserId] = useState<string | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalReason, setAuthModalReason] = useState<string | null>(null);
  const [authModalInitialMode, setAuthModalInitialMode] = useState<'login' | 'register'>('login');
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [readingPanelOpen, setReadingPanelOpen] = useState(false);

  const [guestTheme, setGuestTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem(LOCAL_THEME_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [readingPrefs, setReadingPrefs] = useState<ReadingPreferences>(() =>
    getStoredGuestReadingPrefs()
  );

  const [appearance, setAppearance] = useState<SiteAppearanceConfig>(DEFAULT_APPEARANCE);
  const [branding, setBranding] = useState<SiteBrandingConfig>(DEFAULT_BRANDING);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmOptions | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [pendingPostTarget, setPendingPostTarget] = useState<{
    postId: string;
    commentId?: string | null;
  } | null>(null);
  const soundEnabledRef = useRef(DEFAULT_NOTIFICATION_PREFS.soundEnabled);
  const notifPrefsRef = useRef<NotificationPreferences>(DEFAULT_NOTIFICATION_PREFS);
  useEffect(() => {
    soundEnabledRef.current = user?.notificationPrefs?.soundEnabled ?? true;
    notifPrefsRef.current = user?.notificationPrefs ?? DEFAULT_NOTIFICATION_PREFS;
  }, [user?.notificationPrefs]);

  const [sitePlaylists, setSitePlaylists] = useState<SitePlaylist[]>([]);
  const [siteTracks, setSiteTracks] = useState<SiteMusicTrack[]>([]);
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.75);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [isShuffle, setIsShuffle] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const loadedTrackIdRef = useRef<string | null>(null);

  const [communityVersion, setCommunityVersion] = useState(0);
  const [musicVersion, setMusicVersion] = useState(0);
  const [siteVersion, setSiteVersion] = useState(0);
  const [profileVersion, setProfileVersion] = useState(0);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const activeTheme: 'light' | 'dark' = user
    ? user.theme
    : THEME_PRESETS[appearance.preset]?.isDark
      ? 'dark'
      : guestTheme;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', activeTheme === 'dark');
  }, [activeTheme]);

  useEffect(() => {
    const root = document.documentElement;
    const fontList = Array.isArray(FONT_OPTIONS) ? FONT_OPTIONS : [];
    const defaultFontCss =
      fontList.find((f) => f.id === appearance?.defaultFont)?.css ||
      fontList[0]?.css ||
      "'Be Vietnam Pro', system-ui, sans-serif";
    root.style.setProperty('--site-font-body', defaultFontCss);

    if (activeTheme === 'light') {
      root.style.setProperty('--bg-canvas', appearance.bgColor || '#FAF8F3');
      root.style.setProperty('--bg-surface', appearance.cardColor || '#FFFFFF');
      root.style.setProperty('--text-primary', appearance.textColor || '#2F2D2A');
      root.style.setProperty('--btn-bg', appearance.buttonColor || '#5B6E52');
      root.style.setProperty('--accent-sage-deep', appearance.primaryColor || '#5B6E52');
      root.style.setProperty('--border-hairline', appearance.borderColor || '#E5DED4');
    } else {
      root.style.removeProperty('--bg-canvas');
      root.style.removeProperty('--bg-surface');
      root.style.removeProperty('--text-primary');
      root.style.removeProperty('--btn-bg');
      root.style.removeProperty('--accent-sage-deep');
      root.style.removeProperty('--border-hairline');
    }
  }, [activeTheme, appearance]);

  useEffect(() => {
    const root = document.documentElement;
    const fontList = Array.isArray(FONT_OPTIONS) ? FONT_OPTIONS : [];
    const fontCss =
      fontList.find((f) => f.id === readingPrefs?.fontFamily)?.css ||
      fontList[0]?.css ||
      "'Be Vietnam Pro', system-ui, sans-serif";
    root.style.setProperty('--reading-font', fontCss);
    root.style.setProperty('--reading-size', `${readingPrefs.fontSize}px`);
    root.style.setProperty('--reading-line-height', String(readingPrefs.lineHeight));
    root.style.setProperty(
      '--reading-letter-spacing',
      readingPrefs.readableMode ? '0.015em' : '0em'
    );
  }, [readingPrefs]);

  const applyMusicList = useCallback(
    (playlists: SitePlaylist[] | undefined, tracks: SiteMusicTrack[] | undefined) => {
      const safePlaylists = Array.isArray(playlists) ? playlists : [];
      const safeTracks = Array.isArray(tracks) ? tracks : [];
      setSitePlaylists(safePlaylists);
      setSiteTracks(safeTracks);
      if (loadedTrackIdRef.current && !safeTracks.some((t) => t.id === loadedTrackIdRef.current)) {
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.removeAttribute('src');
          audioRef.current.load();
        }
        loadedTrackIdRef.current = null;
        setIsPlaying(false);
        setCurrentTime(0);
        setDuration(0);
      }
      setCurrentTrackId((prev) => {
        if (prev && safeTracks.some((t) => t.id === prev)) return prev;
        const def = safeTracks.find((t) => t.isDefault) || safeTracks[0];
        return def?.id ?? null;
      });
    },
    []
  );

  const refreshSiteConfig = useCallback(async (opts?: { throwOnError?: boolean }) => {
    try {
      const res = await fetchSiteSettingsOnce();
      setAppearance(res.appearance);
      setBranding(res.branding);
      setHasAdmin(res.hasAdmin);
      document.title = `${res.branding.siteName} – My Private Space`;
    } catch (err) {
      if (opts?.throwOnError) throw err;
    }
  }, []);

  const refreshSiteMusic = useCallback(
    async (opts?: { throwOnError?: boolean }) => {
      try {
        const res = await fetchPublicMusicOnce();
        applyMusicList(res.playlists, res.tracks);
      } catch (err) {
        if (opts?.throwOnError) throw err;
      }
    },
    [applyMusicList]
  );

  const refreshMe = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) {
      setUser(null);
      return;
    }
    try {
      const synced = await syncAuthenticatedUser(current);
      setUser(synced);
      setReadingPrefs(synced.readingPrefs);
      if (synced.role === 'admin') setHasAdmin(true);
    } catch (err) {
      showToast(
        getFriendlyFirebaseErrorMessage(err, 'Không thể làm mới thông tin tài khoản.'),
        'error'
      );
      setUser(null);
    }
  }, [showToast]);

  const refreshNotifications = useCallback(
    async (opts?: { silent?: boolean; throwOnError?: boolean }) => {
      if (!user) {
        setNotifications([]);
        setUnreadNotificationCount(0);
        return;
      }
      if (!opts?.silent) setNotificationsLoading(true);
      try {
        const res = await fetchUserNotificationsOnce(user.id, 120);
        setNotifications(res.notifications);
        setUnreadNotificationCount(res.unreadCount);
      } catch (err) {
        if (opts?.throwOnError) throw err;
      } finally {
        if (!opts?.silent) setNotificationsLoading(false);
      }
    },
    [user]
  );

  // Firebase Auth listener
  useEffect(() => {
    let active = true;
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!active) return;
      if (!fbUser) {
        setUser(null);
        setNotifications([]);
        setUnreadNotificationCount(0);
        setReadingPrefs(getStoredGuestReadingPrefs());
        setAuthLoading(false);
        return;
      }

      try {
        const profile = await syncAuthenticatedUser(fbUser);
        if (!active) return;
        setUser(profile);
        setReadingPrefs(profile.readingPrefs);
        if (profile.role === 'admin') setHasAdmin(true);
      } catch (err) {
        if (!active) return;
        setUser(null);
        showToast(
          getFriendlyFirebaseErrorMessage(err, 'Không thể xác thực tài khoản Google.'),
          'error'
        );
      } finally {
        if (active) setAuthLoading(false);
      }
    });

    checkHasAnyAdmin().then((v) => {
      if (active) setHasAdmin(v);
    });

    return () => {
      active = false;
      unsub();
    };
  }, [showToast]);

  // Real-time Firestore listeners for shared site appearance/branding, shared music library, and community feed
  useEffect(() => {
    const unsubSite = subscribeSiteSettings(
      (nextAppearance) => {
        setAppearance(nextAppearance);
        setSiteVersion((v) => v + 1);
      },
      (nextBranding) => {
        setBranding(nextBranding);
        document.title = `${nextBranding.siteName} – My Private Space`;
        setSiteVersion((v) => v + 1);
      },
      () => {
        // Ignore transient Firestore listener error on siteSettings
      }
    );

    const unsubMusic = subscribePublicMusicTracks(
      (playlists, tracks) => {
        applyMusicList(playlists, tracks);
        setMusicVersion((v) => v + 1);
      },
      () => {
        // Ignore transient Firestore listener error on music tracks
      }
    );

    const unsubCommunity = subscribePublicFeedSignal(
      () => {
        setCommunityVersion((v) => v + 1);
        setProfileVersion((v) => v + 1);
      },
      () => {
        // Ignore transient Firestore listener error on community feed signal
      }
    );

    const handleOnline = () => {
      setIsOnline(true);
      void refreshSiteConfig();
      void refreshSiteMusic();
      setCommunityVersion((v) => v + 1);
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      unsubSite();
      unsubMusic();
      unsubCommunity();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [applyMusicList, refreshSiteConfig, refreshSiteMusic]);

  // Real-time Firestore listener for authenticated user notifications (only after auth resolved)
  const seenNotifIdsRef = useRef<Set<string>>(new Set());
  const notifInitRef = useRef(false);
  useEffect(() => {
    if (authLoading || !user?.id) {
      seenNotifIdsRef.current.clear();
      notifInitRef.current = false;
      return;
    }

    setNotificationsLoading(true);
    const unsub = subscribeUserNotifications(
      user.id,
      (items, unreadCount) => {
        setNotifications(items);
        setUnreadNotificationCount(unreadCount);
        setNotificationsLoading(false);

        if (!notifInitRef.current) {
          notifInitRef.current = true;
          seenNotifIdsRef.current = new Set(items.map((i) => i.id));
          if (unreadCount > 0 && notifPrefsRef.current.inAppEnabled) {
            const newestUnread = items.find((i) => !i.isRead);
            if (unreadCount === 1 && newestUnread) {
              const singleText =
                newestUnread.type === 'comment_like'
                  ? 'đã thích bình luận của bạn'
                  : newestUnread.type === 'post_bookmark'
                    ? 'đã lưu bài viết của bạn'
                    : newestUnread.type === 'comment'
                      ? 'đã bình luận bài viết của bạn'
                      : newestUnread.type === 'follow'
                        ? 'đã bắt đầu theo dõi bạn'
                        : 'đã thích bài viết của bạn';
              showToast(`${newestUnread.actor.displayName} ${singleText}`, 'info');
            } else {
              showToast(`Bạn có ${unreadCount} thông báo tương tác mới.`, 'info');
            }
          }
          return;
        }

        const prefs = notifPrefsRef.current;
        const freshUnread = items.filter((i) => {
          if (i.isRead || seenNotifIdsRef.current.has(i.id)) return false;
          if (!prefs.inAppEnabled) return false;
          if (i.type === 'post_like') return prefs.postLikes;
          if (i.type === 'comment_like') return prefs.commentLikes;
          if (i.type === 'post_bookmark') return prefs.postBookmarks;
          if (i.type === 'comment') return prefs.comments ?? true;
          return true;
        });
        items.forEach((i) => seenNotifIdsRef.current.add(i.id));

        if (freshUnread.length > 0) {
          const newest = freshUnread[0];
          if (soundEnabledRef.current) {
            playGentleNotificationChime();
          }
          const actionText =
            newest.type === 'comment_like'
              ? 'đã thích bình luận của bạn'
              : newest.type === 'post_bookmark'
                ? 'đã lưu bài viết của bạn'
                : newest.type === 'comment'
                  ? 'đã bình luận bài viết của bạn'
                  : newest.type === 'follow'
                    ? 'đã bắt đầu theo dõi bạn'
                    : 'đã thích bài viết của bạn';
          showToast(`${newest.actor.displayName} ${actionText}`, 'info');
        }
      },
      (err) => {
        console.warn('Không thể lắng nghe thông báo:', err);
        setNotificationsLoading(false);
      }
    );

    return () => {
      unsub();
    };
  }, [authLoading, showToast, user?.id]);

  const navigate = useCallback(
    (
      page: PageId,
      opts?: { editEntryId?: string | null; prefillDate?: string | null; profileUserId?: string | null }
    ) => {
      const privatePages: PageId[] = ['diary', 'voice', 'dashboard', 'memories', 'account', 'admin'];
      if (!user && privatePages.includes(page)) {
        setAuthModalReason('Đăng nhập bằng Google để viết nhật ký và lưu giữ kỷ niệm riêng tư.');
        setAuthModalOpen(true);
        return;
      }
      if (page === 'admin' && user?.role !== 'admin') {
        showToast('Chỉ Quản trị viên mới có quyền truy cập khu vực này.', 'error');
        return;
      }

      if (opts && 'editEntryId' in opts) {
        setEditEntryId(opts.editEntryId ?? null);
      } else if (page !== 'diary') {
        setEditEntryId(null);
      }
      if (opts && 'prefillDate' in opts) {
        setPrefillDate(opts.prefillDate ?? null);
      }
      if (opts && 'profileUserId' in opts) {
        setProfileUserId(opts.profileUserId ?? null);
      }
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [showToast, user]
  );

  const openAuthModal = useCallback((reason?: string, mode: 'login' | 'register' = 'login') => {
    setAuthModalReason(reason || null);
    setAuthModalInitialMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthModalReason(null);
  }, []);

  const openAvatarModal = useCallback(() => {
    if (!user) return;
    setAvatarModalOpen(true);
  }, [user]);

  const closeAvatarModal = useCallback(() => {
    setAvatarModalOpen(false);
  }, []);

  const loginWithGoogle = useCallback(async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const profile = await syncAuthenticatedUser(cred.user);
      setUser(profile);
      setReadingPrefs(profile.readingPrefs);
      if (profile.role === 'admin') setHasAdmin(true);
      setAuthModalOpen(false);
      setAuthModalReason(null);
      setCommunityVersion((v) => v + 1);
      setProfileVersion((v) => v + 1);
      showToast(`Chào mừng ${profile.displayName} đã trở về.`, 'success');
    } catch (err) {
      throw new Error(getFriendlyFirebaseErrorMessage(err, 'Không thể đăng nhập bằng Google.'));
    }
  }, [showToast]);

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
    } catch {
      // ignore
    }
    setUser(null);
    setNotifications([]);
    setUnreadNotificationCount(0);
    setEditEntryId(null);
    setReadingPrefs(getStoredGuestReadingPrefs());
    setCurrentPage((prev) =>
      ['diary', 'voice', 'dashboard', 'memories', 'account', 'admin'].includes(prev) ? 'home' : prev
    );
    setCommunityVersion((v) => v + 1);
    setProfileVersion((v) => v + 1);
    showToast('Bạn đã đăng xuất an toàn.', 'info');
  }, [showToast]);

  const markNotificationRead = useCallback(
    async (id: string) => {
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      setUnreadNotificationCount((c) => Math.max(0, c - 1));
      try {
        await markNotificationReadDoc(id);
      } catch {
        void refreshNotifications({ silent: true });
      }
    },
    [refreshNotifications]
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (!user) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadNotificationCount(0);
    try {
      await markAllNotificationsReadDocs(user.id);
    } catch {
      void refreshNotifications({ silent: true });
    }
  }, [refreshNotifications, user]);

  const deleteNotification = useCallback(
    async (id: string) => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      try {
        await deleteNotificationDoc(id);
      } catch {
        void refreshNotifications({ silent: true });
      }
    },
    [refreshNotifications]
  );

  const updateNotificationPrefs = useCallback(
    async (next: NotificationPreferences) => {
      if (!user) return;
      setUser({ ...user, notificationPrefs: next });
      try {
        const updated = await updateMyProfile(user.id, { notificationPrefs: next });
        setUser(updated);
      } catch {
        showToast('Không thể lưu cài đặt thông báo.', 'error');
      }
    },
    [showToast, user]
  );

  const openCommunityPost = useCallback(
    (postId: string, commentId?: string | null) => {
      setPendingPostTarget({ postId, commentId: commentId ?? null });
      navigate('community');
    },
    [navigate]
  );

  const clearPendingPostTarget = useCallback(() => {
    setPendingPostTarget(null);
  }, []);

  const updateUserState = useCallback((next: UserProfile) => {
    setUser(next);
    setReadingPrefs(next.readingPrefs);
  }, []);

  const toggleTheme = useCallback(async () => {
    if (!user) {
      const next = guestTheme === 'dark' ? 'light' : 'dark';
      setGuestTheme(next);
      try {
        localStorage.setItem(LOCAL_THEME_KEY, next);
      } catch {
        // ignore
      }
      return;
    }
    const nextTheme = user.theme === 'dark' ? 'light' : 'dark';
    setUser({ ...user, theme: nextTheme });
    try {
      const updated = await updateMyProfile(user.id, { theme: nextTheme });
      setUser(updated);
    } catch {
      showToast('Không thể lưu chế độ giao diện.', 'error');
    }
  }, [guestTheme, showToast, user]);

  const updateReadingPrefs = useCallback(
    async (next: ReadingPreferences) => {
      setReadingPrefs(next);
      try {
        localStorage.setItem(LOCAL_READING_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      if (user) {
        try {
          const updated = await updateMyProfile(user.id, { readingPrefs: next });
          setUser(updated);
        } catch {
          showToast('Không thể đồng bộ cài đặt chữ lên tài khoản.', 'error');
        }
      }
    },
    [showToast, user]
  );

  const loadAndPlaySiteTrack = useCallback(
    async (trackId: string, shouldPlay: boolean) => {
      const audio = audioRef.current;
      if (!audio) return;
      const safeTracks = Array.isArray(siteTracks) ? siteTracks : [];
      const track = safeTracks.find((t) => t.id === trackId);
      if (!track) return;

      try {
        if (loadedTrackIdRef.current !== trackId) {
          const resolvedUrl =
            track.audioUrl ||
            (await fetchChunkedAudioBlobUrl({
              collectionName: 'siteMusicTracks',
              docId: trackId,
              mimeType: track.mimeType,
            }));
          if (!resolvedUrl) {
            throw new Error('Không tìm thấy tệp âm thanh cho bài hát này.');
          }
          audio.src = resolvedUrl;
          audio.volume = volume;
          loadedTrackIdRef.current = trackId;
        }
        if (shouldPlay) {
          await audio.play();
          setIsPlaying(true);
        }
      } catch {
        setIsPlaying(false);
        showToast('Không thể phát bản nhạc này.', 'error');
      }
    },
    [showToast, siteTracks, volume]
  );

  const playTrack = useCallback(
    (trackId: string) => {
      setCurrentTrackId(trackId);
      void loadAndPlaySiteTrack(trackId, true);
    },
    [loadAndPlaySiteTrack]
  );

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    const safeTracks = Array.isArray(siteTracks) ? siteTracks : [];
    if (!audio || safeTracks.length === 0) return;
    if (!currentTrackId) {
      playTrack(safeTracks[0].id);
      return;
    }
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      void loadAndPlaySiteTrack(currentTrackId, true);
    }
  }, [currentTrackId, isPlaying, loadAndPlaySiteTrack, playTrack, siteTracks]);

  const nextTrack = useCallback(() => {
    const safeTracks = Array.isArray(siteTracks) ? siteTracks : [];
    if (safeTracks.length === 0) return;
    if (isShuffle && safeTracks.length > 1) {
      const candidates = safeTracks.filter((t) => t.id !== currentTrackId);
      const chosen = candidates[Math.floor(Math.random() * candidates.length)];
      if (chosen) playTrack(chosen.id);
      return;
    }
    const idx = safeTracks.findIndex((t) => t.id === currentTrackId);
    const nextIdx = idx === -1 ? 0 : (idx + 1) % safeTracks.length;
    playTrack(safeTracks[nextIdx].id);
  }, [currentTrackId, isShuffle, playTrack, siteTracks]);

  const prevTrack = useCallback(() => {
    const safeTracks = Array.isArray(siteTracks) ? siteTracks : [];
    if (safeTracks.length === 0) return;
    if (audioRef.current && audioRef.current.currentTime > 3) {
      audioRef.current.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    const idx = safeTracks.findIndex((t) => t.id === currentTrackId);
    const prevIdx = idx <= 0 ? safeTracks.length - 1 : idx - 1;
    playTrack(safeTracks[prevIdx].id);
  }, [currentTrackId, playTrack, siteTracks]);

  const seekTo = useCallback((time: number) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = time;
    setCurrentTime(time);
  }, []);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    if (audioRef.current) audioRef.current.volume = clamped;
  }, []);

  const handleTrackEnded = useCallback(() => {
    if (repeatMode === 'one' && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => setIsPlaying(false));
      return;
    }
    if (repeatMode === 'all' || isShuffle) {
      nextTrack();
      return;
    }
    const safeTracks = Array.isArray(siteTracks) ? siteTracks : [];
    const idx = safeTracks.findIndex((t) => t.id === currentTrackId);
    if (idx !== -1 && idx < safeTracks.length - 1) {
      playTrack(safeTracks[idx + 1].id);
    } else {
      setIsPlaying(false);
      setCurrentTime(0);
    }
  }, [currentTrackId, isShuffle, nextTrack, playTrack, repeatMode, siteTracks]);

  const currentTrack =
    (Array.isArray(siteTracks) ? siteTracks : []).find((t) => t.id === currentTrackId) ?? null;

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        hasAdmin,
        currentPage,
        navigate,
        editEntryId,
        setEditEntryId,
        prefillDate,
        setPrefillDate,
        profileUserId,
        authModalOpen,
        authModalReason,
        authModalInitialMode,
        openAuthModal,
        closeAuthModal,
        avatarModalOpen,
        openAvatarModal,
        closeAvatarModal,
        loginWithGoogle,
        logout,
        updateUserState,
        refreshMe,
        toggleTheme,
        readingPrefs,
        updateReadingPrefs,
        readingPanelOpen,
        setReadingPanelOpen,
        guestTheme: activeTheme,
        toggleGuestOrUserTheme: toggleTheme,
        appearance,
        branding,
        refreshSiteConfig,
        sitePlaylists,
        siteTracks,
        refreshSiteMusic,
        currentTrack,
        isPlaying,
        currentTime,
        duration,
        volume,
        repeatMode,
        isShuffle,
        playTrack,
        togglePlay,
        nextTrack,
        prevTrack,
        seekTo,
        setVolume,
        cycleRepeatMode: () =>
          setRepeatMode((m) => (m === 'all' ? 'one' : m === 'one' ? 'off' : 'all')),
        toggleShuffle: () => setIsShuffle((v) => !v),
        notifications,
        unreadNotificationCount,
        notificationsLoading,
        refreshNotifications,
        markNotificationRead,
        markAllNotificationsRead,
        deleteNotification,
        updateNotificationPrefs,
        pendingPostTarget,
        openCommunityPost,
        clearPendingPostTarget,
        communityVersion,
        musicVersion,
        siteVersion,
        profileVersion,
        isOnline,
        showToast,
        confirmAction: setConfirmState,
      }}
    >
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#2F2D2A] text-[#FAF8F3] text-xs font-medium shadow-lg flex items-center gap-2 whitespace-nowrap"
        >
          <WifiOff className="w-3.5 h-3.5 text-[#E0897F]" />
          <span>Mất kết nối mạng — dữ liệu sẽ tự đồng bộ khi có mạng trở lại.</span>
        </div>
      )}
      {children}

      <audio
        ref={audioRef}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onEnded={handleTrackEnded}
      />

      <div
        className="fixed top-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-2.5rem)] pointer-events-none"
        aria-live="polite"
      >
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl bg-white dark:bg-[#242320] border border-[#E5DED4] dark:border-[#34322C] shadow-sm text-sm text-[#2F2D2A] dark:text-[#EFECE6]"
            >
              {t.type === 'success' && <CheckCircle2 className="w-4 h-4 text-[#5B6E52] dark:text-[#9CB092] shrink-0" />}
              {t.type === 'error' && <AlertCircle className="w-4 h-4 text-[#B85C52] dark:text-[#E0897F] shrink-0" />}
              {t.type === 'info' && <Info className="w-4 h-4 text-[#8F8174] shrink-0" />}
              <span className="flex-1 leading-snug">{t.message}</span>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                className="text-[#666666] dark:text-[#A6A095] hover:text-[#2F2D2A] dark:hover:text-white p-1"
                aria-label="Đóng thông báo"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {confirmState && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
            onClick={() => !confirmBusy && setConfirmState(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-[#FAF8F3] dark:bg-[#201F1C] border border-[#E5DED4] dark:border-[#32302B] p-6 shadow-xl"
            >
              <h3 className="font-serif-display text-xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                {confirmState.title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#666666] dark:text-[#A6A095]">
                {confirmState.description}
              </p>
              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={confirmBusy}
                  onClick={() => setConfirmState(null)}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-medium text-[#666666] dark:text-[#A6A095] hover:bg-[#EDE6DC] dark:hover:bg-[#292723] transition-colors whitespace-nowrap"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  disabled={confirmBusy}
                  onClick={async () => {
                    setConfirmBusy(true);
                    try {
                      await confirmState.onConfirm();
                      setConfirmState(null);
                    } finally {
                      setConfirmBusy(false);
                    }
                  }}
                  className={`px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-medium text-white transition-colors whitespace-nowrap active:scale-[0.98] ${
                    confirmState.dangerous
                      ? 'bg-[#B0574E] hover:bg-[#994840]'
                      : 'bg-[#5B6E52] hover:bg-[#4B5C43]'
                  } disabled:opacity-60`}
                >
                  {confirmBusy ? 'Đang xử lý...' : confirmState.confirmLabel || 'Xác nhận'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppContext.Provider>
  );
}
