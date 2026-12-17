import { Component, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { BudgetService } from '../../core/services/budget.service';
import { ExpenseService } from '../../core/services/expense.service';
import { Budget } from '../../core/models/budget.model';
import { Expense } from '../../core/models/expense.model';

@Component({
  selector: 'app-budgets',
  standalone: false,
  templateUrl: './budgets.html',
})
export class Budgets {
  private fb = inject(FormBuilder);
  public budgetService = inject(BudgetService);
  public expenseService = inject(ExpenseService);

  budget$ = this.budgetService.budget$;
  expense$ = this.expenseService.expenses$;

  budgets: Budget[] = [];
  expenses: Expense[] = [];

  categoryOptions = ['Housing', 'Food', 'Transport', 'Fun', 'Other', 'Health', 'Education', 'Savings', 'Shopping', 'Bills'];
  form: FormGroup;

  constructor() {
    this.form = this.fb.group({
      category: [this.categoryOptions[0], Validators.required],
      limit: [null, [Validators.required, Validators.min(1)]],
      repeat: [false]
    });

    this.budget$.subscribe(data => {
      this.budgets = data;
    });

    this.expense$.subscribe(data => {
      this.expenses = data;
    });
  }

  /** Sum of all expenses in a given category */
  spentFor(category: string): number {
    return this.expenses
      .filter(e => e.category === category)
      .reduce((sum, e) => sum + Number(e.amount), 0);
  }

  get totalLimit(): number {
    return this.budgets.reduce((sum, b) => sum + Number(b.limit), 0);
  }

  get totalSpent(): number {
    return this.budgets.reduce((sum, b) => sum + this.spentFor(b.category), 0);
  }

  get remaining(): number {
    return this.totalLimit - this.totalSpent;
  }

  get usedPercent(): number {
    return this.totalLimit ? Math.min(100, Math.round((this.totalSpent / this.totalLimit) * 100)) : 0;
  }

  percent(b: Budget): number {
    const spent = this.spentFor(b.category);
    return Math.min(100, Math.round((spent / b.limit) * 100));
  }

  status(b: Budget): 'ok' | 'warn' | 'over' {
    const spent = this.spentFor(b.category);
    const ratio = spent / b.limit;
    if (ratio > 1) return 'over';
    if (ratio >= 0.85) return 'warn';
    return 'ok';
  }

  statusLabel(b: Budget): string {
    const s = this.status(b);
    return s === 'over' ? 'Over budget' : s === 'warn' ? 'Near limit' : 'On track';
  }

  invalid(name: string): boolean {
    const control = this.form.get(name);
    return !!control && control.touched && control.invalid;
  }

  add() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const newBudget: Budget = {
      category: this.form.value.category,
      limit: Number(this.form.value.limit),
      month: new Date().toISOString().slice(0, 7)
    };

    this.budgetService.add(newBudget).then(() => {
      this.form.reset({ category: this.categoryOptions[0], limit: null, repeat: false });
    });
  }

  remove(b: Budget) {
    if (b.id) {
      this.budgetService.delete(b.id);
    }
  }
}