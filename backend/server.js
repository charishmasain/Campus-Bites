// CampusBites Backend - Express Server with MongoDB
const express = require('express');
const cors = require('cors');
const connectDB = require('./db');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Models
const User = require('./models/User');
const FoodItem = require('./models/FoodItem');
const Shop = require('./models/Shop');
const Order = require('./models/Order');
const Offer = require('./models/Offer');

// Middleware
app.use(cors());
app.use(express.json());

// Connect to MongoDB
connectDB();

// ========================
//  AUTH ROUTES
// ========================

// Signup
app.post('/api/auth/signup', async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ success: false, message: 'Email already registered' });
        }

        const user = new User({ name, email, password });
        await user.save();

        res.json({ success: true, user: { name: user.name, email: user.email } });
    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({ success: false, message: 'Server error during signup' });
    }
});

// Login
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email, password });
        if (user) {
            res.json({ success: true, user: { name: user.name, email: user.email } });
        } else {
            res.status(401).json({ success: false, message: 'Invalid email or password' });
        }
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ success: false, message: 'Server error during login' });
    }
});

// ========================
//  FOOD ROUTES
// ========================

// Get all food items (grouped by category)
app.get('/api/food', async (req, res) => {
    try {
        const items = await FoodItem.find();

        // Group by category to match the frontend foodData structure
        const grouped = {};
        items.forEach(item => {
            if (!grouped[item.category]) grouped[item.category] = [];
            grouped[item.category].push({
                id: item.itemId,
                name: item.name,
                image: item.image,
                shops: item.shops
            });
        });

        res.json(grouped);
    } catch (error) {
        console.error('Get food error:', error);
        res.status(500).json({ message: 'Error fetching food items' });
    }
});

// Get food items by category
app.get('/api/food/:category', async (req, res) => {
    try {
        const items = await FoodItem.find({ category: req.params.category });
        res.json(items.map(item => ({
            id: item.itemId,
            name: item.name,
            image: item.image,
            shops: item.shops
        })));
    } catch (error) {
        console.error('Get food by category error:', error);
        res.status(500).json({ message: 'Error fetching food items' });
    }
});

// Add a food item (admin)
app.post('/api/food', async (req, res) => {
    try {
        const { itemId, name, category, image, shops } = req.body;
        const food = new FoodItem({ itemId: itemId || `f${Date.now()}`, name, category, image, shops });
        await food.save();
        res.json({ success: true, food });
    } catch (error) {
        console.error('Add food error:', error);
        res.status(500).json({ success: false, message: 'Error adding food item' });
    }
});

// Update a food item (admin)
app.put('/api/food/:id', async (req, res) => {
    try {
        const food = await FoodItem.findOneAndUpdate(
            { itemId: req.params.id },
            req.body,
            { new: true }
        );
        if (!food) return res.status(404).json({ success: false, message: 'Food item not found' });
        res.json({ success: true, food });
    } catch (error) {
        console.error('Update food error:', error);
        res.status(500).json({ success: false, message: 'Error updating food item' });
    }
});

// Delete a food item (admin)
app.delete('/api/food/:id', async (req, res) => {
    try {
        const food = await FoodItem.findOneAndDelete({ itemId: req.params.id });
        if (!food) return res.status(404).json({ success: false, message: 'Food item not found' });
        res.json({ success: true, message: 'Food item deleted' });
    } catch (error) {
        console.error('Delete food error:', error);
        res.status(500).json({ success: false, message: 'Error deleting food item' });
    }
});

// ========================
//  SHOP ROUTES
// ========================

// Get all shops
app.get('/api/shops', async (req, res) => {
    try {
        const shops = await Shop.find();
        res.json(shops.map(s => ({
            id: s._id,
            name: s.name,
            location: s.location,
            timing: s.timing,
            isOpen: s.isOpen
        })));
    } catch (error) {
        console.error('Get shops error:', error);
        res.status(500).json({ message: 'Error fetching shops' });
    }
});

// Add a shop (admin)
app.post('/api/shops', async (req, res) => {
    try {
        const shop = new Shop(req.body);
        await shop.save();
        res.json({ success: true, shop: { id: shop._id, name: shop.name, location: shop.location, timing: shop.timing, isOpen: shop.isOpen } });
    } catch (error) {
        console.error('Add shop error:', error);
        res.status(500).json({ success: false, message: 'Error adding shop' });
    }
});

// Toggle shop status (admin)
app.put('/api/shops/:id/toggle', async (req, res) => {
    try {
        const shop = await Shop.findById(req.params.id);
        if (!shop) return res.status(404).json({ success: false, message: 'Shop not found' });

        shop.isOpen = !shop.isOpen;
        await shop.save();
        res.json({ success: true, shop: { id: shop._id, name: shop.name, isOpen: shop.isOpen } });
    } catch (error) {
        console.error('Toggle shop error:', error);
        res.status(500).json({ success: false, message: 'Error toggling shop status' });
    }
});

// ========================
//  ORDER ROUTES
// ========================

// Get all orders
app.get('/api/orders', async (req, res) => {
    try {
        const { status } = req.query;
        const filter = status ? { status } : {};
        const orders = await Order.find(filter).sort({ date: -1 });
        res.json(orders.map(o => ({
            id: o.orderId,
            customerName: o.customerName,
            customerEmail: o.customerEmail,
            items: o.items,
            total: o.total,
            status: o.status,
            date: o.date
        })));
    } catch (error) {
        console.error('Get orders error:', error);
        res.status(500).json({ message: 'Error fetching orders' });
    }
});

// Create an order (checkout)
app.post('/api/orders', async (req, res) => {
    try {
        const { customerName, customerEmail, customerPhone, items, total, pickupTime, paymentMethod } = req.body;

        const orderId = 'ORD' + Date.now().toString().slice(-6);
        const order = new Order({
            orderId,
            customerName,
            customerEmail,
            customerPhone,
            items,
            total,
            pickupTime,
            paymentMethod,
            status: 'pending'
        });
        await order.save();

        res.json({ success: true, order: { id: order.orderId, total: order.total, status: order.status } });
    } catch (error) {
        console.error('Create order error:', error);
        res.status(500).json({ success: false, message: 'Error creating order' });
    }
});

// Complete an order (admin)
app.put('/api/orders/:id/complete', async (req, res) => {
    try {
        const order = await Order.findOneAndUpdate(
            { orderId: req.params.id },
            { status: 'completed' },
            { new: true }
        );
        if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
        res.json({ success: true, message: 'Order marked as completed' });
    } catch (error) {
        console.error('Complete order error:', error);
        res.status(500).json({ success: false, message: 'Error completing order' });
    }
});

// ========================
//  OFFER ROUTES
// ========================

// Get all offers
app.get('/api/offers', async (req, res) => {
    try {
        const offers = await Offer.find().sort({ date: -1 });
        res.json(offers.map(o => ({
            id: o._id,
            title: o.title,
            description: o.description,
            date: o.date
        })));
    } catch (error) {
        console.error('Get offers error:', error);
        res.status(500).json({ message: 'Error fetching offers' });
    }
});

// Add an offer (admin)
app.post('/api/offers', async (req, res) => {
    try {
        const offer = new Offer(req.body);
        await offer.save();
        res.json({ success: true, offer: { id: offer._id, title: offer.title, description: offer.description } });
    } catch (error) {
        console.error('Add offer error:', error);
        res.status(500).json({ success: false, message: 'Error adding offer' });
    }
});

// Delete an offer (admin)
app.delete('/api/offers/:id', async (req, res) => {
    try {
        await Offer.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: 'Offer deleted' });
    } catch (error) {
        console.error('Delete offer error:', error);
        res.status(500).json({ success: false, message: 'Error deleting offer' });
    }
});

// ========================
//  DASHBOARD STATS (Admin)
// ========================
app.get('/api/dashboard', async (req, res) => {
    try {
        const totalOrders = await Order.countDocuments();
        const pendingOrders = await Order.countDocuments({ status: 'pending' });
        const totalFoodItems = await FoodItem.countDocuments();
        const totalShops = await Shop.countDocuments();
        const recentOrders = await Order.find().sort({ date: -1 }).limit(5);

        res.json({
            totalOrders,
            pendingOrders,
            totalFoodItems,
            totalShops,
            recentOrders: recentOrders.map(o => ({
                id: o.orderId,
                customerName: o.customerName,
                items: o.items,
                total: o.total,
                status: o.status,
                date: o.date
            }))
        });
    } catch (error) {
        console.error('Dashboard error:', error);
        res.status(500).json({ message: 'Error fetching dashboard data' });
    }
});

// ========================
//  SEED DATA ROUTE
// ========================
app.post('/api/seed', async (req, res) => {
    try {
        // Clear existing data
        await FoodItem.deleteMany({});
        await Shop.deleteMany({});
        await Order.deleteMany({});
        await Offer.deleteMany({});

        // Seed Shops
        const shops = await Shop.insertMany([
            { name: 'Easwari Canteen', location: 'Near BMS Block', timing: '7:30 AM - 5:00 PM', isOpen: true },
            { name: 'QCafe', location: 'Opposite of Library, Backside of Sports Complex', timing: '8:00 AM - 5:30 PM', isOpen: true },
            { name: 'QBite', location: 'Outside Campus', timing: '8:00 AM - 5:30 PM', isOpen: true },
            { name: 'Easwari Park Shop', location: 'Inside Easwari Park', timing: '7:30 AM - 5:00 PM', isOpen: true },
            { name: 'SRM Entrance Shop', location: 'Opposite of Admin Entrance', timing: '8:00 AM - 5:30 PM', isOpen: true }
        ]);

        // Seed Food Items
        const foodItems = [
            { itemId: 'm1', name: 'Veg Meals', category: 'meals', image: 'https://images.unsplash.com/photo-1742281257687-092746ad6021?w=400', shops: [{ name: 'Easwari Canteen', price: 80, available: true }] },
            { itemId: 'm2', name: 'Chicken Biryani', category: 'meals', image: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=400', shops: [{ name: 'Easwari Canteen', price: 120, available: false }] },
            { itemId: 'm3', name: 'Veg Fried Rice', category: 'meals', image: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400', shops: [{ name: 'Easwari Canteen', price: 70, available: true }, { name: 'QCafe', price: 75, available: true }] },
            { itemId: 'm4', name: 'Paneer Curry', category: 'meals', image: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=400', shops: [{ name: 'Easwari Canteen', price: 90, available: true }] },
            { itemId: 'm5', name: 'Naan', category: 'meals', image: 'https://maharajaroyaldining.com/wp-content/uploads/2024/05/Butter-Naan-4.webp', shops: [{ name: 'Easwari Canteen', price: 35, available: true }] },
            { itemId: 'm6', name: 'Butter Chicken', category: 'meals', image: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=400', shops: [{ name: 'Easwari Canteen', price: 130, available: true }] },
            { itemId: 'b1', name: 'Idli', category: 'breakfast', image: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=400', shops: [{ name: 'Easwari Canteen', price: 30, available: true }, { name: 'QCafe', price: 35, available: true }] },
            { itemId: 'b2', name: 'Dosa', category: 'breakfast', image: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=400', shops: [{ name: 'Easwari Canteen', price: 50, available: true }] },
            { itemId: 'b3', name: 'Poori', category: 'breakfast', image: 'https://images.unsplash.com/photo-1605719161691-5d9771fc144f?w=400', shops: [{ name: 'Easwari Canteen', price: 40, available: true }] },
            { itemId: 'b4', name: 'Paratha', category: 'breakfast', image: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400', shops: [{ name: 'Easwari Canteen', price: 45, available: true }] },
            { itemId: 's1', name: 'Burger', category: 'snacks', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400', shops: [{ name: 'QCafe', price: 50, available: true }, { name: 'Easwari Park Shop', price: 55, available: true }] },
            { itemId: 's2', name: 'Pizza Slice', category: 'snacks', image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400', shops: [{ name: 'QCafe', price: 60, available: true }] },
            { itemId: 's3', name: 'Sandwich', category: 'snacks', image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=400', shops: [{ name: 'QCafe', price: 45, available: false }] },
            { itemId: 's4', name: 'French Fries', category: 'snacks', image: 'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?w=400', shops: [{ name: 'QCafe', price: 40, available: true }, { name: 'Easwari Park Shop', price: 45, available: true }] },
            { itemId: 's5', name: 'Roll', category: 'snacks', image: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=400', shops: [{ name: 'QCafe', price: 55, available: true }] },
            { itemId: 'bev1', name: 'Cold Coffee', category: 'beverages', image: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=400', shops: [{ name: 'QBite', price: 60, available: true }, { name: 'QCafe', price: 65, available: true }] },
            { itemId: 'bev2', name: 'Fresh Juice', category: 'beverages', image: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=400', shops: [{ name: 'QBite', price: 50, available: true }, { name: 'Easwari Park Shop', price: 55, available: true }] },
            { itemId: 'bev3', name: 'Milkshake', category: 'beverages', image: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=400', shops: [{ name: 'QBite', price: 70, available: true }] },
            { itemId: 'bev4', name: 'Soft Drink', category: 'beverages', image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400', shops: [{ name: 'QBite', price: 35, available: true }, { name: 'SRM Entrance Shop', price: 40, available: true }] },
            { itemId: 'd1', name: 'Chocolate Cake', category: 'desserts', image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400', shops: [{ name: 'QCafe', price: 70, available: true }] },
            { itemId: 'd2', name: 'Ice Cream', category: 'desserts', image: 'https://images.unsplash.com/photo-1560008581-09826d1de69e?w=400', shops: [{ name: 'QCafe', price: 50, available: true }, { name: 'Easwari Park Shop', price: 55, available: true }] },
            { itemId: 'd3', name: 'Gulab Jamun', category: 'desserts', image: 'https://imgs.search.brave.com/_gmDSBOtTvYLvwDCc4JcdQLTq5_jpcNGSFNC9fXe-ec/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly90My5m/dGNkbi5uZXQvanBn/LzE2LzU4LzAwLzE0/LzM2MF9GXzE2NTgw/MDE0NzhfSmJnWHlz/VDZPS0lueEdBRFBO/d2kxdXRKSkNzUHJC/Q2ouanBn', shops: [{ name: 'Easwari Canteen', price: 40, available: true }] },
            { itemId: 'd4', name: 'Brownie', category: 'desserts', image: 'https://images.unsplash.com/photo-1600668623010-9fb9a3bcf554?w=400', shops: [{ name: 'QCafe', price: 65, available: true }] },
            { itemId: 't1', name: 'Lemon Tea', category: 'tea', image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400', shops: [{ name: 'QBite', price: 20, available: true }, { name: 'Easwari Canteen', price: 25, available: true }] },
            { itemId: 't2', name: 'Masala Chai', category: 'tea', image: 'https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?w=400', shops: [{ name: 'QBite', price: 25, available: false }] },
            { itemId: 't3', name: 'Green Tea', category: 'tea', image: 'https://images.unsplash.com/photo-1627435601361-ec25f5b1d0e5?w=400', shops: [{ name: 'QBite', price: 30, available: true }] },
            { itemId: 't4', name: 'Iced Tea', category: 'tea', image: 'https://images.unsplash.com/photo-1558160074-4d7d8bdf4256?w=400', shops: [{ name: 'QBite', price: 45, available: true }, { name: 'QCafe', price: 50, available: true }] }
        ];
        await FoodItem.insertMany(foodItems);

        // Seed Sample Orders
        const sampleOrders = [
            { orderId: 'ORD001', customerName: 'Rahul Kumar', items: [{ name: 'Veg Meals', quantity: 2 }, { name: 'Naan', quantity: 4 }], total: 300, status: 'pending', date: new Date('2026-04-19T10:30:00') },
            { orderId: 'ORD002', customerName: 'Priya Sharma', items: [{ name: 'Chicken Biryani', quantity: 1 }, { name: 'Cold Coffee', quantity: 2 }], total: 240, status: 'completed', date: new Date('2026-04-19T09:15:00') },
            { orderId: 'ORD003', customerName: 'Arun Patel', items: [{ name: 'Burger', quantity: 3 }, { name: 'French Fries', quantity: 2 }, { name: 'Fresh Juice', quantity: 3 }], total: 385, status: 'pending', date: new Date('2026-04-19T11:45:00') },
            { orderId: 'ORD004', customerName: 'Sneha Reddy', items: [{ name: 'Idli', quantity: 2 }, { name: 'Dosa', quantity: 1 }, { name: 'Masala Chai', quantity: 2 }], total: 160, status: 'completed', date: new Date('2026-04-18T08:20:00') },
            { orderId: 'ORD005', customerName: 'Vikram Singh', items: [{ name: 'Pizza Slice', quantity: 2 }, { name: 'Chocolate Cake', quantity: 1 }, { name: 'Milkshake', quantity: 2 }], total: 330, status: 'pending', date: new Date('2026-04-19T12:00:00') }
        ];
        await Order.insertMany(sampleOrders);

        res.json({
            success: true,
            message: 'Database seeded successfully!',
            counts: {
                shops: shops.length,
                foodItems: foodItems.length,
                orders: sampleOrders.length
            }
        });
    } catch (error) {
        console.error('Seed error:', error);
        res.status(500).json({ success: false, message: 'Error seeding database' });
    }
});

// Serve frontend static files
const path = require('path');
app.use(express.static(path.join(__dirname, '../frontend')));

// Root
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
