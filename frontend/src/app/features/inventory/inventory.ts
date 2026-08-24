import { CommonModule } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

export type MovementType = 'in' | 'out';

export interface Category {
  id: string;
  name: string;
  color: string;
}

export interface Product {
  id: string;
  name: string;
  categoryId: string;
  stock: number;
  minStock: number;
}

export interface Movement {
  id: string;
  productId: string;
  productName: string;
  type: MovementType;
  quantity: number;
  note: string;
  date: string;
  user: string;
}

function generateCategories(): Category[] {
  return [
    { id: 'c1', name: 'Líquidos', color: '#0ea5e9' },
    { id: 'c2', name: 'Polvos', color: '#f59e0b' },
    { id: 'c3', name: 'Empaque', color: '#8b5cf6' },
    { id: 'c4', name: 'Pastillas', color: '#10b981' },
  ];
}

function generateProducts(): Product[] {
  return [
    { id: 'p1', name: 'Suavizante', categoryId: 'c1', stock: 42, minStock: 10 },
    { id: 'p2', name: 'Cloro', categoryId: 'c1', stock: 8, minStock: 10 },
    { id: 'p3', name: 'Quitamanchas líquido', categoryId: 'c1', stock: 15, minStock: 5 },
    { id: 'p4', name: 'Detergente en polvo', categoryId: 'c2', stock: 30, minStock: 12 },
    { id: 'p5', name: 'Bicarbonato', categoryId: 'c2', stock: 6, minStock: 8 },
    { id: 'p6', name: 'Bolsas de empaque', categoryId: 'c3', stock: 120, minStock: 30 },
    { id: 'p7', name: 'Ganchos', categoryId: 'c3', stock: 18, minStock: 25 },
    { id: 'p8', name: 'Pastillas desinfectantes', categoryId: 'c4', stock: 0, minStock: 5 },
  ];
}

function generateMovements(): Movement[] {
  return [
    { id: 'm1', productId: 'p2', productName: 'Cloro', type: 'out', quantity: 4, note: 'Consumo del día', date: 'Hoy, 09:15 AM', user: 'Alex Morgan' },
    { id: 'm2', productId: 'p1', productName: 'Suavizante', type: 'in', quantity: 20, note: 'Compra semanal', date: 'Hoy, 08:00 AM', user: 'Alex Morgan' },
    { id: 'm3', productId: 'p7', productName: 'Ganchos', type: 'out', quantity: 10, note: '', date: 'Ayer, 5:40 PM', user: 'Diana Reyes' },
    { id: 'm4', productId: 'p8', productName: 'Pastillas desinfectantes', type: 'out', quantity: 5, note: 'Se agotaron', date: 'Ayer, 2:10 PM', user: 'Diana Reyes' },
  ];
}

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './inventory.html',
  styleUrl: './inventory.scss',
})
export class Inventory {

  view = signal<'products' | 'history'>('products');

  categories = signal<Category[]>(generateCategories());
  products = signal<Product[]>(generateProducts());
  movements = signal<Movement[]>(generateMovements());

  activeCategoryId = signal<string | null>(null);
  searchTerm = signal('');

  // ── Modal de movimiento ────────────────────────────
  movementModalProduct = signal<Product | null>(null);
  movementType = signal<MovementType>('in');
  movementQuantity = signal<number>(1);
  movementNote = signal('');

  // ── Derivados ──────────────────────────────────────
  filteredProducts = computed(() => {
    const catId = this.activeCategoryId();
    const term = this.searchTerm().toLowerCase().trim();
    return this.products().filter(p => {
      const matchesCategory = !catId || p.categoryId === catId;
      const matchesSearch = !term || p.name.toLowerCase().includes(term);
      return matchesCategory && matchesSearch;
    });
  });

  lowStockProducts = computed(() => this.products().filter(p => p.stock <= p.minStock));

  movementsToday = computed(() => this.movements().filter(m => m.date.startsWith('Hoy')));

  categoryOf(product: Product): Category | undefined {
    return this.categories().find(c => c.id === product.categoryId);
  }

  isLow(product: Product): boolean {
    return product.stock <= product.minStock;
  }

  // ── Acciones ───────────────────────────────────────
  selectCategory(id: string | null) {
    this.activeCategoryId.set(id);
  }

  openMovementModal(product: Product, type: MovementType) {
    this.movementModalProduct.set(product);
    this.movementType.set(type);
    this.movementQuantity.set(1);
    this.movementNote.set('');
  }

  closeMovementModal() {
    this.movementModalProduct.set(null);
  }

  confirmMovement() {
    const product = this.movementModalProduct();
    const qty = this.movementQuantity();
    if (!product || !qty || qty <= 0) return;

    const type = this.movementType();
    const delta = type === 'in' ? qty : -qty;
    const newStock = Math.max(0, product.stock + delta);

    this.products.update(list =>
      list.map(p => p.id === product.id ? { ...p, stock: newStock } : p)
    );

    const newMovement: Movement = {
      id: 'm_' + Date.now(),
      productId: product.id,
      productName: product.name,
      type,
      quantity: qty,
      note: this.movementNote().trim(),
      date: 'Hoy, ' + new Date().toLocaleTimeString('es-GT', { hour: '2-digit', minute: '2-digit' }),
      user: 'Tú',
    };
    this.movements.update(list => [newMovement, ...list]);

    this.closeMovementModal();
  }
}