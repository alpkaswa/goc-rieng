import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  UserPlus,
  UserCheck,
  Edit3,
  Heart,
  MessageCircle,
  BookOpen,
  PenLine,
  X,
  Camera,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatVietnameseDateFull } from '../lib/api';
import {
  fetchCommunityPostDetail,
  fetchPublicProfile,
  toggleFollowUser,
  updateMyProfile,
} from '../lib/firebaseService';
import { MOOD_MAP, type CommunityPost, type PublicProfileData } from '../shared/moods';
import { PublicMediaImage, UserAvatar } from '../components/AuthMedia';
import { getReadingWidthClass } from '../components/PageBackgroundLayer';
import { RefreshButton } from '../components/RefreshButton';

export function ProfilePage() {
  const {
    user,
    profileUserId,
    navigate,
    openAuthModal,
    openAvatarModal,
    updateUserState,
    readingPrefs,
    appearance,
    communityVersion,
    profileVersion,
    refreshSiteConfig,
    refreshSiteMusic,
    showToast,
  } = useApp();

  const targetId = profileUserId || user?.id || null;

  const [profile, setProfile] = useState<PublicProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [followBusy, setFollowBusy] = useState(false);

  const [editingBio, setEditingBio] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftBio, setDraftBio] = useState('');
  const [savingBio, setSavingBio] = useState(false);

  const [readingPost, setReadingPost] = useState<CommunityPost | null>(null);
  const [deletedReadingNotice, setDeletedReadingNotice] = useState<string | null>(null);

  const profileReqSeqRef = useRef(0);
  const editingBioRef = useRef(false);
  const readingPostIdRef = useRef<string | null>(null);

  useEffect(() => {
    editingBioRef.current = editingBio;
  }, [editingBio]);

  useEffect(() => {
    readingPostIdRef.current = readingPost?.id ?? null;
  }, [readingPost?.id]);

  const hasCustomBg = appearance.useSharedBg && appearance.homeBgType !== 'default';

  const loadProfile = useCallback(
    async (silent = false, options?: { throwOnError?: boolean }) => {
      if (!targetId) {
        setLoading(false);
        return;
      }
      const reqSeq = ++profileReqSeqRef.current;
      if (!silent) setLoading(true);
      try {
        const fetched = await fetchPublicProfile(targetId, user?.id ?? null);
        if (reqSeq !== profileReqSeqRef.current) return;
        setProfile(fetched);
        if (!editingBioRef.current) {
          setDraftName(fetched.displayName);
          setDraftBio(fetched.bio);
        }
        const openId = readingPostIdRef.current;
        if (openId) {
          const freshPost = fetched.posts.find((p) => p.id === openId);
          if (freshPost) {
            setDeletedReadingNotice(null);
            setReadingPost(freshPost);
          } else {
            setDeletedReadingNotice(
              'Bài viết này không còn tồn tại hoặc đã chuyển sang chế độ riêng tư.'
            );
          }
        }
      } catch (err) {
        if (reqSeq !== profileReqSeqRef.current) return;
        if (options?.throwOnError) {
          throw err;
        }
        if (!silent) {
          showToast(err instanceof Error ? err.message : 'Không thể tải trang cá nhân.', 'error');
          setProfile(null);
        }
      } finally {
        if (!silent && reqSeq === profileReqSeqRef.current) setLoading(false);
      }
    },
    [showToast, targetId, user?.id]
  );

  const openProfilePost = async (post: CommunityPost) => {
    setDeletedReadingNotice(null);
    setReadingPost(post);
    try {
      const res = await fetchCommunityPostDetail(
        post.id,
        user?.id ?? null,
        user?.role === 'admin'
      );
      if (readingPostIdRef.current === post.id) {
        setDeletedReadingNotice(null);
        setReadingPost(res.post);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (/không còn|đã được ẩn|permission|insufficient/i.test(msg)) {
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                posts: prev.posts.filter((p) => p.id !== post.id),
                publicPostCount: Math.max(0, prev.publicPostCount - 1),
              }
            : prev
        );
        if (readingPostIdRef.current === post.id) {
          setDeletedReadingNotice(msg || 'Bài viết này không còn tồn tại hoặc đã bị gỡ bỏ.');
        }
      }
    }
  };

  const handleRefreshProfile = useCallback(async () => {
    await Promise.all([
      loadProfile(false, { throwOnError: true }),
      refreshSiteConfig({ throwOnError: true }),
      refreshSiteMusic({ throwOnError: true }),
    ]);
  }, [loadProfile, refreshSiteConfig, refreshSiteMusic]);

  useEffect(() => {
    loadProfile(false);
  }, [loadProfile]);

  useEffect(() => {
    if (communityVersion === 0 && profileVersion === 0) return;
    loadProfile(true);
  }, [communityVersion, profileVersion, loadProfile]);

  useEffect(() => {
    if (!user) return;
    setProfile((prev) => {
      if (!prev || prev.id !== user.id) return prev;
      return {
        ...prev,
        avatarId: user.avatarId,
        displayName: user.displayName,
        posts: prev.posts.map((p) =>
          p.author.id === user.id
            ? {
                ...p,
                author: {
                  ...p.author,
                  avatarId: user.avatarId,
                  displayName: user.displayName,
                },
              }
            : p
        ),
      };
    });
  }, [user?.id, user?.avatarId, user?.displayName]);

  const handleToggleFollow = async () => {
    if (!profile) return;
    if (!user) {
      openAuthModal('Đăng nhập để theo dõi tác giả này.');
      return;
    }
    setFollowBusy(true);
    try {
      const res = await toggleFollowUser(profile.id, user);
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              isFollowing: res.isFollowing,
              followersCount: res.followersCount,
            }
          : null
      );
      showToast(
        res.isFollowing
          ? `Đã theo dõi ${profile.displayName}.`
          : `Đã bỏ theo dõi ${profile.displayName}.`,
        'info'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật theo dõi.', 'error');
    } finally {
      setFollowBusy(false);
    }
  };

  const handleSaveOwnProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !draftName.trim()) return;
    setSavingBio(true);
    try {
      const updated = await updateMyProfile(user.id, {
        displayName: draftName.trim(),
        bio: draftBio.trim(),
      });
      updateUserState(updated);
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              displayName: updated.displayName,
              bio: updated.bio,
            }
          : null
      );
      setEditingBio(false);
      showToast('Đã cập nhật trang cá nhân.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu thay đổi.', 'error');
    } finally {
      setSavingBio(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="h-44 rounded-2xl site-paper-sheet border animate-pulse" />
        <div className="h-52 rounded-2xl site-paper-sheet border animate-pulse" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-2xl mx-auto site-paper-sheet rounded-2xl border p-10 text-center space-y-4">
        <h1 className="font-serif-display text-2xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
          Không tìm thấy trang cá nhân
        </h1>
        <p className="text-sm text-[#666666] dark:text-[#A6A095]">
          Hồ sơ này có thể không tồn tại hoặc đang tạm khóa.
        </p>
        <button
          type="button"
          onClick={() => navigate('community')}
          className="px-5 py-2.5 rounded-xl site-btn-primary text-sm font-medium"
        >
          Quay lại Cộng đồng
        </button>
      </div>
    );
  }

  const isOwnProfile = user?.id === profile.id;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26 }}
      className="max-w-4xl mx-auto space-y-10"
    >
      {/* Author Monograph Header */}
      <section
        className={
          hasCustomBg
            ? 'site-paper-sheet rounded-2xl border p-6 sm:p-8 backdrop-blur-xs'
            : 'pb-8 border-b site-hairline'
        }
      >
        <div className="flex flex-col sm:flex-row sm:items-start gap-6">
          <div className="relative shrink-0 self-start">
            <UserAvatar
              avatarId={profile.avatarId}
              name={profile.displayName}
              sizeClass="w-24 h-24"
              thumb={false}
            />
            {isOwnProfile && (
              <button
                type="button"
                onClick={openAvatarModal}
                aria-label="Đổi ảnh đại diện"
                title="Đổi hoặc cắt ảnh đại diện"
                className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-white dark:bg-[#292723] border site-hairline shadow-sm flex items-center justify-center text-[#2F2D2A] dark:text-[#EFECE6] hover:bg-[#FAF8F3] dark:hover:bg-[#35322C] transition-colors"
              >
                <Camera className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                  {profile.displayName}
                </h1>
                <p className="mt-1.5 text-xs text-[#666666] dark:text-[#A6A095] inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#8F8174]" />
                  <span>
                    Tham gia từ{' '}
                    <span className="font-mono-nums">
                      {new Date(profile.joinedAt).toLocaleDateString('vi-VN')}
                    </span>
                  </span>
                </p>
              </div>

              {isOwnProfile ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={openAvatarModal}
                    className="px-3.5 py-2 min-h-[40px] rounded-xl border site-hairline text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#EDE6DC]/55 dark:hover:bg-[#292723]"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Đổi ảnh đại diện</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingBio((v) => !v)}
                    className="px-4 py-2 min-h-[40px] rounded-xl border site-hairline text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#EDE6DC]/55 dark:hover:bg-[#292723]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{editingBio ? 'Đóng chỉnh sửa' : 'Chỉnh sửa hồ sơ'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('diary')}
                    className="px-4 py-2 min-h-[40px] rounded-xl site-btn-primary text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <PenLine className="w-3.5 h-3.5" />
                    <span>Viết bài mới</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={followBusy}
                  onClick={handleToggleFollow}
                  className={`px-4 py-2 min-h-[40px] rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-all active:scale-[0.98] whitespace-nowrap ${
                    profile.isFollowing
                      ? 'border site-hairline bg-[#FAF8F3] dark:bg-[#292723] text-[#2F2D2A] dark:text-[#EFECE6]'
                      : 'site-btn-primary'
                  }`}
                >
                  {profile.isFollowing ? (
                    <>
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Đang theo dõi</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Theo dõi</span>
                    </>
                  )}
                </button>
              )}
            </div>

            <p className="mt-4 max-w-2xl text-sm sm:text-base text-[#4A4742] dark:text-[#D7D2C8] leading-relaxed">
              {profile.bio ||
                (isOwnProfile
                  ? 'Chưa có giới thiệu bản thân.'
                  : 'Chưa có giới thiệu.')}
            </p>

            {/* Public Stats */}
            <div className="mt-5 pt-4 border-t site-hairline flex flex-wrap items-center gap-6 text-xs text-[#666666] dark:text-[#A6A095]">
              <span>
                <strong className="font-mono-nums text-sm text-[#2F2D2A] dark:text-[#EFECE6]">
                  {profile.publicPostCount}
                </strong>{' '}
                bài viết công khai
              </span>
              <span>
                <strong className="font-mono-nums text-sm text-[#2F2D2A] dark:text-[#EFECE6]">
                  {profile.followersCount}
                </strong>{' '}
                người theo dõi
              </span>
              <span>
                Đang theo dõi{' '}
                <strong className="font-mono-nums text-sm text-[#2F2D2A] dark:text-[#EFECE6]">
                  {profile.followingCount}
                </strong>
              </span>
            </div>
          </div>
        </div>

        {/* Inline Edit Bio Form (Owner Only) */}
        <AnimatePresence>
          {editingBio && isOwnProfile && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleSaveOwnProfile}
              className="overflow-hidden mt-6 pt-6 border-t site-hairline space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-[#666666] dark:text-[#A6A095] mb-1">
                  Tên hiển thị
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="w-full max-w-md px-4 py-2.5 rounded-xl bg-white dark:bg-[#171614] border site-hairline text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#666666] dark:text-[#A6A095] mb-1">
                  Giới thiệu ngắn (hiển thị công khai)
                </label>
                <textarea
                  rows={3}
                  maxLength={300}
                  value={draftBio}
                  onChange={(e) => setDraftBio(e.target.value)}
                  placeholder="Viết vài dòng giới thiệu về bạn..."
                  className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-[#171614] border site-hairline text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={savingBio}
                  className="px-5 py-2.5 min-h-[42px] rounded-xl site-btn-primary text-xs font-medium"
                >
                  {savingBio ? 'Đang lưu...' : 'Lưu giới thiệu'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingBio(false)}
                  className="px-4 py-2.5 min-h-[42px] rounded-xl text-xs text-[#666666]"
                >
                  Hủy
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </section>

      {/* Chronological Literary Bibliography */}
      <section className={hasCustomBg ? 'site-paper-sheet rounded-2xl border p-6 sm:p-8 backdrop-blur-xs' : 'space-y-4'}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-baseline gap-3">
            <h2 className="font-serif-display text-xl sm:text-2xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
              Bài viết đã chia sẻ
            </h2>
            <span className="text-xs font-mono-nums text-[#8F8174] dark:text-[#A6A095]">
              {profile.posts.length} bài viết
            </span>
          </div>
          <RefreshButton
            compact
            onRefresh={handleRefreshProfile}
            ariaLabel="Làm mới danh sách bài viết trang cá nhân"
          />
        </div>

        {profile.posts.length === 0 ? (
          <div className="py-10 text-center border-t site-hairline">
            <BookOpen className="w-7 h-7 text-[#B8A99A] mx-auto mb-3" />
            <p className="text-sm text-[#666666] dark:text-[#A6A095] max-w-md mx-auto">
              {isOwnProfile
                ? 'Bạn chưa đăng bài viết công khai nào. Các trang nhật ký riêng tư của bạn luôn được giữ kín tại mục Kỷ niệm.'
                : 'Tác giả này chưa chia sẻ bài viết công khai nào.'}
            </p>
          </div>
        ) : (
          <div className="divide-y site-hairline">
            {profile.posts.map((post) => {
              const moodText = post.moods
                .map((m) => (MOOD_MAP[m] ? `${MOOD_MAP[m].emoji} ${MOOD_MAP[m].label}` : m))
                .join(' · ');

              return (
                <article
                  key={post.id}
                  onClick={() => openProfilePost(post)}
                  className="group cursor-pointer py-6 first:pt-2 last:pb-0 transition-colors"
                >
                  <div className="flex flex-wrap items-center gap-x-2.5 text-xs text-[#666666] dark:text-[#A6A095]">
                    <span>{formatVietnameseDateFull(post.entryDate)}</span>
                    {moodText && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{moodText}</span>
                      </>
                    )}
                  </div>
                  <h3 className="mt-2 font-serif-display text-xl sm:text-2xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6] group-hover:text-[#5B6E52] dark:group-hover:text-[#9CB092] transition-colors">
                    {post.title}
                  </h3>
                  <p className="mt-2 reading-prose max-w-2xl text-[#4A4742] dark:text-[#D7D2C8] line-clamp-3 whitespace-pre-wrap">
                    {post.content}
                  </p>
                  <div className="mt-4 flex items-center justify-between text-xs text-[#666666] dark:text-[#A6A095]">
                    <span className="inline-flex items-center gap-4 font-mono-nums">
                      <span className="inline-flex items-center gap-1">
                        <Heart className="w-3.5 h-3.5" /> {post.likesCount}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageCircle className="w-3.5 h-3.5" /> {post.commentsCount}
                      </span>
                    </span>
                    <span className="text-[#5B6E52] dark:text-[#9CB092] font-medium inline-flex items-center gap-1 group-hover:underline">
                      <span>Đọc bài viết</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Reading Modal */}
      <AnimatePresence>
        {readingPost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
            onClick={() => {
              setReadingPost(null);
              setDeletedReadingNotice(null);
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full ${getReadingWidthClass(readingPrefs.maxWidth)} max-h-[86vh] overflow-y-auto rounded-2xl bg-[#FAF8F3] dark:bg-[#201F1C] border site-hairline p-6 sm:p-10 shadow-xl shadow-black/15 space-y-5`}
            >
              {deletedReadingNotice ? (
                <div className="py-8 text-center space-y-4">
                  <div className="w-12 h-12 rounded-full bg-[#FDF2F0] dark:bg-[#332321] text-[#B0574E] dark:text-[#E0897F] flex items-center justify-center mx-auto">
                    <AlertCircle className="w-6 h-6" />
                  </div>
                  <div className="space-y-1.5 max-w-md mx-auto">
                    <h2 className="font-serif-display text-2xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                      Bài viết không còn tồn tại
                    </h2>
                    <p className="text-sm text-[#666666] dark:text-[#A6A095]">
                      {deletedReadingNotice}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setReadingPost(null);
                      setDeletedReadingNotice(null);
                      loadProfile(false);
                    }}
                    className="px-5 py-2.5 min-h-[42px] rounded-xl site-btn-primary text-xs font-medium"
                  >
                    Đóng &amp; cập nhật trang
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-4 pb-4 border-b site-hairline">
                    <div>
                      <p className="text-xs text-[#666666] dark:text-[#A6A095]">
                        {formatVietnameseDateFull(readingPost.entryDate)}
                      </p>
                      <h2 className="mt-1 font-serif-display text-2xl sm:text-3xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                        {readingPost.title}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setReadingPost(null);
                        setDeletedReadingNotice(null);
                      }}
                      className="w-10 h-10 flex items-center justify-center rounded-xl text-[#666666] hover:bg-[#EDE6DC] dark:hover:bg-[#292723]"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="reading-prose text-[#2F2D2A] dark:text-[#EFECE6] whitespace-pre-wrap">
                    {readingPost.content}
                  </div>
                  {readingPost.images.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      {readingPost.images.map((img) => (
                        <div key={img.id} className="rounded-xl overflow-hidden border site-hairline">
                          <PublicMediaImage
                            mediaId={img.id}
                            alt={img.originalName}
                            className="w-full h-56 object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
