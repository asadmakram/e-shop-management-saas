import { Router } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';

const router = Router();

function requireAdmin(req: AuthRequest, res: any, next: any) {
  if (req.auth?.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
}

router.get('/me', async (req: AuthRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.auth!.userId },
    select: { id: true, name: true, email: true, role: true, active: true, tenantId: true },
  });

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  res.json(user);
});

router.get('/', requireAdmin, async (req: AuthRequest, res) => {
  const users = await prisma.user.findMany({
    where: { tenantId: req.auth!.tenantId },
    select: { id: true, name: true, email: true, role: true, active: true, createdAt: true },
  });
  res.json(users);
});

router.post('/', requireAdmin, async (req: AuthRequest, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password || !role) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return res.status(409).json({ message: 'Email already registered' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role,
      tenantId: req.auth!.tenantId,
    },
  });

  res.status(201).json({ id: user.id, name: user.name, email: user.email, role: user.role, active: user.active });
});

router.put('/:id', requireAdmin, async (req: AuthRequest, res) => {
  const { name, role, active, password } = req.body;
  const userId = req.params.id;

  const data: any = { name, role, active };
  if (password) {
    data.passwordHash = await bcrypt.hash(password, 10);
  }

  const user = await prisma.user.updateMany({
    where: { id: userId, tenantId: req.auth!.tenantId },
    data,
  });

  if (user.count === 0) {
    return res.status(404).json({ message: 'User not found' });
  }

  res.json({ message: 'User updated' });
});

router.delete('/:id', requireAdmin, async (req: AuthRequest, res) => {
  const userId = req.params.id;
  const deleted = await prisma.user.deleteMany({ where: { id: userId, tenantId: req.auth!.tenantId } });
  if (deleted.count === 0) {
    return res.status(404).json({ message: 'User not found' });
  }
  res.status(204).send();
});

export default router;
