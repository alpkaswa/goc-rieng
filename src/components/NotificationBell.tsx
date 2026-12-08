import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  Bookmark,
  Check,
  CheckCheck,
  Heart,
  MessageCircle,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import type { AppNotification, NotificationType } from '../shared/moods';
import { UserAvatar } from './AuthMedia';
import { RefreshButton } from './RefreshButton';

type FilterKind = 'all' | NotificationType;

function formatRelativeTimeVi(isoDate: string): string {
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return 'Vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Hôm qua';
  if (diffDays < 7) return `${diffDays} ngày trước`;
  return new Date(ts).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function getNotificationMessage(n: AppNotification): string {
  if (n.type === 'comment_like') return 'đã thích bình luận của bạn';
  if (n.type === 'post_bookmark') return 'đã lưu bài viết của bạn';
  if (n.type === 'comment') return 'đã bình luận bài viết của bạn';
  if (n.type === 'follow') return 'đã bắt đầu theo dõi bạn';
  return 'đã thích bài viết của bạn';
}

export function NotificationBell({ compact = false }: { compact?: boolean }) {
  const {
    user,
    notifications,
    unreadNotificationCount,
    notificationsLoading,
    refreshNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    updateNotificationPrefs,
    openCommunityPost,
    showToast,
  } = useApp();

  const [open, setOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [filter, setFilter] = useState<FilterKind>('all');
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  if (!user) return null;

  const filtered =
    filter === 'all' ? notifications : notifications.filter((n) => n.type === filter);

  const handleOpenNotification = (n: AppNotification) => {
    if (!n.isRead) {
      markNotificationRead(n.id);
    }
    if (!n.entryId) {
      if (n.type === 'follow') {
        setOpen(false);
        return;
      }
      showToast('Bài viết hoặc bình luận liên quan đã được gỡ bỏ.', 'info');
      return;
    }
    setOpen(false);
    openCommunityPost(
      n.entryId,
      n.type === 'comment_like' || n.type === 'comment' ? n.commentId : null
    );
  };

  const prefs = user.notificationPrefs;

  const togglePref = (key: keyof typeof prefs) => {
    updateNotificationPrefs({
      ...prefs,
      [key]: !prefs[key],
    });
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) {
            setShowSettings(false);
            refreshNotifications();
          }
        }}
        className={`relative flex items-center justify-center rounded-xl transition-colors ${
          compact
            ? 'min-w-[44px] min-h-[44px] text-[#666666] dark:text-[#A6A095]'
            : 'min-w-[40px] min-h-[40px] bg-white/85 dark:bg-[#201F1C] border border-[#E5DED4] dark:border-[#32302B] text-[#2F2D2A] dark:text-[#EFECE6] hover:bg-[#EDE6DC]/60 dark:hover:bg-[#292723]'
        }`}
        aria-label={`Thông báo${unreadNotificationCount > 0 ? ` (${unreadNotificationCount} chưa đọc)` : ''}`}
      >
        <Bell className={compact ? 'w-5 h-5' : 'w-4 h-4'} />
        {unreadNotificationCount > 0 && (
          <>
            <span
              className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#B85C52] text-white text-[10px] font-semibold font-mono-nums flex items-center justify-center shadow-xs"
              aria-hidden="true"
            >
              {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
            </span>
          </>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <>
            {/* Mobile backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="md:hidden fixed inset-0 z-40 bg-black/35 backdrop-blur-[1px]"
            />

            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.99 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-x-3 top-14 md:inset-x-auto md:top-12 md:right-0 md:absolute z-50 md:w-[410px] max-h-[78vh] md:max-h-[540px] flex flex-col rounded-2xl bg-white dark:bg-[#201F1C] border border-[#E5DED4] dark:border-[#32302B] shadow-lg shadow-black/10 dark:shadow-black/35 overflow-hidden"
            >
              {/* Header */}
              <div className="px-4 py-3.5 border-b border-[#E5DED4] dark:border-[#32302B] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <h2 className="font-serif-display text-base font-semibold text-[#2F2D2A] dark:text-[#EFECE6] whitespace-nowrap">
                    {showSettings ? 'Cài đặt thông báo' : 'Thông báo'}
                  </h2>
                  {!showSettings && unreadNotificationCount > 0 && (
                    <span className="text-xs font-mono-nums text-[#B85C52] dark:text-[#E0897F] whitespace-nowrap">
                      · {unreadNotificationCount} mới
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {!showSettings && (
                    <RefreshButton
                      compact
                      label="Làm mới"
                      onRefresh={() => refreshNotifications({ silent: false, throwOnError: true })}
                      ariaLabel="Làm mới danh sách thông báo"
                    />
                  )}
                  {!showSettings && unreadNotificationCount > 0 && (
                    <button
                      type="button"
                      onClick={() => markAllNotificationsRead()}
                      className="px-2.5 py-1.5 min-h-[34px] rounded-lg text-[11px] font-medium text-[#5B6E52] dark:text-[#9CB092] hover:bg-[#FAF8F3] dark:hover:bg-[#292723] inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      <span>Đọc tất cả</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowSettings((v) => !v)}
                    className={`p-2 min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center transition-colors ${
                      showSettings
                        ? 'bg-[#EDE6DC] dark:bg-[#292723] text-[#2F2D2A] dark:text-[#EFECE6]'
                        : 'text-[#666666] dark:text-[#A6A095] hover:bg-[#FAF8F3] dark:hover:bg-[#292723]'
                    }`}
                    aria-label="Cài đặt thông báo"
                    title="Cài đặt thông báo"
                  >
                    <Settings className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="md:hidden p-2 min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#666666] dark:text-[#A6A095]"
                    aria-label="Đóng thông báo"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {showSettings ? (
                <div className="p-4 space-y-3 overflow-y-auto">
                  {[
                    {
                      key: 'inAppEnabled' as const,
                      label: 'Nhận thông báo trong website',
                      desc: 'Hiển thị thông báo tương tác ở biểu tượng chuông.',
                    },
                    {
                      key: 'postLikes' as const,
                      label: 'Lượt thích bài viết',
                      desc: 'Thông báo khi có người thả tim bài viết của bạn.',
                    },
                    {
                      key: 'comments' as const,
                      label: 'Lượt bình luận bài viết',
                      desc: 'Thông báo khi có người bình luận dưới bài viết của bạn.',
                    },
                    {
                      key: 'commentLikes' as const,
                      label: 'Lượt thích bình luận',
                      desc: 'Thông báo khi có người thích bình luận bạn viết.',
                    },
                    {
                      key: 'postBookmarks' as const,
                      label: 'Lượt lưu bài viết',
                      desc: 'Thông báo khi có người lưu bài viết của bạn.',
                    },
                    {
                      key: 'soundEnabled' as const,
                      label: 'Âm thanh thông báo',
                      desc: 'Phát âm báo khi có thông báo mới.',
                    },
                  ].map((item) => {
                    const checked = prefs[item.key] ?? true;
                    const disabled = item.key !== 'inAppEnabled' && !prefs.inAppEnabled;
                    return (
                      <label
                        key={item.key}
                        className={`flex items-center justify-between gap-3 p-3 rounded-xl border border-[#E5DED4] dark:border-[#32302B] bg-[#FAF8F3]/70 dark:bg-[#171614] cursor-pointer ${
                          disabled ? 'opacity-50' : ''
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                            {item.label}
                          </p>
                          <p className="text-[11px] text-[#666666] dark:text-[#A6A095]">
                            {item.desc}
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          disabled={disabled}
                          checked={checked}
                          onChange={() => togglePref(item.key)}
                          className="w-4 h-4 accent-[#5B6E52] shrink-0"
                        />
                      </label>
                    );
                  })}
                  <p className="text-[11px] text-[#666666] dark:text-[#A6A095] leading-relaxed pt-1">
                    Thông báo chỉ hiển thị trực tiếp trên website, không tự gửi email hay thông báo ra ngoài thiết bị.
                  </p>
                </div>
              ) : (
                <>
                  {/* Category Filter Tabs */}
                  <div className="px-4 border-b border-[#E5DED4] dark:border-[#32302B] flex items-center gap-4 overflow-x-auto shrink-0">
                    {(
                      [
                        { id: 'all', label: 'Tất cả' },
                        { id: 'post_like', label: 'Thích bài' },
                        { id: 'comment', label: 'Bình luận' },
                        { id: 'comment_like', label: 'Thích bình luận' },
                        { id: 'post_bookmark', label: 'Lưu bài' },
                      ] as { id: FilterKind; label: string }[]
                    ).map((tab) => {
                      const active = filter === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setFilter(tab.id)}
                          className={`relative py-2.5 min-h-[38px] text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? 'text-[#2F2D2A] dark:text-[#EFECE6]'
                              : 'text-[#666666] dark:text-[#A6A095] hover:text-[#2F2D2A] dark:hover:text-[#EFECE6]'
                          }`}
                        >
                          {tab.label}
                          {active && (
                            <span className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#5B6E52] dark:bg-[#9CB092]" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Notifications List */}
                  <div className="overflow-y-auto flex-1 divide-y divide-[#E5DED4]/70 dark:divide-[#32302B]">
                    {notificationsLoading && notifications.length === 0 ? (
                      <div className="p-6 space-y-3">
                        <div className="h-14 rounded-xl bg-[#FAF8F3] dark:bg-[#292723] animate-pulse" />
                        <div className="h-14 rounded-xl bg-[#FAF8F3] dark:bg-[#292723] animate-pulse" />
                      </div>
                    ) : filtered.length === 0 ? (
                      <div className="py-12 px-6 text-center">
                        <Bell className="w-7 h-7 text-[#B8A99A] mx-auto mb-2.5 opacity-70" />
                        <p className="text-sm font-medium text-[#2F2D2A] dark:text-[#EFECE6]">
                          Chưa có thông báo nào
                        </p>
                        <p className="mt-1 text-xs text-[#666666] dark:text-[#A6A095]">
                          Khi có người thích, bình luận hoặc lưu chia sẻ của bạn, thông báo sẽ hiện tại đây.
                        </p>
                      </div>
                    ) : (
                      filtered.map((n) => {
                        const isBookmark = n.type === 'post_bookmark';
                        const isComment = n.type === 'comment';
                        return (
                          <div
                            key={n.id}
                            className={`p-3.5 transition-colors flex items-start gap-3 ${
                              !n.isRead
                                ? 'bg-[#FAF8F3] dark:bg-[#272520]'
                                : 'hover:bg-[#FAF8F3]/60 dark:hover:bg-[#262420]/50'
                            }`}
                          >
                            {/* Actor Avatar + Interaction Mini Icon */}
                            <button
                              type="button"
                              onClick={() => handleOpenNotification(n)}
                              className="relative shrink-0 mt-0.5"
                            >
                              <UserAvatar
                                avatarId={n.actor.avatarId}
                                name={n.actor.displayName}
                                sizeClass="w-10 h-10"
                                thumb
                              />
                              <span
                                className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border border-white dark:border-[#201F1C] flex items-center justify-center ${
                                  isBookmark || isComment
                                    ? 'bg-[#5B6E52] text-white'
                                    : 'bg-[#C27D76] text-white'
                                }`}
                                aria-hidden="true"
                              >
                                {isBookmark ? (
                                  <Bookmark className="w-2.5 h-2.5 fill-current" />
                                ) : isComment ? (
                                  <MessageCircle className="w-2.5 h-2.5 fill-current" />
                                ) : (
                                  <Heart className="w-2.5 h-2.5 fill-current" />
                                )}
                              </span>
                            </button>

                            {/* Notification Text & Controls */}
                            <div className="min-w-0 flex-1">
                              <button
                                type="button"
                                onClick={() => handleOpenNotification(n)}
                                className="text-left block w-full"
                              >
                                <p className="text-xs leading-relaxed text-[#2F2D2A] dark:text-[#EFECE6]">
                                  <span className="font-semibold">{n.actor.displayName}</span>{' '}
                                  <span>{getNotificationMessage(n)}</span>
                                </p>

                                {(n.type === 'comment_like' || n.type === 'comment') && n.commentExcerpt && (
                                  <p className="mt-1 text-[11px] text-[#666666] dark:text-[#A6A095] italic line-clamp-2">
                                    “{n.commentExcerpt}”
                                  </p>
                                )}

                                {n.type !== 'comment_like' && n.postTitle && (
                                  <p className="mt-0.5 text-[11px] text-[#666666] dark:text-[#A6A095] truncate">
                                    {n.postTitle}
                                  </p>
                                )}
                              </button>

                              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[11px] font-mono-nums text-[#8F8174] dark:text-[#A6A095] inline-flex items-center gap-1.5">
                                  {!n.isRead && (
                                    <span
                                      className="w-1.5 h-1.5 rounded-full bg-[#B85C52]"
                                      aria-label="Chưa đọc"
                                    />
                                  )}
                                  <span>{formatRelativeTimeVi(n.createdAt)}</span>
                                </span>

                                <div className="flex items-center gap-1">
                                  {n.entryId && (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenNotification(n)}
                                      className="px-2 py-1 rounded-md text-[11px] font-medium text-[#5B6E52] dark:text-[#9CB092] hover:bg-[#EDE6DC]/60 dark:hover:bg-[#292723] whitespace-nowrap"
                                    >
                                      {n.type === 'comment_like' || n.type === 'comment'
                                        ? 'Xem bình luận'
                                        : 'Xem bài viết'}
                                    </button>
                                  )}

                                  {!n.isRead && (
                                    <button
                                      type="button"
                                      onClick={() => markNotificationRead(n.id)}
                                      className="p-1.5 rounded-md text-[#666666] dark:text-[#A6A095] hover:bg-[#EDE6DC]/60 dark:hover:bg-[#292723]"
                                      aria-label="Đánh dấu đã đọc"
                                      title="Đánh dấu đã đọc"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => deleteNotification(n.id)}
                                    className="p-1.5 rounded-md text-[#8F8174] hover:text-[#B0574E] hover:bg-[#FDF2F0] dark:hover:bg-[#332321]"
                                    aria-label="Xóa thông báo"
                                    title="Xóa thông báo"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
