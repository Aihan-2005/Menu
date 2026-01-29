import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User';
import Product from '../models/Product';
import Table from '../models/Table';
import Order from '../models/Order';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/cafe_ordering';

const sampleProducts = [
  // Hot & Cold Drinks
  {
    name: 'Espresso',
    description: 'Rich and bold Italian espresso shot',
    category: 'drinks',
    price: 3.50,
    imageUrl: 'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?w=400',
    isAvailable: true,
  },
  {
    name: 'Cappuccino',
    description: 'Espresso with steamed milk and foam',
    category: 'drinks',
    price: 4.50,
    imageUrl: 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=400',
    isAvailable: true,
  },
  {
    name: 'Latte',
    description: 'Smooth espresso with steamed milk',
    category: 'drinks',
    price: 4.75,
    imageUrl: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=400',
    isAvailable: true,
  },
  {
    name: 'Americano',
    description: 'Espresso with hot water',
    category: 'drinks',
    price: 3.75,
    imageUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=400',
    isAvailable: true,
  },
  {
    name: 'Iced Coffee',
    description: 'Cold brew coffee over ice',
    category: 'drinks',
    price: 4.25,
    imageUrl: 'https://images.unsplash.com/photo-1517487881594-2787fef5ebf7?w=400',
    isAvailable: true,
  },
  {
    name: 'Mocha',
    description: 'Espresso with chocolate and steamed milk',
    category: 'drinks',
    price: 5.25,
    imageUrl: 'https://images.unsplash.com/photo-1571928946510-d7b0bfa7ca7a?w=400',
    isAvailable: true,
  },

  // Tea Services
  {
    name: 'English Breakfast Tea',
    description: 'Classic black tea blend',
    category: 'tea',
    price: 3.50,
    imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400',
    isAvailable: true,
  },
  {
    name: 'Green Tea',
    description: 'Delicate Japanese green tea',
    category: 'tea',
    price: 3.75,
    imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400',
    isAvailable: true,
  },
  {
    name: 'Chai Latte',
    description: 'Spiced tea with steamed milk',
    category: 'tea',
    price: 4.50,
    imageUrl: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=400',
    isAvailable: true,
  },
  {
    name: 'Earl Grey',
    description: 'Black tea with bergamot',
    category: 'tea',
    price: 3.50,
    imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400',
    isAvailable: true,
  },

  // Cakes & Desserts
  {
    name: 'Chocolate Cake',
    description: 'Rich chocolate layer cake',
    category: 'cakes',
    price: 6.50,
    imageUrl: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400',
    isAvailable: true,
  },
  {
    name: 'Cheesecake',
    description: 'New York style cheesecake',
    category: 'cakes',
    price: 7.00,
    imageUrl: 'https://images.unsplash.com/photo-1524351199678-941a58a3df50?w=400',
    isAvailable: true,
  },
  {
    name: 'Tiramisu',
    description: 'Classic Italian dessert',
    category: 'desserts',
    price: 7.50,
    imageUrl: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=400',
    isAvailable: true,
  },
  {
    name: 'Apple Pie',
    description: 'Homemade apple pie with cinnamon',
    category: 'desserts',
    price: 6.00,
    imageUrl: 'https://images.unsplash.com/photo-1621303837174-89787a7d4729?w=400',
    isAvailable: true,
  },
  {
    name: 'Brownie',
    description: 'Fudgy chocolate brownie',
    category: 'desserts',
    price: 4.50,
    imageUrl: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=400',
    isAvailable: true,
  },

  // Full Meals
  {
    name: 'Caesar Salad',
    description: 'Fresh romaine lettuce with Caesar dressing',
    category: 'food',
    price: 9.50,
    imageUrl: 'https://images.unsplash.com/photo-1546793665-c74683f339c1?w=400',
    isAvailable: true,
  },
  {
    name: 'Club Sandwich',
    description: 'Triple-decker sandwich with turkey, bacon, and veggies',
    category: 'food',
    price: 11.50,
    imageUrl: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=400',
    isAvailable: true,
  },
  {
    name: 'Quiche Lorraine',
    description: 'French quiche with bacon and cheese',
    category: 'food',
    price: 10.00,
    imageUrl: 'https://images.unsplash.com/photo-1606756790130-7b3c8c0b0b3a?w=400',
    isAvailable: true,
  },
  {
    name: 'Avocado Toast',
    description: 'Sourdough toast with smashed avocado and poached eggs',
    category: 'food',
    price: 8.50,
    imageUrl: 'https://images.unsplash.com/photo-1541519227354-08fa5d50c44d?w=400',
    isAvailable: true,
  },
];

async function seed() {
  try {
    console.log('🌱 Starting database seed...');

    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Product.deleteMany({});
    await Table.deleteMany({});
    await Order.deleteMany({});
    console.log('🗑️  Cleared existing data');

    // Create admin user
    const admin = new User({
      username: 'admin',
      email: 'admin@cafe.com',
      password: 'admin123', // Will be hashed automatically
      role: 'admin',
    });
    await admin.save();
    console.log('✅ Created admin user (username: admin, password: admin123)');

    // Create products
    const products = await Product.insertMany(sampleProducts);
    console.log(`✅ Created ${products.length} products`);

    // Create tables
    const tables = [];
    for (let i = 1; i <= 10; i++) {
      const table = new Table({
        tableNumber: i,
        qrCode: `table-${i}`,
        isActive: true,
        capacity: i <= 4 ? 2 : i <= 7 ? 4 : 6,
      });
      await table.save();
      tables.push(table);
    }
    console.log(`✅ Created ${tables.length} tables`);

    // Generate QR code URLs
    console.log('\n📱 QR Code URLs (for table setup):');
    tables.forEach((table) => {
      const url = `http://localhost:3000/menu?table=${table._id}`;
      console.log(`   Table ${table.tableNumber}: ${url}`);
    });

    console.log('\n✨ Seed completed successfully!');
    console.log('\n📝 Login credentials:');
    console.log('   Username: admin');
    console.log('   Password: admin123');
    console.log('\n⚠️  Please change the admin password after first login!');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  }
}

seed();

