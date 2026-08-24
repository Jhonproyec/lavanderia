import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubscriptionAdmin } from './subscription-admin';

describe('SubscriptionAdmin', () => {
  let component: SubscriptionAdmin;
  let fixture: ComponentFixture<SubscriptionAdmin>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubscriptionAdmin]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubscriptionAdmin);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
