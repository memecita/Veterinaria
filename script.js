// Menú móvil
const btn = document.querySelector('.menu-btn');
const menu = document.getElementById('menu');
if (btn && menu) {
  btn.addEventListener('click', () => {
    const abierto = menu.classList.toggle('abierto');
    btn.setAttribute('aria-expanded', abierto);
  });
  menu.addEventListener('click', e => {
    if (e.target.closest('a')) { menu.classList.remove('abierto'); btn.setAttribute('aria-expanded', 'false'); }
  });
}

// Formularios (sin backend: muestra confirmación en pantalla)
document.querySelectorAll('form[data-ok]').forEach(form => {
  form.addEventListener('submit', e => {
    e.preventDefault();
    const ok = form.querySelector('.mensaje-ok');
    if (ok) { ok.textContent = form.dataset.ok; ok.classList.add('visible'); }
    form.reset();
  });
});

// Mi cuenta: alternar entre iniciar sesión y crear cuenta
const alternar = document.getElementById('alternar');
if (alternar) {
  const titulo = document.getElementById('titulo-cuenta');
  const nombre = document.getElementById('campo-nombre');
  const enviar = document.getElementById('enviar-cuenta');
  const texto = document.getElementById('texto-alternar');
  let registro = false;
  alternar.addEventListener('click', () => {
    registro = !registro;
    nombre.hidden = !registro;
    nombre.querySelector('input').required = registro;
    titulo.textContent = registro ? 'Crear cuenta' : 'Iniciar sesión';
    enviar.value = registro ? 'Crear cuenta' : 'Iniciar sesión';
    texto.textContent = registro ? '¿Ya tenés cuenta?' : '¿Todavía no tenés cuenta?';
    alternar.textContent = registro ? 'Iniciar sesión' : 'Registrate gratis';
  });
}

// Carrito de compras: arma el recibo y lo envía por WhatsApp
const NUMERO_WSP = '5491127030492';
const carrito = document.getElementById('carrito');
if (carrito) {
  const velo = document.getElementById('velo');
  const lista = document.getElementById('lista-pedido');
  const vacio = document.getElementById('pedido-vacio');
  const totalEl = document.getElementById('pedido-total');
  const cantEl = document.getElementById('carrito-cant');
  const enviar = document.getElementById('enviar-wsp');
  const nombre = document.getElementById('pedido-nombre');
  const nota = document.getElementById('pedido-nota');
  const pedido = new Map(); // nombre -> { precio, cantidad }
  const CLAVE = 'veterinaria-pedido';
  function guardar() {
    try {
      localStorage.setItem(CLAVE, JSON.stringify({ items: [...pedido], nombre: nombre.value, nota: nota.value }));
    } catch (e) { /* sin almacenamiento disponible: el pedido sigue funcionando sin guardarse */ }
  }
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE) || 'null');
    if (g) {
      (g.items || []).forEach(([n, p]) => {
        if (p && p.precio > 0 && p.cantidad > 0) pedido.set(String(n), { precio: Number(p.precio), cantidad: Math.floor(p.cantidad) });
      });
      nombre.value = g.nombre || '';
      nota.value = g.nota || '';
    }
  } catch (e) { /* datos guardados dañados: se ignoran */ }
  const dinero = n => '$' + n.toLocaleString('es-AR');
  document.getElementById('recibo-fecha').textContent = new Date().toLocaleDateString('es-AR');

  function abrir() {
    carrito.classList.add('abierto');
    carrito.setAttribute('aria-hidden', 'false');
    velo.hidden = false;
    document.body.classList.add('sin-scroll');
    document.getElementById('cerrar-carrito').focus();
  }
  function cerrar() {
    carrito.classList.remove('abierto');
    carrito.setAttribute('aria-hidden', 'true');
    velo.hidden = true;
    document.body.classList.remove('sin-scroll');
    document.getElementById('abrir-carrito').focus();
  }

  function dibujar() {
    lista.replaceChildren();
    let total = 0, unidades = 0, lineas = [];
    pedido.forEach((p, n) => {
      const sub = p.precio * p.cantidad;
      total += sub; unidades += p.cantidad;
      lineas.push(`- ${p.cantidad} x ${n} (${dinero(sub)})`);
      const li = document.createElement('li');
      li.innerHTML = '<span class="item-nombre"></span><span class="item-subtotal"></span>' +
        '<div class="cantidad"><button type="button" data-menos aria-label="Quitar uno">&minus;</button><span></span>' +
        '<button type="button" data-mas aria-label="Agregar uno">+</button></div>' +
        '<button type="button" class="item-quitar" data-quitar>Quitar</button>';
      li.querySelector('.item-nombre').textContent = n;
      li.querySelector('.item-subtotal').textContent = dinero(sub);
      li.querySelector('.cantidad span').textContent = p.cantidad;
      li.dataset.n = n;
      lista.append(li);
    });
    guardar();
    vacio.hidden = pedido.size > 0;
    totalEl.textContent = dinero(total);
    cantEl.textContent = unidades;

    if (!pedido.size) {
      enviar.href = '#';
      enviar.setAttribute('aria-disabled', 'true');
      return;
    }
    let msg = 'Hola! Quiero hacer este pedido:\n\n' + lineas.join('\n') + '\n\nTotal: ' + dinero(total);
    if (nombre.value.trim()) msg += '\nNombre: ' + nombre.value.trim();
    if (nota.value.trim()) msg += '\nAclaraciones: ' + nota.value.trim();
    enviar.href = `https://wa.me/${NUMERO_WSP}?text=${encodeURIComponent(msg)}`;
    enviar.removeAttribute('aria-disabled');
  }

  document.querySelectorAll('[data-agregar]').forEach(b => b.addEventListener('click', () => {
    const { nombre: n, precio } = b.closest('.producto').dataset;
    const actual = pedido.get(n);
    pedido.set(n, { precio: Number(precio), cantidad: actual ? actual.cantidad + 1 : 1 });
    dibujar();
    abrir();
  }));

  lista.addEventListener('click', e => {
    const li = e.target.closest('li');
    if (!li) return;
    const p = pedido.get(li.dataset.n);
    if (e.target.closest('[data-mas]')) p.cantidad++;
    else if (e.target.closest('[data-menos]')) { if (--p.cantidad < 1) pedido.delete(li.dataset.n); }
    else if (e.target.closest('[data-quitar]')) pedido.delete(li.dataset.n);
    else return;
    dibujar();
  });

  document.getElementById('vaciar-pedido').addEventListener('click', () => { pedido.clear(); dibujar(); });
  document.getElementById('abrir-carrito').addEventListener('click', abrir);
  document.getElementById('cerrar-carrito').addEventListener('click', cerrar);
  velo.addEventListener('click', cerrar);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && carrito.classList.contains('abierto')) cerrar(); });
  nombre.addEventListener('input', dibujar);
  nota.addEventListener('input', dibujar);
  dibujar();
}
