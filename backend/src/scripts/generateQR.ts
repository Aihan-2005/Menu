import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Table from '../models/Table';
import QRCode from 'qrcode';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/cafe_ordering';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

async function generateQRCodes() {
  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const tables = await Table.find({ isActive: true }).sort({ tableNumber: 1 });

    if (tables.length === 0) {
      console.log('⚠️  No active tables found. Run seed script first.');
      process.exit(0);
    }

    console.log(`\n📱 Generating QR codes for ${tables.length} tables...\n`);

    for (const table of tables) {
      const url = `${FRONTEND_URL}/menu?table=${table._id}`;
      
      // Generate QR code as data URL (for display)
      const qrDataURL = await QRCode.toDataURL(url, {
        width: 300,
        margin: 2,
        color: {
          dark: '#8B4513', // Café brown
          light: '#FFFFFF',
        },
      });

      console.log(`Table ${table.tableNumber}:`);
      console.log(`  URL: ${url}`);
      console.log(`  QR Code generated (${qrDataURL.length} bytes)`);
      console.log('');
    }

    console.log('✨ QR code generation completed!');
    console.log('\n💡 Tip: Use the URLs above with any QR code generator to create printable codes.');
    console.log('   Or use the qrcode.react library in your admin panel to display them.');

    process.exit(0);
  } catch (error) {
    console.error('❌ QR generation failed:', error);
    process.exit(1);
  }
}

generateQRCodes();

