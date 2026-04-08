import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

function AdminLayout() {
  const { user, logout } = useAuth();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `block rounded-2xl px-4 py-3 transition ${isActive ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'}`;

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="border-b bg-white px-6 py-4 shadow-sm">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-xl font-semibold">Admin Workspace</h1>
            <p className="text-sm text-slate-600">{user?.name} — {user?.email}</p>
          </div>
          <button
            onClick={logout}
            className="w-full rounded-xl bg-slate-900 px-4 py-2 text-sm text-white hover:bg-slate-700 md:w-auto"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-8 lg:flex-row">
        <aside className="w-full max-w-xs rounded-3xl bg-white p-6 shadow-sm">
          <nav className="space-y-3">
            <NavLink className={linkClass} to="/admin">
              Dashboard
            </NavLink>
            <NavLink className={linkClass} to="/admin/users">
              Users
            </NavLink>
            <NavLink className={linkClass} to="/admin/products">
              Products
            </NavLink>
            <NavLink className={linkClass} to="/admin/shifts">
              Shifts
            </NavLink>
          </nav>
        </aside>

        <section className="flex-1">
          <Outlet />
        </section>
      </main>
    </div>
  );
}

export default AdminLayout;
