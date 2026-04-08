import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

type ShiftStatus = 'ASSIGNED' | 'OPEN' | 'CLOSED';

type Shift = {
  id: string;
  status: ShiftStatus;
  assignedAt: string;
  startAt?: string | null;
  endAt?: string | null;
  openingCash?: number | null;
  openingQuantity?: number | null;
  closingCash?: number | null;
  closingQuantity?: number | null;
  notes?: string | null;
};

type Product = {
  id: string;
  name: string;
  barcode?: string | null;
  unitType: string;
  price: number;
  stock: number;
  quantityPresets?: number[];
  moneyPresets?: number[];
};

type Sale = {
  id: string;
  product: Product;
  quantity: number;
  total: number;
  createdAt: string;
};

type CartItem = {
  product: Product;
  quantity: number;
};

type HeldOrder = {
  id: string;
  name: string;
  createdAt: string;
  items: { productId: string; quantity: number }[];
};

function PosDashboard() {
  const { logout, user } = useAuth();
  const currency = user?.currency ?? 'PKR';
  const currencySymbol = currency === 'USD' ? '$' : 'PKR';
  const formatMoney = (value: number) => (currency === 'USD' ? `$${value.toFixed(2)}` : `PKR ${value.toFixed(2)}`);
  const [assignedShifts, setAssignedShifts] = useState<Shift[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [heldOrders, setHeldOrders] = useState<HeldOrder[]>([]);
  const [openingCash, setOpeningCash] = useState('');
  const [openingQuantity, setOpeningQuantity] = useState('');
  const [assignedNotes, setAssignedNotes] = useState('');
  const [closingCash, setClosingCash] = useState('');
  const [closingQuantity, setClosingQuantity] = useState('');
  const [closeNotes, setCloseNotes] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [saleQuantities, setSaleQuantities] = useState<Record<string, string>>({});
  const [saleAmounts, setSaleAmounts] = useState<Record<string, string>>({});
  const [saleModes, setSaleModes] = useState<Record<string, 'quantity' | 'amount'>>({});
  const [recentProductIds, setRecentProductIds] = useState<string[]>([]);
  const [receivedAmount, setReceivedAmount] = useState('');
  const [message, setMessage] = useState('');

  const fetchAll = async () => {
    const [assignedResponse, shiftsResponse, productsResponse] = await Promise.all([
      api.get('/shifts/assigned'),
      api.get('/shifts'),
      api.get('/products'),
    ]);

    setAssignedShifts(assignedResponse.data);
    setShifts(shiftsResponse.data);
    setProducts(productsResponse.data);

    const openShift = shiftsResponse.data.find((shift: Shift) => shift.status === 'OPEN');
    if (openShift) {
      const salesResponse = await api.get(`/sales/shift/${openShift.id}`);
      setSales(salesResponse.data);
    } else {
      setSales([]);
    }
  };

  useEffect(() => {
    fetchAll().catch(console.error);
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('posRecentProducts');
      if (saved) {
        const parsed = JSON.parse(saved) as string[];
        setRecentProductIds(Array.isArray(parsed) ? parsed : []);
      }
    } catch {
      setRecentProductIds([]);
    }

    try {
      const savedHeld = localStorage.getItem('posHeldOrders');
      if (savedHeld) {
        const parsed = JSON.parse(savedHeld) as HeldOrder[];
        setHeldOrders(Array.isArray(parsed) ? parsed : []);
      }
    } catch {
      setHeldOrders([]);
    }
  }, []);

  const openShift = shifts.find((shift) => shift.status === 'OPEN');
  const assignedShift = assignedShifts[0];
  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (product.barcode ?? '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const recentProducts = recentProductIds
    .map((id) => products.find((product) => product.id === id))
    .filter((product): product is Product => Boolean(product));

  const handleStartShift = async (event?: React.FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    setMessage('');

    const payload = {
      openingCash: Number(openingCash),
      openingQuantity: Number(openingQuantity),
      notes: assignedNotes,
    };

    if (assignedShift) {
      await api.post(`/shifts/${assignedShift.id}/start`, payload);
      setMessage('Assigned shift started successfully.');
    } else {
      await api.post('/shifts/start', payload);
      setMessage('Shift started successfully.');
    }

    setOpeningCash('');
    setOpeningQuantity('');
    setAssignedNotes('');
    await fetchAll();
  };

  const handleClose = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage('');

    if (!openShift) {
      setMessage('No open shift available to close.');
      return;
    }

    await api.post(`/shifts/${openShift.id}/end`, {
      closingCash: Number(closingCash),
      closingQuantity: Number(closingQuantity),
      notes: closeNotes,
    });

    setClosingCash('');
    setClosingQuantity('');
    setCloseNotes('');
    setMessage('Shift closed successfully.');
    await fetchAll();
  };

  const addToCart = (product: Product, mode: 'quantity' | 'amount', value: number) => {
    if (!value || value <= 0) {
      setMessage(mode === 'amount' ? `Enter a valid ${currencySymbol} amount.` : 'Enter a valid sale quantity.');
      return;
    }

    let quantity = value;
    if (product.unitType === 'LITERS' && mode === 'amount') {
      quantity = Number((value / product.price).toFixed(3));
      if (!quantity || quantity <= 0) {
        setMessage(`Enter a valid ${currencySymbol} amount for this product.`);
        return;
      }
    }

    if (quantity > product.stock) {
      setMessage('Not enough stock available for that quantity.');
      return;
    }

    setCartItems((current) => {
      const existingIndex = current.findIndex((item) => item.product.id === product.id);
      if (existingIndex >= 0) {
        const next = [...current];
        next[existingIndex] = {
          ...next[existingIndex],
          quantity: Number((next[existingIndex].quantity + quantity).toFixed(3)),
        };
        return next;
      }

      return [...current, { product, quantity }];
    });

    setSaleQuantities((current) => ({ ...current, [product.id]: '' }));
    setSaleAmounts((current) => ({ ...current, [product.id]: '' }));
    addRecentProduct(product.id);
    setMessage(`${product.name} added to cart.`);
  };

  const saveRecentProducts = (ids: string[]) => {
    try {
      localStorage.setItem('posRecentProducts', JSON.stringify(ids));
    } catch {
      // ignore storage errors
    }
  };

  const saveHeldOrders = (orders: HeldOrder[]) => {
    try {
      localStorage.setItem('posHeldOrders', JSON.stringify(orders));
    } catch {
      // ignore storage errors
    }
  };

  const addRecentProduct = (productId: string) => {
    setRecentProductIds((current) => {
      const next = [productId, ...current.filter((id) => id !== productId)].slice(0, 5);
      saveRecentProducts(next);
      return next;
    });
  };

  const updateCartItem = (productId: string, quantity: number) => {
    setCartItems((current) =>
      current
        .map((item) => (item.product.id === productId ? { ...item, quantity } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const removeCartItem = (productId: string) => {
    setCartItems((current) => current.filter((item) => item.product.id !== productId));
  };

  const handleHoldOrder = () => {
    if (cartItems.length === 0) {
      setMessage('Add items to the cart before holding the order.');
      return;
    }

    const order: HeldOrder = {
      id: `${Date.now()}`,
      name: `Held Order ${heldOrders.length + 1}`,
      createdAt: new Date().toISOString(),
      items: cartItems.map((item) => ({ productId: item.product.id, quantity: item.quantity })),
    };

    const next = [order, ...heldOrders].slice(0, 5);
    setHeldOrders(next);
    saveHeldOrders(next);
    setCartItems([]);
    setReceivedAmount('');
    setMessage('Order held. You can restore it later.');
  };

  const handleRestoreOrder = (orderId: string) => {
    const order = heldOrders.find((held) => held.id === orderId);
    if (!order) {
      setMessage('Held order not found.');
      return;
    }

    const restoredItems: CartItem[] = order.items
      .map((item) => {
        const product = products.find((product) => product.id === item.productId);
        if (!product) return null;
        return {
          product,
          quantity: Math.min(item.quantity, product.stock),
        };
      })
      .filter((item): item is CartItem => Boolean(item));

    const nextHeldOrders = heldOrders.filter((held) => held.id !== orderId);
    setCartItems(restoredItems);
    setHeldOrders(nextHeldOrders);
    saveHeldOrders(nextHeldOrders);
    setMessage('Held order restored.');
  };

  const handleClearCart = () => {
    setCartItems([]);
    setReceivedAmount('');
    setMessage('Cart cleared.');
  };

  const handlePay = async () => {
    if (cartItems.length === 0) {
      setMessage('Add items to the cart before paying.');
      return;
    }

    if (!openShift) {
      setMessage('Start an open shift before completing the order.');
      return;
    }

    try {
      for (const item of cartItems) {
        await api.post('/sales', { productId: item.product.id, quantity: item.quantity });
      }
      await fetchAll();
      setCartItems([]);
      setReceivedAmount('');
      setMessage('Order placed successfully.');
    } catch (error: any) {
      setMessage(error?.response?.data?.message || 'Failed to place order.');
    }
  };

  const handleQuickSell = (product: Product) => {
    addToCart(product, 'quantity', 1);
  };

  const cartSubtotal = cartItems.reduce((sum, item) => sum + item.quantity * item.product.price, 0);
  const cartTax = Number((cartSubtotal * 0.05).toFixed(2));
  const cartTotal = Number((cartSubtotal + cartTax).toFixed(2));
  const changeDue = receivedAmount ? Number(receivedAmount) - cartTotal : 0;

  return (
    <div className="min-h-screen bg-slate-900 p-4 text-slate-900">
      <div className="mx-auto flex min-h-screen max-w-[1600px] flex-col gap-4">
        <header className="flex flex-col gap-4 rounded-[2rem] bg-slate-800 p-5 text-white shadow-2xl ring-1 ring-white/10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-sm uppercase tracking-[0.3em] text-emerald-300">mPOS</div>
            <h1 className="mt-2 text-3xl font-semibold">Mobile POS</h1>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-3">
            <div className="flex w-full max-w-2xl items-center gap-3 rounded-3xl bg-slate-700 p-3 shadow-inner">
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Scan Item"
                className="w-full rounded-3xl border border-slate-600 bg-slate-800 px-4 py-3 text-white placeholder:text-slate-400 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
              />
              <button className="rounded-3xl bg-emerald-400 px-6 py-3 font-semibold text-slate-900 shadow-md transition hover:bg-emerald-300">
                Scan
              </button>
            </div>
            <button
              onClick={logout}
              className="rounded-3xl bg-slate-100 px-6 py-3 text-sm font-semibold text-slate-900 shadow-md transition hover:bg-slate-200"
            >
              Logout
            </button>
          </div>
        </header>

        {message && (
          <div className="rounded-3xl bg-emerald-50 p-4 text-sm text-emerald-900 shadow-sm ring-1 ring-emerald-200">
            {message}
          </div>
        )}

        <main className="grid flex-1 gap-4 xl:grid-cols-[1.1fr,1.6fr]">
          <section className="rounded-[2rem] bg-white p-6 shadow-2xl ring-1 ring-slate-950/10">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs uppercase tracking-[0.3em] text-slate-500">Delivery</div>
                <h2 className="mt-3 text-2xl font-semibold text-slate-900">Order Summary</h2>
              </div>
              <div className="rounded-3xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">{openShift ? 'Open Shift' : 'No Shift'}</div>
            </div>

            {!openShift ? (
              <div className="mt-6 rounded-3xl bg-slate-50 p-5 shadow-sm">
                <p className="text-sm text-slate-600">Start a shift to record sales and open the checkout.</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <input
                    placeholder="Opening Cash"
                    type="number"
                    min="0"
                    step="0.01"
                    value={openingCash}
                    onChange={(event) => setOpeningCash(event.target.value)}
                    className="rounded-3xl border border-slate-300 bg-white px-4 py-3 text-slate-900 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
                  />
                  <input
                    placeholder="Opening Quantity"
                    type="number"
                    min="0"
                    step="0.01"
                    value={openingQuantity}
                    onChange={(event) => setOpeningQuantity(event.target.value)}
                    className="rounded-3xl border border-slate-300 bg-white px-4 py-3 text-slate-900 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
                  />
                  <input
                    placeholder="Notes"
                    value={assignedNotes}
                    onChange={(event) => setAssignedNotes(event.target.value)}
                    className="rounded-3xl border border-slate-300 bg-white px-4 py-3 text-slate-900 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
                  />
                </div>
                <div className="mt-4">
                  <button
                    onClick={() => handleStartShift()}
                    className="rounded-3xl bg-emerald-400 px-6 py-4 text-base font-semibold text-slate-900 shadow-lg transition hover:bg-emerald-300"
                  >
                    Start Shift
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-6 space-y-4">
                {cartItems.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-slate-500">
                    No cart items yet. Add products to begin.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {cartItems.map((item) => (
                      <div key={item.product.id} className="rounded-3xl bg-slate-50 p-4 shadow-sm">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="font-semibold text-slate-900">{item.product.name}</p>
                            <p className="text-sm text-slate-500">Qty: {item.quantity.toFixed(3)} {item.product.unitType === 'LITERS' ? 'L' : item.product.unitType === 'GRAMS' ? 'g' : 'pcs'}</p>
                          </div>
                          <p className="font-semibold text-slate-900">{formatMoney(item.quantity * item.product.price)}</p>
                        </div>
                        <div className="mt-3 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => updateCartItem(item.product.id, Number((item.quantity - 1).toFixed(3)))}
                              className="rounded-full bg-slate-200 px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-300"
                            >
                              -
                            </button>
                            <button
                              type="button"
                              onClick={() => updateCartItem(item.product.id, Number((item.quantity + 1).toFixed(3)))}
                              className="rounded-full bg-slate-200 px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-300"
                            >
                              +
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeCartItem(item.product.id)}
                            className="rounded-full bg-rose-100 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-200"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="mt-8 space-y-4 rounded-[2rem] bg-slate-100 p-5">
              <div className="flex items-center justify-between text-sm text-slate-600">
                <span>Sub Total</span>
                <span>{formatMoney(cartSubtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-sm text-slate-600">
                <span>Tax</span>
                <span>{formatMoney(cartTax)}</span>
              </div>
              <div className="flex items-center justify-between text-sm text-slate-600">
                <span>Tip</span>
                <span>{formatMoney(0)}</span>
              </div>
              <div className="flex items-center justify-between text-xl font-semibold text-slate-900">
                <span>Total</span>
                <span>{formatMoney(cartTotal)}</span>
              </div>
            </div>

            <div className="mt-6 space-y-4 rounded-[2rem] bg-slate-100 p-5">
              <label className="block text-sm font-semibold text-slate-700">Received Amount</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={receivedAmount}
                onChange={(event) => setReceivedAmount(event.target.value)}
                placeholder="Enter amount received"
                className="w-full rounded-3xl border border-slate-300 bg-white px-4 py-3 text-slate-900 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
              />
              <div className="flex items-center justify-between text-sm text-slate-600">
                <span>Change Due</span>
                <span className={`${changeDue < 0 ? 'text-amber-600' : 'text-emerald-700'} font-semibold`}>
                  {formatMoney(isNaN(changeDue) ? 0 : changeDue)}
                </span>
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <button
                onClick={handleClearCart}
                className="rounded-3xl bg-slate-900 px-6 py-4 text-base font-semibold text-white shadow-lg transition hover:bg-slate-800"
              >
                Clear Cart
              </button>
              <button
                type="button"
                onClick={handleHoldOrder}
                disabled={cartItems.length === 0}
                className="rounded-3xl bg-amber-400 px-6 py-4 text-base font-semibold text-slate-900 shadow-lg transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Hold Order
              </button>
              <button
                onClick={handlePay}
                disabled={!openShift || cartItems.length === 0}
                className="rounded-3xl bg-emerald-400 px-6 py-4 text-base font-semibold text-slate-900 shadow-lg transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Pay {formatMoney(cartTotal)}
              </button>
            </div>
          </section>

          <section className="rounded-[2rem] bg-white p-6 shadow-2xl ring-1 ring-slate-950/10">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-slate-900">Products</h2>
                <p className="mt-2 text-sm text-slate-500">Tap a product card to add it to the order.</p>
              </div>
              <div className="w-full sm:w-80">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search items"
                  className="w-full rounded-3xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
                />
              </div>
            </div>

            {recentProducts.length > 0 && !searchQuery ? (
              <div className="rounded-3xl bg-slate-50 p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-slate-900">Recent Products</h3>
                  <p className="text-sm text-slate-500">Quick access for common items</p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {recentProducts.map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => handleQuickSell(product)}
                      className="rounded-3xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-900 shadow-sm transition hover:border-emerald-300"
                    >
                      {product.name}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {heldOrders.length > 0 ? (
              <div className="mb-6 rounded-3xl bg-slate-50 p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-slate-900">Held Orders</h3>
                  <p className="text-sm text-slate-500">Restore a paused sale</p>
                </div>
                <div className="mt-4 space-y-3">
                  {heldOrders.map((order) => (
                    <div key={order.id} className="flex items-center justify-between rounded-3xl border border-slate-200 bg-white p-3">
                      <div>
                        <p className="font-semibold text-slate-900">{order.name}</p>
                        <p className="text-sm text-slate-500">{new Date(order.createdAt).toLocaleString()}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRestoreOrder(order.id)}
                        className="rounded-3xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800"
                      >
                        Restore
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((product) => (
                <div key={product.id} className="group rounded-3xl border border-slate-200 bg-slate-50 p-5 shadow-sm transition hover:border-emerald-300 hover:shadow-md">
                  <div className="flex h-24 items-center justify-center rounded-3xl bg-white text-4xl text-slate-700 shadow-inner">
                    {product.name.charAt(0)}
                  </div>
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-lg font-semibold text-slate-900">{product.name}</p>
                      {product.stock <= 0 ? (
                        <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-700">Out of stock</span>
                      ) : product.stock <= 5 ? (
                        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">Low stock</span>
                      ) : null}
                    </div>
                    <p className="text-sm text-slate-500">{product.unitType === 'LITERS' ? 'Liters' : product.unitType === 'GRAMS' ? 'Grams' : 'Units'}</p>
                    <p className="text-sm font-semibold text-slate-900">{formatMoney(product.price)}{product.unitType === 'LITERS' ? ' / L' : ''}</p>
                    <p className="text-sm text-slate-500">Stock: {product.stock}</p>
                  </div>
                  <div className="mt-4 space-y-4">
                    {product.quantityPresets?.length ? (
                      <div className="flex flex-wrap gap-2">
                        {product.quantityPresets.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => addToCart(product, 'quantity', preset)}
                            disabled={product.stock <= 0}
                            className={`rounded-3xl border px-4 py-3 text-sm font-semibold transition ${
                              product.stock <= 0
                                ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                                : 'border-slate-300 bg-slate-100 text-slate-900 hover:border-emerald-300'
                            }`}
                          >
                            {product.unitType === 'LITERS' && preset < 1 ? `${preset * 1000}ml` : preset.toString()}
                          </button>
                        ))}
                      </div>
                    ) : null}

                    {product.unitType === 'LITERS' && product.moneyPresets?.length ? (
                      <div className="flex flex-wrap gap-2">
                        {product.moneyPresets.map((amount) => (
                          <button
                            key={amount}
                            type="button"
                            onClick={() => addToCart(product, 'amount', amount)}
                            disabled={product.stock <= 0}
                            className={`rounded-3xl border px-4 py-3 text-sm font-semibold transition ${
                              product.stock <= 0
                                ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                                : 'border-slate-300 bg-slate-100 text-slate-900 hover:border-emerald-300'
                            }`}
                          >
                            {formatMoney(amount)}
                          </button>
                        ))}
                      </div>
                    ) : null}

                    {(product.unitType === 'LITERS' && (product.quantityPresets?.length || product.moneyPresets?.length)) ? (
                      <div className="grid gap-3 sm:grid-cols-[1fr,auto]">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSaleModes((prev) => ({ ...prev, [product.id]: 'quantity' }))}
                              className={`rounded-full px-3 py-2 text-sm ${
                                saleModes[product.id] !== 'amount'
                                  ? 'bg-slate-900 text-white'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              Volume
                            </button>
                            <button
                              type="button"
                              onClick={() => setSaleModes((prev) => ({ ...prev, [product.id]: 'amount' }))}
                              className={`rounded-full px-3 py-2 text-sm ${
                                saleModes[product.id] === 'amount'
                                  ? 'bg-slate-900 text-white'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              Money
                            </button>
                          </div>
                          <input
                            type="number"
                            min="0"
                            step={saleModes[product.id] === 'amount' ? '0.01' : '0.25'}
                            value={saleModes[product.id] === 'amount' ? saleAmounts[product.id] ?? '' : saleQuantities[product.id] ?? ''}
                            onChange={(event) => {
                              const value = event.target.value;
                              if (saleModes[product.id] === 'amount') {
                                setSaleAmounts((prev) => ({ ...prev, [product.id]: value }));
                              } else {
                                setSaleQuantities((prev) => ({ ...prev, [product.id]: value }));
                              }
                            }}
                            placeholder={saleModes[product.id] === 'amount' ? `Enter ${currencySymbol} amount` : 'Enter liters'}
                            className="w-full rounded-3xl border border-slate-300 bg-white px-4 py-3 text-slate-900 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const mode = saleModes[product.id] || 'quantity';
                            const rawValue = mode === 'amount' ? saleAmounts[product.id] ?? '' : saleQuantities[product.id] ?? '';
                            const numeric = Number(rawValue);
                            addToCart(product, mode, numeric);
                          }}
                          disabled={product.stock <= 0}
                          className={`rounded-3xl px-4 py-4 text-base font-semibold text-slate-900 transition ${
                            product.stock <= 0 ? 'bg-slate-300 cursor-not-allowed' : 'bg-emerald-400 hover:bg-emerald-300'
                          }`}
                        >
                          Add
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => addToCart(product, 'quantity', 1)}
                        disabled={product.stock <= 0}
                        className={`w-full rounded-3xl px-4 py-4 text-base font-semibold text-slate-900 transition ${
                          product.stock <= 0 ? 'bg-slate-300 cursor-not-allowed' : 'bg-emerald-400 hover:bg-emerald-300'
                        }`}
                      >
                        Add
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

export default PosDashboard;

