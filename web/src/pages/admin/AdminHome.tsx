import { useEffect, useState } from 'react';
import api from '../../services/api';

function AdminHome() {
  const [userCount, setUserCount] = useState(0);
  const [productCount, setProductCount] = useState(0);
  const [shiftCount, setShiftCount] = useState(0);
  const [openShiftCount, setOpenShiftCount] = useState(0);

  useEffect(() => {
    const loadCounts = async () => {
      const [users, products, shifts] = await Promise.all([
        api.get('/users'),
        api.get('/products'),
        api.get('/shifts'),
      ]);

      setUserCount(users.data.length);
      setProductCount(products.data.length);
      setShiftCount(shifts.data.length);
      setOpenShiftCount(shifts.data.filter((shift: any) => shift.status === 'OPEN').length);
    };

    loadCounts().catch(console.error);
  }, []);

  return (
    <div className="space-y-6">
      <header className="rounded-3xl bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-3xl font-semibold">Admin Dashboard</h1>
            <p className="mt-2 text-slate-600">Monitor users, products, and POS shift assignments for your business.</p>
          </div>
          <div className="rounded-3xl bg-slate-100 px-4 py-3 text-slate-700 shadow-sm">
            <p className="text-sm uppercase tracking-wide text-slate-500">Open shifts</p>
            <p className="mt-1 text-2xl font-semibold">{openShiftCount}</p>
          </div>
        </div>
      </header>

      <section className="grid gap-6 md:grid-cols-3">
        <article className="rounded-3xl bg-white p-6 shadow-sm">
          <p className="text-sm uppercase tracking-wide text-slate-500">Business Users</p>
          <p className="mt-3 text-4xl font-semibold">{userCount}</p>
        </article>
        <article className="rounded-3xl bg-white p-6 shadow-sm">
          <p className="text-sm uppercase tracking-wide text-slate-500">Products</p>
          <p className="mt-3 text-4xl font-semibold">{productCount}</p>
        </article>
        <article className="rounded-3xl bg-white p-6 shadow-sm">
          <p className="text-sm uppercase tracking-wide text-slate-500">Shifts</p>
          <p className="mt-3 text-4xl font-semibold">{shiftCount}</p>
        </article>
      </section>
    </div>
  );
}

export default AdminHome;
