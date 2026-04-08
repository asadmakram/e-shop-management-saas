import { Router } from 'express';
import prisma from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';

const router = Router();

function requireAdmin(req: AuthRequest, res: any, next: any) {
  if (req.auth?.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
}

router.get('/', async (req: AuthRequest, res) => {
  const products = await prisma.product.findMany({
    where: { tenantId: req.auth!.tenantId },
    orderBy: { createdAt: 'desc' },
  });
  res.json(products);
});

router.get('/:id', async (req: AuthRequest, res) => {
  const product = await prisma.product.findFirst({
    where: { id: req.params.id, tenantId: req.auth!.tenantId },
  });

  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }

  res.json(product);
});

router.get('/:id/top-ups', requireAdmin, async (req: AuthRequest, res) => {
  const topUps = await prisma.inventoryTopUp.findMany({
    where: { productId: req.params.id, tenantId: req.auth!.tenantId },
    orderBy: { createdAt: 'desc' },
    include: { createdBy: { select: { id: true, name: true, email: true } } },
  });

  res.json(topUps);
});

router.post('/', requireAdmin, async (req: AuthRequest, res) => {
  const { name, barcode, iconPath, unitType, price, stock, minStock, enabled, quantityPresets, moneyPresets } = req.body;

  if (!name || !unitType || typeof price !== 'number') {
    return res.status(400).json({ message: 'Missing required product fields' });
  }

  const product = await prisma.product.create({
    data: {
      tenantId: req.auth!.tenantId,
      name,
      barcode,
      iconPath,
      unitType,
      price,
      stock: stock ?? 0,
      minStock: minStock ?? 0,
      enabled: enabled ?? true,
      quantityPresets: Array.isArray(quantityPresets) ? quantityPresets : [],
      moneyPresets: Array.isArray(moneyPresets) ? moneyPresets : [],
    },
  });

  res.status(201).json(product);
});

router.put('/:id', requireAdmin, async (req: AuthRequest, res) => {
  const productId = req.params.id;
  try {
    const {
      name,
      barcode,
      iconPath,
      unitType,
      price,
      stock,
      minStock,
      enabled,
      quantityPresets,
      moneyPresets,
    } = req.body;

    // Allow partial updates (e.g., only presets) — build data object with provided fields
    const data: any = {};
    if (name !== undefined) data.name = name;
    if (barcode !== undefined) data.barcode = barcode;
    if (iconPath !== undefined) data.iconPath = iconPath;
    if (unitType !== undefined) data.unitType = unitType;

    const coerceNumberArray = (val: any) => {
      if (val === undefined || val === null) return undefined;
      let arr: number[] | undefined;
      if (Array.isArray(val)) {
        arr = val.map((v) => Number(v));
      } else if (typeof val === 'string') {
        arr = val
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((v) => Number(v));
      }
      if (!arr) return undefined;
      // Keep only finite positive numbers, round to 2 decimals, dedupe and sort ascending
      const cleaned = Array.from(
        new Set(
          arr
            .map((n) => Number(n))
            .filter((n) => Number.isFinite(n) && n > 0)
            .map((n) => Math.round(n * 100) / 100)
        )
      ).sort((a, b) => a - b);
      return cleaned;
    };

    const qp = coerceNumberArray(quantityPresets);
    const mp = coerceNumberArray(moneyPresets);

    const numericPrice = typeof price === 'number' ? price : price ? Number(price) : undefined;
    const numericStock = typeof stock === 'number' ? stock : stock ? Number(stock) : undefined;
    const numericMinStock = typeof minStock === 'number' ? minStock : minStock ? Number(minStock) : undefined;

    if (numericPrice !== undefined) data.price = numericPrice;
    if (numericStock !== undefined) data.stock = numericStock;
    if (numericMinStock !== undefined) data.minStock = numericMinStock;
    if (enabled !== undefined) data.enabled = enabled;
    if (qp !== undefined) data.quantityPresets = qp;
    if (mp !== undefined) data.moneyPresets = mp;

    // Ensure the product belongs to this tenant before updating, then return the updated product
    const existing = await prisma.product.findFirst({ where: { id: productId, tenantId: req.auth!.tenantId } });
    if (!existing) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const updatedProduct = await prisma.product.update({ where: { id: productId }, data });

    res.json(updatedProduct);
  } catch (err) {
    console.error('Failed to update product', err);
    res.status(500).json({ message: 'Unable to update product', error: (err as Error).message });
  }
});

router.delete('/:id', requireAdmin, async (req: AuthRequest, res) => {
  const productId = req.params.id;
  const deleted = await prisma.product.deleteMany({ where: { id: productId, tenantId: req.auth!.tenantId } });

  if (deleted.count === 0) {
    return res.status(404).json({ message: 'Product not found' });
  }

  res.status(204).send();
});

router.post('/:id/top-up', requireAdmin, async (req: AuthRequest, res) => {
  const productId = req.params.id;
  const { quantity, cost, note } = req.body;

  if (typeof quantity !== 'number' || quantity <= 0) {
    return res.status(400).json({ message: 'Top-up quantity must be a positive number' });
  }

  const updated = await prisma.product.updateMany({
    where: { id: productId, tenantId: req.auth!.tenantId },
    data: { stock: { increment: quantity } },
  });

  if (updated.count === 0) {
    return res.status(404).json({ message: 'Product not found' });
  }

  await prisma.inventoryTopUp.create({
    data: {
      productId,
      tenantId: req.auth!.tenantId,
      quantity,
      cost: cost ?? 0,
      note,
      createdById: req.auth!.userId,
    },
  });

  res.status(201).json({ message: 'Product top-up recorded' });
});

export default router;
