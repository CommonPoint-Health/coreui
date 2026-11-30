// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-style-manager.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ErrorHandler,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import { Directionality } from '@angular/cdk/bidi';
import { FocusKeyManager } from '@angular/cdk/a11y';
import {
  ACCENT_CONFIG,
  AccentService,
  DensityService,
  FontService,
  SYSTEM_ACCENT,
  ThemeService,
  nearestDensity,
  type Density,
  type DocumentFont,
} from 'commonpoint-health-coreui';
import { CpuiOption } from 'commonpoint-health-coreui/dropdown';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiActionRow, CpuiComboRow, CpuiRowBody, CpuiRowSuffix, CpuiSwitchRow } from 'commonpoint-health-coreui/list';
import { CpuiPreferencesGroup } from 'commonpoint-health-coreui/preferences';
import { CpuiScale, CpuiScaleWrapper, type ScaleMark } from 'commonpoint-health-coreui/scale';
import { CpuiToggle, CpuiToggleGroup } from 'commonpoint-health-coreui/toggle-group';
import { hasModifierKey } from '@angular/cdk/keycodes';

/** A row of `cpui-appearance-settings`. */
export type AppearanceSetting = 'color-scheme' | 'contrast' | 'density' | 'font' | 'accent';
/** Every row, in the default order. */
export const APPEARANCE_SETTINGS: readonly AppearanceSetting[] = ['color-scheme', 'contrast', 'accent', 'density', 'font'];

const TITLE = $localize`:@@cpui.appearance.title:Appearance`;
const STYLE = $localize`:@@cpui.appearance.style:Style`;
const STYLE_SYSTEM = $localize`:@@cpui.appearance.style.system:System`;
const STYLE_LIGHT = $localize`:@@cpui.appearance.style.light:Light`;
const STYLE_DARK = $localize`:@@cpui.appearance.style.dark:Dark`;
const HIGH_CONTRAST = $localize`:@@cpui.appearance.high-contrast:High Contrast`;
const ACCENT = $localize`:@@cpui.appearance.accent:Accent Color`;
const DENSITY = $localize`:@@cpui.appearance.density:Density`;
const DENSITY_REGULAR = $localize`:@@cpui.appearance.density.regular:Regular`;
const DENSITY_COMPACT = $localize`:@@cpui.appearance.density.compact:Compact`;
const DENSITY_DENSE = $localize`:@@cpui.appearance.density.dense:Dense`;
const densityValueText = (name: string, level: number) =>
  $localize`:@@cpui.appearance.density.valuetext:${name}:name:, ${level}:level:`;
const FONT = $localize`:@@cpui.appearance.font:Font`;
const FONT_DESCRIPTION = $localize`:@@cpui.appearance.font.description:OpenDyslexic can make text easier to read`;

// GNOME Settings' names for the accents (gnome-control-center, cc-ubuntu-colors-row / appearance panel).
const ACCENT_NAMES: Readonly<Record<string, string>> = {
  [SYSTEM_ACCENT]: $localize`:@@cpui.appearance.accent.system:System`,
  blue: $localize`:@@cpui.appearance.accent.blue:Blue`,
  teal: $localize`:@@cpui.appearance.accent.teal:Teal`,
  green: $localize`:@@cpui.appearance.accent.green:Green`,
  yellow: $localize`:@@cpui.appearance.accent.yellow:Yellow`,
  orange: $localize`:@@cpui.appearance.accent.orange:Orange`,
  red: $localize`:@@cpui.appearance.accent.red:Red`,
  pink: $localize`:@@cpui.appearance.accent.pink:Pink`,
  purple: $localize`:@@cpui.appearance.accent.purple:Purple`,
  slate: $localize`:@@cpui.appearance.accent.slate:Slate`,
};

// Font family names are not translated. `adwaita` is the document font: Adwaita
// Sans, or the brand typeface (`documentFontName`, decision 0052).
const DEFAULT_DOCUMENT_FONT = 'Adwaita Sans';

type SchemeChoice = 'system' | 'light' | 'dark';

interface AccentSwatch {
  name: string;
  label: string;
  bg: string;
  fg: string;
}

class AccentKeyOption {
  constructor(
    readonly swatch: AccentSwatch,
    private readonly host: HTMLElement,
  ) {}
  readonly disabled = false;
  getLabel(): string {
    return this.swatch.label;
  }
  focus(): void {
    this.host.querySelector<HTMLElement>(`.cpui-accent-swatch[data-cpui-accent="${this.swatch.name}"]`)?.focus();
  }
}

/**
 * A preferences group for the user's appearance settings: colour scheme
 * (toggle group: System / Light / Dark), high contrast (switch row), accent
 * colour (swatches), density (a scale from Regular through Compact to Dense)
 * and document font (combo row). Every row is
 * wired to its service (ThemeService, AccentService, DensityService,
 * FontService), which applies and saves the choice; nothing to bind.
 *
 * ```html
 * <cpui-preferences-page title="Preferences">
 *   <cpui-appearance-settings />
 * </cpui-preferences-page>
 *
 * <cpui-appearance-settings [rows]="['color-scheme', 'density']" title="Display" />
 * ```
 *
 * Works in a preferences page or dialog, or on a plain page. `rows` picks
 * the rows and their order; `accents` the accent presets on offer
 * (default: every preset AccentService knows, plus System where the
 * browser reports the OS accent).
 *
 * The accent swatches are a radio group (APG Radio Group): Tab reaches the
 * selected swatch, the arrow keys move and select (mirrored in right-to-left
 * text), Home / End go to the first / last.
 */
@Component({
  selector: 'cpui-appearance-settings',
  exportAs: 'cpuiAppearanceSettings',
  imports: [
    CpuiPreferencesGroup,
    CpuiActionRow,
    CpuiRowSuffix,
    CpuiRowBody,
    CpuiSwitchRow,
    CpuiComboRow,
    CpuiOption,
    CpuiToggleGroup,
    CpuiToggle,
    CpuiIcon,
    CpuiScale,
    CpuiScaleWrapper,
  ],
  template: `
    <cpui-preferences-group [title]="title()" [description]="description()" [separateRows]="separateRows()">
      @for (row of shownRows(); track row) {
        @switch (row) {
          @case ('color-scheme') {
            <cpui-action-row class="cpui-appearance-color-scheme" [title]="labels.style">
              <cpui-toggle-group cpuiRowSuffix homogeneous [attr.aria-label]="labels.style"
                                [active]="schemeChoice()" (activeChange)="setScheme($event)">
                <button cpui-toggle name="system">{{ labels.system }}</button>
                <button cpui-toggle name="light">{{ labels.light }}</button>
                <button cpui-toggle name="dark">{{ labels.dark }}</button>
              </cpui-toggle-group>
            </cpui-action-row>
          }
          @case ('contrast') {
            <cpui-switch-row class="cpui-appearance-contrast" [title]="labels.highContrast"
                            [active]="theme.highContrast()" (activeChange)="setHighContrast($event)" />
          }
          @case ('accent') {
            <cpui-action-row class="cpui-appearance-accent" [title]="labels.accent">
              <div cpuiRowBody class="accent-swatches" role="radiogroup" [attr.aria-label]="labels.accent">
                @for (s of swatches(); track s.name) {
                  <button type="button" role="radio" class="cpui-accent-swatch"
                          [style.background-color]="s.bg" [style.color]="s.fg"
                          [attr.aria-label]="s.label" [attr.title]="s.label"
                          [attr.aria-checked]="selectedAccent() === s.name"
                          [attr.tabindex]="accentStop() === s.name ? 0 : -1"
                          [attr.data-cpui-accent]="s.name"
                          (keydown)="onAccentKey($event)"
                          (click)="setAccent(s.name)">
                    @if (selectedAccent() === s.name) {
                      <cpui-icon name="object-select-symbolic" />
                    }
                  </button>
                }
              </div>
            </cpui-action-row>
          }
          @case ('density') {
            <!-- A scale, not a combo row (decision 0069): the layout follows while dragging; saved on release. -->
            <cpui-action-row class="cpui-appearance-density" [title]="labels.density">
              <cpui-scale-wrapper cpuiRowBody class="density-scale" [marks]="densityMarks">
                <input type="range" cpui-scale [min]="0" [max]="100" [step]="5" [attr.aria-label]="labels.density"
                       [attr.aria-valuetext]="densityText()" [value]="density.level()"
                       (valueChange)="previewDensity($event)" (change)="saveDensity()" />
              </cpui-scale-wrapper>
            </cpui-action-row>
          }
          @case ('font') {
            <cpui-combo-row class="cpui-appearance-font" [title]="labels.font" [subtitle]="labels.fontDescription"
                           [value]="font.font()" (valueChange)="setFont($event)">
              @for (f of fonts(); track f.value) {
                <cpui-option [value]="f.value">{{ f.label }}</cpui-option>
              }
            </cpui-combo-row>
          }
        }
      }
    </cpui-preferences-group>
  `,
  styleUrl: './appearance-settings.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cpui-appearance-settings' },
})
export class CpuiAppearanceSettings {
  protected readonly theme = inject(ThemeService);
  protected readonly accent = inject(AccentService);
  protected readonly density = inject(DensityService);
  protected readonly font = inject(FontService);
  private readonly accentConfig = inject(ACCENT_CONFIG);
  private readonly dir = inject(Directionality);
  private readonly errorHandler = inject(ErrorHandler);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** The group's title. Default "Appearance"; empty for none. */
  readonly title = input<string>(TITLE);
  /** Text below the title. */
  readonly description = input<string>('');
  /** Which rows to show, in this order. Default: all (colour scheme, contrast, accent, density, font). */
  readonly rows = input<readonly AppearanceSetting[]>(APPEARANCE_SETTINGS);
  /** Accent presets on the accent row. Default: every preset AccentService knows. */
  readonly accents = input<readonly string[] | null>(null);
  /** Offer System as an accent where the browser reports the OS accent colour. */
  readonly systemAccent = input(true, { transform: booleanAttribute });
  /** Each row as its own card (CpuiPreferencesGroup:separate-rows). */
  readonly separateRows = input(false, { transform: booleanAttribute });
  /** Name shown for the default document font. Set it to the Sass `$brand-font-family` when the app has one. */
  readonly documentFontName = input<string>(DEFAULT_DOCUMENT_FONT);

  protected readonly labels = {
    style: STYLE,
    system: STYLE_SYSTEM,
    light: STYLE_LIGHT,
    dark: STYLE_DARK,
    highContrast: HIGH_CONTRAST,
    accent: ACCENT,
    density: DENSITY,
    regular: DENSITY_REGULAR,
    compact: DENSITY_COMPACT,
    dense: DENSITY_DENSE,
    font: FONT,
    fontDescription: FONT_DESCRIPTION,
  };
  protected readonly fonts = computed<readonly { value: DocumentFont; label: string }[]>(() => [
    { value: 'adwaita', label: this.documentFontName() || DEFAULT_DOCUMENT_FONT },
    { value: 'opendyslexic', label: 'OpenDyslexic' },
  ]);

  protected readonly densityMarks: readonly ScaleMark[] = [
    { value: 0, label: DENSITY_REGULAR },
    { value: 50, label: DENSITY_COMPACT },
    { value: 100, label: DENSITY_DENSE },
  ];
  protected readonly densityText = computed(() => {
    const names: Record<Density, string> = { regular: DENSITY_REGULAR, compact: DENSITY_COMPACT, dense: DENSITY_DENSE };
    const level = this.density.level();
    return densityValueText(names[nearestDensity(level)], level);
  });

  protected readonly shownRows = computed(() => [...new Set(this.rows())]);

  /** prefer-light / prefer-dark follow the system too, so they show as System. */
  protected readonly schemeChoice = computed<SchemeChoice>(() => {
    const scheme = this.theme.colorScheme();
    return scheme === 'light' || scheme === 'dark' ? scheme : 'system';
  });

  protected readonly swatches = computed<AccentSwatch[]>(() => {
    const names = (this.accents() ?? this.accent.presets).filter((n) => this.accent.presets.includes(n));
    const labels = this.accentConfig.presetLabels ?? {};
    const list: AccentSwatch[] = names.map((name) => ({
      name,
      label: labels[name] ?? ACCENT_NAMES[name] ?? name,
      bg: `var(--accent-${name})`,
      fg: `var(--accent-${name}-fg)`,
    }));
    if (this.systemAccent() && this.accent.systemAccentSupported) {
      // CSS system colours: the OS accent and the text colour the OS pairs with it.
      list.unshift({ name: SYSTEM_ACCENT, label: ACCENT_NAMES[SYSTEM_ACCENT]!, bg: 'AccentColor', fg: 'AccentColorText' });
    }
    return list;
  });

  protected readonly selectedAccent = computed(() => this.accent.selected());

  /** The swatch in the tab order: the selected one, else the first. */
  protected readonly accentStop = computed(() => {
    const swatches = this.swatches();
    const selected = this.selectedAccent();
    return swatches.find((s) => s.name === selected)?.name ?? swatches[0]?.name ?? null;
  });

  protected setScheme(choice: string | null): void {
    if (choice === 'system' || choice === 'light' || choice === 'dark') this.save(this.theme.setColorScheme(choice));
  }

  /** Off follows the system again, unless the system asks for more contrast; then it pins normal. */
  protected setHighContrast(on: boolean): void {
    this.save(this.theme.setContrast(on ? 'more' : this.theme.systemHighContrast() ? 'normal' : 'system'));
  }

  protected setAccent(name: string): void {
    if (name === this.selectedAccent() && this.accent.accent() !== null) return;
    this.save(this.accent.setAccent(name));
  }

  /** While dragging: apply the level without saving it. */
  protected previewDensity(level: number | null): void {
    if (level !== null) this.density.level.set(level);
  }

  /** On release (or a key press): save it. */
  protected saveDensity(): void {
    this.save(this.density.setDensity(this.density.level()));
  }

  protected setFont(value: DocumentFont | null): void {
    if (value) this.save(this.font.setFont(value));
  }

  /** The choice is applied already; a failed save in the app's storage goes to its ErrorHandler. */
  private save(saving: Promise<void>): void {
    saving.catch((error: unknown) => this.errorHandler.handleError(error));
  }

  protected onAccentKey(event: KeyboardEvent): void {
    const swatches = this.swatches();
    if (swatches.length === 0 || hasModifierKey(event, 'altKey', 'ctrlKey', 'metaKey')) return;
    const options = swatches.map((swatch) => new AccentKeyOption(swatch, this.host));
    const currentName = (event.target as HTMLElement).dataset['cpuiAccent'];
    const current = options.find((option) => option.swatch.name === currentName);
    if (!current) return;
    const manager = new FocusKeyManager<AccentKeyOption>(options)
      .withHorizontalOrientation(this.dir.value)
      .withWrap()
      .withHomeAndEnd()
      .withTypeAhead()
      .skipPredicate((option) => option.disabled);
    manager.setActiveItem(current);
    manager.onKeydown(event);
    const target = manager.activeItem?.swatch;
    if (!target) return;
    event.stopPropagation();
    this.setAccent(target.name);
    manager.activeItem?.focus();
  }
}
