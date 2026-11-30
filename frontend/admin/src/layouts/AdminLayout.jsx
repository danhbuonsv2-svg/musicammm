import React, { useRef, useEffect } from "react";
import { Outlet, useLocation } from "react-router";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export const AdminLayout = () => {
  const location = useLocation();
  const mainRef = useRef(null);

  // Tự động cuộn lên đầu trang mỗi khi chuyển route
  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [location.pathname]);

  return (
    <div className="h-dvh w-full bg-spotify-black flex flex-col lg:flex-row overflow-hidden text-spotify-text lg:p-2.5 lg:gap-2.5">
      {/* ── SIDEBAR CỐ ĐỊNH BÊN TRÁI ── */}
      <Sidebar />

      {/* ── KHUNG CHỨA NỘI DUNG CHÍNH (MAIN VIEW) ── */}
      <div className="min-h-0 min-w-0 flex-1 flex flex-col relative overflow-hidden bg-spotify-base lg:rounded-2xl border border-white/[0.04]">
        {/* Topbar điều hướng */}
        <Topbar />

        {/* Nội dung trang con (Dashboard, Songs, Albums, Users, Artists) */}
        <main
          ref={mainRef}
          className="min-h-0 flex-1 overflow-y-auto scrollbar-thin p-3 sm:p-6 xl:p-8"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
