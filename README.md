# Campus-Bites

Campus-Bites is a campus food-ordering web application that lets students browse campus canteens and food categories, search for items, add food to a cart, and place pickup orders.

The project uses a warm, card-based food-delivery interface with shop availability, item prices, categories, cart management, checkout, and order placement.

## Features

- Browse campus canteens and food shops
- Explore categories such as breakfast, meals, snacks, beverages, desserts, and tea
- Search for food items, categories, and shops
- View item prices, shop location, timing, and open/closed status
- User signup and login
- Add items to cart with quantity controls
- Checkout with pickup time and payment-method selection
- Place orders through the backend API
- Admin pages for managing the application
- Responsive card-based UI with category tiles and food cards

## Tech Stack

### Frontend

- HTML
- CSS
- JavaScript
- Poppins font

### Backend

- Node.js
- Express
- MongoDB
- Mongoose
- CORS
- dotenv

## Project Structure

```text
Campus-Bites/
├── backend/
│   ├── models/
│   │   ├── Food.js
│   │   ├── Order.js
│   │   ├── Shop.js
│   │   └── User.js
│   ├── db.js
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── index.html
│   ├── login.html
│   ├── signup.html
│   ├── cart.html
│   ├── checkout.html
│   ├── payment.html
│   ├── style.css
│   └── script.js
└── .gitignore
```

## Getting Started

### Prerequisites

- Node.js
- npm
- MongoDB database

### Installation

Clone the repository:

```bash
git clone https://github.com/charishmasain/Campus-Bites.git
cd Campus-Bites/backend
npm install
```

Create a `.env` file inside the `backend` folder:

```env
MONGODB_URI=your_mongodb_connection_string
PORT=3000
```

### Run the Application

Start the backend server:

```bash
npm start
```

For development with automatic restarts:

```bash
npm run dev
```

Then open the application in your browser:

```text
http://localhost:3000
```

The backend serves both the API and the frontend, so a separate frontend server is not required for the full application.

## Notes

- A fresh MongoDB database may not contain shops or food items until data is added.
- The frontend API base URL is configured for `http://localhost:3000/api`. If the backend port is changed, update the frontend API configuration accordingly.
- Do not commit the `backend/.env` file or share database credentials publicly.

## Author

**Sai Charishma N**

GitHub: [charishmasain](https://github.com/charishmasain)

