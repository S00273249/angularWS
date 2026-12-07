import { HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { catchError, switchMap, throwError } from 'rxjs';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthCustomService } from '../auth/authCustom';
import { environment } from '../../../environments/environment';

// This function checks if a token exists and, if so, returns a new request with the token attached as a bearer token.
function withToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
}

// Returns true if the URL is one of the auth routes that must NOT trigger a refresh.
function isAuthPath(url: string): boolean {
  const authPaths = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];
  return authPaths.some(path => url.startsWith(`${environment.apiUri}${path}`));
}

export const AuthInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const authService = inject(AuthCustomService);

  // We don't want to attach our token to a request to any other server.
  if (!req.url.startsWith(environment.apiUri)) {
    return next(req);
  }

  return next(withToken(req, authService.token)).pipe(
    catchError((err) => {
      console.log('Request failed ' + err.status);

      // Handle missing or invalid JWT (401).
      if (err.status === 401 && !isAuthPath(req.url)) {
        // Try to get a new token with the refresh token, then send the request again.
        return authService.refresh().pipe(
          catchError(() => {
            // The refresh token has expired too, so the user has to log in again.
            authService.logout();
            return throwError(() => err);
          }),
          switchMap(newToken => next(withToken(req, newToken)))
        );
      }

      return throwError(() => err);
    })
  );
};