import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Authentication } from '../../../core/services/authentication';
import { Footer } from './footer';

describe('Footer', () => {
  let component: Footer;
  let fixture: ComponentFixture<Footer>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Footer],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Footer);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  afterEach(() => {
    http.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should link to existing pages only', () => {
    const links = Array.from(
      fixture.nativeElement.querySelectorAll('a') as NodeListOf<HTMLAnchorElement>,
    );
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/books',
      '/books',
      '/auth/signin',
      '/auth/signup',
    ]);
    expect(fixture.nativeElement.querySelector('nav')?.getAttribute('aria-label')).toBe(
      'Footer navigation',
    );
  });

  it('should show the signed-in account instead of auth links', async () => {
    const authentication = TestBed.inject(Authentication);
    const promise = authentication.restoreSession();
    http.expectOne('/api/auth/me').flush({
      user: {
        id: 'user-1',
        email: 'reader@example.com',
        firstName: 'Jane',
        lastName: 'Doe',
      },
    });
    await promise;
    fixture.detectChanges();
    await fixture.whenStable();

    const links = Array.from(
      fixture.nativeElement.querySelectorAll('a') as NodeListOf<HTMLAnchorElement>,
    );
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/books', '/books']);
    expect(fixture.nativeElement.querySelector('.footer-user')?.textContent).toContain(
      'reader@example.com',
    );
  });
});
