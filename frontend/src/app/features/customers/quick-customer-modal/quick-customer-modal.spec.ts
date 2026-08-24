import { ComponentFixture, TestBed } from '@angular/core/testing';

import { QuickCustomerModal } from './quick-customer-modal';

describe('QuickCustomerModal', () => {
  let component: QuickCustomerModal;
  let fixture: ComponentFixture<QuickCustomerModal>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [QuickCustomerModal]
    })
    .compileComponents();

    fixture = TestBed.createComponent(QuickCustomerModal);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
