import bcrypt from 'bcryptjs';
import prisma from '../src/lib/prisma';

async function main() {
  console.log('Seeding sample tenant and users...');

  const passwordHash = await bcrypt.hash('Password123!', 10);

  const tenant = await prisma.tenant.upsert({
    where: { slug: 'demo-shop' },
    update: {},
    create: {
      name: 'Demo Shop',
      slug: 'demo-shop',
      country: 'US',
      currency: 'USD',
    },
  });

  const admin = await prisma.user.upsert({
    where: { email: 'admin@demo.com' },
    update: { tenantId: tenant.id },
    create: {
      name: 'Demo Admin',
      email: 'admin@demo.com',
      passwordHash,
      role: 'admin',
      tenantId: tenant.id,
    },
  });

  const posUser = await prisma.user.upsert({
    where: { email: 'pos@demo.com' },
    update: { tenantId: tenant.id },
    create: {
      name: 'POS Operator',
      email: 'pos@demo.com',
      passwordHash,
      role: 'pos_user',
      tenantId: tenant.id,
    },
  });

  console.log('Seeding products...');

  const products = [
    {
      name: 'Fresh Milk',
      barcode: '100111222333',
      unitType: 'LITERS' as const,
      price: 2.5,
      stock: 120,
      minStock: 10,
      iconPath: null,
    },
    {
      name: 'Rice Bag',
      barcode: '200222333444',
      unitType: 'GRAMS' as const,
      price: 0.02,
      stock: 20000,
      minStock: 500,
      iconPath: null,
    },
    {
      name: 'Notebook',
      barcode: '300333444555',
      unitType: 'QUANTITY' as const,
      price: 4.99,
      stock: 45,
      minStock: 5,
      iconPath: null,
    },
  ];

  for (const productData of products) {
    const barcodeSearch = { barcode: productData.barcode } as any;
    const existingProduct = await prisma.product.findFirst({
      where: barcodeSearch,
    });

    if (existingProduct) {
      await prisma.product.update({
        where: { id: existingProduct.id },
        data: { ...productData, tenantId: tenant.id } as any,
      });
    } else {
      await prisma.product.create({
        data: { ...productData, tenantId: tenant.id } as any,
      });
    }
  }

  const sampleProduct = await prisma.product.findFirst({ where: { barcode: '100111222333' } });

  if (sampleProduct) {
    await prisma.inventoryTopUp.create({
      data: {
        productId: sampleProduct.id,
        tenantId: tenant.id,
        quantity: 100,
        cost: 150,
        note: 'Initial stock top-up',
        createdById: admin.id,
      },
    });
  }

  console.log('Seeding baseline open shift for demo POS...');

  const existingShift = await prisma.shift.findFirst({
    where: { tenantId: tenant.id, userId: posUser.id, status: 'OPEN' },
  });

  if (!existingShift) {
    await prisma.shift.create({
      data: {
        tenantId: tenant.id,
        userId: posUser.id,
        status: 'OPEN',
        openingCash: 200,
        openingQuantity: 0,
        notes: 'Demo open shift for POS operator',
      },
    });
  }

  console.log('Seed completed.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
