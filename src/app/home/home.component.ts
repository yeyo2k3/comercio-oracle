import { Component, OnDestroy, OnInit, signal, computed } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { Comerciante, PagedResponse, ComercianteQuery } from '../comerciantes/comerciante.service';
import { ComercianteService } from '../comerciantes/comerciante.service';
import { AuthService } from '../auth/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit, OnDestroy {
  loading = signal(false);
  error = signal<string | null>(null);

  rows = signal<Comerciante[]>([]);
  totalElements = signal(1);

  // Server-side pagination params (UI uses 1-based pageNumber)
  pageNumber = signal(1);    // 0-based for user
  pageSize = signal(5);     // options: 5,10

  private sub?: Subscription;

  username: string | null = null;
  role: string | null = null;

  // computed helpers
  totalPages = computed(() => Math.max(1, Math.ceil(this.totalElements() / this.pageSize())));
  pageIndex = computed(() => Math.max(0, this.pageNumber() - 1)); // 0-based for API

  constructor(private auth: AuthService,private router: Router,private service: ComercianteService) {}

  ngOnInit(): void {
    this.fetch();
  }

   isLoggedIn = computed(() => this.auth.isLoggedIn());

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  fetch() {
    this.loading.set(true);
    this.error.set(null);

    // ensure pageNumber is within valid range
    if (this.pageNumber() < 1) this.pageNumber.set(1);
    if (this.pageNumber() > this.totalPages()) this.pageNumber.set(this.totalPages());

    const q: ComercianteQuery = {
      page: this.pageIndex(), // API expects 0-based
      size: this.pageSize()
    };

    this.sub?.unsubscribe();
    this.sub = this.service.getMerchants(q).subscribe({
      next: (res: PagedResponse<Comerciante>) => {
        this.rows.set(res.comerciantes);
        this.totalElements.set(res.totalElements ?? res.comerciantes.length);        
        const serverPage = (res.number ?? q.page) + 1;
        this.pageNumber.set(serverPage);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(e?.error?.message ?? 'No se pudieron cargar los comerciantes');
        this.loading.set(false);
      }
    });
  }
  logout(confirmBefore = true) {
    if (confirmBefore) {
      const ok = confirm('¿Cerrar sesión?');
      if (!ok) return;
    }

    // limpia tokens, signals, etc.
    this.auth.logout();

    // navega al login y limpia el historial (opcional)
    this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  // Pagination controls
  goToPage(n: number) {
    if (n < 1) n = 1;
    if (n > this.totalPages()) n = this.totalPages();
    this.pageNumber.set(n);
    this.fetch();
  }

  prev() { if (this.pageNumber() > 1) { this.pageNumber.set(this.pageNumber() - 1); this.fetch(); } }
  next() { if (this.pageNumber() < this.totalPages()) { this.pageNumber.set(this.pageNumber() + 1); this.fetch(); } }

  onSizeChange() {
    // when size changes, reset to first page
    this.pageNumber.set(1);
    this.fetch();
  }

  trackById(index: number, item: Comerciante) { return item.id; }
}
