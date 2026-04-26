import { Component, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './components/navbar/navbar.component';
import { InventoryService } from './services/shop.services';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent],
  template: `
    <app-navbar></app-navbar>
    <main class="main-content">
      <router-outlet></router-outlet>
    </main>
  `,
  styles: [`
    .main-content { padding: 24px; max-width: 1400px; margin: 0 auto; }
  `]
})
export class AppComponent implements OnInit {
  constructor(private inventory: InventoryService) {}
  ngOnInit() { this.inventory.connect(); }
}