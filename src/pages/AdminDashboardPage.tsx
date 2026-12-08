import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  LayoutDashboard,
  Users,
  FileText,
  Music,
  Palette,
  Database,
  Search,
  Lock,
  Unlock,
  Shield,
  Trash2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Star,
  Upload,
  RotateCcw,
  Download,
  Check,
  X,
  Plus,
  Image as ImageIcon,
  ShieldCheck,
  Edit3,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatDuration } from '../lib/api';
import { uploadImageAssetToFirestore } from '../lib/firebaseMedia';
import {
  adminCreatePlaylist,
  adminDeleteMusicTrack,
  adminDeletePlaylist,
  adminDeletePublicComment,
  adminDeletePublicPost,
  adminDeleteUserAccountData,
  adminExportSystemBackup,
  adminFetchSystemLogs,
  adminLoadMusicLibrary,
  adminReorderMusicTracks,
  adminResetAppearance,
  adminResolveReport,
  adminRestoreSiteSettings,
  adminSaveSiteSettings,
  adminSetUserRole,
  adminSetUserStatus,
  adminToggleFeaturePost,
  adminToggleHidePost,
  adminUpdateMusicTrack,
  adminUploadMusicTrack,
  fetchAdminModerationData,
  fetchAdminOverview,
  fetchAdminUsers,
  fetchMyDiaryEntry,
  saveDiaryEntry,
  type AdminCommentRow,
  type AdminLogRow,
  type AdminOverviewStats,
  type AdminPlaylistRow,
  type AdminPostRow,
  type AdminReportRow,
  type AdminUserRow,
} from '../lib/firebaseService';
import {
  DEFAULT_BRANDING,
  FONT_OPTIONS,
  THEME_PRESETS,
  type DiaryEntry,
  type SiteAppearanceConfig,
  type SiteBrandingConfig,
  type SiteMusicTrack,
  type ThemePresetId,
} from '../shared/moods';
import { PublicMediaImage, UserAvatar } from '../components/AuthMedia';
import { RefreshButton } from '../components/RefreshButton';

type AdminTab = 'overview' | 'users' | 'moderation' | 'music' | 'appearance' | 'system';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function detectAudioDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      const dur = Number.isFinite(audio.duration) ? Math.round(audio.duration) : 0;
      URL.revokeObjectURL(url);
      resolve(dur);
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(0);
    };
    audio.src = url;
  });
}

export function AdminDashboardPage() {
  const {
    user,
    navigate,
    appearance,
    branding,
    refreshSiteConfig,
    refreshSiteMusic,
    communityVersion,
    musicVersion,
    profileVersion,
    showToast,
    confirmAction,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('overview');

  // Overview
  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [recentLogs, setRecentLogs] = useState<AdminLogRow[]>([]);

  // Users
  const [userSearch, setUserSearch] = useState('');
  const [usersList, setUsersList] = useState<AdminUserRow[]>([]);

  // Moderation
  const [postSearch, setPostSearch] = useState('');
  const [postVisFilter, setPostVisFilter] = useState('');
  const [postsList, setPostsList] = useState<AdminPostRow[]>([]);
  const [commentsList, setCommentsList] = useState<AdminCommentRow[]>([]);
  const [reportsList, setReportsList] = useState<AdminReportRow[]>([]);
  const [editingPost, setEditingPost] = useState<AdminPostRow | null>(null);
  const [editingFullEntry, setEditingFullEntry] = useState<DiaryEntry | null>(null);
  const [editPostTitle, setEditPostTitle] = useState('');
  const [editPostContent, setEditPostContent] = useState('');
  const [editPostVis, setEditPostVis] = useState<'public' | 'private' | 'draft'>('public');
  const [savingPostEdit, setSavingPostEdit] = useState(false);

  // Music
  const [playlists, setPlaylists] = useState<AdminPlaylistRow[]>([]);
  const [musicTracks, setMusicTracks] = useState<SiteMusicTrack[]>([]);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [trackTitle, setTrackTitle] = useState('');
  const [trackArtist, setTrackArtist] = useState('');
  const [trackPlaylistId, setTrackPlaylistId] = useState('');
  const [pendingCoverFile, setPendingCoverFile] = useState<File | null>(null);
  const [uploadingMusic, setUploadingMusic] = useState(false);
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);
  const [editTrackTitle, setEditTrackTitle] = useState('');
  const [editTrackArtist, setEditTrackArtist] = useState('');

  // Appearance & Branding Drafts
  const [draftApp, setDraftApp] = useState<SiteAppearanceConfig>(appearance);
  const [draftBrand, setDraftBrand] = useState<SiteBrandingConfig>(branding);
  const [savingApp, setSavingApp] = useState(false);
  const [savingBrand, setSavingBrand] = useState(false);
  const [uploadingAsset, setUploadingAsset] = useState<'home_bg' | 'community_bg' | 'logo' | null>(
    null
  );

  // System logs & backup
  const [allLogs, setAllLogs] = useState<AdminLogRow[]>([]);

  const musicFileRef = useRef<HTMLInputElement | null>(null);
  const coverFileRef = useRef<HTMLInputElement | null>(null);
  const homeBgFileRef = useRef<HTMLInputElement | null>(null);
  const commBgFileRef = useRef<HTMLInputElement | null>(null);
  const logoFileRef = useRef<HTMLInputElement | null>(null);
  const restoreFileRef = useRef<HTMLInputElement | null>(null);

  const draftAppDirtyRef = useRef(false);
  const draftBrandDirtyRef = useRef(false);

  useEffect(() => {
    if (!draftAppDirtyRef.current) {
      setDraftApp(appearance);
    }
    if (!draftBrandDirtyRef.current) {
      setDraftBrand(branding);
    }
  }, [appearance, branding]);

  const updateDraftApp = useCallback(
    (updater: SiteAppearanceConfig | ((prev: SiteAppearanceConfig) => SiteAppearanceConfig)) => {
      draftAppDirtyRef.current = true;
      setDraftApp(updater);
    },
    []
  );

  const loadOverview = useCallback(
    async (options?: { throwOnError?: boolean }) => {
      if (!user?.id) return;
      try {
        const res = await fetchAdminOverview(user.id);
        setStats(res.stats);
        setRecentLogs(res.recentLogs);
      } catch (err) {
        if (options?.throwOnError) throw err;
        showToast(err instanceof Error ? err.message : 'Không thể tải thống kê.', 'error');
      }
    },
    [showToast, user?.id]
  );

  const loadUsers = useCallback(
    async (options?: { throwOnError?: boolean }) => {
      try {
        const users = await fetchAdminUsers(userSearch);
        setUsersList(users);
      } catch (err) {
        if (options?.throwOnError) throw err;
      }
    },
    [userSearch]
  );

  const loadModeration = useCallback(
    async (options?: { throwOnError?: boolean }) => {
      if (!user?.id) return;
      try {
        const res = await fetchAdminModerationData(user.id, {
          search: postSearch,
        });
        let filteredPosts = res.posts;
        if (postVisFilter === 'visible') {
          filteredPosts = filteredPosts.filter(
            (p) => p.visibility === 'public' && !p.hiddenByAdmin
          );
        } else if (postVisFilter === 'hidden') {
          filteredPosts = filteredPosts.filter((p) => Boolean(p.hiddenByAdmin));
        } else if (postVisFilter === 'private') {
          filteredPosts = filteredPosts.filter((p) => p.visibility !== 'public');
        }
        setPostsList(filteredPosts);
        setCommentsList(res.comments);
        setReportsList(res.reports);
      } catch (err) {
        if (options?.throwOnError) throw err;
      }
    },
    [postSearch, postVisFilter, user?.id]
  );

  const loadMusic = useCallback(async (options?: { throwOnError?: boolean }) => {
    try {
      const res = await adminLoadMusicLibrary();
      setPlaylists(res.playlists);
      setMusicTracks(res.tracks);
    } catch (err) {
      if (options?.throwOnError) throw err;
    }
  }, []);

  const loadLogs = useCallback(async (options?: { throwOnError?: boolean }) => {
    try {
      const logs = await adminFetchSystemLogs();
      setAllLogs(logs);
    } catch (err) {
      if (options?.throwOnError) throw err;
    }
  }, []);

  const handleRefreshAdmin = useCallback(async () => {
    const tasks: Promise<unknown>[] = [
      refreshSiteConfig({ throwOnError: true }),
      refreshSiteMusic({ throwOnError: true }),
    ];
    if (tab === 'overview') tasks.push(loadOverview({ throwOnError: true }));
    if (tab === 'users') tasks.push(loadUsers({ throwOnError: true }));
    if (tab === 'moderation') tasks.push(loadModeration({ throwOnError: true }));
    if (tab === 'music') tasks.push(loadMusic({ throwOnError: true }));
    if (tab === 'system') tasks.push(loadLogs({ throwOnError: true }));
    await Promise.all(tasks);
  }, [
    loadLogs,
    loadModeration,
    loadMusic,
    loadOverview,
    loadUsers,
    refreshSiteConfig,
    refreshSiteMusic,
    tab,
  ]);

  useEffect(() => {
    if (tab === 'overview') loadOverview();
    if (tab === 'users') loadUsers();
    if (tab === 'moderation') loadModeration();
    if (tab === 'music') loadMusic();
    if (tab === 'system') loadLogs();
  }, [tab, loadOverview, loadUsers, loadModeration, loadMusic, loadLogs]);

  useEffect(() => {
    if (communityVersion === 0 && musicVersion === 0 && profileVersion === 0) return;
    if (tab === 'overview') loadOverview();
    if (tab === 'users') loadUsers();
    if (tab === 'moderation') loadModeration();
    if (tab === 'music') loadMusic();
  }, [communityVersion, musicVersion, profileVersion, tab, loadOverview, loadUsers, loadModeration, loadMusic]);

  useEffect(() => {
    if (!user) return;
    setUsersList((prev) =>
      prev.map((u) =>
        u.id === user.id ? { ...u, avatarId: user.avatarId, displayName: user.displayName } : u
      )
    );
  }, [user?.id, user?.avatarId, user?.displayName]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-xl mx-auto site-paper-sheet rounded-2xl border backdrop-blur-xs p-8 text-center">
        <p className="font-serif-display text-xl font-semibold">Quyền truy cập hạn chế</p>
        <p className="mt-2 text-sm text-[#666666]">
          Trang này chỉ dành cho Quản trị viên của hệ thống.
        </p>
      </div>
    );
  }

  // User Actions
  const handleToggleLockUser = async (target: AdminUserRow) => {
    const nextStatus = target.status === 'locked' ? 'active' : 'locked';
    try {
      await adminSetUserStatus(user, target.id, nextStatus);
      showToast(
        nextStatus === 'locked'
          ? `Đã tạm khóa tài khoản ${target.displayName}.`
          : `Đã mở khóa tài khoản ${target.displayName}.`,
        'info'
      );
      await loadUsers();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái.', 'error');
    }
  };

  const handleToggleRoleUser = async (target: AdminUserRow) => {
    const nextRole = target.role === 'admin' ? 'member' : 'admin';
    confirmAction({
      title: nextRole === 'admin' ? 'Cấp quyền Quản trị viên?' : 'Hạ về Thành viên thường?',
      description: `Bạn muốn đổi quyền của ${target.displayName} (${target.email}) thành ${
        nextRole === 'admin' ? 'Quản trị viên' : 'Thành viên'
      }?`,
      confirmLabel: 'Xác nhận đổi quyền',
      onConfirm: async () => {
        await adminSetUserRole(user, target.id, nextRole);
        showToast('Đã cập nhật vai trò tài khoản.', 'success');
        await loadUsers();
      },
    });
  };

  const handleDeleteUser = (target: AdminUserRow) => {
    confirmAction({
      title: `Xóa hồ sơ tài khoản ${target.displayName}?`,
      description: 'Hồ sơ và các bài viết công khai của tài khoản này sẽ bị xóa khỏi hệ thống.',
      confirmLabel: 'Xóa hồ sơ',
      dangerous: true,
      onConfirm: async () => {
        await adminDeleteUserAccountData(user, target);
        showToast('Đã xóa hồ sơ tài khoản.', 'info');
        await loadUsers();
      },
    });
  };

  // Moderation Actions
  const openEditPostModal = async (post: AdminPostRow) => {
    setEditingPost(post);
    setEditingFullEntry(null);
    setEditPostTitle(post.title);
    setEditPostContent(post.content);
    setEditPostVis(post.visibility);
    try {
      const full = await fetchMyDiaryEntry(post.id);
      setEditingFullEntry(full);
    } catch {
      // Fallback to basic row metadata
    }
  };

  const handleSavePostEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPost) return;
    setSavingPostEdit(true);
    try {
      await saveDiaryEntry(user, {
        id: editingPost.id,
        title: editPostTitle.trim(),
        content: editPostContent.trim(),
        entryDate: editingFullEntry?.entryDate || editingPost.entryDate,
        moods: editingFullEntry?.moods || [],
        tags: editingFullEntry?.tags || [],
        images: editingFullEntry?.images || [],
        visibility: editPostVis,
        isFavorite: editingFullEntry?.isFavorite ?? false,
      });
      setEditingPost(null);
      setEditingFullEntry(null);
      await loadModeration();
      showToast('Đã cập nhật bài viết.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể sửa bài viết.', 'error');
    } finally {
      setSavingPostEdit(false);
    }
  };

  const handleToggleHidePost = async (post: AdminPostRow) => {
    try {
      await adminToggleHidePost(user, post);
      const nextHidden = !post.hiddenByAdmin;
      setPostsList((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, hiddenByAdmin: nextHidden } : p))
      );
      showToast(nextHidden ? 'Đã ẩn bài viết khỏi Cộng đồng.' : 'Đã hiện lại bài viết.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi cập nhật bài viết.', 'error');
    }
  };

  const handleToggleFeaturePost = async (post: AdminPostRow) => {
    try {
      await adminToggleFeaturePost(user, post);
      const nextFeatured = !post.isFeatured;
      setPostsList((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, isFeatured: nextFeatured } : p))
      );
      showToast(
        nextFeatured ? 'Đã ghim bài viết lên mục Nổi bật.' : 'Đã bỏ ghim Nổi bật.',
        'info'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi cập nhật nổi bật.', 'error');
    }
  };

  const handleDeletePost = (post: AdminPostRow) => {
    confirmAction({
      title: 'Xóa bài viết này?',
      description: `Bài "${post.title || '(Không tiêu đề)'}" của ${post.authorName} sẽ bị xóa vĩnh viễn trên mọi tài khoản.`,
      confirmLabel: 'Xóa bài viết',
      dangerous: true,
      onConfirm: async () => {
        await adminDeletePublicPost(user, post);
        setPostsList((prev) => prev.filter((p) => p.id !== post.id));
        showToast('Đã xóa bài viết.', 'info');
      },
    });
  };

  const handleDeleteComment = async (comment: AdminCommentRow) => {
    try {
      await adminDeletePublicComment(user, comment);
      setCommentsList((prev) => prev.filter((c) => c.id !== comment.id));
      showToast('Đã xóa bình luận.', 'info');
    } catch {
      showToast('Không thể xóa bình luận.', 'error');
    }
  };

  const handleReportStatus = async (id: string, status: 'resolved' | 'dismissed') => {
    try {
      await adminResolveReport(user, id, status);
      setReportsList((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
      showToast('Đã xử lý báo cáo.', 'success');
    } catch {
      showToast('Không thể cập nhật báo cáo.', 'error');
    }
  };

  // Music Actions
  const handleCreatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    try {
      await adminCreatePlaylist(user, newPlaylistName.trim(), '');
      setNewPlaylistName('');
      await Promise.all([loadMusic(), refreshSiteMusic()]);
      showToast('Đã tạo playlist mới.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tạo playlist.', 'error');
    }
  };

  const handleDeletePlaylist = async (pl: AdminPlaylistRow) => {
    try {
      await adminDeletePlaylist(user, pl);
      await Promise.all([loadMusic(), refreshSiteMusic()]);
      showToast('Đã xóa playlist.', 'info');
    } catch {
      showToast('Không thể xóa playlist.', 'error');
    }
  };

  const handleSelectCoverFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Ảnh bìa chỉ hỗ trợ JPG, PNG hoặc WEBP.', 'error');
      return;
    }
    setPendingCoverFile(file);
    showToast(`Đã chọn ảnh bìa: ${file.name}`, 'info');
  };

  const handleUploadMusicFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingMusic(true);
    try {
      const pickedFiles = Array.from(files);
      for (const file of pickedFiles) {
        if (file.size > 24 * 1024 * 1024) {
          throw new Error(`Tệp "${file.name}" vượt quá giới hạn 24MB.`);
        }
        const dur = await detectAudioDuration(file);
        await adminUploadMusicTrack(user, {
          audioFile: file,
          coverFile: pickedFiles.length === 1 ? pendingCoverFile : pendingCoverFile,
          title:
            pickedFiles.length === 1 && trackTitle.trim()
              ? trackTitle.trim()
              : file.name.replace(/\.[^/.]+$/, ''),
          artist: trackArtist.trim() || 'Góc Riêng',
          playlistId: trackPlaylistId || null,
          durationSeconds: dur,
          isDefault: false,
        });
      }
      setTrackTitle('');
      setTrackArtist('');
      setPendingCoverFile(null);
      if (coverFileRef.current) coverFileRef.current.value = '';
      await Promise.all([loadMusic(), refreshSiteMusic()]);
      showToast('Đã thêm nhạc vào thư viện chung của website.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tải nhạc lên.', 'error');
    } finally {
      setUploadingMusic(false);
      if (musicFileRef.current) musicFileRef.current.value = '';
    }
  };

  const handleUpdateTrack = async (
    trackId: string,
    patch: Partial<
      Pick<
        SiteMusicTrack,
        'title' | 'artist' | 'playlistId' | 'coverMediaId' | 'isEnabled' | 'isDefault' | 'sortOrder'
      >
    >
  ) => {
    try {
      await adminUpdateMusicTrack(user, trackId, patch);
      await Promise.all([loadMusic(), refreshSiteMusic()]);
      setEditingTrackId(null);
    } catch {
      showToast('Không thể cập nhật bài hát.', 'error');
    }
  };

  const handleMoveTrack = async (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= musicTracks.length) return;
    const prevTracks = musicTracks;
    const copy = [...musicTracks];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    setMusicTracks(copy);
    try {
      await adminReorderMusicTracks(user, prevTracks, idx, nextIdx);
      await refreshSiteMusic();
    } catch {
      await loadMusic();
    }
  };

  const handleDeleteTrack = (track: SiteMusicTrack) => {
    confirmAction({
      title: `Xóa bản nhạc "${track.title}"?`,
      description: 'Bài hát sẽ bị gỡ khỏi trình phát nhạc chung của toàn website.',
      confirmLabel: 'Xóa bài hát',
      dangerous: true,
      onConfirm: async () => {
        await adminDeleteMusicTrack(user, track);
        await Promise.all([loadMusic(), refreshSiteMusic()]);
        showToast('Đã xóa bài hát.', 'info');
      },
    });
  };

  // Appearance & Branding Actions
  const handleSelectPreset = (presetId: ThemePresetId) => {
    const p = THEME_PRESETS[presetId];
    updateDraftApp((prev) => ({
      ...prev,
      preset: presetId,
      primaryColor: p.primaryColor,
      bgColor: p.bgColor,
      textColor: p.textColor,
      buttonColor: p.buttonColor,
      cardColor: p.cardColor,
      borderColor: p.borderColor,
    }));
  };

  const handleUploadAsset = async (
    file: File | undefined,
    target: 'home_bg' | 'community_bg' | 'logo'
  ) => {
    if (!file) return;
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedMimes.includes(file.type)) {
      showToast('Chỉ hỗ trợ ảnh định dạng JPG, PNG, WEBP hoặc GIF.', 'error');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      showToast('Dung lượng ảnh tối đa là 12MB.', 'error');
      return;
    }

    setUploadingAsset(target);
    try {
      const uploaded = await uploadImageAssetToFirestore({
        file,
        originalName: file.name,
        ownerId: user.id,
        kind: target === 'logo' ? 'site_logo' : 'site_bg',
        visibility: 'public',
      });
      if (target === 'logo') {
        draftBrandDirtyRef.current = true;
        setDraftBrand((prev) => ({ ...prev, logoMediaId: uploaded.id }));
        showToast('Đã tải logo lên. Nhấn "Lưu thông tin thương hiệu" để áp dụng.', 'info');
      } else {
        const nextApp: SiteAppearanceConfig =
          target === 'home_bg'
            ? { ...draftApp, homeBgType: 'image', homeBgMediaId: uploaded.id }
            : { ...draftApp, communityBgType: 'image', communityBgMediaId: uploaded.id };
        draftAppDirtyRef.current = false;
        setDraftApp(nextApp);
        await adminSaveSiteSettings(user, 'appearance', nextApp);
        await refreshSiteConfig();
        showToast('Đã tải và áp dụng hình nền website.', 'success');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tải ảnh.', 'error');
    } finally {
      setUploadingAsset(null);
    }
  };

  const handleRemoveBgImage = async (target: 'home_bg' | 'community_bg') => {
    setSavingApp(true);
    try {
      const nextApp: SiteAppearanceConfig =
        target === 'home_bg'
          ? { ...draftApp, homeBgMediaId: null, homeBgType: 'default' }
          : { ...draftApp, communityBgMediaId: null, communityBgType: 'default' };
      draftAppDirtyRef.current = false;
      setDraftApp(nextApp);
      await adminSaveSiteSettings(user, 'appearance', nextApp);
      await refreshSiteConfig();
      showToast('Đã gỡ hình nền tùy chỉnh.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể gỡ hình nền.', 'error');
    } finally {
      setSavingApp(false);
    }
  };

  const handleSaveAppearance = async () => {
    setSavingApp(true);
    try {
      await adminSaveSiteSettings(user, 'appearance', draftApp);
      draftAppDirtyRef.current = false;
      await refreshSiteConfig();
      showToast('Đã lưu giao diện và màu sắc website.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu giao diện.', 'error');
    } finally {
      setSavingApp(false);
    }
  };

  const handleResetAppearance = async () => {
    try {
      await adminResetAppearance(user);
      draftAppDirtyRef.current = false;
      await refreshSiteConfig();
      showToast('Đã khôi phục giao diện mặc định.', 'info');
    } catch {
      showToast('Không thể đặt lại giao diện.', 'error');
    }
  };

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBrand(true);
    try {
      await adminSaveSiteSettings(user, 'branding', draftBrand);
      draftBrandDirtyRef.current = false;
      await refreshSiteConfig();
      showToast('Đã cập nhật thông tin thương hiệu website.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu thương hiệu.', 'error');
    } finally {
      setSavingBrand(false);
    }
  };

  const handleDownloadSystemBackup = async () => {
    try {
      const data = await adminExportSystemBackup();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `goc-rieng-system-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Đã tải xuống bản sao lưu toàn hệ thống.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi tải sao lưu.', 'error');
    }
  };

  const handleRestoreSettingsBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as {
        appearance?: Partial<SiteAppearanceConfig>;
        branding?: Partial<SiteBrandingConfig>;
        settings?: { key?: string; value?: unknown }[];
      };

      let appPatch = parsed.appearance;
      let brandPatch = parsed.branding;

      if (!appPatch && !brandPatch && Array.isArray(parsed.settings)) {
        for (const item of parsed.settings) {
          if (item.key === 'appearance' && item.value && typeof item.value === 'object') {
            appPatch = item.value as Partial<SiteAppearanceConfig>;
          }
          if (item.key === 'branding' && item.value && typeof item.value === 'object') {
            brandPatch = item.value as Partial<SiteBrandingConfig>;
          }
        }
      }

      if (!appPatch && !brandPatch) {
        throw new Error('Không tìm thấy cấu hình giao diện/thương hiệu hợp lệ trong tệp.');
      }

      await adminRestoreSiteSettings(user, {
        appearance: appPatch,
        branding: brandPatch,
      });
      await refreshSiteConfig();
      showToast('Đã khôi phục cấu hình giao diện & thương hiệu thành công.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Tệp sao lưu cấu hình không hợp lệ.',
        'error'
      );
    } finally {
      if (restoreFileRef.current) restoreFileRef.current.value = '';
    }
  };

  const tabs: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
    { id: 'users', label: 'Tài khoản', icon: Users },
    { id: 'moderation', label: 'Nội dung & Báo cáo', icon: FileText },
    { id: 'music', label: 'Nhạc nền chung', icon: Music },
    { id: 'appearance', label: 'Giao diện & Thương hiệu', icon: Palette },
    { id: 'system', label: 'Nhật ký & Sao lưu', icon: Database },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
            Bảng điều khiển Quản trị viên
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#666666] dark:text-[#A6A095]">
            Quản lý thành viên, kiểm duyệt cộng đồng, thư viện nhạc nền và tùy biến giao diện website.
          </p>
        </div>
        <RefreshButton
          onRefresh={handleRefreshAdmin}
          ariaLabel="Làm mới dữ liệu quản trị"
        />
      </div>

      {/* Hairline Underline Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-6 border-b site-hairline">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`pb-3 min-h-[40px] text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap -mb-[1px] ${
                active
                  ? 'border-b-2 border-[#5B6E52] dark:border-[#9CB092] text-[#2F2D2A] dark:text-[#EFECE6]'
                  : 'text-[#666666] dark:text-[#A6A095] hover:text-[#2F2D2A] dark:hover:text-[#EFECE6]'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-[#5B6E52] dark:text-[#9CB092]' : ''}`} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {tab === 'overview' && stats && (
        <div className="space-y-6">
          <div className="site-paper-sheet rounded-2xl border backdrop-blur-xs grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x site-hairline">
            {[
              { label: 'Tổng người dùng', val: stats.totalUsers, sub: `+${stats.newUsers7d} tuần này` },
              {
                label: 'Bài viết công khai',
                val: stats.publicPosts,
                sub: `${stats.privatePosts} riêng tư · ${stats.draftPosts} nháp`,
              },
              {
                label: 'Tương tác & Báo cáo',
                val: stats.totalLikes + stats.totalComments,
                sub: `${stats.pendingReports} báo cáo chờ xử lý`,
              },
              {
                label: 'Nhạc chung & Dung lượng',
                val: `${stats.totalMusicTracks} bài`,
                sub: formatBytes(stats.storageBytes),
              },
            ].map((kpi) => (
              <div key={kpi.label} className="p-5 sm:p-6">
                <p className="text-xs text-[#666666] dark:text-[#A6A095]">{kpi.label}</p>
                <p className="mt-2 font-serif-display text-2xl sm:text-3xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6] font-mono-nums">
                  {kpi.val}
                </p>
                <p className="mt-1 text-[11px] text-[#8F8174] dark:text-[#A6A095]">{kpi.sub}</p>
              </div>
            ))}
          </div>

          <section className="site-paper-sheet rounded-2xl border backdrop-blur-xs p-6">
            <h2 className="font-serif-display text-lg font-semibold mb-4">
              Hoạt động quản trị gần đây
            </h2>
            {recentLogs.length === 0 ? (
              <p className="text-xs text-[#666666]">Chưa có nhật ký hoạt động nào.</p>
            ) : (
              <ul className="divide-y divide-[#E5DED4] dark:divide-[#32302B]">
                {recentLogs.slice(0, 8).map((log) => (
                  <li key={log.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                    <span className="text-[#2F2D2A] dark:text-[#EFECE6]">
                      <strong>{log.admin_name || 'Admin'}</strong>: {log.detail}
                    </span>
                    <span className="font-mono-nums text-[#8F8174] shrink-0">
                      {new Date(log.created_at).toLocaleString('vi-VN')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: USERS */}
      {tab === 'users' && (
        <section className="site-paper-sheet rounded-2xl border backdrop-blur-xs p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-serif-display text-xl font-semibold">
              Danh sách thành viên ({usersList.length})
            </h2>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#8F8174] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadUsers()}
                placeholder="Tìm tên hoặc email..."
                className="w-full pl-9 pr-3 py-2 min-h-[40px] rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5DED4] dark:border-[#32302B] text-[#666666] dark:text-[#A6A095]">
                  <th className="py-3 pr-4">Thành viên</th>
                  <th className="py-3 pr-4">Vai trò</th>
                  <th className="py-3 pr-4">Trạng thái</th>
                  <th className="py-3 pr-4">Bài viết</th>
                  <th className="py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DED4] dark:divide-[#32302B]">
                {usersList.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          avatarId={u.avatarId}
                          name={u.displayName}
                          sizeClass="w-9 h-9"
                          thumb
                        />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => navigate('profile', { profileUserId: u.id })}
                            className="font-semibold text-[#2F2D2A] dark:text-[#EFECE6] hover:underline block truncate"
                          >
                            {u.displayName}
                          </button>
                          <span className="text-[11px] text-[#666666] dark:text-[#A6A095] truncate block">
                            {u.email}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 pr-4">
                      {u.role === 'admin' ? 'Quản trị viên' : 'Thành viên'}
                    </td>
                    <td className="py-3.5 pr-4">
                      <span
                        className={
                          u.status === 'locked'
                            ? 'text-[#B0574E] font-medium'
                            : 'text-[#5B6E52] dark:text-[#9CB092]'
                        }
                      >
                        {u.status === 'locked' ? 'Đã khóa' : 'Hoạt động'}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4 font-mono-nums">
                      {u.publicPostCount} công khai
                    </td>
                    <td className="py-3.5 text-right">
                      {u.id !== user.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleLockUser(u)}
                            className="p-2 rounded-lg border border-[#E5DED4] dark:border-[#32302B] hover:bg-[#FAF8F3] dark:hover:bg-[#292723]"
                            title={u.status === 'locked' ? 'Mở khóa' : 'Khóa tài khoản'}
                          >
                            {u.status === 'locked' ? (
                              <Unlock className="w-3.5 h-3.5" />
                            ) : (
                              <Lock className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleRoleUser(u)}
                            className="p-2 rounded-lg border border-[#E5DED4] dark:border-[#32302B] hover:bg-[#FAF8F3] dark:hover:bg-[#292723]"
                            title={u.role === 'admin' ? 'Hạ về Thành viên' : 'Cấp quyền Admin'}
                          >
                            <Shield className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u)}
                            className="p-2 rounded-lg border border-[#E8C5C0] text-[#B0574E] hover:bg-[#FDF2F0]"
                            title="Xóa hồ sơ tài khoản"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-[#8F8174]">Bạn đang đăng nhập</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: MODERATION */}
      {tab === 'moderation' && (
        <div className="space-y-6">
          {/* Reports */}
          <section className="site-paper-sheet rounded-2xl border backdrop-blur-xs p-6 space-y-4">
            <h2 className="font-serif-display text-xl font-semibold">
              Báo cáo nội dung ({reportsList.filter((r) => r.status === 'open').length} chờ xử lý)
            </h2>
            {reportsList.length === 0 ? (
              <p className="text-xs text-[#666666]">Chưa có báo cáo vi phạm nào.</p>
            ) : (
              <ul className="divide-y divide-[#E5DED4] dark:divide-[#32302B]">
                {reportsList.map((r) => (
                  <li key={r.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-medium text-[#2F2D2A] dark:text-[#EFECE6]">
                        [{r.target_type === 'post' ? 'Bài viết' : 'Bình luận'}] {r.reason}
                      </p>
                      <p className="text-[11px] text-[#666666]">
                        Người báo cáo: {r.reporter_name} · Trạng thái:{' '}
                        <strong>
                          {r.status === 'open'
                            ? 'Chờ xử lý'
                            : r.status === 'resolved'
                              ? 'Đã xử lý'
                              : 'Bỏ qua'}
                        </strong>
                      </p>
                    </div>
                    {r.status === 'open' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleReportStatus(r.id, 'resolved')}
                          className="px-3 py-1.5 rounded-lg site-btn-primary text-xs inline-flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" /> Đã xử lý
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReportStatus(r.id, 'dismissed')}
                          className="px-3 py-1.5 rounded-lg border border-[#E5DED4] text-xs inline-flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" /> Bỏ qua
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Posts Moderation */}
          <section className="site-paper-sheet rounded-2xl border backdrop-blur-xs p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif-display text-xl font-semibold">
                Quản lý bài viết ({postsList.length})
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={postSearch}
                  onChange={(e) => setPostSearch(e.target.value)}
                  placeholder="Tìm tiêu đề hoặc tác giả..."
                  className="px-3 py-2 rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] text-xs"
                />
                <select
                  value={postVisFilter}
                  onChange={(e) => setPostVisFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] text-xs"
                >
                  <option value="">Tất cả bài viết</option>
                  <option value="visible">Đang hiển thị công khai</option>
                  <option value="hidden">Đang bị ẩn</option>
                  <option value="private">Riêng tư / Bản nháp của bạn</option>
                </select>
              </div>
            </div>

            <ul className="divide-y divide-[#E5DED4] dark:divide-[#32302B]">
              {postsList.map((p) => (
                <li key={p.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm text-[#2F2D2A] dark:text-[#EFECE6] truncate">
                      {p.title || '(Không tiêu đề)'}
                    </p>
                    <p className="text-[#666666] dark:text-[#A6A095]">
                      {p.authorName} · {p.entryDate} ·{' '}
                      {p.visibility === 'public'
                        ? 'Công khai'
                        : p.visibility === 'draft'
                          ? 'Bản nháp'
                          : 'Riêng tư'}
                      {p.isFeatured && ' · Nổi bật'}
                      {p.hiddenByAdmin && ' · Đang ẩn khỏi cộng đồng'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {p.userId === user.id && (
                      <button
                        type="button"
                        onClick={() => openEditPostModal(p)}
                        className="px-3 py-1.5 rounded-lg border border-[#E5DED4] dark:border-[#32302B] inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Sửa</span>
                      </button>
                    )}
                    {p.visibility === 'public' && (
                      <button
                        type="button"
                        onClick={() => handleToggleFeaturePost(p)}
                        className={`px-3 py-1.5 rounded-lg border inline-flex items-center gap-1 ${
                          p.isFeatured
                            ? 'border-[#C9897B] text-[#B36B5D] bg-[#FAF0EE] dark:bg-[#2E2220]'
                            : 'border-[#E5DED4] dark:border-[#32302B]'
                        }`}
                        title={p.isFeatured ? 'Bỏ ghim Nổi bật' : 'Ghim lên mục Nổi bật'}
                      >
                        <Star className={`w-3.5 h-3.5 ${p.isFeatured ? 'fill-current' : ''}`} />
                        <span>{p.isFeatured ? 'Nổi bật' : 'Ghim'}</span>
                      </button>
                    )}
                    {p.visibility === 'public' && (
                      <button
                        type="button"
                        onClick={() => handleToggleHidePost(p)}
                        className="px-3 py-1.5 rounded-lg border border-[#E5DED4] dark:border-[#32302B] inline-flex items-center gap-1"
                      >
                        {p.hiddenByAdmin ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        <span>{p.hiddenByAdmin ? 'Hiện lại' : 'Ẩn bài'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeletePost(p)}
                      className="p-2 rounded-lg border border-[#E8C5C0] text-[#B0574E]"
                      aria-label="Xóa bài"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* Recent Comments */}
          <section className="site-paper-sheet rounded-2xl border backdrop-blur-xs p-6 space-y-4">
            <h2 className="font-serif-display text-xl font-semibold">
              Bình luận gần đây ({commentsList.length})
            </h2>
            {commentsList.length === 0 ? (
              <p className="text-xs text-[#666666]">Chưa có bình luận nào.</p>
            ) : (
              <ul className="divide-y divide-[#E5DED4] dark:divide-[#32302B]">
                {commentsList.map((c) => (
                  <li key={c.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-[#2F2D2A] dark:text-[#EFECE6]">
                        {c.author_name} · <span className="text-[#8F8174]">trên “{c.post_title}”</span>
                      </p>
                      <p className="mt-1 text-[#666666] dark:text-[#A6A095]">{c.content}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteComment(c)}
                      className="p-1.5 rounded-lg text-[#B0574E] hover:bg-[#FDF2F0] shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: SHARED WEBSITE MUSIC LIBRARY */}
      {tab === 'music' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Playlists & Upload */}
          <div className="lg:col-span-5 space-y-6">
            <section className="site-paper-sheet rounded-2xl border backdrop-blur-xs p-6 space-y-4">
              <h2 className="font-serif-display text-lg font-semibold">Tải nhạc lên thư viện chung</h2>
              <p className="text-xs text-[#666666] dark:text-[#A6A095]">
                Hỗ trợ MP3, WAV, OGG (tối đa 24MB). Toàn bộ người dùng và khách đều nghe được đồng bộ
                theo thời gian thực các bài đang bật.
              </p>

              <input
                type="text"
                value={trackTitle}
                onChange={(e) => setTrackTitle(e.target.value)}
                placeholder="Tên bài hát (để trống nếu lấy tên tệp)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] text-xs"
              />
              <input
                type="text"
                value={trackArtist}
                onChange={(e) => setTrackArtist(e.target.value)}
                placeholder="Tên nghệ sĩ (mặc định: Góc Riêng)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] text-xs"
              />
              <select
                value={trackPlaylistId}
                onChange={(e) => setTrackPlaylistId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] text-xs"
              >
                <option value="">Không thuộc playlist riêng</option>
                {playlists.map((pl) => (
                  <option key={pl.id} value={pl.id}>
                    {pl.name}
                  </option>
                ))}
              </select>

              <div className="flex flex-wrap gap-2">
                <input
                  ref={coverFileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleSelectCoverFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => coverFileRef.current?.click()}
                  className="px-3.5 py-2 rounded-xl border border-[#E5DED4] dark:border-[#32302B] text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{pendingCoverFile ? 'Đã chọn ảnh bìa ✓' : 'Ảnh bìa (tùy chọn)'}</span>
                </button>

                <input
                  ref={musicFileRef}
                  type="file"
                  accept=".mp3,.wav,.ogg,audio/*"
                  multiple
                  onChange={handleUploadMusicFiles}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingMusic}
                  onClick={() => musicFileRef.current?.click()}
                  className="flex-1 px-4 py-2.5 rounded-xl site-btn-primary text-xs font-medium inline-flex items-center justify-center gap-1.5"
                >
                  <Music className="w-3.5 h-3.5" />
                  <span>{uploadingMusic ? 'Đang tải lên...' : 'Chọn tệp nhạc'}</span>
                </button>
              </div>
            </section>

            {/* Playlists Manager */}
            <section className="site-paper-sheet rounded-2xl border backdrop-blur-xs p-6 space-y-4">
              <h2 className="font-serif-display text-lg font-semibold">Danh sách phát (Playlists)</h2>
              <form onSubmit={handleCreatePlaylist} className="flex gap-2">
                <input
                  type="text"
                  value={newPlaylistName}
                  onChange={(e) => setNewPlaylistName(e.target.value)}
                  placeholder="Tên playlist mới..."
                  className="flex-1 px-3.5 py-2 rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] text-xs"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-xl site-btn-primary text-xs inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Tạo
                </button>
              </form>
              {playlists.length > 0 && (
                <ul className="divide-y divide-[#E5DED4] dark:divide-[#32302B]">
                  {playlists.map((pl) => (
                    <li key={pl.id} className="py-2 flex items-center justify-between text-xs">
                      <span>{pl.name}</span>
                      <button
                        type="button"
                        onClick={() => handleDeletePlaylist(pl)}
                        className="text-[#B0574E] p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Tracks List */}
          <section className="lg:col-span-7 site-paper-sheet rounded-2xl border backdrop-blur-xs p-6 space-y-4">
            <h2 className="font-serif-display text-xl font-semibold">
              Danh sách bài hát hệ thống ({musicTracks.length})
            </h2>
            {musicTracks.length === 0 ? (
              <p className="text-xs text-[#666666] py-6">Chưa có bài hát chung nào.</p>
            ) : (
              <ul className="divide-y divide-[#E5DED4] dark:divide-[#32302B]">
                {musicTracks.map((tr, idx) => (
                  <li key={tr.id} className="py-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-xl overflow-hidden bg-[#EDE6DC] dark:bg-[#292723] shrink-0 flex items-center justify-center">
                          {tr.coverMediaId ? (
                            <PublicMediaImage
                              mediaId={tr.coverMediaId}
                              alt={tr.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Music className="w-4 h-4 text-[#5B6E52]" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium truncate">
                            {tr.title} {tr.isDefault && '· Mặc định'}
                          </p>
                          <p className="text-xs text-[#666666] dark:text-[#A6A095] truncate">
                            {tr.artist} · {formatDuration(tr.durationSeconds)} ·{' '}
                            {tr.isEnabled ? 'Đang bật' : 'Đang ẩn'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveTrack(idx, -1)}
                          className="p-1.5 rounded-lg border border-[#E5DED4] dark:border-[#32302B] disabled:opacity-30"
                          title="Đưa lên"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === musicTracks.length - 1}
                          onClick={() => handleMoveTrack(idx, 1)}
                          className="p-1.5 rounded-lg border border-[#E5DED4] dark:border-[#32302B] disabled:opacity-30"
                          title="Đưa xuống"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateTrack(tr.id, { isDefault: !tr.isDefault })}
                          className={`p-1.5 rounded-lg border border-[#E5DED4] dark:border-[#32302B] ${
                            tr.isDefault ? 'text-[#C9897B]' : 'text-[#666666]'
                          }`}
                          title="Đặt làm bài mặc định"
                        >
                          <Star className={`w-3.5 h-3.5 ${tr.isDefault ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateTrack(tr.id, { isEnabled: !tr.isEnabled })}
                          className="p-1.5 rounded-lg border border-[#E5DED4] dark:border-[#32302B]"
                          title={tr.isEnabled ? 'Ẩn bài hát' : 'Bật bài hát'}
                        >
                          {tr.isEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTrackId(editingTrackId === tr.id ? null : tr.id);
                            setEditTrackTitle(tr.title);
                            setEditTrackArtist(tr.artist);
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E5DED4] dark:border-[#32302B] text-[11px]"
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTrack(tr)}
                          className="p-1.5 rounded-lg text-[#B0574E] hover:bg-[#FDF2F0]"
                          title="Xóa bài hát"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {editingTrackId === tr.id && (
                      <div className="pt-2 flex flex-wrap gap-2">
                        <input
                          type="text"
                          value={editTrackTitle}
                          onChange={(e) => setEditTrackTitle(e.target.value)}
                          className="flex-1 px-3 py-1.5 rounded-lg bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] text-xs"
                        />
                        <input
                          type="text"
                          value={editTrackArtist}
                          onChange={(e) => setEditTrackArtist(e.target.value)}
                          className="flex-1 px-3 py-1.5 rounded-lg bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateTrack(tr.id, {
                              title: editTrackTitle,
                              artist: editTrackArtist,
                            })
                          }
                          className="px-3 py-1.5 rounded-lg site-btn-primary text-xs"
                        >
                          Lưu
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* TAB 5: APPEARANCE & BRANDING */}
      {tab === 'appearance' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Theme Presets, Colors & Background Controls */}
            <section className="lg:col-span-7 site-paper-sheet rounded-2xl border backdrop-blur-xs p-6 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-serif-display text-xl font-semibold">
                  Bảng màu &amp; Hình nền website
                </h2>
                <button
                  type="button"
                  onClick={handleResetAppearance}
                  className="text-xs text-[#666666] hover:underline inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Mặc định
                </button>
              </div>

              {/* 5 Presets */}
              <div>
                <p className="text-xs font-medium text-[#666666] dark:text-[#A6A095] mb-2">
                  Mẫu màu gợi ý (5 Preset)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(Object.keys(THEME_PRESETS) as ThemePresetId[]).map((pid) => {
                    const p = THEME_PRESETS[pid];
                    const selected = draftApp.preset === pid;
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => handleSelectPreset(pid)}
                        className={`p-3 rounded-xl border text-left text-xs flex items-center gap-2.5 ${
                          selected
                            ? 'border-[#5B6E52] bg-[#FAF8F3] dark:bg-[#292723] font-semibold'
                            : 'border-[#E5DED4] dark:border-[#32302B]'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-full border border-black/10 shrink-0"
                          style={{ backgroundColor: p.primaryColor }}
                        />
                        <span className="truncate">{p.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Individual Color Pickers */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { key: 'primaryColor' as const, label: 'Màu chủ đạo' },
                  { key: 'bgColor' as const, label: 'Màu nền trang' },
                  { key: 'cardColor' as const, label: 'Màu nền thẻ' },
                  { key: 'textColor' as const, label: 'Màu chữ chính' },
                  { key: 'buttonColor' as const, label: 'Màu nút bấm' },
                  { key: 'borderColor' as const, label: 'Màu đường viền' },
                ].map((c) => (
                  <label key={c.key} className="block space-y-1">
                    <span className="text-[11px] text-[#666666] dark:text-[#A6A095]">{c.label}</span>
                    <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B]">
                      <input
                        type="color"
                        value={draftApp[c.key]}
                        onChange={(e) => updateDraftApp({ ...draftApp, [c.key]: e.target.value })}
                        className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
                      />
                      <span className="text-xs font-mono-nums">{draftApp[c.key]}</span>
                    </div>
                  </label>
                ))}
              </div>

              {/* Default Font */}
              <div>
                <label className="block text-xs font-medium text-[#666666] dark:text-[#A6A095] mb-1.5">
                  Phông chữ mặc định của website
                </label>
                <select
                  value={draftApp.defaultFont}
                  onChange={(e) =>
                    updateDraftApp({
                      ...draftApp,
                      defaultFont: e.target.value as SiteAppearanceConfig['defaultFont'],
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] text-xs"
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Background Settings */}
              <div className="pt-4 border-t border-[#E5DED4] dark:border-[#32302B] space-y-5">
                <div className="rounded-2xl border border-[#E5DED4] dark:border-[#32302B] bg-[#FAF8F3] dark:bg-[#171614] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[#2E2D2A] dark:text-[#EAE5DC]">
                        Hình nền ảnh của website
                      </p>
                      <p className="text-[11px] text-[#666666] dark:text-[#A6A095]">
                        Hỗ trợ JPG, PNG, WEBP, GIF (tối đa 12MB). Tải lên sẽ áp dụng ngay làm nền web.
                      </p>
                    </div>
                  </div>

                  <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-[#E5DED4] dark:border-[#32302B] bg-[#EDE6DC]/60 dark:bg-[#23211E]">
                    {draftApp.homeBgMediaId ? (
                      <>
                        <div
                          className="w-full h-full"
                          style={{
                            filter: `brightness(${draftApp.bgBrightness}%) blur(${draftApp.bgBlur ?? 0}px)`,
                            transform: (draftApp.bgBlur ?? 0) > 0 ? 'scale(1.04)' : undefined,
                          }}
                        >
                          <PublicMediaImage
                            mediaId={draftApp.homeBgMediaId}
                            alt="Hình nền website hiện tại"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div
                          aria-hidden="true"
                          style={{ opacity: draftApp.overlayOpacity, backgroundColor: draftApp.bgColor }}
                          className="absolute inset-0 pointer-events-none"
                        />
                      </>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-[#666666] dark:text-[#A6A095] p-4 text-center">
                        <ImageIcon className="w-7 h-7 mb-2 opacity-60" />
                        <p className="text-xs font-medium">Chưa có ảnh nền tùy chỉnh</p>
                        <p className="text-[11px] opacity-80 mt-0.5">
                          Chọn một ảnh để làm hình nền cho website
                        </p>
                      </div>
                    )}
                  </div>

                  <input
                    ref={homeBgFileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => {
                      const picked = e.target.files?.[0];
                      e.target.value = '';
                      handleUploadAsset(picked, 'home_bg');
                    }}
                    className="hidden"
                  />

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={uploadingAsset === 'home_bg' || savingApp}
                      onClick={() => homeBgFileRef.current?.click()}
                      className="min-h-[42px] px-4 py-2 rounded-xl site-btn-primary text-xs font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-60"
                    >
                      <Upload className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {uploadingAsset === 'home_bg'
                          ? 'Đang tải lên...'
                          : draftApp.homeBgMediaId
                            ? 'Đổi ảnh nền web'
                            : 'Tải ảnh làm hình nền web'}
                      </span>
                    </button>

                    {draftApp.homeBgMediaId && (
                      <button
                        type="button"
                        disabled={savingApp || uploadingAsset === 'home_bg'}
                        onClick={() => handleRemoveBgImage('home_bg')}
                        className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E5DED4] dark:border-[#32302B] text-xs font-medium text-[#B0574E] hover:bg-[#FAF0EE] dark:hover:bg-[#2E2220] inline-flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-60"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Gỡ ảnh nền</span>
                      </button>
                    )}
                  </div>
                </div>

                <label className="flex items-center gap-2.5 text-xs font-medium cursor-pointer min-h-[36px]">
                  <input
                    type="checkbox"
                    checked={draftApp.useSharedBg}
                    onChange={(e) => updateDraftApp({ ...draftApp, useSharedBg: e.target.checked })}
                    className="w-4 h-4 accent-[#5B6E52]"
                  />
                  <span>Áp dụng hình nền này cho toàn bộ website</span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <p className="text-xs font-medium">Kiểu nền chính (Trang chủ / Toàn web)</p>
                    <select
                      value={draftApp.homeBgType}
                      onChange={(e) =>
                        updateDraftApp({
                          ...draftApp,
                          homeBgType: e.target.value as SiteAppearanceConfig['homeBgType'],
                        })
                      }
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] text-xs"
                    >
                      <option value="default">Mặc định tối giản</option>
                      <option value="solid">Màu đơn sắc</option>
                      <option value="gradient">Chuyển sắc (Gradient)</option>
                      <option value="image">Ảnh tải lên</option>
                    </select>
                    {draftApp.homeBgType === 'solid' && (
                      <input
                        type="color"
                        value={draftApp.homeBgValue || '#EDE6DC'}
                        onChange={(e) => updateDraftApp({ ...draftApp, homeBgValue: e.target.value })}
                        className="w-full h-9 rounded-lg cursor-pointer"
                      />
                    )}
                    {draftApp.homeBgType === 'gradient' && (
                      <input
                        type="text"
                        value={draftApp.homeBgValue}
                        onChange={(e) => updateDraftApp({ ...draftApp, homeBgValue: e.target.value })}
                        placeholder="linear-gradient(135deg, #FAF8F3, #DCE4D7)"
                        className="w-full px-3 py-2 rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] text-xs"
                      />
                    )}
                  </div>

                  {!draftApp.useSharedBg && (
                    <div className="space-y-2">
                      <p className="text-xs font-medium">Nền riêng trang Cộng đồng</p>
                      <select
                        value={draftApp.communityBgType}
                        onChange={(e) =>
                          updateDraftApp({
                            ...draftApp,
                            communityBgType: e.target.value as SiteAppearanceConfig['communityBgType'],
                          })
                        }
                        className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] text-xs"
                      >
                        <option value="default">Mặc định tối giản</option>
                        <option value="solid">Màu đơn sắc</option>
                        <option value="gradient">Chuyển sắc (Gradient)</option>
                        <option value="image">Ảnh tải lên</option>
                      </select>
                      {draftApp.communityBgType === 'solid' && (
                        <input
                          type="color"
                          value={draftApp.communityBgValue || '#EDE6DC'}
                          onChange={(e) =>
                            updateDraftApp({ ...draftApp, communityBgValue: e.target.value })
                          }
                          className="w-full h-9 rounded-lg cursor-pointer"
                        />
                      )}
                      {draftApp.communityBgType === 'gradient' && (
                        <input
                          type="text"
                          value={draftApp.communityBgValue}
                          onChange={(e) =>
                            updateDraftApp({ ...draftApp, communityBgValue: e.target.value })
                          }
                          placeholder="linear-gradient(135deg, #FAF8F3, #DCE4D7)"
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] text-xs"
                        />
                      )}
                      {draftApp.communityBgType === 'image' && (
                        <div className="space-y-2">
                          {draftApp.communityBgMediaId && (
                            <div className="aspect-video w-full rounded-xl overflow-hidden border border-[#E5DED4] dark:border-[#32302B]">
                              <PublicMediaImage
                                mediaId={draftApp.communityBgMediaId}
                                alt="Hình nền Cộng đồng"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                          <input
                            ref={commBgFileRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            onChange={(e) => {
                              const picked = e.target.files?.[0];
                              e.target.value = '';
                              handleUploadAsset(picked, 'community_bg');
                            }}
                            className="hidden"
                          />
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={uploadingAsset === 'community_bg' || savingApp}
                              onClick={() => commBgFileRef.current?.click()}
                              className="flex-1 min-h-[40px] px-3 py-2 rounded-xl border border-[#E5DED4] dark:border-[#32302B] text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                            >
                              <Upload className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {uploadingAsset === 'community_bg'
                                  ? 'Đang tải...'
                                  : 'Tải ảnh nền Cộng đồng'}
                              </span>
                            </button>
                            {draftApp.communityBgMediaId && (
                              <button
                                type="button"
                                disabled={savingApp}
                                onClick={() => handleRemoveBgImage('community_bg')}
                                className="min-h-[40px] px-3 py-2 rounded-xl border border-[#E5DED4] dark:border-[#32302B] text-xs text-[#B0574E] inline-flex items-center justify-center gap-1 whitespace-nowrap"
                              >
                                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                <span>Gỡ</span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Overlay, Brightness & Blur Sliders */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span>Độ mờ lớp phủ</span>
                      <span className="font-mono-nums">{Math.round(draftApp.overlayOpacity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.85}
                      step={0.05}
                      value={draftApp.overlayOpacity}
                      onChange={(e) =>
                        updateDraftApp({ ...draftApp, overlayOpacity: Number(e.target.value) })
                      }
                      className="w-full accent-[#5B6E52]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span>Độ sáng nền</span>
                      <span className="font-mono-nums">{draftApp.bgBrightness}%</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={130}
                      step={5}
                      value={draftApp.bgBrightness}
                      onChange={(e) =>
                        updateDraftApp({ ...draftApp, bgBrightness: Number(e.target.value) })
                      }
                      className="w-full accent-[#5B6E52]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span>Độ mờ nhòe (Blur)</span>
                      <span className="font-mono-nums">{draftApp.bgBlur ?? 0}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={12}
                      step={1}
                      value={draftApp.bgBlur ?? 0}
                      onChange={(e) =>
                        updateDraftApp({ ...draftApp, bgBlur: Number(e.target.value) })
                      }
                      className="w-full accent-[#5B6E52]"
                    />
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={savingApp}
                onClick={handleSaveAppearance}
                className="w-full min-h-[44px] py-3 rounded-xl site-btn-primary text-sm font-medium whitespace-nowrap"
              >
                {savingApp ? 'Đang lưu giao diện...' : 'Lưu cấu hình giao diện'}
              </button>
            </section>

            {/* Right Column: Live Preview & Branding */}
            <div className="lg:col-span-5 space-y-6">
              {/* Live Mini Preview */}
              <section className="site-paper-sheet rounded-2xl border backdrop-blur-xs p-6 space-y-3">
                <p className="text-xs font-medium text-[#666666] dark:text-[#A6A095]">
                  Xem trước giao diện trực tiếp
                </p>
                <div
                  style={{
                    backgroundColor:
                      draftApp.homeBgType === 'solid' && draftApp.homeBgValue
                        ? draftApp.homeBgValue
                        : draftApp.bgColor,
                    backgroundImage:
                      draftApp.homeBgType === 'gradient' && draftApp.homeBgValue
                        ? draftApp.homeBgValue
                        : undefined,
                    color: draftApp.textColor,
                    borderColor: draftApp.borderColor,
                  }}
                  className="relative rounded-2xl border p-5 overflow-hidden"
                >
                  {draftApp.homeBgType === 'image' && draftApp.homeBgMediaId && (
                    <div
                      className="absolute inset-0 overflow-hidden"
                      style={{
                        filter: `brightness(${draftApp.bgBrightness}%) blur(${draftApp.bgBlur ?? 0}px)`,
                        transform: (draftApp.bgBlur ?? 0) > 0 ? 'scale(1.04)' : undefined,
                      }}
                    >
                      <PublicMediaImage
                        mediaId={draftApp.homeBgMediaId}
                        alt="Xem trước hình nền"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div
                    aria-hidden="true"
                    style={{
                      opacity: draftApp.overlayOpacity,
                      backgroundColor: draftApp.bgColor,
                    }}
                    className="absolute inset-0 pointer-events-none"
                  />
                  <div
                    style={{
                      backgroundColor: draftApp.cardColor,
                      borderColor: draftApp.borderColor,
                    }}
                    className="relative z-10 rounded-xl border p-4 space-y-2 shadow-sm"
                  >
                    <p className="font-serif-display text-base font-semibold">
                      {draftBrand.siteName}
                    </p>
                    <p className="text-xs opacity-80">{draftBrand.heroGreeting}</p>
                    <span
                      style={{ backgroundColor: draftApp.buttonColor }}
                      className="inline-block px-3 py-1.5 rounded-lg text-[11px] font-medium text-white"
                    >
                      Nút hành động mẫu
                    </span>
                  </div>
                </div>
              </section>

              {/* Branding Form */}
              <form
                onSubmit={handleSaveBranding}
                className="site-paper-sheet rounded-2xl border backdrop-blur-xs p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-serif-display text-lg font-semibold">Thông tin thương hiệu</h2>
                  <button
                    type="button"
                    onClick={() => {
                      draftBrandDirtyRef.current = true;
                      setDraftBrand(DEFAULT_BRANDING);
                    }}
                    className="text-xs text-[#666666] hover:underline"
                  >
                    Đặt lại
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Tên website</label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={draftBrand.siteName}
                    onChange={(e) => {
                      draftBrandDirtyRef.current = true;
                      setDraftBrand({ ...draftBrand, siteName: e.target.value });
                    }}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Slogan</label>
                  <input
                    type="text"
                    maxLength={140}
                    value={draftBrand.slogan}
                    onChange={(e) => {
                      draftBrandDirtyRef.current = true;
                      setDraftBrand({ ...draftBrand, slogan: e.target.value });
                    }}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Lời chào trang chủ</label>
                  <input
                    type="text"
                    maxLength={180}
                    value={draftBrand.heroGreeting}
                    onChange={(e) => {
                      draftBrandDirtyRef.current = true;
                      setDraftBrand({ ...draftBrand, heroGreeting: e.target.value });
                    }}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Mô tả chào mừng</label>
                  <textarea
                    rows={2}
                    maxLength={400}
                    value={draftBrand.heroDescription}
                    onChange={(e) => {
                      draftBrandDirtyRef.current = true;
                      setDraftBrand({ ...draftBrand, heroDescription: e.target.value });
                    }}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] text-xs"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    ref={logoFileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handleUploadAsset(e.target.files?.[0], 'logo')}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => logoFileRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl border border-[#E5DED4] text-xs inline-flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" /> Tải Logo
                  </button>
                  {draftBrand.logoMediaId && (
                    <button
                      type="button"
                      onClick={() => {
                        draftBrandDirtyRef.current = true;
                        setDraftBrand({ ...draftBrand, logoMediaId: null });
                      }}
                      className="text-xs text-[#B0574E] hover:underline"
                    >
                      Gỡ logo
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={savingBrand}
                  className="w-full py-2.5 rounded-xl site-btn-primary text-xs font-medium"
                >
                  {savingBrand ? 'Đang lưu...' : 'Lưu thông tin thương hiệu'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: SYSTEM LOGS & BACKUP */}
      {tab === 'system' && (
        <div className="space-y-6">
          <section className="site-paper-sheet rounded-2xl border backdrop-blur-xs p-6 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#5B6E52] dark:text-[#9CB092]" />
              <h2 className="font-serif-display text-xl font-semibold">
                Đồng bộ dữ liệu dùng chung thời gian thực
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-[#666666] dark:text-[#A6A095]">
              Mọi tài khoản Quản trị viên, Thành viên và Khách truy cập đều kết nối cùng một cơ sở
              dữ liệu đám mây dùng chung. Bài viết cộng đồng, thư viện nhạc nền và giao diện website
              sẽ tự động đồng bộ tức thời giữa tất cả trình duyệt và phiên bản chia sẻ.
            </p>
          </section>

          <section className="site-paper-sheet rounded-2xl border backdrop-blur-xs p-6 space-y-4">
            <h2 className="font-serif-display text-xl font-semibold">
              Sao lưu &amp; Khôi phục hệ thống
            </h2>
            <p className="text-xs text-[#666666] dark:text-[#A6A095]">
              Tải về bản sao lưu toàn bộ bài viết công khai, danh sách thành viên, thư viện nhạc và
              cấu hình website, hoặc khôi phục cấu hình giao diện từ tệp JSON.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleDownloadSystemBackup}
                className="px-4 py-2.5 rounded-xl site-btn-primary text-xs font-medium inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" /> Tải bản sao lưu toàn hệ thống (.JSON)
              </button>

              <input
                ref={restoreFileRef}
                type="file"
                accept="application/json,.json"
                onChange={handleRestoreSettingsBackup}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => restoreFileRef.current?.click()}
                className="px-4 py-2.5 rounded-xl border border-[#E5DED4] dark:border-[#32302B] text-xs font-medium inline-flex items-center gap-2"
              >
                <Upload className="w-4 h-4" /> Khôi phục cấu hình từ JSON
              </button>
            </div>
          </section>

          <section className="site-paper-sheet rounded-2xl border backdrop-blur-xs p-6 space-y-4">
            <h2 className="font-serif-display text-xl font-semibold">
              Nhật ký thao tác quản trị ({allLogs.length})
            </h2>
            {allLogs.length === 0 ? (
              <p className="text-xs text-[#666666]">Chưa có nhật ký nào.</p>
            ) : (
              <ul className="divide-y divide-[#E5DED4] dark:divide-[#32302B]">
                {allLogs.map((l) => (
                  <li key={l.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                    <span>
                      <strong>{l.admin_name || 'Admin'}</strong> · {l.action} · {l.detail}
                    </span>
                    <span className="font-mono-nums text-[#8F8174] shrink-0">
                      {new Date(l.created_at).toLocaleString('vi-VN')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* Edit Post Modal (Author Admin's own post) */}
      {editingPost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
          onClick={() => !savingPostEdit && setEditingPost(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSavePostEdit}
            className="w-full max-w-lg rounded-2xl bg-[#FAF8F3] dark:bg-[#201F1C] border site-hairline p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                Chỉnh sửa bài viết
              </h3>
              <button
                type="button"
                onClick={() => setEditingPost(null)}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-[#666666]"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#666666] dark:text-[#A6A095] mb-1">
                Tiêu đề
              </label>
              <input
                type="text"
                maxLength={200}
                value={editPostTitle}
                onChange={(e) => setEditPostTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#171614] border site-hairline text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#666666] dark:text-[#A6A095] mb-1">
                Nội dung
              </label>
              <textarea
                rows={5}
                maxLength={50000}
                value={editPostContent}
                onChange={(e) => setEditPostContent(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#171614] border site-hairline text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#666666] dark:text-[#A6A095] mb-1">
                Chế độ hiển thị
              </label>
              <select
                value={editPostVis}
                onChange={(e) =>
                  setEditPostVis(e.target.value as 'public' | 'private' | 'draft')
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#171614] border site-hairline text-sm"
              >
                <option value="public">Công khai</option>
                <option value="private">Riêng tư</option>
                <option value="draft">Bản nháp</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={savingPostEdit}
                onClick={() => setEditingPost(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-[#666666]"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={savingPostEdit}
                className="px-5 py-2 rounded-xl site-btn-primary text-xs font-medium disabled:opacity-50"
              >
                {savingPostEdit ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        </div>
      )}
    </motion.div>
  );
}
