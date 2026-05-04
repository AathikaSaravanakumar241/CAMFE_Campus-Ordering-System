-- Seed shops table with sample data
INSERT INTO shops (name, description, image_url, rating, owner_id) VALUES
('Chatshot', 'Quick bites and coffee shots', 'https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=400&h=300&fit=crop', 4.5, NULL),
('Seyon', 'Authentic South Indian cuisine', 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&h=300&fit=crop', 4.7, NULL),
('CCD', 'Coffee and pastries', 'https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=400&h=300&fit=crop', 4.3, NULL),
('Burger House', 'Gourmet burgers and fries', 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=300&fit=crop', 4.6, NULL),
('Juice Bar', 'Fresh juices and smoothies', 'https://images.unsplash.com/photo-1553530666-ba953a5ad76d?w=400&h=300&fit=crop', 4.4, NULL),
('Pizza Palace', 'Delicious pizzas and pastas', 'https://images.unsplash.com/photo-1604068549290-dea0e4a305ca?w=400&h=300&fit=crop', 4.8, NULL);

-- Seed menu items for each shop
INSERT INTO items (shop_id, name, description, price, is_available) 
SELECT id, 'Espresso', 'Strong and bold', 50, true FROM shops WHERE name = 'CCD'
UNION ALL
SELECT id, 'Cappuccino', 'Smooth and creamy', 80, true FROM shops WHERE name = 'CCD'
UNION ALL
SELECT id, 'Dosa', 'Crispy dosa with sambar', 40, true FROM shops WHERE name = 'Seyon'
UNION ALL
SELECT id, 'Idli', 'Steamed idli with chutney', 30, true FROM shops WHERE name = 'Seyon'
UNION ALL
SELECT id, 'Samosa', 'Golden fried samosa', 15, true FROM shops WHERE name = 'Chatshot'
UNION ALL
SELECT id, 'Chai', 'Hot masala chai', 20, true FROM shops WHERE name = 'Chatshot'
UNION ALL
SELECT id, 'Burger', 'Classic cheese burger', 120, true FROM shops WHERE name = 'Burger House'
UNION ALL
SELECT id, 'Fries', 'Crispy french fries', 60, true FROM shops WHERE name = 'Burger House'
UNION ALL
SELECT id, 'Orange Juice', 'Fresh orange juice', 70, true FROM shops WHERE name = 'Juice Bar'
UNION ALL
SELECT id, 'Mango Smoothie', 'Mango smoothie with yogurt', 90, true FROM shops WHERE name = 'Juice Bar'
UNION ALL
SELECT id, 'Margherita Pizza', 'Classic margherita pizza', 250, true FROM shops WHERE name = 'Pizza Palace'
UNION ALL
SELECT id, 'Garlic Bread', 'Crispy garlic bread', 80, true FROM shops WHERE name = 'Pizza Palace';
