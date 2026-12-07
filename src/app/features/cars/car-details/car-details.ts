import { Component, inject, input, signal } from '@angular/core';
import { toSignal, toObservable } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { Router, RouterLink } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatButtonModule } from '@angular/material/button';
import { CarService } from '../services/car.service';
import { Car } from '../models/car.model';
import { LoadState, withLoadState } from '../../../shared/load-state';
import { AuthCustomService } from '../../../core/auth/authCustom';

@Component({
  selector: 'app-car-details',
  imports: [RouterLink, MatButtonModule],
  templateUrl: './car-details.html',
  styleUrl: './car-details.scss',
})
export class CarDetails {
  private carService = inject(CarService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private authService = inject(AuthCustomService);

  readonly isAuthenticated = this.authService.isAuthenticated;

  readonly id = input.required<string>();

  readonly initial: LoadState<Car> = {
    status: 'loading'
  };

  state = toSignal(
    toObservable(this.id).pipe(
      switchMap((id) =>
        withLoadState(this.carService.getCarById(id))
      )
    ),
    { initialValue: this.initial }
  );

  readonly deleting = signal(false);

  deleteCar(car: Car): void {
    if (!confirm(`Delete ${car.make} ${car.model}?`)) return;

    this.deleting.set(true);

    this.carService.deleteCar(car._id).subscribe({
      next: () => this.router.navigate(['/cars']),
      error: (err: Error) => {
        this.deleting.set(false);
        this.openErrorSnackBar(err.message);
      },
    });
  }

  private openErrorSnackBar(message: string): void {
    this.snackBar.open(message, 'Dismiss', {
      duration: 15000,
      panelClass: ['error-snackbar']
    });
  }
}