import { Router } from 'express';
import prisma from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';

const router = Router();

function requirePosUser(req: AuthRequest, res: any, next: any) {
  if (req.auth?.role !== 'pos_user') {
    return res.status(403).json({ message: 'POS user access required' });
  }
  next();
}

router.post('/', requirePosUser, async (req: AuthRequest, res) => {
  const { productId, quantity } = req.body;

  if (!productId || typeof quantity !== 'number' || quantity <= 0) {
    return res.status(400).json({ message: 'Product and positive quantity are required' });
  }

  const openShift = await prisma.shift.findFirst({
    where: { tenantId: req.auth!.tenantId, userId: req.auth!.userId, status: 'OPEN' },
  });

  if (!openShift) {
    return res.status(400).json({ message: 'No open shift available. Start a shift first.' });
  }

  const product = await prisma.product.findFirst({
    where: { id: productId, tenantId: req.auth!.tenantId, enabled: true },
  });

  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }

  if (product.stock < quantity) {
    return res.status(400).json({ message: 'Insufficient stock available' });
  }

  const sale = await prisma.sale.create({
    data: {
      tenantId: req.auth!.tenantId,
      productId,
      shiftId: openShift.id,
      userId: req.auth!.userId,
      quantity,
      unitPrice: product.price,
      total: Number((product.price * quantity).toFixed(2)),
    },
  });

  await prisma.product.update({
    where: { id: productId },
    data: { stock: { decrement: quantity } },
  });

  res.status(201).json(sale);
});

router.get('/', async (req: AuthRequest, res) => {
  const sales = await prisma.sale.findMany({
    where: { tenantId: req.auth!.tenantId },
    include: { product: { select: { id: true, name: true, unitType: true } }, user: { select: { id: true, name: true } }, shift: { select: { id: true, status: true } } },
    orderBy: { createdAt: 'desc' },
  });

  res.json(sales);
});

router.get('/shift/:shiftId', async (req: AuthRequest, res) => {
  const { shiftId } = req.params;

  const shift = await prisma.shift.findUnique({
    where: { id: shiftId },
    include: { sales: { include: { product: true, user: true } } },
  });

  if (!shift || shift.tenantId !== req.auth!.tenantId) {
    return res.status(404).json({ message: 'Shift not found' });
  }

  if (req.auth?.role === 'pos_user' && shift.userId !== req.auth.userId) {
    return res.status(403).json({ message: 'Access denied' });
  }

  res.json(shift.sales);
});

export default router;
