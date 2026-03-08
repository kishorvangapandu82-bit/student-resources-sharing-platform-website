/* =========================
   server.js (UPDATED FULL)
   - Sessions login
   - Digital Share: upload/list/download/delete (owner-only)
   - Marketplace: create/list/delete (owner-only)
   - NEW: View details + Buy request + Chat + Notifications
   ========================= */

const mysql = require("mysql2");
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const session = require("express-session");

const app = express();

// -------------------- MIDDLEWARE --------------------
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);

app.use(express.json());
app.use(express.static("public"));

// Session
app.use(
  session({
    name: "eco_sid",
    secret: "change_this_secret_123",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);

// ✅ Login required middleware
function requireLogin(req, res, next) {
  if (req.session && req.session.user) return next();
  return res.status(401).send("Login required ❌");
}

// -------------------- DB CONNECTION --------------------
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "Kishor@2007",
  database: "student_resources",
});

db.connect((err) => {
  if (err) console.log("Database connection failed ❌", err);
  else console.log("Database Connected ✅");
});

// -------------------- UPLOAD FOLDERS --------------------

// Main uploads folder
const UPLOAD_DIR = path.join(__dirname, "uploads");
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR);
}

// Receipts folder (for checkout PDFs)
const RECEIPT_DIR = path.join(__dirname, "receipts");
if (!fs.existsSync(RECEIPT_DIR)) {
  fs.mkdirSync(RECEIPT_DIR);
}

// Marketplace images folder
const ITEM_DIR = path.join(UPLOAD_DIR, "items");
if (!fs.existsSync(ITEM_DIR)) {
  fs.mkdirSync(ITEM_DIR);
}

// Static folders
app.use("/uploads", express.static(UPLOAD_DIR));
app.use("/receipts", express.static(RECEIPT_DIR));

// -------------------- TEST --------------------
app.get("/", (req, res) => res.send("Server is running ✅"));

// -------------------- AUTH --------------------
app.post("/api/register", (req, res) => {
  const { username, email, password } = req.body;

  const sql = "INSERT INTO users (username, email, password) VALUES (?, ?, ?)";
  db.query(sql, [username, email, password], (err) => {
    if (err) return res.status(500).send("Error inserting user ❌");
    res.send("User Registered Successfully ✅");
  });
});

app.post("/api/login", (req, res) => {
  const { email, password } = req.body;

  const sql = `
    SELECT id, username, email, first_name, last_name, photo
    FROM users
    WHERE email = ? AND password = ?
  `;

  db.query(sql, [email, password], (err, rows) => {
    if (err) return res.status(500).send("Server error ❌");
    if (!rows.length) {
      return res.status(401).json({ success: false, message: "Invalid email or password ❌" });
    }

    const u = rows[0];
    req.session.user = {
      id: u.id,
      username: u.username,
      email: u.email,
      first_name: u.first_name || "",
      last_name: u.last_name || "",
      photo: u.photo || "",
    };

    res.json({ success: true, redirect: "/profile.html" });
  });
});

app.get("/api/profile", (req, res) => {
  if (req.session && req.session.user) return res.json({ user: req.session.user });
  return res.status(401).send("Not logged in ❌");
});

app.post("/api/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("eco_sid");
    res.send("Logged out ✅");
  });
});

// -------------------- PROFILE UPDATE (PHOTO) --------------------
const photoStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const unique = "profile-" + Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  },
});

const uploadPhoto = multer({
  storage: photoStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
});

app.post("/api/profile/update", requireLogin, uploadPhoto.single("photo"), (req, res) => {
  const { first_name, last_name } = req.body;
  const photoFile = req.file ? req.file.filename : null;
  const userId = req.session.user.id;

  const sql = `
    UPDATE users
    SET first_name = ?, last_name = ?, photo = COALESCE(?, photo)
    WHERE id = ?
  `;

  db.query(sql, [first_name || "", last_name || "", photoFile, userId], (err) => {
    if (err) return res.status(500).send("Profile update failed ❌");

    req.session.user.first_name = first_name || "";
    req.session.user.last_name = last_name || "";
    if (photoFile) req.session.user.photo = photoFile;

    res.send("Profile updated ✅");
  });
});

// ===================================================
// DIGITAL SHARE (RESOURCES)
// ===================================================
const resourceStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const unique = "res-" + Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  },
});

const uploadResource = multer({
  storage: resourceStorage,
  limits: { fileSize: 20 * 1024 * 1024 },
});

app.post("/api/resources/upload", requireLogin, uploadResource.single("file"), (req, res) => {
  const { resourceName, uploaderName, department, courseCode, resourceType, description } = req.body;
  if (!req.file) return res.status(400).send("File is required ❌");

  const sql = `
    INSERT INTO resources
    (resource_name, uploader_name, department, course_code, resource_type, description,
     filename, originalname, mimetype, size, uploaded_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.query(
    sql,
    [
      resourceName,
      uploaderName,
      department,
      courseCode,
      resourceType,
      description || "",
      req.file.filename,
      req.file.originalname,
      req.file.mimetype,
      req.file.size,
      req.session.user.id,
    ],
    (err) => {
      if (err) return res.status(500).send("Database error ❌");
      res.send("Upload Successful ✅");
    }
  );
});

app.get("/api/resources", (req, res) => {
  const sql = `
    SELECT id, resource_name, uploader_name, department, course_code, resource_type,
           description, originalname, upload_date, uploaded_by
    FROM resources
    ORDER BY upload_date DESC
  `;
  db.query(sql, (err, rows) => {
    if (err) return res.status(500).send("Database error ❌");
    res.json(rows);
  });
});

app.get("/api/resources/:id/download", requireLogin, (req, res) => {
  const id = req.params.id;

  db.query("SELECT * FROM resources WHERE id = ?", [id], (err, rows) => {
    if (err) return res.status(500).send("Database error ❌");
    if (!rows.length) return res.status(404).send("Resource not found ❌");

    const r = rows[0];
    const filePath = path.join(__dirname, "uploads", r.filename);
    if (!fs.existsSync(filePath)) return res.status(404).send("File missing ❌");

    res.download(filePath, r.originalname);
  });
});

app.delete("/api/resources/:id", requireLogin, (req, res) => {
  const id = req.params.id;
  const userId = req.session.user.id;

  db.query("SELECT filename, uploaded_by FROM resources WHERE id = ?", [id], (err, rows) => {
    if (err) return res.status(500).send("Database error ❌");
    if (!rows.length) return res.status(404).send("Resource not found ❌");

    const r = rows[0];
    if (Number(r.uploaded_by) !== Number(userId)) {
      return res.status(403).send("You can delete only your uploads ❌");
    }

    const filePath = path.join(__dirname, "uploads", r.filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    db.query("DELETE FROM resources WHERE id = ?", [id], (err2) => {
      if (err2) return res.status(500).send("Database error ❌");
      res.send("Deleted ✅");
    });
  });
});

// ===================================================
// MARKETPLACE
// ===================================================
const itemStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, ITEM_DIR),
  filename: (req, file, cb) => {
    const unique = "item-" + Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  },
});

const uploadItemImages = multer({
  storage: itemStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
});

// Create listing
app.post("/api/marketplace/items", requireLogin, uploadItemImages.array("images", 3), (req, res) => {
  const { title, isbn, category, condition, description, transactionType, price } = req.body;

  const files = req.files || [];
  const image1 = files[0] ? `items/${files[0].filename}` : null;
  const image2 = files[1] ? `items/${files[1].filename}` : null;
  const image3 = files[2] ? `items/${files[2].filename}` : null;

  const finalPrice = transactionType === "free" ? 0 : Number(price || 0);

  const sql = `
    INSERT INTO marketplace_items
    (title, isbn, category, item_condition, description, transaction_type, price,
     image1, image2, image3, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.query(
    sql,
    [title, isbn || "", category, condition, description, transactionType, finalPrice, image1, image2, image3, req.session.user.id],
    (err) => {
      if (err) return res.status(500).send("DB error ❌");
      res.send("Listing created ✅");
    }
  );
});

// List all items (public)
app.get("/api/marketplace/items", (req, res) => {
  const sql = `
    SELECT id, title, isbn, category, item_condition, description,
           transaction_type, price, image1, image2, image3, created_at, created_by
    FROM marketplace_items
    ORDER BY created_at DESC
  `;
  db.query(sql, (err, rows) => {
    if (err) return res.status(500).send("DB error ❌");
    res.json(rows);
  });
});

// ✅ NEW: Get single item details (View Details page)
app.get("/api/marketplace/items/:id", (req, res) => {
  const id = req.params.id;

  const sql = `
    SELECT id, title, isbn, category, item_condition, description,
           transaction_type, price, image1, image2, image3, created_at, created_by
    FROM marketplace_items
    WHERE id = ?
  `;

  db.query(sql, [id], (err, rows) => {
    if (err) return res.status(500).send("DB error ❌");
    if (!rows.length) return res.status(404).send("Item not found ❌");
    res.json(rows[0]);
  });
});

// Delete item (owner only)
app.delete("/api/marketplace/items/:id", requireLogin, (req, res) => {
  const id = req.params.id;
  const userId = req.session.user.id;

  db.query("SELECT image1, image2, image3, created_by FROM marketplace_items WHERE id = ?", [id], (err, rows) => {
    if (err) return res.status(500).send("DB error ❌");
    if (!rows.length) return res.status(404).send("Item not found ❌");

    const item = rows[0];

    if (Number(item.created_by) !== Number(userId)) {
      return res.status(403).send("You can delete only your listings ❌");
    }

    const imgs = [item.image1, item.image2, item.image3].filter(Boolean);
    imgs.forEach((rel) => {
      const p = path.join(UPLOAD_DIR, rel);
      if (fs.existsSync(p)) fs.unlinkSync(p);
    });

    db.query("DELETE FROM marketplace_items WHERE id = ?", [id], (err2) => {
      if (err2) return res.status(500).send("DB error ❌");
      res.send("Listing deleted ✅");
    });
  });
});

// ===================================================
// ✅✅✅ NEW: REQUESTS + CHAT + NOTIFICATIONS
// ===================================================

// Send buy request (buyer -> seller)
app.post("/api/marketplace/items/:id/request", requireLogin, (req, res) => {
  const itemId = req.params.id;
  const buyerId = req.session.user.id;
  const message = (req.body?.message || "").trim();

  db.query("SELECT created_by FROM marketplace_items WHERE id = ?", [itemId], (err, rows) => {
    if (err) return res.status(500).send("DB error ❌");
    if (!rows.length) return res.status(404).send("Item not found ❌");

    const sellerId = rows[0].created_by;

    if (Number(sellerId) === Number(buyerId)) {
      return res.status(400).send("You cannot request your own item ❌");
    }

    db.query(
      "SELECT id FROM marketplace_requests WHERE item_id=? AND buyer_id=? AND status='pending' LIMIT 1",
      [itemId, buyerId],
      (err2, rows2) => {
        if (err2) return res.status(500).send("DB error ❌");
        if (rows2.length) return res.status(409).send("Request already pending ✅");

        db.query(
          "INSERT INTO marketplace_requests (item_id, buyer_id, seller_id, message) VALUES (?,?,?,?)",
          [itemId, buyerId, sellerId, message],
          (err3) => {
            if (err3) return res.status(500).send("DB error ❌");
            res.send("Request sent ✅");
          }
        );
      }
    );
  });
});

// Seller inbox (requests)
app.get("/api/marketplace/requests/inbox", requireLogin, (req, res) => {
  const userId = req.session.user.id;

  const sql = `
    SELECT r.id, r.item_id, r.buyer_id, r.seller_id, r.status, r.message, r.created_at,
           i.title, u.username AS buyer_name
    FROM marketplace_requests r
    JOIN marketplace_items i ON i.id = r.item_id
    JOIN users u ON u.id = r.buyer_id
    WHERE r.seller_id = ?
    ORDER BY r.created_at DESC
    LIMIT 50
  `;

  db.query(sql, [userId], (err, rows) => {
    if (err) return res.status(500).send("DB error ❌");
    res.json(rows);
  });
});

// Get chat messages for an item (buyer/seller)
app.get("/api/marketplace/items/:id/messages", requireLogin, (req, res) => {
  const itemId = req.params.id;
  const userId = req.session.user.id;

  db.query("SELECT created_by FROM marketplace_items WHERE id=?", [itemId], (err, rows) => {
    if (err) return res.status(500).send("DB error ❌");
    if (!rows.length) return res.status(404).send("Item not found ❌");

    const sellerId = rows[0].created_by;

    const sql = `
      SELECT id, item_id, sender_id, receiver_id, body, is_read, created_at
      FROM marketplace_messages
      WHERE item_id = ?
        AND (sender_id = ? OR receiver_id = ?)
      ORDER BY created_at ASC
      LIMIT 200
    `;

    db.query(sql, [itemId, userId, userId], (err2, msgs) => {
      if (err2) return res.status(500).send("DB error ❌");
      res.json({ sellerId, messages: msgs });
    });
  });
});

// Send message
app.post("/api/marketplace/items/:id/messages", requireLogin, (req, res) => {
  const itemId = req.params.id;
  const senderId = req.session.user.id;
  const body = (req.body?.body || "").trim();

  if (!body) return res.status(400).send("Message empty ❌");

  db.query("SELECT created_by FROM marketplace_items WHERE id=?", [itemId], (err, rows) => {
    if (err) return res.status(500).send("DB error ❌");
    if (!rows.length) return res.status(404).send("Item not found ❌");

    const sellerId = rows[0].created_by;

    // buyer -> seller
    if (Number(senderId) !== Number(sellerId)) {
      db.query(
        "INSERT INTO marketplace_messages (item_id, sender_id, receiver_id, body) VALUES (?,?,?,?)",
        [itemId, senderId, sellerId, body],
        (err2) => {
          if (err2) return res.status(500).send("DB error ❌");
          res.send("Sent ✅");
        }
      );
      return;
    }

    // seller -> latest buyer who requested
    db.query(
      "SELECT buyer_id FROM marketplace_requests WHERE item_id=? ORDER BY created_at DESC LIMIT 1",
      [itemId],
      (err3, rrows) => {
        if (err3) return res.status(500).send("DB error ❌");
        if (!rrows.length) return res.status(400).send("No buyer request yet ❌");

        const receiverId = rrows[0].buyer_id;

        db.query(
          "INSERT INTO marketplace_messages (item_id, sender_id, receiver_id, body) VALUES (?,?,?,?)",
          [itemId, senderId, receiverId, body],
          (err4) => {
            if (err4) return res.status(500).send("DB error ❌");
            res.send("Sent ✅");
          }
        );
      }
    );
  });
});

// Mark messages read (when opening chat)
app.post("/api/marketplace/items/:id/messages/read", requireLogin, (req, res) => {
  const itemId = req.params.id;
  const userId = req.session.user.id;

  db.query(
    "UPDATE marketplace_messages SET is_read=1 WHERE item_id=? AND receiver_id=?",
    [itemId, userId],
    (err) => {
      if (err) return res.status(500).send("DB error ❌");
      res.send("OK ✅");
    }
  );
});

// Notifications count (pending requests + unread messages)
app.get("/api/notifications/count", requireLogin, (req, res) => {
  const userId = req.session.user.id;

  const sqlUnreadMsgs = "SELECT COUNT(*) AS c FROM marketplace_messages WHERE receiver_id=? AND is_read=0";
  const sqlPendingReq = "SELECT COUNT(*) AS c FROM marketplace_requests WHERE seller_id=? AND status='pending'";

  db.query(sqlUnreadMsgs, [userId], (e1, r1) => {
    if (e1) return res.status(500).send("DB error ❌");
    db.query(sqlPendingReq, [userId], (e2, r2) => {
      if (e2) return res.status(500).send("DB error ❌");
      res.json({ total: Number(r1[0].c) + Number(r2[0].c) });
    });
  });
});

// ===================================================
// CHECKOUT + RECEIPT
// ===================================================

const createReceipt = require("./generateReceipt");

app.post("/api/checkout", requireLogin, (req,res)=>{

const {
name,
email,
sid,
dept,
payment,
item_id
} = req.body;

const buyerId = req.session.user.id;

if(!name || !email || !sid || !dept || !payment || !item_id){
return res.status(400).send("Missing checkout details ❌");
}

// Save order in database
const sql = `
INSERT INTO orders
(item_id, buyer_id, buyer_name, buyer_email, student_id, department, payment_method)
VALUES (?,?,?,?,?,?,?)
`;

db.query(
sql,
[item_id, buyerId, name, email, sid, dept, payment],
(err,result)=>{

if(err){
console.log(err);
return res.status(500).send("Order save failed ❌");
}

// Generate receipt
const receiptFile = createReceipt({
name,
email,
sid,
dept,
payment,
item_id
});

res.json({
success:true,
receipt:`/receipts/${receiptFile}`
});

});

});
app.post("/api/request-items", requireLogin, (req,res)=>{

const userId = req.session.user.id;
const username = req.session.user.username;
const message = req.body.message;

if(!message) return res.status(400).send("Message required");

db.query(
"INSERT INTO item_requests(user_id,username,message) VALUES (?,?,?)",
[userId,username,message],
(err)=>{
if(err) return res.status(500).send("DB error");

res.send("Request sent");
});

});

app.get("/api/request-items",(req,res)=>{

db.query(
"SELECT * FROM item_requests ORDER BY created_at DESC LIMIT 100",
(err,rows)=>{

if(err) return res.status(500).send("DB error");

res.json(rows);

});

});

app.delete("/api/request-items/:id", requireLogin, (req,res)=>{

const requestId = req.params.id;
const userId = req.session.user.id;

db.query(
"SELECT user_id FROM item_requests WHERE id=?",
[requestId],
(err,rows)=>{

if(err) return res.status(500).send("DB error");

if(!rows.length) return res.status(404).send("Request not found");

if(Number(rows[0].user_id) !== Number(userId)){
return res.status(403).send("You can delete only your request ❌");
}

db.query(
"DELETE FROM item_requests WHERE id=?",
[requestId],
(err2)=>{

if(err2) return res.status(500).send("DB error");

res.send("Deleted ✅");

});

});

});

// ===================================================
// SECURE DOWNLOAD AFTER PAYMENT
// ===================================================

app.get("/api/orders/:itemId/download", requireLogin, (req,res)=>{

const itemId = req.params.itemId;
const userId = req.session.user.id;

/* Check if user purchased the item */

db.query(
"SELECT * FROM orders WHERE item_id=? AND buyer_id=? LIMIT 1",
[itemId,userId],
(err,rows)=>{

if(err) return res.status(500).send("DB error ❌");

if(!rows.length){
return res.status(403).send("You must purchase this item first ❌");
}

/* Get item file */

db.query(
"SELECT filename, originalname FROM resources WHERE id=?",
[itemId],
(err2,rows2)=>{

if(err2) return res.status(500).send("DB error ❌");

if(!rows2.length) return res.status(404).send("Resource not found ❌");

const file = rows2[0];

const filePath = path.join(__dirname,"uploads",file.filename);

if(!fs.existsSync(filePath)){
return res.status(404).send("File missing ❌");
}

/* Download */

res.download(filePath,file.originalname);

});

});

});
// -------------------- START SERVER --------------------
app.listen(3000, () => {
  console.log("Server running on port 3000");
});