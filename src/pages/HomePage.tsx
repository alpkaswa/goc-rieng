import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  PenLine,
  Mic,
  BookOpen,
  Music,
  Play,
  Pause,
  Lock,
  ArrowRight,
  Globe2,
  Heart,
  MessageCircle,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatVietnameseDateFull } from '../lib/api';
import { fetchCommunityFeed, fetchMyDiaryEntries } from '../lib/firebaseService';
import {
  getQuoteForDate,
  MOOD_MAP,
  type CommunityPost,
  type DiaryEntry,
  type MoodId,
} from '../shared/moods';
import { PublicMediaImage, StaticEditorialImage, UserAvatar } from '../components/AuthMedia';
import { RefreshButton } from '../components/RefreshButton';

function getCalmSalutation(hour: number): string {
  if (hour >= 5 && hour < 11) return 'Chào buổi sáng';
  if (hour >= 11 && hour < 14) return 'Chào buổi trưa';
  if (hour >= 14 && hour < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

export function HomePage() {
  const {
    user,
    navigate,
    openAuthModal,
    branding,
    appearance,
    siteTracks,
    currentTrack,
    isPlaying,
    togglePlay,
    communityVersion,
    profileVersion,
    refreshSiteConfig,
    refreshSiteMusic,
    refreshNotifications,
  } = useApp();

  const [now] = useState(() => new Date());
  const [recentEntries, setRecentEntries] = useState<DiaryEntry[]>([]);
  const [communityHighlights, setCommunityHighlights] = useState<CommunityPost[]>([]);
  const [loadingPersonal, setLoadingPersonal] = useState(false);
  const [loadingCommunity, setLoadingCommunity] = useState(true);

  const communitySeqRef = useRef(0);
  const personalSeqRef = useRef(0);

  const fetchCommunityHighlights = useCallback(
    async (silent = false, options?: { throwOnError?: boolean }) => {
      const reqSeq = ++communitySeqRef.current;
      if (!silent) {
        setCommunityHighlights((prev) => {
          if (prev.length === 0) setLoadingCommunity(true);
          return prev;
        });
      }
      try {
        const res = await fetchCommunityFeed({
          viewerId: user?.id ?? null,
          tab: 'latest',
          limit: 3,
        });
        if (reqSeq !== communitySeqRef.current) return;
        setCommunityHighlights(res.posts);
      } catch (err) {
        if (reqSeq !== communitySeqRef.current) return;
        if (options?.throwOnError) throw err;
      } finally {
        if (reqSeq === communitySeqRef.current) setLoadingCommunity(false);
      }
    },
    [user?.id]
  );

  const fetchRecentEntries = useCallback(
    async (silent = false, options?: { throwOnError?: boolean }) => {
      if (!user) {
        setRecentEntries([]);
        setLoadingPersonal(false);
        return;
      }
      const reqSeq = ++personalSeqRef.current;
      if (!silent) {
        setRecentEntries((prev) => {
          if (prev.length === 0) setLoadingPersonal(true);
          return prev;
        });
      }
      try {
        const entries = await fetchMyDiaryEntries(user.id);
        if (reqSeq !== personalSeqRef.current) return;
        setRecentEntries(entries);
      } catch (err) {
        if (reqSeq !== personalSeqRef.current) return;
        if (options?.throwOnError) throw err;
      } finally {
        if (reqSeq === personalSeqRef.current) setLoadingPersonal(false);
      }
    },
    [user]
  );

  useEffect(() => {
    fetchCommunityHighlights(communityHighlights.length > 0);
  }, [user?.id, communityVersion, profileVersion, fetchCommunityHighlights]);

  useEffect(() => {
    fetchRecentEntries(recentEntries.length > 0);
  }, [user?.id, communityVersion, fetchRecentEntries]);

  const handleRefreshHome = useCallback(async () => {
    const tasks: Promise<unknown>[] = [
      fetchCommunityHighlights(false, { throwOnError: true }),
      refreshSiteConfig({ throwOnError: true }),
      refreshSiteMusic({ throwOnError: true }),
    ];
    if (user) {
      tasks.push(fetchRecentEntries(false, { throwOnError: true }));
      tasks.push(refreshNotifications({ silent: true, throwOnError: true }));
    }
    await Promise.all(tasks);
  }, [
    fetchCommunityHighlights,
    fetchRecentEntries,
    refreshNotifications,
    refreshSiteConfig,
    refreshSiteMusic,
    user,
  ]);

  const hasCustomBg = appearance.homeBgType !== 'default';
  const quote = getQuoteForDate(now);
  const salutation = getCalmSalutation(now.getHours());
  const dateLabel = now.toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const recentMoods: { mood: MoodId; date: string }[] = [];
  const seenMoodDates = new Set<string>();
  for (const entry of recentEntries.slice(0, 7)) {
    for (const m of entry.moods) {
      const key = `${entry.entryDate}-${m}`;
      if (!seenMoodDates.has(key) && recentMoods.length < 6) {
        seenMoodDates.add(key);
        recentMoods.push({ mood: m, date: entry.entryDate });
      }
    }
  }

  const latestEntries = recentEntries.slice(0, 3);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-12 relative"
    >
      {/* Editorial Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div
          className={`lg:col-span-7 flex flex-col justify-between ${
            hasCustomBg
              ? 'site-paper-sheet rounded-2xl border p-7 sm:p-9 backdrop-blur-xs'
              : 'py-1'
          }`}
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs tracking-wide text-[#8F8174] dark:text-[#A6A095]">
                <span>{salutation}</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span className="capitalize">{dateLabel}</span>
              </p>
              <RefreshButton
                compact
                onRefresh={handleRefreshHome}
                ariaLabel="Làm mới dữ liệu trang chủ"
              />
            </div>

            <h1 className="mt-3 font-serif-display text-3xl sm:text-4xl lg:text-[42px] font-semibold leading-[1.18] text-[#2F2D2A] dark:text-[#EFECE6]">
              {branding.heroGreeting}
            </h1>

            <p className="mt-4 max-w-xl text-sm sm:text-base text-[#666666] dark:text-[#A6A095] leading-relaxed">
              {user
                ? `Hôm nay của bạn thế nào, ${user.displayName}? ${branding.heroDescription}`
                : branding.heroDescription}
            </p>

            {/* Unboxed Hairline Pull Quote */}
            <blockquote className="mt-7 py-4 border-y site-hairline max-w-xl">
              <p className="font-serif-display italic text-base sm:text-lg leading-relaxed text-[#2F2D2A] dark:text-[#EFECE6]">
                “{quote.text}”
              </p>
              <footer className="mt-2 text-xs text-[#8F8174] dark:text-[#A6A095]">
                {quote.author}
              </footer>
            </blockquote>
          </div>

          {/* Calm Action Strip */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('diary')}
              className="px-5 py-3 min-h-[44px] rounded-xl site-btn-primary text-sm font-medium inline-flex items-center gap-2 transition-all active:scale-[0.98] whitespace-nowrap"
            >
              <PenLine className="w-4 h-4" />
              <span>Viết nhật ký</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('voice')}
              className="px-4 py-3 min-h-[44px] rounded-xl bg-[#EDE6DC] dark:bg-[#292723] hover:bg-[#E2D9CC] dark:hover:bg-[#33302A] text-[#2F2D2A] dark:text-[#EFECE6] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Mic className="w-4 h-4 text-[#5B6E52] dark:text-[#9CB092]" />
              <span>Ghi âm giọng nói</span>
            </button>

            <button
              type="button"
              onClick={() => navigate(user ? 'memories' : 'community')}
              className="px-4 py-3 min-h-[44px] rounded-xl border site-hairline hover:bg-[#EDE6DC]/45 dark:hover:bg-[#292723] text-[#2F2D2A] dark:text-[#EFECE6] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              {user ? (
                <>
                  <BookOpen className="w-4 h-4 text-[#8F8174]" />
                  <span>Xem kỷ niệm</span>
                </>
              ) : (
                <>
                  <Globe2 className="w-4 h-4 text-[#8F8174]" />
                  <span>Đọc bài cộng đồng</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Editorial Image + Understated Audio Strip */}
        <div className="lg:col-span-5 space-y-4">
          <figure
            className={
              hasCustomBg ? 'site-paper-sheet rounded-2xl border p-3.5 backdrop-blur-xs' : ''
            }
          >
            <div className="aspect-4/3 w-full rounded-2xl overflow-hidden border site-hairline">
              <StaticEditorialImage
                src="/src/assets/images/hero_calm_room_1796570445553.jpg"
                alt="Góc bàn viết nhật ký buổi sáng"
                className="w-full h-full object-cover"
                fallbackTitle={branding.siteName}
              />
            </div>
            <figcaption className="mt-2.5 text-xs italic text-[#8F8174] dark:text-[#A6A095]">
              “{branding.slogan}”
            </figcaption>
          </figure>

          {/* Compact Shared Audio Corner */}
          <div className="rounded-2xl site-paper-sheet border p-3.5 flex items-center gap-3.5 backdrop-blur-xs">
            <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border site-hairline">
              {currentTrack?.coverMediaId ? (
                <PublicMediaImage
                  mediaId={currentTrack.coverMediaId}
                  alt={currentTrack.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <StaticEditorialImage
                  src="/src/assets/images/music_calm_corner_1796570445624.jpg"
                  alt="Góc nghe nhạc thư giãn"
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] text-[#8F8174] dark:text-[#A6A095]">Nhạc nền</p>
              <p className="text-sm font-medium text-[#2F2D2A] dark:text-[#EFECE6] truncate">
                {currentTrack
                  ? currentTrack.title
                  : siteTracks.length > 0
                    ? `${siteTracks.length} bài nhạc`
                    : 'Chưa có nhạc công khai'}
              </p>
              <p className="text-xs text-[#666666] dark:text-[#A6A095] truncate inline-flex items-center gap-1">
                <Music className="w-3 h-3 shrink-0" />
                <span>
                  {currentTrack ? currentTrack.artist : 'Trình phát nhạc ở góc dưới'}
                </span>
              </p>
            </div>
            <button
              type="button"
              disabled={siteTracks.length === 0}
              onClick={togglePlay}
              className="w-11 h-11 rounded-xl bg-[#EDE6DC] dark:bg-[#292723] hover:bg-[#E1D8CA] dark:hover:bg-[#35322C] text-[#2F2D2A] dark:text-[#EFECE6] flex items-center justify-center shrink-0 transition-colors disabled:opacity-40"
              aria-label={isPlaying ? 'Tạm dừng nhạc' : 'Phát nhạc'}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
          </div>
        </div>
      </section>

      {/* Community Literary Digest */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.3 }}
        className={
          hasCustomBg
            ? 'site-paper-sheet rounded-2xl border p-6 sm:p-8 backdrop-blur-xs'
            : 'pt-8 border-t site-hairline'
        }
      >
        <div className="flex flex-wrap items-end justify-between gap-3 mb-7">
          <div>
            <h2 className="font-serif-display text-2xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
              Bài viết mới từ cộng đồng
            </h2>
            <p className="mt-1 text-sm text-[#666666] dark:text-[#A6A095]">
              Những bài viết mới được chia sẻ gần đây.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('community')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B6E52] dark:text-[#9CB092] hover:underline whitespace-nowrap min-h-[36px]"
          >
            <span>Xem tất cả</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {loadingCommunity ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-36 rounded-2xl bg-[#EDE6DC]/60 dark:bg-[#292723] animate-pulse"
              />
            ))}
          </div>
        ) : communityHighlights.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-[#666666] dark:text-[#A6A095]">
              Chưa có bài viết công khai nào.
            </p>
            <button
              type="button"
              onClick={() =>
                user
                  ? navigate('diary')
                  : openAuthModal('Đăng nhập để chia sẻ bài viết lên cộng đồng.')
              }
              className="mt-4 px-4 py-2.5 min-h-[42px] rounded-xl site-btn-primary text-xs font-medium transition-colors"
            >
              Viết bài đầu tiên
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x site-hairline">
            {communityHighlights.map((post) => {
              const moodText = post.moods
                .slice(0, 2)
                .map((m) => (MOOD_MAP[m] ? `${MOOD_MAP[m].emoji} ${MOOD_MAP[m].label}` : m))
                .join(' · ');

              return (
                <article
                  key={post.id}
                  onClick={() => navigate('community')}
                  className="group cursor-pointer py-5 first:pt-0 last:pb-0 md:py-0 md:px-6 md:first:pl-0 md:last:pr-0 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#666666] dark:text-[#A6A095]">
                      <UserAvatar
                        avatarId={post.author.avatarId}
                        name={post.author.displayName}
                        sizeClass="w-6 h-6"
                        thumb
                      />
                      <span className="font-medium text-[#2F2D2A] dark:text-[#EFECE6] truncate">
                        {post.author.displayName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-nums shrink-0">
                        {post.entryDate.split('-').reverse().join('/')}
                      </span>
                    </div>
                    <h3 className="mt-3 font-serif-display text-lg font-semibold text-[#2F2D2A] dark:text-[#EFECE6] group-hover:text-[#5B6E52] dark:group-hover:text-[#9CB092] transition-colors line-clamp-2">
                      {post.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#666666] dark:text-[#A6A095] line-clamp-3 leading-relaxed">
                      {post.content}
                    </p>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#8F8174] dark:text-[#A6A095] pt-2">
                    <span className="truncate">{moodText || 'Tâm sự'}</span>
                    <span className="inline-flex items-center gap-3 font-mono-nums shrink-0">
                      <span className="inline-flex items-center gap-1">
                        <Heart className="w-3.5 h-3.5" />
                        {post.likesCount}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageCircle className="w-3.5 h-3.5" />
                        {post.commentsCount}
                      </span>
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </motion.section>

      {/* Personal Sanctuary Section (Logged-in) OR Gentle Guest Invitation */}
      {user ? (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.3 }}
          className={
            hasCustomBg
              ? 'site-paper-sheet rounded-2xl border p-6 sm:p-8 backdrop-blur-xs grid grid-cols-1 lg:grid-cols-12 gap-8'
              : 'pt-8 border-t site-hairline grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10'
          }
        >
          {/* Recent Moods */}
          <div className="lg:col-span-4 lg:border-r lg:pr-8 site-hairline">
            <div className="flex items-center justify-between gap-2 mb-5">
              <h2 className="font-serif-display text-xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                Tâm trạng gần đây
              </h2>
              <button
                type="button"
                onClick={() => navigate('dashboard')}
                className="text-xs font-medium text-[#5B6E52] dark:text-[#9CB092] hover:underline whitespace-nowrap"
              >
                Xem thống kê
              </button>
            </div>

            {loadingPersonal ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-11 rounded-xl bg-[#EDE6DC]/60 dark:bg-[#292723] animate-pulse"
                  />
                ))}
              </div>
            ) : recentMoods.length === 0 ? (
              <div className="py-5">
                <p className="text-sm text-[#666666] dark:text-[#A6A095] leading-relaxed">
                  Bạn chưa ghi cảm xúc nào gần đây.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('diary')}
                  className="mt-4 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#EDE6DC] dark:bg-[#292723] text-sm font-medium text-[#2F2D2A] dark:text-[#EFECE6] hover:bg-[#E2D9CC] transition-colors"
                >
                  Ghi cảm xúc hôm nay
                </button>
              </div>
            ) : (
              <ul className="divide-y site-hairline">
                {recentMoods.map((item, index) => {
                  const def = MOOD_MAP[item.mood];
                  if (!def) return null;
                  return (
                    <li
                      key={`${item.date}-${item.mood}-${index}`}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-lg shrink-0" aria-hidden="true">
                          {def.emoji}
                        </span>
                        <span className="text-sm font-medium text-[#2F2D2A] dark:text-[#EFECE6] truncate">
                          {def.label}
                        </span>
                      </div>
                      <span className="text-xs font-mono-nums text-[#8F8174] dark:text-[#A6A095] shrink-0">
                        {item.date.split('-').reverse().join('/')}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Latest Diary Entries */}
          <div className="lg:col-span-8">
            <div className="flex items-center justify-between gap-2 mb-5">
              <h2 className="font-serif-display text-xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                Nhật ký gần đây
              </h2>
              <button
                type="button"
                onClick={() => navigate('memories')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#5B6E52] dark:text-[#9CB092] hover:underline whitespace-nowrap"
              >
                <span>Tất cả kỷ niệm</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {loadingPersonal ? (
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-24 rounded-2xl bg-[#EDE6DC]/60 dark:bg-[#292723] animate-pulse"
                  />
                ))}
              </div>
            ) : latestEntries.length === 0 ? (
              <div className="py-8">
                <p className="text-sm text-[#666666] dark:text-[#A6A095]">
                  Bạn chưa có bài nhật ký nào.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('diary')}
                  className="mt-4 px-5 py-2.5 min-h-[44px] rounded-xl site-btn-primary text-sm font-medium transition-colors"
                >
                  Viết bài đầu tiên
                </button>
              </div>
            ) : (
              <div className="divide-y site-hairline">
                {latestEntries.map((entry) => {
                  const moodText = entry.moods
                    .map((m) => (MOOD_MAP[m] ? `${MOOD_MAP[m].emoji} ${MOOD_MAP[m].label}` : m))
                    .join(' · ');
                  const visLabel =
                    entry.visibility === 'public'
                      ? 'Công khai'
                      : entry.visibility === 'draft'
                        ? 'Bản nháp'
                        : 'Riêng tư';

                  return (
                    <article
                      key={entry.id}
                      className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#666666] dark:text-[#A6A095]">
                          <span>{formatVietnameseDateFull(entry.entryDate)}</span>
                          {moodText && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{moodText}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            {entry.visibility === 'private' && <Lock className="w-3 h-3" />}
                            {visLabel}
                          </span>
                        </div>
                        <h3 className="mt-1.5 font-serif-display text-lg font-semibold text-[#2F2D2A] dark:text-[#EFECE6] truncate">
                          {entry.title}
                        </h3>
                        <p className="mt-1 text-sm text-[#666666] dark:text-[#A6A095] line-clamp-2 leading-relaxed max-w-2xl">
                          {entry.content}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('diary', { editEntryId: entry.id })}
                        className="self-start px-3.5 py-2 min-h-[40px] rounded-xl border site-hairline text-xs font-medium text-[#2F2D2A] dark:text-[#EFECE6] hover:bg-[#EDE6DC]/60 dark:hover:bg-[#292723] transition-colors whitespace-nowrap shrink-0"
                      >
                        Mở bài
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </motion.section>
      ) : (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.3 }}
          className={`${
            hasCustomBg
              ? 'site-paper-sheet rounded-2xl border p-7 sm:p-9 backdrop-blur-xs'
              : 'py-8 border-y site-hairline'
          } flex flex-col md:flex-row items-start md:items-center justify-between gap-6`}
        >
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-[#5B6E52] dark:text-[#9CB092]">
              Góc riêng tư
            </p>
            <h2 className="font-serif-display text-2xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
              Viết nhật ký riêng tư hoặc chia sẻ cùng mọi người
            </h2>
            <p className="text-sm text-[#666666] dark:text-[#A6A095] leading-relaxed">
              Đăng nhập để viết nhật ký, ghi âm giọng nói, theo dõi tâm trạng theo tháng và đọc
              bài từ cộng đồng.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openAuthModal()}
            className="px-6 py-3 min-h-[44px] rounded-xl site-btn-primary text-sm font-medium whitespace-nowrap shrink-0 transition-all active:scale-[0.98]"
          >
            Đăng nhập / Tạo tài khoản
          </button>
        </motion.section>
      )}
    </motion.div>
  );
}
