CREATE DATABASE IF NOT EXISTS ration_system;
USE ration_system;

-- Users Table (Citizens, Shopkeepers, Admins)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    aadhaar_number VARCHAR(12) UNIQUE DEFAULT NULL, -- Allow NULL for Shopkeepers/Admins
    mobile_number VARCHAR(10) NOT NULL,
    email VARCHAR(255) UNIQUE DEFAULT NULL, -- Added Email Support
    role ENUM('citizen', 'shopkeeper', 'admin') NOT NULL,
    shop_id INT DEFAULT NULL, -- Linked for shopkeepers and citizen's assigned shop
    password VARCHAR(255) DEFAULT NULL, -- Only for shopkeepers/admins
    mpin VARCHAR(255) DEFAULT NULL, -- Added for Citizen MPIN Login
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Shops Table
CREATE TABLE IF NOT EXISTS shops (
    id INT AUTO_INCREMENT PRIMARY KEY,
    shop_name VARCHAR(100) NOT NULL,
    location VARCHAR(255) NOT NULL,
    dealer_name VARCHAR(100) NOT NULL,
    rice_stock DECIMAL(10,2) DEFAULT 0,
    wheat_stock DECIMAL(10,2) DEFAULT 0,
    sugar_stock DECIMAL(10,2) DEFAULT 0,
    oil_stock DECIMAL(10,2) DEFAULT 0,
    status ENUM('Open', 'Closed') DEFAULT 'Open',
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Entitlements Table (Rules for ration calculation)
CREATE TABLE IF NOT EXISTS entitlements (
    card_type VARCHAR(20) PRIMARY KEY, -- APL, BPL, AAY
    rice_limit DECIMAL(10,2) NOT NULL,
    wheat_limit DECIMAL(10,2) NOT NULL,
    sugar_limit DECIMAL(10,2) NOT NULL,
    oil_limit DECIMAL(10,2) NOT NULL
);

-- Citizen Ration Card Details
CREATE TABLE IF NOT EXISTS ration_cards (
    card_number VARCHAR(20) PRIMARY KEY,
    head_of_family_id INT NOT NULL,
    card_type VARCHAR(20) NOT NULL, -- APL, BPL, AAY
    members_count INT DEFAULT 1,
    assigned_shop_id INT NOT NULL,
    FOREIGN KEY (head_of_family_id) REFERENCES users(id),
    FOREIGN KEY (assigned_shop_id) REFERENCES shops(id),
    FOREIGN KEY (card_type) REFERENCES entitlements(card_type)
);

-- Transactions Log
CREATE TABLE IF NOT EXISTS transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    citizen_id INT NOT NULL,
    shop_id INT NOT NULL,
    rice_issued DECIMAL(10,2) DEFAULT 0,
    wheat_issued DECIMAL(10,2) DEFAULT 0,
    sugar_issued DECIMAL(10,2) DEFAULT 0,
    oil_issued DECIMAL(10,2) DEFAULT 0,
    transaction_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (citizen_id) REFERENCES users(id),
    FOREIGN KEY (shop_id) REFERENCES shops(id)
);

-- SEED DATA

-- Entitlements
INSERT IGNORE INTO entitlements (card_type, rice_limit, wheat_limit, sugar_limit, oil_limit) VALUES 
('PHH', 5.00, 2.00, 1.00, 1.00), -- PHH: Rice 5/person, Wheat 2/person, Sugar 1/family, Oil 1/family
('AAY', 25.00, 10.00, 1.00, 1.00), -- AAY: Rice 25/family, Wheat 10/family, Sugar 1/family, Oil 1/family
('NPHH', 2.00, 2.00, 0.00, 0.00); 

-- 1. Real Verified Ration Shops in Dhule
INSERT IGNORE INTO shops (id, shop_name, location, dealer_name, rice_stock, wheat_stock, sugar_stock, oil_stock, latitude, longitude) VALUES
(1, 'FPS-301 Prakash Kirana Store', 'District Court Road, Near Dr Zende Hospital, Dhule, Maharashtra', 'Prakash Patil', 5000.00, 3000.00, 500.00, 200.00, 20.901614, 74.775836),
(2, 'FPS-302 S.K. Wagh Ration Shop', 'Deopur, Dhule, Maharashtra', 'S.K. Wagh', 4500.00, 2800.00, 450.00, 180.00, 20.914845, 74.780123),
(3, 'FPS-303 Shivkrupa Kirana', 'Chittod Road, Dhule, Maharashtra', 'Rajendra Shinde', 6000.00, 4000.00, 600.00, 250.00, 20.895432, 74.769876);

-- 2. Users (Shopkeeper & 5 Test Families)
-- Password for all is hash of 'password123': $2a$10$wI5zmG7... (Simplified for SQL file, use app to hash real)
INSERT IGNORE INTO users (name, aadhaar_number, mobile_number, email, role, shop_id, password) VALUES 
('Shopkeeper Owner', '999999999999', '9876543210', 'shopkepper@gmail.com', 'shopkeeper', 1, 'password123'),
('Test Citizen', '949220562861', '8530760737', NULL, 'citizen', 1, '$2a$10$X7.G..w/passwordhashplaceholder'),
('Vijay Patil', '112233445566', '9000000001', 'citizen', 1, '$2a$10$X7.G..w/passwordhashplaceholder'),
('Anita Deshmukh', '223344556677', '9000000002', 'citizen', 2, '$2a$10$X7.G..w/passwordhashplaceholder'),
('Raju Sonawane', '334455667788', '9000000003', 'citizen', 3, '$2a$10$X7.G..w/passwordhashplaceholder'),
('Meena Koli', '445566778899', '9000000004', 'citizen', 3, '$2a$10$X7.G..w/passwordhashplaceholder');

-- 3. Ration Cards (Linked to Users by ID - assuming auto-inc IDs 2,3,4,5,6)
-- Note: In a raw SQL script without variables, we assume sequential IDs for the seed data.
-- RC Numbers match the last 4 digits of Aadhaar for consistency.
INSERT IGNORE INTO ration_cards (card_number, card_type, head_of_family_id, members_count, assigned_shop_id) VALUES
('RC2861', 'PHH', (SELECT id FROM users WHERE aadhaar_number='949220562861'), 4, 1),
('RC5566', 'PHH', (SELECT id FROM users WHERE aadhaar_number='112233445566'), 4, 1),
('RC6677', 'AAY', (SELECT id FROM users WHERE aadhaar_number='223344556677'), 3, 2),
('RC7788', 'PHH', (SELECT id FROM users WHERE aadhaar_number='334455667788'), 5, 3),
('RC8899', 'PHH', (SELECT id FROM users WHERE aadhaar_number='445566778899'), 2, 3);

-- 4. Complaints Table
CREATE TABLE IF NOT EXISTS complaints (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT, -- Nullable for anonymous complaints (though we track IP/session elsewhere if needed, or just keep pure anon)
    shop_id INT NOT NULL,
    description TEXT NOT NULL,
    status ENUM('pending', 'investigating', 'resolved', 'dismissed') DEFAULT 'pending',
    is_anonymous BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (shop_id) REFERENCES shops(id)
);

-- 5. Shop Status (Crowd-sourced)
CREATE TABLE IF NOT EXISTS shop_status_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    shop_id INT NOT NULL,
    user_id INT NOT NULL,
    status VARCHAR(20) NOT NULL, -- 'OPEN', 'CLOSED'
    reported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (shop_id) REFERENCES shops(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 6. Shop Ratings & Reviews
CREATE TABLE IF NOT EXISTS shop_ratings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    shop_id INT NOT NULL,
    user_id INT NOT NULL,
    rating INT CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (shop_id) REFERENCES shops(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 7. Community Wall Posts
CREATE TABLE IF NOT EXISTS community_posts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    content TEXT NOT NULL,
    is_moderated BOOLEAN DEFAULT FALSE, -- Basic moderation flag
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 8. Evidence Locker
CREATE TABLE IF NOT EXISTS evidence_locker (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT, -- Nullable for anonymous
    shop_id INT,
    file_path VARCHAR(255) NOT NULL, -- Path to photo/audio
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (shop_id) REFERENCES shops(id)
);

-- 9. Ration Card Applications
CREATE TABLE IF NOT EXISTS applications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    applicant_name VARCHAR(100) NOT NULL,
    mobile_number VARCHAR(15) NOT NULL,
    address TEXT,
    annual_income VARCHAR(50),
    card_type VARCHAR(20),
    income_certificate_path VARCHAR(255),
    status ENUM('Pending', 'Approved', 'Rejected') DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 9. Ration Card Applications
CREATE TABLE IF NOT EXISTS applications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    applicant_name VARCHAR(100) NOT NULL,
    mobile_number VARCHAR(15) NOT NULL,
    address TEXT,
    annual_income VARCHAR(50),
    card_type VARCHAR(20),
    income_certificate_path VARCHAR(255),
    status ENUM('Pending', 'Approved', 'Rejected') DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 10. Digital Queue Appointments
CREATE TABLE IF NOT EXISTS appointments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    shop_id INT NOT NULL,
    user_id INT NOT NULL,
    slot_time DATETIME NOT NULL, -- e.g. 2026-01-08 10:00:00
    token_id VARCHAR(20) NOT NULL UNIQUE, -- e.g. "Q-1025"
    status ENUM('Booked', 'Completed', 'Missed') DEFAULT 'Booked',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (shop_id) REFERENCES shops(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 11. Donations (Social Impact)
CREATE TABLE IF NOT EXISTS donations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    rice_donate DECIMAL(10,2) DEFAULT 0,
    wheat_donate DECIMAL(10,2) DEFAULT 0,
    ngo_name VARCHAR(100) DEFAULT 'PM Care Fund',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- SEED DATA
-- 10. Admin User
INSERT IGNORE INTO users (name, aadhaar_number, mobile_number, email, role, password) VALUES 
('District Officer', '000000000000', '0000000000', 'admin@gmail.com', 'admin', 'password123'); -- Password: password123 (Plaintext for now)
