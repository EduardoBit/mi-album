import { BrowserRouter, Route, Routes } from 'react-router';
import { RequireAuth } from '@/app/guards/RequireAuth';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { RegisterPage } from '@/features/auth/pages/RegisterPage';
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage';
import { InvitePage } from '@/features/auth/pages/InvitePage';
import { HomePage } from '@/features/home/pages/HomePage';
import { SettingsPage } from '@/features/home/pages/SettingsPage';
import { ChaptersPage } from '@/features/chapters/pages/ChaptersPage';
import { ProtagonistsSettingsPage } from '@/features/protagonists/pages/ProtagonistsSettingsPage';
import { ChapterDetailPage } from '@/features/chapters/pages/ChapterDetailPage';
import { MemoriesPage } from '@/features/memories/pages/MemoriesPage';
import { TimelinePage } from '@/features/timeline/pages/TimelinePage';
import { SpecialDatesPage } from '@/features/dates/pages/SpecialDatesPage';
import { LettersPage } from '@/features/letters/pages/LettersPage';
import { MusicPage } from '@/features/music/pages/MusicPage';
import { TripsPage } from '@/features/trips/pages/TripsPage';
import { BucketListPage } from '@/features/bucket-list/pages/BucketListPage';
import { BackupPage } from '@/features/backup/pages/BackupPage';
import { MediaPage } from '@/features/media/pages/MediaPage';
import { MemoryJarPage } from '@/features/jar/pages/MemoryJarPage';
import { TimeCapsulesPage } from '@/features/capsules/pages/TimeCapsulesPage';
import { YearlySummaryPage } from '@/features/summary/pages/YearlySummaryPage';
import { OnThisDayPage } from '@/features/on-this-day/pages/OnThisDayPage';
import { BookExperience } from '@/experiences/book/BookExperience';
import { YoutubeDiagnosticPage } from '@/experiences/book/pages/YoutubeDiagnosticPage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/invite/:token" element={<InvitePage />} />
        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route path="/app" element={<HomePage />} />
            <Route path="/app/book" element={<BookExperience />} />
            <Route path="/app/youtube-diagnostic" element={<YoutubeDiagnosticPage />} />
            <Route path="/app/story" element={<ChaptersPage />} />
            <Route path="/app/protagonists" element={<ProtagonistsSettingsPage />} />
            <Route path="/app/story/:id" element={<ChapterDetailPage />} />
            <Route path="/app/gallery" element={<MemoriesPage />} />
            <Route path="/app/timeline" element={<TimelinePage />} />
            <Route path="/app/dates" element={<SpecialDatesPage />} />
            <Route path="/app/letters" element={<LettersPage />} />
            <Route path="/app/music" element={<MusicPage />} />
            <Route path="/app/trips" element={<TripsPage />} />
            <Route path="/app/bucket-list" element={<BucketListPage />} />
            <Route path="/app/media" element={<MediaPage />} />
            <Route path="/app/backup" element={<BackupPage />} />
            <Route path="/app/jar" element={<MemoryJarPage />} />
            <Route path="/app/capsules" element={<TimeCapsulesPage />} />
            <Route path="/app/on-this-day" element={<OnThisDayPage />} />
            <Route path="/app/summary" element={<YearlySummaryPage />} />
            <Route path="/app/settings" element={<SettingsPage />} />
          </Route>
        </Route>
        <Route path="*" element={<LoginPage />} />
      </Routes>
    </BrowserRouter>
  );
}