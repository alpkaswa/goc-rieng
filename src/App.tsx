import { AnimatePresence, motion } from 'motion/react';
import { AppProvider, useApp } from './contexts/AppContext';
import { AuthGateModal } from './components/AuthGate';
import { AvatarCropModal } from './components/AvatarCropModal';
import { ReadingSettingsPanel } from './components/ReadingSettingsPanel';
import { TopNavAndMiniPlayer } from './components/TopNavAndMiniPlayer';
import { PageBackgroundLayer } from './components/PageBackgroundLayer';
import { HomePage } from './pages/HomePage';
import { CommunityPage } from './pages/CommunityPage';
import { DiaryEditorPage } from './pages/DiaryEditorPage';
import { VoiceDiaryPage } from './pages/VoiceDiaryPage';
import { DashboardPage } from './pages/DashboardPage';
import { MemoriesPage } from './pages/MemoriesPage';
import { ProfilePage } from './pages/ProfilePage';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { FirebaseErrorBoundary } from './components/FirebaseErrorBoundary';

function SanctuaryShell() {
  const { authLoading, currentPage, branding, appearance } = useApp();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] dark:bg-[#171614] flex flex-col items-center justify-center p-6">
        <p className="font-serif-display text-2xl text-[#2F2D2A] dark:text-[#EFECE6]">
          {branding.siteName}
        </p>
        <p className="mt-2 text-xs text-[#666666] dark:text-[#A6A095]">
          Đang tải dữ liệu...
        </p>
      </div>
    );
  }

  const bgScope =
    currentPage === 'home' ? 'home' : currentPage === 'community' ? 'community' : 'site';

  return (
    <div className="min-h-screen text-[#2F2D2A] dark:text-[#EFECE6] flex flex-col relative">
      <PageBackgroundLayer appearance={appearance} scope={bgScope} />
      <TopNavAndMiniPlayer />

      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 pb-28 md:pb-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPage}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
          >
            {currentPage === 'home' && <HomePage />}
            {currentPage === 'community' && <CommunityPage />}
            {currentPage === 'diary' && <DiaryEditorPage />}
            {currentPage === 'voice' && <VoiceDiaryPage />}
            {currentPage === 'dashboard' && <DashboardPage />}
            {currentPage === 'memories' && <MemoriesPage />}
            {currentPage === 'profile' && <ProfilePage />}
            {currentPage === 'account' && <AccountPage />}
            {currentPage === 'admin' && <AdminDashboardPage />}
            {currentPage === 'forgot-password' && <ForgotPasswordPage />}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="relative z-10 hidden md:block border-t site-hairline py-6 bg-[#FAF8F3]/85 dark:bg-[#171614]/85 backdrop-blur-xs">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between text-xs text-[#666666] dark:text-[#A6A095]">
          <span className="font-serif-display italic text-sm text-[#2F2D2A] dark:text-[#EFECE6]">
            {branding.siteName}
            <span className="not-italic font-sans text-xs text-[#666666] dark:text-[#A6A095] ml-2">
              · {branding.slogan}
            </span>
          </span>
          <span>Nhật ký cá nhân &amp; chia sẻ cảm xúc.</span>
        </div>
      </footer>

      <AuthGateModal />
      <AvatarCropModal />
      <ReadingSettingsPanel />
    </div>
  );
}

export default function App() {
  return (
    <FirebaseErrorBoundary>
      <AppProvider>
        <SanctuaryShell />
      </AppProvider>
    </FirebaseErrorBoundary>
  );
}
