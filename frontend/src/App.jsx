// FRAS — Face Recognition Attendance System
// Warm Light Mode B2B SaaS Redesign
// ============================================================

import React, {
  useState, useEffect, useRef, useCallback, createContext, useContext,
} from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import {
  LayoutDashboard, Users, Camera, ClipboardList, UserCog, LogOut,
  ChevronRight, ChevronLeft, Eye, EyeOff, X, Plus, Search,
  Download, Play, Square, RefreshCw, Trash2, Edit, CheckCircle,
  AlertTriangle, ArrowRight, Upload, Activity, Check, Grid,
  Copy, TrendingUp, TrendingDown, Wifi, WifiOff,
} from "lucide-react";

// ─────────────────────────────────────────────
// DESIGN SYSTEM STYLES
// ─────────────────────────────────────────────
const DesignSystem = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:opsz,wght@9..40,300;400;500;600&family=DM+Mono:wght@400;500&display=swap');

    :root {
      --bg-page:        #FAFAF8;
      --bg-surface:     #FFFFFF;
      --bg-elevated:    #F5F4F0;
      --bg-overlay:     rgba(0,0,0,0.04);
      --brand-black:    #0D0D0B;
      --brand-white:    #FFFFFF;
      --brand-accent:   #C8A96E;
      --brand-accent-lt:#FBF4E8;
      --text-primary:   #0D0D0B;
      --text-secondary: #6B6860;
      --text-tertiary:  #9B9890;
      --text-inverse:   #FFFFFF;
      --border-subtle:  #EBEBЕ8;
      --border-default: #D8D7D2;
      --border-strong:  #B8B7B2;
      --success:        #2D7A4F;
      --success-bg:     #F0F9F4;
      --warning:        #A05C00;
      --warning-bg:     #FFF8ED;
      --danger:         #B83232;
      --danger-bg:      #FDF2F2;
      --info:           #1A5FA8;
      --info-bg:        #EFF6FF;
      --shadow-sm:      0 1px 3px rgba(13,13,11,0.06), 0 1px 2px rgba(13,13,11,0.04);
      --shadow-md:      0 4px 12px rgba(13,13,11,0.08), 0 2px 4px rgba(13,13,11,0.04);
      --shadow-lg:      0 12px 32px rgba(13,13,11,0.10), 0 4px 8px rgba(13,13,11,0.06);
      --shadow-xl:      0 24px 48px rgba(13,13,11,0.12), 0 8px 16px rgba(13,13,11,0.06);
      --radius-sm:      6px;
      --radius-md:      10px;
      --radius-lg:      14px;
      --radius-xl:      20px;
      --radius-pill:    999px;
      --font-display:   'DM Serif Display', Georgia, serif;
      --font-sans:      'DM Sans', system-ui, sans-serif;
      --font-mono:      'DM Mono', monospace;
      --transition-fast: 150ms ease;
      --transition-base: 200ms ease;
      --transition-slow: 300ms cubic-bezier(0.4, 0, 0.2, 1);
    }

    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      background: var(--bg-page);
      color: var(--text-primary);
      font-family: var(--font-sans);
      -webkit-font-smoothing: antialiased;
    }

    /* ── Logo Animations ── */
    @keyframes drawShape {
      from { stroke-dashoffset: var(--len, 400); }
      to   { stroke-dashoffset: 0; }
    }
    @keyframes fillIn {
      from { fill-opacity: 0; }
      to   { fill-opacity: 1; }
    }
    @keyframes logoPulse {
      0%, 100% { transform: scale(1); }
      50%       { transform: scale(1.04); }
    }
    @keyframes float {
      0%, 100% { transform: translateY(0px); }
      50%       { transform: translateY(-4px); }
    }
    @keyframes logoFloat {
      0%, 100% { transform: translateY(0px); }
      50%       { transform: translateY(-8px); }
    }
    @keyframes logoPulseGlow {
      0%, 100% { opacity: 0.6; transform: scale(1); }
      50%       { opacity: 1;   transform: scale(1.1); }
    }
    @keyframes spinOnce {
      from { transform: rotate(0deg); }
      to   { transform: rotate(360deg); }
    }
    @keyframes logoShimmer {
      0%   { stop-color: transparent; }
      50%  { stop-color: rgba(255,200,100,0.4); }
      100% { stop-color: transparent; }
    }

    .anim-float     { animation: float 3s ease-in-out infinite; }
    .anim-pulse     { animation: logoPulse 2s ease-in-out infinite; }
    .anim-spin-once { animation: spinOnce 0.6s cubic-bezier(0.4,0,0.2,1) forwards; }

    /* ── Page transition ── */
    @keyframes pageEnter {
      from { opacity: 0; transform: translateY(12px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .page-enter { animation: pageEnter 300ms ease-out forwards; }

    /* ── Card stagger ── */
    @keyframes cardIn {
      from { opacity: 0; transform: translateY(8px); }
      to   { opacity: 1; transform: translateY(0); }
    }

    /* ── Warm shimmer (loading) ── */
    @keyframes warmShimmer {
      0%   { background-position: -200% 0; }
      100% { background-position: 200% 0; }
    }
    .skeleton {
      background: linear-gradient(90deg, #F5F4F0 25%, #EDE9DC 50%, #F5F4F0 75%);
      background-size: 200% 100%;
      animation: warmShimmer 1.8s infinite;
      border-radius: var(--radius-sm);
    }

    /* ── Toast ── */
    @keyframes toastSlide {
      from { transform: translateX(110%); opacity: 0; }
      to   { transform: translateX(0);    opacity: 1; }
    }
    .toast-enter { animation: toastSlide 300ms cubic-bezier(0.34,1.56,0.64,1) forwards; }

    /* ── Modal ── */
    @keyframes modalIn {
      from { transform: scale(0.96); opacity: 0; }
      to   { transform: scale(1);    opacity: 1; }
    }
    .modal-enter { animation: modalIn 200ms ease forwards; }

    /* ── Drawer ── */
    .drawer-panel {
      transition: transform 280ms cubic-bezier(0.4,0,0.2,1);
    }

    /* ── Table rows ── */
    @keyframes rowIn {
      from { opacity: 0; transform: translateY(4px); }
      to   { opacity: 1; transform: translateY(0); }
    }

    /* ── Scrollbar ── */
    ::-webkit-scrollbar { width: 5px; height: 5px; }
    ::-webkit-scrollbar-track { background: var(--bg-elevated); }
    ::-webkit-scrollbar-thumb { background: var(--border-default); border-radius: 3px; }
    ::-webkit-scrollbar-thumb:hover { background: var(--border-strong); }

    /* ── Focus ── */
    input:focus, select:focus, textarea:focus {
      outline: none;
      border-color: var(--brand-accent) !important;
      box-shadow: 0 0 0 3px rgba(200,169,110,0.15) !important;
    }
    button:focus-visible {
      outline: 2px solid var(--brand-accent);
      outline-offset: 2px;
    }

    /* ── Dot grid (dark panels) ── */
    .dot-grid-dark {
      background-image: radial-gradient(circle, rgba(255,255,255,0.06) 1px, transparent 1px);
      background-size: 28px 28px;
    }

    /* ── Camera shimmer placeholder ── */
    .cam-shimmer {
      background: linear-gradient(90deg, #F5F4F0 25%, #EDE9DC 50%, #F5F4F0 75%);
      background-size: 200% 100%;
      animation: warmShimmer 2s infinite;
    }

    /* ── Gold flash (class card created) ── */
    @keyframes goldFlash {
      0%   { box-shadow: 0 0 0 0 rgba(200,169,110,0.6); }
      50%  { box-shadow: 0 0 0 6px rgba(200,169,110,0.2); }
      100% { box-shadow: 0 0 0 0 rgba(200,169,110,0); }
    }
    .gold-flash { animation: goldFlash 0.8s ease forwards; }

    /* ── Sidebar transition ── */
    .sidebar { transition: width 250ms cubic-bezier(0.4,0,0.2,1); }

    /* ── Number counter ── */
    .stat-number { font-variant-numeric: tabular-nums; }
  `}</style>
);

// ─────────────────────────────────────────────
// CONTEXT
// ─────────────────────────────────────────────
const AppCtx = createContext(null);
const useApp = () => useContext(AppCtx);

// ─────────────────────────────────────────────
// API HELPER
// ─────────────────────────────────────────────
const makeApi = (token) => async (path, options = {}) => {
  const res = await fetch(`/api${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
};

// ─────────────────────────────────────────────
// HOOKS
// ─────────────────────────────────────────────
function useCountUp(target, duration = 1000) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!target) return;
    let start = 0;
    const end = typeof target === "number" ? target : parseFloat(target) || 0;
    const step = end / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= end) { setVal(end); clearInterval(timer); }
      else setVal(Math.floor(start));
    }, 16);
    return () => clearInterval(timer);
  }, [target, duration]);
  return val;
}

function useClock() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return time;
}

function useGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

// ─────────────────────────────────────────────
// MOCK DATA
// ─────────────────────────────────────────────
const MOCK = {
  stats: { students: 1248, cameras: 6, attendance: 87.4, spoofs: 3 },
  trend: [
    { day: "Mon", pct: 82 }, { day: "Tue", pct: 88 }, { day: "Wed", pct: 91 },
    { day: "Thu", pct: 85 }, { day: "Fri", pct: 87 }, { day: "Sat", pct: 79 },
    { day: "Sun", pct: 84 },
  ],
  recentDetections: [
    { id: 1, name: "Darshan Kakad",  time: "09:14:32", conf: 0.94, live: true },
    { id: 2, name: "Priya Sharma",   time: "09:13:58", conf: 0.91, live: true },
    { id: 3, name: "Unknown",        time: "09:13:21", conf: 0.41, live: false },
    { id: 4, name: "Rahul Mehta",    time: "09:12:47", conf: 0.97, live: true },
    { id: 5, name: "Sneha Patil",    time: "09:11:30", conf: 0.89, live: true },
  ],
  students: [
    { id: 1, name: "Darshan Kakad",  roll: "2022CS001", dept: "CS", enrolled: true,  lastSeen: "09:14:32", status: "ACTIVE" },
    { id: 2, name: "Priya Sharma",   roll: "2022CS002", dept: "CS", enrolled: true,  lastSeen: "09:13:58", status: "ACTIVE" },
    { id: 3, name: "Rahul Mehta",    roll: "2022IT001", dept: "IT", enrolled: true,  lastSeen: "09:12:47", status: "ACTIVE" },
    { id: 4, name: "Sneha Patil",    roll: "2022EC001", dept: "EC", enrolled: false, lastSeen: "—",        status: "INACTIVE" },
    { id: 5, name: "Amit Verma",     roll: "2022ME001", dept: "ME", enrolled: true,  lastSeen: "Yesterday",status: "ACTIVE" },
    { id: 6, name: "Kavya Nair",     roll: "2022CS003", dept: "CS", enrolled: true,  lastSeen: "2 days ago",status:"ACTIVE" },
  ],
  cameras: [
    { id: 1, name: "CAM-01", location: "Main Gate",     rtsp_url: "rtsp://192.168.0.101:554/stream", is_active: true },
    { id: 2, name: "CAM-02", location: "Block A Entry", rtsp_url: "rtsp://192.168.0.102:554/stream", is_active: true },
    { id: 3, name: "CAM-03", location: "Library",       rtsp_url: "rtsp://192.168.0.103:554/stream", is_active: false },
  ],
  attendance: [
    { id: 1, student: "Darshan Kakad", roll_no: "2022CS001", department: "CS", subject: "Data Structures", detected_at: "2026-05-02T09:14:32", confidence: 94, is_live: true },
    { id: 2, student: "Priya Sharma",  roll_no: "2022CS002", department: "CS", subject: "Data Structures", detected_at: "2026-05-02T09:13:58", confidence: 91, is_live: true },
    { id: 3, student: "Rahul Mehta",   roll_no: "2022IT001", department: "IT", subject: "Networks",        detected_at: "2026-05-02T09:12:47", confidence: 97, is_live: true },
  ],
  sessions: [
    { id: 1, subject: "Data Structures", section: "CS-A", camera: "CAM-01", camera_id: 1, start: "09:00", students: 38, active: true, elapsed: 4920 },
    { id: 2, subject: "Networks",        section: "IT-B", camera: "CAM-03", camera_id: 3, start: "08:30", students: 32, active: false, elapsed: 3600 },
  ],
  classes: [
    { id: 1, name: "D16", department: "Computer Engineering", subject: "Data Structures", join_code: "CS101A", created_at: "2026-05-01T08:00:00" },
    { id: 2, name: "SE-A", department: "Software Engineering", subject: "Networks", join_code: "CS101A", created_at: "2026-05-01T09:00:00" },
  ],
  faculty: [
    { id: 1, name: "Dr. Anita Kulkarni", email: "anita.k@college.edu" },
    { id: 2, name: "Prof. Suresh Nair",  email: "suresh.n@college.edu" },
  ],
};

// ─────────────────────────────────────────────
// FRAS LOGO SVG
// ─────────────────────────────────────────────
// ─────────────────────────────────────────────
// FRAS LOGO COMPONENTS
// ─────────────────────────────────────────────

function FrasLogo({ size = 40, animClass = "anim-float", style: extraStyle = {} }) {
  return (
    <div className={animClass} style={{ display: "inline-block", flexShrink: 0 }}>
      <img
        src="/favicon.jpeg"
        alt="FRAS"
        style={{
          width: size, height: size, display: "block", borderRadius: 8,
          mixBlendMode: "multiply",
          ...extraStyle,
        }}
      />
    </div>
  );
}

function FrasLogoAnimated() {
  return (
    <img
      src="/favicon.jpeg"
      alt="FRAS"
      style={{
        width: 120, height: 120, display: "block", borderRadius: 16,
        animation: "logoFloat 3s ease-in-out infinite",
        boxShadow: "0 0 40px rgba(200,169,110,0.3), 0 20px 60px rgba(0,0,0,0.5)",
        mixBlendMode: "multiply",
      }}
    />
  );
}

function SidebarLogo({ size = 32 }) {
  return (
    <img
      src="/favicon.jpeg"
      alt="FRAS"
      style={{
        width: size, height: size, display: "block", borderRadius: 6,
        animation: "logoFloat 3s ease-in-out infinite",
        flexShrink: 0,
      }}
    />
  );
}


function ToastContainer({ toasts, remove }) {
  return (
    <div style={{ position: "fixed", bottom: 24, right: 24, zIndex: 9999, display: "flex", flexDirection: "column", gap: 8, pointerEvents: "none" }}>
      {toasts.map(t => {
        const borderColor = t.type === "success" ? "var(--success)" : t.type === "error" ? "var(--danger)" : "var(--brand-accent)";
        return (
          <div key={t.id} className="toast-enter" style={{
            background: "var(--bg-surface)", borderRadius: "var(--radius-md)",
            boxShadow: "var(--shadow-lg)", borderLeft: `3px solid ${borderColor}`,
            padding: "12px 16px", minWidth: 280, maxWidth: 360,
            display: "flex", alignItems: "center", gap: 10,
            pointerEvents: "all",
          }}>
            {t.type === "success" && <CheckCircle size={16} color="var(--success)" />}
            {t.type === "error"   && <AlertTriangle size={16} color="var(--danger)" />}
            {t.type === "info"    && <div style={{ width: 16, height: 16, borderRadius: "50%", background: "var(--brand-accent)", flexShrink: 0 }} />}
            <span style={{ flex: 1, fontSize: 14, fontFamily: "var(--font-sans)", color: "var(--text-primary)" }}>{t.msg}</span>
            <button onClick={() => remove(t.id)} style={{ background: "none", border: "none", color: "var(--text-tertiary)", cursor: "pointer", padding: 0, pointerEvents: "all" }}>
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────
// SHARED PRIMITIVES
// ─────────────────────────────────────────────

function Avatar({ name, size = 32, bg = "var(--brand-accent-lt)", color = "var(--brand-black)" }) {
  const initials = (name || "?").split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: bg, color, display: "flex",
      alignItems: "center", justifyContent: "center",
      fontSize: size * 0.36, fontWeight: 600,
      fontFamily: "var(--font-sans)", flexShrink: 0,
    }}>{initials}</div>
  );
}

function Badge({ children, variant = "default" }) {
  const styles = {
    default:  { bg: "var(--bg-elevated)",  color: "var(--text-secondary)", border: "1px solid var(--border-default)" },
    success:  { bg: "var(--success-bg)",   color: "var(--success)",        border: "none" },
    danger:   { bg: "var(--danger-bg)",    color: "var(--danger)",         border: "none" },
    warning:  { bg: "var(--warning-bg)",   color: "var(--warning)",        border: "none" },
    accent:   { bg: "var(--brand-accent-lt)", color: "var(--brand-black)", border: "none" },
    dark:     { bg: "var(--brand-black)",  color: "white",                 border: "none" },
  };
  const s = styles[variant] || styles.default;
  return (
    <span style={{
      background: s.bg, color: s.color, border: s.border,
      padding: "2px 8px", borderRadius: "var(--radius-pill)",
      fontSize: 11, fontWeight: 500, fontFamily: "var(--font-sans)",
      whiteSpace: "nowrap", letterSpacing: "0.01em",
    }}>{children}</span>
  );
}

function Skeleton({ w = "100%", h = 16, style = {} }) {
  return <div className="skeleton" style={{ width: w, height: h, ...style }} />;
}

function PrimaryBtn({ children, onClick, disabled, icon, style = {}, size = "md" }) {
  const pad = size === "sm" ? "6px 14px" : "10px 20px";
  const fs  = size === "sm" ? 13 : 14;
  return (
    <button onClick={onClick} disabled={disabled} style={{
      background: disabled ? "var(--border-default)" : "var(--brand-black)",
      color: disabled ? "var(--text-tertiary)" : "white",
      border: "none", borderRadius: "var(--radius-md)",
      padding: pad, fontSize: fs, fontWeight: 500,
      fontFamily: "var(--font-sans)", cursor: disabled ? "not-allowed" : "pointer",
      display: "inline-flex", alignItems: "center", gap: 6,
      transition: "background var(--transition-fast), transform var(--transition-fast), box-shadow var(--transition-fast)",
      ...style,
    }}
      onMouseEnter={e => { if (!disabled) { e.currentTarget.style.background = "#2A2A28"; e.currentTarget.style.transform = "translateY(-1px)"; e.currentTarget.style.boxShadow = "var(--shadow-md)"; }}}
      onMouseLeave={e => { e.currentTarget.style.background = disabled ? "var(--border-default)" : "var(--brand-black)"; e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "none"; }}
      onMouseDown={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "var(--shadow-sm)"; }}
    >
      {icon}{children}
    </button>
  );
}

function GhostBtn({ children, onClick, style = {}, size = "md" }) {
  const pad = size === "sm" ? "5px 12px" : "9px 18px";
  const fs  = size === "sm" ? 12 : 14;
  return (
    <button onClick={onClick} style={{
      background: "transparent", border: "1px solid var(--border-default)",
      color: "var(--text-primary)", borderRadius: "var(--radius-md)",
      padding: pad, fontSize: fs, fontWeight: 500,
      fontFamily: "var(--font-sans)", cursor: "pointer",
      display: "inline-flex", alignItems: "center", gap: 6,
      transition: "all var(--transition-fast)",
      ...style,
    }}
      onMouseEnter={e => { e.currentTarget.style.background = "var(--bg-elevated)"; e.currentTarget.style.borderColor = "var(--border-strong)"; }}
      onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.borderColor = "var(--border-default)"; }}
    >
      {children}
    </button>
  );
}

function DangerBtn({ children, onClick, style = {}, size = "md" }) {
  const pad = size === "sm" ? "5px 12px" : "9px 18px";
  return (
    <button onClick={onClick} style={{
      background: "var(--danger-bg)", color: "var(--danger)",
      border: "1px solid #FECACA", borderRadius: "var(--radius-md)",
      padding: pad, fontSize: 13, fontWeight: 500,
      fontFamily: "var(--font-sans)", cursor: "pointer",
      display: "inline-flex", alignItems: "center", gap: 6,
      transition: "all var(--transition-fast)",
      ...style,
    }}
      onMouseEnter={e => { e.currentTarget.style.background = "#FEE2E2"; }}
      onMouseLeave={e => { e.currentTarget.style.background = "var(--danger-bg)"; }}
    >
      {children}
    </button>
  );
}

function Input({ label, type = "text", value, onChange, placeholder, mono = false, rightEl, hint }) {
  return (
    <div style={{ marginBottom: 16 }}>
      {label && <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--text-primary)", marginBottom: 6 }}>{label}</label>}
      <div style={{ position: "relative" }}>
        <input type={type} value={value} onChange={onChange} placeholder={placeholder}
          style={{
            width: "100%", height: 44,
            background: "var(--bg-surface)", border: "1px solid var(--border-default)",
            borderRadius: "var(--radius-md)", color: "var(--text-primary)",
            padding: "0 12px", fontSize: 14,
            fontFamily: mono ? "var(--font-mono)" : "var(--font-sans)",
            paddingRight: rightEl ? 40 : 12,
            transition: "border-color var(--transition-fast), box-shadow var(--transition-fast)",
          }}
        />
        {rightEl && <div style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)" }}>{rightEl}</div>}
      </div>
      {hint && <p style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: 4 }}>{hint}</p>}
    </div>
  );
}

function Select({ label, value, onChange, options }) {
  return (
    <div style={{ marginBottom: 16 }}>
      {label && <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--text-primary)", marginBottom: 6 }}>{label}</label>}
      <select value={value} onChange={onChange} style={{
        width: "100%", height: 44,
        background: "var(--bg-surface)", border: "1px solid var(--border-default)",
        borderRadius: "var(--radius-md)", color: "var(--text-primary)",
        padding: "0 12px", fontSize: 14, fontFamily: "var(--font-sans)",
        cursor: "pointer", appearance: "none",
        transition: "border-color var(--transition-fast)",
      }}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

// Card wrapper
function Card({ children, style = {}, hover = true, className = "" }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      className={className}
      onMouseEnter={() => hover && setHovered(true)}
      onMouseLeave={() => hover && setHovered(false)}
      style={{
        background: "var(--bg-surface)",
        border: "1px solid var(--border-subtle)",
        borderRadius: "var(--radius-lg)",
        boxShadow: hovered ? "var(--shadow-md)" : "var(--shadow-sm)",
        transform: hovered ? "translateY(-2px)" : "none",
        transition: "box-shadow var(--transition-base), transform var(--transition-base)",
        ...style,
      }}
    >{children}</div>
  );
}

// Confidence bar
function ConfBar({ value }) {
  const pct = Math.round((value <= 1 ? value * 100 : value));
  const color = pct >= 80 ? "var(--brand-accent)" : pct >= 60 ? "var(--warning)" : "var(--danger)";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ width: 56, height: 4, background: "var(--border-subtle)", borderRadius: 2, overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: 2 }} />
      </div>
      <span style={{ fontSize: 12, fontFamily: "var(--font-mono)", color: "var(--text-secondary)" }}>{pct}%</span>
    </div>
  );
}

// ─────────────────────────────────────────────
// MODAL & DRAWER
// ─────────────────────────────────────────────
function Modal({ open, onClose, title, children, width = 480 }) {
  useEffect(() => {
    const h = (e) => { if (e.key === "Escape") onClose(); };
    if (open) document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 1000,
      background: "rgba(13,13,11,0.4)", backdropFilter: "blur(4px)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
    }} onClick={onClose}>
      <div className="modal-enter" style={{
        background: "var(--bg-surface)", borderRadius: "var(--radius-xl)",
        boxShadow: "var(--shadow-xl)", width, maxWidth: "95vw", maxHeight: "90vh",
        overflow: "auto",
      }} onClick={e => e.stopPropagation()}>
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "20px 24px", borderBottom: "1px solid var(--border-subtle)",
        }}>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 400 }}>{title}</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--text-tertiary)", cursor: "pointer", padding: 4, borderRadius: "var(--radius-sm)" }}>
            <X size={18} />
          </button>
        </div>
        <div style={{ padding: 24 }}>{children}</div>
      </div>
    </div>
  );
}

function Drawer({ open, onClose, title, children }) {
  useEffect(() => {
    const h = (e) => { if (e.key === "Escape") onClose(); };
    if (open) document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [open, onClose]);
  return (
    <>
      {open && <div style={{ position: "fixed", inset: 0, zIndex: 900, background: "rgba(13,13,11,0.3)" }} onClick={onClose} />}
      <div className="drawer-panel" style={{
        position: "fixed", top: 0, right: 0, bottom: 0, zIndex: 901,
        width: 480, maxWidth: "95vw",
        background: "var(--bg-surface)", boxShadow: "var(--shadow-xl)",
        transform: open ? "translateX(0)" : "translateX(100%)",
        display: "flex", flexDirection: "column",
      }}>
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "20px 24px", borderBottom: "1px solid var(--border-subtle)",
        }}>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: 20 }}>{title}</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--text-tertiary)", cursor: "pointer" }}>
            <X size={18} />
          </button>
        </div>
        <div style={{ flex: 1, overflow: "auto", padding: 24 }}>{children}</div>
      </div>
    </>
  );
}

function ConfirmModal({ open, onClose, onConfirm, message }) {
  return (
    <Modal open={open} onClose={onClose} title="Confirm action" width={400}>
      <div style={{
        background: "var(--danger-bg)", border: "1px solid #FECACA",
        borderRadius: "var(--radius-md)", padding: "12px 16px", marginBottom: 20,
        display: "flex", gap: 10, alignItems: "flex-start",
      }}>
        <AlertTriangle size={16} color="var(--danger)" style={{ marginTop: 1, flexShrink: 0 }} />
        <span style={{ fontSize: 14, color: "var(--danger)" }}>{message}</span>
      </div>
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
        <GhostBtn onClick={onClose}>Cancel</GhostBtn>
        <DangerBtn onClick={() => { onConfirm(); onClose(); }}>Delete</DangerBtn>
      </div>
    </Modal>
  );
}

// ─────────────────────────────────────────────
// DATA TABLE
// ─────────────────────────────────────────────
function DataTable({ columns, data, loading, emptyMsg = "No records found", rowsPerPage = 10, emptyIcon }) {
  const [page, setPage] = useState(1);
  const [sortCol, setSortCol] = useState(null);
  const [sortDir, setSortDir] = useState("asc");

  const sorted = sortCol
    ? [...data].sort((a, b) => {
        const av = a[sortCol], bv = b[sortCol];
        const cmp = typeof av === "string" ? av.localeCompare(bv) : av - bv;
        return sortDir === "asc" ? cmp : -cmp;
      })
    : data;

  const totalPages = Math.max(1, Math.ceil(sorted.length / rowsPerPage));
  const rows = sorted.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  return (
    <div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
          <thead>
            <tr style={{ borderBottom: "1px solid var(--border-default)", background: "var(--bg-surface)", position: "sticky", top: 0, zIndex: 1 }}>
              {columns.map(col => (
                <th key={col.key}
                  onClick={() => col.sortable !== false && (sortCol === col.key ? setSortDir(d => d === "asc" ? "desc" : "asc") : (setSortCol(col.key), setSortDir("asc")))}
                  style={{
                    padding: "10px 16px", textAlign: "left",
                    fontSize: 12, fontWeight: 500, color: "var(--text-tertiary)",
                    letterSpacing: "0.04em", textTransform: "uppercase",
                    cursor: col.sortable !== false ? "pointer" : "default",
                    userSelect: "none", whiteSpace: "nowrap",
                    fontFamily: "var(--font-sans)",
                  }}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                    {columns.map(col => (
                      <td key={col.key} style={{ padding: "12px 16px" }}>
                        <Skeleton h={14} w={col.skeletonW || "80%"} />
                      </td>
                    ))}
                  </tr>
                ))
              : rows.length === 0
                ? (
                  <tr>
                    <td colSpan={columns.length} style={{ padding: "56px 16px", textAlign: "center" }}>
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                        <FrasLogo size={48} animClass="anim-float" />
                        <p style={{ fontFamily: "var(--font-display)", fontStyle: "italic", fontSize: 18, color: "var(--text-secondary)" }}>{emptyMsg}</p>
                      </div>
                    </td>
                  </tr>
                )
                : rows.map((row, i) => (
                  <tr key={row.id ?? i} style={{
                    borderBottom: "1px solid var(--border-subtle)",
                    background: i % 2 === 1 ? "var(--bg-elevated)" : "var(--bg-surface)",
                    animation: `cardIn 200ms ease ${i * 30}ms both`,
                    transition: "background var(--transition-fast)",
                  }}
                    onMouseEnter={e => e.currentTarget.style.background = "var(--brand-accent-lt)"}
                    onMouseLeave={e => e.currentTarget.style.background = i % 2 === 1 ? "var(--bg-elevated)" : "var(--bg-surface)"}
                  >
                    {columns.map(col => (
                      <td key={col.key} style={{ padding: "11px 16px", whiteSpace: col.nowrap ? "nowrap" : undefined }}>
                        {col.render ? col.render(row) : row[col.key]}
                      </td>
                    ))}
                  </tr>
                ))
            }
          </tbody>
        </table>
      </div>
      {!loading && sorted.length > rowsPerPage && (
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "12px 16px", borderTop: "1px solid var(--border-subtle)",
        }}>
          <span style={{ fontSize: 13, color: "var(--text-tertiary)", fontFamily: "var(--font-sans)" }}>
            {(page - 1) * rowsPerPage + 1}–{Math.min(page * rowsPerPage, sorted.length)} of {sorted.length}
          </span>
          <div style={{ display: "flex", gap: 4 }}>
            {[...Array(Math.min(5, totalPages))].map((_, i) => {
              const p = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
              return (
                <button key={p} onClick={() => setPage(p)} style={{
                  width: 32, height: 32, borderRadius: "var(--radius-sm)",
                  background: p === page ? "var(--brand-black)" : "transparent",
                  color: p === page ? "white" : "var(--text-secondary)",
                  border: p === page ? "none" : "1px solid var(--border-default)",
                  cursor: "pointer", fontSize: 13, fontFamily: "var(--font-sans)",
                }}>{p}</button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// PAGE TITLE BAR
// ─────────────────────────────────────────────
function PageTitle({ title, subtitle, children }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "24px 32px", borderBottom: "1px solid var(--border-subtle)",
      background: "var(--bg-surface)",
    }}>
      <div>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 400, letterSpacing: "-0.01em" }}>{title}</h1>
        {subtitle && <p style={{ fontSize: 14, color: "var(--text-secondary)", marginTop: 2 }}>{subtitle}</p>}
      </div>
      {children && <div style={{ display: "flex", gap: 10, alignItems: "center" }}>{children}</div>}
    </div>
  );
}

// ─────────────────────────────────────────────
// STAT CARD
// ─────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, trend, loading, delay = 0 }) {
  const numVal = typeof value === "number" ? value : parseFloat(value) || 0;
  const count  = useCountUp(loading ? 0 : numVal);
  const display = typeof value === "string" && value.includes("%")
    ? `${count}%`
    : typeof value === "number" && !Number.isInteger(value)
      ? value.toFixed(1)
      : count;

  return (
    <Card style={{
      padding: 24, flex: 1, minWidth: 160,
      borderLeft: "3px solid var(--brand-accent)",
      animation: `cardIn 300ms ease ${delay}ms both`,
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
        <span style={{ fontSize: 12, fontWeight: 500, color: "var(--text-tertiary)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</span>
        {Icon && <Icon size={16} color="var(--text-tertiary)" />}
      </div>
      {loading
        ? <Skeleton h={40} />
        : <div className="stat-number" style={{ fontFamily: "var(--font-mono)", fontSize: 36, fontWeight: 500, color: "var(--text-primary)", lineHeight: 1 }}>
            {display}
          </div>
      }
      {trend && !loading && (
        <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 8 }}>
          {trend > 0
            ? <TrendingUp size={12} color="var(--success)" />
            : <TrendingDown size={12} color="var(--danger)" />
          }
          <span style={{ fontSize: 12, color: trend > 0 ? "var(--success)" : "var(--danger)" }}>
            {Math.abs(trend)}% vs last week
          </span>
        </div>
      )}
    </Card>
  );
}

// ─────────────────────────────────────────────
// SIDEBAR
// ─────────────────────────────────────────────
const ADMIN_NAV = [
  { id: "overview",   label: "Overview",   icon: LayoutDashboard },
  { id: "students",   label: "Students",   icon: Users },
  { id: "classes",    label: "Classes",    icon: Grid },
  { id: "cameras",    label: "Cameras",    icon: Camera },
  { id: "attendance", label: "Attendance", icon: ClipboardList },
  { id: "faculty",    label: "Faculty",    icon: UserCog },
];
const FACULTY_NAV = [
  { id: "overview",   label: "Dashboard",  icon: LayoutDashboard },
  { id: "sessions",   label: "My Sessions",icon: Activity },
  { id: "attendance", label: "Attendance", icon: ClipboardList },
];

function Sidebar({ role, page, setPage, user, onLogout }) {
  const [collapsed, setCollapsed] = useState(false);
  const [spun, setSpun] = useState(false);
  const nav = role === "admin" ? ADMIN_NAV : FACULTY_NAV;

  useEffect(() => {
    setSpun(true);
    const t = setTimeout(() => setSpun(false), 700);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const h = (e) => {
      if (e.key === "[" && !["INPUT","TEXTAREA","SELECT"].includes(e.target.tagName))
        setCollapsed(c => !c);
    };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, []);

  return (
    <div className="sidebar" style={{
      width: collapsed ? 64 : 240,
      background: "var(--brand-black)",
      display: "flex", flexDirection: "column",
      flexShrink: 0, overflow: "hidden",
    }}>
      {/* Logo row */}
      <div style={{
        display: "flex", alignItems: "center", gap: 10,
        padding: collapsed ? "16px 16px" : "16px 20px",
        borderBottom: "1px solid rgba(255,255,255,0.08)", height: 64,
      }}>
        <SidebarLogo size={32} />
        {!collapsed && (
          <span style={{
            fontFamily: "var(--font-display)", fontStyle: "italic",
            fontSize: 20, color: "white", whiteSpace: "nowrap",
          }}>FRAS</span>
        )}
        <button onClick={() => setCollapsed(c => !c)} style={{
          marginLeft: "auto", background: "rgba(255,255,255,0.08)",
          border: "1px solid rgba(255,255,255,0.12)",
          color: "rgba(255,255,255,0.6)", cursor: "pointer",
          width: 24, height: 24, borderRadius: "var(--radius-sm)",
          display: "flex", alignItems: "center", justifyContent: "center",
          flexShrink: 0, transition: "all var(--transition-fast)",
        }}
          onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,255,255,0.15)"; e.currentTarget.style.color = "white"; }}
          onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.08)"; e.currentTarget.style.color = "rgba(255,255,255,0.6)"; }}
          title={`${collapsed ? "Expand" : "Collapse"} sidebar  [`}
        >
          {collapsed ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
        </button>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, paddingTop: 8 }}>
        {nav.map(({ id, label, icon: Icon }) => {
          const active = page === id;
          return (
            <button key={id} onClick={() => setPage(id)} style={{
              width: "100%", display: "flex", alignItems: "center",
              gap: 10, padding: collapsed ? "11px 20px" : "11px 20px",
              background: active ? "rgba(255,255,255,0.1)" : "none",
              border: "none",
              borderLeft: active ? "3px solid var(--brand-accent)" : "3px solid transparent",
              color: active ? "white" : "rgba(255,255,255,0.55)",
              cursor: "pointer", textAlign: "left",
              transition: "all var(--transition-fast)", whiteSpace: "nowrap",
            }}
              onMouseEnter={e => { if (!active) e.currentTarget.style.background = "rgba(255,255,255,0.06)"; }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.background = "none"; }}
            >
              <Icon size={16} style={{ flexShrink: 0 }} />
              {!collapsed && <span style={{ fontSize: 14, fontWeight: active ? 500 : 400, fontFamily: "var(--font-sans)" }}>{label}</span>}
            </button>
          );
        })}
      </nav>

      {/* User */}
      <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", padding: collapsed ? "12px 16px" : "12px 20px" }}>
        {!collapsed && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <Avatar name={user?.name || "User"} size={28} bg="rgba(200,169,110,0.2)" color="var(--brand-accent)" />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 500, color: "white", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user?.name}</div>
              <span style={{
                fontSize: 10, background: "rgba(200,169,110,0.2)", color: "var(--brand-accent)",
                padding: "1px 6px", borderRadius: "var(--radius-pill)", fontFamily: "var(--font-sans)",
              }}>{user?.role}</span>
            </div>
          </div>
        )}
        <button onClick={onLogout} style={{
          width: "100%", display: "flex", alignItems: "center", gap: 8,
          background: "none", border: "none", color: "rgba(255,255,255,0.4)",
          cursor: "pointer", padding: "6px 0", fontSize: 13, fontFamily: "var(--font-sans)",
          transition: "color var(--transition-fast)",
        }}
          onMouseEnter={e => e.currentTarget.style.color = "#ff8080"}
          onMouseLeave={e => e.currentTarget.style.color = "rgba(255,255,255,0.4)"}
        >
          <LogOut size={14} />
          {!collapsed && "Sign out"}
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// LOGIN PAGE
// ─────────────────────────────────────────────
function LoginPage({ onLogin }) {
  const [role, setRole]       = useState("admin");
  const [email, setEmail]     = useState("admin@fras.local");
  const [password, setPassword] = useState("admin123");
  const [showPw, setShowPw]   = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useApp();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      let token = "mock-jwt-token";
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, role }),
        });
        if (res.ok) { const d = await res.json(); token = d.access_token; }
      } catch { /* use mock */ }
      toast("Welcome back!", "success");
      onLogin({ token, role, name: role === "admin" ? "Admin" : "Faculty", email });
    } catch {
      toast("Authentication failed", "error");
    } finally {
      setLoading(false);
    }
  };

  const features = [
    "Liveness detection",
    "98.3% recognition accuracy",
    "RTSP & IP camera support",
  ];

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden" }}>
      {/* Left — dark panel */}
      <div className="dot-grid-dark" style={{
        flex: "0 0 55%", background: "var(--brand-black)",
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        position: "relative", overflow: "hidden",
      }}>
        <div style={{ textAlign: "center", position: "relative", zIndex: 1 }}>
          <div style={{ marginBottom: 28 }}>
            <FrasLogoAnimated />
          </div>
          <h1 style={{
            fontFamily: "var(--font-display)", fontStyle: "italic",
            fontSize: 56, color: "white", letterSpacing: "-0.02em",
            lineHeight: 1, marginBottom: 12,
          }}>FRAS</h1>
          <p style={{
            fontFamily: "var(--font-sans)", fontWeight: 300,
            fontSize: 18, color: "rgba(255,255,255,0.6)", marginBottom: 40,
          }}>Attendance, automated.</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, alignItems: "flex-start" }}>
            {features.map((f, i) => (
              <div key={f} style={{
                display: "flex", alignItems: "center", gap: 10,
                animation: `cardIn 400ms ease ${1000 + i * 150}ms both`,
              }}>
                <span style={{ color: "var(--brand-accent)", fontSize: 14 }}>✦</span>
                <span style={{ fontSize: 14, color: "rgba(255,255,255,0.7)", fontFamily: "var(--font-sans)" }}>{f}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right — login form */}
      <div style={{
        flex: "0 0 45%", background: "var(--bg-page)",
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: "40px 48px",
      }}>
        <div style={{ width: "100%", maxWidth: 380 }}>
          <Card style={{ padding: 40, borderRadius: "var(--radius-xl)", boxShadow: "var(--shadow-lg)" }} hover={false}>
            <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28, marginBottom: 4 }}>Welcome back</h2>
            <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 28 }}>Sign in to FRAS Control</p>

            <form onSubmit={handleSubmit}>
              {/* Role selector */}
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: "block", fontSize: 13, fontWeight: 500, marginBottom: 8 }}>Role</label>
                <div style={{ display: "flex", gap: 6 }}>
                  {["admin", "faculty", "student"].map(r => (
                    <button key={r} type="button" onClick={() => setRole(r)} style={{
                      flex: 1, padding: "8px 0",
                      background: role === r ? "var(--brand-black)" : "transparent",
                      color: role === r ? "white" : "var(--text-secondary)",
                      border: role === r ? "none" : "1px solid var(--border-default)",
                      borderRadius: "var(--radius-pill)",
                      fontSize: 13, fontWeight: 500, fontFamily: "var(--font-sans)",
                      cursor: "pointer", transition: "all var(--transition-fast)",
                      boxShadow: role === r ? "var(--shadow-sm)" : "none",
                    }}>{r.charAt(0).toUpperCase() + r.slice(1)}</button>
                  ))}
                </div>
              </div>

              <Input label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@college.edu" mono />
              <Input label="Password" type={showPw ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••"
                rightEl={
                  <button type="button" onClick={() => setShowPw(s => !s)}
                    style={{ background: "none", border: "none", color: "var(--text-tertiary)", cursor: "pointer", padding: 0 }}>
                    {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                }
              />

              <PrimaryBtn style={{ width: "100%", justifyContent: "center", height: 44, marginTop: 4 }}
                disabled={loading}
                icon={loading ? <RefreshCw size={14} style={{ animation: "spinOnce 1s linear infinite" }} /> : <ArrowRight size={14} />}
              >
                {loading ? "Signing in…" : "Sign In"}
              </PrimaryBtn>
            </form>

            <p style={{ fontSize: 12, color: "var(--text-tertiary)", textAlign: "center", marginTop: 20, fontFamily: "var(--font-mono)" }}>
              Secured by FRAS Engine
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// LIVE FEED MODAL
// ─────────────────────────────────────────────
function LiveFeedModal({ open, onClose, camera, sessionId }) {
  const [detections, setDetections] = useState([]);
  const [seenNames, setSeenNames]   = useState([]);
  const [imgError, setImgError]     = useState(false);
  const { api } = useApp();

  useEffect(() => {
    if (!open) return;
    setImgError(false); setDetections([]); setSeenNames([]);
    if (!sessionId) return;
    const poll = setInterval(async () => {
      try {
        const data = await api(`/sessions/${sessionId}/detections`);
        if (data?.detections) {
          setDetections(data.detections);
          setSeenNames(prev => {
            const existing = new Set(prev.map(x => x.name));
            const newOnes = data.detections
              .filter(d => d.is_live && d.name !== "Unknown" && d.name !== "SPOOF" && !existing.has(d.name))
              .map(d => ({ name: d.name, similarity: d.similarity, time: new Date().toLocaleTimeString("en-IN", { hour12: false }) }));
            return [...newOnes, ...prev];
          });
        }
      } catch { /* keep */ }
    }, 2000);
    return () => clearInterval(poll);
  }, [open, sessionId]);

  useEffect(() => {
    const h = (e) => { if (e.key === "Escape") onClose(); };
    if (open) document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [open, onClose]);

  if (!open) return null;

  const recognised = seenNames.length;
  const detected   = detections.length;
  const blocked    = detections.filter(d => !d.is_live || d.name === "SPOOF").length;

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 2000,
      background: "rgba(13,13,11,0.85)", backdropFilter: "blur(8px)",
      display: "flex", flexDirection: "column",
    }}>
      {/* Header */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "14px 24px", background: "var(--brand-black)",
        borderBottom: "1px solid rgba(255,255,255,0.08)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <FrasLogo size={28} animClass="" />
          <span style={{ fontFamily: "var(--font-display)", fontStyle: "italic", fontSize: 18, color: "white" }}>
            Live Feed — {camera?.name}
          </span>
          <span style={{ fontSize: 12, color: "var(--brand-accent)", fontFamily: "var(--font-mono)" }}>
            {camera?.location}
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <div style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--success)", animation: "logoPulse 1.5s ease-in-out infinite" }} />
            <span style={{ fontSize: 11, color: "var(--success)", fontFamily: "var(--font-mono)" }}>LIVE</span>
          </div>
        </div>
        <button onClick={onClose} style={{
          background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)",
          color: "white", padding: "6px 14px", borderRadius: "var(--radius-md)",
          cursor: "pointer", display: "flex", alignItems: "center", gap: 6, fontSize: 13,
          fontFamily: "var(--font-sans)",
        }}>
          <X size={14} /> Close
        </button>
      </div>

      {/* Body */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        {/* Video */}
        <div style={{ flex: "0 0 70%", padding: 20, display: "flex", flexDirection: "column" }}>
          <div style={{
            flex: 1, background: "#0a0a0a", borderRadius: "var(--radius-lg)",
            overflow: "hidden", position: "relative",
            border: "1px solid rgba(255,255,255,0.08)",
          }}>
            {camera?.id && !imgError ? (
              <img src={`/api/cameras/${camera.id}/stream`} alt="Live feed"
                onError={() => setImgError(true)}
                style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }} />
            ) : (
              <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12 }}>
                <Camera size={40} color="rgba(255,255,255,0.15)" />
                <span style={{ fontSize: 13, color: "rgba(255,255,255,0.3)", fontFamily: "var(--font-mono)" }}>
                  {imgError ? "Stream unavailable" : `RTSP · ${camera?.rtsp_url || "—"}`}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div style={{
          flex: "0 0 30%", background: "var(--bg-surface)",
          display: "flex", flexDirection: "column", overflow: "hidden",
        }}>
          {/* Counts */}
          <div style={{ display: "flex", borderBottom: "1px solid var(--border-subtle)" }}>
            {[["Detected", detected], ["Recognised", recognised], ["Blocked", blocked]].map(([label, val]) => (
              <div key={label} style={{ flex: 1, padding: "14px 10px", borderRight: "1px solid var(--border-subtle)", textAlign: "center" }}>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 24, fontWeight: 500, color: "var(--text-primary)" }}>{val}</div>
                <div style={{ fontSize: 10, color: "var(--text-tertiary)", marginTop: 2, fontFamily: "var(--font-sans)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</div>
              </div>
            ))}
          </div>

          <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border-subtle)" }}>
            <span style={{ fontSize: 12, fontWeight: 500, color: "var(--text-tertiary)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Recognised this session</span>
          </div>

          <div style={{ flex: 1, overflow: "auto" }}>
            {seenNames.length === 0 && (
              <div style={{ padding: "32px 16px", textAlign: "center", color: "var(--text-tertiary)", fontSize: 13 }}>
                Waiting for detections…
              </div>
            )}
            {seenNames.map((d, i) => (
              <div key={d.name} style={{
                display: "flex", alignItems: "center", gap: 10,
                padding: "10px 16px", borderBottom: "1px solid var(--border-subtle)",
                animation: `cardIn 200ms ease both`,
              }}>
                <span style={{ fontSize: 11, color: "var(--text-tertiary)", fontFamily: "var(--font-mono)", width: 20 }}>{String(i + 1).padStart(2, "0")}</span>
                <Avatar name={d.name} size={28} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.name}</div>
                  <div style={{ fontSize: 11, color: "var(--text-tertiary)", fontFamily: "var(--font-mono)" }}>{d.time}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 13, fontFamily: "var(--font-mono)", color: "var(--brand-accent)", fontWeight: 500 }}>{Math.round(d.similarity * 100)}%</div>
                  <Badge variant="success">LIVE ✓</Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// ADMIN — OVERVIEW
// ─────────────────────────────────────────────
function AdminOverview() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats]     = useState(MOCK.stats);
  const clock = useClock();
  const greeting = useGreeting();
  const { api } = useApp();

  useEffect(() => {
    api("/admin/stats").then(setStats).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    return (
      <Card style={{ padding: "8px 12px" }} hover={false}>
        <p style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--brand-accent)" }}>{payload[0].payload.day}</p>
        <p style={{ fontSize: 14, fontWeight: 500 }}>{payload[0].value}%</p>
      </Card>
    );
  };

  return (
    <div className="page-enter" style={{ flex: 1, overflow: "auto", background: "var(--bg-page)" }}>
      {/* Header */}
      <div style={{ padding: "28px 32px 20px", borderBottom: "1px solid var(--border-subtle)", background: "var(--bg-surface)" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
          <div>
            <h1 style={{ fontFamily: "var(--font-display)", fontStyle: "italic", fontSize: 28 }}>
              {greeting}, Admin.
            </h1>
            <p style={{ fontSize: 14, color: "var(--text-secondary)", marginTop: 4 }}>
              {clock.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </p>
          </div>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 20, color: "var(--text-secondary)", marginTop: 4 }}>
            {clock.toLocaleTimeString("en-IN", { hour12: false })}
          </span>
        </div>
      </div>

      <div style={{ padding: 32 }}>
        {/* Stat cards */}
        <div style={{ display: "flex", gap: 16, marginBottom: 28, flexWrap: "wrap" }}>
          <StatCard label="Total Students"       value={stats.students}   icon={Users}        loading={loading} trend={3.2}  delay={0} />
          <StatCard label="Active Cameras"       value={stats.cameras}    icon={Camera}       loading={loading}              delay={50} />
          <StatCard label="Today's Attendance"   value={`${stats.attendance}%`} icon={CheckCircle} loading={loading} trend={1.8} delay={100} />
          <StatCard label="Spoof Blocked"        value={stats.spoofs}     icon={Activity}     loading={loading}              delay={150} />
        </div>

        {/* Charts row */}
        <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
          {/* Trend chart */}
          <Card style={{ flex: "0 0 calc(65% - 10px)", minWidth: 300, padding: 24 }}>
            <h3 style={{ fontFamily: "var(--font-display)", fontSize: 18, marginBottom: 20 }}>Attendance Trend</h3>
            {loading ? <Skeleton h={200} /> : (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={MOCK.trend} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis dataKey="day" tick={{ fill: "var(--text-tertiary)", fontSize: 12, fontFamily: "var(--font-sans)" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "var(--text-tertiary)", fontSize: 11 }} axisLine={false} tickLine={false} domain={[60, 100]} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="pct" stroke="var(--brand-accent)" strokeWidth={2.5}
                    dot={{ fill: "white", stroke: "var(--brand-accent)", strokeWidth: 2, r: 4 }}
                    activeDot={{ fill: "var(--brand-accent)", r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </Card>

          {/* Live activity */}
          <Card style={{ flex: 1, minWidth: 260, padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "20px 20px 14px" }}>
              <h3 style={{ fontFamily: "var(--font-display)", fontSize: 18 }}>Live Activity</h3>
            </div>
            <div style={{ maxHeight: 280, overflow: "auto" }}>
              {loading
                ? Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} style={{ padding: "10px 20px", borderTop: "1px solid var(--border-subtle)", display: "flex", gap: 10 }}>
                      <Skeleton w={28} h={28} style={{ borderRadius: "50%" }} />
                      <div style={{ flex: 1 }}><Skeleton h={13} style={{ marginBottom: 5 }} /><Skeleton h={11} w="50%" /></div>
                    </div>
                  ))
                : MOCK.recentDetections.map((d, i) => (
                    <div key={d.id} style={{
                      display: "flex", alignItems: "center", gap: 10,
                      padding: "10px 20px", borderTop: "1px solid var(--border-subtle)",
                      animation: `cardIn 200ms ease ${i * 40}ms both`,
                    }}>
                      <Avatar name={d.name} size={28} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.name}</div>
                        <div style={{ fontSize: 11, color: "var(--text-tertiary)", fontFamily: "var(--font-mono)" }}>{d.time}</div>
                      </div>
                      <ConfBar value={d.conf} />
                      <Badge variant={d.live ? "success" : "danger"}>{d.live ? "LIVE" : "SPOOF"}</Badge>
                    </div>
                  ))
              }
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// ADMIN — STUDENTS
// ─────────────────────────────────────────────
function AdminStudents() {
  const [students, setStudents] = useState(MOCK.students);
  const [search, setSearch]     = useState("");
  const [dept, setDept]         = useState("ALL");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [loading, setLoading]   = useState(true);
  const [form, setForm]         = useState({ name: "", roll: "", dept: "CS" });
  const [photos, setPhotos]     = useState([]);
  const [saving, setSaving]     = useState(false);
  const fileRef = useRef();
  const { toast, api, user }    = useApp();

  useEffect(() => {
    api("/admin/students")
      .then(data => { if (data?.length) setStudents(data.map(s => ({ ...s, roll: s.roll_no, status: s.is_active ? "ACTIVE" : "INACTIVE" }))); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = students.filter(s =>
    (dept === "ALL" || s.dept === dept || s.department === dept) &&
    (s.name?.toLowerCase().includes(search.toLowerCase()) || s.roll?.includes(search) || s.roll_no?.includes(search))
  );

  const handleSave = async () => {
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("name", form.name);
      fd.append("roll_no", form.roll);
      fd.append("department", form.dept);
      photos.forEach(p => fd.append("photos", p));
      const res = await fetch("/api/admin/students", {
        method: "POST",
        headers: user?.token ? { Authorization: `Bearer ${user.token}` } : {},
        body: fd,
      });
      if (res.ok) {
        const data = await res.json();
        setStudents(s => [{ id: data.id, name: data.name, roll: data.roll_no, roll_no: data.roll_no, dept: form.dept, enrolled: true, lastSeen: "—", status: "ACTIVE" }, ...s]);
        toast(`${data.name} enrolled successfully`, "success");
      } else {
        toast(await res.text() || "Enrollment failed", "error");
        setSaving(false); return;
      }
    } catch {
      const newS = { id: Date.now(), name: form.name, roll: form.roll, dept: form.dept, enrolled: photos.length > 0, lastSeen: "—", status: "ACTIVE" };
      setStudents(s => [newS, ...s]);
      toast("Student added (offline mode)", "info");
    }
    setSaving(false);
    setDrawerOpen(false);
    setForm({ name: "", roll: "", dept: "CS" });
    setPhotos([]);
  };

  const cols = [
    { key: "id",       label: "#",         render: r => <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--text-tertiary)" }}>{String(r.id).padStart(3, "0")}</span> },
    { key: "name",     label: "Name",      render: r => (
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Avatar name={r.name} size={28} />
        <span style={{ fontSize: 14, fontWeight: 500 }}>{r.name}</span>
      </div>
    )},
    { key: "roll",     label: "Roll No",   render: r => <span style={{ fontFamily: "var(--font-mono)", fontSize: 13 }}>{r.roll || r.roll_no}</span> },
    { key: "dept",     label: "Dept",      render: r => <Badge>{r.dept || r.department}</Badge> },
    { key: "enrolled", label: "Enrolled",  render: r => r.enrolled ? <Badge variant="success">✓ Yes</Badge> : <Badge variant="warning">No photo</Badge> },
    { key: "lastSeen", label: "Last Seen", render: r => <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--text-tertiary)" }}>{r.lastSeen || "—"}</span>, nowrap: true },
    { key: "status",   label: "Status",    render: r => <Badge variant={r.status === "ACTIVE" ? "success" : "danger"}>{r.status || "ACTIVE"}</Badge> },
    { key: "actions",  label: "", sortable: false, render: r => (
      <div style={{ display: "flex", gap: 6 }}>
        <button style={{ background: "none", border: "1px solid var(--border-default)", color: "var(--text-tertiary)", padding: "4px 8px", borderRadius: "var(--radius-sm)", cursor: "pointer" }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--brand-accent)"; e.currentTarget.style.color = "var(--brand-accent)"; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border-default)"; e.currentTarget.style.color = "var(--text-tertiary)"; }}>
          <Edit size={13} />
        </button>
        <button onClick={() => { setDeleteTarget(r); setConfirmOpen(true); }}
          style={{ background: "none", border: "1px solid var(--border-default)", color: "var(--text-tertiary)", padding: "4px 8px", borderRadius: "var(--radius-sm)", cursor: "pointer" }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--danger)"; e.currentTarget.style.color = "var(--danger)"; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border-default)"; e.currentTarget.style.color = "var(--text-tertiary)"; }}>
          <Trash2 size={13} />
        </button>
      </div>
    )},
  ];

  return (
    <div className="page-enter" style={{ flex: 1, overflow: "auto", background: "var(--bg-page)" }}>
      <PageTitle title="Students" subtitle={`${students.length} enrolled`}>
        <PrimaryBtn onClick={() => setDrawerOpen(true)} icon={<Plus size={14} />}>Enroll Student</PrimaryBtn>
      </PageTitle>

      <div style={{ padding: 32 }}>
        {/* Toolbar */}
        <div style={{ display: "flex", gap: 10, marginBottom: 20, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
            <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-tertiary)" }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name or roll number…"
              style={{
                width: "100%", height: 40, paddingLeft: 36, paddingRight: 12,
                background: "var(--bg-surface)", border: "1px solid var(--border-default)",
                borderRadius: "var(--radius-md)", fontSize: 14, fontFamily: "var(--font-sans)",
                color: "var(--text-primary)", outline: "none",
              }}
              onFocus={e => { e.target.style.borderColor = "var(--brand-accent)"; e.target.style.boxShadow = "0 0 0 3px rgba(200,169,110,0.15)"; }}
              onBlur={e => { e.target.style.borderColor = "var(--border-default)"; e.target.style.boxShadow = "none"; }}
            />
          </div>
          <select value={dept} onChange={e => setDept(e.target.value)} style={{
            height: 40, padding: "0 12px", background: "var(--bg-surface)",
            border: "1px solid var(--border-default)", borderRadius: "var(--radius-md)",
            fontSize: 14, fontFamily: "var(--font-sans)", color: "var(--text-primary)",
            cursor: "pointer", outline: "none",
          }}>
            {["ALL", "CS", "IT", "EC", "ME"].map(d => <option key={d} value={d}>{d === "ALL" ? "All Departments" : d}</option>)}
          </select>
        </div>

        <Card style={{ overflow: "hidden", padding: 0 }}>
          <DataTable columns={cols} data={filtered} loading={loading} emptyMsg="No students found" />
        </Card>
      </div>

      {/* Enroll Drawer */}
      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Enroll New Student">
        <Input label="Full Name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Darshan Kakad" />
        <Input label="Roll Number" value={form.roll} onChange={e => setForm(f => ({ ...f, roll: e.target.value }))} placeholder="e.g. 2022CS001" mono />
        <Select label="Department" value={form.dept} onChange={e => setForm(f => ({ ...f, dept: e.target.value }))}
          options={["CS", "IT", "EC", "ME"].map(d => ({ value: d, label: d }))} />

        {/* Photo upload */}
        <div style={{ marginBottom: 20 }}>
          <label style={{ display: "block", fontSize: 13, fontWeight: 500, marginBottom: 8 }}>Reference Photos</label>
          <div onClick={() => fileRef.current?.click()} style={{
            border: "2px dashed var(--border-default)", borderRadius: "var(--radius-lg)",
            background: "var(--bg-elevated)", padding: 32, textAlign: "center",
            cursor: "pointer", transition: "all var(--transition-fast)",
          }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--brand-accent)"; e.currentTarget.style.background = "var(--brand-accent-lt)"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border-default)"; e.currentTarget.style.background = "var(--bg-elevated)"; }}
          >
            <Upload size={22} color="var(--text-tertiary)" style={{ margin: "0 auto 8px" }} />
            <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>Drop photos here or click to upload</p>
            <p style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: 4 }}>JPG, PNG, WEBP — multiple allowed</p>
          </div>
          <input ref={fileRef} type="file" multiple accept="image/*" style={{ display: "none" }}
            onChange={e => setPhotos(Array.from(e.target.files))} />
          {photos.length > 0 && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginTop: 12 }}>
              {photos.map((f, i) => (
                <div key={i} style={{ aspectRatio: "1", borderRadius: "var(--radius-md)", overflow: "hidden", border: "1px solid var(--border-default)" }}>
                  <img src={URL.createObjectURL(f)} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                </div>
              ))}
            </div>
          )}
        </div>

        <PrimaryBtn onClick={handleSave} disabled={!form.name || !form.roll || saving}
          style={{ width: "100%", justifyContent: "center", height: 44 }}
          icon={saving ? <RefreshCw size={14} style={{ animation: "spinOnce 1s linear infinite" }} /> : <CheckCircle size={14} />}>
          {saving ? "Enrolling…" : "Enroll Student"}
        </PrimaryBtn>
      </Drawer>

      <ConfirmModal open={confirmOpen} onClose={() => setConfirmOpen(false)}
        onConfirm={() => { setStudents(s => s.filter(x => x.id !== deleteTarget.id)); toast("Student removed", "info"); }}
        message={`Remove ${deleteTarget?.name}? This will delete all their attendance records.`} />
    </div>
  );
}

// ─────────────────────────────────────────────
// ADMIN — CLASSES
// ─────────────────────────────────────────────
function AdminClasses() {
  const [classes, setClasses]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm]         = useState({ name: "", department: "", subject: "" });
  const [saving, setSaving]     = useState(false);
  const [newCardId, setNewCardId] = useState(null);
  const { toast, api }          = useApp();

  useEffect(() => {
    api("/admin/classes")
      .then(data => setClasses(data))
      .catch(() => setClasses(MOCK.classes))
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async () => {
    setSaving(true);
    try {
      const created = await api("/admin/classes", { method: "POST", body: JSON.stringify(form) });
      setClasses(c => [created, ...c]);
      setNewCardId(created.id);
      setTimeout(() => setNewCardId(null), 1000);
      toast(`Class ${created.name} created · Join code: ${created.join_code}`, "success");
      setModalOpen(false);
      setForm({ name: "", department: "", subject: "" });
    } catch {
      toast("Failed to create class", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try { await api(`/admin/classes/${deleteTarget.id}`, { method: "DELETE" }); } catch { /* offline */ }
    setClasses(c => c.filter(x => x.id !== deleteTarget.id));
    toast("Class deleted", "info");
  };

  const copyCode = (code) => {
    navigator.clipboard.writeText(code)
      .then(() => toast("Join code copied!", "success"))
      .catch(() => toast(`Code: ${code}`, "info"));
  };

  return (
    <div className="page-enter" style={{ flex: 1, overflow: "auto", background: "var(--bg-page)" }}>
      <PageTitle title="Classes" subtitle="Manage class sections and join codes">
        <PrimaryBtn onClick={() => setModalOpen(true)} icon={<Plus size={14} />}>New Class</PrimaryBtn>
      </PageTitle>

      <div style={{ padding: 32 }}>
        {loading ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i} style={{ padding: 24 }}>
                <Skeleton h={24} style={{ marginBottom: 10 }} />
                <Skeleton h={14} w="70%" style={{ marginBottom: 6 }} />
                <Skeleton h={14} w="50%" style={{ marginBottom: 24 }} />
                <Skeleton h={60} />
              </Card>
            ))}
          </div>
        ) : classes.length === 0 ? (
          <div style={{ textAlign: "center", padding: "80px 0" }}>
            <FrasLogo size={64} animClass="anim-float" />
            <p style={{ fontFamily: "var(--font-display)", fontStyle: "italic", fontSize: 20, color: "var(--text-secondary)", marginTop: 16, marginBottom: 8 }}>No classes yet</p>
            <p style={{ fontSize: 14, color: "var(--text-tertiary)", marginBottom: 24 }}>Create a class to generate a student join code</p>
            <PrimaryBtn onClick={() => setModalOpen(true)} icon={<Plus size={14} />}>Create First Class</PrimaryBtn>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
            {classes.map((cls, i) => (
              <Card key={cls.id} className={newCardId === cls.id ? "gold-flash" : ""}
                style={{ padding: 24, animation: `cardIn 300ms ease ${i * 60}ms both` }}>
                {/* Class info */}
                <h3 style={{ fontFamily: "var(--font-display)", fontSize: 24, marginBottom: 4 }}>{cls.name}</h3>
                <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 2 }}>{cls.department}</p>
                <p style={{ fontSize: 13, color: "var(--text-tertiary)", marginBottom: 20 }}>{cls.subject}</p>

                {/* Join code */}
                <div style={{
                  background: "var(--bg-elevated)", borderRadius: "var(--radius-md)",
                  padding: "14px 16px", marginBottom: 16,
                }}>
                  <p style={{ fontSize: 10, fontFamily: "var(--font-mono)", color: "var(--text-tertiary)", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 10 }}>
                    Student Join Code
                  </p>
                  <div style={{ display: "flex", gap: 4, justifyContent: "center" }}
                    onMouseEnter={e => { e.currentTarget.querySelectorAll("span").forEach(s => s.style.borderColor = "var(--brand-accent)"); }}
                    onMouseLeave={e => { e.currentTarget.querySelectorAll("span").forEach(s => s.style.borderColor = "var(--border-default)"); }}
                  >
                    {(cls.join_code || "------").split("").map((ch, j) => (
                      <span key={j} style={{
                        display: "inline-block", width: 36, height: 44,
                        background: "var(--bg-surface)",
                        border: "1px solid var(--border-default)",
                        borderRadius: "var(--radius-sm)",
                        fontFamily: "var(--font-mono)", fontSize: 22, fontWeight: 700,
                        color: "var(--brand-black)", lineHeight: "44px", textAlign: "center",
                        transition: "border-color var(--transition-fast)",
                      }}>{ch}</span>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: "flex", gap: 8 }}>
                  <GhostBtn onClick={() => copyCode(cls.join_code)} size="sm" style={{ flex: 1, justifyContent: "center" }}>
                    <Copy size={13} /> Copy Code
                  </GhostBtn>
                  <DangerBtn onClick={() => { setDeleteTarget(cls); setConfirmOpen(true); }} size="sm">
                    <Trash2 size={13} />
                  </DangerBtn>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Class">
        <Input label="Class Name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. D16, SE-A, MBA-2" />
        <Input label="Department" value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} placeholder="e.g. Computer Engineering" />
        <Input label="Subject" value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} placeholder="e.g. Data Structures" />
        <div style={{
          background: "var(--brand-accent-lt)", border: "1px solid rgba(200,169,110,0.3)",
          borderRadius: "var(--radius-md)", padding: "10px 14px", marginBottom: 20,
          fontSize: 13, color: "var(--warning)",
        }}>
          A unique join code will be generated automatically.
        </div>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <GhostBtn onClick={() => setModalOpen(false)}>Cancel</GhostBtn>
          <PrimaryBtn onClick={handleCreate} disabled={!form.name || !form.department || !form.subject || saving}
            icon={saving ? <RefreshCw size={13} /> : <Plus size={13} />}>
            {saving ? "Creating…" : "Create Class"}
          </PrimaryBtn>
        </div>
      </Modal>

      <ConfirmModal open={confirmOpen} onClose={() => setConfirmOpen(false)} onConfirm={handleDelete}
        message={`Delete class ${deleteTarget?.name}? Students won't be able to join with code ${deleteTarget?.join_code}.`} />
    </div>
  );
}

// ─────────────────────────────────────────────
// ADMIN — CAMERAS
// ─────────────────────────────────────────────
function AdminCameras() {
  const [cameras, setCameras]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [feedOpen, setFeedOpen] = useState(false);
  const [activeCamera, setActiveCamera] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm]         = useState({ name: "", location: "", rtsp_url: "" });
  const { toast, api }          = useApp();

  const fetchCameras = () => {
    setLoading(true);
    api("/admin/cameras")
      .then(data => setCameras(data))
      .catch(() => setCameras(MOCK.cameras))
      .finally(() => setLoading(false));
  };
  useEffect(() => { fetchCameras(); }, []);

  const handleAdd = async () => {
    try {
      const created = await api("/admin/cameras", { method: "POST", body: JSON.stringify(form) });
      setCameras(c => [...c, { ...created, status: "LIVE" }]);
      toast("Camera added", "success");
    } catch {
      setCameras(c => [...c, { id: Date.now(), ...form, is_active: true, status: "LIVE" }]);
      toast("Camera added (offline mode)", "info");
    }
    setModalOpen(false);
    setForm({ name: "", location: "", rtsp_url: "" });
  };

  const testCamera = async (cam) => {
    toast(`Testing ${cam.name}…`, "info");
    try {
      const res = await api(`/admin/cameras/${cam.id}/test`, { method: "POST" });
      toast(res.ok ? `✓ ${cam.name}: Connected` : `✗ ${cam.name}: ${res.message}`, res.ok ? "success" : "error");
    } catch {
      toast(`✗ ${cam.name}: Could not reach server`, "error");
    }
  };

  const getStatus = (cam) => cam.status || (cam.is_active ? "LIVE" : "OFFLINE");

  return (
    <div className="page-enter" style={{ flex: 1, overflow: "auto", background: "var(--bg-page)" }}>
      <PageTitle title="Cameras" subtitle={`${cameras.length} cameras configured`}>
        <GhostBtn onClick={fetchCameras}><RefreshCw size={14} /> Refresh</GhostBtn>
        <PrimaryBtn onClick={() => setModalOpen(true)} icon={<Plus size={14} />}>Add Camera</PrimaryBtn>
      </PageTitle>

      <div style={{ padding: 32 }}>
        {loading ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i} style={{ padding: 0, overflow: "hidden" }}>
                <div className="cam-shimmer" style={{ aspectRatio: "16/9" }} />
                <div style={{ padding: 16 }}><Skeleton h={16} style={{ marginBottom: 8 }} /><Skeleton h={12} w="60%" /></div>
              </Card>
            ))}
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
            {cameras.map((cam, i) => {
              const status = getStatus(cam);
              const isLive = status === "LIVE";
              return (
                <Card key={cam.id} style={{ padding: 0, overflow: "hidden", animation: `cardIn 300ms ease ${i * 60}ms both` }}>
                  {/* Video placeholder */}
                  <div className="cam-shimmer" style={{
                    aspectRatio: "16/9", position: "relative",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    <Camera size={28} color="var(--text-tertiary)" />
                    <div style={{
                      position: "absolute", top: 10, right: 10,
                      display: "flex", alignItems: "center", gap: 5,
                      background: isLive ? "var(--success-bg)" : "var(--danger-bg)",
                      border: `1px solid ${isLive ? "#BBF7D0" : "#FECACA"}`,
                      borderRadius: "var(--radius-pill)", padding: "3px 8px",
                    }}>
                      <div style={{
                        width: 6, height: 6, borderRadius: "50%",
                        background: isLive ? "var(--success)" : "var(--danger)",
                        animation: isLive ? "logoPulse 1.5s ease-in-out infinite" : "none",
                      }} />
                      <span style={{ fontSize: 11, fontWeight: 500, color: isLive ? "var(--success)" : "var(--danger)", fontFamily: "var(--font-sans)" }}>
                        {status}
                      </span>
                    </div>
                  </div>

                  <div style={{ padding: 16 }}>
                    <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 2 }}>{cam.name}</div>
                    <div style={{ fontSize: 12, color: "var(--text-tertiary)", fontFamily: "var(--font-mono)", marginBottom: 14 }}>{cam.location}</div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <PrimaryBtn onClick={() => { setActiveCamera(cam); setFeedOpen(true); }}
                        style={{ flex: 1, justifyContent: "center" }} size="sm" icon={<Play size={12} />}>
                        Live Feed
                      </PrimaryBtn>
                      <GhostBtn onClick={() => testCamera(cam)} size="sm">
                        <Wifi size={12} /> Test
                      </GhostBtn>
                      <button onClick={() => { setDeleteTarget(cam); setConfirmOpen(true); }}
                        style={{ background: "none", border: "1px solid var(--border-default)", color: "var(--text-tertiary)", padding: "5px 10px", borderRadius: "var(--radius-sm)", cursor: "pointer" }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--danger)"; e.currentTarget.style.color = "var(--danger)"; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border-default)"; e.currentTarget.style.color = "var(--text-tertiary)"; }}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Camera">
        <Input label="Camera Name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. CAM-07" />
        <Input label="Location" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="e.g. Block C Entry" />
        <Input label="RTSP URL" type="password" value={form.rtsp_url} onChange={e => setForm(f => ({ ...f, rtsp_url: e.target.value }))} placeholder="rtsp://…" mono />
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <GhostBtn onClick={() => setModalOpen(false)}>Cancel</GhostBtn>
          <PrimaryBtn onClick={handleAdd} disabled={!form.name || !form.rtsp_url}>Add Camera</PrimaryBtn>
        </div>
      </Modal>

      <ConfirmModal open={confirmOpen} onClose={() => setConfirmOpen(false)}
        onConfirm={() => { setCameras(c => c.filter(x => x.id !== deleteTarget.id)); toast("Camera removed", "info"); }}
        message={`Remove ${deleteTarget?.name} (${deleteTarget?.location})?`} />

      <LiveFeedModal open={feedOpen} onClose={() => setFeedOpen(false)} camera={activeCamera} />
    </div>
  );
}

// ─────────────────────────────────────────────
// ADMIN — ATTENDANCE
// ─────────────────────────────────────────────
function AdminAttendance() {
  const [records, setRecords] = useState(MOCK.attendance);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState("");
  const { api, toast }        = useApp();

  useEffect(() => {
    api("/attendance")
      .then(data => { if (data?.length) setRecords(data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = records.filter(r =>
    search === "" || r.student?.toLowerCase().includes(search.toLowerCase()) || r.roll_no?.includes(search)
  );

  const cols = [
    { key: "student",    label: "Student",    render: r => (
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Avatar name={r.student || "?"} size={28} />
        <span style={{ fontSize: 14, fontWeight: 500 }}>{r.student}</span>
      </div>
    )},
    { key: "roll_no",    label: "Roll No",    render: r => <span style={{ fontFamily: "var(--font-mono)", fontSize: 13 }}>{r.roll_no}</span> },
    { key: "department", label: "Dept",       render: r => <Badge>{r.department}</Badge> },
    { key: "subject",    label: "Subject",    render: r => <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>{r.subject}</span> },
    { key: "detected_at",label: "Time",       render: r => <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--text-secondary)" }}>{r.detected_at?.split("T")[1]?.slice(0,8) || r.detected_at}</span>, nowrap: true },
    { key: "confidence", label: "Confidence", render: r => <ConfBar value={r.confidence} /> },
    { key: "is_live",    label: "Status",     render: r => r.is_live
      ? <Badge variant="success">PRESENT</Badge>
      : <Badge variant="danger">SPOOF</Badge>
    },
  ];

  return (
    <div className="page-enter" style={{ flex: 1, overflow: "auto", background: "var(--bg-page)" }}>
      <PageTitle title="Attendance Records">
        <GhostBtn onClick={() => toast("CSV export started", "info")} size="sm">
          <Download size={13} /> Export CSV
        </GhostBtn>
      </PageTitle>
      <div style={{ padding: 32 }}>
        <div style={{ marginBottom: 20 }}>
          <div style={{ position: "relative", maxWidth: 320 }}>
            <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-tertiary)" }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search student…"
              style={{
                width: "100%", height: 40, paddingLeft: 36, paddingRight: 12,
                background: "var(--bg-surface)", border: "1px solid var(--border-default)",
                borderRadius: "var(--radius-md)", fontSize: 14, fontFamily: "var(--font-sans)",
                color: "var(--text-primary)", outline: "none",
              }}
              onFocus={e => { e.target.style.borderColor = "var(--brand-accent)"; e.target.style.boxShadow = "0 0 0 3px rgba(200,169,110,0.15)"; }}
              onBlur={e => { e.target.style.borderColor = "var(--border-default)"; e.target.style.boxShadow = "none"; }}
            />
          </div>
        </div>
        <Card style={{ overflow: "hidden", padding: 0 }}>
          <DataTable columns={cols} data={filtered} loading={loading} emptyMsg="No attendance records" />
        </Card>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// ADMIN — FACULTY
// ─────────────────────────────────────────────
function AdminFaculty() {
  const [faculty, setFaculty]   = useState(MOCK.faculty);
  const [loading, setLoading]   = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm]         = useState({ name: "", email: "", password: "" });
  const { toast, api }          = useApp();

  useEffect(() => {
    api("/admin/faculty").then(data => { if (data?.length) setFaculty(data); }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleAdd = async () => {
    try {
      const u = await api("/admin/faculty", { method: "POST", body: JSON.stringify(form) });
      setFaculty(f => [...f, u]);
      toast("Faculty added", "success");
    } catch { toast("Failed to add faculty", "error"); }
    setModalOpen(false);
    setForm({ name: "", email: "", password: "" });
  };

  const cols = [
    { key: "name",  label: "Name",  render: r => (
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Avatar name={r.name} size={28} />
        <div>
          <div style={{ fontSize: 14, fontWeight: 500 }}>{r.name}</div>
          <div style={{ fontSize: 12, color: "var(--text-tertiary)" }}>{r.email}</div>
        </div>
      </div>
    )},
    { key: "email", label: "Email", render: r => <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--text-secondary)" }}>{r.email}</span> },
    { key: "role",  label: "Role",  render: () => <Badge variant="accent">Faculty</Badge> },
  ];

  return (
    <div className="page-enter" style={{ flex: 1, overflow: "auto", background: "var(--bg-page)" }}>
      <PageTitle title="Faculty Management">
        <PrimaryBtn onClick={() => setModalOpen(true)} icon={<Plus size={14} />}>Add Faculty</PrimaryBtn>
      </PageTitle>
      <div style={{ padding: 32 }}>
        <Card style={{ overflow: "hidden", padding: 0 }}>
          <DataTable columns={cols} data={faculty} loading={loading} emptyMsg="No faculty added yet" />
        </Card>
      </div>
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Faculty">
        <Input label="Full Name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Dr. Anita Kulkarni" />
        <Input label="Email" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="faculty@college.edu" mono />
        <Input label="Password" type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} placeholder="••••••••" />
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <GhostBtn onClick={() => setModalOpen(false)}>Cancel</GhostBtn>
          <PrimaryBtn onClick={handleAdd} disabled={!form.name || !form.email || !form.password}>Add Faculty</PrimaryBtn>
        </div>
      </Modal>
    </div>
  );
}

// ─────────────────────────────────────────────
// FACULTY — OVERVIEW
// ─────────────────────────────────────────────
function FacultyOverview() {
  const [loading, setLoading] = useState(true);
  const greeting = useGreeting();
  const { user } = useApp();
  useEffect(() => { setTimeout(() => setLoading(false), 600); }, []);

  return (
    <div className="page-enter" style={{ flex: 1, overflow: "auto", background: "var(--bg-page)" }}>
      <div style={{ padding: "28px 32px 20px", borderBottom: "1px solid var(--border-subtle)", background: "var(--bg-surface)" }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontStyle: "italic", fontSize: 28 }}>
          {greeting}, {user?.name?.split(" ")[0] || "Faculty"}.
        </h1>
      </div>
      <div style={{ padding: 32 }}>
        <div style={{ display: "flex", gap: 16, marginBottom: 28, flexWrap: "wrap" }}>
          <StatCard label="Today's Classes"  value={3}   icon={Activity}    loading={loading} delay={0} />
          <StatCard label="Students Marked"  value={99}  icon={Users}       loading={loading} delay={50} />
          <StatCard label="Pending"          value={12}  icon={AlertTriangle} loading={loading} delay={100} />
          <StatCard label="Avg Confidence"   value="91%" icon={CheckCircle} loading={loading} delay={150} />
        </div>
        <Card style={{ padding: 0, overflow: "hidden" }}>
          <div style={{ padding: "20px 24px 14px" }}>
            <h3 style={{ fontFamily: "var(--font-display)", fontSize: 18 }}>Recent Activity</h3>
          </div>
          {MOCK.recentDetections.map((d, i) => (
            <div key={d.id} style={{
              display: "flex", alignItems: "center", gap: 10,
              padding: "10px 24px", borderTop: "1px solid var(--border-subtle)",
              animation: `cardIn 200ms ease ${i * 40}ms both`,
            }}>
              <Avatar name={d.name} size={28} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 500 }}>{d.name}</div>
                <div style={{ fontSize: 12, color: "var(--text-tertiary)", fontFamily: "var(--font-mono)" }}>{d.time}</div>
              </div>
              <ConfBar value={d.conf} />
              <Badge variant={d.live ? "success" : "danger"}>{d.live ? "LIVE" : "SPOOF"}</Badge>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// FACULTY — SESSIONS
// ─────────────────────────────────────────────
function FacultySessions() {
  const [sessions, setSessions]   = useState(MOCK.sessions);
  const [cameras, setCameras]     = useState(MOCK.cameras);
  const [modalOpen, setModalOpen] = useState(false);
  const [feedOpen, setFeedOpen]   = useState(false);
  const [activeCamera, setActiveCamera] = useState(null);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [form, setForm]           = useState({ subject: "", section: "", camera_id: "" });
  const [launching, setLaunching] = useState(false);
  const [elapsed, setElapsed]     = useState({});
  const { toast, api }            = useApp();

  useEffect(() => {
    api("/faculty/cameras").then(data => { if (data?.length) { setCameras(data); setForm(f => ({ ...f, camera_id: String(data[0].id) })); } }).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setInterval(() => {
      setElapsed(prev => {
        const next = { ...prev };
        sessions.filter(s => s.active).forEach(s => { next[s.id] = (next[s.id] ?? s.elapsed) + 1; });
        return next;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [sessions]);

  const fmt = (secs) => {
    const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = secs % 60;
    return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;
  };

  const handleLaunch = async () => {
    setLaunching(true);
    try {
      const res = await api("/sessions/start", { method: "POST", body: JSON.stringify({ camera_id: parseInt(form.camera_id), subject: form.subject, section: form.section }) });
      const cam = cameras.find(c => String(c.id) === String(form.camera_id));
      setSessions(s => [{ id: res.session_id, subject: form.subject, section: form.section, camera: cam?.name || form.camera_id, camera_id: parseInt(form.camera_id), start: new Date().toLocaleTimeString("en-IN", { hour12: false, hour: "2-digit", minute: "2-digit" }), students: 0, active: true, elapsed: 0 }, ...s]);
      setActiveSessionId(res.session_id);
      setActiveCamera(cam || null);
      toast("Session started", "success");
    } catch {
      const cam = cameras.find(c => String(c.id) === String(form.camera_id)) || cameras[0];
      setSessions(s => [{ id: Date.now(), subject: form.subject, section: form.section, camera: cam?.name || "CAM", camera_id: cam?.id, start: new Date().toLocaleTimeString("en-IN", { hour12: false, hour: "2-digit", minute: "2-digit" }), students: 0, active: true, elapsed: 0 }, ...s]);
      setActiveCamera(cam || null);
      toast("Session started (offline mode)", "info");
    } finally {
      setLaunching(false);
      setModalOpen(false);
      setForm(f => ({ ...f, subject: "", section: "" }));
    }
  };

  const handleEnd = async (s) => {
    try { await api(`/sessions/${s.id}/end`, { method: "POST" }); } catch { /* offline */ }
    setSessions(ss => ss.map(x => x.id === s.id ? { ...x, active: false } : x));
    if (activeSessionId === s.id) setActiveSessionId(null);
    toast("Session ended", "info");
  };

  const activeSession = sessions.find(s => s.active);

  return (
    <div className="page-enter" style={{ flex: 1, overflow: "auto", background: "var(--bg-page)" }}>
      <PageTitle title="My Sessions">
        <PrimaryBtn onClick={() => setModalOpen(true)} icon={<Play size={14} />}>Start New Session</PrimaryBtn>
      </PageTitle>

      <div style={{ padding: 32, display: "flex", flexDirection: "column", gap: 16 }}>
        {sessions.length === 0 && (
          <div style={{ textAlign: "center", padding: "80px 0" }}>
            <FrasLogo size={64} animClass="anim-float" />
            <p style={{ fontFamily: "var(--font-display)", fontStyle: "italic", fontSize: 20, color: "var(--text-secondary)", marginTop: 16, marginBottom: 8 }}>No active session</p>
            <p style={{ fontSize: 14, color: "var(--text-tertiary)", marginBottom: 24 }}>Start a session to begin recording attendance</p>
            <PrimaryBtn onClick={() => setModalOpen(true)} icon={<Play size={14} />}>Start New Session</PrimaryBtn>
          </div>
        )}

        {sessions.map(s => {
          const secs = elapsed[s.id] ?? s.elapsed;
          return (
            <Card key={s.id} style={{
              padding: 24,
              border: s.active ? "2px solid var(--success)" : "1px solid var(--border-subtle)",
              background: s.active ? "var(--success-bg)" : "var(--bg-surface)",
            }}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                    <h3 style={{ fontFamily: "var(--font-display)", fontSize: 20 }}>{s.subject}</h3>
                    {s.active && (
                      <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                        <div style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--success)", animation: "logoPulse 1.5s ease-in-out infinite" }} />
                        <span style={{ fontSize: 11, color: "var(--success)", fontFamily: "var(--font-mono)" }}>LIVE</span>
                      </div>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                    {[["Section", s.section], ["Camera", s.camera], ["Started", s.start], ["Students", s.students]].map(([k, v]) => (
                      <span key={k} style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                        {k}: <strong style={{ color: "var(--text-primary)" }}>{v}</strong>
                      </span>
                    ))}
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  {s.active && (
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: 24, fontWeight: 500, color: "var(--success)" }}>
                      {fmt(secs)}
                    </span>
                  )}
                  {s.active ? (
                    <div style={{ display: "flex", gap: 8 }}>
                      <GhostBtn size="sm" onClick={() => { setActiveCamera(cameras.find(c => String(c.id) === String(s.camera_id)) || { id: s.camera_id, name: s.camera, location: "" }); setActiveSessionId(s.id); setFeedOpen(true); }}>
                        <Play size={13} /> Live Feed
                      </GhostBtn>
                      <DangerBtn size="sm" onClick={() => handleEnd(s)}>
                        <Square size={13} /> End Session
                      </DangerBtn>
                    </div>
                  ) : (
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--text-tertiary)" }}>Duration: {fmt(s.elapsed)}</div>
                      <Badge>Ended</Badge>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Start New Session">
        <Input label="Subject" value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} placeholder="e.g. Data Structures" />
        <Input label="Section" value={form.section} onChange={e => setForm(f => ({ ...f, section: e.target.value }))} placeholder="e.g. CS-A" />
        <Select label="Camera" value={form.camera_id} onChange={e => setForm(f => ({ ...f, camera_id: e.target.value }))}
          options={cameras.map(c => ({ value: String(c.id), label: `${c.name} — ${c.location}` }))} />
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <GhostBtn onClick={() => setModalOpen(false)}>Cancel</GhostBtn>
          <PrimaryBtn onClick={handleLaunch} disabled={!form.subject || !form.section || launching}
            icon={launching ? <RefreshCw size={13} /> : <Play size={13} />}>
            {launching ? "Launching…" : "Launch Session"}
          </PrimaryBtn>
        </div>
      </Modal>

      <LiveFeedModal open={feedOpen} onClose={() => setFeedOpen(false)} camera={activeCamera} sessionId={activeSessionId} />
    </div>
  );
}

// Faculty Attendance (scoped)
function FacultyAttendance() {
  const [records] = useState(MOCK.attendance);
  const [loading, setLoading] = useState(true);
  useEffect(() => { setTimeout(() => setLoading(false), 600); }, []);

  const cols = [
    { key: "student",    label: "Student",    render: r => (
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Avatar name={r.student || "?"} size={28} />
        <span style={{ fontSize: 14, fontWeight: 500 }}>{r.student}</span>
      </div>
    )},
    { key: "roll_no",    label: "Roll No",    render: r => <span style={{ fontFamily: "var(--font-mono)", fontSize: 13 }}>{r.roll_no}</span> },
    { key: "detected_at",label: "Time",       render: r => <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--text-secondary)" }}>{r.detected_at?.split("T")[1]?.slice(0,8) || r.detected_at}</span>, nowrap: true },
    { key: "confidence", label: "Confidence", render: r => <ConfBar value={r.confidence} /> },
    { key: "is_live",    label: "Status",     render: r => r.is_live ? <Badge variant="success">PRESENT</Badge> : <Badge variant="danger">SPOOF</Badge> },
  ];

  return (
    <div className="page-enter" style={{ flex: 1, overflow: "auto", background: "var(--bg-page)" }}>
      <PageTitle title="Attendance" />
      <div style={{ padding: 32 }}>
        <Card style={{ overflow: "hidden", padding: 0 }}>
          <DataTable columns={cols} data={records} loading={loading} emptyMsg="No attendance records" />
        </Card>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// MAIN APP
// ─────────────────────────────────────────────
export default function App() {
  const [user, setUser]   = useState(null);
  const [page, setPage]   = useState("overview");
  const [toasts, setToasts] = useState([]);

  const toast = useCallback((msg, type = "info") => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
  }, []);

  const removeToast = useCallback((id) => setToasts(t => t.filter(x => x.id !== id)), []);
  const api = user ? makeApi(user.token) : makeApi(null);

  const handleLogin = (userData) => { setUser(userData); setPage("overview"); };
  const handleLogout = () => { setUser(null); setPage("overview"); toast("Signed out", "info"); };

  const renderPage = () => {
    if (user?.role === "admin") {
      switch (page) {
        case "overview":   return <AdminOverview />;
        case "students":   return <AdminStudents />;
        case "classes":    return <AdminClasses />;
        case "cameras":    return <AdminCameras />;
        case "attendance": return <AdminAttendance />;
        case "faculty":    return <AdminFaculty />;
        default:           return <AdminOverview />;
      }
    } else {
      switch (page) {
        case "overview":   return <FacultyOverview />;
        case "sessions":   return <FacultySessions />;
        case "attendance": return <FacultyAttendance />;
        default:           return <FacultyOverview />;
      }
    }
  };

  return (
    <AppCtx.Provider value={{ user, toast, api }}>
      <DesignSystem />
      {!user
        ? <LoginPage onLogin={handleLogin} />
        : (
          <div style={{ display: "flex", height: "100vh", overflow: "hidden", background: "var(--bg-page)" }}>
            <Sidebar role={user.role} page={page} setPage={setPage} user={user} onLogout={handleLogout} />
            <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
              {renderPage()}
            </div>
          </div>
        )
      }
      <ToastContainer toasts={toasts} remove={removeToast} />
    </AppCtx.Provider>
  );
}
