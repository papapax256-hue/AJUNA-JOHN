import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("products.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    quantity INTEGER NOT NULL,
    image_url TEXT
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    total_price REAL NOT NULL,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER,
    product_id INTEGER,
    quantity INTEGER,
    price REAL,
    FOREIGN KEY(order_id) REFERENCES orders(id),
    FOREIGN KEY(product_id) REFERENCES products(id)
  );
`);

// Seed initial products if empty
const productCount = db.prepare("SELECT COUNT(*) as count FROM products").get() as { count: number };
if (productCount.count === 0) {
  const insertProduct = db.prepare("INSERT INTO products (name, description, price, quantity, image_url) VALUES (?, ?, ?, ?, ?)");
  insertProduct.run("Premium Wireless Headphones", "Noise-cancelling over-ear headphones with 30-hour battery life.", 299.99, 15, "https://picsum.photos/seed/headphones/400/300");
  insertProduct.run("Smart Fitness Tracker", "Track your steps, heart rate, and sleep with this sleek wearable.", 79.50, 50, "https://picsum.photos/seed/watch/400/300");
  insertProduct.run("Mechanical Keyboard", "RGB backlit mechanical keyboard with tactile blue switches.", 120.00, 20, "https://picsum.photos/seed/keyboard/400/300");
  insertProduct.run("Ergonomic Office Chair", "Adjustable lumbar support and breathable mesh back for all-day comfort.", 249.00, 10, "https://picsum.photos/seed/chair/400/300");
  insertProduct.run("Portable Power Bank", "20,000mAh capacity to keep your devices charged on the go.", 45.99, 100, "https://picsum.photos/seed/powerbank/400/300");
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/products", (req, res) => {
    const products = db.prepare("SELECT * FROM products").all();
    res.json(products);
  });

  app.post("/api/orders", (req, res) => {
    const { customerName, customerEmail, items, totalPrice } = req.body;

    try {
      const insertOrder = db.prepare("INSERT INTO orders (customer_name, customer_email, total_price) VALUES (?, ?, ?)");
      const result = insertOrder.run(customerName, customerEmail, totalPrice);
      const orderId = result.lastInsertRowid;

      const insertOrderItem = db.prepare("INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)");
      const updateProductQuantity = db.prepare("UPDATE products SET quantity = quantity - ? WHERE id = ?");

      for (const item of items) {
        insertOrderItem.run(orderId, item.id, item.quantity, item.price);
        updateProductQuantity.run(item.quantity, item.id);
      }

      res.status(201).json({ success: true, orderId });
    } catch (error) {
      console.error("Order error:", error);
      res.status(500).json({ error: "Failed to process order" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
