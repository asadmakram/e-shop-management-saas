import { useEffect, useState } from 'react';
import api from '../../services/api';

type User = {
  id: string;
  name: string;
  email: string;
  role: string;
};

type Shift = {
  id: string;
  userId: string;
  status: 'ASSIGNED' | 'OPEN' | 'CLOSED';
  assignedAt: string;
  startAt?: string | null;
  endAt?: string | null;
  openingCash?: number | null;
  openingQuantity?: number | null;
  closingCash?: number | null;
  closingQuantity?: number | null;
  notes?: string | null;
  user?: User;
};

function ShiftsPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [shiftUserId, setShiftUserId] = useState('');
  const [notes, setNotes] = useState('');
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [error, setError] = useState('');

  const loadData = async () => {
    const [usersResponse, shiftsResponse] = await Promise.all([api.get('/users'), api.get('/shifts')]);
    setUsers(usersResponse.data.filter((user: User) => user.role === 'pos_user'));
    setShifts(shiftsResponse.data);
  };

  useEffect(() => {
    loadData().catch(console.error);
  }, []);

  const handleAssign = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (!shiftUserId) {
      setError('Select a POS user to assign.');
      return;
    }

    try {
      await api.post('/shifts/assign', { userId: shiftUserId, notes });
      setShiftUserId('');
      setNotes('');
      await loadData();
    } catch (err) {
      setError('Unable to assign shift.');
    }
  };

  return (
    <div className="space-y-6">
      <header className="rounded-3xl bg-white p-6 shadow-sm">
        <h2 className="text-2xl font-semibold">Manage POS Shifts</h2>
        <p className="mt-2 text-slate-600">Assign shifts to POS users and track open workflows.</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.4fr,2fr]">
        <form onSubmit={handleAssign} className="rounded-3xl bg-white p-6 shadow-sm space-y-4">
          <h3 className="text-xl font-semibold">Assign Shift</h3>
          <label className="block text-sm font-medium">POS User</label>
          <select
            value={shiftUserId}
            onChange={(event) => setShiftUserId(event.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
            required
          >
            <option value="">Choose a user</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name} — {user.email}
              </option>
            ))}
          </select>

          <label className="block text-sm font-medium">Notes</label>
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            className="mt-2 w-full rounded-2xl border border-slate-300 px-4 py-3"
            rows={4}
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button className="w-full rounded-xl bg-slate-900 px-4 py-3 text-white hover:bg-slate-700" type="submit">
            Create Assigned Shift
          </button>
        </form>

        <div className="rounded-3xl bg-white p-6 shadow-sm">
          <h3 className="text-xl font-semibold">Shift Log</h3>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-left text-sm text-slate-700">
              <thead>
                <tr>
                  <th className="px-4 py-3">POS User</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Assigned</th>
                  <th className="px-4 py-3">Notes</th>
                </tr>
              </thead>
              <tbody>
                {shifts.map((shift) => (
                  <tr key={shift.id} className="border-t border-slate-200">
                    <td className="px-4 py-3">{shift.user?.name ?? 'Unknown'}</td>
                    <td className="px-4 py-3 capitalize">{shift.status.toLowerCase()}</td>
                    <td className="px-4 py-3">{new Date(shift.assignedAt).toLocaleString()}</td>
                    <td className="px-4 py-3">{shift.notes ?? '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ShiftsPage;
