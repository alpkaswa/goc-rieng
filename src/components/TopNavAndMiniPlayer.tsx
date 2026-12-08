import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Home,
  Globe2,
  PenLine,
  Mic,
  BarChart3,
  BookOpen,
  Music,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Repeat,
  Repeat1,
  Shuffle,
  Volume2,
  VolumeX,
  ListMusic,
  ShieldCheck,
  User as UserIcon,
  Settings,
  LogOut,
  LogIn,
  ChevronDown,
  ChevronUp,
  Camera,
} from 'lucide-react';
import { useApp, type PageId } from '../contexts/AppContext';
import { formatDuration } from '../lib/api';
import { PublicMediaImage, UserAvatar } from './AuthMedia';
import { NotificationBell } from './NotificationBell';
import { RefreshButton } from './RefreshButton';

export function TopNavAndMiniPlayer() {
  const {
    user,
    branding,
    currentPage,
    navigate,
    openAuthModal,
    openAvatarModal,
    logout,
    setReadingPanelOpen,
    siteTracks,
    sitePlaylists,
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
    cycleRepeatMode,
    toggleShuffle,
    refreshSiteMusic,
  } = useApp();

  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [playlistOpen, setPlaylistOpen] = useState(false);
  const [mobilePlayerOpen, setMobilePlayerOpen] = useState(false);
  const [playerCollapsed, setPlayerCollapsed] = useState(false);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string>('all');

  const accountMenuRef = useRef<HTMLDivElement | null>(null);
  const playlistRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!accountMenuOpen && !playlistOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (accountMenuOpen && accountMenuRef.current && !accountMenuRef.current.contains(target)) {
        setAccountMenuOpen(false);
      }
      if (playlistOpen && playlistRef.current && !playlistRef.current.contains(target)) {
        setPlaylistOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [accountMenuOpen, playlistOpen]);

  // Strict 3-zone Top Bar Contract: <= 5 single-line nav links
  const navItems: { id: PageId; label: string; shortLabel: string; icon: typeof Home }[] = user
    ? [
        { id: 'home', label: 'Trang chủ', shortLabel: 'Trang chủ', icon: Home },
        { id: 'community', label: 'Cộng đồng', shortLabel: 'Cộng đồng', icon: Globe2 },
        { id: 'diary', label: 'Viết bài', shortLabel: 'Viết', icon: PenLine },
        { id: 'dashboard', label: 'Cảm xúc', shortLabel: 'Cảm xúc', icon: BarChart3 },
        { id: 'memories', label: 'Kỷ niệm', shortLabel: 'Kỷ niệm', icon: BookOpen },
      ]
    : [
        { id: 'home', label: 'Trang chủ', shortLabel: 'Trang chủ', icon: Home },
        { id: 'community', label: 'Cộng đồng', shortLabel: 'Cộng đồng', icon: Globe2 },
      ];

  const activeDuration = duration || currentTrack?.durationSeconds || 0;
  const filteredTracks =
    selectedPlaylistId === 'all'
      ? siteTracks
      : siteTracks.filter((t) => t.playlistId === selectedPlaylistId);

  return (
    <>
      {/* Desktop Top Navigation (Strict 3-zone contract) */}
      <header className="hidden md:block sticky top-0 z-30 bg-[#FAF8F3]/92 dark:bg-[#171614]/92 backdrop-blur-md border-b site-hairline">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Title (+ optional uploaded logo) */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 font-serif-display text-xl font-semibold tracking-tight text-[#2F2D2A] dark:text-[#EFECE6] whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B6E52] rounded-md px-1"
          >
            {branding.logoMediaId && (
              <span className="w-7 h-7 rounded-lg overflow-hidden shrink-0">
                <PublicMediaImage
                  mediaId={branding.logoMediaId}
                  alt={branding.siteName}
                  className="w-full h-full object-cover"
                />
              </span>
            )}
            <span>{branding.siteName}</span>
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="flex items-center gap-7" aria-label="Điều hướng chính">
            {navItems.map((item) => {
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B6E52] rounded-md px-1 ${
                    active
                      ? 'text-[#2F2D2A] dark:text-[#EFECE6]'
                      : 'text-[#666666] dark:text-[#A6A095] hover:text-[#2F2D2A] dark:hover:text-[#EFECE6]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-underline"
                      className="absolute left-1 right-1 -bottom-[1px] h-[1.5px] bg-[#5B6E52] dark:bg-[#9CB092]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action cluster (Notification Bell + Account Menu or Sign In) */}
          <div ref={accountMenuRef} className="relative flex items-center gap-2 shrink-0">
            {user && <NotificationBell />}
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((v) => !v)}
                  className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 min-h-[40px] rounded-xl bg-white/90 dark:bg-[#201F1C] border border-[#E5DED4] dark:border-[#32302B] text-[#2F2D2A] dark:text-[#EFECE6] hover:bg-[#EDE6DC]/55 dark:hover:bg-[#292723] transition-colors whitespace-nowrap shrink-0"
                >
                  <UserAvatar
                    avatarId={user.avatarId}
                    name={user.displayName}
                    sizeClass="w-7 h-7"
                    thumb
                    useProtected
                  />
                  <span className="text-xs font-medium max-w-[110px] truncate">
                    {user.displayName}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#666666]" />
                </button>

                <AnimatePresence>
                  {accountMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.99 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.99 }}
                      transition={{ duration: 0.14 }}
                      className="absolute right-0 top-12 w-60 rounded-2xl bg-white dark:bg-[#201F1C] border border-[#E5DED4] dark:border-[#32302B] shadow-lg shadow-black/8 dark:shadow-black/35 py-1.5 z-40"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          navigate('profile', { profileUserId: user.id });
                        }}
                        className="w-full px-4 py-2.5 text-left text-xs font-medium text-[#2F2D2A] dark:text-[#EFECE6] hover:bg-[#FAF8F3] dark:hover:bg-[#292723] flex items-center gap-2.5"
                      >
                        <UserIcon className="w-4 h-4 text-[#8F8174]" />
                        <span>Trang cá nhân của tôi</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          openAvatarModal();
                        }}
                        className="w-full px-4 py-2.5 text-left text-xs font-medium text-[#2F2D2A] dark:text-[#EFECE6] hover:bg-[#FAF8F3] dark:hover:bg-[#292723] flex items-center gap-2.5"
                      >
                        <Camera className="w-4 h-4 text-[#8F8174]" />
                        <span>Đổi ảnh đại diện</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          navigate('voice');
                        }}
                        className="w-full px-4 py-2.5 text-left text-xs font-medium text-[#2F2D2A] dark:text-[#EFECE6] hover:bg-[#FAF8F3] dark:hover:bg-[#292723] flex items-center gap-2.5"
                      >
                        <Mic className="w-4 h-4 text-[#8F8174]" />
                        <span>Nhật ký giọng nói</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          setReadingPanelOpen(true);
                        }}
                        className="w-full px-4 py-2.5 text-left text-xs font-medium text-[#2F2D2A] dark:text-[#EFECE6] hover:bg-[#FAF8F3] dark:hover:bg-[#292723] flex items-center gap-2.5"
                      >
                        <span className="w-4 text-center font-serif-display font-semibold text-[#8F8174]">
                          Aa
                        </span>
                        <span>Cài đặt chữ & đọc</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          navigate('account');
                        }}
                        className="w-full px-4 py-2.5 text-left text-xs font-medium text-[#2F2D2A] dark:text-[#EFECE6] hover:bg-[#FAF8F3] dark:hover:bg-[#292723] flex items-center gap-2.5"
                      >
                        <Settings className="w-4 h-4 text-[#8F8174]" />
                        <span>Tài khoản & sao lưu</span>
                      </button>
                      {user.role === 'admin' && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            navigate('admin');
                          }}
                          className="w-full px-4 py-2.5 text-left text-xs font-medium text-[#5B6E52] dark:text-[#9CB092] hover:bg-[#FAF8F3] dark:hover:bg-[#292723] flex items-center gap-2.5 border-t border-[#E5DED4] dark:border-[#32302B] mt-1 pt-2.5"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          <span>Quản trị website (Admin)</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          logout();
                        }}
                        className="w-full px-4 py-2.5 text-left text-xs font-medium text-[#B0574E] hover:bg-[#FDF2F0] dark:hover:bg-[#332321] flex items-center gap-2.5 border-t border-[#E5DED4] dark:border-[#32302B] mt-1 pt-2.5"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Đăng xuất</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal()}
                className="px-4 py-2 min-h-[40px] rounded-xl site-btn-primary text-xs font-medium inline-flex items-center gap-1.5 transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Đăng nhập</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Compact Top Bar (52px) */}
      <header className="md:hidden sticky top-0 z-30 h-[52px] px-4 bg-[#FAF8F3]/92 dark:bg-[#171614]/92 backdrop-blur-md border-b border-[#E5DED4] dark:border-[#32302B] flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="font-serif-display text-lg font-semibold text-[#2F2D2A] dark:text-[#EFECE6] whitespace-nowrap flex items-center gap-2"
        >
          <span>{branding.siteName}</span>
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setReadingPanelOpen(true)}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-sm font-serif-display font-semibold text-[#666666] dark:text-[#A6A095]"
            aria-label="Cài đặt chữ"
          >
            Aa
          </button>
          <button
            type="button"
            onClick={() => setMobilePlayerOpen((v) => !v)}
            className={`min-w-[40px] min-h-[44px] flex items-center justify-center rounded-xl ${
              isPlaying ? 'text-[#5B6E52] dark:text-[#9CB092]' : 'text-[#666666] dark:text-[#A6A095]'
            }`}
            aria-label="Trình phát nhạc"
          >
            <Music className="w-5 h-5" />
          </button>
          {user && <NotificationBell compact />}
          {user ? (
            <button
              type="button"
              onClick={() => navigate(user.role === 'admin' && currentPage === 'account' ? 'admin' : 'account')}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#666666] dark:text-[#A6A095]"
              aria-label="Tài khoản"
            >
              <UserAvatar
                avatarId={user.avatarId}
                name={user.displayName}
                sizeClass="w-7 h-7"
                thumb
                useProtected
              />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal()}
              className="px-3 py-1.5 min-h-[36px] rounded-xl site-btn-primary text-xs font-medium whitespace-nowrap"
            >
              Đăng nhập
            </button>
          )}
        </div>
      </header>

      {/* Mobile Bottom Tab Bar (54px) */}
      <nav
        aria-label="Điều hướng di động"
        className={`md:hidden fixed bottom-0 left-0 right-0 z-30 h-[54px] bg-[#FAF8F3]/95 dark:bg-[#171614]/95 backdrop-blur-md border-t border-[#E5DED4] dark:border-[#32302B] grid ${
          user ? 'grid-cols-5' : 'grid-cols-2'
        } items-center`}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = currentPage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              className={`flex flex-col items-center justify-center h-full min-h-[44px] transition-colors ${
                active
                  ? 'text-[#5B6E52] dark:text-[#9CB092] font-semibold'
                  : 'text-[#666666] dark:text-[#A6A095]'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" />
              <span className="text-[10px] mt-0.5 leading-none whitespace-nowrap">
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Shared Website Music Player (Compact Floating Dock on Bottom-Right for Desktop; Expandable on Mobile) */}
      <AnimatePresence>
        {(mobilePlayerOpen || true) && (
          <div
            ref={playlistRef}
            className={`${
              mobilePlayerOpen ? 'fixed bottom-[62px] left-3 right-3 z-30 block' : 'hidden'
            } md:flex md:flex-col md:items-end md:fixed md:bottom-5 md:right-5 md:left-auto md:z-30`}
          >
            {/* Playlist Popover */}
            <AnimatePresence>
              {playlistOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.98 }}
                  transition={{ duration: 0.16 }}
                  className="w-full md:w-[356px] mb-2.5 flex justify-end"
                >
                  <div className="w-full max-h-80 overflow-y-auto rounded-2xl bg-white/98 dark:bg-[#201F1C]/98 backdrop-blur-md border border-[#E5DED4] dark:border-[#32302B] shadow-lg shadow-black/10 dark:shadow-black/35 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-serif-display text-base font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                        Thư viện nhạc chung
                      </p>
                      <div className="flex items-center gap-2 shrink-0">
                        <RefreshButton
                          compact
                          onRefresh={() => refreshSiteMusic({ throwOnError: true })}
                          ariaLabel="Làm mới thư viện nhạc chung"
                        />
                        <button
                          type="button"
                          onClick={() => setPlaylistOpen(false)}
                          className="text-xs text-[#666666] dark:text-[#A6A095] hover:underline"
                        >
                          Thu gọn
                        </button>
                      </div>
                    </div>

                    {sitePlaylists.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedPlaylistId('all')}
                          className={`px-2.5 py-1 rounded-lg text-xs ${
                            selectedPlaylistId === 'all'
                              ? 'bg-[#5B6E52] text-white'
                              : 'bg-[#FAF8F3] dark:bg-[#171614] text-[#666666]'
                          }`}
                        >
                          Tất cả
                        </button>
                        {sitePlaylists.map((pl) => (
                          <button
                            key={pl.id}
                            type="button"
                            onClick={() => setSelectedPlaylistId(pl.id)}
                            className={`px-2.5 py-1 rounded-lg text-xs ${
                              selectedPlaylistId === pl.id
                                ? 'bg-[#5B6E52] text-white'
                                : 'bg-[#FAF8F3] dark:bg-[#171614] text-[#666666]'
                            }`}
                          >
                            {pl.name}
                          </button>
                        ))}
                      </div>
                    )}

                    {filteredTracks.length === 0 ? (
                      <p className="py-6 text-center text-xs text-[#666666] dark:text-[#A6A095]">
                        Quản trị viên chưa thêm bài hát công khai nào.
                      </p>
                    ) : (
                      <ul className="divide-y divide-[#E5DED4] dark:divide-[#32302B]">
                        {filteredTracks.map((tr) => {
                          const active = currentTrack?.id === tr.id;
                          return (
                            <li key={tr.id}>
                              <button
                                type="button"
                                onClick={() => (active ? togglePlay() : playTrack(tr.id))}
                                className={`w-full py-2.5 px-2 rounded-xl flex items-center gap-3 text-left transition-colors ${
                                  active
                                    ? 'bg-[#FAF8F3] dark:bg-[#292723]'
                                    : 'hover:bg-[#FAF8F3]/60 dark:hover:bg-[#292723]/50'
                                }`}
                              >
                                <span className="w-8 h-8 rounded-lg overflow-hidden bg-[#EDE6DC] dark:bg-[#292723] shrink-0 flex items-center justify-center">
                                  {tr.coverMediaId ? (
                                    <PublicMediaImage
                                      mediaId={tr.coverMediaId}
                                      alt={tr.title}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <Music className="w-3.5 h-3.5 text-[#5B6E52]" />
                                  )}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-medium text-[#2F2D2A] dark:text-[#EFECE6] truncate">
                                    {tr.title}
                                  </p>
                                  <p className="text-[11px] text-[#666666] dark:text-[#A6A095] truncate">
                                    {tr.artist}
                                  </p>
                                </div>
                                <span className="text-[11px] font-mono-nums text-[#666666]">
                                  {active && isPlaying ? 'Đang phát' : formatDuration(tr.durationSeconds)}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Compact Floating Dock */}
            {playerCollapsed ? (
              <div className="hidden md:flex items-center gap-2 px-2.5 py-2 rounded-2xl bg-white/95 dark:bg-[#201F1C]/95 backdrop-blur-md border border-[#E5DED4] dark:border-[#32302B] shadow-lg shadow-black/10 dark:shadow-black/35">
                <button
                  type="button"
                  disabled={siteTracks.length === 0}
                  onClick={togglePlay}
                  className="w-8 h-8 rounded-xl site-btn-primary flex items-center justify-center transition-transform active:scale-95 disabled:opacity-40 shrink-0"
                  aria-label={isPlaying ? 'Tạm dừng' : 'Phát nhạc'}
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setPlayerCollapsed(false)}
                  className="min-w-0 max-w-[148px] text-left px-1"
                  title="Mở rộng trình phát nhạc"
                >
                  <p className="text-xs font-medium text-[#2F2D2A] dark:text-[#EFECE6] truncate">
                    {currentTrack ? currentTrack.title : 'Thư viện nhạc'}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setPlaylistOpen((v) => !v)}
                  className={`p-1.5 rounded-lg transition-colors shrink-0 ${
                    playlistOpen
                      ? 'bg-[#EDE6DC] dark:bg-[#292723] text-[#2F2D2A] dark:text-[#EFECE6]'
                      : 'text-[#666666] dark:text-[#A6A095] hover:bg-[#EDE6DC]/60 dark:hover:bg-[#292723]'
                  }`}
                  aria-label="Danh sách nhạc"
                  title="Danh sách nhạc"
                >
                  <ListMusic className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPlayerCollapsed(false)}
                  className="p-1.5 rounded-lg text-[#666666] dark:text-[#A6A095] hover:bg-[#EDE6DC]/60 dark:hover:bg-[#292723] shrink-0"
                  aria-label="Mở rộng trình phát nhạc"
                  title="Mở rộng"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="w-full md:w-[356px] rounded-2xl bg-white/95 dark:bg-[#201F1C]/95 backdrop-blur-md border border-[#E5DED4] dark:border-[#32302B] shadow-lg shadow-black/10 dark:shadow-black/35 p-3 space-y-2.5">
                {/* Top Row: Cover + Track Info + Playlist + Collapse */}
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-xl overflow-hidden bg-[#EDE6DC] dark:bg-[#292723] shrink-0 flex items-center justify-center">
                      {currentTrack?.coverMediaId ? (
                        <PublicMediaImage
                          mediaId={currentTrack.coverMediaId}
                          alt={currentTrack.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Music className="w-4 h-4 text-[#5B6E52] dark:text-[#9CB092]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[#2F2D2A] dark:text-[#EFECE6] truncate">
                        {currentTrack ? currentTrack.title : 'Nhạc nền'}
                      </p>
                      <p className="text-[11px] text-[#666666] dark:text-[#A6A095] truncate">
                        {currentTrack
                          ? currentTrack.artist
                          : siteTracks.length > 0
                            ? 'Nhấn Phát để nghe'
                            : 'Chưa có bài hát nào'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPlaylistOpen((v) => !v)}
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
                        playlistOpen
                          ? 'bg-[#EDE6DC] dark:bg-[#292723] text-[#2F2D2A] dark:text-[#EFECE6]'
                          : 'text-[#666666] dark:text-[#A6A095] hover:bg-[#EDE6DC]/60 dark:hover:bg-[#292723]'
                      }`}
                      title="Danh sách nhạc"
                    >
                      <ListMusic className="w-3.5 h-3.5" />
                      <span>Danh sách</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPlaylistOpen(false);
                        setPlayerCollapsed(true);
                      }}
                      className="hidden md:flex p-1.5 rounded-lg text-[#666666] dark:text-[#A6A095] hover:bg-[#EDE6DC]/60 dark:hover:bg-[#292723]"
                      aria-label="Thu gọn trình phát nhạc"
                      title="Thu gọn"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Middle Row: Progress Bar */}
                <div className="flex items-center gap-2 w-full">
                  <span className="text-[10px] font-mono-nums text-[#666666] dark:text-[#A6A095] w-8 text-right">
                    {formatDuration(currentTime)}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(1, activeDuration)}
                    step={0.5}
                    value={currentTime}
                    disabled={!currentTrack}
                    onChange={(e) => seekTo(Number(e.target.value))}
                    className="flex-1 h-1 accent-[#5B6E52] cursor-pointer disabled:opacity-40"
                    aria-label="Thanh tiến trình phát nhạc"
                  />
                  <span className="text-[10px] font-mono-nums text-[#666666] dark:text-[#A6A095] w-8">
                    {formatDuration(activeDuration)}
                  </span>
                </div>

                {/* Bottom Row: Playback Controls + Volume + Reading Settings */}
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={toggleShuffle}
                      className={`p-1.5 rounded-lg transition-colors ${
                        isShuffle
                          ? 'text-[#5B6E52] dark:text-[#9CB092]'
                          : 'text-[#666666] dark:text-[#A6A095]'
                      }`}
                      aria-label="Phát ngẫu nhiên"
                      title="Phát ngẫu nhiên"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={siteTracks.length === 0}
                      onClick={prevTrack}
                      className="p-1.5 text-[#2F2D2A] dark:text-[#EFECE6] disabled:opacity-40"
                      aria-label="Bài trước"
                    >
                      <SkipBack className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={siteTracks.length === 0}
                      onClick={togglePlay}
                      className="w-8 h-8 rounded-full site-btn-primary flex items-center justify-center transition-transform active:scale-95 disabled:opacity-40"
                      aria-label={isPlaying ? 'Tạm dừng' : 'Phát nhạc'}
                    >
                      {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                    </button>
                    <button
                      type="button"
                      disabled={siteTracks.length === 0}
                      onClick={nextTrack}
                      className="p-1.5 text-[#2F2D2A] dark:text-[#EFECE6] disabled:opacity-40"
                      aria-label="Bài tiếp theo"
                    >
                      <SkipForward className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={cycleRepeatMode}
                      className={`p-1.5 rounded-lg transition-colors ${
                        repeatMode !== 'off'
                          ? 'text-[#5B6E52] dark:text-[#9CB092]'
                          : 'text-[#666666] dark:text-[#A6A095]'
                      }`}
                      aria-label="Chế độ lặp"
                      title={
                        repeatMode === 'one'
                          ? 'Lặp lại một bài'
                          : repeatMode === 'all'
                            ? 'Lặp toàn bộ danh sách'
                            : 'Không lặp'
                      }
                    >
                      {repeatMode === 'one' ? (
                        <Repeat1 className="w-3.5 h-3.5" />
                      ) : (
                        <Repeat className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="flex items-center gap-1 w-20">
                      <button
                        type="button"
                        onClick={() => setVolume(volume === 0 ? 0.75 : 0)}
                        className="text-[#666666] dark:text-[#A6A095]"
                        aria-label="Âm lượng"
                      >
                        {volume === 0 ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={volume}
                        onChange={(e) => setVolume(Number(e.target.value))}
                        className="w-full h-1 accent-[#5B6E52] cursor-pointer"
                        aria-label="Điều chỉnh âm lượng"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setReadingPanelOpen(true)}
                      className="hidden md:inline-flex px-2 py-1 rounded-lg border border-[#E5DED4] dark:border-[#32302B] text-[11px] font-serif-display font-semibold text-[#2F2D2A] dark:text-[#EFECE6] hover:bg-[#EDE6DC]/60 dark:hover:bg-[#292723]"
                      title="Cài đặt chữ"
                    >
                      Aa
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
