import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Signin } from './signin';

describe('Signin', () => {
  let component: Signin;
  let fixture: ComponentFixture<Signin>;
  let http: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Signin],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Signin);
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

  it('should sign in through the API and display the connected user', async () => {
    const promise = component.handleSigninComplete({
      email: 'reader@example.com',
      password: 'Password1',
    });

    const request = http.expectOne('/api/auth/signin');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      email: 'reader@example.com',
      password: 'Password1',
    });

    request.flush({
      user: {
        id: 'user-1',
        email: 'reader@example.com',
        firstName: 'Jane',
        lastName: 'Doe',
      },
    });
    await promise;

    expect(component.authMessage()).toBe('Signed in as reader@example.com.');
    expect(component.error()).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/books']);
  });

  it('should display the API error on failed sign in', async () => {
    const promise = component.handleSigninComplete({
      email: 'reader@example.com',
      password: 'WrongPass1',
    });

    const request = http.expectOne('/api/auth/signin');
    request.flush(
      { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' } },
      { status: 401, statusText: 'Unauthorized' },
    );
    await promise;

    expect(component.error()).toBe('Invalid email or password.');
    expect(component.authMessage()).toBe('');
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
