import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();
const secret = process.env.JWT_SECRET || 'default_secret';

function createToken(user: { id: string; tenantId: string; role: string }) {
  return jwt.sign({ userId: user.id, tenantId: user.tenantId, role: user.role }, secret, {
    expiresIn: '8h',
  });
}

router.post('/register', async (req, res) => {
  const { name, email, password, tenantName, tenantSlug, currency } = req.body;

  if (!name || !email || !password || !tenantName || !tenantSlug || !currency) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  if (!['PKR', 'USD'].includes(currency)) {
    return res.status(400).json({ message: 'Invalid currency' });
  }

  const existingTenant = await prisma.tenant.findUnique({ where: { slug: tenantSlug } });
  if (existingTenant) {
    return res.status(409).json({ message: 'Tenant slug is already in use' });
  }

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    return res.status(409).json({ message: 'Email is already used' });
  }

  const tenant = await prisma.tenant.create({
    data: {
      name: tenantName,
      slug: tenantSlug,
      currency,
    },
  });

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: 'admin',
      tenantId: tenant.id,
    },
  });

  const token = createToken(user);

  res.status(201).json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      currency: tenant.currency,
    },
  });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Missing email or password' });
  }

  const user = await prisma.user.findUnique({
    where: { email },
    include: { tenant: { select: { currency: true } } },
  });

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  const token = createToken(user);

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      currency: user.tenant.currency,
    },
  });
});

router.post('/refresh', authenticateToken, async (req: AuthRequest, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.auth!.userId } });
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  const token = createToken(user);
  res.json({ token });
});

router.get('/profile', authenticateToken, async (req: AuthRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.auth!.userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      tenantId: true,
      active: true,
      tenant: { select: { currency: true } },
    },
  });
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    tenantId: user.tenantId,
    active: user.active,
    currency: user.tenant.currency,
  });
});

export default router;
