// Usar siempre HTML estático: evita "template.render is not a function" con algunas versiones de Marko/@marko/express
const useMarko = false;

const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');

const UPLOADS_DIR = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOADS_DIR),
    filename: (req, file, cb) => {
      const ext = (file.mimetype === 'image/jpeg' ? '.jpg' : file.mimetype === 'image/png' ? '.png' : file.mimetype === 'image/gif' ? '.gif' : file.mimetype === 'image/webp' ? '.webp' : path.extname(file.originalname) || '.jpg');
      cb(null, 'juglar-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + ext);
    }
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = /^image\/(jpeg|png|gif|webp)$/.test(file.mimetype);
    cb(null, !!ok);
  }
});

const uploadAudio = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOADS_DIR),
    filename: (req, file, cb) => {
      const ext = /^audio\//.test(file.mimetype) ? (file.mimetype === 'audio/mpeg' || file.mimetype === 'audio/mp3' ? '.mp3' : file.mimetype === 'audio/wav' || file.mimetype === 'audio/x-wav' ? '.wav' : file.mimetype === 'audio/ogg' ? '.ogg' : file.mimetype === 'audio/webm' ? '.webm' : path.extname(file.originalname) || '.mp3') : (path.extname(file.originalname) || '.mp3');
      cb(null, 'comp-audio-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + ext);
    }
  }),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = /^audio\/(mpeg|mp3|wav|x-wav|ogg|webm|m4a|x-m4a|mp4)$/.test(file.mimetype) || file.mimetype === 'audio/mp3';
    cb(null, !!ok);
  }
});

const app = express();
const port = process.env.PORT || 3001;
// Usar 127.0.0.1 en lugar de localhost para evitar fallos de conexión en Windows
const apiBase = process.env.API_BASE || 'http://127.0.0.1:3000';
/** En el navegador las peticiones van al mismo origen (este servidor) y el proxy las reenvía al backend. */
const clientApiBase = '';
const BACKEND_MSG = 'Si no ves datos, inicia el backend en <code>http://127.0.0.1:3000</code> (o localhost:3000) y recarga.';

/** Audio por defecto del Visualizador de Fuelle (reproduce y anima el fuelle). Archivo local: Tremenda puya en vivo - Iván Villazón y Pangue Maestre. */
const AUDIO_FUELLE_DEFAULT = '/audio/fuelle-default.mp3';
const AUDIO_FUELLE_FALLBACK = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';
/** Nombre mostrado en el reproductor del visualizador (por defecto). */
const AUDIO_FUELLE_LABEL = 'Tremenda puya en vivo - Iván Villazón y Pangue Maestre';

/** Llama al API y devuelve JSON; si falla (backend caído), devuelve fallback. */
function apiGet(path, fallback = [], options = {}) {
  return fetch(apiBase + path, options)
    .then(r => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
    .then(data => data)
    .catch(() => fallback);
}

if (useMarko) {
  app.use(require('@marko/express').default());
} else {
  console.warn('Usando HTML estático (Marko no disponible en esta versión de Node).');
}

// Proxy /api: capturar body en bruto y reenviarlo al backend (evita que se pierda el JSON)
app.use('/api', express.raw({ type: () => true, limit: '1mb' }), async (req, res) => {
  const url = apiBase + req.originalUrl;
  const bodyInfo = req.method !== 'GET' && req.body ? (Buffer.isBuffer(req.body) ? req.body.length + ' bytes' : 'ok') : '';
  if (bodyInfo) console.log('[Proxy]', req.method, url, 'body:', bodyInfo);
  else if (req.method !== 'GET') console.log('[Proxy]', req.method, url, '(sin body)');
  const opts = { method: req.method, headers: { 'Accept': 'application/json' } };
  if (req.headers['content-type']) opts.headers['Content-Type'] = req.headers['content-type'];
  if (req.headers['authorization']) opts.headers['Authorization'] = req.headers['authorization'];
  if (req.method !== 'GET' && Buffer.isBuffer(req.body) && req.body.length > 0) opts.body = req.body;
  try {
    const backendRes = await fetch(url, opts);
    const text = await backendRes.text();
    if (!backendRes.ok) console.log('[Proxy] Backend respondió', backendRes.status, text.slice(0, 150));
    res.status(backendRes.status);
    const ct = backendRes.headers.get('content-type');
    if (ct) res.set('Content-Type', ct);
    res.send(text);
  } catch (e) {
    console.error('[Proxy] Fallo al conectar con', url, '-', e.message);
    res.status(503).json({
      error: 'Backend no disponible.',
      detalle: e.message,
      solucion: 'En otra terminal ejecuta: cd backend && .\\run-backend.ps1 (debe quedar en http://127.0.0.1:3000)'
    });
  }
});

app.use(express.static(path.join(__dirname, 'public')));

app.post('/upload', upload.single('imagen'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No se envió ninguna imagen. Usa el campo "imagen".' });
  res.json({ url: '/uploads/' + req.file.filename });
}, (err, req, res, next) => {
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'Imagen demasiado grande (máx. 5 MB).' });
  }
  if (err) return res.status(400).json({ error: err.message || 'Error al subir.' });
  next(err);
});

app.post('/upload-audio', uploadAudio.single('audio'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No se envió ningún audio. Usa el campo "audio".' });
  res.json({ url: '/uploads/' + req.file.filename });
}, (err, req, res, next) => {
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'Archivo de audio demasiado grande (máx. 25 MB).' });
  }
  if (err) return res.status(400).json({ error: err.message || 'Error al subir el audio.' });
  next(err);
});

const input = (extra = {}) => ({ apiBase, ...extra });

function sendHtml(res, html) {
  res.type('html').send(html);
}

function escapeHtml(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function youtubeVideoId(url) {
  if (!url || typeof url !== 'string') return null;
  const u = String(url).trim();
  const m1 = u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/);
  return m1 ? m1[1] : null;
}

function layout(apiBase, pageTitle, mainContent) {
  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${escapeHtml(pageTitle)} | The Accordion Digital Muse</title>
<link rel="stylesheet" href="/css/theme.css"/></head>
<body>
<header>
  <h1 class="titulo-festival"><img src="/img/sombrero.png" alt="" class="titulo-sombrero"/> The Accordion Digital Muse</h1>
  <p>Preservando el legado de juglares y parrandas vallenatas</p>
  <nav class="nav-principal">
    <a href="/">Inicio</a> |
    <span class="nav-admin">Administración: <a href="/juglares">Juglares</a> · <a href="/composiciones">Composiciones</a> · <a href="/parrandas">Parrandas</a></span> |
    <a href="/login">Entrar</a> |
    <a href="/register">Registrarse</a>
  </nav>
</header>
<main>${mainContent}</main>
<script src="/js/crud.js"></script>
</body></html>`;
}

app.get('/', (req, res) => {
  if (useMarko) {
    try {
      const template = require('./pages/index.marko');
      return Promise.all([apiGet('/api/juglares', []), apiGet('/api/parrandas', [])]).then(([juglares, parrandas]) => {
        return res.marko(template, input({
          title: 'The Accordion Digital Muse',
          audioUrl: AUDIO_FUELLE_DEFAULT,
          juglares: Array.isArray(juglares) ? juglares : [],
          parrandas: Array.isArray(parrandas) ? parrandas : []
        }));
      }).catch(() => res.marko(template, input({ title: 'The Accordion Digital Muse', audioUrl: '', juglares: [], parrandas: [] })));
    } catch (e) { console.error(e); }
  }
  const title = 'The Accordion Digital Muse';
  const audioUrl = AUDIO_FUELLE_DEFAULT;
  Promise.all([
    apiGet('/api/juglares', []),
    apiGet('/api/parrandas', [])
  ]).then(([juglares, parrandas]) => {
    const list = Array.isArray(juglares) ? juglares : [];
    const parrandasList = Array.isArray(parrandas) ? parrandas : [];
    const juglaresHtml = list.length
      ? `<ul class="juglares-inicio">${list.map(j => {
          const img = j.imagen_url ? `<img class="juglar-img" src="${escapeHtml(j.imagen_url)}" alt="${escapeHtml(j.nombre || '')}"/>` : '';
          return `<li>${img}<a href="/juglares/${j.id}">${escapeHtml(j.nombre)}</a>${j.apodo ? ' <em>' + escapeHtml(j.apodo) + '</em>' : ''}</li>`;
        }).join('')}</ul>`
      : '<p class="backend-note">No hay juglares. <a href="/juglares">Administrar juglares</a> para crear.</p>';
    const parrandasHtml = parrandasList.length
      ? `<ul class="parrandas-inicio">${parrandasList.map(p =>
          `<li class="parranda-inicio-item"><a href="/parranda/${p.id}">${escapeHtml(p.titulo || 'Parranda')}</a>${p.descripcion ? ' <span class="parranda-desc">' + escapeHtml(p.descripcion.slice(0, 120)) + (p.descripcion.length > 120 ? '…' : '') + '</span>' : ''} · <a href="/parranda/${p.id}" class="btn-link">Ver notas y detalles</a></li>`
        ).join('')}</ul>`
      : '<p class="backend-note">No hay parrandas. <a href="/parrandas">Crear parranda</a> para añadir notas y detalles ligados a juglares y composiciones.</p>';
    const main = `
<h2>Inicio</h2>

<section class="inicio-juglares">
  <h3>Juglares</h3>
  <p>Elige un juglar para ver sus composiciones:</p>
  ${juglaresHtml}
</section>

<section class="inicio-parrandas">
  <h3>Parrandas</h3>
  <p>Las parrandas son colecciones donde puedes registrar <strong>notas, anécdotas y detalles</strong> ligados a las composiciones y juglares. Entra en una parranda para ver o editar su contenido.</p>
  ${parrandasHtml}
</section>

<h2>Visualizador de Fuelle</h2>
<div class="visualizador-fuelle" id="visualizador-fuelle-mount">
  <p class="audio-fuelle-now"><span class="audio-fuelle-now-label">Reproduciendo:</span> <span id="audio-fuelle-label">${escapeHtml(AUDIO_FUELLE_LABEL)}</span></p>
  <div class="fuelle-container"><div id="fuelle" class="fuelle" style="transform: scaleX(1)"></div></div>
  <audio id="audio-fuelle" class="audio" controls src="${audioUrl}" preload="metadata"></audio>
</div>
<script>window.AUDIO_FUELLE_DEFAULT_URL=${JSON.stringify(audioUrl)};window.AUDIO_FUELLE_FALLBACK_URL=${JSON.stringify(AUDIO_FUELLE_FALLBACK)};window.AUDIO_FUELLE_LABEL=${JSON.stringify(AUDIO_FUELLE_LABEL)};</script>
<script src="/js/visualizador-fuelle.js"></script>`;
    sendHtml(res, layout(apiBase, title, main));
  }).catch(() => {
    const main = `
<h2>Inicio</h2>
<p class="backend-note">No se pudo conectar al backend. <a href="/">Reintentar</a>.</p>
<h2>Visualizador de Fuelle</h2>
<div class="visualizador-fuelle" id="visualizador-fuelle-mount">
  <p class="audio-fuelle-now"><span class="audio-fuelle-now-label">Reproduciendo:</span> <span id="audio-fuelle-label">${escapeHtml(AUDIO_FUELLE_LABEL)}</span></p>
  <div class="fuelle-container"><div id="fuelle" class="fuelle" style="transform: scaleX(1)"></div></div>
  <audio id="audio-fuelle" class="audio" controls preload="metadata" src="${AUDIO_FUELLE_DEFAULT}"></audio></div>
<script>window.AUDIO_FUELLE_FALLBACK_URL=${JSON.stringify(AUDIO_FUELLE_FALLBACK)};window.AUDIO_FUELLE_LABEL=${JSON.stringify(AUDIO_FUELLE_LABEL)};</script>
<script src="/js/visualizador-fuelle.js"></script>`;
    sendHtml(res, layout(apiBase, title, main));
  });
});

app.get('/login', (req, res) => {
  if (useMarko) {
    try {
      return res.marko(require('./pages/login.marko'), input({}));
    } catch (e) { console.error(e); }
  }
  const main = `<h2>Iniciar sesión</h2>
<form id="form-login" class="form-auth">
<label>Email <input type="email" name="email" required/></label>
<label>Contraseña <input type="password" name="password" required/></label>
<button type="submit" class="btn-primario">Entrar</button></form>
<p id="login-error" class="error" style="display:none;"></p>
<script>
(function(){var f=document.getElementById('form-login');var apiBase='${clientApiBase}';
f.addEventListener('submit',function(e){e.preventDefault();
var fd=new FormData(f);
fetch(apiBase+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:fd.get('email'),password:fd.get('password')})})
.then(function(r){return r.json().then(function(d){if(r.ok){if(d.token)localStorage.setItem('token',d.token);window.location.href='/';}else{document.getElementById('login-error').textContent=d.error||'Error';document.getElementById('login-error').style.display='block';}});}).catch(function(){document.getElementById('login-error').textContent='No se pudo conectar con la API.';document.getElementById('login-error').style.display='block';});});})();
</script>`;
  sendHtml(res, layout(apiBase, 'Iniciar sesión', main));
});

app.get('/register', (req, res) => {
  if (useMarko) {
    try {
      return res.marko(require('./pages/register.marko'), input({}));
    } catch (e) { console.error(e); }
  }
  const main = `<h2>Registrarse</h2>
<p>Registro obligatorio para crear parrandas, comentar y reaccionar.</p>
<form id="form-register" class="form-auth">
<label>Nombre <input type="text" name="nombre" required/></label>
<label>Email <input type="email" name="email" required/></label>
<label>Contraseña <input type="password" name="password" required/></label>
<button type="submit" class="btn-primario">Crear cuenta</button></form>
<p id="register-error" class="error" style="display:none;"></p>
<script>
(function(){var f=document.getElementById('form-register');var apiBase='${clientApiBase}';
f.addEventListener('submit',function(e){e.preventDefault();var fd=new FormData(f);
fetch(apiBase+'/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({nombre:fd.get('nombre'),email:fd.get('email'),password:fd.get('password')})})
.then(function(r){return r.json().then(function(d){if(r.ok)window.location.href='/login';else{document.getElementById('register-error').textContent=d.error||'Error';document.getElementById('register-error').style.display='block';}});}).catch(function(){document.getElementById('register-error').textContent='No se pudo conectar.';document.getElementById('register-error').style.display='block';});});})();
</script>`;
  sendHtml(res, layout(apiBase, 'Registrarse', main));
});

app.get('/parranda/:id', (req, res) => {
  const id = req.params.id;
  if (useMarko) {
    return Promise.all([
      fetch(`${apiBase}/api/parrandas/${id}`).then(r => r.ok ? r.json() : null).catch(() => null),
      fetch(`${apiBase}/api/parrandas/${id}/items`).then(r => r.ok ? r.json() : []).catch(() => [])
    ]).then(([parranda, items]) => {
      try {
        const p = parranda || { titulo: 'Parranda', descripcion: '' };
        const youtubeVideoIdVal = youtubeVideoId(p.youtube_url);
        return res.marko(require('./pages/parranda.marko'), input({
          parranda: Object.assign({}, p, { youtube_video_id: youtubeVideoIdVal }),
          items: Array.isArray(items) ? items : []
        }));
      } catch (e) {
        console.error(e);
        useMarko = false;
      }
    }).catch(() => {}).then(() => {
      if (!res.headersSent) res.redirect('/');
    });
  }
  fetch(`${apiBase}/api/parrandas/${id}`).then(r => r.ok ? r.json() : null).catch(() => null)
    .then(parranda => {
      return fetch(`${apiBase}/api/parrandas/${id}/items`).then(r => r.ok ? r.json() : []).catch(() => [])
        .then(items => {
          const p = parranda || { titulo: 'Parranda', descripcion: '' };
          const ytUrl = p.youtube_url || p.youtubeUrl || '';
          const list = Array.isArray(items) ? items : [];
          const itemsHtml = list.map(i => `<li class="parranda-item"><strong>${escapeHtml(i.composicion_titulo || i.titulo || 'Canción')}</strong><p class="anecdota">${escapeHtml(i.anecdota || '')}</p></li>`).join('');
          const ytId = youtubeVideoId(ytUrl);
          let youtubeHtml = '';
          if (ytUrl) {
            youtubeHtml = '<div class="parranda-youtube"><h3>Ver en YouTube</h3>';
            if (ytId) {
              youtubeHtml += `<div class="yt-embed"><iframe width="560" height="315" src="https://www.youtube.com/embed/${escapeHtml(ytId)}" title="YouTube" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`;
            }
            youtubeHtml += `<p><a href="${escapeHtml(ytUrl)}" target="_blank" rel="noopener">Abrir en YouTube</a></p></div>`;
          }
          sendHtml(res, `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${escapeHtml(p.titulo)} | The Accordion Digital Muse</title>
<link rel="stylesheet" href="/css/theme.css"/></head>
<body>
<header><h1 class="titulo-festival"><img src="/img/sombrero.png" alt="" class="titulo-sombrero"/> The Accordion Digital Muse</h1>
<nav class="nav-principal"><a href="/">Inicio</a> | <span class="nav-admin">Administración: <a href="/juglares">Juglares</a> · <a href="/composiciones">Composiciones</a> · <a href="/parrandas">Parrandas</a></span> | <a href="/login">Entrar</a> | <a href="/register">Registrarse</a></nav></header>
<main><h2>${escapeHtml(p.titulo)}</h2><p class="descripcion">${escapeHtml(p.descripcion || '')}</p>
${youtubeHtml}
<ul class="parranda-items">${itemsHtml}</ul>
<section class="parranda-comentarios"><h3>Comentarios</h3>
<div id="comentarios-list" class="comentarios-list"></div>
<form id="form-comentario" class="form-comentario">
  <textarea name="texto" rows="3" placeholder="Escribe un comentario..." required></textarea>
  <p class="comentario-aviso">Debes <a href="/login">iniciar sesión</a> para comentar.</p>
  <button type="submit" class="btn-primario" id="btn-comentario" style="display:none;">Enviar comentario</button>
</form>
</section>
</main>
<script>
(function(){
  var parrandaId = ${JSON.stringify(id)};
  var apiBase = '';
  var listEl = document.getElementById('comentarios-list');
  var form = document.getElementById('form-comentario');
  var btn = document.getElementById('btn-comentario');
  var aviso = form && form.querySelector('.comentario-aviso');
  var token = typeof localStorage !== 'undefined' && localStorage.getItem('token');
  if (token && aviso) aviso.style.display = 'none';
  if (token && btn) btn.style.display = 'inline-block';
  function loadComentarios() {
    if (!listEl) return;
    fetch(apiBase + '/api/comentarios?parranda_id=' + encodeURIComponent(parrandaId))
      .then(function(r) { return r.json(); })
      .then(function(arr) {
        if (!Array.isArray(arr)) return;
        if (arr.length === 0) { listEl.innerHTML = '<p class="sin-comentarios">Aún no hay comentarios.</p>'; return; }
        listEl.innerHTML = '<ul class="comentarios-lista">' + arr.map(function(c) {
          return '<li class="comentario-item"><p class="comentario-texto">' + (c.texto || '').replace(/</g,'&lt;').replace(/>/g,'&gt;') + '</p></li>';
        }).join('') + '</ul>';
      })
      .catch(function() { listEl.innerHTML = '<p class="sin-comentarios">No se pudieron cargar los comentarios.</p>'; });
  }
  loadComentarios();
  if (form && token) {
    form.addEventListener('submit', function(e) {
      e.preventDefault();
      var texto = (form.texto || form.querySelector('[name=texto]')).value;
      if (!texto || !texto.trim()) return;
      fetch(apiBase + '/api/comentarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
        body: JSON.stringify({ parranda_id: parseInt(parrandaId, 10), texto: texto.trim() })
      }).then(function(r) {
        if (r.ok) { (form.texto || form.querySelector('[name=texto]')).value = ''; loadComentarios(); }
        else r.json().then(function(d) { alert(d.error || 'Error al enviar'); });
      }).catch(function() { alert('Error de conexión'); });
    });
  }
})();
</script>
</body></html>`);
        });
    }).catch(() => sendHtml(res, '<!DOCTYPE html><html><body><h1>Error</h1><a href="/">Inicio</a></body></html>'));
});

// ---------- Juglares (CRUD) ----------
app.get('/juglares', (req, res) => {
  const appOrigin = `${req.protocol}://${req.get('host')}`;
  apiGet('/api/juglares', []).then(list => {
    const items = Array.isArray(list) ? list : [];
    const listHtml = items.length ? items.map(j =>
      `<li class="crud-item"><strong>${escapeHtml(j.nombre)}</strong>${j.apodo ? ' <em>' + escapeHtml(j.apodo) + '</em>' : ''}
        <a href="/juglares/${j.id}/editar" class="btn-link">Editar</a>
        <button type="button" class="btn-link btn-eliminar" data-id="${j.id}" data-api="/api/juglares">Eliminar</button></li>`
    ).join('') : '<li>No hay juglares. <a href="/juglares/nuevo">Crear el primero</a></li>';
    const backendNote = items.length === 0 ? `<p class="backend-note">${BACKEND_MSG.replace(' recarga.', ' <a href="/juglares">recarga</a>.')}<br><strong>Comprobar API:</strong> <a href="/api/juglares">${appOrigin}/api/juglares</a></p>` : '';
    sendHtml(res, layout(apiBase, 'Juglares', `
<h2>Juglares</h2>
${backendNote}
<p><a href="/juglares/nuevo" class="btn-primario">Nuevo juglar</a></p>
<ul class="crud-list">${listHtml}</ul>
<script>crudDelete('${clientApiBase}');</script>`));
  }).catch(() => {
    sendHtml(res, layout(apiBase, 'Juglares', `<h2>Juglares</h2><p class="backend-note">No se pudo conectar al backend. <a href="/juglares">Reintentar</a>. Lista vacía: <a href="/juglares/nuevo">Nuevo juglar</a></p><ul class="crud-list"><li>No hay juglares.</li></ul><script>crudDelete('${clientApiBase}');</script>`));
  });
});

app.get('/juglares/nuevo', (req, res) => {
  const appOrigin = `${req.protocol}://${req.get('host')}`;
  sendHtml(res, layout(apiBase, 'Nuevo juglar', `
<h2>Nuevo juglar</h2>
<p class="backend-note">El backend debe estar en marcha en <strong>http://localhost:3000</strong>. Para comprobar el API (usa el mismo puerto que esta página): <a href="/api/juglares">${appOrigin}/api/juglares</a></p>
<form id="form-juglar" class="form-crud" onsubmit="return false;">
  <label>Nombre <input name="nombre" id="juglar-nombre" required/></label>
  <label>Apodo <input name="apodo"/></label>
  <label>Biografía <textarea name="biografia" rows="4"></textarea></label>
  <label>Imagen URL <input name="imagen_url" type="url" placeholder="https://..."/></label>
  <label>O subir imagen (local): <input name="imagen" type="file" accept="image/jpeg,image/png,image/gif,image/webp"/></label>
  <button type="button" id="btn-crear-juglar" class="btn-primario">Crear</button>
  <a href="/juglares" class="btn-link">Cancelar</a>
</form>
<script>
(function(){
  var api = window.location.origin + '/api/juglares';
  var uploadUrl = window.location.origin + '/upload';
  var btn = document.getElementById('btn-crear-juglar');
  var form = document.getElementById('form-juglar');
  if (!btn || !form) return;
  function getImagenUrl(fd) { return fd.get('imagen_url') && fd.get('imagen_url').trim() ? fd.get('imagen_url').trim() : null; }
  btn.addEventListener('click', function() {
    var nombre = document.getElementById('juglar-nombre').value;
    if (!nombre || !nombre.trim()) { alert('Escribe el nombre del juglar.'); return; }
    var fd = new FormData(form);
    var fileInput = form.querySelector('input[name="imagen"]');
    var imagenUrl = getImagenUrl(fd);
    function submitBody(url) {
      var body = JSON.stringify({ nombre: fd.get('nombre'), apodo: fd.get('apodo') || null, biografia: fd.get('biografia') || null, imagen_url: url || null });
      fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body })
        .then(function(r) {
          if (r.ok) { window.location.href = '/juglares'; return; }
          r.text().then(function(t) { try { var d = JSON.parse(t); alert(d.error || d.message || t); } catch(_) { alert(t || 'Error ' + r.status); } });
        })
        .catch(function() { alert('Error de conexión. ¿Backend en marcha en puerto 3000?'); });
    }
    if (fileInput && fileInput.files && fileInput.files[0]) {
      var ufd = new FormData();
      ufd.append('imagen', fileInput.files[0]);
      fetch(uploadUrl, { method: 'POST', body: ufd })
        .then(function(r) { return r.json().then(function(d) { if (r.ok) submitBody(d.url); else alert(d.error || 'Error al subir imagen'); }); })
        .catch(function() { alert('Error al subir la imagen.'); });
    } else {
      submitBody(imagenUrl);
    }
  });
})();
</script>`));
});

app.get('/juglares/:id/editar', (req, res) => {
  const id = req.params.id;
  apiGet('/api/juglares/' + id, null).then(j => {
    if (!j) return sendHtml(res, layout(apiBase, 'Editar', '<p>No encontrado o backend sin conectar. <a href="/juglares">Volver a Juglares</a></p>'));
    sendHtml(res, layout(apiBase, 'Editar juglar', `
<h2>Editar juglar</h2>
<form id="form-juglar" class="form-crud">
  <label>Nombre <input name="nombre" value="${escapeHtml(j.nombre || '')}" required/></label>
  <label>Apodo <input name="apodo" value="${escapeHtml(j.apodo || '')}"/></label>
  <label>Biografía <textarea name="biografia" rows="4">${escapeHtml(j.biografia || '')}</textarea></label>
  <label>Imagen URL <input name="imagen_url" type="url" value="${escapeHtml(j.imagen_url || '')}" placeholder="https://..."/></label>
  <label>O subir imagen (local): <input name="imagen" type="file" accept="image/jpeg,image/png,image/gif,image/webp"/></label>
  ${j.imagen_url ? '<p class="imagen-actual">Imagen actual: <img src="' + escapeHtml(j.imagen_url) + '" alt="" style="max-width:120px;max-height:80px;vertical-align:middle;"/></p>' : ''}
  <button type="submit" class="btn-primario">Guardar</button>
  <a href="/juglares" class="btn-link">Cancelar</a>
</form>
<script>
(function(){var f=document.getElementById('form-juglar');var api='${clientApiBase}/api/juglares/${id}';var uploadUrl=window.location.origin+'/upload';
function getImagenUrl(fd){return fd.get('imagen_url')&&fd.get('imagen_url').trim()?fd.get('imagen_url').trim():null;}
f.addEventListener('submit',function(e){e.preventDefault();var fd=new FormData(f);var fileInput=f.querySelector('input[name="imagen"]');
function submitBody(url){var body=JSON.stringify({nombre:fd.get('nombre'),apodo:fd.get('apodo')||null,biografia:fd.get('biografia')||null,imagen_url:url||null});
fetch(api,{method:'PUT',headers:{'Content-Type':'application/json'},body:body}).then(function(r){if(r.ok)window.location.href='/juglares';else r.json().then(function(d){alert(d.error||'Error');});}).catch(function(){alert('Error');});}
if(fileInput&&fileInput.files&&fileInput.files[0]){var ufd=new FormData();ufd.append('imagen',fileInput.files[0]);
fetch(uploadUrl,{method:'POST',body:ufd}).then(function(r){return r.json().then(function(d){if(r.ok)submitBody(d.url);else alert(d.error||'Error al subir imagen');});}).catch(function(){alert('Error al subir la imagen.');});}
else{submitBody(getImagenUrl(fd));}});})();
</script>`));
  });
});

// Ver juglar y sus composiciones (debe ir después de /juglares/nuevo y /juglares/:id/editar)
app.get('/juglares/:id', (req, res) => {
  const id = req.params.id;
  if (id === 'nuevo') return res.redirect('/juglares/nuevo');
  Promise.all([
    apiGet('/api/juglares/' + id, null),
    apiGet('/api/composiciones?juglar_id=' + encodeURIComponent(id), [])
  ]).then(([juglar, composiciones]) => {
    if (!juglar) return sendHtml(res, layout(apiBase, 'Juglar', '<p>Juglar no encontrado o backend sin conectar. <a href="/">Inicio</a> · <a href="/juglares">Juglares</a></p>'));
    const compList = Array.isArray(composiciones) ? composiciones : [];
    const compHtml = compList.length
      ? `<ul class="composiciones-juglar">${compList.map(c =>
          `<li><a href="/composiciones/${c.id}">${escapeHtml(c.titulo)}</a>${c.ano ? ' (' + escapeHtml(String(c.ano)) + ')' : ''}</li>`
        ).join('')}</ul>`
      : '<p>Este juglar no tiene composiciones registradas. <a href="/composiciones/nueva">Crear composición</a>.</p>';
    const nombre = escapeHtml(juglar.nombre || 'Juglar');
    sendHtml(res, layout(apiBase, nombre, `
<h2>${nombre}${juglar.apodo ? ' <em>' + escapeHtml(juglar.apodo) + '</em>' : ''}</h2>
<p><a href="/">Inicio</a> · <a href="/juglares">Ver todos los juglares</a> · <a href="/juglares/${id}/editar" class="btn-link">Editar juglar</a></p>
${juglar.biografia ? '<p class="biografia">' + escapeHtml(juglar.biografia) + '</p>' : ''}
<h3>Composiciones</h3>
${compHtml}`));
  });
});

// ---------- Composiciones (CRUD) ----------
app.get('/composiciones', (req, res) => {
  const appOrigin = `${req.protocol}://${req.get('host')}`;
  Promise.all([
    apiGet('/api/juglares', []),
    apiGet('/api/composiciones', [])
  ]).then(([juglares, list]) => {
    const jList = Array.isArray(juglares) ? juglares : [];
    const cList = Array.isArray(list) ? list : [];
    const byJuglar = {};
    jList.forEach(j => { byJuglar[j.id] = j.nombre; });
    const listHtml = cList.length ? cList.map(c => {
      const audioHtml = c.audio_url ? `<audio class="comp-audio-player" controls preload="metadata" src="${escapeHtml(c.audio_url)}"></audio>` : '';
      return `<li class="crud-item comp-item"><div class="comp-item-head"><strong>${escapeHtml(c.titulo)}</strong> (${escapeHtml(byJuglar[c.juglar_id] || c.juglar_id || '')})
        <a href="/composiciones/${c.id}/editar" class="btn-link">Editar</a>
        <button type="button" class="btn-link btn-eliminar" data-id="${c.id}" data-api="/api/composiciones">Eliminar</button></div>${audioHtml ? '<div class="comp-item-audio">' + audioHtml + '</div>' : ''}</li>`;
    }).join('') : '<li>No hay composiciones. <a href="/composiciones/nueva">Crear la primera</a></li>';
    const backendNote = cList.length === 0 ? `<p class="backend-note">${BACKEND_MSG.replace(' recarga.', ' <a href="/composiciones">recarga</a>.')}<br><strong>Comprobar API:</strong> <a href="/api/juglares">${appOrigin}/api/juglares</a></p>` : '';
    sendHtml(res, layout(apiBase, 'Composiciones', `
<h2>Composiciones</h2>
${backendNote}
<p><a href="/composiciones/nueva" class="btn-primario">Nueva composición</a></p>
<ul class="crud-list">${listHtml}</ul>
<script>crudDelete('${clientApiBase}');</script>`));
  }).catch(() => {
    sendHtml(res, layout(apiBase, 'Composiciones', `<h2>Composiciones</h2><p class="backend-note">Lista vacía. <a href="/composiciones/nueva">Nueva composición</a></p><ul class="crud-list"><li>No hay composiciones.</li></ul><script>crudDelete('${clientApiBase}');</script>`));
  });
});

app.get('/composiciones/nueva', (req, res) => {
  apiGet('/api/juglares', []).then(juglares => {
    const opts = (Array.isArray(juglares) ? juglares : []).map(j => `<option value="${j.id}">${escapeHtml(j.nombre)}</option>`).join('');
    const note = !opts ? '<p class="backend-note">Sin juglares en el backend. Crea uno en <a href="/juglares/nuevo">Juglares</a> primero.</p>' : '';
    sendHtml(res, layout(apiBase, 'Nueva composición', `
<h2>Nueva composición</h2>
${note}
<form id="form-comp" class="form-crud" onsubmit="return false;">
  <label>Juglar <select name="juglar_id" id="comp-juglar-id" required><option value="">-- Elegir --</option>${opts}</select></label>
  <label>Título <input name="titulo" id="comp-titulo" required/></label>
  <label>Letra <textarea name="letra" rows="4"></textarea></label>
  <label>Duración (seg) <input name="duracion_segundos" type="number"/></label>
  <label>Audio URL <input name="audio_url" type="url" placeholder="https://..."/></label>
  <label>O subir archivo de audio: <input name="audio" type="file" accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/webm,audio/mp4"/></label>
  <button type="button" id="btn-crear-comp" class="btn-primario">Crear</button>
  <a href="/composiciones" class="btn-link">Cancelar</a>
</form>
<script>
(function(){
  var api = window.location.origin + '/api/composiciones';
  var uploadAudioUrl = window.location.origin + '/upload-audio';
  var btn = document.getElementById('btn-crear-comp');
  var form = document.getElementById('form-comp');
  if (!btn || !form) return;
  function getAudioUrl(fd) { return fd.get('audio_url') && fd.get('audio_url').trim() ? fd.get('audio_url').trim() : null; }
  function submitComp(audioUrl) {
    var fd = new FormData(form);
    var body = JSON.stringify({ juglar_id: Number(fd.get('juglar_id')), titulo: fd.get('titulo'), letra: fd.get('letra') || null, duracion_segundos: fd.get('duracion_segundos') ? Number(fd.get('duracion_segundos')) : null, audio_url: audioUrl || null });
    fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body })
      .then(function(r) { if (r.ok) window.location.href = '/composiciones'; else r.text().then(function(t) { try { var d = JSON.parse(t); alert(d.error || d.message || t); } catch(_) { alert(t || 'Error'); } }); })
      .catch(function() { alert('Error de conexión.'); });
  }
  btn.addEventListener('click', function() {
    var fd = new FormData(form);
    var jid = fd.get('juglar_id');
    if (!jid) { alert('Elige un juglar.'); return; }
    var fileInput = form.querySelector('input[name="audio"]');
    if (fileInput && fileInput.files && fileInput.files[0]) {
      var ufd = new FormData();
      ufd.append('audio', fileInput.files[0]);
      fetch(uploadAudioUrl, { method: 'POST', body: ufd })
        .then(function(r) { return r.json().then(function(d) { if (r.ok) submitComp(d.url); else alert(d.error || 'Error al subir audio'); }); })
        .catch(function() { alert('Error al subir el audio.'); });
    } else { submitComp(getAudioUrl(fd)); }
  });
})();
</script>`));
  });
});

app.get('/composiciones/:id/editar', (req, res) => {
  const id = req.params.id;
  Promise.all([
    apiGet('/api/juglares', []),
    apiGet('/api/composiciones/' + id, null)
  ]).then(([juglares, c]) => {
    const jList = Array.isArray(juglares) ? juglares : [];
    if (!c) return sendHtml(res, layout(apiBase, 'Editar', '<p>No encontrado o backend sin conectar. <a href="/composiciones">Volver a Composiciones</a></p>'));
    const opts = jList.map(j => `<option value="${j.id}"${j.id === c.juglar_id ? ' selected' : ''}>${escapeHtml(j.nombre)}</option>`).join('');
    sendHtml(res, layout(apiBase, 'Editar composición', `
<h2>Editar composición</h2>
<form id="form-comp-edit" class="form-crud" onsubmit="return false;">
  <label>Juglar <select name="juglar_id" required>${opts || '<option value="">-- Elegir --</option>'}</select></label>
  <label>Título <input name="titulo" value="${escapeHtml(c.titulo || '')}" required/></label>
  <label>Letra <textarea name="letra" rows="4">${escapeHtml(c.letra || '')}</textarea></label>
  <label>Duración (seg) <input name="duracion_segundos" type="number" value="${c.duracion_segundos || ''}"/></label>
  <label>Audio URL <input name="audio_url" type="url" value="${escapeHtml(c.audio_url || '')}" placeholder="https://..."/></label>
  <label>O subir archivo de audio: <input name="audio" type="file" accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/webm,audio/mp4"/></label>
  ${c.audio_url ? '<p class="audio-actual">Audio actual: <audio controls preload="metadata" src="' + escapeHtml(c.audio_url) + '"></audio></p>' : ''}
  <button type="button" id="btn-guardar-comp" class="btn-primario">Guardar</button>
  <a href="/composiciones" class="btn-link">Cancelar</a>
</form>
<script>
(function(){
  var compId = ${JSON.stringify(id)};
  var api = window.location.origin + '/api/composiciones/' + compId;
  var uploadAudioUrl = window.location.origin + '/upload-audio';
  var btn = document.getElementById('btn-guardar-comp');
  var form = document.getElementById('form-comp-edit');
  if (!btn || !form) return;
  function getAudioUrl(fd) { return fd.get('audio_url') && fd.get('audio_url').trim() ? fd.get('audio_url').trim() : null; }
  function submitComp(audioUrl) {
    var fd = new FormData(form);
    var body = JSON.stringify({ juglar_id: Number(fd.get('juglar_id')), titulo: fd.get('titulo'), letra: fd.get('letra') || null, duracion_segundos: fd.get('duracion_segundos') ? Number(fd.get('duracion_segundos')) : null, audio_url: audioUrl || null });
    fetch(api, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: body })
      .then(function(r) { if (r.ok) window.location.href = '/composiciones'; else r.text().then(function(t) { try { var d = JSON.parse(t); alert(d.error || d.message || t); } catch(_) { alert(t || 'Error ' + r.status); } }); })
      .catch(function() { alert('Error de conexión.'); });
  }
  btn.addEventListener('click', function() {
    var fd = new FormData(form);
    var fileInput = form.querySelector('input[name="audio"]');
    if (fileInput && fileInput.files && fileInput.files[0]) {
      var ufd = new FormData();
      ufd.append('audio', fileInput.files[0]);
      fetch(uploadAudioUrl, { method: 'POST', body: ufd })
        .then(function(r) { return r.json().then(function(d) { if (r.ok) submitComp(d.url); else alert(d.error || 'Error al subir audio'); }); })
        .catch(function() { alert('Error al subir el audio.'); });
    } else { submitComp(getAudioUrl(fd)); }
  });
})();
</script>`));
  });
});

// Ver composición (detalle y reproductor); debe ir después de /composiciones/:id/editar
app.get('/composiciones/:id', (req, res) => {
  const id = req.params.id;
  if (id === 'nueva') return res.redirect('/composiciones/nueva');
  Promise.all([
    apiGet('/api/composiciones/' + id, null),
    apiGet('/api/juglares', [])
  ]).then(([c, juglares]) => {
    if (!c) return sendHtml(res, layout(apiBase, 'Composición', '<p>Composición no encontrada. <a href="/">Inicio</a> · <a href="/composiciones">Composiciones</a></p>'));
    const jList = Array.isArray(juglares) ? juglares : [];
    const juglarNombre = (jList.find(j => j.id === c.juglar_id) || {}).nombre || ('Juglar #' + c.juglar_id);
    const titulo = escapeHtml(c.titulo || 'Composición');
    const audioHtml = c.audio_url
      ? `<div class="comp-detail-audio"><h3>Escuchar</h3><audio class="comp-audio-player" controls preload="metadata" src="${escapeHtml(c.audio_url)}"></audio></div>`
      : '<p>Sin audio.</p>';
    const letraHtml = c.letra ? `<div class="comp-detail-letra"><h3>Letra</h3><pre class="letra-texto">${escapeHtml(c.letra)}</pre></div>` : '';
    sendHtml(res, layout(apiBase, titulo, `
<h2>${titulo}</h2>
<p><a href="/">Inicio</a> · <a href="/juglares/${c.juglar_id}">${escapeHtml(juglarNombre)}</a> · <a href="/composiciones">Composiciones</a> · <a href="/composiciones/${id}/editar" class="btn-link">Editar</a></p>
${audioHtml}
${letraHtml}
<p><a href="/juglares/${c.juglar_id}" class="btn-primario">Volver al juglar</a></p>`));
  });
});

// ---------- Parrandas ----------
app.get('/parrandas', (req, res) => {
  const appOrigin = `${req.protocol}://${req.get('host')}`;
  const token = '';
  apiGet('/api/parrandas', []).then(list => {
    const items = Array.isArray(list) ? list : [];
    const listHtml = items.length ? items.map(p =>
      `<li class="crud-item"><strong>${escapeHtml(p.titulo)}</strong>
        <a href="/parranda/${p.id}">Ver</a>
        <a href="/parrandas/${p.id}/editar" class="btn-link">Editar</a>
        <button type="button" class="btn-link btn-eliminar" data-id="${p.id}" data-api="/api/parrandas">Eliminar</button></li>`
    ).join('') : '<li>No hay parrandas. <a href="/parrandas/nueva">Crear la primera</a></li>';
    const backendNote = items.length === 0 ? `<p class="backend-note">${BACKEND_MSG.replace(' recarga.', ' <a href="/parrandas">recarga</a>.')}<br><strong>Comprobar API:</strong> <a href="/api/juglares">${appOrigin}/api/juglares</a></p>` : '';
    sendHtml(res, layout(apiBase, 'Parrandas', `
<h2>Parrandas</h2>
${backendNote}
<p><a href="/parrandas/nueva" class="btn-primario">Nueva parranda</a></p>
<ul class="crud-list">${listHtml}</ul>
<script>crudDelete('${clientApiBase}');</script>`));
  }).catch(() => {
    sendHtml(res, layout(apiBase, 'Parrandas', `<h2>Parrandas</h2><p class="backend-note">Lista vacía. <a href="/parrandas/nueva">Nueva parranda</a></p><ul class="crud-list"><li>No hay parrandas.</li></ul><script>crudDelete('${clientApiBase}');</script>`));
  });
});

app.get('/parrandas/nueva', (req, res) => {
  sendHtml(res, layout(apiBase, 'Nueva parranda', `
<h2>Nueva parranda</h2>
<form id="form-parranda" class="form-crud" onsubmit="return false;">
  <label>Título <input name="titulo" id="parranda-titulo" required/></label>
  <label>Descripción <textarea name="descripcion" rows="3"></textarea></label>
  <label>URL de YouTube <input name="youtube_url" type="url" placeholder="https://www.youtube.com/watch?v=..."/></label>
  <button type="button" id="btn-crear-parranda" class="btn-primario">Crear</button>
  <a href="/parrandas" class="btn-link">Cancelar</a>
</form>
<script>
(function(){
  var api = window.location.origin + '/api/parrandas';
  var btn = document.getElementById('btn-crear-parranda');
  var form = document.getElementById('form-parranda');
  if (!btn || !form) return;
  btn.addEventListener('click', function() {
    var fd = new FormData(form);
    var body = JSON.stringify({ titulo: fd.get('titulo'), descripcion: fd.get('descripcion') || null, youtube_url: fd.get('youtube_url') && fd.get('youtube_url').trim() ? fd.get('youtube_url').trim() : null });
    var headers = { 'Content-Type': 'application/json' };
    var token = localStorage.getItem('token');
    if (token) headers['Authorization'] = 'Bearer ' + token;
    fetch(api, { method: 'POST', headers: headers, body: body })
      .then(function(r) { if (r.ok) window.location.href = '/parrandas'; else r.text().then(function(t) { try { var d = JSON.parse(t); alert(d.error || d.message || t); } catch(_) { alert(t || 'Error'); } }); })
      .catch(function() { alert('Error de conexión.'); });
  });
})();
</script>`));
});

app.get('/parrandas/:id/editar', (req, res) => {
  const id = req.params.id;
  apiGet('/api/parrandas/' + id, null).then(p => {
    if (!p) return sendHtml(res, layout(apiBase, 'Editar parranda', '<p>Parranda no encontrada o backend sin conectar. <a href="/parrandas">Volver a Parrandas</a></p>'));
    const titulo = escapeHtml(p.titulo || '');
    const descripcion = escapeHtml(p.descripcion || '');
    const youtubeUrl = escapeHtml(p.youtube_url || p.youtubeUrl || '');
    sendHtml(res, layout(apiBase, 'Editar parranda', `
<h2>Editar parranda</h2>
<form id="form-parranda-editar" class="form-crud" onsubmit="return false;">
  <label>Título <input name="titulo" value="${titulo}" required/></label>
  <label>Descripción <textarea name="descripcion" rows="3">${descripcion}</textarea></label>
  <label>URL de YouTube <input name="youtube_url" type="url" value="${youtubeUrl}" placeholder="https://www.youtube.com/watch?v=..."/></label>
  <button type="submit" class="btn-primario">Guardar</button>
  <a href="/parrandas" class="btn-link">Cancelar</a>
</form>
<script>
(function(){
  var form = document.getElementById('form-parranda-editar');
  var api = window.location.origin + '/api/parrandas/${id}';
  if (!form) return;
  form.addEventListener('submit', function(e) {
    e.preventDefault();
    var fd = new FormData(form);
    var body = JSON.stringify({
      titulo: fd.get('titulo'),
      descripcion: fd.get('descripcion') || null,
      youtube_url: fd.get('youtube_url') && fd.get('youtube_url').trim() ? fd.get('youtube_url').trim() : null
    });
    var headers = { 'Content-Type': 'application/json' };
    var token = localStorage.getItem('token');
    if (token) headers['Authorization'] = 'Bearer ' + token;
    fetch(api, { method: 'PUT', headers: headers, body: body })
      .then(function(r) {
        if (r.ok) window.location.href = '/parrandas';
        else r.text().then(function(t) {
          try { var d = JSON.parse(t); alert(d.error || d.message || t); } catch(_) { alert(t || 'Error'); }
        });
      })
      .catch(function() { alert('Error de conexión.'); });
  });
})();
</script>`));
  });
});

app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).send('<h1>Error</h1><pre>' + (err.stack || err.message) + '</pre>');
});

app.listen(port, () => {
  console.log(`Frontend en http://localhost:${port}`);
  fetch(apiBase + '/api/juglares').then(r => {
    if (r.ok) console.log('Backend OK:', apiBase);
    else console.warn('Backend respondió', r.status, '-', apiBase);
  }).catch(e => console.warn('Backend no responde en', apiBase, '-', e.message));
});
