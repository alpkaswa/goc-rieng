import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { StaticEditorialImage } from './AuthMedia';

export function AuthGateModal() {
  const {
    authModalOpen,
    authModalReason,
    closeAuthModal,
    navigate,
    loginWithGoogle,
    branding,
    showToast,
  } = useApp();

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (authModalOpen) {
      setErrorMsg(null);
    }
  }, [authModalOpen]);

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể đăng nhập bằng Google.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {authModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/45 backdrop-blur-xs p-4 py-6 overflow-y-auto"
          onClick={closeAuthModal}
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.99 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl my-auto bg-white dark:bg-[#201F1C] rounded-2xl border border-[#E5DED4] dark:border-[#32302B] overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch shadow-xl shadow-black/15"
          >
            <div className="hidden md:flex md:col-span-5 relative min-h-[440px] flex-col justify-end">
              <StaticEditorialImage
                src="/src/assets/images/hero_calm_room_1796570445553.jpg"
                alt="Góc viết nhật ký yên bình"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1F1C18]/85 via-[#1F1C18]/30 to-transparent" />
              <div className="relative z-10 p-7 text-[#FAF8F3]">
                <p className="text-[11px] tracking-widest uppercase text-[#EDE6DC]/80 mb-2">
                  {branding.siteName}
                </p>
                <h2 className="font-serif-display text-2xl font-semibold leading-snug text-balance">
                  {branding.slogan}
                </h2>
                <p className="mt-2.5 text-xs leading-relaxed text-[#EDE6DC]/85">
                  Viết nhật ký riêng tư hoặc chia sẻ tâm sự cùng mọi người.
                </p>
              </div>
            </div>

            <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div>
                <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-[#E5DED4] dark:border-[#32302B]">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#5B6E52] dark:text-[#9CB092]">
                    Đăng nhập
                  </span>
                  <button
                    type="button"
                    onClick={closeAuthModal}
                    className="w-10 h-10 -mr-1.5 rounded-xl text-[#666666] dark:text-[#A6A095] hover:bg-[#FAF8F3] dark:hover:bg-[#292723] hover:text-[#2F2D2A] dark:hover:text-[#EFECE6] flex items-center justify-center transition-colors shrink-0"
                    aria-label="Đóng hộp thoại đăng nhập"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {authModalReason && (
                  <p className="mb-4 px-3.5 py-2.5 rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] text-xs leading-relaxed text-[#666666] dark:text-[#A6A095]">
                    {authModalReason}
                  </p>
                )}

                <h3 className="font-serif-display text-2xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6] text-balance">
                  Đăng nhập vào {branding.siteName}
                </h3>
                <p className="mt-2 text-sm text-[#666666] dark:text-[#A6A095] leading-relaxed">
                  Dùng tài khoản Google để đăng nhập và lưu đồng bộ nhật ký, ảnh và cài đặt trên các thiết bị của bạn.
                </p>

                {errorMsg && (
                  <div
                    role="alert"
                    className="mt-4 px-4 py-3 rounded-xl bg-[#FDF2F0] dark:bg-[#332321] border border-[#E8C5C0] dark:border-[#5C312D] text-sm text-[#994840] dark:text-[#E0897F]"
                  >
                    {errorMsg}
                  </div>
                )}

                <div className="mt-6 space-y-3">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleGoogleSignIn}
                    className="w-full py-3.5 px-6 min-h-[48px] rounded-xl site-btn-primary text-sm font-medium flex items-center justify-center gap-3 transition-opacity active:scale-[0.99] disabled:opacity-60"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="currentColor"
                        d="M21.35 11.1h-9.17v2.92h5.35c-.46 2.38-2.51 3.88-5.35 3.88a5.88 5.88 0 0 1 0-11.76c1.5 0 2.86.56 3.91 1.48l2.14-2.14A8.95 8.95 0 0 0 12.18 3a9 9 0 1 0 0 18c5.2 0 8.65-3.66 8.65-8.8 0-.42-.04-.74-.13-1.1Z"
                      />
                    </svg>
                    <span>{submitting ? 'Đang đăng nhập...' : 'Tiếp tục với Google'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <div className="p-3.5 rounded-xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] flex items-start gap-2.5 text-xs text-[#666666] dark:text-[#A6A095]">
                    <ShieldCheck className="w-4 h-4 text-[#5B6E52] dark:text-[#9CB092] shrink-0 mt-0.5" />
                    <span className="leading-relaxed">
                      Các bài viết riêng tư và bản ghi âm chỉ hiển thị với riêng tài khoản của bạn.
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between text-xs text-[#666666] dark:text-[#A6A095]">
                <span>Gặp sự cố khi đăng nhập?</span>
                <button
                  type="button"
                  onClick={() => {
                    closeAuthModal();
                    navigate('forgot-password');
                  }}
                  className="font-medium text-[#5B6E52] dark:text-[#9CB092] hover:underline"
                >
                  Hướng dẫn khôi phục tài khoản Google
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
