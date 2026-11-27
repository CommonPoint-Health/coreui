import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AcTauriBridge } from './ac-tauri-bridge';

describe('AcTauriBridge', () => {
  let component: AcTauriBridge;
  let fixture: ComponentFixture<AcTauriBridge>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AcTauriBridge],
    }).compileComponents();

    fixture = TestBed.createComponent(AcTauriBridge);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
