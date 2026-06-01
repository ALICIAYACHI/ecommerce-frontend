'use client';

import { useState, useEffect, useCallback } from 'react';
import { getProducts, createProduct, updateProduct, deleteProduct } from '../lib/api';

// ── Toast ───────────────────────────────────────────────────────
function Toast({ msg, type, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3000);
    return () => clearTimeout(t);
  }, [onClose]);

  const icon = type === 'success' ? '✅' : '❌';
  return (
    <div className={`toast ${type}`}>
      <span>{icon}</span>
      <span>{msg}</span>
    </div>
  );
}

// ── Modal Form ───────────────────────────────────────────────────
function ProductModal({ product, onClose, onSave }) {
  const isEdit = !!product?.id;
  const [form, setForm] = useState({
    name:        product?.name        || '',
    description: product?.description || '',
    price:       product?.price       || '',
    stock:       product?.stock       || '',
  });
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = [];
    if (!form.name.trim() || form.name.length < 2) e.push('El nombre debe tener al menos 2 caracteres');
    if (!form.price || isNaN(form.price) || Number(form.price) <= 0) e.push('El precio debe ser mayor a 0');
    if (form.stock === '' || isNaN(form.stock) || Number(form.stock) < 0) e.push('El stock no puede ser negativo');
    return e;
  };

  const handleSubmit = async () => {
    const e = validate();
    if (e.length) { setErrors(e); return; }
    setLoading(true);
    try {
      const payload = { ...form, price: Number(form.price), stock: Number(form.stock) };
      const res = isEdit
        ? await updateProduct(product.id, payload)
        : await createProduct(payload);

      if (res.success) {
        onSave(res.data, isEdit);
      } else {
        setErrors(res.errors || [res.message || 'Error desconocido']);
      }
    } catch {
      setErrors(['No se pudo conectar con el servidor']);
    }
    setLoading(false);
  };

  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <h2>{isEdit ? '✏️ Editar Producto' : '➕ Nuevo Producto'}</h2>

        <div className="form-grid">
          {errors.length > 0 && (
            <div className="error-msg">
              {errors.map((e, i) => <div key={i}>• {e}</div>)}
            </div>
          )}

          <div className="form-group">
            <label>Nombre del producto *</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ej: Laptop Gaming RGB"
            />
          </div>

          <div className="form-group">
            <label>Descripción</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe el producto..."
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Precio (S/) *</label>
              <input
                type="number" step="0.01" min="0"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="0.00"
              />
            </div>
            <div className="form-group">
              <label>Stock *</label>
              <input
                type="number" min="0"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                placeholder="0"
              />
            </div>
          </div>

          {!isEdit && (
            <p style={{ fontSize: '.8rem', color: 'var(--muted)' }}>
              🖼️ La imagen se obtendrá automáticamente desde <strong>Lorem Picsum</strong>
            </p>
          )}
        </div>

        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
            {loading ? '⏳ Guardando...' : isEdit ? 'Actualizar' : 'Crear Producto'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Product Card ─────────────────────────────────────────────────
function ProductCard({ product, onEdit, onDelete }) {
  return (
    <div className="card">
      {product.image_url ? (
        <img
          src={product.image_url}
          alt={product.name}
          className="card-img"
          onError={(e) => { e.target.style.display = 'none'; }}
        />
      ) : (
        <div className="card-img-placeholder">📦</div>
      )}
      <div className="card-body">
        <div className="card-name">{product.name}</div>
        <div className="card-desc">{product.description || 'Sin descripción'}</div>
        <div className="card-meta">
          <span className="card-price">S/ {Number(product.price).toFixed(2)}</span>
          <span className={`card-stock ${product.stock < 5 ? 'low' : ''}`}>
            {product.stock < 5 ? '⚠️' : '✓'} Stock: {product.stock}
          </span>
        </div>
        <div className="card-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => onEdit(product)}>✏️ Editar</button>
          <button className="btn btn-danger btn-sm" onClick={() => onDelete(product)}>🗑️ Eliminar</button>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────
export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [modal, setModal]       = useState(null); // null | 'create' | product object
  const [toast, setToast]       = useState(null);

  const showToast = (msg, type = 'success') => setToast({ msg, type });

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getProducts();
      setProducts(res.data || []);
    } catch {
      showToast('Error al cargar productos', 'error');
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const handleSave = (saved, isEdit) => {
    if (isEdit) {
      setProducts((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
      showToast('Producto actualizado ✨');
    } else {
      setProducts((prev) => [saved, ...prev]);
      showToast('Producto creado con imagen automática 🎉');
    }
    setModal(null);
  };

  const handleDelete = async (product) => {
    if (!confirm(`¿Eliminar "${product.name}"?`)) return;
    try {
      const res = await deleteProduct(product.id);
      if (res.success) {
        setProducts((prev) => prev.filter((p) => p.id !== product.id));
        showToast(`"${product.name}" eliminado`);
      } else {
        showToast(res.message || 'Error al eliminar', 'error');
      }
    } catch {
      showToast('No se pudo conectar con el servidor', 'error');
    }
  };

  return (
    <>
      {/* Navbar */}
      <nav className="navbar">
        <div className="navbar-inner">
          <span className="navbar-logo">⚡ EcomStore</span>
          <span className="navbar-count">{products.length} productos</span>
        </div>
      </nav>

      {/* Hero */}
      <div className="hero">
        <h1>Gestión de<br /><span>Productos</span></h1>
        <p>Backend Express.js · PostgreSQL · API Externa de Imágenes</p>
        <button className="btn btn-primary" onClick={() => setModal('create')}>
          + Agregar Producto
        </button>
      </div>

      {/* Products */}
      <div className="products-section">
        <div className="section-header">
          <h2>Catálogo</h2>
          <button className="btn btn-ghost btn-sm" onClick={fetchProducts}>↻ Actualizar</button>
        </div>

        {loading ? (
          <div className="loading">
            <div className="spinner" />
            <span>Cargando productos...</span>
          </div>
        ) : products.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">📦</div>
            <h3>No hay productos aún</h3>
            <p>Crea el primer producto con el botón de arriba</p>
          </div>
        ) : (
          <div className="grid">
            {products.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                onEdit={(p) => setModal(p)}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>

      {/* Modal */}
      {modal && (
        <ProductModal
          product={modal === 'create' ? null : modal}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}

      {/* Toast */}
      {toast && (
        <Toast
          msg={toast.msg}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </>
  );
}
