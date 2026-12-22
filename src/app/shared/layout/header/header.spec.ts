import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Header } from './header';

describe('Header', () => {
  let component: Header;
  let fixture: ComponentFixture<Header>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Header],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Header);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);

    http
      .expectOne('/api/auth/me')
      .flush(
        { error: { code: 'UNAUTHENTICATED', message: 'Authentication required.' } },
        { status: 401, statusText: 'Unauthorized' },
      );
    await fixture.whenStable();
  });

  afterEach(() => {
    http.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should expose navigation links', () => {
    const links = Array.from(
      fixture.nativeElement.querySelectorAll('a') as NodeListOf<HTMLAnchorElement>,
    );
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/books',
      '/books',
      '/auth/signin',
      '/auth/signup',
    ]);
  });

  it('should show the signed-in user and a sign out button', async () => {
    const auth = component.authentication;
    const promise = auth.restoreSession();
    http.expectOne('/api/auth/me').flush({
      user: {
        id: 'user-1',
        email: 'reader@example.com',
        firstName: 'Jane',
        lastName: 'Doe',
      },
    });
    await promise;
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.user-email')?.textContent).toContain('reader@example.com');
    expect(element.querySelector('button')?.textContent).toContain('Sign out');
  });
});
