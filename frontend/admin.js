// CampusBites Admin Dashboard JavaScript - MongoDB Backend

// API_BASE_URL is inherited from script.js, which is loaded first

// Admin Data Storage (loaded from API)
let adminData = {
    foodItems: [],
    shops: [],
    orders: [],
    offers: []
};

// ========================
//  API Helper Functions
// ========================

async function apiGet(endpoint) {
    try {
        const res = await fetch(`${API_BASE_URL}${endpoint}`);
        return await res.json();
    } catch (error) {
        console.error(`API GET ${endpoint} error:`, error);
        return null;
    }
}

async function apiPost(endpoint, data) {
    try {
        const res = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        return await res.json();
    } catch (error) {
        console.error(`API POST ${endpoint} error:`, error);
        return { success: false, message: 'Server not reachable' };
    }
}

async function apiPut(endpoint, data = {}) {
    try {
        const res = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        return await res.json();
    } catch (error) {
        console.error(`API PUT ${endpoint} error:`, error);
        return { success: false, message: 'Server not reachable' };
    }
}

async function apiDelete(endpoint) {
    try {
        const res = await fetch(`${API_BASE_URL}${endpoint}`, { method: 'DELETE' });
        return await res.json();
    } catch (error) {
        console.error(`API DELETE ${endpoint} error:`, error);
        return { success: false, message: 'Server not reachable' };
    }
}

// ========================
//  Initialize Data from API
// ========================

async function initializeData() {
    try {
        // Load all data in parallel
        const [foodRes, shopsRes, ordersRes, offersRes] = await Promise.all([
            apiGet('/food'),
            apiGet('/shops'),
            apiGet('/orders'),
            apiGet('/offers')
        ]);

        // Convert grouped food data to flat admin list
        if (foodRes) {
            adminData.foodItems = [];
            const categories = ['meals', 'breakfast', 'snacks', 'beverages', 'desserts', 'tea'];
            categories.forEach(category => {
                if (foodRes[category]) {
                    foodRes[category].forEach(item => {
                        item.shops.forEach(shop => {
                            adminData.foodItems.push({
                                id: item.id,
                                name: item.name,
                                price: shop.price,
                                category: category,
                                shop: shop.name,
                                image: item.image,
                                available: shop.available
                            });
                        });
                    });
                }
            });
        }

        if (shopsRes) adminData.shops = shopsRes;
        if (ordersRes) adminData.orders = ordersRes;
        if (offersRes) adminData.offers = offersRes;

        console.log('Admin data initialized from API:', {
            foodItems: adminData.foodItems.length,
            shops: adminData.shops.length,
            orders: adminData.orders.length,
            offers: adminData.offers.length
        });
    } catch (error) {
        console.error('Error initializing data:', error);
    }
}

// ========================
//  Show Section
// ========================

function showSection(sectionId) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Show selected section
    document.getElementById(sectionId).classList.add('active');
    
    // Update nav active state
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    const activeNav = document.querySelector(`.nav-item[onclick*="${sectionId}"]`);
    if (activeNav) activeNav.classList.add('active');
    
    // Update page title
    const titles = {
        'dashboard': 'Dashboard',
        'add-food': 'Add Food Item',
        'view-food': 'View Food Items',
        'manage-shops': 'Manage Shops',
        'orders': 'Orders'
    };
    document.getElementById('page-title').textContent = titles[sectionId];
    
    // Load section data
    if (sectionId === 'dashboard') loadDashboard();
    if (sectionId === 'view-food') loadFoodItems();
    if (sectionId === 'manage-shops') loadShops();
    if (sectionId === 'orders') loadOrders();
}

// ========================
//  Dashboard
// ========================

async function loadDashboard() {
    try {
        const data = await apiGet('/dashboard');
        if (!data) return;

        document.getElementById('total-orders').textContent = data.totalOrders;
        document.getElementById('pending-orders').textContent = data.pendingOrders;
        document.getElementById('total-food-items').textContent = data.totalFoodItems;
        document.getElementById('total-shops').textContent = data.totalShops;

        // Load popular item
        loadPopularItem();

        // Load offers
        await loadOffers();

        // Load recent orders from dashboard data
        const recentContainer = document.getElementById('recent-orders');
        if (data.recentOrders && data.recentOrders.length > 0) {
            recentContainer.innerHTML = data.recentOrders.map(order => `
                <div class="recent-order-item">
                    <div class="order-info">
                        <h4>Order #${order.id}</h4>
                        <p>${order.customerName} - ${order.items.length} items</p>
                    </div>
                    <span class="status-badge status-${order.status}">${order.status}</span>
                </div>
            `).join('');
        } else {
            recentContainer.innerHTML = '<p class="no-data">No recent orders</p>';
        }
    } catch (error) {
        console.error('Dashboard load error:', error);
    }
}

// Load Popular Item
function loadPopularItem() {
    const popularContainer = document.getElementById('popular-item');
    
    if (adminData.orders.length === 0) {
        popularContainer.innerHTML = '<p class="no-data">No orders yet</p>';
        return;
    }
    
    // Count item occurrences
    const itemCounts = {};
    adminData.orders.forEach(order => {
        order.items.forEach(item => {
            const key = item.name;
            itemCounts[key] = (itemCounts[key] || 0) + item.quantity;
        });
    });
    
    // Find most popular
    let popularKey = null;
    let maxCount = 0;
    
    for (const [key, count] of Object.entries(itemCounts)) {
        if (count > maxCount) {
            maxCount = count;
            popularKey = key;
        }
    }
    
    if (popularKey) {
        const name = popularKey;
        const foodItem = adminData.foodItems.find(f => f.name === name);
        const shop = foodItem ? foodItem.shop : 'Various Shops';
        // Use custom naan image if available, else database image, else placeholder
        const imageUrl = name.toLowerCase() === 'naan' ? 'https://maharajaroyaldining.com/wp-content/uploads/2024/05/Butter-Naan-4.webp' : (foodItem?.image || 'https://via.placeholder.com/80');
        
        popularContainer.innerHTML = `
            <div class="popular-item-display">
                <img src="${imageUrl}" alt="${name}">
                <div class="popular-item-info">
                    <h4>${name}</h4>
                    <p>${shop}</p>
                    <p><strong>${maxCount}</strong> orders</p>
                </div>
            </div>
        `;
    }
}

// ========================
//  Offers
// ========================

async function loadOffers() {
    const offersContainer = document.getElementById('todays-offers');
    const offers = await apiGet('/offers');
    
    if (!offers || offers.length === 0) {
        offersContainer.innerHTML = '<p class="no-data">No active offers</p>';
        adminData.offers = [];
        return;
    }
    
    adminData.offers = offers;
    offersContainer.innerHTML = offers.map(offer => `
        <div class="recent-order-item">
            <div class="order-info">
                <h4>${offer.title}</h4>
                <p>${offer.description}</p>
            </div>
            <button class="btn-danger btn-small" onclick="deleteOffer('${offer.id}')">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `).join('');
}

async function addOffer() {
    const title = prompt('Enter offer title:');
    if (!title) return;
    
    const description = prompt('Enter offer description:');
    if (!description) return;
    
    const result = await apiPost('/offers', { title, description });
    if (result.success) {
        await loadOffers();
    } else {
        alert('Failed to add offer');
    }
}

async function deleteOffer(offerId) {
    if (confirm('Are you sure you want to delete this offer?')) {
        const result = await apiDelete(`/offers/${offerId}`);
        if (result.success) {
            await loadOffers();
        } else {
            alert('Failed to delete offer');
        }
    }
}

// ========================
//  Food Items
// ========================

async function handleAddFood(event) {
    event.preventDefault();
    
    const name = document.getElementById('food-name').value;
    const price = parseInt(document.getElementById('food-price').value);
    const category = document.getElementById('food-category').value;
    const shop = document.getElementById('food-shop').value;
    const image = document.getElementById('food-image').value || 'https://via.placeholder.com/400x300/ff6b00/ffffff?text=Food';
    const available = document.getElementById('food-available').checked;

    const newItem = {
        itemId: `f${Date.now()}`,
        name,
        category,
        image,
        shops: [{ name: shop, price, available }]
    };
    
    const result = await apiPost('/food', newItem);
    if (result.success) {
        alert('Food item added successfully!');
        document.getElementById('add-food-form').reset();
        // Refresh local data
        await initializeData();
    } else {
        alert('Failed to add food item');
    }
}

async function loadFoodItems() {
    // Refresh from API
    const foodRes = await apiGet('/food');
    if (foodRes) {
        adminData.foodItems = [];
        const categories = ['meals', 'breakfast', 'snacks', 'beverages', 'desserts', 'tea'];
        categories.forEach(category => {
            if (foodRes[category]) {
                foodRes[category].forEach(item => {
                    item.shops.forEach(shop => {
                        adminData.foodItems.push({
                            id: item.id,
                            name: item.name,
                            price: shop.price,
                            category: category,
                            shop: shop.name,
                            image: item.image,
                            available: shop.available
                        });
                    });
                });
            }
        });
    }

    if (adminData.foodItems.length === 0) {
        const tbody = document.getElementById('food-items-tbody');
        tbody.innerHTML = '<tr><td colspan="7" class="no-data">No food items found. Click "Load Sample Data" to add items.</td></tr>';
        return;
    }
    
    renderFoodTable(adminData.foodItems);
}

// Filter Food Items
function filterFoodItems() {
    const category = document.getElementById('filter-category').value;
    const shop = document.getElementById('filter-shop').value;
    const searchTerm = document.getElementById('search-food').value.toLowerCase();
    
    let filtered = adminData.foodItems;
    
    if (category) {
        filtered = filtered.filter(item => item.category === category);
    }
    
    if (shop) {
        filtered = filtered.filter(item => item.shop === shop);
    }
    
    if (searchTerm) {
        filtered = filtered.filter(item => 
            item.name.toLowerCase().includes(searchTerm) ||
            item.shop.toLowerCase().includes(searchTerm) ||
            item.category.toLowerCase().includes(searchTerm)
        );
    }
    
    renderFoodTable(filtered);
}

// Search Food Items
function searchFoodItems() {
    filterFoodItems();
}

// Render Food Table
function renderFoodTable(items) {
    const tbody = document.getElementById('food-items-tbody');
    
    if (items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="no-data">No food items found</td></tr>';
        return;
    }
    
    tbody.innerHTML = items.map(item => `
        <tr>
            <td><img src="${item.image}" alt="${item.name}" onerror="this.src='https://via.placeholder.com/60'"></td>
            <td>${item.name}</td>
            <td>₹${item.price}</td>
            <td>${item.category}</td>
            <td>${item.shop}</td>
            <td><span class="status-badge ${item.available ? 'status-available' : 'status-unavailable'}">${item.available ? 'Available' : 'Unavailable'}</span></td>
            <td>
                <button class="btn-success btn-small" onclick="editFood('${item.id}')">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn-danger btn-small" onclick="deleteFood('${item.id}')">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

// Edit Food
function editFood(itemId) {
    const item = adminData.foodItems.find(f => f.id === itemId);
    if (!item) return;
    
    document.getElementById('edit-food-id').value = item.id;
    document.getElementById('edit-food-name').value = item.name;
    document.getElementById('edit-food-price').value = item.price;
    document.getElementById('edit-food-available').checked = item.available;
    
    showModal('edit-food-modal');
}

// Handle Edit Food
async function handleEditFood(event) {
    event.preventDefault();
    
    const itemId = document.getElementById('edit-food-id').value;
    const name = document.getElementById('edit-food-name').value;
    const price = parseInt(document.getElementById('edit-food-price').value);
    const available = document.getElementById('edit-food-available').checked;

    const result = await apiPut(`/food/${itemId}`, { name, shops: [{ name: adminData.foodItems.find(f => f.id === itemId)?.shop, price, available }] });
    
    if (result.success) {
        await loadFoodItems();
        closeModal('edit-food-modal');
        alert('Food item updated successfully!');
    } else {
        alert('Failed to update food item');
    }
}

// Delete Food
async function deleteFood(itemId) {
    if (confirm('Are you sure you want to delete this food item?')) {
        const result = await apiDelete(`/food/${itemId}`);
        if (result.success) {
            await loadFoodItems();
        } else {
            alert('Failed to delete food item');
        }
    }
}

// ========================
//  Shops
// ========================

async function loadShops() {
    const shops = await apiGet('/shops');
    if (shops) adminData.shops = shops;

    const container = document.getElementById('shops-list');
    
    container.innerHTML = adminData.shops.map(shop => `
        <div class="shop-card-admin">
            <h3>${shop.name}</h3>
            <p><i class="fas fa-map-marker-alt"></i> ${shop.location}</p>
            <p><i class="fas fa-clock"></i> ${shop.timing}</p>
            <div class="shop-status-toggle">
                <span>Status:</span>
                <label class="toggle-switch">
                    <input type="checkbox" ${shop.isOpen ? 'checked' : ''} onchange="toggleShopStatus('${shop.id}')">
                    <span class="toggle-slider"></span>
                </label>
                <span class="status-badge ${shop.isOpen ? 'status-available' : 'status-unavailable'}">${shop.isOpen ? 'Open' : 'Closed'}</span>
            </div>
        </div>
    `).join('');
}

async function toggleShopStatus(shopId) {
    const result = await apiPut(`/shops/${shopId}/toggle`);
    if (result.success) {
        await loadShops();
    } else {
        alert('Failed to toggle shop status');
    }
}

function showAddShopModal() {
    showModal('add-shop-modal');
}

async function handleAddShop(event) {
    event.preventDefault();
    
    const openTime = document.getElementById('shop-open').value;
    const closeTime = document.getElementById('shop-close').value;
    
    const newShop = {
        name: document.getElementById('shop-name').value,
        location: document.getElementById('shop-location').value,
        timing: `${formatTime(openTime)} - ${formatTime(closeTime)}`,
        isOpen: document.getElementById('shop-status').checked
    };
    
    const result = await apiPost('/shops', newShop);
    if (result.success) {
        alert('Shop added successfully!');
        document.getElementById('add-shop-form').reset();
        closeModal('add-shop-modal');
        await loadShops();
    } else {
        alert('Failed to add shop');
    }
}

// Format Time
function formatTime(time) {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const formattedHour = hour % 12 || 12;
    return `${formattedHour}:${minutes} ${ampm}`;
}

// ========================
//  Orders
// ========================

async function loadOrders() {
    const orders = await apiGet('/orders');
    if (orders) adminData.orders = orders;

    const tbody = document.getElementById('orders-tbody');
    
    if (adminData.orders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="no-data">No orders found</td></tr>';
        return;
    }
    
    renderOrdersTable(adminData.orders);
}

function renderOrdersTable(orders) {
    const tbody = document.getElementById('orders-tbody');

    if (orders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="no-data">No orders found</td></tr>';
        return;
    }

    tbody.innerHTML = orders.map(order => `
        <tr>
            <td>#${order.id}</td>
            <td>${order.customerName}</td>
            <td>${order.items.map(i => `${i.name} x${i.quantity}`).join(', ')}</td>
            <td>₹${order.total}</td>
            <td><span class="status-badge status-${order.status}">${order.status}</span></td>
            <td>${new Date(order.date).toLocaleDateString()}</td>
            <td>
                ${order.status === 'pending' ? `
                    <button class="btn-success btn-small" onclick="completeOrder('${order.id}')">
                        <i class="fas fa-check"></i> Complete
                    </button>
                ` : '<span class="status-badge status-completed">Completed</span>'}
            </td>
        </tr>
    `).join('');
}

async function filterOrders() {
    const status = document.getElementById('filter-order-status').value;
    const endpoint = status ? `/orders?status=${status}` : '/orders';
    const orders = await apiGet(endpoint);
    
    if (orders) {
        renderOrdersTable(orders);
    }
}

async function completeOrder(orderId) {
    const result = await apiPut(`/orders/${orderId}/complete`);
    if (result.success) {
        await loadOrders();
        alert('Order marked as completed!');
    } else {
        alert('Failed to complete order');
    }
}

// ========================
//  Modal Functions
// ========================

function showModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// Close modal when clicking outside
window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.classList.remove('active');
    }
}

// ========================
//  Admin Auth
// ========================

function checkAdminAuth() {
    if (sessionStorage.getItem('adminAuthenticated') !== 'true') {
        window.location.href = 'admin-login.html';
        return false;
    }
    return true;
}

function adminLogout() {
    if (confirm('Are you sure you want to logout?')) {
        sessionStorage.removeItem('adminAuthenticated');
        window.location.href = 'index.html';
    }
}

// ========================
//  Seed Data
// ========================

async function loadSampleData() {
    if (confirm('This will clear existing data and load fresh sample data from the server. Continue?')) {
        try {
            const result = await apiPost('/seed', {});
            if (result.success) {
                await initializeData();
                await loadFoodItems();
                await loadDashboard();
                alert(`Seeded successfully! ${result.counts.foodItems} food items, ${result.counts.shops} shops, ${result.counts.orders} orders.`);
            } else {
                alert('Failed to seed data');
            }
        } catch (error) {
            console.error('Seed error:', error);
            alert('Error seeding data');
        }
    }
}

// ========================
//  Initialize on Page Load
// ========================

document.addEventListener('DOMContentLoaded', async function() {
    if (!checkAdminAuth()) return;
    await initializeData();
    await loadDashboard();
    
    // Auto-load food items when view-food section is shown
    const observer = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            if (mutation.target.id === 'view-food' && mutation.target.classList.contains('active')) {
                loadFoodItems();
            }
        });
    });
    
    const viewFoodSection = document.getElementById('view-food');
    if (viewFoodSection) {
        observer.observe(viewFoodSection, { attributes: true, attributeFilter: ['class'] });
    }
});
