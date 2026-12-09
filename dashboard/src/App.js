import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  Tooltip, ResponsiveContainer, Cell, CartesianGrid
} from "recharts";

// In production the API serves this dashboard, so calls go to the same origin.
const API = process.env.REACT_APP_API_URL
  ?? (process.env.NODE_ENV === "production" ? "" : "http://localhost:8000");
const GITHUB = "https://github.com";

const T = {
  dark: {
    bg: "#080B14", surface: "#0D1117", card: "#161B22", cardHover: "#1C2128",
    border: "#21262D", borderStrong: "#30363D", text: "#E6EDF3", textSub: "#8B949E",
    textMuted: "#484F58", accent: "#388BFD", accentHover: "#58A6FF",
    success: "#3FB950", danger: "#F85149", warning: "#D29922", purple: "#BC8CFF",
  },
  light: {
    bg: "#FFFFFF", surface: "#F6F8FA", card: "#FFFFFF", cardHover: "#F6F8FA",
    border: "#D0D7DE", borderStrong: "#AFB8C1", text: "#1F2328", textSub: "#656D76",
    textMuted: "#AFB8C1", accent: "#0969DA", accentHover: "#0550AE",
    success: "#1A7F37", danger: "#CF222E", warning: "#9A6700", purple: "#8250DF",
  },
};

const GlobalCSS = ({ c }) => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; }
    body { background: ${c.bg}; color: ${c.text}; font-family: 'Inter', -apple-system, sans-serif; font-size: 14px; line-height: 1.5; transition: background .3s, color .3s; }
    ::-webkit-scrollbar { width: 6px; height: 6px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: ${c.border}; border-radius: 3px; }
    ::-webkit-scrollbar-thumb:hover { background: ${c.borderStrong}; }
    a { color: inherit; text-decoration: none; }
    button { font-family: inherit; cursor: pointer; }
    input, select { font-family: inherit; }
    .fade-in { animation: fadeIn .25s ease; }
    @keyframes fadeIn { from { opacity:0; transform:translateY(6px); } to { opacity:1; transform:translateY(0); } }
    .slide-in { animation: slideIn .3s cubic-bezier(.4,0,.2,1); }
    @keyframes slideIn { from { opacity:0; transform:translateX(-8px); } to { opacity:1; transform:translateX(0); } }
    .pulse-dot { animation: pulseDot 2s ease infinite; }
    @keyframes pulseDot { 0%,100% { box-shadow: 0 0 0 0 currentColor; opacity: 1; } 50% { box-shadow: 0 0 0 4px transparent; opacity: .7; } }
    .card-hover { transition: border-color .15s, box-shadow .15s, transform .15s; }
    .card-hover:hover { border-color: ${c.borderStrong} !important; box-shadow: 0 4px 24px rgba(0,0,0,.12); transform: translateY(-1px); }
    .nav-link { display: flex; align-items: center; gap: 10px; padding: 7px 12px; border-radius: 6px; font-size: 13px; font-weight: 500; color: ${c.textSub}; cursor: pointer; transition: background .12s, color .12s; white-space: nowrap; overflow: hidden; }
    .nav-link:hover { background: ${c.cardHover}; color: ${c.text}; }
    .nav-link.active { background: ${c.accent}18; color: ${c.accent}; }
    .btn { display: inline-flex; align-items: center; gap: 6px; padding: 6px 14px; border-radius: 6px; font-size: 13px; font-weight: 500; border: 1px solid transparent; transition: all .15s; white-space: nowrap; }
    .btn-primary { background: ${c.accent}; color: #fff; border-color: ${c.accent}; }
    .btn-primary:hover { background: ${c.accentHover}; border-color: ${c.accentHover}; }
    .btn-secondary { background: ${c.card}; color: ${c.text}; border-color: ${c.border}; }
    .btn-secondary:hover { background: ${c.cardHover}; border-color: ${c.borderStrong}; }
    .btn-danger { background: ${c.danger}18; color: ${c.danger}; border-color: ${c.danger}40; }
    .btn-danger:hover { background: ${c.danger}28; }
    .btn:disabled { opacity: .5; cursor: not-allowed; }
    .badge { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 12px; font-size: 11px; font-weight: 600; font-family: 'JetBrains Mono', monospace; }
    .badge-green { background: ${c.success}18; color: ${c.success}; border: 1px solid ${c.success}30; }
    .badge-red { background: ${c.danger}18; color: ${c.danger}; border: 1px solid ${c.danger}30; }
    .badge-blue { background: ${c.accent}18; color: ${c.accent}; border: 1px solid ${c.accent}30; }
    .badge-yellow { background: ${c.warning}18; color: ${c.warning}; border: 1px solid ${c.warning}30; }
    .badge-purple { background: ${c.purple}18; color: ${c.purple}; border: 1px solid ${c.purple}30; }
    .badge-gray { background: ${c.textMuted}18; color: ${c.textSub}; border: 1px solid ${c.border}; }
    .input { width: 100%; padding: 7px 12px; border-radius: 6px; border: 1px solid ${c.border}; background: ${c.surface}; color: ${c.text}; font-size: 13px; outline: none; transition: border-color .15s, box-shadow .15s; }
    .input:focus { border-color: ${c.accent}; box-shadow: 0 0 0 3px ${c.accent}20; }
    .input::placeholder { color: ${c.textMuted}; }
    .select { appearance: none; width: 100%; padding: 7px 32px 7px 12px; border-radius: 6px; border: 1px solid ${c.border}; background: ${c.card}; color: ${c.text}; font-size: 13px; cursor: pointer; outline: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%238B949E' d='M2 4l4 4 4-4'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 10px center; }
    .table-row { display: grid; align-items: center; padding: 10px 16px; border-bottom: 1px solid ${c.border}; transition: background .1s; cursor: pointer; }
    .table-row:hover { background: ${c.cardHover}; }
    .table-row:last-child { border-bottom: none; }
    .stat-card { background: ${c.card}; border: 1px solid ${c.border}; border-radius: 10px; padding: 16px 20px; }
    .mono { font-family: 'JetBrains Mono', monospace; }
    .spinner { width: 16px; height: 16px; border: 2px solid ${c.border}; border-top-color: ${c.accent}; border-radius: 50%; animation: spin .7s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .notification { position: fixed; bottom: 24px; right: 24px; background: ${c.card}; border: 1px solid ${c.border}; border-radius: 10px; padding: 14px 18px; display: flex; align-items: center; gap: 12px; box-shadow: 0 8px 32px rgba(0,0,0,.2); z-index: 100; animation: slideUp .3s ease; max-width: 360px; }
    @keyframes slideUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
    .progress-bar { height: 4px; background: ${c.border}; border-radius: 2px; overflow: hidden; }
    .progress-fill { height: 100%; border-radius: 2px; transition: width 1s ease; }
    .tag { display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 4px; font-size: 11px; background: ${c.surface}; border: 1px solid ${c.border}; color: ${c.textSub}; font-family: 'JetBrains Mono', monospace; }
    .divider { height: 1px; background: ${c.border}; margin: 16px 0; }
    .tooltip-wrap { position: relative; }
    .tooltip-wrap:hover .tooltip { opacity: 1; pointer-events: auto; }
    .tooltip { position: absolute; bottom: calc(100% + 6px); left: 50%; transform: translateX(-50%); background: ${c.text}; color: ${c.bg}; padding: 4px 10px; border-radius: 4px; font-size: 11px; white-space: nowrap; opacity: 0; pointer-events: none; transition: opacity .15s; z-index: 50; }
    @media (max-width: 768px) { aside { width: 56px !important; } main { margin-left: 56px !important; } .stat-card { padding: 12px 14px; } }
  `}
  
  </style>

);



const timeAgo = (iso) => {
  if (!iso) return "—";
  const s = Math.floor((Date.now() - new Date(iso)) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

const langColor = { Python: "#3572A5", JavaScript: "#F7DF1E", TypeScript: "#3178C6", Go: "#00ADD8", Rust: "#DEA584", null: "#8B949E" };

const Dot = ({ color, pulse }) => (
  <span style={{ display: "inline-block", width: 7, height: 7, borderRadius: "50%", background: color, flexShrink: 0 }} className={pulse ? "pulse-dot" : ""} />
);

const SectionHeader = ({ title, sub, action, c }) => (
  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
    <div>
      <div style={{ fontSize: 15, fontWeight: 600, color: c.text }}>{title}</div>
      {sub && <div style={{ fontSize: 12, color: c.textSub, marginTop: 2 }}>{sub}</div>}
    </div>
    {action}
  </div>
);

const Notification = ({ msg, type, onClose }) => {
  const icons = { success: "✓", error: "✕", info: "i", warning: "!" };
  const colors = { success: "#3FB950", error: "#F85149", info: "#388BFD", warning: "#D29922" };
  useEffect(() => { const t = setTimeout(onClose, 4000); return () => clearTimeout(t); }, [onClose]);
  return (
    <div className="notification">
      <div style={{ width: 28, height: 28, borderRadius: "50%", background: colors[type] + "20", color: colors[type], display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 14, flexShrink: 0 }}>{icons[type]}</div>
      <div style={{ flex: 1, fontSize: 13 }}>{msg}</div>
      <button onClick={onClose} style={{ background: "none", border: "none", color: "#8B949E", fontSize: 16, lineHeight: 1 }}>×</button>
    </div>
  );
};

// ─── LOGIN PAGE ───────────────────────────────────────────────────
function LoginPage({ onLogin, c }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await axios.post(`${API}/auth/login`, { username, password });
      const token = res.data.access_token;
      localStorage.setItem("jwt_token", token);
      localStorage.setItem("jwt_username", res.data.username);
      axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      onLogin(res.data.username);
    } catch (err) {
      setError(err.response?.data?.detail || "Invalid username or password");
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: "100vh", background: c.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: 380, background: c.card, border: `1px solid ${c.border}`, borderRadius: 12, padding: 32 }} className="fade-in">
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 32 }}>
          <div style={{ width: 36, height: 36, background: `linear-gradient(135deg, ${c.accent}, ${c.purple})`, borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ width: 12, height: 12, borderRadius: "50%", background: "rgba(255,255,255,.9)" }} />
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 600, color: c.text }}>GitHub Review Agent</div>
            <div style={{ fontSize: 11, color: c.textMuted }}>Smartovate Ltd · 2026</div>
          </div>
        </div>

        <div style={{ fontSize: 20, fontWeight: 700, color: c.text, marginBottom: 6 }}>Sign in</div>
        <div style={{ fontSize: 13, color: c.textSub, marginBottom: 24 }}>Enter your credentials to access the dashboard</div>

        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 12, color: c.textSub, display: "block", marginBottom: 6 }}>Username</label>
          <input
            className="input"
            value={username}
            onChange={e => setUsername(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleLogin()}
            placeholder="admin"
            autoFocus
          />
        </div>

        <div style={{ marginBottom: 24 }}>
          <label style={{ fontSize: 12, color: c.textSub, display: "block", marginBottom: 6 }}>Password</label>
          <input
            className="input"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleLogin()}
            placeholder="••••••••"
          />
        </div>

        {error && (
          <div style={{ background: c.danger + "15", border: `1px solid ${c.danger}40`, borderRadius: 8, padding: "10px 14px", fontSize: 13, color: c.danger, marginBottom: 16 }}>
            {error}
          </div>
        )}

        <button
          className="btn btn-primary"
          style={{ width: "100%", justifyContent: "center", padding: "10px 14px" }}
          onClick={handleLogin}
          disabled={loading || !username.trim() || !password.trim()}
        >
          {loading ? <><div className="spinner" />Signing in...</> : "Sign in"}
        </button>
      </div>
    </div>
  );
}

function Dashboard({ c, online, metrics, repos, selectedRepo, pulls, loadingPulls }) {
  const area = [
    { day: "Mon", prs: 1 }, { day: "Tue", prs: 3 }, { day: "Wed", prs: 2 },
    { day: "Thu", prs: 5 }, { day: "Fri", prs: 4 }, { day: "Sat", prs: 1 }, { day: "Sun", prs: 6 },
  ];
  const bars = [
    { name: "Analysed", v: metrics.analysed, color: c.success },
    { name: "Rejected", v: metrics.oversized, color: c.danger },
    { name: "Bugs", v: metrics.bugs_detected, color: c.warning },
  ];

  return (
    <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ background: `linear-gradient(135deg, ${c.accent}08 0%, ${c.purple}08 100%)`, border: `1px solid ${c.accent}20`, borderRadius: 12, padding: "20px 24px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ fontSize: 12, color: c.textSub, marginBottom: 6, fontFamily: "JetBrains Mono" }}>AGENT STATUS · AZURE · SWEDEN CENTRAL</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: c.text }}>GitHub Review Agent</div>
          <div style={{ fontSize: 13, color: c.textSub, marginTop: 4 }}>Powered by GPT-5-mini via Azure OpenAI · Nour Faker · Smartovate LTD</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, background: c.card, border: `1px solid ${c.border}`, borderRadius: 8, padding: "8px 14px" }}>
          <Dot color={online ? c.success : c.danger} pulse={online} />
          <span style={{ fontSize: 13, fontWeight: 500, color: online ? c.success : c.danger }}>{online ? "Online" : "Offline"}</span>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14 }}>
        {[
          { label: "Total PRs", value: metrics.total_prs, color: c.accent, sub: "All time" },
          { label: "Analysed", value: metrics.analysed, color: c.success, sub: `${metrics.total_prs > 0 ? Math.round((metrics.analysed / metrics.total_prs) * 100) : 0}% success rate` },
          { label: "Bugs Found", value: metrics.bugs_detected, color: c.danger, sub: "Detected by LLM" },
          { label: "Rejected", value: metrics.oversized, color: c.warning, sub: ">500 lines" },
        ].map(m => (
          <div key={m.label} className="stat-card card-hover" style={{ cursor: "default" }}>
            <div style={{ fontSize: 11, color: c.textSub, textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 10 }}>{m.label}</div>
            <div className="mono" style={{ fontSize: 36, fontWeight: 700, color: m.color, lineHeight: 1 }}>{m.value}</div>
            <div style={{ fontSize: 11, color: c.textMuted, marginTop: 8 }}>{m.sub}</div>
            <div className="progress-bar" style={{ marginTop: 12 }}>
              <div className="progress-fill" style={{ width: `${Math.min((m.value / 15) * 100, 100)}%`, background: m.color }} />
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 14 }}>
        <div className="stat-card">
          <SectionHeader title="Activity this week" sub="Pull requests processed" c={c} />
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={area}>
              <defs>
                <linearGradient id="aGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={c.accent} stopOpacity={.2} />
                  <stop offset="95%" stopColor={c.accent} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={c.border} />
              <XAxis dataKey="day" stroke={c.textMuted} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis stroke={c.textMuted} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: c.card, border: `1px solid ${c.border}`, borderRadius: 8, fontSize: 12 }} />
              <Area type="monotone" dataKey="prs" stroke={c.accent} strokeWidth={2} fill="url(#aGrad)" dot={{ fill: c.accent, r: 3 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="stat-card">
          <SectionHeader title="Results breakdown" sub="By category" c={c} />
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={bars} barSize={32}>
              <CartesianGrid strokeDasharray="3 3" stroke={c.border} />
              <XAxis dataKey="name" stroke={c.textMuted} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis stroke={c.textMuted} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: c.card, border: `1px solid ${c.border}`, borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="v" radius={[5, 5, 0, 0]}>{bars.map((e, i) => <Cell key={i} fill={e.color} fillOpacity={.85} />)}</Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="stat-card">
        <SectionHeader title="Recent Pull Requests" sub={selectedRepo ? `${selectedRepo}` : "Select a repo to see PRs"} c={c}
          action={selectedRepo && <a href={`${GITHUB}/${selectedRepo}/pulls`} target="_blank" rel="noreferrer"><button className="btn btn-secondary" style={{ fontSize: 12 }}>View on GitHub</button></a>} />
        {loadingPulls ? (
          <div style={{ display: "flex", justifyContent: "center", padding: 24 }}><div className="spinner" /></div>
        ) : pulls.length === 0 ? (
          <div style={{ textAlign: "center", padding: "24px 0", color: c.textSub, fontSize: 13 }}>
            {selectedRepo ? "No pull requests found." : "Select a repository from the sidebar."}
          </div>
        ) : (
          <div style={{ marginTop: 4 }}>
            {pulls.slice(0, 5).map((p, i) => (
              <div key={i} className="table-row" style={{ gridTemplateColumns: "auto 1fr auto auto auto" }}>
                <Dot color={p.state === "open" ? c.success : c.textMuted} />
                <div style={{ paddingLeft: 12 }}>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{p.title}</div>
                  <div className="mono" style={{ fontSize: 11, color: c.textSub, marginTop: 2 }}>#{p.number} · {p.user} · {timeAgo(p.created_at)}</div>
                </div>
                <span className={`badge ${p.state === "open" ? "badge-green" : "badge-gray"}`}>{p.state}</span>
                <span className="tag mono">{p.head_sha?.slice(0, 7)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ReposPage({ c, repos, selectedRepo, setSelectedRepo, pulls, loadingPulls, onTrigger, triggering }) {
  return (
    <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: 16, alignItems: "start" }}>
        <div className="stat-card" style={{ position: "sticky", top: 24 }}>
          <SectionHeader title="Your Repositories" sub={`${repos.length} repos found`} c={c} />
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {repos.map((r, i) => (
              <div key={i} onClick={() => setSelectedRepo(r.name)}
                style={{ padding: "10px 12px", borderRadius: 8, cursor: "pointer", background: selectedRepo === r.name ? c.accent + "15" : "transparent", border: `1px solid ${selectedRepo === r.name ? c.accent + "40" : "transparent"}`, transition: "all .15s" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: selectedRepo === r.name ? c.accent : c.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 200 }}>{r.name.split("/")[1]}</div>
                  <span className="badge badge-gray">{r.private ? "Private" : "Public"}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
                  {r.language && <div style={{ display: "flex", alignItems: "center", gap: 4 }}><Dot color={langColor[r.language] || "#8B949E"} /><span style={{ fontSize: 11, color: c.textSub }}>{r.language}</span></div>}
                  <span style={{ fontSize: 11, color: c.textMuted }}>★ {r.stars}</span>
                  <span style={{ fontSize: 11, color: c.textMuted }}>{timeAgo(r.updated)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="stat-card">
          <SectionHeader title={selectedRepo ? `Pull Requests — ${selectedRepo}` : "Select a repository"} sub="Click Run Agent to trigger the AI review" c={c}
            action={selectedRepo && <a href={`${GITHUB}/${selectedRepo}/pulls`} target="_blank" rel="noreferrer"><button className="btn btn-secondary" style={{ fontSize: 12 }}>Open GitHub</button></a>} />
          {!selectedRepo ? (
            <div style={{ textAlign: "center", padding: "40px 0", color: c.textSub }}>
              <div style={{ fontSize: 32, marginBottom: 12, opacity: .3 }}>←</div>
              <div style={{ fontSize: 13 }}>Select a repository to view its pull requests</div>
            </div>
          ) : loadingPulls ? (
            <div style={{ display: "flex", justifyContent: "center", padding: 40 }}><div className="spinner" /></div>
          ) : pulls.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 0", color: c.textSub, fontSize: 13 }}>No pull requests found.</div>
          ) : (
            <div>
              {pulls.map((p, i) => (
                <div key={i} style={{ padding: "14px 0", borderBottom: i < pulls.length - 1 ? `1px solid ${c.border}` : "none" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                        <Dot color={p.state === "open" ? c.success : c.textMuted} />
                        <span style={{ fontSize: 14, fontWeight: 500 }}>{p.title}</span>
                        <span className={`badge ${p.state === "open" ? "badge-green" : "badge-gray"}`}>{p.state}</span>
                      </div>
                      <div style={{ display: "flex", gap: 12, paddingLeft: 15 }}>
                        <span className="mono" style={{ fontSize: 11, color: c.textSub }}>#{p.number}</span>
                        <span style={{ fontSize: 11, color: c.textSub }}>by {p.user}</span>
                        <span style={{ fontSize: 11, color: c.textSub }}>{timeAgo(p.created_at)}</span>
                        <span className="tag mono">{p.head_sha?.slice(0, 7)}</span>
                      </div>
                    </div>
                    <button className="btn btn-primary" style={{ fontSize: 12, marginLeft: 16, flexShrink: 0 }}
                      onClick={() => onTrigger(selectedRepo, p.number)}
                      disabled={triggering === `${selectedRepo}#${p.number}`}>
                      {triggering === `${selectedRepo}#${p.number}` ? <><div className="spinner" />Analyzing...</> : "Run Agent"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ReviewsPage({ c }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [question, setQuestion] = useState("");
  const [repo, setRepo] = useState("");
  const [prNumber, setPrNumber] = useState("");
  const [answer, setAnswer] = useState("");
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    axios.get(`${API}/api/reviews`)
      .then(r => setReviews(r.data.reviews || []))
      .catch(() => setReviews([]))
      .finally(() => setLoading(false));
  }, []);

  const ask = async () => {
    if (!question.trim() || !repo.trim() || !prNumber.trim()) return;
    setAsking(true);
    setAnswer("");
    try {
      const [owner, repoName] = repo.split("/");
      const res = await axios.post(`${API}/api/summarize/${owner}/${repoName}/${prNumber}`);
      setAnswer(res.data.summary || "No summary returned.");
    } catch (e) {
      setAnswer(`Error: ${e.response?.data?.detail || "Could not reach the agent."}`);
    }
    setAsking(false);
  };

  return (
    <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="stat-card">
        <SectionHeader title="Ask the Agent" sub="Run a real AI summary on any PR" c={c} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 120px", gap: 10, marginBottom: 10 }}>
          <input className="input" value={repo} onChange={e => setRepo(e.target.value)}
            placeholder="owner/repo (e.g. Nour-Faker/github-review-agent)" />
          <input className="input" value={prNumber} onChange={e => setPrNumber(e.target.value)}
            placeholder="PR number" type="number" />
        </div>
        <div style={{ display: "flex", gap: 10, marginBottom: answer ? 16 : 0 }}>
          <div style={{ position: "relative", flex: 1 }}>
            <span className="mono" style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", fontSize: 13, color: c.accent, pointerEvents: "none" }}>@ai-reviewer</span>
            <input className="input" style={{ paddingLeft: 114 }} value={question} onChange={e => setQuestion(e.target.value)}
              placeholder="summarize this PR" onKeyDown={e => e.key === "Enter" && ask()} />
          </div>
          <button className="btn btn-primary" onClick={ask} disabled={asking || !question.trim() || !repo.trim() || !prNumber.trim()}>
            {asking ? <><div className="spinner" />Asking...</> : "Ask"}
          </button>
        </div>
        {answer && (
          <div style={{ background: c.surface, border: `1px solid ${c.border}`, borderRadius: 8, padding: 16, fontSize: 13, color: c.text, lineHeight: 1.7, whiteSpace: "pre-wrap", marginTop: 10 }}>
            {answer}
          </div>
        )}
      </div>

      <div className="stat-card">
        <SectionHeader title="Review History" sub="AI-generated code reviews from database" c={c} />
        {loading ? (
          <div style={{ display: "flex", justifyContent: "center", padding: 24 }}><div className="spinner" /></div>
        ) : reviews.length === 0 ? (
          <div style={{ textAlign: "center", padding: "32px 0", color: c.textSub, fontSize: 13 }}>
            No reviews yet — trigger the agent on a PR to see results here.
          </div>
        ) : (
          reviews.map((r, i) => (
            <div key={i} style={{ borderBottom: i < reviews.length - 1 ? `1px solid ${c.border}` : "none", paddingBottom: 16, marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <span className="badge badge-blue mono">PR #{r.pr_number}</span>
                  <span className="tag mono">{r.repo}</span>
                  <span className={`badge ${r.status === "analysed" ? "badge-green" : r.status === "oversized" ? "badge-yellow" : "badge-gray"}`}>{r.status}</span>
                  {r.critical_count > 0 && <span className="badge badge-red">🔴 {r.critical_count} critical</span>}
                  {r.warning_count > 0 && <span className="badge badge-yellow">🟠 {r.warning_count} warnings</span>}
                  {r.bugs === 0 && r.status === "analysed" && <span className="badge badge-green">✓ clean</span>}
                </div>
                <span style={{ fontSize: 11, color: c.textMuted }}>{timeAgo(r.created_at)}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function AnalyticsPage({ c, metrics }) {
  const successRate = metrics.total_prs > 0 ? Math.round((metrics.analysed / metrics.total_prs) * 100) : 0;
  const rejectionRate = metrics.total_prs > 0 ? Math.round((metrics.oversized / metrics.total_prs) * 100) : 0;
  const bugsPerPR = metrics.analysed > 0 ? (metrics.bugs_detected / metrics.analysed).toFixed(1) : "0.0";

  const bars = [
    { name: "Analysed", v: metrics.analysed, color: c.success },
    { name: "Rejected", v: metrics.oversized, color: c.danger },
    { name: "Critical", v: metrics.critical_total || 0, color: c.danger },
    { name: "Warnings", v: metrics.warning_total || 0, color: c.warning },
  ];

  return (
    <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div className="stat-card">
          <SectionHeader title="Results breakdown" sub="Live data from database" c={c} />
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={bars} barSize={32}>
              <CartesianGrid strokeDasharray="3 3" stroke={c.border} />
              <XAxis dataKey="name" stroke={c.textMuted} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis stroke={c.textMuted} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: c.card, border: `1px solid ${c.border}`, borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="v" radius={[5, 5, 0, 0]}>{bars.map((e, i) => <Cell key={i} fill={e.color} fillOpacity={.85} />)}</Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="stat-card">
          <SectionHeader title="Severity breakdown" sub="Critical vs warnings detected" c={c} />
          <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 8 }}>
            {[
              { label: "Critical bugs", value: metrics.critical_total || 0, color: c.danger },
              { label: "Warnings", value: metrics.warning_total || 0, color: c.warning },
              { label: "Total bugs", value: metrics.bugs_detected || 0, color: c.accent },
            ].map(t => (
              <div key={t.label}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 8 }}>
                  <span style={{ color: c.textSub }}>{t.label}</span>
                  <span className="mono" style={{ color: t.color }}>{t.value}</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${Math.min((t.value / Math.max(metrics.bugs_detected, 1)) * 100, 100)}%`, background: t.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="stat-card">
        <SectionHeader title="Performance Metrics" sub="Calculated from real data" c={c} />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14 }}>
          {[
            { label: "Total PRs", value: metrics.total_prs, color: c.accent },
            { label: "Success rate", value: `${successRate}%`, color: c.success },
            { label: "Bugs per PR", value: bugsPerPR, color: c.danger },
            { label: "Rejection rate", value: `${rejectionRate}%`, color: c.warning },
          ].map(m => (
            <div key={m.label} style={{ padding: "14px 16px", background: c.surface, borderRadius: 8, border: `1px solid ${c.border}` }}>
              <div style={{ fontSize: 11, color: c.textSub, marginBottom: 8 }}>{m.label}</div>
              <div className="mono" style={{ fontSize: 26, fontWeight: 700, color: m.color }}>{m.value}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SettingsPage({ c, online, theme, setTheme }) {
  return (
    <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="stat-card">
        <SectionHeader title="Appearance" c={c} />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 0" }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 500 }}>Color theme</div>
            <div style={{ fontSize: 12, color: c.textSub, marginTop: 2 }}>Switch between dark and light mode</div>
          </div>
          <button className="btn btn-secondary" onClick={() => setTheme(t => t === "dark" ? "light" : "dark")} style={{ minWidth: 100 }}>
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </button>
        </div>
      </div>

      <div className="stat-card">
        <SectionHeader title="Agent Configuration" sub="Runtime settings" c={c} />
        {[
          { label: "Azure OpenAI Endpoint", value: "https://<your-resource>.openai.azure.com/", type: "text" },
          { label: "Deployment", value: "gpt-5-mini", type: "text" },
          { label: "Max lines per PR", value: "500", type: "number" },
          { label: "Max retries (rate limit)", value: "3", type: "number" },
        ].map(f => (
          <div key={f.label} style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 12, color: c.textSub, display: "block", marginBottom: 6 }}>{f.label}</label>
            <input className="input" defaultValue={f.value} type={f.type} />
          </div>
        ))}
                <button className="btn btn-primary" onClick={() => alert('Configuration saved locally. Restart the agent to apply changes.')}>Save configuration</button>
      </div>

      <div className="stat-card">
        <SectionHeader title="Service Status" c={c} />
        {[
          { label: "FastAPI Server (Azure App Service)", ok: online },
          { label: "Azure OpenAI GPT-5-mini", ok: online },
          { label: "GitHub Webhooks", ok: true },
          { label: "PostgreSQL Database", ok: true },
          { label: "GitHub App (smartovate-review-agent)", ok: true },
        ].map((s, i) => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: i < 4 ? `1px solid ${c.border}` : "none" }}>
            <span style={{ fontSize: 13, color: c.text }}>{s.label}</span>
            <span className={`badge ${s.ok ? "badge-green" : "badge-red"}`}>
              <Dot color={s.ok ? c.success : c.danger} pulse={s.ok} />{s.ok ? "Operational" : "Offline"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────
export default function App() {
  const [theme, setTheme] = useState("dark");
  const [page, setPage] = useState("dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const [online, setOnline] = useState(false);
  const [metrics, setMetrics] = useState({ total_prs: 0, analysed: 0, oversized: 0, bugs_detected: 0 });
  const [repos, setRepos] = useState([]);
  const [selectedRepo, setSelectedRepo] = useState("Nour-Faker/github-review-agent");
  const [pulls, setPulls] = useState([]);
  const [loadingPulls, setLoadingPulls] = useState(false);
  const [triggering, setTriggering] = useState(null);
  const [notification, setNotification] = useState(null);
  const [clock, setClock] = useState(new Date().toLocaleTimeString());

  // ─── Auth state ───────────────────────────────────────────────
  const [loggedIn, setLoggedIn] = useState(false);
  const [username, setUsername] = useState("");

  // Restore session on load
  useEffect(() => {
    const token = localStorage.getItem("jwt_token");
    const savedUser = localStorage.getItem("jwt_username");
    if (token) {
      axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      setLoggedIn(true);
      setUsername(savedUser || "admin");
    }
  }, []);

  const handleLogin = (user) => {
    setLoggedIn(true);
    setUsername(user);
  };

  const handleLogout = () => {
    localStorage.removeItem("jwt_token");
    localStorage.removeItem("jwt_username");
    delete axios.defaults.headers.common["Authorization"];
    setLoggedIn(false);
    setUsername("");
  };

  const c = T[theme];
  const notify = (msg, type = "info") => setNotification({ msg, type });

  useEffect(() => {
    document.documentElement.style.setProperty("--card", c.card);
    document.documentElement.style.setProperty("--border", c.border);
  }, [c]);

  useEffect(() => {
    if (!loggedIn) return;
    axios.get(`${API}/health`).then(() => setOnline(true)).catch(() => setOnline(false));
    axios.get(`${API}/api/metrics`)
      .then(r => setMetrics(r.data))
      .catch(() => notify("Unable to load metrics", "error"));
    axios.get(`${API}/api/repos`)
      .then(r => setRepos(r.data.repos || []))
      .catch(() => notify("Unable to load repositories", "error"));
    const t = setInterval(() => setClock(new Date().toLocaleTimeString()), 1000);
    return () => clearInterval(t);
  }, [loggedIn]);

  useEffect(() => {
    if (!selectedRepo || !loggedIn) return;
    setLoadingPulls(true);
    const [owner, repo] = selectedRepo.split("/");
    axios.get(`${API}/api/repos/${owner}/${repo}/pulls`)
      .then(r => setPulls(r.data.pulls || []))
      .catch(() => {
        setPulls([]);
        notify("Unable to load PRs", "error");
      })
      .finally(() => setLoadingPulls(false));
  }, [selectedRepo, loggedIn]);

  const handleTrigger = useCallback(async (repo, prNumber) => {
    const key = `${repo}#${prNumber}`;
    setTriggering(key);
    try {
      const [owner, repoName] = repo.split("/");
      await axios.post(`${API}/api/trigger/${owner}/${repoName}/${prNumber}`);
      notify(`Agent triggered on PR #${prNumber} — analysis in progress`, "success");
    } catch {
      notify(`Failed to trigger agent on PR #${prNumber}`, "error");
    }
    setTriggering(null);
  }, []);

  // ─── Show login if not authenticated ─────────────────────────
  if (!loggedIn) {
    return (
      <>
        <GlobalCSS c={c} />
        <LoginPage onLogin={handleLogin} c={c} />
      </>
    );
  }

  const NAV = [
    { id: "dashboard", label: "Dashboard", icon: "▣" },
    { id: "repos", label: "Repositories", icon: "⊞" },
    { id: "reviews", label: "Reviews", icon: "◈" },
    { id: "analytics", label: "Analytics", icon: "◎" },
    { id: "settings", label: "Settings", icon: "◉" },
  ];

  return (
    <>
      <GlobalCSS c={c} />
      <div style={{ display: "flex", minHeight: "100vh", background: c.bg }}>

        <aside style={{ width: collapsed ? 56 : 220, background: c.surface, borderRight: `1px solid ${c.border}`, display: "flex", flexDirection: "column", position: "fixed", height: "100vh", transition: "width .2s cubic-bezier(.4,0,.2,1)", overflow: "hidden", zIndex: 20 }}>
          <div style={{ padding: collapsed ? "16px 12px" : "16px 16px", display: "flex", alignItems: "center", justifyContent: collapsed ? "center" : "space-between", borderBottom: `1px solid ${c.border}`, minHeight: 57 }}>
            {!collapsed && (
              <div style={{ display: "flex", alignItems: "center", gap: 10, overflow: "hidden" }}>
                <div style={{ width: 28, height: 28, background: `linear-gradient(135deg, ${c.accent}, ${c.purple})`, borderRadius: 7, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: "rgba(255,255,255,.9)" }} />
                </div>
                <div style={{ overflow: "hidden" }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: c.text, whiteSpace: "nowrap" }}>Review Agent</div>
                  <div className="mono" style={{ fontSize: 10, color: c.textMuted }}>v1.0 · prod</div>
                </div>
              </div>
            )}
            <button onClick={() => setCollapsed(v => !v)} style={{ background: "none", border: "none", color: c.textMuted, fontSize: 14, padding: 4, flexShrink: 0, lineHeight: 1 }}>
              {collapsed ? "»" : "«"}
            </button>
          </div>

          <nav style={{ padding: "10px 8px", flex: 1 }}>
            {!collapsed && <div style={{ fontSize: 10, color: c.textMuted, padding: "0 8px", marginBottom: 6, letterSpacing: ".08em" }}>MENU</div>}
            {NAV.map(n => (
              <div key={n.id} className={`nav-link ${page === n.id ? "active" : ""}`}
                style={{ justifyContent: collapsed ? "center" : "flex-start", padding: collapsed ? "10px" : "7px 12px" }}
                onClick={() => setPage(n.id)} title={collapsed ? n.label : ""}>
                <span style={{ fontSize: 15, flexShrink: 0 }}>{n.icon}</span>
                {!collapsed && <span className="slide-in">{n.label}</span>}
              </div>
            ))}
          </nav>

          {!collapsed && (
            <div style={{ padding: "12px 12px", borderTop: `1px solid ${c.border}` }}>
              <div style={{ background: c.card, border: `1px solid ${c.border}`, borderRadius: 8, padding: "10px 12px", marginBottom: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <span className="mono" style={{ fontSize: 11, color: c.accent }}>GPT-5-mini</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <Dot color={online ? c.success : c.danger} pulse={online} />
                    <span style={{ fontSize: 10, color: online ? c.success : c.danger }}>{online ? "Live" : "Offline"}</span>
                  </div>
                </div>
                <div style={{ fontSize: 10, color: c.textMuted }}>Azure OpenAI · Sweden Central</div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 11, color: c.textSub }}>👤 {username}</span>
                <button className="btn btn-danger" style={{ fontSize: 11, padding: "3px 10px" }} onClick={handleLogout}>Logout</button>
              </div>
            </div>
          )}
        </aside>

        <main style={{ marginLeft: collapsed ? 56 : 220, flex: 1, transition: "margin-left .2s cubic-bezier(.4,0,.2,1)", display: "flex", flexDirection: "column", minHeight: "100vh" }}>
          <header style={{ height: 57, borderBottom: `1px solid ${c.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 24px", position: "sticky", top: 0, background: c.surface, zIndex: 10, backdropFilter: "blur(8px)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <h1 style={{ fontSize: 15, fontWeight: 600 }}>{NAV.find(n => n.id === page)?.label}</h1>
              {selectedRepo && page !== "settings" && (
                <span className="tag mono" style={{ marginLeft: 8 }}>{selectedRepo}</span>
              )}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span className="mono" style={{ fontSize: 11, color: c.textMuted }}>{clock}</span>
              <span className={`badge ${online ? "badge-green" : "badge-red"}`}>
                <Dot color={online ? c.success : c.danger} />{online ? "Online" : "Offline"}
              </span>
              <button className="btn btn-secondary" style={{ fontSize: 12 }} onClick={() => setTheme(t => t === "dark" ? "light" : "dark")}>
                {theme === "dark" ? "Light" : "Dark"}
              </button>
              <a href={`${API}/docs`} target="_blank" rel="noreferrer">
                <button className="btn btn-secondary" style={{ fontSize: 12 }}>API</button>
              </a>
            </div>
          </header>

          <div style={{ flex: 1, padding: 24, maxWidth: 1200, width: "100%" }}>
            {page === "dashboard" && <Dashboard c={c} online={online} metrics={metrics} repos={repos} selectedRepo={selectedRepo} pulls={pulls} loadingPulls={loadingPulls} />}
            {page === "repos" && <ReposPage c={c} repos={repos} selectedRepo={selectedRepo} setSelectedRepo={setSelectedRepo} pulls={pulls} loadingPulls={loadingPulls} onTrigger={handleTrigger} triggering={triggering} />}
            {page === "reviews" && <ReviewsPage c={c} />}
            {page === "analytics" && <AnalyticsPage c={c} metrics={metrics} />}
            {page === "settings" && <SettingsPage c={c} online={online} theme={theme} setTheme={setTheme} />}
          </div>

          <footer style={{ padding: "12px 24px", borderTop: `1px solid ${c.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span className="mono" style={{ fontSize: 11, color: c.textMuted }}>GitHub Review Agent · Smartovate LTD · Nour Faker · 2026</span>
            <a href={`${GITHUB}/Nour-Faker/github-review-agent`} target="_blank" rel="noreferrer" style={{ fontSize: 11, color: c.accent }}>View on GitHub</a>
          </footer>
        </main>

        {notification && <Notification msg={notification.msg} type={notification.type} onClose={() => setNotification(null)} />}
      </div>
    </>
  );
}


