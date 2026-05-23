const mongoose = require('mongoose');

const shopEntrySchema = new mongoose.Schema({
    name: { type: String, required: true },
    price: { type: Number, required: true },
    available: { type: Boolean, default: true }
}, { _id: false });

const foodItemSchema = new mongoose.Schema({
    itemId: {
        type: String,
        required: true,
        unique: true
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    category: {
        type: String,
        required: true,
        enum: ['meals', 'breakfast', 'snacks', 'beverages', 'desserts', 'tea']
    },
    image: {
        type: String,
        default: ''
    },
    shops: [shopEntrySchema]
}, { timestamps: true });

module.exports = mongoose.model('FoodItem', foodItemSchema);
