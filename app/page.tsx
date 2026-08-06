"use client";

import { useMemo, useState } from "react";

const navItems = [
  ["⌂", "Dashboard"],
  ["♙", "Members"],
  ["▣", "Loans"],
  ["◫", "Repayments"],
  ["▥", "Savings"],
  ["◔", "Reports"],
];

const applications = [
  { initials: "JM", name: "James Mwangi", id: "MBR-2048", type: "Business Loan", amount: 250000, date: "04 Aug 2026", status: "Pending" },
  { initials: "AW", name: "Amina Wanjiku", id: "MBR-1924", type: "Emergency Loan", amount: 85000, date: "03 Aug 2026", status: "Approved" },
  { initials: "DO", name: "David Otieno", id: "MBR-1871", type: "Development Loan", amount: 420000, date: "02 Aug 2026", status: "Review" },
  { initials: "CM", name: "Carol Muthoni", id: "MBR-1760", type: "School Fees Loan", amount: 120000, date: "01 Aug 2026", status: "Approved" },
];

const money = (value: number) => `KES ${value.toLocaleString("en-KE")}`;

export default function Home() {
  const [active, setActive] = useState("Dashboard");
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [applicationOpen, setApplicationOpen] = useState(false);
  const [amount, setAmount] = useState(250000);
  const [months, setMonths] = useState(24);
  const [notice, setNotice] = useState("");

  const monthly = useMemo(() => {
    const rate = 0.12 / 12;
    return Math.round((amount * rate * Math.pow(1 + rate, months)) / (Math.pow(1 + rate, months) - 1));
  }, [amount, months]);

  const filtered = applications.filter((item) =>
    `${item.name} ${item.id} ${item.type}`.toLowerCase().includes(query.toLowerCase()),
  );

  function showNotice(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2800);
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <div className="brand"><span className="brand-mark">S</span><span>SaccoFlow</span></div>
        <button className="close-menu" onClick={() => setMenuOpen(false)} aria-label="Close menu">×</button>
        <nav aria-label="Main navigation">
          <p className="nav-label">WORKSPACE</p>
          {navItems.map(([icon, label]) => (
            <button key={label} className={active === label ? "active" : ""} onClick={() => { setActive(label); setMenuOpen(false); showNotice(`${label} section selected`); }}>
              <span>{icon}</span>{label}{label === "Loans" && <b>12</b>}
            </button>
          ))}
        </nav>
        <div className="support-card">
          <span className="support-icon">?</span>
          <strong>Need assistance?</strong>
          <p>Our support team is ready to help.</p>
          <button onClick={() => showNotice("Support request started")}>Contact support</button>
        </div>
        <div className="user-card">
          <span className="avatar">NK</span>
          <span><strong>Naomi Kamau</strong><small>Credit Manager</small></span>
          <button aria-label="User menu">⋮</button>
        </div>
      </aside>

      <main>
        <header className="topbar">
          <button className="menu-button" onClick={() => setMenuOpen(true)} aria-label="Open menu">☰</button>
          <label className="search"><span>⌕</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search members, loans or accounts..." /></label>
          <div className="top-actions"><button aria-label="Notifications" onClick={() => showNotice("You have 3 new notifications")}>♢<i /></button><button className="branch">Nairobi Branch⌄</button></div>
        </header>

        <div className="content">
          <section className="welcome">
            <div><p className="eyebrow">THURSDAY, 06 AUGUST</p><h1>Good afternoon, Naomi</h1><p>Here’s what’s happening with your SACCO today.</p></div>
            <div className="welcome-actions"><button className="secondary" onClick={() => setCalculatorOpen(true)}>Loan calculator</button><button className="primary" onClick={() => setApplicationOpen(true)}><span>＋</span> New loan application</button></div>
          </section>

          <section className="stats" aria-label="Key figures">
            <article><span className="stat-icon green">♙</span><div><p>Total members</p><h2>4,862</h2><small className="up">↗ 8.4%</small><small> vs last month</small></div></article>
            <article><span className="stat-icon gold">▣</span><div><p>Active loans</p><h2>1,284</h2><small className="up">↗ 4.2%</small><small> vs last month</small></div></article>
            <article><span className="stat-icon blue">◫</span><div><p>Loan portfolio</p><h2>KES 284.6M</h2><small className="up">↗ 6.8%</small><small> vs last month</small></div></article>
            <article><span className="stat-icon rose">!</span><div><p>Loans in arrears</p><h2>KES 8.2M</h2><small className="down">↘ 1.6%</small><small> vs last month</small></div></article>
          </section>

          <section className="dashboard-grid">
            <article className="panel performance">
              <div className="panel-head"><div><h3>Loan performance</h3><p>Disbursements and repayments over time</p></div><select aria-label="Performance period"><option>Last 6 months</option><option>This year</option></select></div>
              <div className="chart-legend"><span><i className="dot green-dot" />Disbursed</span><span><i className="dot blue-dot" />Repaid</span></div>
              <div className="chart">
                <div className="y-axis"><span>60M</span><span>45M</span><span>30M</span><span>15M</span><span>0</span></div>
                <div className="chart-body">
                  <div className="grid-lines"><i/><i/><i/><i/><i/></div>
                  {[ [62,51,"Mar"], [76,61,"Apr"], [66,58,"May"], [88,70,"Jun"], [78,74,"Jul"], [94,82,"Aug"] ].map(([a,b,label]) => <div className="bar-group" key={label}><div><i style={{height:`${a}%`}}/><i style={{height:`${b}%`}}/></div><span>{label}</span></div>)}
                </div>
              </div>
            </article>

            <article className="panel portfolio">
              <div className="panel-head"><div><h3>Portfolio health</h3><p>Current loan distribution</p></div><button aria-label="More options">•••</button></div>
              <div className="donut-wrap"><div className="donut"><div><strong>96.8%</strong><span>Performing</span></div></div></div>
              <div className="portfolio-list">
                <div><span><i className="dot green-dot"/>Performing</span><strong>KES 275.5M</strong><small>96.8%</small></div>
                <div><span><i className="dot gold-dot"/>Watchlist</span><strong>KES 5.8M</strong><small>2.0%</small></div>
                <div><span><i className="dot red-dot"/>Non-performing</span><strong>KES 3.3M</strong><small>1.2%</small></div>
              </div>
            </article>
          </section>

          <section className="panel applications">
            <div className="panel-head"><div><h3>Recent loan applications</h3><p>Review and manage the latest requests</p></div><button className="text-button" onClick={() => showNotice("Showing all applications")}>View all applications →</button></div>
            <div className="table-wrap"><table><thead><tr><th>MEMBER</th><th>LOAN TYPE</th><th>AMOUNT</th><th>DATE APPLIED</th><th>STATUS</th><th /></tr></thead><tbody>
              {filtered.map((item) => <tr key={item.id}><td><span className="member-avatar">{item.initials}</span><span><strong>{item.name}</strong><small>{item.id}</small></span></td><td>{item.type}</td><td><strong>{money(item.amount)}</strong></td><td>{item.date}</td><td><span className={`status ${item.status.toLowerCase()}`}>{item.status}</span></td><td><button onClick={() => showNotice(`${item.name}'s application opened`)}>•••</button></td></tr>)}
              {filtered.length === 0 && <tr><td colSpan={6} className="empty">No matching applications found.</td></tr>}
            </tbody></table></div>
          </section>
        </div>
      </main>

      {calculatorOpen && <div className="modal-backdrop" onMouseDown={() => setCalculatorOpen(false)}><section className="modal" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true"><button className="modal-close" onClick={() => setCalculatorOpen(false)}>×</button><p className="eyebrow">QUICK ESTIMATE</p><h2>Loan calculator</h2><p>Estimate monthly repayments at 12% per year.</p><label>Loan amount (KES)<input type="number" min="10000" value={amount} onChange={(e) => setAmount(Number(e.target.value))}/></label><label>Repayment period: <strong>{months} months</strong><input type="range" min="6" max="60" step="6" value={months} onChange={(e) => setMonths(Number(e.target.value))}/></label><div className="estimate"><span>Estimated monthly payment</span><strong>{money(monthly)}</strong><small>Total repayment: {money(monthly * months)}</small></div><button className="primary full" onClick={() => { setCalculatorOpen(false); setApplicationOpen(true); }}>Start application</button></section></div>}

      {applicationOpen && <div className="modal-backdrop" onMouseDown={() => setApplicationOpen(false)}><form className="modal" onMouseDown={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); setApplicationOpen(false); showNotice("Loan application saved successfully"); }}><button type="button" className="modal-close" onClick={() => setApplicationOpen(false)}>×</button><p className="eyebrow">NEW REQUEST</p><h2>Loan application</h2><p>Capture the essential details to begin assessment.</p><label>Member name<input required placeholder="Enter member name" /></label><label>Loan product<select required defaultValue=""><option value="" disabled>Select product</option><option>Business Loan</option><option>Emergency Loan</option><option>Development Loan</option><option>School Fees Loan</option></select></label><label>Amount (KES)<input required type="number" min="5000" placeholder="e.g. 250,000" /></label><button className="primary full" type="submit">Save application</button></form></div>}
      {notice && <div className="toast">✓ {notice}</div>}
    </div>
  );
}
