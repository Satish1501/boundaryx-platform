
import React, { useCallback, useEffect, useState } from 'react';
import {
  Routes,
  Route,
  Navigate,
  NavLink,
  useNavigate,
  useParams,
  Link
} from 'react-router-dom';
import { io } from 'socket.io-client';
import {
  LayoutDashboard,
  Trophy,
  Users,
  Shield,
  Gavel,
  LogOut,
  Plus,
  Search,
  RefreshCw,
  ExternalLink,
  Radio,
  Wallet,
  UserPlus,
  X,
  Play,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

import { api, token, money } from './api';

// --------------------------------------------------
// APP CONFIGURATION
// --------------------------------------------------

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000';

const API_TOKEN_KEY = 'bx_token';

const initialPlayerForm = {
  fullName: '',
  city: 'Mumbai',
  role: 'BATTER',
  basePrice: 20000,
  tournamentId: ''
};

const initialTeamForm = {
  name: '',
  shortCode: '',
  purseTotal: 10000000,
  tournamentId: ''
};

const initialTournamentForm = {
  name: '',
  city: '',
  season: '2027',
  pursePerTeam: 10000000
};

// --------------------------------------------------
// COMMON HELPERS
// --------------------------------------------------

function ErrorMessage({ children }) {
  if (!children) return null;

  return (
    <div className="bx-error">
      <AlertCircle size={17} />
      {children}
    </div>
  );
}

function EmptyState({ children }) {
  return <div className="empty">{children}</div>;
}

function PageTitle({ eyebrow, title, sub, action }) {
  return (
    <div className="page-title">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

function Modal({ title, close, children }) {
  return (
    <div className="modal-backdrop" onMouseDown={close}>
      <div
        className="modal"
        onMouseDown={e => e.stopPropagation()}
      >
        <div className="modal-head">
          <h2>{title}</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={close}
          >
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
    </div>
  );
}

function Loading({ text = 'Loading...' }) {
  return <div className="empty">{text}</div>;
}

function StatusTag({ status }) {
  const value = String(status || 'UNKNOWN').toUpperCase();

  let className = 'tag';

  if (['LIVE', 'SOLD', 'PUBLISHED', 'ACTIVE'].includes(value)) {
    className += ' tag-green';
  }

  if (['COMPLETED', 'UNSOLD'].includes(value)) {
    className += ' tag-muted';
  }

  return <span className={className}>{value}</span>;
}

// --------------------------------------------------
// AUTHENTICATION
// --------------------------------------------------

function Login({ onLogin, notify }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();

    if (loading) return;

    try {
      setLoading(true);

      const result = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });

      if (!result.token) {
        throw new Error('Login response did not contain a token');
      }

      localStorage.setItem(API_TOKEN_KEY, result.token);
      onLogin(result.user);

    } catch (e) {
      notify(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="brand-mark">BX</div>
        <span className="eyebrow">BOUNDARYX ADMINISTRATION</span>
        <h1>Welcome back.</h1>
        <p>Sign in to manage your cricket auction platform.</p>

        <form onSubmit={submit}>
          <Field label="Email address">
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="admin@example.com"
            />
          </Field>

          <Field label="Password">
            <input
              type="password"
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter your password"
            />
          </Field>

          <button
            className="btn btn-primary full"
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <small>BoundaryX • Cricket Auction Management</small>
      </div>
    </div>
  );
}

// --------------------------------------------------
// MAIN APPLICATION SHELL
// --------------------------------------------------

function AppShell({ user, onLogout, notify, children }) {
  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/tournaments', label: 'Tournaments', icon: Trophy },
    { to: '/players', label: 'Players', icon: Users },
    { to: '/teams', label: 'Teams & Purses', icon: Shield },
    { to: '/auctions', label: 'Auction Control', icon: Gavel }
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">BX</div>
          <div>
            <b>BoundaryX</b>
            <small>CRICKET AUCTION</small>
          </div>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="side-nav">
          {navItems.map(item => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  isActive ? 'nav-link active' : 'nav-link'
                }
              >
                <Icon size={18} />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="user-card">
            <div className="user-avatar">
              {(user?.name || 'A').slice(0, 1).toUpperCase()}
            </div>
            <div>
              <b>{user?.name || 'Administrator'}</b>
              <small>{user?.role || 'USER'}</small>
            </div>
          </div>

          <button
            className="nav-link logout-button"
            onClick={onLogout}
          >
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="topbar-label">BOUNDARYX PLATFORM</span>
          </div>
          <div className="topbar-user">
            <span className="online-dot" />
            {user?.role || 'USER'}
          </div>
        </header>

        <div className="content-area">{children}</div>
      </main>

      {notify.message && (
        <div className={`toast ${notify.type || ''}`}>
          {notify.message}
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------
// DASHBOARD
// --------------------------------------------------

function Dashboard({ notify }) {
  const [tournaments, setTournaments] = useState([]);
  const [players, setPlayers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);

      const [t, p, tm] = await Promise.all([
        api('/tournaments'),
        api('/players'),
        api('/teams')
      ]);

      setTournaments(t);
      setPlayers(p);
      setTeams(tm);

    } catch (e) {
      notify(e.message);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const soldPlayers = players.filter(
    p => p.status === 'SOLD'
  ).length;

  const liveTournaments = tournaments.filter(
    t => t.status === 'LIVE' || t.status === 'PUBLISHED'
  ).length;

  if (loading) return <Loading text="Loading dashboard..." />;

  return (
    <>
      <PageTitle
        eyebrow="ADMIN OVERVIEW"
        title="Dashboard."
        sub="Your cricket auction operations at a glance."
        action={
          <button className="btn btn-outline" onClick={load}>
            <RefreshCw size={16} /> Refresh
          </button>
        }
      />

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon"><Trophy /></div>
          <span>TOURNAMENTS</span>
          <strong>{tournaments.length}</strong>
          <small>{liveTournaments} published or live</small>
        </div>

        <div className="stat-card">
          <div className="stat-icon"><Users /></div>
          <span>REGISTERED PLAYERS</span>
          <strong>{players.length}</strong>
          <small>Across all tournaments</small>
        </div>

        <div className="stat-card">
          <div className="stat-icon"><Shield /></div>
          <span>TEAMS</span>
          <strong>{teams.length}</strong>
          <small>Registered franchises</small>
        </div>

        <div className="stat-card">
          <div className="stat-icon"><CheckCircle /></div>
          <span>PLAYERS SOLD</span>
          <strong>{soldPlayers}</strong>
          <small>Completed player sales</small>
        </div>
      </div>

      <div className="section-heading">
        <h2>Your tournaments</h2>
        <Link to="/tournaments">Manage tournaments →</Link>
      </div>

      <div className="panel">
        {tournaments.length === 0 ? (
          <EmptyState>
            No tournaments yet. Create your first tournament to begin.
          </EmptyState>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>TOURNAMENT</th>
                  <th>SEASON</th>
                  <th>CITY</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {tournaments.map(t => (
                  <tr key={t.id}>
                    <td><b>{t.name}</b></td>
                    <td>{t.season}</td>
                    <td>{t.city}</td>
                    <td><StatusTag status={t.status || 'DRAFT'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

// --------------------------------------------------
// TOURNAMENT MANAGEMENT
// --------------------------------------------------

function Tournaments({ notify }) {
  const [rows, setRows] = useState([]);
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(initialTournamentForm);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setRows(await api('/tournaments'));
    } catch (e) {
      notify(e.message);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  async function save(e) {
    e.preventDefault();

    if (saving) return;

    try {
      setSaving(true);

      await api('/tournaments', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          pursePerTeam: Number(form.pursePerTeam)
        })
      });

      notify('Tournament created successfully');
      setShow(false);
      setForm(initialTournamentForm);
      await load();

    } catch (e) {
      notify(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageTitle
        eyebrow="COMPETITION MANAGEMENT"
        title="Tournaments."
        sub="Create and manage your cricket competitions."
        action={
          <button
            className="btn btn-primary"
            onClick={() => setShow(true)}
          >
            <Plus size={17} /> Create tournament
          </button>
        }
      />

      <div className="panel">
        {loading ? (
          <Loading />
        ) : rows.length === 0 ? (
          <EmptyState>
            No tournaments found. Create your first tournament.
          </EmptyState>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>TOURNAMENT</th>
                  <th>SEASON</th>
                  <th>CITY</th>
                  <th>PURSE PER TEAM</th>
                  <th>STATUS</th>
                  <th>ID</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(t => (
                  <tr key={t.id}>
                    <td><b>{t.name}</b></td>
                    <td>{t.season}</td>
                    <td>{t.city}</td>
                    <td>{money(t.purse_per_team)}</td>
                    <td><StatusTag status={t.status || 'DRAFT'} /></td>
                    <td>#{t.id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {show && (
        <Modal
          title="Create tournament"
          close={() => !saving && setShow(false)}
        >
          <form onSubmit={save}>
            <Field label="Tournament name">
              <input
                required
                minLength="3"
                value={form.name}
                onChange={e =>
                  setForm({ ...form, name: e.target.value })
                }
                placeholder="Mumbai Premier League"
              />
            </Field>

            <Field label="City">
              <input
                required
                value={form.city}
                onChange={e =>
                  setForm({ ...form, city: e.target.value })
                }
                placeholder="Mumbai"
              />
            </Field>

            <Field label="Season">
              <input
                required
                value={form.season}
                onChange={e =>
                  setForm({ ...form, season: e.target.value })
                }
                placeholder="2027"
              />
            </Field>

            <Field label="Purse per team (₹)">
              <input
                type="number"
                min="1"
                required
                value={form.pursePerTeam}
                onChange={e =>
                  setForm({
                    ...form,
                    pursePerTeam: e.target.value
                  })
                }
              />
            </Field>

            <button
              className="btn btn-primary full"
              disabled={saving}
            >
              {saving ? 'Creating...' : 'Create tournament'}
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}

// --------------------------------------------------
// PLAYER MANAGEMENT
// --------------------------------------------------

function Players({ notify }) {
  const [rows, setRows] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [selectedTournament, setSelectedTournament] = useState('');
  const [q, setQ] = useState('');
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(initialPlayerForm);

  const loadTournaments = useCallback(async () => {
    try {
      const data = await api('/tournaments');
      setTournaments(data);

      if (data.length && !selectedTournament) {
        setSelectedTournament(String(data[0].id));
        setForm(prev => ({
          ...prev,
          tournamentId: String(data[0].id)
        }));
      }
    } catch (e) {
      notify(e.message);
    }
  }, [notify, selectedTournament]);

  const loadPlayers = useCallback(async () => {
    if (!selectedTournament) {
      setRows([]);
      return;
    }

    try {
      const data = await api(
        `/players?tournamentId=${selectedTournament}`
      );
      setRows(data);
    } catch (e) {
      notify(e.message);
    }
  }, [notify, selectedTournament]);

  useEffect(() => {
    loadTournaments();
  }, []);

  useEffect(() => {
    loadPlayers();
  }, [loadPlayers]);

  async function save(e) {
    e.preventDefault();

    if (saving) return;

    if (!form.tournamentId || !form.fullName.trim()) {
      notify('Select a tournament and enter the player name');
      return;
    }

    try {
      setSaving(true);

      await api('/players', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          fullName: form.fullName.trim(),
          city: form.city.trim(),
          tournamentId: Number(form.tournamentId),
          basePrice: Number(form.basePrice)
        })
      });

      notify('Player registered successfully');
      setShow(false);

      if (String(form.tournamentId) === selectedTournament) {
        await loadPlayers();
      }

      setForm(prev => ({
        ...prev,
        ...initialPlayerForm,
        tournamentId: selectedTournament
      }));

    } catch (e) {
      notify(e.message);
    } finally {
      setSaving(false);
    }
  }

  const filtered = rows.filter(p =>
    (p.full_name || '').toLowerCase().includes(q.toLowerCase())
  );

  return (
    <>
      <PageTitle
        eyebrow="SQUAD DATABASE"
        title="Player management."
        sub="Register players and prepare your tournament player pool."
        action={
          <button
            className="btn btn-primary"
            disabled={!tournaments.length}
            onClick={() => {
              setForm(prev => ({
                ...prev,
                tournamentId: selectedTournament
              }));
              setShow(true);
            }}
          >
            <UserPlus size={17} /> Register player
          </button>
        }
      />

      <div className="panel">
        <div className="table-toolbar">
          <div>
            <h3>
              Registered players <span className="count">{rows.length}</span>
            </h3>
            <p>Players belonging to the selected tournament.</p>
          </div>

          <div className="search-box">
            <Search size={17} />
            <input
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder="Search player"
            />
          </div>
        </div>

        <div className="panel-padding">
          <Field label="Select tournament">
            <select
              value={selectedTournament}
              onChange={e => {
                setSelectedTournament(e.target.value);
                setForm(prev => ({
                  ...prev,
                  tournamentId: e.target.value
                }));
              }}
            >
              <option value="">Select tournament</option>
              {tournaments.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name} — {t.season}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>PLAYER</th>
                <th>ROLE</th>
                <th>BASE PRICE</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(p => (
                <tr key={p.id}>
                  <td>
                    <div className="table-player">
                      <div className="player-avatar">
                        {(p.full_name || 'P')
                          .split(' ')
                          .map(x => x[0])
                          .join('')
                          .slice(0, 2)}
                      </div>
                      <div>
                        <b>{p.full_name}</b>
                        <small>{p.city || '—'}</small>
                      </div>
                    </div>
                  </td>
                  <td>{(p.role || '').replaceAll('_', ' ')}</td>
                  <td className="price">{money(p.base_price)}</td>
                  <td><StatusTag status={p.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>

          {!tournaments.length && (
            <EmptyState>Create a tournament before registering players.</EmptyState>
          )}

          {tournaments.length > 0 && !filtered.length && (
            <EmptyState>No players found for this tournament.</EmptyState>
          )}
        </div>
      </div>

      {show && (
        <Modal
          title="Register a player"
          close={() => !saving && setShow(false)}
        >
          <form onSubmit={save}>
            <Field label="Tournament">
              <select
                required
                value={form.tournamentId}
                onChange={e =>
                  setForm({ ...form, tournamentId: e.target.value })
                }
              >
                <option value="">Select tournament</option>
                {tournaments.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.name} — {t.season}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Full name">
              <input
                required
                value={form.fullName}
                onChange={e =>
                  setForm({ ...form, fullName: e.target.value })
                }
                placeholder="Player full name"
              />
            </Field>

            <Field label="City">
              <input
                value={form.city}
                onChange={e =>
                  setForm({ ...form, city: e.target.value })
                }
              />
            </Field>

            <Field label="Playing role">
              <select
                value={form.role}
                onChange={e =>
                  setForm({ ...form, role: e.target.value })
                }
              >
                <option value="BATTER">Batter</option>
                <option value="BOWLER">Bowler</option>
                <option value="ALL_ROUNDER">All-rounder</option>
                <option value="WICKETKEEPER">Wicketkeeper</option>
              </select>
            </Field>

            <Field label="Base price (₹)">
              <input
                type="number"
                min="1"
                required
                value={form.basePrice}
                onChange={e =>
                  setForm({ ...form, basePrice: e.target.value })
                }
              />
            </Field>

            <button
              className="btn btn-primary full"
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save player'}
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}

// --------------------------------------------------
// TEAM MANAGEMENT
// --------------------------------------------------

function Teams({ notify }) {
  const [rows, setRows] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [selectedTournament, setSelectedTournament] = useState('');
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(initialTeamForm);

  const load = useCallback(async () => {
    if (!selectedTournament) {
      setRows([]);
      return;
    }

    try {
      const data = await api(
        `/teams?tournamentId=${selectedTournament}`
      );
      setRows(data);
    } catch (e) {
      notify(e.message);
    }
  }, [notify, selectedTournament]);

  useEffect(() => {
    async function init() {
      try {
        const data = await api('/tournaments');
        setTournaments(data);

        if (data.length) {
          const first = String(data[0].id);
          setSelectedTournament(first);
          setForm(prev => ({
            ...prev,
            tournamentId: first
          }));
        }
      } catch (e) {
        notify(e.message);
      }
    }

    init();
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function save(e) {
    e.preventDefault();

    if (saving) return;

    try {
      setSaving(true);

      await api('/teams', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          tournamentId: Number(form.tournamentId),
          purseTotal: Number(form.purseTotal),
          shortCode: form.shortCode.trim().toUpperCase()
        })
      });

      notify('Team created successfully');
      setShow(false);

      if (String(form.tournamentId) === selectedTournament) {
        await load();
      }

      setForm({
        ...initialTeamForm,
        tournamentId: selectedTournament
      });

    } catch (e) {
      notify(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageTitle
        eyebrow="FRANCHISE CONTROL"
        title="Teams & purses."
        sub="Create franchises and manage their auction budgets."
        action={
          <button
            className="btn btn-primary"
            disabled={!tournaments.length}
            onClick={() => {
              setForm(prev => ({
                ...prev,
                tournamentId: selectedTournament
              }));
              setShow(true);
            }}
          >
            <Plus size={17} /> Add team
          </button>
        }
      />

      <div className="panel panel-padding">
        <Field label="Select tournament">
          <select
            value={selectedTournament}
            onChange={e => {
              setSelectedTournament(e.target.value);
              setForm(prev => ({
                ...prev,
                tournamentId: e.target.value
              }));
            }}
          >
            <option value="">Select tournament</option>
            {tournaments.map(t => (
              <option key={t.id} value={t.id}>
                {t.name} — {t.season}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="team-grid">
        {rows.map((team, i) => {
          const total = Number(team.purse_total || 0);
          const spent = Number(team.purse_spent || 0);
          const remaining = Number(
            team.purse_remaining ?? total - spent
          );
          const percentage = total > 0
            ? Math.min(100, Math.max(0, spent / total * 100))
            : 0;

          return (
            <div className="panel franchise-card" key={team.id}>
              <div className="franchise-head">
                <div className={`team-crest tone-${i % 4}`}>
                  {team.short_code}
                </div>
                <StatusTag status="ACTIVE" />
              </div>

              <h3>{team.name}</h3>

              <span className="purse-label">AVAILABLE PURSE</span>
              <div className="purse-value">{money(remaining)}</div>

              <div className="purse-bar">
                <span style={{ width: `${percentage}%` }} />
              </div>

              <div className="purse-foot">
                <span>Spent {money(spent)}</span>
                <b>{team.squad_size || 0} players</b>
              </div>
            </div>
          );
        })}
      </div>

      {!tournaments.length && (
        <EmptyState>Create a tournament before adding teams.</EmptyState>
      )}

      {tournaments.length > 0 && rows.length === 0 && (
        <EmptyState>No teams registered in this tournament.</EmptyState>
      )}

      {show && (
        <Modal
          title="Create a franchise"
          close={() => !saving && setShow(false)}
        >
          <form onSubmit={save}>
            <Field label="Tournament">
              <select
                required
                value={form.tournamentId}
                onChange={e =>
                  setForm({ ...form, tournamentId: e.target.value })
                }
              >
                <option value="">Select tournament</option>
                {tournaments.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </Field>

            <Field label="Team name">
              <input
                required
                value={form.name}
                onChange={e =>
                  setForm({ ...form, name: e.target.value })
                }
                placeholder="Mumbai Mavericks"
              />
            </Field>

            <Field label="Short code">
              <input
                required
                minLength="2"
                maxLength="8"
                value={form.shortCode}
                onChange={e =>
                  setForm({
                    ...form,
                    shortCode: e.target.value.toUpperCase()
                  })
                }
                placeholder="MM"
              />
            </Field>

            <Field label="Total purse (₹)">
              <input
                type="number"
                min="1"
                required
                value={form.purseTotal}
                onChange={e =>
                  setForm({ ...form, purseTotal: e.target.value })
                }
              />
            </Field>

            <button
              className="btn btn-primary full"
              disabled={saving}
            >
              {saving ? 'Creating...' : 'Create team'}
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}

// --------------------------------------------------
// AUCTION MANAGEMENT
// Requires GET /auctions and POST /auctions backend routes
// --------------------------------------------------

function Auctions({ notify }) {
  const [rows, setRows] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [selectedTournament, setSelectedTournament] = useState('');
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    tournamentId: '',
    name: 'Main Auction',
    bidIncrement: 10000
  });

  const navigate = useNavigate();

  const load = useCallback(async () => {
    try {
      const data = await api(
        selectedTournament
          ? `/auctions?tournamentId=${selectedTournament}`
          : '/auctions'
      );
      setRows(data);
    } catch (e) {
      notify(e.message);
    }
  }, [notify, selectedTournament]);

  useEffect(() => {
    async function init() {
      try {
        const data = await api('/tournaments');
        setTournaments(data);

        if (data.length) {
          setSelectedTournament(String(data[0].id));
          setForm(prev => ({
            ...prev,
            tournamentId: String(data[0].id)
          }));
        }
      } catch (e) {
        notify(e.message);
      }
    }

    init();
  }, []);

  useEffect(() => {
    if (selectedTournament) load();
    else setRows([]);
  }, [selectedTournament, load]);

  async function createAuction(e) {
    e.preventDefault();

    if (saving) return;

    try {
      setSaving(true);

      const result = await api('/auctions', {
        method: 'POST',
        body: JSON.stringify({
          tournamentId: Number(form.tournamentId),
          name: form.name,
          bidIncrement: Number(form.bidIncrement)
        })
      });

      notify('Auction created successfully');
      setShow(false);
      await load();

      if (result.id) {
        navigate(`/auction/${result.id}`);
      }

    } catch (e) {
      notify(e.message);
    } finally {
      setSaving(false);
    }
  }

  function openRoom(id) {
    window.open(`/auction/${id}`, '_blank', 'noopener,noreferrer');
  }

  return (
    <>
      <PageTitle
        eyebrow="AUCTION OPERATIONS"
        title="Auction control."
        sub="Create an auction and launch its live auction room."
        action={
          <button
            className="btn btn-primary"
            disabled={!tournaments.length}
            onClick={() => setShow(true)}
          >
            <Plus size={17} /> Create auction
          </button>
        }
      />

      <div className="panel panel-padding">
        <Field label="Tournament">
          <select
            value={selectedTournament}
            onChange={e => setSelectedTournament(e.target.value)}
          >
            <option value="">Select tournament</option>
            {tournaments.map(t => (
              <option key={t.id} value={t.id}>
                {t.name} — {t.season}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="panel">
        {rows.length === 0 ? (
          <EmptyState>
            No auctions found. Create an auction for this tournament.
          </EmptyState>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>AUCTION</th>
                  <th>TOURNAMENT</th>
                  <th>STATUS</th>
                  <th>AUCTION ID</th>
                  <th>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(a => (
                  <tr key={a.id}>
                    <td><b>{a.name || `Auction #${a.id}`}</b></td>
                    <td>{a.tournament_name || a.tournament_id}</td>
                    <td><StatusTag status={a.status} /></td>
                    <td>#{a.id}</td>
                    <td>
                      <button
                        className="btn btn-outline btn-small"
                        onClick={() => openRoom(a.id)}
                      >
                        <ExternalLink size={15} /> Open room
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {show && (
        <Modal
          title="Create auction"
          close={() => !saving && setShow(false)}
        >
          <form onSubmit={createAuction}>
            <Field label="Tournament">
              <select
                required
                value={form.tournamentId}
                onChange={e =>
                  setForm({ ...form, tournamentId: e.target.value })
                }
              >
                <option value="">Select tournament</option>
                {tournaments.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </Field>

            <Field label="Auction name">
              <input
                required
                value={form.name}
                onChange={e =>
                  setForm({ ...form, name: e.target.value })
                }
              />
            </Field>

            <Field label="Bid increment (₹)">
              <input
                type="number"
                min="1"
                required
                value={form.bidIncrement}
                onChange={e =>
                  setForm({ ...form, bidIncrement: e.target.value })
                }
              />
            </Field>

            <button
              className="btn btn-primary full"
              disabled={saving}
            >
              {saving ? 'Creating...' : 'Create auction'}
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}

// --------------------------------------------------
// LIVE AUCTION ROOM
// --------------------------------------------------

function AuctionRoom({ user, notify }) {
  const { auctionId } = useParams();

  const [auction, setAuction] = useState(null);
  const [player, setPlayer] = useState(null);
  const [bids, setBids] = useState([]);
  const [teams, setTeams] = useState([]);
  const [selectedTeam, setSelectedTeam] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api(`/auctions/${auctionId}`);

      setAuction(data.auction);
      setPlayer(data.player);
      setBids(data.bids || []);

      const teamData = await api(
        `/teams?tournamentId=${data.auction.tournament_id}`
      );

      setTeams(teamData);

      if (teamData.length && !selectedTeam) {
        setSelectedTeam(String(teamData[0].id));
      }

    } catch (e) {
      notify(e.message);
    } finally {
      setLoading(false);
    }
  }, [auctionId, notify]);

  useEffect(() => {
    load();
  }, [load]);

  // Join live auction socket room
  useEffect(() => {
    const authToken = token();

    if (!authToken) return;

    const socket = io(SOCKET_URL, {
      auth: { token: authToken },
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      socket.emit('auction:join', { auctionId: Number(auctionId) });
    });

    socket.on('auction:bid', payload => {
      setBids(prev => [payload, ...prev]);
    });

    socket.on('auction:state', () => {
      load();
    });

    socket.on('connect_error', error => {
      console.error('Auction socket error:', error.message);
    });

    return () => socket.disconnect();
  }, [auctionId, load]);

  const latestBid = bids[0];

  async function startAuction() {
    try {
      setBusy(true);

      await api(`/auctions/${auctionId}/start`, {
        method: 'POST'
      });

      notify('Auction started');
      await load();

    } catch (e) {
      notify(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function placeBid(e) {
    e.preventDefault();

    if (busy) return;

    try {
      setBusy(true);

      await api(`/auctions/${auctionId}/bid`, {
        method: 'POST',
        body: JSON.stringify({
          teamId: Number(selectedTeam),
          amount: Number(amount)
        })
      });

      setAmount('');
      await load();

    } catch (e) {
      notify(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function closePlayer(result) {
    if (busy) return;

    const confirmed = window.confirm(
      `Are you sure you want to mark this player ${result}?`
    );

    if (!confirmed) return;

    try {
      setBusy(true);

      await api(`/auctions/${auctionId}/close-player`, {
        method: 'POST',
        body: JSON.stringify({ result })
      });

      notify(`Player marked ${result}`);
      await load();

    } catch (e) {
      notify(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Loading text="Loading auction room..." />;

  if (!auction) {
    return <EmptyState>Auction could not be found.</EmptyState>;
  }

  const isAdmin = ['SUPER_ADMIN', 'ORGANIZER'].includes(user?.role);

  const minimumBid = latestBid
    ? Number(latestBid.amount) + Number(auction.bid_increment || 0)
    : Number(player?.base_price || 0);

  return (
    <div className="auction-room">
      <PageTitle
        eyebrow="LIVE AUCTION CONTROL"
        title={auction.tournament_name || 'Auction room'}
        sub={`Auction #${auction.id} • ${auction.status}`}
        action={
          <button
            className="btn btn-outline"
            onClick={load}
          >
            <RefreshCw size={16} /> Refresh
          </button>
        }
      />

      <div className="auction-status">
        <Radio size={17} />
        <b>{auction.status}</b>
        <span>{player ? 'Player on auction' : 'No active player'}</span>
      </div>

      {player ? (
        <div className="auction-player-card">
          <div className="auction-player-info">
            <span className="eyebrow">CURRENT PLAYER</span>
            <h2>{player.full_name}</h2>
            <p>
              {player.city || 'City not specified'} •{' '}
              {(player.role || '').replaceAll('_', ' ')}
            </p>

            <div className="base-price">
              Base price
              <strong>{money(player.base_price)}</strong>
            </div>
          </div>

          <div className="auction-current-bid">
            <span>CURRENT BID</span>
            <strong>
              {latestBid ? money(latestBid.amount) : money(player.base_price)}
            </strong>
            <small>
              {latestBid
                ? latestBid.team_name || 'Latest bid'
                : 'Waiting for first bid'}
            </small>
          </div>
        </div>
      ) : (
        <div className="panel">
          <EmptyState>
            {auction.status === 'COMPLETED'
              ? 'This auction has been completed.'
              : 'There is no active player in the auction room.'}
          </EmptyState>
        </div>
      )}

      {isAdmin && auction.status !== 'COMPLETED' && !player && (
        <div className="panel panel-padding">
          <h3>Start auction</h3>
          <p>Start the auction to call the next available player.</p>
          <button
            className="btn btn-primary"
            onClick={startAuction}
            disabled={busy}
          >
            <Play size={16} /> Start auction
          </button>
        </div>
      )}

      {player && auction.status === 'LIVE' && (
        <>
          <div className="auction-controls">
            <div className="panel">
              <h3>Place a bid</h3>
              <form onSubmit={placeBid}>
                <Field label="Select team">
                  <select
                    required
                    value={selectedTeam}
                    onChange={e => setSelectedTeam(e.target.value)}
                  >
                    <option value="">Select team</option>
                    {teams.map(t => (
                      <option key={t.id} value={t.id}>
                        {t.name} — {money(t.purse_remaining)}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label={`Minimum bid: ${money(minimumBid)}`}>
                  <input
                    type="number"
                    min={minimumBid}
                    step={auction.bid_increment || 1}
                    required
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    placeholder={String(minimumBid)}
                  />
                </Field>

                <button
                  className="btn btn-primary full"
                  disabled={busy || !selectedTeam}
                >
                  Submit bid
                </button>
              </form>
            </div>

            {isAdmin && (
              <div className="panel">
                <h3>Administrator controls</h3>
                <p>Close the current player and call the next player.</p>

                <button
                  className="btn btn-primary full"
                  disabled={busy || !latestBid}
                  onClick={() => closePlayer('SOLD')}
                >
                  <CheckCircle size={16} /> Mark SOLD
                </button>

                <button
                  className="btn btn-outline full"
                  disabled={busy}
                  onClick={() => closePlayer('UNSOLD')}
                >
                  Mark UNSOLD
                </button>
              </div>
            )}
          </div>

          <div className="panel">
            <div className="table-toolbar">
              <div>
                <h3>Recent bids</h3>
                <p>Live bidding activity for this player.</p>
              </div>
            </div>

            {bids.length === 0 ? (
              <EmptyState>No bids have been placed yet.</EmptyState>
            ) : (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>TEAM</th>
                      <th>BIDDER</th>
                      <th>AMOUNT</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bids.map(b => (
                      <tr key={b.id}>
                        <td><b>{b.team_name || 'Team'}</b></td>
                        <td>{b.bidder_name || b.bidder || '—'}</td>
                        <td className="price">{money(b.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      <div className="auction-room-footer">
        <Link to="/auctions">← Back to auction control</Link>
        <span>BoundaryX Live Auction</span>
      </div>
    </div>
  );
}

// --------------------------------------------------
// PLAYER REGISTRATION PAGE
// --------------------------------------------------

function RegistrationPage({ notify }) {
  return (
    <div className="content-area">
      <PageTitle
        eyebrow="PLAYER REGISTRATION"
        title="Registration portal."
        sub="Register players for your selected tournament."
      />
      <Players notify={notify} />
    </div>
  );
}

// --------------------------------------------------
// MAIN APP
// --------------------------------------------------

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [notice, setNotice] = useState({
    message: '',
    type: ''
  });

  const navigate = useNavigate();

  const notify = useCallback(message => {
    setNotice({
      message: String(message || 'Something went wrong'),
      type: 'error'
    });

    window.setTimeout(() => {
      setNotice({ message: '', type: '' });
    }, 3500);
  }, []);

  // Verify saved login on page refresh
  useEffect(() => {
    let active = true;

    async function verify() {
      if (!token()) {
        if (active) {
          setUser(null);
          setChecking(false);
        }
        return;
      }

      try {
        const result = await api('/auth/me');

        if (active) {
          setUser(result.user);
        }
      } catch {
        localStorage.removeItem(API_TOKEN_KEY);

        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    }

    verify();

    return () => {
      active = false;
    };
  }, []);

  function logout() {
    localStorage.removeItem(API_TOKEN_KEY);
    setUser(null);
    navigate('/');
  }

  if (checking) {
    return <Loading text="Checking your BoundaryX session..." />;
  }

  if (!user) {
    return (
      <Login
        onLogin={setUser}
        notify={notify}
      />
    );
  }

  return (
    <AppShell
      user={user}
      onLogout={logout}
      notify={notice}
    >
      <Routes>
        <Route
          path="/"
          element={<Dashboard notify={notify} />}
        />

        <Route
          path="/tournaments"
          element={<Tournaments notify={notify} />}
        />

        <Route
          path="/players"
          element={<Players notify={notify} />}
        />

        <Route
          path="/teams"
          element={<Teams notify={notify} />}
        />

        <Route
          path="/auctions"
          element={<Auctions notify={notify} />}
        />

        <Route
          path="/auction/:auctionId"
          element={<AuctionRoom user={user} notify={notify} />}
        />

        <Route
          path="/register"
          element={<RegistrationPage notify={notify} />}
        />

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </AppShell>
  );
}
