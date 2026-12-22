import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    http
      .expectOne('/api/auth/me')
      .flush(
        { error: { code: 'UNAUTHENTICATED', message: 'Authentication required.' } },
        { status: 401, statusText: 'Unauthorized' },
      );
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the layout landmarks', async () => {
    const fixture = TestBed.createComponent(App);
    http
      .expectOne('/api/auth/me')
      .flush(
        { error: { code: 'UNAUTHENTICATED', message: 'Authentication required.' } },
        { status: 401, statusText: 'Unauthorized' },
      );
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('app-header')).toBeTruthy();
    expect(compiled.querySelector('main#main-content')).toBeTruthy();
    expect(compiled.querySelector('app-footer')).toBeTruthy();
    expect(compiled.querySelector('a.skip-link')?.getAttribute('href')).toBe('#main-content');
  });
});
