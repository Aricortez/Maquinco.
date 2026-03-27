const express = require('express');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

// ── Middlewares ──────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname))); // Sirve tus archivos HTML

// ── Base de Datos SQLite ─────────────────────────────────────
const db = new Database('maquinco.db');

// Crear tablas si no existen
db.exec(`
  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS clientes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    correo TEXT,
    fecha TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS comentarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    texto TEXT NOT NULL,
    fecha TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS encuestas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    calificacion INTEGER NOT NULL,
    fecha TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS productos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    categoria TEXT NOT NULL,
    precio TEXT NOT NULL
  );
`);

// ── Crear admin por defecto si no existe ─────────────────────
const adminExiste = db.prepare('SELECT * FROM admins WHERE usuario = ?').get('admin_maquinco');
if (!adminExiste) {
  const hash = bcrypt.hashSync('maquinco2026', 10);
  db.prepare('INSERT INTO admins (usuario, password) VALUES (?, ?)').run('admin_maquinco', hash);
  console.log('✅ Admin creado: usuario=admin_maquinco | password=maquinco2026');
}

// ── Insertar productos por defecto si la tabla está vacía ────
const totalProductos = db.prepare('SELECT COUNT(*) as total FROM productos').get();
if (totalProductos.total === 0) {
  const insertar = db.prepare('INSERT INTO productos (nombre, categoria, precio) VALUES (?, ?, ?)');
  insertar.run('Excavadora Cat 320', 'Maquinaria Pesada', '$3,500 / día');
  insertar.run('Retroexcavadora 416F2', 'Maquinaria Pesada', '$2,800 / día');
  insertar.run('Vibrocompactador CS54B', 'Maquinaria Pesada', '$3,200 / día');
  insertar.run('Motoniveladora 120K', 'Maquinaria Pesada', '$4,100 / día');
  console.log('✅ Productos iniciales cargados');
}

// ════════════════════════════════════════════════════════════
//  RUTAS API
// ════════════════════════════════════════════════════════════

// ── LOGIN ADMIN ──────────────────────────────────────────────
app.post('/api/login', (req, res) => {
  const { usuario, password } = req.body;
  const admin = db.prepare('SELECT * FROM admins WHERE usuario = ?').get(usuario);

  if (!admin) return res.status(401).json({ ok: false, mensaje: 'Usuario no encontrado' });

  const valido = bcrypt.compareSync(password, admin.password);
  if (!valido) return res.status(401).json({ ok: false, mensaje: 'Contraseña incorrecta' });

  res.json({ ok: true, mensaje: 'Acceso concedido' });
});

// ── CAMBIAR CONTRASEÑA ───────────────────────────────────────
app.post('/api/cambiar-password', (req, res) => {
  const { usuario, passwordActual, passwordNueva } = req.body;
  const admin = db.prepare('SELECT * FROM admins WHERE usuario = ?').get(usuario);

  if (!admin) return res.status(404).json({ ok: false, mensaje: 'Admin no encontrado' });

  const valido = bcrypt.compareSync(passwordActual, admin.password);
  if (!valido) return res.status(401).json({ ok: false, mensaje: 'Contraseña actual incorrecta' });

  const nuevoHash = bcrypt.hashSync(passwordNueva, 10);
  db.prepare('UPDATE admins SET password = ? WHERE usuario = ?').run(nuevoHash, usuario);
  res.json({ ok: true, mensaje: 'Contraseña actualizada correctamente' });
});

// ── CLIENTES ─────────────────────────────────────────────────
app.get('/api/clientes', (req, res) => {
  const clientes = db.prepare('SELECT * FROM clientes ORDER BY id DESC').all();
  res.json(clientes);
});

app.post('/api/clientes', (req, res) => {
  const { nombre, correo } = req.body;
  if (!nombre) return res.status(400).json({ ok: false, mensaje: 'Nombre requerido' });
  const fecha = new Date().toLocaleDateString('es-MX');
  db.prepare('INSERT INTO clientes (nombre, correo, fecha) VALUES (?, ?, ?)').run(nombre, correo || '', fecha);
  res.json({ ok: true, mensaje: 'Cliente registrado' });
});

// ── COMENTARIOS ──────────────────────────────────────────────
app.get('/api/comentarios', (req, res) => {
  const comentarios = db.prepare('SELECT * FROM comentarios ORDER BY id DESC').all();
  res.json(comentarios);
});

app.post('/api/comentarios', (req, res) => {
  const { texto } = req.body;
  if (!texto) return res.status(400).json({ ok: false, mensaje: 'Texto requerido' });
  const fecha = new Date().toLocaleDateString('es-MX');
  db.prepare('INSERT INTO comentarios (texto, fecha) VALUES (?, ?)').run(texto, fecha);
  res.json({ ok: true, mensaje: 'Comentario guardado' });
});

// ── ENCUESTAS ────────────────────────────────────────────────
app.get('/api/encuestas', (req, res) => {
  const total = db.prepare('SELECT COUNT(*) as total FROM encuestas').get();
  const promedio = db.prepare('SELECT AVG(calificacion) as prom FROM encuestas').get();
  res.json({ total: total.total, promedio: promedio.prom ? promedio.prom.toFixed(1) : '0.0' });
});

app.post('/api/encuestas', (req, res) => {
  const { calificacion } = req.body;
  if (!calificacion) return res.status(400).json({ ok: false, mensaje: 'Calificación requerida' });
  const fecha = new Date().toLocaleDateString('es-MX');
  db.prepare('INSERT INTO encuestas (calificacion, fecha) VALUES (?, ?)').run(calificacion, fecha);
  res.json({ ok: true, mensaje: 'Encuesta registrada' });
});

// ── PRODUCTOS ────────────────────────────────────────────────
app.get('/api/productos', (req, res) => {
  const productos = db.prepare('SELECT * FROM productos ORDER BY id DESC').all();
  res.json(productos);
});

app.post('/api/productos', (req, res) => {
  const { nombre, categoria, precio } = req.body;
  if (!nombre || !precio) return res.status(400).json({ ok: false, mensaje: 'Nombre y precio requeridos' });
  db.prepare('INSERT INTO productos (nombre, categoria, precio) VALUES (?, ?, ?)').run(nombre, categoria, precio);
  res.json({ ok: true, mensaje: 'Producto guardado' });
});

app.delete('/api/productos/:id', (req, res) => {
  db.prepare('DELETE FROM productos WHERE id = ?').run(req.params.id);
  res.json({ ok: true, mensaje: 'Producto eliminado' });
});

// ── Iniciar servidor ─────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 Servidor Maquinco corriendo en: http://localhost:${PORT}`);
  console.log(`📂 Abre en tu navegador: http://localhost:${PORT}/index.html\n`);
});