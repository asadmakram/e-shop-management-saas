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

function requirePosUser(req: AuthRequest, res: any, next: any) {
  if (req.auth?.role !== 'pos_user') {
    return res.status(403).json({ message: 'POS user access required' });
  }
  next();
}

router.get('/', async (req: AuthRequest, res) => {
  if (req.auth?.role === 'admin') {
    const shifts = await prisma.shift.findMany({
      where: { tenantId: req.auth!.tenantId },
      orderBy: { assignedAt: 'desc' },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    return res.json(shifts);
  }

  const shifts = await prisma.shift.findMany({
    where: { tenantId: req.auth!.tenantId, userId: req.auth!.userId },
    orderBy: { assignedAt: 'desc' },
  });
  res.json(shifts);
});

router.get('/assigned', requirePosUser, async (req: AuthRequest, res) => {
  const assigned = await prisma.shift.findMany({
    where: { tenantId: req.auth!.tenantId, userId: req.auth!.userId, status: 'ASSIGNED' },
    orderBy: { assignedAt: 'desc' },
  });
  res.json(assigned);
});

router.post('/assign', requireAdmin, async (req: AuthRequest, res) => {
  const { userId, notes } = req.body;
  if (!userId) {
    return res.status(400).json({ message: 'Assigned user is required' });
  }

  const posUser = await prisma.user.findFirst({
    where: { id: userId, tenantId: req.auth!.tenantId, role: 'pos_user' },
  });
  if (!posUser) {
    return res.status(404).json({ message: 'POS user not found' });
  }

  const shift = await prisma.shift.create({
    data: {
      tenantId: req.auth!.tenantId,
      userId,
      notes,
      status: 'ASSIGNED',
    },
  });

  res.status(201).json(shift);
});

router.post('/start', requirePosUser, async (req: AuthRequest, res) => {
  const { openingCash, openingQuantity, notes } = req.body;
  if (typeof openingCash !== 'number' || typeof openingQuantity !== 'number') {
    return res.status(400).json({ message: 'Opening cash and quantity are required' });
  }

  const shift = await prisma.shift.create({
    data: {
      tenantId: req.auth!.tenantId,
      userId: req.auth!.userId,
      openingCash,
      openingQuantity,
      startAt: new Date(),
      status: 'OPEN',
      notes,
    },
  });

  res.status(201).json(shift);
});

router.post('/:id/start', requirePosUser, async (req: AuthRequest, res) => {
  const shiftId = req.params.id;
  const { openingCash, openingQuantity, notes } = req.body;
  if (typeof openingCash !== 'number' || typeof openingQuantity !== 'number') {
    return res.status(400).json({ message: 'Opening cash and quantity are required' });
  }

  const updated = await prisma.shift.updateMany({
    where: { id: shiftId, tenantId: req.auth!.tenantId, userId: req.auth!.userId, status: 'ASSIGNED' },
    data: {
      openingCash,
      openingQuantity,
      startAt: new Date(),
      status: 'OPEN',
      notes,
    },
  });

  if (updated.count === 0) {
    return res.status(404).json({ message: 'Assigned shift not found or already started' });
  }

  res.json({ message: 'Shift started successfully' });
});

router.post('/:id/end', requirePosUser, async (req: AuthRequest, res) => {
  const shiftId = req.params.id;
  const { closingCash, closingQuantity, notes } = req.body;
  if (typeof closingCash !== 'number' || typeof closingQuantity !== 'number') {
    return res.status(400).json({ message: 'Closing cash and quantity are required' });
  }

  const updated = await prisma.shift.updateMany({
    where: { id: shiftId, tenantId: req.auth!.tenantId, userId: req.auth!.userId, status: 'OPEN' },
    data: {
      closingCash,
      closingQuantity,
      endAt: new Date(),
      status: 'CLOSED',
      notes,
    },
  });

  if (updated.count === 0) {
    return res.status(404).json({ message: 'Open shift not found' });
  }

  res.json({ message: 'Shift closed successfully' });
});

router.get('/:id', async (req: AuthRequest, res) => {
  const shift = await prisma.shift.findFirst({
    where: {
      id: req.params.id,
      tenantId: req.auth!.tenantId,
      ...(req.auth?.role === 'pos_user' ? { userId: req.auth!.userId } : {}),
    },
    include: { user: { select: { id: true, name: true, email: true } } },
  });

  if (!shift) {
    return res.status(404).json({ message: 'Shift not found' });
  }

  res.json(shift);
});

export default router;
