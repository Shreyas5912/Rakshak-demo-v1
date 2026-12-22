"use client";

import {
  Shield,
  LayoutDashboard,
  Headset,
  ClipboardList,
  MessagesSquare,
  Activity,
  Settings,
  ChevronRight,
  UserRound,
  X,
} from "lucide-react";

export type DashboardView =
  | "overview"
  | "live"
  | "incidents"
  | "transcripts"
  | "logs"
  | "settings";

interface SidebarProps {
  activeView: DashboardView;
  onViewChange: (view: DashboardView) => void;
  isSessionActive?: boolean;
  mobileOpen?: boolean;
  onClose?: () => void;
}

const navigation = [
  {
    id: "overview",
    label: "Overview",
    icon: LayoutDashboard,
  },
  {
    id: "live",
    label: "Live Incident Desk",
    icon: Headset,
  },
  {
    id: "incidents",
    label: "Incident History",
    icon: ClipboardList,
  },
  {
    id: "transcripts",
    label: "Transcripts",
    icon: MessagesSquare,
  },
  {
    id: "logs",
    label: "Activity Logs",
    icon: Activity,
  },
] as const;

export function Sidebar({
  activeView,
  onViewChange,
  isSessionActive = false,
  mobileOpen = false,
  onClose,
}: SidebarProps) {
  function navigate(view: DashboardView) {
    onViewChange(view);
    onClose?.();
  }

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/25 md:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`app-sidebar ${
          mobileOpen ? "!fixed !left-0 !top-0 !z-50 !flex !w-[260px]" : ""
        }`}
      >
        <div className="flex items-center gap-3 px-5 py-6">
          <div className="brand-mark">
            <Shield size={23} strokeWidth={2.3} />
          </div>

          <div className="flex-1">
            <div className="brand-name">
              Rakshak
              <span className="ml-1 text-orange-600">AI</span>
            </div>

            <div className="brand-caption">Emergency Operations</div>
          </div>

          {mobileOpen && (
            <button
              onClick={onClose}
              aria-label="Close navigation"
              className="rounded-md p-1 hover:bg-zinc-100 md:hidden"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <div className="mx-5 border-t" />

        <div className="flex-1 overflow-y-auto px-3 py-6">
          <div className="nav-section-label">Workspace</div>

          <nav className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => navigate(item.id)}
                  aria-current={active ? "page" : undefined}
                  className={`nav-item ${active ? "nav-item-active" : ""}`}
                >
                  <Icon size={18} strokeWidth={1.8} />

                  <span className="flex-1">{item.label}</span>

                  {item.id === "live" && isSessionActive && (
                    <span className="status-dot status-dot-recording" />
                  )}

                  {active && <ChevronRight size={14} className="opacity-60" />}
                </button>
              );
            })}
          </nav>

          <div className="nav-section-label mt-8">System</div>

          <button
            onClick={() => navigate("settings")}
            className={`nav-item ${
              activeView === "settings" ? "nav-item-active" : ""
            }`}
          >
            <Settings size={18} strokeWidth={1.8} />
            <span>Settings</span>
          </button>
        </div>

        <div className="px-4 pb-4">
          <div className="rounded-xl border bg-zinc-50 p-3">
            <div className="flex items-center gap-2">
              <span className="status-dot status-dot-online" />

              <span className="text-xs font-medium">Workspace ready</span>
            </div>

            <p className="mt-2 text-[11px] leading-relaxed text-zinc-500">
              Private demonstration platform. Not an official emergency service.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 border-t px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-100 text-orange-700">
            <UserRound size={18} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Demo Operator</p>

            <p className="text-[11px] text-zinc-500">Operations Desk</p>
          </div>
        </div>

        <div className="px-5 pb-4 text-[10px] text-zinc-400">
          Rakshak AI · Prototype v1.0
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
