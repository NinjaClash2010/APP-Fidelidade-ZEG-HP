import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const JWT_SECRET = process.env.JWT_SECRET || "zumba-secret-key-123";
const db = new Database("loyalty.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    photo TEXT,
    role TEXT CHECK(role IN ('instructor', 'student')) NOT NULL
  );

  CREATE TABLE IF NOT EXISTS communities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    photo TEXT,
    invite_code TEXT UNIQUE NOT NULL,
    instructor_id INTEGER NOT NULL,
    FOREIGN KEY (instructor_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS community_members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    community_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(community_id, user_id),
    FOREIGN KEY (community_id) REFERENCES communities(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS loyalty_cards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    community_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    total_stamps INTEGER NOT NULL,
    reward TEXT NOT NULL,
    color TEXT DEFAULT '#f43f5e',
    icon TEXT DEFAULT 'Zap',
    FOREIGN KEY (community_id) REFERENCES communities(id)
  );

  CREATE TABLE IF NOT EXISTS user_cards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    card_id INTEGER NOT NULL,
    stamps_collected INTEGER DEFAULT 0,
    completed BOOLEAN DEFAULT 0,
    UNIQUE(user_id, card_id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (card_id) REFERENCES loyalty_cards(id)
  );

  CREATE TABLE IF NOT EXISTS stamps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_card_id INTEGER NOT NULL,
    instructor_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_card_id) REFERENCES user_cards(id),
    FOREIGN KEY (instructor_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS rewards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    card_id INTEGER NOT NULL,
    reward_type TEXT NOT NULL,
    qr_token TEXT UNIQUE NOT NULL,
    status TEXT CHECK(status IN ('available', 'redeemed')) DEFAULT 'available',
    redeemed_by_instructor INTEGER,
    redeemed_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (card_id) REFERENCES loyalty_cards(id),
    FOREIGN KEY (redeemed_by_instructor) REFERENCES users(id)
  );
`);

async function startServer() {
  const app = express();
  app.use(express.json());

  // Auth Middleware
  const authenticate = (req: any, res: any, next: any) => {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ error: "Unauthorized" });
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
      next();
    } catch (err) {
      res.status(401).json({ error: "Invalid token" });
    }
  };

  // --- Auth Routes ---
  app.post("/api/auth/register", async (req, res) => {
    const { name, email, password, role } = req.body;
    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const result = db.prepare("INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)").run(name, email, hashedPassword, role);
      const token = jwt.sign({ id: result.lastInsertRowid, role }, JWT_SECRET);
      res.json({ token, user: { id: result.lastInsertRowid, name, email, role } });
    } catch (err: any) {
      res.status(400).json({ error: err.message.includes("UNIQUE") ? "Este email já está registado" : "Falha no registo" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as any;
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: "Credenciais inválidas" });
    }
    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET);
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  });

  app.get("/api/auth/me", authenticate, (req: any, res) => {
    const user = db.prepare("SELECT id, name, email, role, photo FROM users WHERE id = ?").get(req.user.id);
    res.json(user);
  });

  // --- Community Routes ---
  app.post("/api/communities", authenticate, (req: any, res) => {
    if (req.user.role !== 'instructor') return res.status(403).json({ error: "Apenas instrutores podem criar grupos" });
    const { name, description } = req.body;
    const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const result = db.prepare("INSERT INTO communities (name, description, invite_code, instructor_id) VALUES (?, ?, ?, ?)").run(name, description, inviteCode, req.user.id);
    res.json({ id: result.lastInsertRowid, inviteCode });
  });

  app.get("/api/communities", authenticate, (req: any, res) => {
    let communities;
    if (req.user.role === 'instructor') {
      communities = db.prepare(`
        SELECT c.*, (SELECT COUNT(*) FROM community_members WHERE community_id = c.id) as member_count 
        FROM communities c 
        WHERE c.instructor_id = ?
      `).all(req.user.id);
    } else {
      communities = db.prepare(`
        SELECT c.*, (SELECT COUNT(*) FROM community_members WHERE community_id = c.id) as member_count
        FROM communities c
        JOIN community_members cm ON c.id = cm.community_id
        WHERE cm.user_id = ?
      `).all(req.user.id);
    }
    res.json(communities);
  });

  app.post("/api/communities/join", authenticate, (req: any, res) => {
    const { inviteCode } = req.body;
    const community = db.prepare("SELECT id FROM communities WHERE invite_code = ?").get(inviteCode) as any;
    if (!community) return res.status(404).json({ error: "Grupo não encontrado" });
    try {
      db.prepare("INSERT INTO community_members (community_id, user_id) VALUES (?, ?)").run(community.id, req.user.id);
      res.json({ success: true, communityId: community.id });
    } catch (err) {
      res.status(400).json({ error: "Já és membro deste grupo" });
    }
  });

  // --- Loyalty Card Routes ---
  app.post("/api/cards", authenticate, (req: any, res) => {
    if (req.user.role !== 'instructor') return res.status(403).json({ error: "Forbidden" });
    const { communityId, title, totalStamps, reward, color, icon } = req.body;
    const result = db.prepare("INSERT INTO loyalty_cards (community_id, title, total_stamps, reward, color, icon) VALUES (?, ?, ?, ?, ?, ?)").run(communityId, title, totalStamps, reward, color, icon);
    res.json({ id: result.lastInsertRowid });
  });

  app.get("/api/communities/:id/cards", authenticate, (req: any, res) => {
    const cards = db.prepare("SELECT * FROM loyalty_cards WHERE community_id = ?").all(req.params.id);
    res.json(cards);
  });

  app.get("/api/student/cards", authenticate, (req: any, res) => {
    const cards = db.prepare(`
      SELECT lc.*, uc.stamps_collected, uc.completed, c.name as community_name
      FROM loyalty_cards lc
      JOIN communities c ON lc.community_id = c.id
      JOIN community_members cm ON c.id = cm.community_id
      LEFT JOIN user_cards uc ON lc.id = uc.card_id AND uc.user_id = ?
      WHERE cm.user_id = ?
    `).all(req.user.id, req.user.id);
    res.json(cards);
  });

  // --- Stamp & Reward Logic ---
  app.post("/api/stamps/add", authenticate, (req: any, res) => {
    if (req.user.role !== 'instructor') return res.status(403).json({ error: "Acesso negado" });
    const { studentId, cardId } = req.body;
    
    db.transaction(() => {
      let userCard = db.prepare("SELECT * FROM user_cards WHERE user_id = ? AND card_id = ?").get(studentId, cardId) as any;
      if (!userCard) {
        const result = db.prepare("INSERT INTO user_cards (user_id, card_id, stamps_collected) VALUES (?, ?, 1)").run(studentId, cardId);
        userCard = { id: result.lastInsertRowid, stamps_collected: 1 };
      } else {
        if (userCard.completed) throw new Error("Cartão já completado");
        db.prepare("UPDATE user_cards SET stamps_collected = stamps_collected + 1 WHERE id = ?").run(userCard.id);
        userCard.stamps_collected += 1;
      }

      db.prepare("INSERT INTO stamps (user_card_id, instructor_id) VALUES (?, ?)").run(userCard.id, req.user.id);

      const card = db.prepare("SELECT total_stamps, reward FROM loyalty_cards WHERE id = ?").get(cardId) as any;
      if (userCard.stamps_collected >= card.total_stamps) {
        db.prepare("UPDATE user_cards SET completed = 1 WHERE id = ?").run(userCard.id);
        const qrToken = jwt.sign({ studentId, cardId, type: 'reward' }, JWT_SECRET);
        db.prepare("INSERT INTO rewards (user_id, card_id, reward_type, qr_token) VALUES (?, ?, ?, ?)").run(studentId, cardId, card.reward, qrToken);
      }
    })();

    res.json({ success: true });
  });

  app.post("/api/rewards/redeem", authenticate, (req: any, res) => {
    if (req.user.role !== 'instructor') return res.status(403).json({ error: "Acesso negado" });
    const { qrToken } = req.body;
    try {
      const decoded = jwt.verify(qrToken, JWT_SECRET) as any;
      const reward = db.prepare("SELECT * FROM rewards WHERE qr_token = ? AND status = 'available'").get(qrToken) as any;
      if (!reward) return res.status(400).json({ error: "Prémio não encontrado ou já resgatado" });

      db.prepare("UPDATE rewards SET status = 'redeemed', redeemed_by_instructor = ?, redeemed_at = CURRENT_TIMESTAMP WHERE id = ?")
        .run(req.user.id, reward.id);
      
      res.json({ success: true, reward: reward.reward_type });
    } catch (err) {
      res.status(400).json({ error: "Token de prémio inválido" });
    }
  });

  app.get("/api/student/rewards", authenticate, (req: any, res) => {
    const rewards = db.prepare(`
      SELECT r.*, lc.title as card_title, c.name as community_name
      FROM rewards r
      JOIN loyalty_cards lc ON r.card_id = lc.id
      JOIN communities c ON lc.community_id = c.id
      WHERE r.user_id = ?
      ORDER BY r.created_at DESC
    `).all(req.user.id);
    res.json(rewards);
  });

  app.get("/api/instructor/stats", authenticate, (req: any, res) => {
    if (req.user.role !== 'instructor') return res.status(403).json({ error: "Forbidden" });
    const stats = {
      totalStudents: db.prepare(`
        SELECT COUNT(DISTINCT user_id) as count FROM community_members cm
        JOIN communities c ON cm.community_id = c.id
        WHERE c.instructor_id = ?
      `).get(req.user.id),
      totalStamps: db.prepare("SELECT COUNT(*) as count FROM stamps WHERE instructor_id = ?").get(req.user.id),
      redeemedRewards: db.prepare("SELECT COUNT(*) as count FROM rewards WHERE redeemed_by_instructor = ?").get(req.user.id),
      recentActivity: db.prepare(`
        SELECT s.created_at, u.name as student_name, lc.title as card_title
        FROM stamps s
        JOIN user_cards uc ON s.user_card_id = uc.id
        JOIN users u ON uc.user_id = u.id
        JOIN loyalty_cards lc ON uc.card_id = lc.id
        WHERE s.instructor_id = ?
        ORDER BY s.created_at DESC LIMIT 10
      `).all(req.user.id)
    };
    res.json(stats);
  });

  // --- Vite Middleware ---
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

  app.listen(3000, "0.0.0.0", () => {
    console.log("Server running on http://localhost:3000");
  });
}

startServer();
