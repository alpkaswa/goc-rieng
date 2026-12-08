import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Search,
  Heart,
  Lock,
  Globe2,
  FileEdit,
  Edit3,
  Trash2,
  X,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatVietnameseDateFull } from '../lib/api';
import {
  deleteDiaryEntry,
  fetchMyDiaryEntries,
  fetchMyDiaryEntry,
  fetchOnThisDayEntries,
  toggleDiaryFavorite,
} from '../lib/firebaseService';
import { MOOD_LIST, MOOD_MAP, type DiaryEntry } from '../shared/moods';
import { ProtectedImage, StaticEditorialImage } from '../components/AuthMedia';
import { getReadingWidthClass } from '../components/PageBackgroundLayer';
import { RefreshButton } from '../components/RefreshButton';

export function MemoriesPage() {
  const { user, navigate, readingPrefs, communityVersion, showToast, confirmAction } = useApp();

  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [onThisDayEntries, setOnThisDayEntries] = useState<DiaryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState('');
  const [moodFilter, setMoodFilter] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [favoriteOnly, setFavoriteOnly] = useState(false);

  const [readingEntry, setReadingEntry] = useState<DiaryEntry | null>(null);
  const [deletedReadingNotice, setDeletedReadingNotice] = useState<string | null>(null);
  const [revealedPrivateIds, setRevealedPrivateIds] = useState<Record<string, boolean>>({});

  const reqSeqRef = useRef(0);
  const readingEntryIdRef = useRef<string | null>(null);

  useEffect(() => {
    readingEntryIdRef.current = readingEntry?.id ?? null;
  }, [readingEntry?.id]);

  const fetchMemories = useCallback(
    async (silent = false, options?: { throwOnError?: boolean }) => {
      if (!user) {
        setLoading(false);
        return;
      }
      const reqSeq = ++reqSeqRef.current;
      if (!silent) setLoading(true);
      try {
        const [allFiltered, otdEntries] = await Promise.all([
          fetchMyDiaryEntries(user.id, {
            q: query,
            mood: moodFilter,
            tag: tagFilter,
            visibility: visibilityFilter,
            favorite: favoriteOnly,
          }),
          fetchOnThisDayEntries(user.id),
        ]);

        const finalList = allFiltered.filter((e) => {
          if (fromDate && e.entryDate < fromDate) return false;
          if (toDate && e.entryDate > toDate) return false;
          return true;
        });

        if (reqSeq !== reqSeqRef.current) return;
        setEntries(finalList);
        setOnThisDayEntries(otdEntries);

        const openId = readingEntryIdRef.current;
        if (openId) {
          const found = finalList.find((e) => e.id === openId);
          if (found) {
            setDeletedReadingNotice(null);
            setReadingEntry(found);
          } else {
            fetchMyDiaryEntry(openId)
              .then((fresh) => {
                if (readingEntryIdRef.current === openId) {
                  setDeletedReadingNotice(null);
                  setReadingEntry(fresh);
                }
              })
              .catch(() => {
                if (readingEntryIdRef.current === openId) {
                  setDeletedReadingNotice('Trang nhật ký này không còn tồn tại hoặc đã bị gỡ bỏ.');
                }
              });
          }
        }
      } catch (err) {
        if (reqSeq !== reqSeqRef.current) return;
        if (options?.throwOnError) throw err;
        if (!silent) {
          showToast(err instanceof Error ? err.message : 'Không thể tải kỷ niệm.', 'error');
        }
      } finally {
        if (!silent && reqSeq === reqSeqRef.current) setLoading(false);
      }
    },
    [favoriteOnly, fromDate, moodFilter, query, showToast, tagFilter, toDate, user, visibilityFilter]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchMemories(false);
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchMemories]);

  useEffect(() => {
    if (communityVersion === 0) return;
    void fetchMemories(true);
  }, [communityVersion, fetchMemories]);

  const handleToggleFavorite = async (entry: DiaryEntry) => {
    try {
      const updated = await toggleDiaryFavorite(entry.id, !entry.isFavorite);
      setEntries((prev) => prev.map((e) => (e.id === entry.id ? updated : e)));
      if (readingEntry?.id === entry.id) setReadingEntry(updated);
      showToast(
        updated.isFavorite ? 'Đã đánh dấu kỷ niệm yêu thích.' : 'Đã bỏ đánh dấu yêu thích.',
        'info'
      );
    } catch {
      showToast('Không thể cập nhật trạng thái yêu thích.', 'error');
    }
  };

  const handleDeleteEntry = (entry: DiaryEntry) => {
    if (!user) return;
    confirmAction({
      title: 'Xóa kỷ niệm này?',
      description: `Bài viết "${entry.title || 'Không tiêu đề'}" sẽ bị xóa vĩnh viễn và không thể khôi phục.`,
      confirmLabel: 'Xóa bài viết',
      dangerous: true,
      onConfirm: async () => {
        await deleteDiaryEntry(entry.id, user.id);
        setEntries((prev) => prev.filter((e) => e.id !== entry.id));
        if (readingEntry?.id === entry.id) setReadingEntry(null);
        showToast('Đã xóa bài nhật ký.', 'info');
      },
    });
  };

  const allTags = Array.from(new Set(entries.flatMap((e) => e.tags)));

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-8"
    >
      {/* Header & On This Day */}
      <div className="pb-6 border-b site-hairline flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
            Kỷ niệm
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#666666] dark:text-[#A6A095]">
            Tất cả bài viết riêng tư, bản nháp và bài đã chia sẻ của bạn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <RefreshButton
            onRefresh={() => fetchMemories(false, { throwOnError: true })}
            ariaLabel="Làm mới danh sách kỷ niệm"
          />
          <button
            type="button"
            onClick={() => navigate('diary')}
            className="px-5 py-2.5 min-h-[44px] rounded-xl site-btn-primary text-xs font-medium whitespace-nowrap"
          >
            Viết thêm kỷ niệm mới
          </button>
        </div>
      </div>

      {/* On This Day Spotlight */}
      {onThisDayEntries.length > 0 && (
        <section className="rounded-2xl bg-[#EDE6DC]/55 dark:bg-[#24221E] border border-[#D8CFC2] dark:border-[#36332C] p-6 sm:p-7">
          <div className="flex items-center gap-2 text-xs font-medium text-[#5B6E52] dark:text-[#9CB092]">
            <Calendar className="w-4 h-4" />
            <span>Ngày này của những năm trước</span>
          </div>
          <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4">
            {onThisDayEntries.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setDeletedReadingNotice(null);
                  setReadingEntry(item);
                }}
                className="text-left p-4 rounded-xl site-paper-sheet border hover:border-[#B8A99A] transition-colors"
              >
                <p className="text-xs font-mono-nums text-[#666666] dark:text-[#A6A095]">
                  {formatVietnameseDateFull(item.entryDate)}
                </p>
                <h3 className="mt-1 font-serif-display text-lg font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs text-[#666666] dark:text-[#A6A095] line-clamp-2">
                  {item.content}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Search & Filters Bar */}
      <section className="site-paper-sheet rounded-2xl border p-5 sm:p-6 space-y-4 backdrop-blur-xs">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-[#8F8174] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo tiêu đề hoặc nội dung..."
              className="w-full pl-10 pr-4 py-2.5 min-h-[42px] rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] text-sm text-[#2F2D2A] dark:text-[#EFECE6] placeholder:text-[#9A938A] focus:outline-none focus:border-[#5B6E52]"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={visibilityFilter}
              onChange={(e) => setVisibilityFilter(e.target.value)}
              aria-label="Lọc theo quyền hiển thị"
              className="w-full px-3 py-2.5 min-h-[42px] rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] text-xs text-[#2F2D2A] dark:text-[#EFECE6]"
            >
              <option value="">Tất cả chế độ</option>
              <option value="private">Riêng tư</option>
              <option value="public">Công khai</option>
              <option value="draft">Bản nháp</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={moodFilter}
              onChange={(e) => setMoodFilter(e.target.value)}
              aria-label="Lọc theo cảm xúc"
              className="w-full px-3 py-2.5 min-h-[42px] rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] text-xs text-[#2F2D2A] dark:text-[#EFECE6]"
            >
              <option value="">Tất cả cảm xúc</option>
              {MOOD_LIST.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.emoji} {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              aria-label="Từ ngày"
              className="w-full px-3 py-2.5 min-h-[42px] rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] text-xs font-mono-nums text-[#2F2D2A] dark:text-[#EFECE6]"
            />
          </div>

          <div className="md:col-span-2">
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              aria-label="Đến ngày"
              className="w-full px-3 py-2.5 min-h-[42px] rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] text-xs font-mono-nums text-[#2F2D2A] dark:text-[#EFECE6]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFavoriteOnly((v) => !v)}
              className={`px-3.5 py-1.5 min-h-[36px] rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                favoriteOnly
                  ? 'bg-[#C9897B] text-white border-[#C9897B]'
                  : 'border-[#E5DED4] dark:border-[#32302B] text-[#666666] dark:text-[#A6A095]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${favoriteOnly ? 'fill-current' : ''}`} />
              <span>Yêu thích</span>
            </button>

            {allTags.length > 0 && (
              <select
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value)}
                aria-label="Lọc theo thẻ"
                className="px-3 py-1.5 min-h-[36px] rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] text-xs text-[#2F2D2A] dark:text-[#EFECE6]"
              >
                <option value="">Tất cả thẻ</option>
                {allTags.map((t) => (
                  <option key={t} value={t}>
                    #{t}
                  </option>
                ))}
              </select>
            )}
          </div>

          {(query || moodFilter || tagFilter || visibilityFilter || fromDate || toDate || favoriteOnly) && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setMoodFilter('');
                setTagFilter('');
                setVisibilityFilter('');
                setFromDate('');
                setToDate('');
                setFavoriteOnly(false);
              }}
              className="text-xs text-[#5B6E52] dark:text-[#9CB092] hover:underline"
            >
              Xóa bộ lọc
            </button>
          )}
        </div>
      </section>

      {/* Electronic Journal Timeline */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-36 rounded-2xl site-paper-sheet border animate-pulse"
            />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="site-paper-sheet rounded-2xl border p-8 sm:p-12 text-center backdrop-blur-xs">
          <div className="max-w-xs mx-auto aspect-4/3 rounded-2xl overflow-hidden border border-[#E5DED4] dark:border-[#32302B] mb-6">
            <StaticEditorialImage
              src="/src/assets/images/empty_memories_botanical_1796570446116.jpg"
              alt="Kỷ niệm đang chờ được lưu giữ"
              className="w-full h-full object-cover"
            />
          </div>
          <h2 className="font-serif-display text-xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
            Chưa có kỷ niệm nào phù hợp
          </h2>
          <p className="mt-2 text-sm text-[#666666] dark:text-[#A6A095] max-w-md mx-auto">
            Các bài nhật ký bạn viết sẽ hiển thị theo thời gian tại đây.
          </p>
        </div>
      ) : (
        <div className="relative pl-6 sm:pl-8 space-y-6 before:content-[''] before:absolute before:left-2.5 sm:before:left-3 before:top-4 before:bottom-4 before:w-px before:bg-[#DED5C8] dark:before:bg-[#34322C]">
          {entries.map((entry) => {
            const moodText = entry.moods
              .map((m) => (MOOD_MAP[m] ? `${MOOD_MAP[m].emoji} ${MOOD_MAP[m].label}` : m))
              .join(' · ');
            const isPrivateVeiled = entry.visibility === 'private' && !revealedPrivateIds[entry.id];
            const VisIcon =
              entry.visibility === 'public'
                ? Globe2
                : entry.visibility === 'draft'
                  ? FileEdit
                  : Lock;
            const visText =
              entry.visibility === 'public'
                ? 'Công khai'
                : entry.visibility === 'draft'
                  ? 'Bản nháp'
                  : 'Riêng tư';

            return (
              <motion.article
                key={entry.id}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.25 }}
                className="relative site-paper-sheet rounded-2xl border p-6 sm:p-7 hover:border-[#B8A99A] dark:hover:border-[#4A463E] transition-colors backdrop-blur-xs"
              >
                <span
                  aria-hidden="true"
                  className="absolute -left-[19px] sm:-left-[23px] top-7 w-2.5 h-2.5 rounded-full bg-[#A8B5A0] ring-4 ring-[#FAF8F3] dark:ring-[#171614]"
                />

                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#666666] dark:text-[#A6A095]">
                      <span className="inline-flex items-center gap-1 font-mono-nums">
                        <Calendar className="w-3.5 h-3.5 text-[#8F8174]" />
                        {formatVietnameseDateFull(entry.entryDate)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <VisIcon className="w-3 h-3" />
                        {visText}
                      </span>
                      {moodText && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{moodText}</span>
                        </>
                      )}
                      {entry.tags.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{entry.tags.map((t) => `#${t}`).join(' ')}</span>
                        </>
                      )}
                    </div>

                    <h2 className="mt-2 font-serif-display text-xl sm:text-2xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                      {entry.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleFavorite(entry)}
                      className={`p-2 min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center transition-colors ${
                        entry.isFavorite
                          ? 'text-[#C27D76] bg-[#F5EAE8] dark:bg-[#332423]'
                          : 'text-[#666666] dark:text-[#A6A095] hover:bg-[#EDE6DC]/60 dark:hover:bg-[#292723]'
                      }`}
                      aria-label={entry.isFavorite ? 'Bỏ yêu thích' : 'Đánh dấu yêu thích'}
                    >
                      <Heart className={`w-4 h-4 ${entry.isFavorite ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('diary', { editEntryId: entry.id })}
                      className="p-2 min-w-[40px] min-h-[40px] rounded-xl text-[#666666] dark:text-[#A6A095] hover:bg-[#EDE6DC]/60 dark:hover:bg-[#292723] flex items-center justify-center"
                      aria-label="Chỉnh sửa nhật ký"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteEntry(entry)}
                      className="p-2 min-w-[40px] min-h-[40px] rounded-xl text-[#B0574E] hover:bg-[#FDF2F0] dark:hover:bg-[#332321] flex items-center justify-center"
                      aria-label="Xóa nhật ký"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {isPrivateVeiled ? (
                  <div className="mt-4 p-4 rounded-2xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[#666666] dark:text-[#A6A095] inline-flex items-center gap-2">
                      <Lock className="w-3.5 h-3.5" />
                      Bài viết riêng tư đang được ẩn nội dung
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedPrivateIds((prev) => ({ ...prev, [entry.id]: true }))
                      }
                      className="text-xs font-medium text-[#5B6E52] dark:text-[#9CB092] hover:underline"
                    >
                      Hiện nội dung
                    </button>
                  </div>
                ) : (
                  <>
                    <p className="mt-3 reading-prose text-[#4A4742] dark:text-[#D7D2C8] line-clamp-4 whitespace-pre-wrap">
                      {entry.content}
                    </p>

                    {entry.images.length > 0 && (
                      <div className="mt-4 flex gap-2.5 overflow-x-auto pb-1">
                        {entry.images.map((img) => (
                          <div
                            key={img.id}
                            className="w-24 h-20 rounded-xl overflow-hidden border border-[#E5DED4] dark:border-[#32302B] shrink-0"
                          >
                            <ProtectedImage
                              mediaId={img.id}
                              alt={img.originalName}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="mt-4 flex items-center justify-between text-xs text-[#666666] dark:text-[#A6A095]">
                      <span className="font-mono-nums">{entry.wordCount} từ</span>
                      <button
                        type="button"
                        onClick={() => {
                          setDeletedReadingNotice(null);
                          setReadingEntry(entry);
                        }}
                        className="font-medium text-[#5B6E52] dark:text-[#9CB092] hover:underline"
                      >
                        Đọc toàn bộ
                      </button>
                    </div>
                  </>
                )}
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Electronic Book Reading Modal */}
      <AnimatePresence>
        {readingEntry && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
            onClick={() => {
              setReadingEntry(null);
              setDeletedReadingNotice(null);
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full ${getReadingWidthClass(readingPrefs.maxWidth)} max-h-[88vh] overflow-y-auto rounded-2xl bg-[#FAF8F3] dark:bg-[#201F1C] border site-hairline p-6 sm:p-10 shadow-xl shadow-black/15`}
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
                      setReadingEntry(null);
                      setDeletedReadingNotice(null);
                      fetchMemories(false);
                    }}
                    className="px-5 py-2.5 min-h-[42px] rounded-xl site-btn-primary text-xs font-medium"
                  >
                    Đóng &amp; cập nhật danh sách
                  </button>
                </div>
              ) : (
                <>
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#E5DED4] dark:border-[#32302B]">
                <div>
                  <p className="text-xs font-mono-nums text-[#666666] dark:text-[#A6A095]">
                    {formatVietnameseDateFull(readingEntry.entryDate)}
                    {' · '}
                    {readingEntry.visibility === 'public'
                      ? 'Công khai'
                      : readingEntry.visibility === 'draft'
                        ? 'Bản nháp'
                        : 'Riêng tư'}
                  </p>
                  <h2 className="mt-1.5 font-serif-display text-2xl sm:text-3xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                    {readingEntry.title}
                  </h2>
                  {readingEntry.moods.length > 0 && (
                    <p className="mt-2 text-sm text-[#666666] dark:text-[#A6A095]">
                      {readingEntry.moods
                        .map((m) => (MOOD_MAP[m] ? `${MOOD_MAP[m].emoji} ${MOOD_MAP[m].label}` : m))
                        .join(' · ')}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setReadingEntry(null);
                    setDeletedReadingNotice(null);
                  }}
                  className="p-2 rounded-xl text-[#666666] dark:text-[#A6A095] hover:bg-[#EDE6DC] dark:hover:bg-[#292723]"
                  aria-label="Đóng trang đọc"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="py-6 reading-prose text-[#2F2D2A] dark:text-[#EFECE6] whitespace-pre-wrap">
                {readingEntry.content}
              </div>

              {readingEntry.images.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-6">
                  {readingEntry.images.map((img) => (
                    <div
                      key={img.id}
                      className="rounded-2xl overflow-hidden border border-[#E5DED4] dark:border-[#32302B]"
                    >
                      <ProtectedImage
                        mediaId={img.id}
                        alt={img.originalName}
                        className="w-full h-56 object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-5 border-t border-[#E5DED4] dark:border-[#32302B] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#666666] dark:text-[#A6A095]">
                  {readingEntry.tags.map((t) => `#${t}`).join(' ')}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleFavorite(readingEntry)}
                    className="px-3.5 py-2 min-h-[40px] rounded-xl border border-[#E5DED4] dark:border-[#32302B] text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${
                        readingEntry.isFavorite ? 'fill-[#C27D76] text-[#C27D76]' : ''
                      }`}
                    />
                    <span>{readingEntry.isFavorite ? 'Đã thích' : 'Yêu thích'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const id = readingEntry.id;
                      setReadingEntry(null);
                      navigate('diary', { editEntryId: id });
                    }}
                    className="px-4 py-2 min-h-[40px] rounded-xl site-btn-primary text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Chỉnh sửa</span>
                  </button>
                </div>
              </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
