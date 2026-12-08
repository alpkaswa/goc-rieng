import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Camera,
  LogOut,
  Sun,
  Moon,
  Download,
  Upload,
  Trash2,
  FileText,
  User as UserIcon,
  ShieldCheck,
  Bell,
  ExternalLink,
} from 'lucide-react';
import { deleteUser, reauthenticateWithPopup } from 'firebase/auth';
import { useApp } from '../contexts/AppContext';
import { auth, googleProvider } from '../lib/firebase';
import { deleteMediaAssetFromFirestore } from '../lib/firebaseMedia';
import {
  deleteMyAccountAndData,
  exportMyAccountData,
  restoreMyDiaryEntries,
  updateMyAvatar,
  updateMyProfile,
} from '../lib/firebaseService';
import type { DiaryEntry } from '../shared/moods';
import { UserAvatar } from '../components/AuthMedia';

export function AccountPage() {
  const {
    user,
    navigate,
    updateUserState,
    openAvatarModal,
    setReadingPanelOpen,
    toggleTheme,
    updateNotificationPrefs,
    logout,
    showToast,
    confirmAction,
  } = useApp();

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [restoring, setRestoring] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName);
      setBio(user.bio || '');
    }
  }, [user]);

  if (!user) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSavingProfile(true);
    try {
      const updated = await updateMyProfile(user.id, {
        displayName: displayName.trim(),
        bio: bio.trim(),
      });
      updateUserState(updated);
      showToast('Đã cập nhật hồ sơ cá nhân.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật hồ sơ.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleResetAvatar = async () => {
    const oldAvatarId = user.avatarId;
    try {
      const updated = await updateMyAvatar(user.id, null);
      updateUserState(updated);
      if (oldAvatarId) {
        void deleteMediaAssetFromFirestore(oldAvatarId).catch(() => {});
      }
      showToast('Đã khôi phục ảnh đại diện mặc định.', 'info');
    } catch {
      showToast('Không thể đặt lại ảnh đại diện.', 'error');
    }
  };

  const handleDownloadExport = async (format: 'txt' | 'json') => {
    try {
      const data = await exportMyAccountData(user);
      let blob: Blob;
      if (format === 'txt') {
        const lines: string[] = [
          `GÓC RIÊNG – NHẬT KÝ CÁ NHÂN (${data.user.displayName})`,
          `Xuất lúc: ${new Date(data.exportedAt).toLocaleString('vi-VN')}`,
          '====================================================',
          '',
        ];
        for (const entry of data.diaryEntries) {
          lines.push(`[${entry.entryDate}] ${entry.title || '(Không tiêu đề)'}`);
          lines.push(
            `Chế độ: ${entry.visibility} · Cảm xúc: ${entry.moods.join(', ') || 'Không có'}`
          );
          if (entry.tags.length > 0) {
            lines.push(`Thẻ: ${entry.tags.map((t) => `#${t}`).join(' ')}`);
          }
          lines.push('');
          lines.push(entry.content);
          lines.push('');
          lines.push('----------------------------------------------------');
          lines.push('');
        }
        blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
      } else {
        blob = new Blob([JSON.stringify(data, null, 2)], {
          type: 'application/json;charset=utf-8',
        });
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download =
        format === 'txt' ? 'goc-rieng-nhat-ky.txt' : 'goc-rieng-sao-luu.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(
        format === 'txt' ? 'Đã xuất nhật ký thành tệp văn bản.' : 'Đã tải xuống bản sao lưu JSON.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi khi xuất tệp.', 'error');
    }
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoring(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        diaryEntries?: Partial<DiaryEntry>[];
        entries?: Partial<DiaryEntry>[];
      };
      const items = Array.isArray(parsed.diaryEntries)
        ? parsed.diaryEntries
        : Array.isArray(parsed.entries)
          ? parsed.entries
          : [];
      const res = await restoreMyDiaryEntries(user, items);
      showToast(
        `Đã khôi phục ${res.importedCount} bài nhật ký${
          res.skippedCount > 0 ? ` (bỏ qua ${res.skippedCount} bài trùng/trống)` : ''
        }.`,
        'success'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Tệp sao lưu không hợp lệ.',
        'error'
      );
    } finally {
      setRestoring(false);
      if (restoreInputRef.current) restoreInputRef.current.value = '';
    }
  };

  const handleDeleteAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteConfirmText.trim().toUpperCase() !== 'XOA') {
      showToast('Vui lòng nhập chữ XOA để xác nhận xóa tài khoản.', 'error');
      return;
    }
    confirmAction({
      title: 'Xóa vĩnh viễn tài khoản và toàn bộ dữ liệu?',
      description:
        'Tất cả bài nhật ký, hình ảnh, bản ghi âm và bình luận của bạn sẽ bị xóa hoàn toàn khỏi hệ thống.',
      confirmLabel: 'Xóa tài khoản vĩnh viễn',
      dangerous: true,
      onConfirm: async () => {
        setDeletingAccount(true);
        try {
          const fbUser = auth.currentUser;
          if (!fbUser) {
            throw new Error('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
          }
          await reauthenticateWithPopup(fbUser, googleProvider);
          await deleteMyAccountAndData(user);
          await deleteUser(fbUser);
          showToast('Tài khoản và toàn bộ dữ liệu đã được xóa.', 'info');
          await logout();
        } catch (err) {
          showToast(
            err instanceof Error ? err.message : 'Không thể xóa tài khoản lúc này.',
            'error'
          );
        } finally {
          setDeletingAccount(false);
        }
      },
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="max-w-4xl mx-auto space-y-8"
    >
      <div className="pb-6 border-b site-hairline flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
            Tài khoản &amp; không gian cá nhân
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#666666] dark:text-[#A6A095]">
            Quản lý hồ sơ, giao diện và sao lưu nhật ký của bạn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('profile', { profileUserId: user.id })}
            className="px-3.5 py-2.5 min-h-[42px] rounded-xl border border-[#E5DED4] dark:border-[#32302B] hover:bg-[#EDE6DC]/60 dark:hover:bg-[#292723] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <UserIcon className="w-4 h-4 text-[#8F8174]" />
            <span>Trang cá nhân</span>
          </button>

          <button
            type="button"
            onClick={() => setReadingPanelOpen(true)}
            className="px-3.5 py-2.5 min-h-[42px] rounded-xl border border-[#E5DED4] dark:border-[#32302B] hover:bg-[#EDE6DC]/60 dark:hover:bg-[#292723] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <span className="font-serif-display font-semibold">Aa</span>
            <span>Cỡ chữ &amp; đọc</span>
          </button>

          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="px-3.5 py-2.5 min-h-[42px] rounded-xl site-btn-primary text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Quản trị viên</span>
            </button>
          )}

          <button
            type="button"
            onClick={logout}
            className="px-3.5 py-2.5 min-h-[42px] rounded-xl border border-[#E5DED4] dark:border-[#32302B] hover:bg-[#EDE6DC]/60 dark:hover:bg-[#292723] text-xs font-medium text-[#B0574E] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>

      {/* Profile & Avatar */}
      <section className="site-paper-sheet rounded-2xl border p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center backdrop-blur-xs">
        <div className="md:col-span-4 flex flex-col items-center text-center">
          <div className="relative">
            <UserAvatar
              avatarId={user.avatarId}
              name={user.displayName}
              sizeClass="w-28 h-28"
              thumb={false}
              useProtected
            />
            <button
              type="button"
              onClick={openAvatarModal}
              aria-label="Chỉnh sửa ảnh đại diện"
              title="Đổi hoặc cắt ảnh đại diện"
              className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-white dark:bg-[#292723] border border-[#E5DED4] dark:border-[#3A3731] shadow-sm flex items-center justify-center text-[#2F2D2A] dark:text-[#EFECE6] hover:bg-[#FAF8F3] dark:hover:bg-[#35322C] transition-colors"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={openAvatarModal}
              className="px-4 py-2 min-h-[40px] rounded-xl bg-[#EDE6DC] dark:bg-[#292723] hover:bg-[#E2D9CC] dark:hover:bg-[#33302A] text-xs font-medium text-[#2F2D2A] dark:text-[#EFECE6] inline-flex items-center gap-1.5 transition-colors"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Đổi &amp; cắt ảnh đại diện</span>
            </button>
            {user.avatarId && (
              <button
                type="button"
                onClick={handleResetAvatar}
                className="px-3 py-2 min-h-[40px] rounded-xl text-xs text-[#666666] dark:text-[#A6A095] hover:underline"
              >
                Dùng mặc định
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="md:col-span-8 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#666666] dark:text-[#A6A095] mb-1">
              Email tài khoản Google (luôn được giữ bí mật)
            </label>
            <input
              type="email"
              disabled
              value={user.email}
              className="w-full px-4 py-2.5 min-h-[44px] rounded-xl bg-[#FAF8F3]/60 dark:bg-[#171614]/60 border border-[#E5DED4] dark:border-[#32302B] text-sm text-[#666666] dark:text-[#A6A095]"
            />
          </div>

          <div>
            <label
              htmlFor="account-display-name"
              className="block text-xs font-medium text-[#666666] dark:text-[#A6A095] mb-1"
            >
              Tên hiển thị
            </label>
            <input
              id="account-display-name"
              type="text"
              required
              maxLength={60}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-4 py-2.5 min-h-[44px] rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] text-sm text-[#2F2D2A] dark:text-[#EFECE6]"
            />
          </div>

          <div>
            <label
              htmlFor="account-bio"
              className="block text-xs font-medium text-[#666666] dark:text-[#A6A095] mb-1"
            >
              Giới thiệu ngắn (hiển thị trên trang cá nhân)
            </label>
            <textarea
              id="account-bio"
              rows={2}
              maxLength={300}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Vài dòng về bạn..."
              className="w-full px-4 py-2.5 rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] text-sm text-[#2F2D2A] dark:text-[#EFECE6]"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="px-5 py-2.5 min-h-[44px] rounded-xl site-btn-primary text-sm font-medium transition-colors disabled:opacity-60"
          >
            {savingProfile ? 'Đang lưu...' : 'Lưu hồ sơ'}
          </button>
        </form>
      </section>

      {/* Theme & Security */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Appearance Light / Dark */}
        <section className="site-paper-sheet rounded-2xl border p-6 sm:p-7 flex flex-col justify-between backdrop-blur-xs">
          <div>
            <h2 className="font-serif-display text-xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
              Giao diện sáng / tối
            </h2>
            <p className="mt-1.5 text-sm text-[#666666] dark:text-[#A6A095]">
              Chọn giao diện sáng hoặc tối.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => user.theme === 'dark' && toggleTheme()}
              className={`p-4 rounded-2xl border text-left transition-all ${
                user.theme === 'light'
                  ? 'border-[#5B6E52] bg-[#FAF8F3]'
                  : 'border-[#32302B] bg-[#171614] opacity-70 hover:opacity-100'
              }`}
            >
              <Sun className="w-5 h-5 text-[#8F8174] mb-2" />
              <p className="text-sm font-medium text-[#2F2D2A] dark:text-[#EFECE6]">Giao diện sáng</p>
              <p className="text-[11px] text-[#666666] dark:text-[#A6A095]">Nền sáng dễ đọc</p>
            </button>

            <button
              type="button"
              onClick={() => user.theme === 'light' && toggleTheme()}
              className={`p-4 rounded-2xl border text-left transition-all ${
                user.theme === 'dark'
                  ? 'border-[#9CB092] bg-[#171614]'
                  : 'border-[#E5DED4] bg-[#FAF8F3] opacity-75 hover:opacity-100'
              }`}
            >
              <Moon className="w-5 h-5 text-[#9CB092] mb-2" />
              <p className="text-sm font-medium text-[#2F2D2A] dark:text-[#EFECE6]">Giao diện tối</p>
              <p className="text-[11px] text-[#666666] dark:text-[#A6A095]">Nền tối dịu mắt</p>
            </button>
          </div>
        </section>

        {/* Google Account Security */}
        <section className="site-paper-sheet rounded-2xl border p-6 sm:p-7 flex flex-col justify-between backdrop-blur-xs space-y-4">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#5B6E52] dark:text-[#9CB092]" />
              <h2 className="font-serif-display text-xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                Bảo mật đăng nhập Google
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-[#666666] dark:text-[#A6A095]">
              Tài khoản của bạn được xác thực trực tiếp qua Google (
              <strong className="text-[#2F2D2A] dark:text-[#EFECE6]">{user.email}</strong>) và đồng
              bộ dữ liệu tức thời trên cùng một hệ thống chung.
            </p>
            <p className="text-xs text-[#8F8174] dark:text-[#A6A095]">
              Vai trò hiện tại:{' '}
              <span className="font-medium text-[#2F2D2A] dark:text-[#EFECE6]">
                {user.role === 'admin' ? 'Quản trị viên hệ thống' : 'Thành viên'}
              </span>
            </p>
          </div>

          <div>
            <a
              href="https://myaccount.google.com/security"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 min-h-[42px] rounded-xl bg-[#EDE6DC] dark:bg-[#292723] hover:bg-[#E1D8CA] dark:hover:bg-[#34312B] text-xs font-medium text-[#2F2D2A] dark:text-[#EFECE6] inline-flex items-center gap-2 transition-colors"
            >
              <span>Quản lý bảo mật tài khoản Google</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </section>
      </div>

      {/* Personal Notification Preferences */}
      <section className="site-paper-sheet rounded-2xl border p-6 sm:p-8 space-y-4 backdrop-blur-xs">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-[#8F8174]" />
          <h2 className="font-serif-display text-xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
            Cài đặt thông báo cá nhân
          </h2>
        </div>
        <p className="text-sm text-[#666666] dark:text-[#A6A095]">
          Chọn các loại thông báo muốn hiển thị trên web. Ứng dụng không gửi email hay thông báo
          đẩy khi chưa bật.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {[
            {
              key: 'inAppEnabled' as const,
              label: 'Nhận thông báo trong website',
              desc: 'Hiển thị thông báo trực tiếp tại biểu tượng chuông.',
            },
            {
              key: 'postLikes' as const,
              label: 'Lượt thích bài viết',
              desc: 'Thông báo khi có người thích bài viết của bạn.',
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
            const checked = user.notificationPrefs[item.key];
            const disabled =
              item.key !== 'inAppEnabled' && !user.notificationPrefs.inAppEnabled;
            return (
              <label
                key={item.key}
                className={`flex items-center justify-between gap-3 p-4 rounded-2xl border border-[#E5DED4] dark:border-[#32302B] bg-[#FAF8F3]/80 dark:bg-[#171614] cursor-pointer ${
                  disabled ? 'opacity-50' : ''
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                    {item.label}
                  </p>
                  <p className="text-[11px] text-[#666666] dark:text-[#A6A095] mt-0.5">
                    {item.desc}
                  </p>
                </div>
                <input
                  type="checkbox"
                  disabled={disabled}
                  checked={checked}
                  onChange={() => {
                    updateNotificationPrefs({
                      ...user.notificationPrefs,
                      [item.key]: !checked,
                    });
                    showToast('Đã lưu cài đặt thông báo.', 'info');
                  }}
                  className="w-4 h-4 accent-[#5B6E52] shrink-0"
                />
              </label>
            );
          })}
        </div>
      </section>

      {/* Data Export & Backup */}
      <section className="site-paper-sheet rounded-2xl border p-6 sm:p-8 space-y-4 backdrop-blur-xs">
        <h2 className="font-serif-display text-xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
          Quản lý &amp; sao lưu dữ liệu cá nhân
        </h2>
        <p className="text-sm text-[#666666] dark:text-[#A6A095]">
          Bạn có thể xuất nhật ký để đọc ngoại tuyến hoặc sao lưu toàn bộ bài viết bất kỳ lúc nào.
        </p>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={() => handleDownloadExport('txt')}
            className="px-4 py-2.5 min-h-[44px] rounded-xl border border-[#E5DED4] dark:border-[#32302B] hover:bg-[#EDE6DC]/60 dark:hover:bg-[#292723] text-sm font-medium inline-flex items-center gap-2"
          >
            <FileText className="w-4 h-4 text-[#5B6E52] dark:text-[#9CB092]" />
            <span>Xuất nhật ký (.TXT)</span>
          </button>

          <button
            type="button"
            onClick={() => handleDownloadExport('json')}
            className="px-4 py-2.5 min-h-[44px] rounded-xl border border-[#E5DED4] dark:border-[#32302B] hover:bg-[#EDE6DC]/60 dark:hover:bg-[#292723] text-sm font-medium inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4 text-[#8F8174]" />
            <span>Sao lưu dữ liệu (.JSON)</span>
          </button>

          <input
            ref={restoreInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleRestoreFile}
            className="hidden"
          />
          <button
            type="button"
            disabled={restoring}
            onClick={() => restoreInputRef.current?.click()}
            className="px-4 py-2.5 min-h-[44px] rounded-xl border border-[#E5DED4] dark:border-[#32302B] hover:bg-[#EDE6DC]/60 dark:hover:bg-[#292723] text-sm font-medium inline-flex items-center gap-2"
          >
            <Upload className="w-4 h-4 text-[#8F8174]" />
            <span>{restoring ? 'Đang khôi phục...' : 'Khôi phục từ bản sao lưu'}</span>
          </button>
        </div>
      </section>

      {/* Danger Zone: Delete Account */}
      <section className="site-paper-sheet rounded-2xl border border-[#E8C5C0] dark:border-[#5C312D] p-6 sm:p-8 space-y-4 backdrop-blur-xs">
        <h2 className="font-serif-display text-xl font-semibold text-[#B0574E] dark:text-[#E0897F]">
          Xóa tài khoản &amp; toàn bộ dữ liệu
        </h2>
        <p className="text-sm text-[#666666] dark:text-[#A6A095]">
          Hành động này sẽ yêu cầu xác thực lại bằng Google và xóa vĩnh viễn tài khoản, tất cả nhật
          ký, hình ảnh và bản ghi âm của bạn. Không thể hoàn tác.
        </p>

        <form onSubmit={handleDeleteAccount} className="flex flex-col sm:flex-row gap-3 pt-1">
          <input
            type="text"
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            placeholder='Nhập "XOA" để xác nhận...'
            className="flex-1 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E8C5C0] dark:border-[#5C312D] text-sm"
          />
          <button
            type="submit"
            disabled={deletingAccount}
            className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#B0574E] hover:bg-[#994840] text-white text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-60"
          >
            <Trash2 className="w-4 h-4" />
            <span>{deletingAccount ? 'Đang xóa...' : 'Xóa tài khoản'}</span>
          </button>
        </form>
      </section>
    </motion.div>
  );
}
