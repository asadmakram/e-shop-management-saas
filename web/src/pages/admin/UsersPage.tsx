import { useEffect, useState } from 'react';
import api from '../../services/api';

type UserRole = 'admin' | 'pos_user' | 'user';

type User = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
};

function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('user');
  const [error, setError] = useState('');

  const loadUsers = async () => {
    const response = await api.get('/users');
    setUsers(response.data);
  };

  useEffect(() => {
    loadUsers().catch(console.error);
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    try {
      const response = await api.post('/users', { name, email, password, role });
      setUsers((current) => [...current, response.data]);
      setName('');
      setEmail('');
      setPassword('');
      setRole('user');
    } catch (err) {
      setError('Failed to create user. Check the values and try again.');
    }
  };

  return (
    <div className="space-y-6">
      <header className="rounded-3xl bg-white p-6 shadow-sm">
        <h2 className="text-2xl font-semibold">Manage Business Users</h2>
        <p className="mt-2 text-slate-600">Create users and assign roles for your shop team.</p>
      </header>

      <section className="grid gap-6 lg:grid-cols-[1.4fr,2fr]">
        <form onSubmit={handleSubmit} className="rounded-3xl bg-white p-6 shadow-sm space-y-4">
          <h3 className="text-xl font-semibold">New User</h3>
          <div>
            <label className="block text-sm font-medium">Name</label>
            <input
              name="name"
              placeholder="Name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Email</label>
            <input
              name="email"
              placeholder="Email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              type="email"
              className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Password</label>
            <input
              name="password"
              placeholder="Password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Role</label>
            <select
              name="role"
              value={role}
              onChange={(event) => setRole(event.target.value as UserRole)}
              className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
            >
              <option value="user">User</option>
              <option value="pos_user">POS User</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button className="w-full rounded-xl bg-sky-600 px-4 py-3 text-white hover:bg-sky-700" type="submit">
            Create User
          </button>
        </form>

        <div className="rounded-3xl bg-white p-6 shadow-sm">
          <h3 className="text-xl font-semibold">User List</h3>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-left text-sm text-slate-700">
              <thead>
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Active</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-t border-slate-200">
                    <td className="px-4 py-3">{user.name}</td>
                    <td className="px-4 py-3">{user.email}</td>
                    <td className="px-4 py-3 capitalize">{user.role.replace('_', ' ')}</td>
                    <td className="px-4 py-3">{user.active ? 'Yes' : 'No'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

export default UsersPage;
