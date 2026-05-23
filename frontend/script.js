// CampusBites - Main JavaScript File

// Backend API URL
const API_BASE_URL = 'http://localhost:3000/api';

// Food Data - Now fetched from API dynamically
let foodData = {
    meals: [], breakfast: [], snacks: [], beverages: [], desserts: [], tea: []
};

// Helper function to get items for a specific shop
function getItemsForShop(shopName) {
    const allItems = [...(foodData.meals||[]), ...(foodData.breakfast||[]), ...(foodData.snacks||[]), ...(foodData.beverages||[]), ...(foodData.desserts||[]), ...(foodData.tea||[])];
    return allItems.filter(item => item.shops && item.shops.some(shop => shop.name === shopName)).map(item => {
        const targetShop = item.shops.find(s => s.name === shopName);
        return {
            ...item,
            shop: shopName,
            price: targetShop.price,
            available: targetShop.available
        };
    });
}

// Shop Data - Now fetched from API dynamically
let shopData = {};

async function loadDataFromAPI() {
    try {
        const [foodRes, shopsRes] = await Promise.all([
            fetch(`${API_BASE_URL}/food`).then(r => r.json()),
            fetch(`${API_BASE_URL}/shops`).then(r => r.json())
        ]);
        
        if (foodRes) foodData = foodRes;
        
        if (shopsRes) {
            shopData = {};
            shopsRes.forEach(shop => {
                let shopKey = shop.name.toLowerCase().replace(/[^a-z0-9]/g, '');
                // Special cases for existing keys mapped from names
                if(shop.name === 'Easwari Canteen') shopKey = 'maincanteen';
                if(shop.name === 'QCafe') shopKey = 'snackcorner';
                if(shop.name === 'QBite') shopKey = 'juicehub';

                shopData[shopKey] = {
                    name: shop.name,
                    image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400', // default cover
                    location: shop.location,
                    timing: shop.timing,
                    isOpen: shop.isOpen,
                    items: getItemsForShop(shop.name)
                };
                
                // Specific hardcoded images for known shops to maintain frontend appearance
                if (shop.name === 'Easwari Canteen') shopData[shopKey].image = 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400';
                if (shop.name === 'QCafe') shopData[shopKey].image = 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=400';
                if (shop.name === 'QBite') shopData[shopKey].image = 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400';
            });
        }
    } catch(err) {
        console.error("Failed to load data from API", err);
    }
}

// Cart Management
class Cart {
    constructor() {
        this.items = this.loadCart();
    }

    loadCart() {
        const saved = localStorage.getItem('campusbites_cart');
        return saved ? JSON.parse(saved) : [];
    }

    saveCart() {
        localStorage.setItem('campusbites_cart', JSON.stringify(this.items));
        this.updateCartBadge();
    }

    addItem(item) {
        const existing = this.items.find(i => i.id === item.id);
        if (existing) {
            existing.quantity += item.quantity;
        } else {
            this.items.push(item);
        }
        this.saveCart();
        showToast('Item added to cart!', 'success');
    }

    removeItem(itemId) {
        this.items = this.items.filter(i => i.id !== itemId);
        this.saveCart();
    }

    updateQuantity(itemId, quantity) {
        const item = this.items.find(i => i.id === itemId);
        if (item) {
            item.quantity = quantity;
            if (item.quantity <= 0) {
                this.removeItem(itemId);
            } else {
                this.saveCart();
            }
        }
    }

    clear() {
        this.items = [];
        this.saveCart();
    }

    getTotal() {
        return this.items.reduce((total, item) => total + (item.price * item.quantity), 0);
    }

    getCount() {
        return this.items.reduce((count, item) => count + item.quantity, 0);
    }

    updateCartBadge() {
        const badges = document.querySelectorAll('.cart-badge');
        const count = this.getCount();
        badges.forEach(badge => {
            badge.textContent = count;
            badge.style.display = count > 0 ? 'block' : 'none';
        });
    }
}

// Initialize Cart
const cart = new Cart();

// Auth Management (now uses backend API)
class Auth {
    static isLoggedIn() {
        return localStorage.getItem('campusbites_user') !== null;
    }

    static getUser() {
        const user = localStorage.getItem('campusbites_user');
        return user ? JSON.parse(user) : null;
    }

    static setUser(user) {
        localStorage.setItem('campusbites_user', JSON.stringify(user));
    }

    // Alias for backward compatibility
    static login(user) {
        Auth.setUser(user);
    }

    static logout() {
        localStorage.removeItem('campusbites_user');
    }

    static async signup(name, email, password) {
        try {
            const res = await fetch(`${API_BASE_URL}/auth/signup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password })
            });
            return await res.json();
        } catch (error) {
            console.error('Signup API error:', error);
            return { success: false, message: 'Server not reachable. Please try again.' };
        }
    }

    static async validateLogin(email, password) {
        try {
            const res = await fetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            return await res.json();
        } catch (error) {
            console.error('Login API error:', error);
            return { success: false, message: 'Server not reachable. Please try again.' };
        }
    }
}

// Toast Notification
function showToast(message, type = 'success') {
    let toast = document.querySelector('.toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'toast';
        document.body.appendChild(toast);
    }

    const icon = type === 'success' ? 'check-circle' : 'exclamation-circle';
    toast.innerHTML = `<i class="fas fa-${icon}"></i> ${message}`;
    toast.className = `toast ${type} show`;

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Form Validation
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function validatePassword(password) {
    return password.length >= 6;
}

function validatePhone(phone) {
    const re = /^\d{10}$/;
    return re.test(phone);
}

// Shop Status Check
function isShopOpen(timing) {
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();
    
    const [startStr, endStr] = timing.split(' - ');
    const startTime = parseTime(startStr);
    const endTime = parseTime(endStr);
    
    return currentTime >= startTime && currentTime <= endTime;
}

function parseTime(timeStr) {
    const [time, period] = timeStr.split(' ');
    let [hours, minutes] = time.split(':').map(Number);
    
    if (period === 'PM' && hours !== 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
    
    return hours * 60 + (minutes || 0);
}

// Render Food Card
function createFoodCard(item) {
    const isAvailable = item.available !== false;
    return `
        <div class="food-card" data-id="${item.id}">
            <img src="${item.image}" alt="${item.name}" onerror="this.src='https://via.placeholder.com/400x300/ff6b00/ffffff?text=${encodeURIComponent(item.name)}'">
            <div class="food-card-content">
                <h3>${item.name}</h3>
                <div class="price">₹${item.price}</div>
                <div class="shop-name"><i class="fas fa-store"></i> ${item.shop}</div>
                <div class="availability ${isAvailable ? 'available' : 'unavailable'}">
                    <i class="fas fa-${isAvailable ? 'check-circle' : 'times-circle'}"></i>
                    ${isAvailable ? 'Available' : 'Not Available'}
                </div>
                ${isAvailable ? `
                    <div class="quantity-controls">
                        <button class="qty-btn" onclick="updateQuantity('${item.id}', -1)" ${!isAvailable ? 'disabled' : ''}>-</button>
                        <span class="qty-display" id="qty-${item.id}">1</span>
                        <button class="qty-btn" onclick="updateQuantity('${item.id}', 1)" ${!isAvailable ? 'disabled' : ''}>+</button>
                    </div>
                    <button class="add-to-cart-btn" onclick="addToCart('${item.id}', '${item.name}', ${item.price}, '${item.image}', '${item.shop}')" ${!isAvailable ? 'disabled' : ''}>
                        <i class="fas fa-cart-plus"></i> Add to Cart
                    </button>
                ` : '<button class="add-to-cart-btn" disabled>Out of Stock</button>'}
            </div>
        </div>
    `;
}

// Create food card for category pages with shop selection
function createCategoryFoodCard(item) {
    const availableShops = item.shops.filter(shop => shop.available);
    const hasAvailableShops = availableShops.length > 0;
    const lowestPrice = Math.min(...item.shops.map(s => s.price));
    
    let shopSelector = '';
    if (availableShops.length === 1) {
        shopSelector = `<div class="shop-info-text"><i class="fas fa-store"></i> Available at: ${availableShops[0].name} (₹${availableShops[0].price})</div>`;
    } else if (availableShops.length > 1) {
        shopSelector = `
            <div class="shop-selector">
                <label><i class="fas fa-store"></i> Select Shop:</label>
                <select id="shop-select-${item.id}" onchange="updateShopSelection('${item.id}', this.value)">
                    ${availableShops.map(shop => `<option value="${shop.name}" data-price="${shop.price}">${shop.name} - ₹${shop.price}</option>`).join('')}
                </select>
            </div>
            <div class="price" id="price-${item.id}">₹${availableShops[0].price}</div>
        `;
    }
    
    return `
        <div class="food-card" data-id="${item.id}">
            <img src="${item.image}" alt="${item.name}" onerror="this.src='https://via.placeholder.com/400x300/ff6b00/ffffff?text=${encodeURIComponent(item.name)}'">
            <div class="food-card-content">
                <h3>${item.name}</h3>
                ${availableShops.length <= 1 ? `<div class="price">₹${hasAvailableShops ? availableShops[0].price : lowestPrice}</div>` : ''}
                ${shopSelector}
                <div class="availability ${hasAvailableShops ? 'available' : 'unavailable'}">
                    <i class="fas fa-${hasAvailableShops ? 'check-circle' : 'times-circle'}"></i>
                    ${hasAvailableShops ? `Available at ${availableShops.length} shop${availableShops.length > 1 ? 's' : ''}` : 'Not Available'}
                </div>
                ${hasAvailableShops ? `
                    <div class="quantity-controls">
                        <button class="qty-btn" onclick="updateQuantity('${item.id}', -1)">-</button>
                        <span class="qty-display" id="qty-${item.id}">1</span>
                        <button class="qty-btn" onclick="updateQuantity('${item.id}', 1)">+</button>
                    </div>
                    <button class="add-to-cart-btn" onclick="addToCartFromCategory('${item.id}', '${item.name}', '${item.image}')">
                        <i class="fas fa-cart-plus"></i> Add to Cart
                    </button>
                ` : '<button class="add-to-cart-btn" disabled>Out of Stock</button>'}
            </div>
        </div>
    `;
}

// Update price when shop is selected
function updateShopSelection(itemId, shopName) {
    const item = findItemById(itemId);
    if (item) {
        const shop = item.shops.find(s => s.name === shopName);
        if (shop) {
            const priceElement = document.getElementById(`price-${itemId}`);
            if (priceElement) {
                priceElement.textContent = `₹${shop.price}`;
            }
        }
    }
}

// Find item by ID across all categories
function findItemById(itemId) {
    const allItems = [...foodData.meals, ...foodData.breakfast, ...foodData.snacks, ...foodData.beverages, ...foodData.desserts, ...foodData.tea];
    return allItems.find(item => item.id === itemId);
}

// Quantity Management
const quantities = {};

function updateQuantity(itemId, change) {
    if (!quantities[itemId]) quantities[itemId] = 1;
    quantities[itemId] += change;
    if (quantities[itemId] < 1) quantities[itemId] = 1;
    
    const display = document.getElementById(`qty-${itemId}`);
    if (display) display.textContent = quantities[itemId];
}

function addToCart(id, name, price, image, shop) {
    // Check if user is logged in
    if (!Auth.isLoggedIn()) {
        showToast('Please login to add items to cart', 'error');
        setTimeout(() => window.location.href = 'login.html', 1500);
        return;
    }
    const quantity = quantities[id] || 1;
    cart.addItem({ id, name, price, image, quantity, shop });
    quantities[id] = 1;
    const display = document.getElementById(`qty-${id}`);
    if (display) display.textContent = 1;
    showToast(`${name} from ${shop} added to cart!`, 'success');
}

// Add to cart from category page with shop selection
function addToCartFromCategory(id, name, image) {
    // Check if user is logged in
    if (!Auth.isLoggedIn()) {
        showToast('Please login to add items to cart', 'error');
        setTimeout(() => window.location.href = 'login.html', 1500);
        return;
    }
    
    const item = findItemById(id);
    if (!item) return;
    
    const shopSelect = document.getElementById(`shop-select-${id}`);
    let selectedShop, price;
    
    if (shopSelect) {
        selectedShop = shopSelect.value;
        const shopData = item.shops.find(s => s.name === selectedShop);
        price = shopData ? shopData.price : item.shops[0].price;
    } else {
        // Only one shop available
        const availableShop = item.shops.find(s => s.available);
        if (!availableShop) {
            showToast('Item not available', 'error');
            return;
        }
        selectedShop = availableShop.name;
        price = availableShop.price;
    }
    
    const quantity = quantities[id] || 1;
    cart.addItem({ id, name, price, image, quantity, shop: selectedShop });
    quantities[id] = 1;
    const display = document.getElementById(`qty-${id}`);
    if (display) display.textContent = 1;
    showToast(`${name} from ${selectedShop} added to cart!`, 'success');
}

// Render Category Page
function renderCategory(category) {
    const container = document.getElementById('food-grid');
    console.log('renderCategory called for:', category);
    console.log('Container element:', container);
    
    if (!container) {
        console.error('food-grid container not found!');
        return;
    }
    
    const items = foodData[category] || [];
    console.log('Number of items found:', items.length);
    console.log('Items:', items);
    
    container.innerHTML = items.map(item => createCategoryFoodCard(item)).join('');
    console.log('Category page rendered successfully');
}

// Render Shop Page
function renderShop(shopKey) {
    const shop = shopData[shopKey];
    if (!shop) return;
    
    const isOpen = shop.isOpen; // Use dynamic status instead of isShopOpen time check, or combine them? Admins want explicit control.
    
    const header = document.getElementById('shop-header');
    if (header) {
        header.innerHTML = `
            <div class="shop-header-content">
                <img src="${shop.image}" alt="${shop.name}">
                <div class="shop-header-info">
                    <h1>${shop.name}</h1>
                    <p><i class="fas fa-map-marker-alt"></i> ${shop.location}</p>
                    <p><i class="fas fa-clock"></i> ${shop.timing}</p>
                    <span class="status-badge ${isOpen ? 'status-open' : 'status-closed'}">
                        ${isOpen ? 'Open' : 'Closed'}
                    </span>
                </div>
            </div>
        `;
    }
    
    const container = document.getElementById('food-grid');
    if (container) {
        container.innerHTML = shop.items.map(item => createFoodCard({...item, available: isOpen && item.available})).join('');
    }
}

// Render Featured Shops on index.html
function renderFeaturedShops() {
    const container = document.getElementById('featured-shops-grid');
    if (!container) return;
    
    const shopKeys = Object.keys(shopData);
    
    container.innerHTML = shopKeys.map(key => {
        const shop = shopData[key];
        const isStandard = ['maincanteen', 'snackcorner', 'juicehub'].includes(key);
        const shopUrl = isStandard ? `${key}.html` : `#`;
        
        return `
            <a href="${shopUrl}" class="shop-card" ${!isStandard ? 'onclick="showToast(\'Shop details page coming soon!\', \'info\'); return false;"' : ''}>
                <img src="${shop.image}" alt="${shop.name}" onerror="this.src='https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400'">
                <div class="shop-card-content">
                    <div class="shop-card-header">
                        <h3>${shop.name}</h3>
                        <span class="status-badge ${shop.isOpen ? 'status-open' : 'status-closed'}">${shop.isOpen ? 'Open' : 'Closed'}</span>
                    </div>
                    <div class="shop-info">
                        <i class="fas fa-map-marker-alt"></i> ${shop.location}
                    </div>
                    <div class="shop-info">
                        <i class="fas fa-clock"></i> ${shop.timing}
                    </div>
                </div>
            </a>
        `;
    }).join('');
}

// Render Cart Page
function renderCart() {
    const container = document.getElementById('cart-items');
    const summary = document.getElementById('cart-summary');
    
    if (!container) return;
    
    if (cart.items.length === 0) {
        container.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-shopping-cart"></i>
                <h3>Your cart is empty</h3>
                <a href="index.html" class="btn-primary">Browse Food</a>
            </div>
        `;
        if (summary) summary.style.display = 'none';
        return;
    }
    
    container.innerHTML = cart.items.map(item => `
        <div class="cart-item" data-id="${item.id}">
            <img src="${item.image}" alt="${item.name}" onerror="this.src='https://via.placeholder.com/100x100/ff6b00/ffffff?text=${encodeURIComponent(item.name)}'">
            <div class="cart-item-details">
                <h3>${item.name}</h3>
                <div class="shop-name"><i class="fas fa-store"></i> ${item.shop || 'Unknown Shop'}</div>
                <div class="price">₹${item.price}</div>
            </div>
            <div class="cart-item-actions">
                <div class="quantity-controls">
                    <button class="qty-btn" onclick="updateCartQuantity('${item.id}', -1)">-</button>
                    <span class="qty-display">${item.quantity}</span>
                    <button class="qty-btn" onclick="updateCartQuantity('${item.id}', 1)">+</button>
                </div>
                <button class="remove-item-btn" onclick="removeFromCart('${item.id}')">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
    
    if (summary) {
        summary.style.display = 'block';
        const total = cart.getTotal();
        
        summary.innerHTML = `
            <div class="cart-summary-row total">
                <span>Total</span>
                <span>₹${total}</span>
            </div>
            <button class="checkout-btn" onclick="window.location.href='checkout.html'">
                Proceed to Checkout
            </button>
        `;
    }
}

function updateCartQuantity(itemId, change) {
    const item = cart.items.find(i => i.id === itemId);
    if (item) {
        cart.updateQuantity(itemId, item.quantity + change);
        renderCart();
    }
}

function removeFromCart(itemId) {
    cart.removeItem(itemId);
    renderCart();
}

function clearCart() {
    if (confirm('Are you sure you want to clear your cart?')) {
        cart.clear();
        renderCart();
        showToast('Cart cleared', 'success');
    }
}

// Render Checkout Page
function renderCheckout() {
    const orderSummary = document.getElementById('order-summary');
    if (!orderSummary) return;
    
    if (cart.items.length === 0) {
        window.location.href = 'cart.html';
        return;
    }
    
    const total = cart.getTotal();
    
    orderSummary.innerHTML = `
        <h3>Order Summary</h3>
        ${cart.items.map(item => `
            <div class="order-item">
                <span>${item.name} x${item.quantity}<br><small style="color: var(--text-muted);"><i class="fas fa-store"></i> ${item.shop || 'Unknown Shop'}</small></span>
                <span>₹${item.price * item.quantity}</span>
            </div>
        `).join('')}
        <div class="order-total">
            <span>Total</span>
            <span>₹${total}</span>
        </div>
    `;
}

// Handle Checkout Form
async function handleCheckoutSubmit(e) {
    e.preventDefault();
    
    const name = document.getElementById('name').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const pickupTime = document.getElementById('pickup-time').value;
    
    let isValid = true;
    
    // Validate name
    if (name.length < 2) {
        showFieldError('name', 'Please enter a valid name');
        isValid = false;
    } else {
        clearFieldError('name');
    }
    
    // Validate phone
    if (!validatePhone(phone)) {
        showFieldError('phone', 'Please enter a valid 10-digit phone number');
        isValid = false;
    } else {
        clearFieldError('phone');
    }
    
    // Validate pickup time
    if (!pickupTime) {
        showFieldError('pickup-time', 'Please select a pickup time');
        isValid = false;
    } else {
        clearFieldError('pickup-time');
    }
    
    if (isValid) {
        try {
            const user = Auth.getUser();
            const paymentMethodInput = document.querySelector('input[name="paymentMethod"]:checked');
            const paymentMethod = paymentMethodInput ? paymentMethodInput.value : 'online';
            
            const orderData = {
                customerName: name,
                customerEmail: user ? user.email : '',
                customerPhone: phone,
                items: cart.items.map(i => ({ name: i.name, quantity: i.quantity, price: i.price, shop: i.shop })),
                total: cart.getTotal(),
                pickupTime: pickupTime,
                paymentMethod: paymentMethod
            };

            // If Pay Online, redirect to payment page
            if (paymentMethod === 'online') {
                sessionStorage.setItem('pendingOrder', JSON.stringify(orderData));
                window.location.href = 'payment.html';
                return;
            }

            // Pay on Pickup — place order directly
            await placeOrder(orderData, name, pickupTime, paymentMethod);
        } catch (error) {
            console.error('Order submit error:', error);
            showToast('Server error. Please try again.', 'error');
        }
    }
}

// Shared order placement function
async function placeOrder(orderData, name, pickupTime, paymentMethod) {
    const res = await fetch(`${API_BASE_URL}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData)
    });
    const result = await res.json();

    if (result.success) {
        const container = document.querySelector('.checkout-container') || document.getElementById('payment-page-content');
        if (container) {
            let paymentDisplay = paymentMethod;
            if (paymentMethod === 'online') paymentDisplay = 'Online Payment';
            else if (paymentMethod === 'pay_on_pickup') paymentDisplay = 'Pay on Pickup';
            container.innerHTML = `
                <div class="confirmation-message">
                    <i class="fas fa-check-circle"></i>
                    <h2>Order Confirmed!</h2>
                    <p>Thank you ${name}! Your order <strong>#${result.order.id}</strong> has been placed successfully.</p>
                    <p>Pickup time: ${pickupTime}</p>
                    <p>Payment: <strong>${paymentDisplay}</strong></p>
                    <a href="index.html" class="btn-primary">Back to Home</a>
                </div>
            `;
        }
        cart.clear();
    } else {
        showToast('Failed to place order. Please try again.', 'error');
    }
}

function showFieldError(fieldId, message) {
    const field = document.getElementById(fieldId);
    if (field) {
        field.parentElement.classList.add('error');
        const errorEl = field.parentElement.querySelector('.error-message');
        if (errorEl) errorEl.textContent = message;
    }
}

function clearFieldError(fieldId) {
    const field = document.getElementById(fieldId);
    if (field) {
        field.parentElement.classList.remove('error');
    }
}

// Handle Login Form
async function handleLoginSubmit(e) {
    e.preventDefault();
    
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    
    console.log('Login attempt:', email);
    
    let isValid = true;
    
    if (!validateEmail(email)) {
        showFieldError('email', 'Please enter a valid email');
        isValid = false;
    } else {
        clearFieldError('email');
    }
    
    if (!validatePassword(password)) {
        showFieldError('password', 'Password must be at least 6 characters');
        isValid = false;
    } else {
        clearFieldError('password');
    }
    
    if (isValid) {
        console.log('Validating login...');
        const result = await Auth.validateLogin(email, password);
        console.log('Login result:', result);
        
        if (result.success) {
            Auth.setUser(result.user);
            console.log('User logged in:', result.user);
            showToast('Login successful! Redirecting...', 'success');
            setTimeout(() => {
                console.log('Redirecting to index.html');
                window.location.href = 'index.html';
            }, 1500);
        } else {
            console.log('Login failed:', result.message);
            showToast(result.message, 'error');
        }
    }
}

// Handle Signup Form
async function handleSignupSubmit(e) {
    e.preventDefault();
    
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirm-password').value;
    
    console.log('Signup attempt:', name, email);
    
    let isValid = true;
    
    if (name.length < 2) {
        showFieldError('name', 'Please enter your full name');
        isValid = false;
    } else {
        clearFieldError('name');
    }
    
    if (!validateEmail(email)) {
        showFieldError('email', 'Please enter a valid email');
        isValid = false;
    } else {
        clearFieldError('email');
    }
    
    if (!validatePassword(password)) {
        showFieldError('password', 'Password must be at least 6 characters');
        isValid = false;
    } else {
        clearFieldError('password');
    }
    
    if (password !== confirmPassword) {
        showFieldError('confirm-password', 'Passwords do not match');
        isValid = false;
    } else {
        clearFieldError('confirm-password');
    }
    
    if (isValid) {
        console.log('Creating account...');
        const result = await Auth.signup(name, email, password);
        console.log('Signup result:', result);
        
        if (result.success) {
            Auth.setUser(result.user);
            console.log('Auto-logged in after signup');
            showToast('Account created successfully! Redirecting...', 'success');
            setTimeout(() => {
                console.log('Redirecting to index.html');
                window.location.href = 'index.html';
            }, 1500);
        } else {
            console.log('Signup failed:', result.message);
            showToast(result.message, 'error');
        }
    }
}

// Update Navbar based on auth state
function updateNavbar() {
    const user = Auth.getUser();
    const profileIcon = document.getElementById('profile-icon');
    
    if (profileIcon) {
        if (user) {
            profileIcon.innerHTML = `<a href="#" onclick="logout(); return false;" title="Logout ${user.name}"><i class="fas fa-user-check"></i> ${user.name}</a>`;
        } else {
            profileIcon.innerHTML = `<a href="login.html" title="Login"><i class="fas fa-user"></i> Login</a>`;
        }
    }
}

function logout() {
    Auth.logout();
    showToast('Logged out successfully', 'success');
    setTimeout(() => window.location.href = 'index.html', 1000);
}

// Clear search function
function clearSearch() {
    const searchInput = document.querySelector('.search-bar input');
    const clearBtn = document.querySelector('.search-clear');
    if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
    }
    if (clearBtn) {
        clearBtn.classList.remove('show');
    }
}

// Search functionality
function setupSearch() {
    const searchInput = document.querySelector('.search-bar input');
    const clearBtn = document.querySelector('.search-clear');
    if (!searchInput) return;
    
    // Show/hide clear button based on input
    searchInput.addEventListener('input', function() {
        if (clearBtn) {
            if (this.value.length > 0) {
                clearBtn.classList.add('show');
            } else {
                clearBtn.classList.remove('show');
            }
        }
    });
    
    searchInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            const query = this.value.trim().toLowerCase();
            if (!query) return;
            
            // Check for category searches first
            if (query === 'meals' || query === 'meal') {
                window.location.href = 'meals.html';
                return;
            } else if (query === 'breakfast') {
                window.location.href = 'breakfast.html';
                return;
            } else if (query === 'snacks' || query === 'snack') {
                window.location.href = 'snacks.html';
                return;
            } else if (query === 'beverages' || query === 'beverage' || query === 'drinks' || query === 'drink') {
                window.location.href = 'beverages.html';
                return;
            } else if (query === 'desserts' || query === 'dessert' || query === 'sweets' || query === 'sweet') {
                window.location.href = 'desserts.html';
                return;
            } else if (query === 'tea') {
                window.location.href = 'tea.html';
                return;
            }
            
            // Search in food data
            const allFoodItems = [
                ...foodData.meals,
                ...foodData.breakfast,
                ...foodData.snacks,
                ...foodData.beverages,
                ...foodData.desserts,
                ...foodData.tea
            ];
            
            const matchedItem = allFoodItems.find(item => 
                item.name.toLowerCase().includes(query)
            );
            
            if (matchedItem) {
                // Determine which category page to navigate to
                let targetPage = '';
                if (foodData.meals.includes(matchedItem)) targetPage = 'meals.html';
                else if (foodData.breakfast.includes(matchedItem)) targetPage = 'breakfast.html';
                else if (foodData.snacks.includes(matchedItem)) targetPage = 'snacks.html';
                else if (foodData.beverages.includes(matchedItem)) targetPage = 'beverages.html';
                else if (foodData.desserts.includes(matchedItem)) targetPage = 'desserts.html';
                else if (foodData.tea.includes(matchedItem)) targetPage = 'tea.html';
                
                if (targetPage) {
                    window.location.href = targetPage;
                }
            } else if (query.includes('main') || query.includes('canteen')) {
                window.location.href = 'maincanteen.html';
            } else if (query.includes('snack') || query.includes('corner')) {
                window.location.href = 'snackcorner.html';
            } else if (query.includes('juice') || query.includes('hub')) {
                window.location.href = 'juicehub.html';
            } else {
                showToast('No items found. Try: meals, breakfast, snacks, beverages, desserts, tea', 'error');
            }
        }
    });
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', async function() {
    // Await loading dynamic food data from server
    await loadDataFromAPI();
    
    // Render featured shops dynamically 
    renderFeaturedShops();

    // Update cart badge
    cart.updateCartBadge();
    
    // Update navbar
    updateNavbar();
    
    // Setup search
    setupSearch();
    
    // Update Order Now button based on auth state
    const orderNowBtn = document.getElementById('order-now-btn');
    if (orderNowBtn) {
        if (Auth.isLoggedIn()) {
            orderNowBtn.href = '#categories';
        } else {
            orderNowBtn.href = 'signup.html';
        }
    }
    
    // Setup page-specific functionality
    const path = window.location.pathname;
    const href = window.location.href;
    
    console.log('Current path:', path);
    console.log('Current href:', href);
    
    if (path.includes('meals') || href.includes('meals')) {
        console.log('Rendering meals category...');
        renderCategory('meals');
    } else if (path.includes('breakfast') || href.includes('breakfast')) {
        console.log('Rendering breakfast category...');
        renderCategory('breakfast');
    } else if (path.includes('snacks') || href.includes('snacks')) {
        console.log('Rendering snacks category...');
        renderCategory('snacks');
    } else if (path.includes('beverages') || href.includes('beverages')) {
        console.log('Rendering beverages category...');
        renderCategory('beverages');
    } else if (path.includes('desserts') || href.includes('desserts')) {
        console.log('Rendering desserts category...');
        renderCategory('desserts');
    } else if (path.includes('tea') && !path.includes('team')) { // avoid matching 'team' if you had one
        console.log('Rendering tea category...');
        renderCategory('tea');
    } else if (path.includes('maincanteen') || href.includes('maincanteen')) {
        console.log('Rendering maincanteen shop...');
        renderShop('maincanteen');
    } else if (path.includes('snackcorner') || href.includes('snackcorner')) {
        console.log('Rendering snackcorner shop...');
        renderShop('snackcorner');
    } else if (path.includes('juicehub') || href.includes('juicehub')) {
        console.log('Rendering juicehub shop...');
        renderShop('juicehub');
    } else if (path.includes('cart') || href.includes('cart')) {
        // Check if user is logged in
        if (!Auth.isLoggedIn()) {
            showToast('Please login to view your cart', 'error');
            setTimeout(() => window.location.href = 'login.html', 1500);
            return;
        }
        renderCart();
    } else if (path.includes('checkout') || href.includes('checkout')) {
        // Check if user is logged in
        if (!Auth.isLoggedIn()) {
            showToast('Please login to checkout', 'error');
            setTimeout(() => window.location.href = 'login.html', 1500);
            return;
        }
        renderCheckout();
        const form = document.getElementById('checkout-form');
        if (form) form.addEventListener('submit', handleCheckoutSubmit);
    } else if (path.includes('login') && !path.includes('admin') || href.includes('login') && !href.includes('admin')) {
        const form = document.getElementById('login-form');
        if (form) form.addEventListener('submit', handleLoginSubmit);
    } else if (path.includes('signup') || href.includes('signup')) {
        const form = document.getElementById('signup-form');
        if (form) form.addEventListener('submit', handleSignupSubmit);
    }
});
