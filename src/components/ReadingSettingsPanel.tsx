import { AnimatePresence, motion } from 'motion/react';
import { X, Minus, Plus, Sun, Moon, Eye, RotateCcw } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { DEFAULT_READING_PREFS, FONT_OPTIONS } from '../shared/moods';

export function ReadingSettingsPanel() {
  const {
    readingPrefs,
    updateReadingPrefs,
    readingPanelOpen,
    setReadingPanelOpen,
    guestTheme,
    toggleGuestOrUserTheme,
  } = useApp();

  return (
    <AnimatePresence>
      {readingPanelOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-xs"
          onClick={() => setReadingPanelOpen(false)}
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#FAF8F3] dark:bg-[#201F1C] border-l border-[#E5DED4] dark:border-[#32302B] h-full overflow-y-auto p-6 space-y-6 shadow-xl shadow-black/15"
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#E5DED4] dark:border-[#32302B]">
              <div>
                <h2 className="font-serif-display text-xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                  Cài đặt chữ & đọc
                </h2>
                <p className="text-xs text-[#666666] dark:text-[#A6A095] mt-0.5">
                  Tùy chỉnh cỡ chữ và cách hiển thị bài viết
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReadingPanelOpen(false)}
                className="p-2 rounded-xl text-[#666666] dark:text-[#A6A095] hover:bg-[#EDE6DC] dark:hover:bg-[#292723]"
                aria-label="Đóng cài đặt chữ"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Live Preview Sample */}
            <div className="p-4 rounded-2xl bg-white dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B]">
              <p className="text-[11px] text-[#8F8174] mb-1.5">Xem trước đoạn văn</p>
              <p className="reading-prose text-[#2F2D2A] dark:text-[#EFECE6]">
                Đây là đoạn văn mẫu để bạn xem thử phông chữ, cỡ chữ và khoảng cách dòng trước khi đọc bài.
              </p>
            </div>

            {/* Light / Dark Toggle */}
            <div>
              <p className="text-xs font-medium text-[#666666] dark:text-[#A6A095] mb-2">
                Chế độ hiển thị
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => guestTheme === 'dark' && toggleGuestOrUserTheme()}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 transition-colors ${
                    guestTheme === 'light'
                      ? 'border-[#5B6E52] bg-white text-[#2F2D2A]'
                      : 'border-[#32302B] text-[#A6A095]'
                  }`}
                >
                  <Sun className="w-4 h-4" />
                  <span>Sáng</span>
                </button>
                <button
                  type="button"
                  onClick={() => guestTheme === 'light' && toggleGuestOrUserTheme()}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 transition-colors ${
                    guestTheme === 'dark'
                      ? 'border-[#9CB092] bg-[#171614] text-[#EFECE6]'
                      : 'border-[#E5DED4] text-[#666666]'
                  }`}
                >
                  <Moon className="w-4 h-4" />
                  <span>Tối</span>
                </button>
              </div>
            </div>

            {/* Font Family */}
            <div>
              <p className="text-xs font-medium text-[#666666] dark:text-[#A6A095] mb-2">
                Phông chữ đọc bài
              </p>
              <div className="space-y-1.5">
                {FONT_OPTIONS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => updateReadingPrefs({ ...readingPrefs, fontFamily: f.id })}
                    style={{ fontFamily: f.css }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-sm transition-colors ${
                      readingPrefs.fontFamily === f.id
                        ? 'border-[#5B6E52] bg-white dark:bg-[#292723] text-[#2F2D2A] dark:text-[#EFECE6] font-medium'
                        : 'border-[#E5DED4] dark:border-[#32302B] text-[#666666] dark:text-[#A6A095] hover:bg-white/60 dark:hover:bg-[#292723]/60'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Font Size */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-[#666666] dark:text-[#A6A095]">
                  Kích thước chữ
                </span>
                <span className="text-xs font-mono-nums text-[#2F2D2A] dark:text-[#EFECE6]">
                  {readingPrefs.fontSize}px
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateReadingPrefs({
                      ...readingPrefs,
                      fontSize: Math.max(14, readingPrefs.fontSize - 1),
                    })
                  }
                  className="flex-1 py-2.5 rounded-xl border border-[#E5DED4] dark:border-[#32302B] bg-white dark:bg-[#171614] flex items-center justify-center hover:bg-[#EDE6DC]/60"
                  aria-label="Giảm cỡ chữ"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateReadingPrefs({
                      ...readingPrefs,
                      fontSize: Math.min(22, readingPrefs.fontSize + 1),
                    })
                  }
                  className="flex-1 py-2.5 rounded-xl border border-[#E5DED4] dark:border-[#32302B] bg-white dark:bg-[#171614] flex items-center justify-center hover:bg-[#EDE6DC]/60"
                  aria-label="Tăng cỡ chữ"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Line Height */}
            <div>
              <p className="text-xs font-medium text-[#666666] dark:text-[#A6A095] mb-2">
                Khoảng cách dòng
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { val: 1.5, label: 'Gọn (1.5)' },
                  { val: 1.75, label: 'Vừa (1.75)' },
                  { val: 2.0, label: 'Thoáng (2.0)' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => updateReadingPrefs({ ...readingPrefs, lineHeight: opt.val })}
                    className={`py-2 px-2 rounded-xl border text-xs font-medium transition-colors ${
                      readingPrefs.lineHeight === opt.val
                        ? 'border-[#5B6E52] bg-white dark:bg-[#292723] text-[#2F2D2A] dark:text-[#EFECE6]'
                        : 'border-[#E5DED4] dark:border-[#32302B] text-[#666666] dark:text-[#A6A095]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Reading Width */}
            <div>
              <p className="text-xs font-medium text-[#666666] dark:text-[#A6A095] mb-2">
                Độ rộng vùng đọc
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'narrow' as const, label: 'Hẹp' },
                  { id: 'medium' as const, label: 'Vừa' },
                  { id: 'wide' as const, label: 'Rộng' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateReadingPrefs({ ...readingPrefs, maxWidth: opt.id })}
                    className={`py-2 px-2 rounded-xl border text-xs font-medium transition-colors ${
                      readingPrefs.maxWidth === opt.id
                        ? 'border-[#5B6E52] bg-white dark:bg-[#292723] text-[#2F2D2A] dark:text-[#EFECE6]'
                        : 'border-[#E5DED4] dark:border-[#32302B] text-[#666666] dark:text-[#A6A095]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Easy Reading Mode */}
            <label className="flex items-center justify-between p-3.5 rounded-2xl bg-white dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] cursor-pointer">
              <div className="flex items-center gap-2.5">
                <Eye className="w-4 h-4 text-[#5B6E52] dark:text-[#9CB092]" />
                <div>
                  <p className="text-xs font-medium text-[#2F2D2A] dark:text-[#EFECE6]">
                    Chế độ chữ dễ đọc
                  </p>
                  <p className="text-[11px] text-[#666666] dark:text-[#A6A095]">
                    Tăng độ giãn chữ nhẹ, giảm mỏi mắt
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={readingPrefs.readableMode}
                onChange={(e) =>
                  updateReadingPrefs({ ...readingPrefs, readableMode: e.target.checked })
                }
                className="w-4 h-4 accent-[#5B6E52]"
              />
            </label>

            <button
              type="button"
              onClick={() => updateReadingPrefs({ ...DEFAULT_READING_PREFS })}
              className="w-full py-2.5 rounded-xl border border-[#E5DED4] dark:border-[#32302B] text-xs font-medium text-[#666666] dark:text-[#A6A095] hover:bg-[#EDE6DC]/60 dark:hover:bg-[#292723] inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Khôi phục mặc định</span>
            </button>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
