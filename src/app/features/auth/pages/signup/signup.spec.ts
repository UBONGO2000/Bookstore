import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Signup } from './signup';

describe('Signup', () => {
  let component: Signup;
  let fixture: ComponentFixture<Signup>;
  let http: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Signup],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Signup);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    await fixture.whenStable();
  });

  afterEach(() => {
    http.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should create an account through the API', async () => {
    const promise = component.handleSignupComplete({
      email: 'reader@example.com',
      password: 'Password1',
      firstName: 'Jane',
      lastName: 'Doe',
    });

    const request = http.expectOne('/api/auth/signup');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      email: 'reader@example.com',
      password: 'Password1',
      firstName: 'Jane',
      lastName: 'Doe',
    });

    request.flush(
      {
        user: {
          id: 'user-1',
          email: 'reader@example.com',
          firstName: 'Jane',
          lastName: 'Doe',
        },
      },
      { status: 201, statusText: 'Created' },
    );
    await promise;

    expect(component.authMessage()).toBe(
      'Account created for reader@example.com. You are now signed in.',
    );
    expect(component.error()).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/books']);
  });

  it('should display the API error when signup fails', async () => {
    const promise = component.handleSignupComplete({
      email: 'reader@example.com',
      password: 'Password1',
      firstName: 'Jane',
      lastName: 'Doe',
    });

    const request = http.expectOne('/api/auth/signup');
    request.flush(
      {
        error: {
          code: 'EMAIL_ALREADY_EXISTS',
          message: 'An account with this email already exists.',
        },
      },
      { status: 409, statusText: 'Conflict' },
    );
    await promise;

    expect(component.error()).toBe('An account with this email already exists.');
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
