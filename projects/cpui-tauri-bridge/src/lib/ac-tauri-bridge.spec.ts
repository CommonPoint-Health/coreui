import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CpuiTauriBridge } from './cpui-tauri-bridge';

describe('CpuiTauriBridge', () => {
  let component: CpuiTauriBridge;
  let fixture: ComponentFixture<CpuiTauriBridge>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CpuiTauriBridge],
    }).compileComponents();

    fixture = TestBed.createComponent(CpuiTauriBridge);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
