import React, { useRef, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { OnboardingProfileModal } from "#/components/auth/OnboardingProfileModal";
import { useAuthStore } from "#/store/useAuthStore";
import { getArtistProfileApi } from "#/api/artist";

export const ArtistLayout = () => {
  const location = useLocation();
  const mainRef = useRef(null);
  const {
    artist,
    pendingNewAccountOnboarding,
    dismissedOnboardingArtistIds,
    setOnboardingDismissed,
    setArtist,
  } = useAuthStore();
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);

  // Gọi API lấy profile nghệ sĩ khi đã đăng nhập và đồng bộ vào store
  const { data: profileRes } = useQuery({
    queryKey: ["artistProfile"],
    queryFn: getArtistProfileApi,
    staleTime: 1000 * 60 * 5, // 5 phút
  });

  useEffect(() => {
    if (profileRes?.data) {
      setArtist((prev) => ({
        ...prev,
        ...profileRes.data,
      }));
    }
  }, [profileRes, setArtist]);

  // Chỉ tự động hiển thị Onboarding 1 lần duy nhất cho tài khoản MỚI TẠO (từ RegisterPage)
  useEffect(() => {
    const artistId = artist?.id || artist?.artistId;
    const isDismissed = artistId && dismissedOnboardingArtistIds?.includes(artistId);
    const alreadyHasMedia = Boolean(artist?.avatarUrl && artist?.coverUrl);

    if (pendingNewAccountOnboarding && !isDismissed && !alreadyHasMedia) {
      setIsOnboardingOpen(true);
    }
  }, [pendingNewAccountOnboarding, artist, dismissedOnboardingArtistIds]);

  // Tự động cuộn lên đầu trang mỗi khi chuyển route
  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [location.pathname]);

  // Lắng nghe sự kiện mở Onboarding thủ công từ Topbar
  useEffect(() => {
    const handleOpen = () => setIsOnboardingOpen(true);
    window.addEventListener("open-artist-onboarding", handleOpen);
    return () => window.removeEventListener("open-artist-onboarding", handleOpen);
  }, []);

  const handleCloseOnboarding = () => {
    setIsOnboardingOpen(false);
    setOnboardingDismissed(artist?.id || artist?.artistId);
  };

  return (
    <div className="h-dvh w-full bg-spotify-black flex flex-col lg:flex-row overflow-hidden text-spotify-text lg:p-2.5 lg:gap-2.5">
      {/* ── SIDEBAR CỐ ĐỊNH BÊN TRÁI ── */}
      <Sidebar />

      {/* ── KHUNG CHỨA NỘI DUNG CHÍNH (MAIN VIEW) ── */}
      <div className="min-h-0 min-w-0 flex-1 flex flex-col relative overflow-hidden bg-spotify-base lg:rounded-2xl">
        {/* Topbar điều hướng */}
        <Topbar />

        {/* Nội dung trang con (Dashboard, Songs, Albums, Profile) */}
        <main
          ref={mainRef}
          className="min-h-0 flex-1 overflow-y-auto scrollbar-thin p-3 sm:p-6 xl:p-8"
        >
          <Outlet />
        </main>
      </div>

      {/* ── MODAL ONBOARDING THIẾT LẬP PROFILE ── */}
      <OnboardingProfileModal
        isOpen={isOnboardingOpen}
        onClose={handleCloseOnboarding}
      />
    </div>
  );
};

export default ArtistLayout;
