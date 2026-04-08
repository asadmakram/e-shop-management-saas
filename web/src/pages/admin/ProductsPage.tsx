import { useEffect, useState } from 'react';
import api from '../../services/api';

type ProductUnitType = 'LITERS' | 'GRAMS' | 'QUANTITY';

type Product = {
  id: string;
  name: string;
  barcode?: string | null;
  iconPath?: string | null;
  unitType: ProductUnitType;
  price: number;
  stock: number;
  minStock: number;
  enabled: boolean;
  quantityPresets: number[];
  moneyPresets: number[];
  createdAt: string;
};

type ProductPresetEdit = {
  quantityPresets: string;
  moneyPresets: string;
};

function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [name, setName] = useState('');
  const [barcode, setBarcode] = useState('');
  const [iconPath, setIconPath] = useState('');
  const [unitType, setUnitType] = useState<ProductUnitType>('QUANTITY');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('0');
  const [minStock, setMinStock] = useState('0');
  const [quantityPresets, setQuantityPresets] = useState('');
  const [moneyPresets, setMoneyPresets] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [canSave, setCanSave] = useState(true);
  const [error, setError] = useState('');
  const [topUps, setTopUps] = useState<Record<string, { quantity: string; cost: string; note: string }>>({});
  const [presetEdits, setPresetEdits] = useState<Record<string, ProductPresetEdit>>({});

  const loadProducts = async () => {
    const response = await api.get('/products');
    const productsResponse = response.data as Product[];
    setProducts(productsResponse);
    setPresetEdits(
      productsResponse.reduce((current, product) => ({
        ...current,
        [product.id]: {
          quantityPresets: product.quantityPresets?.join(', ') ?? '',
          moneyPresets: product.moneyPresets?.join(', ') ?? '',
        },
      }), {} as Record<string, ProductPresetEdit>)
    );
  };

  useEffect(() => {
    loadProducts().catch(console.error);
  }, []);

  const parsePresetValues = (value: string) =>
    value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
      .map(Number)
      .filter((n) => !Number.isNaN(n) && n > 0);

  const resetForm = () => {
    setName('');
    setBarcode('');
    setIconPath('');
    setUnitType('QUANTITY');
    setPrice('');
    setStock('0');
    setMinStock('0');
    setQuantityPresets('');
    setMoneyPresets('');
    setEnabled(true);
    setEditingProductId(null);
    setError('');
  };

  const handleSaveProduct = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setCanSave(false);

    const priceValue = parseFloat(price);
    const stockValue = parseFloat(stock);
    const minStockValue = parseFloat(minStock);

    if (!name || Number.isNaN(priceValue) || Number.isNaN(stockValue) || Number.isNaN(minStockValue)) {
      setError('Please fill out all required product fields with valid values.');
      setCanSave(true);
      return;
    }

    try {
      const payload = {
        name,
        barcode: barcode || null,
        iconPath: iconPath || null,
        unitType,
        price: priceValue,
        stock: stockValue,
        minStock: minStockValue,
        enabled,
        quantityPresets: parsePresetValues(quantityPresets),
        moneyPresets: parsePresetValues(moneyPresets),
      };

      if (editingProductId) {
        await api.put(`/products/${editingProductId}`, payload);
      } else {
        await api.post('/products', payload);
      }

      await loadProducts();
      resetForm();
    } catch (err) {
      setError('Unable to save product. Validate values and try again.');
    } finally {
      setCanSave(true);
    }
  };

  const handleTopUp = async (productId: string) => {
    const payload = topUps[productId];
    if (!payload || !payload.quantity) {
      setError('Enter a quantity before topping up.');
      return;
    }

    try {
      await api.post(`/products/${productId}/top-up`, {
        quantity: parseFloat(payload.quantity),
        cost: payload.cost ? parseFloat(payload.cost) : 0,
        note: payload.note,
      });
      await loadProducts();
      setTopUps((current) => ({
        ...current,
        [productId]: { quantity: '', cost: '', note: '' },
      }));
    } catch (err) {
      setError('Failed to top up inventory.');
    }
  };

  const updateTopUp = (productId: string, key: 'quantity' | 'cost' | 'note', value: string) => {
    setTopUps((current) => ({
      ...current,
      [productId]: { ...current[productId], [key]: value },
    }));
  };

  const updatePresets = (productId: string, key: 'quantityPresets' | 'moneyPresets', value: string) => {
    setPresetEdits((current) => ({
      ...current,
      [productId]: {
        ...current[productId],
        [key]: value,
      },
    }));
  };

  const handleSavePresets = async (productId: string) => {
    const edit = presetEdits[productId];

    if (!edit) {
      return;
    }

    try {
      await api.put(`/products/${productId}`, {
        quantityPresets: parsePresetValues(edit.quantityPresets),
        moneyPresets: parsePresetValues(edit.moneyPresets),
      });
      await loadProducts();
      setError('');
    } catch (err) {
      setError('Failed to save presets.');
    }
  };

  const handleEditProduct = (product: Product) => {
    setEditingProductId(product.id);
    setName(product.name);
    setBarcode(product.barcode ?? '');
    setIconPath(product.iconPath ?? '');
    setUnitType(product.unitType);
    setPrice(product.price.toString());
    setStock(product.stock.toString());
    setMinStock(product.minStock.toString());
    setQuantityPresets(product.quantityPresets.join(', '));
    setMoneyPresets(product.moneyPresets.join(', '));
    setEnabled(product.enabled);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      <header className="rounded-3xl bg-white p-6 shadow-sm">
        <h2 className="text-2xl font-semibold">Product Catalog</h2>
        <p className="mt-2 text-slate-600">Create products and top up inventory quantities by unit.</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.4fr,2fr]">
        <form onSubmit={handleSaveProduct} className="rounded-3xl bg-white p-6 shadow-sm space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-xl font-semibold">{editingProductId ? 'Edit Product' : 'Create Product'}</h3>
            {editingProductId ? (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl bg-slate-200 px-4 py-3 text-slate-800 hover:bg-slate-300"
              >
                Cancel Edit
              </button>
            ) : null}
          </div>
          <label className="block text-sm font-medium">Name</label>
          <input
            name="name"
            placeholder="Name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
            required
          />
          <label className="block text-sm font-medium">Barcode</label>
          <input
            name="barcode"
            placeholder="Barcode"
            value={barcode}
            onChange={(event) => setBarcode(event.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
          />
          <label className="block text-sm font-medium">Icon URL</label>
          <input
            name="iconPath"
            placeholder="Icon URL"
            value={iconPath}
            onChange={(event) => setIconPath(event.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
          />
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium">Unit Type</label>
              <select
                name="unitType"
                value={unitType}
                onChange={(event) => setUnitType(event.target.value as ProductUnitType)}
                className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
                required
              >
                <option value="QUANTITY">Quantity</option>
                <option value="LITERS">Liters</option>
                <option value="GRAMS">Grams</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium">Price</label>
              <input
                name="price"
                placeholder="Price"
                type="number"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
                required
                min="0"
                step="0.01"
              />
            </div>
          </div>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(event) => setEnabled(event.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              Active
            </label>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium">Starting Stock</label>
              <input
                name="stock"
                placeholder="Starting Stock"
                type="number"
                value={stock}
                onChange={(event) => setStock(event.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
                min="0"
                step="0.01"
              />
            </div>
            <div>
              <label className="block text-sm font-medium">Minimum Stock</label>
              <input
                name="minStock"
                placeholder="Minimum Stock"
                type="number"
                value={minStock}
                onChange={(event) => setMinStock(event.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
                min="0"
                step="0.01"
              />
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium">Quantity Presets</label>
              <input
                name="quantityPresets"
                placeholder="e.g. 0.25, 0.5, 0.75, 1"
                value={quantityPresets}
                onChange={(event) => setQuantityPresets(event.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
              />
            </div>
            <div>
              <label className="block text-sm font-medium">Money Presets</label>
              <input
                name="moneyPresets"
                placeholder="e.g. 50, 100, 150, 200, 300"
                value={moneyPresets}
                onChange={(event) => setMoneyPresets(event.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
              />
            </div>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button disabled={!canSave} className="w-full rounded-xl bg-sky-600 px-4 py-3 text-white hover:bg-sky-700" type="submit">
            {editingProductId ? 'Save Product' : 'Add Product'}
          </button>
        </form>

        <div className="rounded-3xl bg-white p-6 shadow-sm">
          <h3 className="text-xl font-semibold">Inventory List</h3>
          <div className="mt-4 space-y-4">
            {products.map((product) => (
              <div key={product.id} className="rounded-3xl border border-slate-200 p-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-lg font-semibold">{product.name}</p>
                    <p className="text-sm text-slate-500">{product.unitType.toLowerCase()} • {product.barcode ?? 'No barcode'}</p>
                    <p className="mt-2 text-sm text-slate-600">Price: ${product.price.toFixed(2)} | Stock: {product.stock}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleEditProduct(product)}
                      className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
                    >
                      Edit Product
                    </button>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-800">{product.enabled ? 'Active' : 'Inactive'}</span>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-4">
                  <input
                    type="number"
                    placeholder="Qty"
                    value={topUps[product.id]?.quantity ?? ''}
                    onChange={(event) => updateTopUp(product.id, 'quantity', event.target.value)}
                    className="rounded-xl border border-slate-300 px-4 py-3"
                    min="0"
                    step="0.01"
                  />
                  <input
                    type="number"
                    placeholder="Cost"
                    value={topUps[product.id]?.cost ?? ''}
                    onChange={(event) => updateTopUp(product.id, 'cost', event.target.value)}
                    className="rounded-xl border border-slate-300 px-4 py-3"
                    min="0"
                    step="0.01"
                  />
                  <input
                    placeholder="Note"
                    value={topUps[product.id]?.note ?? ''}
                    onChange={(event) => updateTopUp(product.id, 'note', event.target.value)}
                    className="rounded-xl border border-slate-300 px-4 py-3"
                  />
                  <button
                    type="button"
                    onClick={() => handleTopUp(product.id)}
                    className="rounded-xl bg-slate-900 px-4 py-3 text-white hover:bg-slate-700"
                  >
                    Top Up
                  </button>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium">Quantity Presets</label>
                    <input
                      type="text"
                      placeholder="0.25, 0.5, 0.75, 1"
                        value={presetEdits[product.id]?.quantityPresets ?? product.quantityPresets?.join(', ') ?? ''}
                      onChange={(event) => updatePresets(product.id, 'quantityPresets', event.target.value)}
                      className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium">Money Presets</label>
                    <input
                      type="text"
                      placeholder="50, 100, 150, 200, 300"
                        value={presetEdits[product.id]?.moneyPresets ?? product.moneyPresets?.join(', ') ?? ''}
                      onChange={(event) => updatePresets(product.id, 'moneyPresets', event.target.value)}
                      className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
                    />
                  </div>
                </div>
                <div className="mt-3 flex gap-3">
                  <button
                    type="button"
                    onClick={() => handleSavePresets(product.id)}
                    className="rounded-xl bg-emerald-600 px-4 py-3 text-white hover:bg-emerald-500"
                  >
                    Save Presets
                  </button>
                  <button
                    type="button"
                    onClick={() => setPresetEdits((current) => ({ ...current, [product.id]: { quantityPresets: '', moneyPresets: '' } }))}
                    className="rounded-xl bg-slate-200 px-4 py-3 text-slate-800 hover:bg-slate-300"
                  >
                    Reset
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductsPage;
