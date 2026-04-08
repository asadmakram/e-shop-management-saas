function AdminDashboard() {
  return (
    <div className="min-h-screen p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="rounded-3xl bg-white p-6 shadow-sm">
          <h1 className="text-3xl font-semibold">Admin Dashboard</h1>
          <p className="mt-2 text-slate-600">Manage users, products, inventory, and assign shifts.</p>
        </header>

        <section className="grid gap-6 md:grid-cols-2">
          <article className="rounded-3xl bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">Users</h2>
            <p className="mt-2 text-slate-600">Create and manage business users with roles.</p>
          </article>
          <article className="rounded-3xl bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">Products</h2>
            <p className="mt-2 text-slate-600">Create products, set units, price, and manage inventory.</p>
          </article>
          <article className="rounded-3xl bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">Inventory Top-up</h2>
            <p className="mt-2 text-slate-600">Top up product stock and record inventory adjustments.</p>
          </article>
          <article className="rounded-3xl bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">POS Shifts</h2>
            <p className="mt-2 text-slate-600">Assign shifts to POS users and monitor open/closed sessions.</p>
          </article>
        </section>
      </div>
    </div>
  );
}

export default AdminDashboard;
