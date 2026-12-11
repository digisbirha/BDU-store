import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcryptjs from 'bcryptjs';
import User from '../models/User.js';
import Category from '../models/Category.js';
import Item from '../models/Item.js';
import Inventory from '../models/Inventory.js';
import Asset from '../models/Asset.js';
import connectDB from './db.js';
import { ROLE_PERMISSIONS, ROLES } from './roles.js';
import { DEPARTMENTS } from '../../../shared/departments.js';

dotenv.config();

const importData = async () => {
  try {
    await connectDB();

    const users = [
      {
        name: 'Abebe Kebede',
        email: 'user@bdu.edu.et',
        passwordEnvironmentVariable: 'SEED_REQUESTER_PASSWORD',
        role: ROLES.REQUESTER,
        department: 'Operations'
      },
      {
        name: 'System Administrator',
        email: 'admin@bdu.edu.et',
        passwordEnvironmentVariable: 'SEED_ADMIN_PASSWORD',
        role: ROLES.ADMIN,
        department: 'Administration'
      },
      {
        name: 'Mekonnen Alemu',
        email: 'store@bdu.edu.et',
        passwordEnvironmentVariable: 'SEED_STOREKEEPER_PASSWORD',
        role: ROLES.STOREKEEPER,
        department: 'Store'
      },
      {
        name: 'Eyob Teshome',
        email: 'pradmin@bdu.edu.et',
        passwordEnvironmentVariable: 'SEED_PROPERTY_ADMIN_PASSWORD',
        role: ROLES.PROPERTY_ADMIN,
        department: 'Property Administration'
      },
      {
        name: 'Dr. Melese',
        email: 'head@bdu.edu.et',
        passwordEnvironmentVariable: 'SEED_HEAD_PASSWORD',
        role: ROLES.HEAD,
        department: 'Academic Affairs'
      },
      {
        name: 'Selam Tesfaye',
        email: 'clerk@bdu.edu.et',
        passwordEnvironmentVariable: 'SEED_CLERK_PASSWORD',
        role: ROLES.CLERK,
        department: 'Records'
      }
    ];

    const invalidDepartments = users.map(({ department }) => department).filter((department) => !DEPARTMENTS.includes(department));
    if (invalidDepartments.length) throw new Error(`Seeder contains unsupported departments: ${invalidDepartments.join(', ')}`);

    const configuredUsers = [];
    for (const user of users) {
      const seedPassword = process.env[user.passwordEnvironmentVariable];
      if (!seedPassword) {
        console.info(`Skipping seed account for role ${user.role}; ${user.passwordEnvironmentVariable} is not configured.`);
        continue;
      }
      if (seedPassword.length < 12) throw new Error(`${user.passwordEnvironmentVariable} must contain at least 12 characters.`);
      const { passwordEnvironmentVariable, ...userDetails } = user;
      const seededUser = { ...userDetails, password: await bcryptjs.hash(seedPassword, 12) };
      configuredUsers.push(seededUser);
      await User.findOneAndUpdate(
        { email: user.email },
        { $setOnInsert: { ...seededUser, permissions: [...ROLE_PERMISSIONS[user.role]], isActive: true, requestedRole: user.role, status: 'active' } },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, runValidators: true },
      );
    }
    if (!configuredUsers.length) throw new Error('Configure at least one SEED_*_PASSWORD value before seeding accounts.');
    const fixtureItems = await Item.find({ $or: [{ name: { $regex: /^(security-|debug-)/i } }, { code: { $regex: /^(security-|debug-)/i } }] }).select('_id').lean();
    if (fixtureItems.length) {
      const fixtureItemIds = fixtureItems.map(({ _id }) => _id);
      await Promise.all([
        Inventory.deleteMany({ item: { $in: fixtureItemIds } }),
        Asset.deleteMany({ item: { $in: fixtureItemIds } }),
        Item.deleteMany({ _id: { $in: fixtureItemIds } }),
      ]);
    }
    const catalog = {
      'Office and Stationery': [
        ['A4 Copy Paper', 'OFF-PAPER-A4', 'ream'],
        ['Ballpoint Pen', 'OFF-PEN-BLUE', 'piece'],
        ['Pencil', 'OFF-PENCIL-GRAPHITE', 'piece'],
        ['Notebook', 'OFF-NOTEBOOK-A5', 'piece'],
        ['Envelope', 'OFF-ENVELOPE-A4', 'piece'],
        ['Stapler', 'OFF-STAPLER', 'piece'],
        ['Staple Pins', 'OFF-STAPLE-PINS', 'box'],
        ['Permanent Marker', 'OFF-MARKER-BLACK', 'piece'],
        ['Lever Arch File', 'OFF-FILE-LA', 'piece'],
      ],
      'Teaching and Laboratory': [
        ['Laboratory Gloves', 'LAB-GLOVES', 'box'],
        ['Safety Goggles', 'LAB-GOGGLES', 'piece'],
        ['Laboratory Coat', 'LAB-COAT', 'piece'],
        ['Scientific Calculator', 'LAB-CALCULATOR', 'piece'],
        ['Chalk', 'LAB-CHALK', 'box'],
        ['Whiteboard Eraser', 'LAB-WB-ERASER', 'piece'],
        ['Graph Paper', 'LAB-GRAPH-PAPER', 'pack'],
        ['Whiteboard Marker', 'LAB-WB-MARKER', 'piece'],
      ],
      'IT and Electronics': [
        ['USB Keyboard', 'IT-KEYBOARD', 'piece'],
        ['Computer Mouse', 'IT-MOUSE', 'piece'],
        ['USB Flash Drive', 'IT-USB-FLASH', 'piece'],
        ['Printer Toner', 'IT-PRINTER-TONER', 'cartridge'],
        ['Printer Ink Cartridge', 'IT-PRINTER-INK', 'cartridge'],
        ['HDMI Cable', 'IT-HDMI', 'piece'],
        ['Network Cable', 'IT-NETWORK-CABLE', 'meter'],
      ],
      'Maintenance and Facilities': [
        ['LED Bulb', 'FAC-LED-BULB', 'piece'],
        ['Cleaning Liquid', 'FAC-CLEAN-LIQUID', 'liter'],
        ['Hand Soap', 'FAC-HAND-SOAP', 'bottle'],
        ['Car Engine Oil', 'FAC-CAR-ENGINE-OIL', 'liter'],
        ['Hydraulic Oil', 'FAC-HYDRAULIC-OIL', 'liter'],
        ['Brake Fluid', 'FAC-BRAKE-FLUID', 'liter'],
        ['Lubricating Grease', 'FAC-LUBRICATING-GREASE', 'kilogram'],
        ['Electrical Tape', 'FAC-ELECTRICAL-TAPE', 'roll'],
      ],
      'Fixed Assets': [
        ['Personal Computer', 'AST-PERSONAL-COMPUTER', 'piece', 'non_consumable'],
        ['Desktop Computer', 'AST-DESKTOP-COMPUTER', 'piece', 'non_consumable'],
        ['Laptop Computer', 'AST-LAPTOP-COMPUTER', 'piece', 'non_consumable'],
        ['Office Desk', 'AST-OFFICE-DESK', 'piece', 'non_consumable'],
        ['Office Chair', 'AST-OFFICE-CHAIR', 'piece', 'non_consumable'],
        ['Printer', 'AST-PRINTER', 'piece', 'non_consumable'],
        ['Laser Printer', 'AST-LASER-PRINTER', 'piece', 'non_consumable'],
        ['Data Projector', 'AST-DATA-PROJECTOR', 'piece', 'non_consumable'],
        ['Filing Cabinet', 'AST-FILING-CABINET', 'piece', 'non_consumable'],
      ],
    };

    for (const [categoryName, entries] of Object.entries(catalog)) {
      const category = await Category.findOneAndUpdate(
        { name: categoryName },
        { $set: { isActive: true }, $setOnInsert: { description: `BDU ${categoryName.toLowerCase()} materials` } },
        { upsert: true, returnDocument: 'after' },
      );
      for (const [name, code, unit, materialType = 'consumable'] of entries) {
        const item = await Item.findOneAndUpdate(
          { code },
          { $set: { name, unit, category: category._id, materialType, isActive: true } },
          { upsert: true, returnDocument: 'after' },
        );
        if (materialType === 'consumable') {
          await Inventory.updateOne(
            { item: item._id },
            { $set: { quantityOnHand: 200, location: 'Main Store' }, $setOnInsert: { reorderLevel: 10 } },
            { upsert: true },
          );
        }
      }
    }
    const fixedAssetItems = await Item.find({ materialType: 'non_consumable', isActive: true }).select('_id code category').lean();
    for (const item of fixedAssetItems) {
      await Asset.deleteOne({ assetTag: `DEMO-${item.code}` });
      await Promise.all(Array.from({ length: 200 }, (_, index) => Asset.findOneAndUpdate(
        { assetTag: `DEMO-${item.code}-${String(index + 1).padStart(3, '0')}` },
        { $setOnInsert: { assetTag: `DEMO-${item.code}-${String(index + 1).padStart(3, '0')}`, serialNumber: `SN-${item.code}-${String(index + 1).padStart(3, '0')}`, item: item._id, category: item.category, location: 'Main Store', status: 'available', condition: 'new' } },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
      )));
    }
    const itemCodes = Object.values(catalog).flat().map(([, code]) => code);
    const [seededUserRecords, seededCategories, seededItems, seededInventory] = await Promise.all([
      User.find({ email: { $in: configuredUsers.map(({ email }) => email) } }).select('role department').lean(),
      Category.countDocuments({ name: { $in: Object.keys(catalog) } }),
      Item.countDocuments({ code: { $in: itemCodes } }),
      Inventory.countDocuments({ item: { $in: await Item.find({ code: { $in: itemCodes } }).distinct('_id') } }),
    ]);
    const seededUsers = seededUserRecords.length;
    const roles = [...new Set(seededUserRecords.map(({ role }) => role))];
    const departments = [...new Set(seededUserRecords.map(({ department }) => department).filter(Boolean))];

    console.log(`Database seeded successfully: ${seededUsers} users, ${seededCategories} categories, ${seededItems} items, ${seededInventory} inventory records.`);
    console.log(`Roles: ${roles.join(', ')}`);
    console.log(`Departments: ${departments.join(', ')}`);
  } catch (error) {
    console.error(`Error with Seeder: ${error.message}`);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
};

importData();