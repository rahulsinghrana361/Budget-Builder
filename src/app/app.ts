import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  HostListener,
  OnInit,
  QueryList,
  ViewChildren,
} from '@angular/core';
import { signal, computed, WritableSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';

type RowType = 'parent' | 'child' | 'total';

interface Row {
  id: string;
  type: RowType;
  title: string;
  values: number[];
  deleted?: boolean;
  parent?: string;
}
@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected title = 'Budget-Builder';
  monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  startIdx = 0;
  endIdx = 11;

  private _rows = signal<Row[]>([]);
  rows = () => this._rows();

  months: string[] = [];

  contextPopup = {
    visible: false,
    rowIdx: -1,
    colIdx: -1,
    value: 0,
    x: 0,
    y: 0
  };

  @ViewChildren('cell') cellRefs!: QueryList<ElementRef<HTMLInputElement>>;

  ngOnInit(): void {
    this.rebuildMonths();
    this.initDefaultRows();
    setTimeout(() => {
      const first = document.querySelectorAll('input')[2];
      console.log(first);
      (first as HTMLElement | null)?.focus();
      if (first) (first as HTMLInputElement).select?.();
    }, 50);
  }

  reset() {
    this._rows.set([]);
    this.initDefaultRows();
  }

  rebuildMonths() {
    const s = Math.min(this.startIdx, this.endIdx);
    const e = Math.max(this.startIdx, this.endIdx);
    this.months = this.monthNames.slice(s, e + 1);
    const len = this.months.length;
    const rows = this._rows().map(r => {
      if (r.values.length !== len) {
        const newVals = new Array(len).fill(0);
        for (let i = 0; i < Math.min(len, r.values.length); i++) newVals[i] = r.values[i] ?? 0;
        r.values = newVals;
      }
      return r;
    });
    this._rows.set(rows);
  }

  private uid(prefix = '') {
    return prefix + Math.random().toString(36).slice(2, 9);
  }

  initDefaultRows() {
    const monthsLen = this.months.length || (this.endIdx - this.startIdx + 1);
    const zeroArr = () => new Array(monthsLen).fill(0);
    const rows: Row[] = [
      { id: this.uid('p'), type: 'parent', title: 'Genral Income', values: zeroArr(), },
      { id: this.uid('c'), type: 'child', title: 'Sales', values: zeroArr(), parent: 'Genral Income' },
      { id: this.uid('c'), type: 'child', title: 'Commission', values: zeroArr(), parent: 'Genral Income' },
      { id: this.uid('t'), type: 'total', title: 'Sub Total', values: zeroArr(), parent: 'Genral Income' },

      { id: this.uid('p'), type: 'parent', title: 'Other Income', values: zeroArr() },
      { id: this.uid('c'), type: 'child', title: 'Training', values: zeroArr(), parent: 'Other Income' },
      { id: this.uid('c'), type: 'child', title: 'Consulting', values: zeroArr(), parent: 'Other Income' },
      { id: this.uid('t'), type: 'total', title: 'Sub Total', values: zeroArr(), parent: 'Other Income' },


      { id: this.uid('t'), type: 'total', title: 'Income Total', values: zeroArr() },

      { id: this.uid('p'), type: 'parent', title: 'Operational Expenses', values: zeroArr() },
      { id: this.uid('c'), type: 'child', title: 'Management Fees', values: zeroArr(), parent: 'Operational Expenses' },
      { id: this.uid('c'), type: 'child', title: 'Cloud Hosting', values: zeroArr(), parent: 'Operational Expenses' },
      { id: this.uid('t'), type: 'total', title: 'Sub Total', values: zeroArr(), parent: 'Operational Expenses' },

      { id: this.uid('p'), type: 'parent', title: 'Salaries & Wages', values: zeroArr() },
      { id: this.uid('c'), type: 'child', title: 'Full Time Dev Salaries', values: zeroArr(), parent: 'Salaries & Wages' },
      { id: this.uid('c'), type: 'child', title: 'Part Time Dev Salaries', values: zeroArr(), parent: 'Salaries & Wages' },
      { id: this.uid('c'), type: 'child', title: 'Remote Salaries', values: zeroArr(), parent: 'Salaries & Wages' },
      { id: this.uid('t'), type: 'total', title: 'Sub Total', values: zeroArr(), parent: 'Salaries & Wages' },

      { id: this.uid('t'), type: 'total', title: 'Expense Total', values: zeroArr() },

    ];
    this._rows.set(rows);
  }

  formatNumber(v: number) {
    if (v === null || v === undefined) return '';
    return (v === 0 ? '' : v.toString());
  }

  onInput(text: string, rowIdx: number, colIdx: number) {
    const parsed = Number(text.replace(/[^0-9.\-]/g, '')) || 0;
    const rows = this._rows().slice();
    rows[rowIdx].values[colIdx] = parsed;

    rows.forEach(parentRow => {
      if (parentRow.type === 'parent') {
        const subtotalRow = rows.find(r => r.parent === parentRow.title && r.title === 'Sub Total');
        if (subtotalRow) {
          let sum = 0;
          rows.forEach(r => {
            if (r.parent === parentRow.title && r.type === 'child') {
              sum += r.values[colIdx] || 0;
            }
          });
          subtotalRow.values[colIdx] = sum;
        }
      }
    });

    const incomeTotalRow = rows.find(r => r.title === 'Income Total');
    if (incomeTotalRow) {
      let sum = 0;
      rows.forEach(r => {
        if (r.type === 'total' && r.title === 'Sub Total' && (r.parent === 'Genral Income' || r.parent === 'Other Income')) {
          sum += r.values[colIdx] || 0;
        }
      });
      incomeTotalRow.values[colIdx] = sum;
    }

    const expenseTotalRow = rows.find(r => r.title === 'Expense Total');
    if (expenseTotalRow) {
      let sum = 0;
      rows.forEach(r => {
        if (r.type === 'total' && r.title === 'Sub Total' && (r.parent === 'Operational Expenses' || r.parent === 'Salaries & Wages')) {
          sum += r.values[colIdx] || 0;
        }
      });
      expenseTotalRow.values[colIdx] = sum;
    }

    this._rows.set(rows);
  }

  onContextMenu(e: MouseEvent, rowIdx: number, colIdx: number) {
    e.preventDefault();
    const value = this._rows()[rowIdx].values[colIdx] ?? 0;
    this.contextPopup.visible = true;
    this.contextPopup.rowIdx = rowIdx;
    this.contextPopup.colIdx = colIdx;
    this.contextPopup.value = value;
    this.contextPopup.x = e.pageX;
    this.contextPopup.y = e.pageY;
  }

  closeContext() {
    this.contextPopup.visible = false;
  }

  applyToAllColumn() {
    const rows = this._rows().slice();
    const row = rows[this.contextPopup.rowIdx];
    row.values = row.values.map(_ => this.contextPopup.value);
    this._rows.set(rows);
    this.closeContext();
  }

  closeContextOnBodyClick = () => {
    if (this.contextPopup.visible) this.closeContext();
  }

  @HostListener('document:click', ['$event'])
  onDocClick(e: MouseEvent) {
    if (!this.contextPopup.visible) return;
    const el = e.target as HTMLElement;
    const popup = document.querySelector('.z-50');
    if (popup && !popup.contains(el)) {
      this.closeContext();
    }
  }

  onKeyDown(event: KeyboardEvent, rowIdx: number, colIdx: number) {
    const key = event.key;
    if (key === 'ArrowRight' || (key === 'Tab' && !event.shiftKey)) {
      event.preventDefault();
      this.moveFocus(rowIdx, colIdx + 1);
      return;
    }
    if (key === 'ArrowLeft' || (key === 'Tab' && event.shiftKey)) {
      event.preventDefault();
      this.moveFocus(rowIdx, colIdx - 1);
      return;
    }
    if (key === 'ArrowDown') {
      event.preventDefault();
      this.moveFocus(rowIdx + 1, colIdx);
      return;
    }
    if (key === 'ArrowUp') {
      event.preventDefault();
      this.moveFocus(rowIdx - 1, colIdx);
      return;
    }
    if (key === 'Enter') {
      const lastRowIdx = this._rows().length - 1;
      const lastColIdx = this.months.length - 1;
      event.preventDefault();
      this.addChildBelow(rowIdx);
      setTimeout(() => this.moveFocus(rowIdx + 1, 0), 10);
    }
  }

  moveFocus(rowIdx: number, colIdx: number) {
    const rows = this._rows();
    const r = Math.max(0, Math.min(rows.length - 1, rowIdx));
    const c = Math.max(-1, Math.min(this.months.length - 1, colIdx));
    let selector: string;
    if (c === -1) {
      selector = `tbody tr:nth-child(${r + 1}) td input`;
    } else {
      const cellIndex = 3 + c;
      selector = `tbody tr:nth-child(${r + 1}) td:nth-child(${cellIndex}) input`;
    }
    const el = document.querySelector(selector) as HTMLElement | null;
    if (el) {
      el.focus();
      if ((el as HTMLInputElement).select) (el as HTMLInputElement).select();
    }
  }

  addChildBelow(rowIdx: number) {
    const rows = this._rows().slice();
    const newRow: Row = { id: this.uid('c'), type: 'child', title: 'New Item', values: new Array(this.months.length).fill(0), parent:  rows[rowIdx].parent};
    rows.splice(rowIdx + 1, 0, newRow);
    this._rows.set(rows);
  }

  deleteRow(rowIdx: number) {
    const rows = this._rows().slice();
    rows.splice(rowIdx, 1);
    this._rows.set(rows);
  }

  rowSubtotal(row: Row): number {
    return row.values.reduce((s, v) => s + (Number(v) || 0), 0);
  }

  netPerMonth(): number[] {
    const len = this.months.length;
    const net = new Array(len).fill(0);
    const rows = this._rows();
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (row.type === 'child') {
        let j = i - 1;
        let parentTitle = '';
        while (j >= 0) {
          if (rows[j].type === 'parent') { parentTitle = rows[j].title.toLowerCase(); break; }
          j--;
        }
        const sign = parentTitle.includes('expenses') || parentTitle.includes('salaries') ? -1 : 1;
        console.log(parentTitle,sign)
        for (let c = 0; c < len; c++) net[c] += sign * (row.values[c] ?? 0);
      }
    }
    return net;
  }

  openingBalances(): number[] {
    const len = this.months.length;
    const net = this.netPerMonth();
    const opens = new Array(len).fill(0);
    let carry = 0;
    for (let c = 0; c < len; c++) {
      opens[c] = carry;
      const profit = net[c];
      carry = carry + profit;
    }
    return opens;
  }

  netPerMonthSignal = () => this.netPerMonth();
  openingBalancesSignal = () => this.openingBalances();

  rowGroupSubtotal(rowIdx: number): number {
    const rows = this._rows();
    let subtotal = 0;
    for (let i = rowIdx - 1; i >= 0; i--) {
      if (rows[i].type === 'parent') break;
      if (rows[i].type === 'child') {
        subtotal += this.rowSubtotal(rows[i]);
      }
    }
    return subtotal;
  }

  incomeTotal(): number {
    const rows = this._rows();
    let total = 0;
    for (let i = 0; i < rows.length; i++) {
      if (rows[i].type === 'total' && rows[i].title.toLowerCase().includes('sub total')) {
        let j = i - 1;
        while (j >= 0) {
          if (rows[j].type === 'parent') {
            const title = rows[j].title.toLowerCase();
            if (title.includes('income')) total += this.rowGroupSubtotal(i);
            break;
          }
          j--;
        }
      }
    }
    return total;
  }

  expenseTotal(): number {
    const rows = this._rows();
    let total = 0;
    for (let i = 0; i < rows.length; i++) {
      if (rows[i].type === 'total' && rows[i].title.toLowerCase().includes('sub total')) {
        let j = i - 1;
        while (j >= 0) {
          if (rows[j].type === 'parent') {
            const title = rows[j].title.toLowerCase();
            if (title.includes('expense') || title.includes('salaries')) {
              total += this.rowGroupSubtotal(i);
            }
            break;
          }
          j--;
        }
      }
    }
    return total;
  }

}
