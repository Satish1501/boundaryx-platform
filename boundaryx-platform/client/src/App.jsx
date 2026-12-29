
function Players({ notify }) {
  const [rows, setRows] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [selectedTournament, setSelectedTournament] = useState('');
  const [q, setQ] = useState('');
  const [show, setShow] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    city: 'Mumbai',
    role: 'BATTER',
    basePrice: 20000,
    tournamentId: ''
  });

  // Load tournaments
  useEffect(() => {
    api('/tournaments')
      .then(data => {
        setTournaments(data);

        if (data.length > 0) {
          setSelectedTournament(String(data[0].id));
          setForm(prev => ({
            ...prev,
            tournamentId: String(data[0].id)
          }));
        }
      })
      .catch(e => notify(e.message));
  }, []);

  // Load players for selected tournament
  useEffect(() => {
    if (!selectedTournament) {
      setRows([]);
      return;
    }

    api(`/players?tournamentId=${selectedTournament}`)
      .then(setRows)
      .catch(e => notify(e.message));
  }, [selectedTournament]);

  // Register player
  async function save(e) {
    e.preventDefault();

    if (!form.tournamentId) {
      notify('Please select a tournament');
      return;
    }

    try {
      await api('/players', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          tournamentId: Number(form.tournamentId),
          basePrice: Number(form.basePrice)
        })
      });

      notify('Player registered successfully');
      setShow(false);

      const updated = await api(
        `/players?tournamentId=${form.tournamentId}`
      );

      if (String(form.tournamentId) === selectedTournament) {
        setRows(updated);
      }

      setForm(prev => ({
        ...prev,
        fullName: '',
        city: 'Mumbai',
        role: 'BATTER',
        basePrice: 20000
      }));

    } catch (e) {
      notify(e.message);
    }
  }

  const filtered = rows.filter(p =>
    p.full_name.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <>
      <PageTitle
        eyebrow="SQUAD DATABASE"
        title="Player management."
        sub="Build your player pool and prepare every talent for auction."
        action={
          <button
            className="btn btn-primary"
            onClick={() => {
              setForm(prev => ({
                ...prev,
                tournamentId: selectedTournament
              }));
              setShow(true);
            }}
            disabled={!tournaments.length}
          >
            <Plus size={17} /> Register player
          </button>
        }
      />

      <div className="panel">
        <div className="table-toolbar">
          <div>
            <h3>
              Registered players{' '}
              <span className="count">{rows.length}</span>
            </h3>
            <p>Select a tournament to view its player registrations.</p>
          </div>

          <div className="search-box">
            <Search size={17} />
            <input
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder="Search player name"
            />
          </div>
        </div>

        <div style={{ padding: '16px' }}>
          <label>Tournament</label>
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
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>PLAYER</th>
                <th>PLAYING ROLE</th>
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
                        {p.full_name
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

                  <td>{p.role.replace('_', ' ')}</td>
                  <td className="price">{money(p.base_price)}</td>
                  <td>
                    <span className={`tag ${p.status === 'SOLD' ? 'tag-green' : ''}`}>
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!tournaments.length && (
            <div className="empty">
              Create your first tournament before registering players.
            </div>
          )}

          {tournaments.length > 0 && !filtered.length && (
            <div className="empty">
              No players found in this tournament.
            </div>
          )}
        </div>
      </div>

      {show && (
        <Modal
          title="Register a player"
          close={() => setShow(false)}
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

            <button className="btn btn-primary full">
              Save player
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}
