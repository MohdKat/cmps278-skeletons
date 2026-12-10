const express = require('express');
const session = require('express-session');
const path = require('path');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: false }));
app.use(session({
  name: 'shopSession',
  secret: 'aub-store-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 30 * 60 * 1000 }
}));

// prices live on the server ONLY
const PRODUCTS = {
  hoodie:   { name: 'AUB Hoodie',   price: 35 },
  mug:      { name: 'AUB Mug',      price: 12 },
  notebook: { name: 'AUB Notebook', price: 6 }
};

// every view gets the header data
app.use(function (req, res, next) {
  const cart = req.session.cart || {};
  let count = 0;
  for (const id in cart) count += cart[id];
  res.locals.username = req.session.username;
  res.locals.cartCount = count;
  next();
});

// a message shown once: read it and delete it
function takeMsg(req) {
  const msg = req.session.msg;
  delete req.session.msg;
  return msg;
}

function cartLines(cart) {
  const lines = [];
  let total = 0;
  for (const id in cart) {
    const p = PRODUCTS[id];
    const subtotal = p.price * cart[id];
    lines.push({ id: id, name: p.name, price: p.price, qty: cart[id], subtotal: subtotal });
    total += subtotal;
  }
  return { lines: lines, total: total };
}

function requireLogin(req, res, next) {
  if (req.session.username) return next();
  req.session.msg = 'Please log in to check out. Your cart is saved.';
  res.redirect('/login');
}

app.get('/', function (req, res) {
  res.render('products', { products: PRODUCTS, msg: takeMsg(req), error: null });
});

app.post('/cart/add', function (req, res) {
  const id = req.body.id;
  const qtyText = req.body.qty || '';
  const qty = Number(qtyText);
  if (!PRODUCTS[id] || !/^\d+$/.test(qtyText) || qty < 1 || qty > 10) {
    return res.status(400).render('products', { products: PRODUCTS, msg: null,
                                                error: 'Invalid product or quantity.' });
  }
  req.session.cart = req.session.cart || {};
  req.session.cart[id] = (req.session.cart[id] || 0) + qty;
  req.session.msg = 'Added ' + qty + ' x ' + PRODUCTS[id].name + '.';
  res.redirect('/');
});

app.get('/cart', function (req, res) {
  const c = cartLines(req.session.cart || {});
  res.render('cart', { lines: c.lines, total: c.total, msg: takeMsg(req) });
});

app.post('/cart/remove', function (req, res) {
  if (req.session.cart) delete req.session.cart[req.body.id];
  res.redirect('/cart');
});

app.post('/cart/empty', function (req, res) {
  req.session.cart = {};
  res.redirect('/cart');
});

app.get('/login', function (req, res) {
  res.render('login', { msg: takeMsg(req), error: null });
});

app.post('/login', function (req, res, next) {
  const username = req.body.username || '';
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
    return res.status(400).render('login', { msg: null, error: 'Username: 3 to 20 letters, digits or _.' });
  }
  const cart = req.session.cart;            // keep the cart across the new session id
  const orders = req.session.orders;
  req.session.regenerate(function (err) {
    if (err) return next(err);
    req.session.username = username;
    req.session.cart = cart || {};
    req.session.orders = orders || [];
    req.session.save(function (err) {
      if (err) return next(err);
      res.redirect('/cart');
    });
  });
});

app.post('/checkout', requireLogin, function (req, res) {
  const c = cartLines(req.session.cart || {});
  if (c.lines.length === 0) { req.session.msg = 'Your cart is empty.'; return res.redirect('/cart'); }
  req.session.orders = req.session.orders || [];
  const order = {
    number: req.session.orders.length + 1,
    items: c.lines.map(function (l) { return l.qty + ' x ' + l.name; }).join(', '),
    total: c.total,
    time: new Date().toLocaleString('en-GB')
  };
  req.session.orders.push(order);
  req.session.cart = {};
  req.session.msg = 'Order #' + order.number + ' placed. Total: $' + order.total + '.';
  res.redirect('/orders');
});

app.get('/orders', requireLogin, function (req, res) {
  res.render('orders', { orders: req.session.orders || [], msg: takeMsg(req) });
});

app.post('/logout', function (req, res, next) {
  req.session.destroy(function (err) {
    if (err) return next(err);
    res.clearCookie('shopSession');
    res.redirect('/');
  });
});

app.listen(3001, function () { console.log('Ex 2 on http://localhost:3001'); });
