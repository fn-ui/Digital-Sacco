"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

type User = { name: string; email: string; role: string };
type Member = { _id: string; memberNumber: string; fullName: string; phone: string; nationalId: string; savingsBalance: number; status: string; joinedAt: string };
type Loan = { _id: string; loanNumber: string; memberName: string; memberNumber: string; memberId: string; product: string; principal: number; outstandingBalance: number; status: string; appliedAt: string };
type Dashboard = { members: number; activeLoans: number; portfolio: number; arrears: number; savings: number; recentLoans: Loan[] };
type Staff = { _id: string; name: string; email: string; role: string; active: boolean; lastLoginAt?: string };

const navItems = [["D", "Dashboard"], ["M", "Members"], ["L", "Loans"], ["R", "Repayments"], ["S", "Savings"], ["U", "Staff"]];
const money = (value = 0) => `KES ${Number(value).toLocaleString("en-KE", { maximumFractionDigits: 0 })}`;
const date = (value: string) => value ? new Intl.DateTimeFormat("en-KE", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value)) : "-";

async function api(path: string, options?: RequestInit) {
  const response = await fetch(path, { ...options, headers: { "Content-Type": "application/json", ...options?.headers } });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Request failed");
  return body;
}

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [active, setActive] = useState("Dashboard");
  const [dashboard, setDashboard] = useState<Dashboard>({ members: 0, activeLoans: 0, portfolio: 0, arrears: 0, savings: 0, recentLoans: [] });
  const [members, setMembers] = useState<Member[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [modal, setModal] = useState<"member" | "loan" | "repayment" | "savings" | "staff" | "calculator" | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [calcAmount, setCalcAmount] = useState(250000);
  const [calcMonths, setCalcMonths] = useState(24);

  const monthly = useMemo(() => { const r = .12 / 12; return Math.round(calcAmount * r * Math.pow(1 + r, calcMonths) / (Math.pow(1 + r, calcMonths) - 1)); }, [calcAmount, calcMonths]);
  const loadData = useCallback(async () => {
    if (!user) return;
    try { const [d, m, l] = await Promise.all([api("/api/dashboard"), api("/api/members"), api("/api/loans")]); setDashboard(d); setMembers(m.members); setLoans(l.loans); } catch (e) { setError(e instanceof Error ? e.message : "Could not load records"); }
  }, [user]);

  useEffect(() => { api("/api/auth/me").then((r) => setUser(r.user)).catch(() => null).finally(() => setAuthChecked(true)); }, []);
  // Data refresh follows the authenticated user lifecycle.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void loadData(); }, [loadData]);
  useEffect(() => { if (active === "Staff" && user?.role === "admin") api("/api/users").then(r => setStaff(r.users)).catch(e => setError(e.message)); }, [active, user]);

  function toast(message: string) { setNotice(message); setTimeout(() => setNotice(""), 3000); }
  async function submit(event: FormEvent<HTMLFormElement>, path: string) {
    event.preventDefault(); setLoading(true); setError("");
    const form = new FormData(event.currentTarget); const data = Object.fromEntries(form.entries());
    try { await api(path, { method: "POST", body: JSON.stringify(data) }); setModal(null); toast("Record saved successfully"); await loadData(); } catch (e) { setError(e instanceof Error ? e.message : "Unable to save record"); } finally { setLoading(false); }
  }

  if (!authChecked) return <div className="loading-screen"><span className="brand-mark">S</span><p>Securing your workspace...</p></div>;
  if (!user) return <Login onSuccess={setUser} />;

  const filteredMembers = members.filter((m) => `${m.fullName} ${m.memberNumber} ${m.phone}`.toLowerCase().includes(query.toLowerCase()));
  const filteredLoans = loans.filter((l) => `${l.memberName} ${l.loanNumber} ${l.product}`.toLowerCase().includes(query.toLowerCase()));
  const title = active === "Dashboard" ? "Good afternoon, " + user.name.split(" ")[0] : active;

  return <div className="app-shell">
    <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
      <div className="brand"><span className="brand-mark">S</span><span>SaccoFlow</span></div><button className="close-menu" onClick={() => setMenuOpen(false)}>x</button>
      <nav><p className="nav-label">WORKSPACE</p>{navItems.map(([icon, label]) => <button key={label} className={active === label ? "active" : ""} onClick={() => { setActive(label); setMenuOpen(false); }}><span>{icon}</span>{label}</button>)}</nav>
      <div className="support-card"><span className="support-icon">?</span><strong>Production workspace</strong><p>All records are securely stored in MongoDB Atlas and attributed to signed-in staff.</p></div>
      <div className="user-card"><span className="avatar">{user.name.split(" ").map(x => x[0]).join("").slice(0,2)}</span><span><strong>{user.name}</strong><small>{user.role}</small></span><button onClick={async () => { await api("/api/auth/logout", { method: "POST" }); location.reload(); }} title="Sign out">Exit</button></div>
    </aside>
    <main><header className="topbar"><button className="menu-button" onClick={() => setMenuOpen(true)}>Menu</button><label className="search"><span>Search</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search current records..." /></label><div className="top-actions"><span className="live-dot" />Atlas connected<button className="branch">Nairobi Branch</button></div></header>
      <div className="content"><section className="welcome"><div><p className="eyebrow">{new Intl.DateTimeFormat("en-KE", { weekday: "long", day: "2-digit", month: "long" }).format(new Date()).toUpperCase()}</p><h1>{title}</h1><p>{active === "Dashboard" ? "Your live SACCO position and latest activity." : `Manage ${active.toLowerCase()} records and transactions.`}</p></div><Actions active={active === "Staff" && user.role !== "admin" ? "" : active} setModal={setModal} /></section>
        {error && <div className="error-banner"><span>{error}</span><button onClick={() => setError("")}>Dismiss</button></div>}
        {active === "Dashboard" && <DashboardView data={dashboard} setActive={setActive} setModal={setModal} />}
        {active === "Members" && <MembersView items={filteredMembers} />}
        {active === "Loans" && <LoansView items={filteredLoans} onDecision={async (id, status) => { try { await api(`/api/loans/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }); toast(`Loan ${status}`); await loadData(); } catch (e) { setError(e instanceof Error ? e.message : "Decision failed"); } }} />}
        {active === "Repayments" && <TransactionPrompt title="Post a loan repayment" description="Select New repayment to record a member payment and update the outstanding loan balance immediately." action={() => setModal("repayment")} />}
        {active === "Savings" && <TransactionPrompt title="Post a savings transaction" description="Record member deposits and withdrawals. Balance checks are enforced automatically." action={() => setModal("savings")} />}
        {active === "Staff" && (user.role === "admin" ? <StaffView items={staff} /> : <TransactionPrompt title="Restricted area" description="Only administrators can manage staff access and roles." action={() => setActive("Dashboard")} />)}
      </div></main>
    {modal && <Modal title={modal === "calculator" ? "Loan calculator" : `New ${modal}`} close={() => { setModal(null); setError(""); }}>
      {modal === "calculator" && <><label>Loan amount (KES)<input type="number" value={calcAmount} onChange={(e) => setCalcAmount(Number(e.target.value))} /></label><label>Repayment period: <strong>{calcMonths} months</strong><input type="range" min="6" max="60" step="6" value={calcMonths} onChange={(e) => setCalcMonths(Number(e.target.value))} /></label><div className="estimate"><span>Estimated monthly payment</span><strong>{money(monthly)}</strong><small>At 12% annually</small></div></>}
      {modal === "member" && <form onSubmit={(e) => submit(e, "/api/members")}><label>Full name<input required name="fullName" /></label><div className="form-row"><label>National ID<input required name="nationalId" /></label><label>Phone<input required name="phone" /></label></div><label>Email<input type="email" name="email" /></label><label>Branch<input name="branch" defaultValue="Nairobi" /></label><Submit loading={loading} /></form>}
      {modal === "loan" && <form onSubmit={(e) => submit(e, "/api/loans")}><label>Member<select required name="memberId" defaultValue=""><option value="" disabled>Select member</option>{members.map(m => <option value={m._id} key={m._id}>{m.memberNumber} - {m.fullName}</option>)}</select></label><label>Loan product<select name="product"><option>Business Loan</option><option>Emergency Loan</option><option>Development Loan</option><option>School Fees Loan</option></select></label><div className="form-row"><label>Amount<input type="number" min="5000" name="principal" required /></label><label>Term (months)<input type="number" min="1" max="120" name="termMonths" defaultValue="24" required /></label></div><input type="hidden" name="annualRate" value="12"/><label>Purpose<textarea name="purpose" required /></label><Submit loading={loading} /></form>}
      {modal === "repayment" && <form onSubmit={(e) => submit(e, "/api/repayments")}><label>Active loan<select required name="loanId" defaultValue=""><option value="" disabled>Select loan</option>{loans.filter(l => ["approved","watchlist"].includes(l.status)).map(l => <option value={l._id} key={l._id}>{l.loanNumber} - {l.memberName} ({money(l.outstandingBalance)})</option>)}</select></label><label>Amount<input required type="number" min="1" name="amount" /></label><div className="form-row"><label>Method<select name="method"><option>M-Pesa</option><option>Bank Transfer</option><option>Cash</option><option>Standing Order</option></select></label><label>Reference<input required name="reference" /></label></div><Submit loading={loading} /></form>}
      {modal === "savings" && <form onSubmit={(e) => submit(e, "/api/savings")}><label>Member<select required name="memberId" defaultValue=""><option value="" disabled>Select member</option>{members.map(m => <option value={m._id} key={m._id}>{m.memberNumber} - {m.fullName} ({money(m.savingsBalance)})</option>)}</select></label><div className="form-row"><label>Type<select name="type"><option value="deposit">Deposit</option><option value="withdrawal">Withdrawal</option></select></label><label>Amount<input required type="number" min="1" name="amount" /></label></div><div className="form-row"><label>Method<select name="method"><option>M-Pesa</option><option>Bank Transfer</option><option>Cash</option><option>Payroll</option></select></label><label>Reference<input required name="reference" /></label></div><Submit loading={loading} /></form>}
      {modal === "staff" && <form onSubmit={(e) => submit(e, "/api/users")}><label>Full name<input required name="name" /></label><label>Email<input type="email" required name="email" /></label><div className="form-row"><label>Role<select name="role"><option value="manager">Manager</option><option value="teller">Teller</option><option value="auditor">Auditor</option><option value="admin">Administrator</option></select></label><label>Temporary password<input type="password" minLength={12} required name="password" /></label></div><Submit loading={loading} /></form>}
      {error && <p className="form-error">{error}</p>}
    </Modal>}
    {notice && <div className="toast">Saved - {notice}</div>}
  </div>;
}

function Login({ onSuccess }: { onSuccess: (u: User) => void }) { const [error, setError] = useState(""); const [loading, setLoading] = useState(false); return <main className="login-page"><section className="login-copy"><div className="brand"><span className="brand-mark">S</span><span>SaccoFlow</span></div><p className="eyebrow">SECURE SACCO OPERATIONS</p><h1>Lending built on trust.<br/>Managed with clarity.</h1><p>One reliable workspace for members, savings, loans and repayments.</p><div className="security-note">Encrypted sessions - Role-based access - Full audit trail</div></section><form className="login-card" onSubmit={async (e) => { e.preventDefault(); setLoading(true); setError(""); const f = new FormData(e.currentTarget); try { const r = await api("/api/auth/login", { method: "POST", body: JSON.stringify(Object.fromEntries(f.entries())) }); onSuccess(r.user); } catch (x) { setError(x instanceof Error ? x.message : "Sign in failed"); } finally { setLoading(false); } }}><p className="eyebrow">STAFF ACCESS</p><h2>Welcome back</h2><p>Sign in with your SACCO administrator account.</p><label>Email address<input type="email" name="email" required autoComplete="username" /></label><label>Password<input type="password" name="password" required minLength={8} autoComplete="current-password" /></label>{error && <p className="form-error">{error}</p>}<button className="primary full" disabled={loading}>{loading ? "Signing in..." : "Sign in securely"}</button></form></main>; }
function Actions({ active, setModal }: { active: string; setModal: (m: "member"|"loan"|"repayment"|"savings"|"staff"|"calculator") => void }) { const map: Record<string, [string, "member"|"loan"|"repayment"|"savings"|"staff"]> = { Members:["New member","member"], Loans:["New loan","loan"], Repayments:["New repayment","repayment"], Savings:["New transaction","savings"], Staff:["New staff user","staff"] }; return <div className="welcome-actions"><button className="secondary" onClick={() => setModal("calculator")}>Loan calculator</button>{map[active] && <button className="primary" onClick={() => setModal(map[active][1])}>+ {map[active][0]}</button>}{active === "Dashboard" && <button className="primary" onClick={() => setModal("loan")}>+ New loan application</button>}</div>; }
function DashboardView({ data, setActive, setModal }: { data: Dashboard; setActive: (x:string)=>void; setModal:(x:"loan")=>void }) { return <><section className="stats"><Stat tone="green" label="Total members" value={data.members.toLocaleString()} /><Stat tone="gold" label="Active loans" value={data.activeLoans.toLocaleString()} /><Stat tone="blue" label="Loan portfolio" value={money(data.portfolio)} /><Stat tone="rose" label="Loans in arrears" value={money(data.arrears)} /></section><section className="dashboard-grid"><article className="panel balance-card"><p className="eyebrow">MEMBER FUNDS</p><h3>Total member savings</h3><strong>{money(data.savings)}</strong><p>Live balance across all active member accounts.</p><button className="secondary" onClick={() => setActive("Savings")}>Open savings ledger</button></article><article className="panel quick-panel"><h3>Quick actions</h3><button onClick={() => setModal("loan")}>Create loan application <span>+</span></button><button onClick={() => setActive("Members")}>View member register <span>-&gt;</span></button><button onClick={() => setActive("Repayments")}>Post repayment <span>-&gt;</span></button></article></section><LoansView items={data.recentLoans} compact onDecision={() => undefined}/></>; }
function Stat({ tone, label, value }: { tone:string;label:string;value:string }) { return <article><span className={`stat-icon ${tone}`}>{label[0]}</span><div><p>{label}</p><h2>{value}</h2><small>Live database total</small></div></article>; }
function MembersView({ items }: { items: Member[] }) { return <section className="panel applications"><div className="panel-head"><div><h3>Member register</h3><p>{items.length} records shown</p></div></div><div className="table-wrap"><table><thead><tr><th>MEMBER</th><th>PHONE</th><th>NATIONAL ID</th><th>SAVINGS</th><th>JOINED</th><th>STATUS</th></tr></thead><tbody>{items.map(m => <tr key={m._id}><td><span className="member-avatar">{m.fullName.split(" ").map(x=>x[0]).join("").slice(0,2)}</span><span><strong>{m.fullName}</strong><small>{m.memberNumber}</small></span></td><td>{m.phone}</td><td>{m.nationalId}</td><td><strong>{money(m.savingsBalance)}</strong></td><td>{date(m.joinedAt)}</td><td><span className="status approved">{m.status}</span></td></tr>)}</tbody></table></div></section>; }
function StaffView({ items }: { items: Staff[] }) { return <section className="panel applications"><div className="panel-head"><div><h3>Staff access</h3><p>{items.length} authorised users</p></div></div><div className="table-wrap"><table><thead><tr><th>STAFF MEMBER</th><th>EMAIL</th><th>ROLE</th><th>LAST SIGN IN</th><th>STATUS</th></tr></thead><tbody>{items.map(s => <tr key={s._id}><td><span className="member-avatar">{s.name.split(" ").map(x=>x[0]).join("").slice(0,2)}</span><span><strong>{s.name}</strong></span></td><td>{s.email}</td><td>{s.role}</td><td>{s.lastLoginAt ? date(s.lastLoginAt) : "Never"}</td><td><span className={`status ${s.active ? "approved" : "rejected"}`}>{s.active ? "active" : "disabled"}</span></td></tr>)}</tbody></table></div></section>; }
function LoansView({ items, compact=false, onDecision }: { items: Loan[]; compact?:boolean; onDecision:(id:string,status:"approved"|"rejected")=>void }) { return <section className="panel applications"><div className="panel-head"><div><h3>{compact ? "Recent loan applications" : "Loan register"}</h3><p>{items.length} records shown</p></div></div><div className="table-wrap"><table><thead><tr><th>MEMBER</th><th>LOAN PRODUCT</th><th>AMOUNT</th><th>APPLIED</th><th>STATUS</th>{!compact&&<th>ACTION</th>}</tr></thead><tbody>{items.map(l => <tr key={l._id}><td><span className="member-avatar">{(l.memberName||"NA").split(" ").map(x=>x[0]).join("").slice(0,2)}</span><span><strong>{l.memberName||"Unknown"}</strong><small>{l.loanNumber}</small></span></td><td>{l.product}</td><td><strong>{money(l.principal)}</strong></td><td>{date(l.appliedAt)}</td><td><span className={`status ${l.status}`}>{l.status}</span></td>{!compact&&<td>{l.status === "pending" ? <span className="decision-actions"><button onClick={()=>onDecision(l._id,"approved")}>Approve</button><button onClick={()=>onDecision(l._id,"rejected")}>Reject</button></span> : "-"}</td>}</tr>)}</tbody></table></div></section>; }
function TransactionPrompt({ title, description, action }: { title:string;description:string;action:()=>void }) { return <section className="panel empty-state"><span className="stat-icon green">+</span><h2>{title}</h2><p>{description}</p><button className="primary" onClick={action}>Start transaction</button></section>; }
function Modal({ title, close, children }: { title:string;close:()=>void;children:React.ReactNode }) { return <div className="modal-backdrop" onMouseDown={close}><section className="modal" onMouseDown={e=>e.stopPropagation()}><button className="modal-close" onClick={close}>x</button><p className="eyebrow">SACCOFLOW</p><h2>{title}</h2><p>Complete the details below. Required fields are validated before saving.</p>{children}</section></div>; }
function Submit({ loading }: { loading:boolean }) { return <button className="primary full" disabled={loading}>{loading ? "Saving securely..." : "Save record"}</button>; }
