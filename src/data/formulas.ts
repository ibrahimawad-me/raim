import { resolveSubjectId } from "@/content/aliases";

export interface FormulaSymbolItem {
  symbol: string;
  meaning: string;
  unit?: string;
}

export interface FormulaReferenceItem {
  id: string;
  group: string;
  groupAr: string;
  name: string;
  equation: string;
  siUnit?: string;
  symbols: FormulaSymbolItem[];
  trap?: string;
}

export interface ConstantReferenceItem {
  symbol: string;
  name: string;
  value: string;
  unit: string;
}

export interface SubjectFormulaSheet {
  subjectId: string;
  code: string;
  title: string;
  titleAr: string;
  constants?: ConstantReferenceItem[];
  formulas: FormulaReferenceItem[];
}

export const SUBJECT_FORMULA_SHEETS: Record<string, SubjectFormulaSheet> = {
  phy211: {
    subjectId: "phy211",
    code: "PHY211",
    title: "Physics II · Formulas & SI Units",
    titleAr: "الفيزياء ٢ · القوانين والوحدات القياسية",
    constants: [
      {
        symbol: "k",
        name: "Coulomb constant",
        value: "8.99 × 10⁹",
        unit: "N·m²/C²",
      },
      {
        symbol: "ε₀",
        name: "Free-space permittivity",
        value: "8.854 × 10⁻¹²",
        unit: "C²/(N·m²)",
      },
      {
        symbol: "e",
        name: "Elementary charge",
        value: "1.60 × 10⁻¹⁹",
        unit: "C",
      },
      {
        symbol: "mₑ",
        name: "Electron mass",
        value: "9.11 × 10⁻³¹",
        unit: "kg",
      },
      {
        symbol: "mₚ",
        name: "Proton mass",
        value: "1.67 × 10⁻²⁷",
        unit: "kg",
      },
      {
        symbol: "c",
        name: "Speed of light",
        value: "3.00 × 10⁸",
        unit: "m/s",
      },
      {
        symbol: "h",
        name: "Planck constant",
        value: "6.63 × 10⁻³⁴",
        unit: "J·s",
      },
      {
        symbol: "1 eV",
        name: "Electron-volt energy",
        value: "1.60 × 10⁻¹⁹",
        unit: "J",
      },
    ],
    formulas: [
      {
        id: "phy-coulomb",
        group: "Electrostatics",
        groupAr: "الكهرباء الساكنة",
        name: "Coulomb's Law & Charge Sharing",
        equation: "F = k|q₁q₂| / r²   |   q = ±Ne   |   q_new = (q₁ + q₂) / 2",
        siUnit: "N (Force) · C (Charge)",
        symbols: [
          { symbol: "F", meaning: "Electrostatic force magnitude", unit: "N" },
          { symbol: "q₁, q₂", meaning: "Point charges (convert μC = 10⁻⁶, nC = 10⁻⁹)", unit: "C" },
          { symbol: "r", meaning: "Center-to-center distance (convert cm → m)", unit: "m" },
        ],
        trap: "Unequal charges (+4Q and +Q) exert EQUAL force magnitudes in opposite directions. Keep signs inside (q₁ + q₂)/2, never inside |q₁q₂|.",
      },
      {
        id: "phy-efield",
        group: "Electrostatics",
        groupAr: "الكهرباء الساكنة",
        name: "Electric Field & Charge Densities",
        equation: "E = F/q₀ = k|q|/r²   |   ρ = Q/V,  σ = Q/A,  λ = Q/L",
        siUnit: "N/C = V/m",
        symbols: [
          { symbol: "E", meaning: "Electric field (points away from +, toward −)", unit: "N/C" },
          { symbol: "σ", meaning: "Surface charge density (sphere: A = 4πr²)", unit: "C/m²" },
          { symbol: "λ, ρ", meaning: "Linear (C/m) and volume (C/m³) densities", unit: "C/m · C/m³" },
        ],
        trap: "If given diameter d, halve it first (r = d/2). An electron accelerates OPPOSITE to E (a = qE/m).",
      },
      {
        id: "phy-gauss",
        group: "Gauss's Law",
        groupAr: "قانون جاوس",
        name: "Electric Flux & Gauss's Law",
        equation: "Φ_E = EA cos θ   |   ∮ E·dA = q_in / ε₀",
        siUnit: "N·m²/C",
        symbols: [
          { symbol: "Φ_E", meaning: "Electric flux through surface A", unit: "N·m²/C" },
          { symbol: "θ", meaning: "Angle between E and area normal n̂", unit: "deg / rad" },
          { symbol: "q_in", meaning: "Net enclosed charge inside Gaussian surface", unit: "C" },
        ],
        trap: "θ is with the NORMAL to the surface, not the surface itself. Zero net q_in (e.g. dipole) ⇒ Φ_net = 0.",
      },
      {
        id: "phy-gauss-sym",
        group: "Gauss's Law",
        groupAr: "قانون جاوس",
        name: "Symmetric Field Results",
        equation: "Line: E = λ/(2πε₀r)   |   Plane: E = σ/(2ε₀)   |   Sphere (r < a): E = ρr/(3ε₀)",
        siUnit: "N/C",
        symbols: [
          { symbol: "λ", meaning: "Linear charge density along infinite line", unit: "C/m" },
          { symbol: "σ", meaning: "Surface charge density of infinite sheet", unit: "C/m²" },
          { symbol: "r < a", meaning: "Distance inside uniformly charged insulating sphere", unit: "m" },
        ],
        trap: "Infinite sheet field σ/(2ε₀) is independent of distance r. Inside a conductor in equilibrium, E = 0.",
      },
      {
        id: "phy-potential",
        group: "Potential & Capacitors",
        groupAr: "الجهد والمكثفات",
        name: "Electric Potential & Potential Energy",
        equation: "V = kq/r   |   U = kq₁q₂/r   |   ΔV = ΔU/q = −E·d",
        siUnit: "V = J/C  |  J",
        symbols: [
          { symbol: "V", meaning: "Electric potential (SCALAR — keep ± sign of q)", unit: "V (J/C)" },
          { symbol: "U", meaning: "Electric potential energy (isolated sphere: kQ²/2R)", unit: "J" },
          { symbol: "W", meaning: "Work done W = qΔV", unit: "J" },
        ],
        trap: "V and U scale as 1/r (NOT 1/r²) and have NO direction. Field lines always point toward decreasing V.",
      },
      {
        id: "phy-capacitance",
        group: "Potential & Capacitors",
        groupAr: "الجهد والمكثفات",
        name: "Capacitance, Dielectrics & Stored Energy",
        equation: "C = Q/ΔV = κε₀A/d   |   U = ½C(ΔV)² = Q²/(2C)   |   u = ½ε₀E²",
        siUnit: "F = C/V",
        symbols: [
          { symbol: "C", meaning: "Capacitance (1 μF = 10⁻⁶ F, 1 pF = 10⁻¹² F)", unit: "F" },
          { symbol: "κ", meaning: "Dielectric constant (κ = E₀/E ≥ 1)", unit: "dimensionless" },
          { symbol: "u", meaning: "Electric energy density per unit volume", unit: "J/m³" },
        ],
        trap: "Capacitors FLIP resistor rules: Parallel adds directly (C_eq = C₁ + C₂); Series uses reciprocals (1/C_eq = 1/C₁ + 1/C₂). Also 1 cm² = 10⁻⁴ m²!",
      },
      {
        id: "phy-dc",
        group: "DC Circuits",
        groupAr: "دوائر التيار المستمر",
        name: "Current, Resistance, Power & Terminal Voltage",
        equation: "I = ΔQ/Δt = nAv_d q   |   R = ρL/A   |   P = IΔV = I²R = (ΔV)²/R   |   ΔV_term = ε − Ir",
        siUnit: "A · Ω · W",
        symbols: [
          { symbol: "I", meaning: "Electric current (1 A = 1 C/s)", unit: "A" },
          { symbol: "ρ", meaning: "Material resistivity", unit: "Ω·m" },
          { symbol: "ε, r", meaning: "Battery EMF and internal resistance", unit: "V, Ω" },
        ],
        trap: "Kirchhoff: ΣI_junction = 0 (charge conservation), ΣΔV_loop = 0 (energy conservation). Going WITH current across R is −IR.",
      },
      {
        id: "phy-magnetism",
        group: "Magnetism & Induction",
        groupAr: "المغناطيسية والحث",
        name: "Magnetic Force & Circular Orbit Radius",
        equation: "F_B = qvB sin θ   |   r = mv / (qB)   |   F_wire = ILB sin θ",
        siUnit: "T = N/(A·m) = Wb/m²",
        symbols: [
          { symbol: "B", meaning: "Magnetic field (1 T = 10⁴ G)", unit: "T" },
          { symbol: "r", meaning: "Cyclotron orbit radius when v ⊥ B", unit: "m" },
          { symbol: "θ", meaning: "Angle between velocity v (or wire L) and B", unit: "deg" },
        ],
        trap: "Magnetic force does ZERO work (always perpendicular to v) and is 0 when v is stationary or parallel/antiparallel to B (θ = 0°, 180°).",
      },
      {
        id: "phy-faraday",
        group: "Magnetism & Induction",
        groupAr: "المغناطيسية والحث",
        name: "Magnetic Flux, Faraday's Law & Inductance",
        equation: "Φ_B = BA cos θ   |   ε = −N(dΦ_B/dt)   |   ε_max = NBAω   |   ε_L = −L(dI/dt)",
        siUnit: "Wb = T·m²  |  H = V·s/A",
        symbols: [
          { symbol: "Φ_B", meaning: "Magnetic flux through one turn", unit: "Wb" },
          { symbol: "N", meaning: "Number of turns in the coil", unit: "turns" },
          { symbol: "ω", meaning: "Angular speed (RPM × 2π/60)", unit: "rad/s" },
        ],
        trap: "Convert RPM to rad/s via ω = RPM × (2π/60). Lenz's minus sign means induced current opposes the CHANGE in flux.",
      },
      {
        id: "phy-ac",
        group: "AC & RLC Circuits",
        groupAr: "التيار المتردد RLC",
        name: "AC RMS Values, Reactance & Impedance",
        equation: "v(t) = V_max sin(ωt)   |   V_rms = V_max/√2   |   X_L = ωL,  X_C = 1/(ωC)   |   Z = √(R² + (X_L − X_C)²)",
        siUnit: "Ω (Z, X_L, X_C) · rad/s (ω)",
        symbols: [
          { symbol: "ω", meaning: "Angular frequency ω = 2πf (60 Hz → 377 rad/s)", unit: "rad/s" },
          { symbol: "X_L, X_C", meaning: "Inductive & capacitive reactances", unit: "Ω" },
          { symbol: "Z, φ", meaning: "Impedance & phase tan φ = (X_L − X_C)/R", unit: "Ω, rad" },
        ],
        trap: "RADIANS TRAP: ωt inside sin(ωt) is in RADIANS — switch calculator to RAD! Resonance (X_L = X_C) gives Z_min = R, φ = 0°, ω₀ = 1/√(LC).",
      },
      {
        id: "phy-optics-snell",
        group: "Optics & Light",
        groupAr: "البصريات والضوء",
        name: "EM Waves, Index of Refraction & Snell's Law",
        equation: "c = fλ   |   E = hf   |   n = c/v = λ/λ_n   |   n₁ sin θ₁ = n₂ sin θ₂   |   sin θ_c = n₂/n₁",
        siUnit: "m (λ) · Hz (f) · dimensionless (n)",
        symbols: [
          { symbol: "n", meaning: "Refractive index (always ≥ 1; air ≈ 1.00)", unit: "dimensionless" },
          { symbol: "θ₁, θ₂", meaning: "Angles measured from the NORMAL", unit: "deg" },
          { symbol: "θ_c", meaning: "Critical angle for total internal reflection (n₁ > n₂)", unit: "deg" },
        ],
        trap: "In sin θ_c = n₂/n₁, ALWAYS put the smaller index n₂ on top (so sin θ_c ≤ 1). Frequency f never changes when light enters a new medium!",
      },
      {
        id: "phy-optics-lens",
        group: "Optics & Light",
        groupAr: "البصريات والضوء",
        name: "Thin Lens / Mirror Equation & Magnification (5-Mark Core)",
        equation: "1/x_o + 1/x_i = 1/f   |   M = h_i/h_o = −x_i/x_o   |   |f| = R/2",
        siUnit: "cm or m (keep consistent)",
        symbols: [
          { symbol: "f", meaning: "(+) Convex lens / Concave mirror · (−) Concave lens / Convex mirror", unit: "cm" },
          { symbol: "x_i", meaning: "(+) Real image (حقيقية) · (−) Virtual image (تخيلية)", unit: "cm" },
          { symbol: "M", meaning: "M < 0 Inverted (مقلوبة) · M > 0 Upright (معتدلة)", unit: "dimensionless" },
        ],
        trap: "Mirror vs. Lens flip: Concave MIRROR is converging (f > 0), while Concave LENS is diverging (f < 0). Always report all 4 outputs: x_i, M, Orientation, Nature.",
      },
    ],
  },
  mat114: {
    subjectId: "mat114",
    code: "MAT114",
    title: "Calculus I · Identities & Rules",
    titleAr: "التفاضل والتكامل ١ · القوانين والمتطابقات",
    formulas: [
      {
        id: "mat-conics",
        group: "Analytical Geometry",
        groupAr: "الهندسة التحليلية",
        name: "Conic Sections Standard Forms",
        equation: "Circle: (x−h)²+(y−k)²=r²   |   Ellipse: x²/a²+y²/b²=1   |   Hyperbola: x²/a²−y²/b²=1",
        symbols: [
          { symbol: "c (Ellipse)", meaning: "Focal distance c² = a² − b² (a > b)" },
          { symbol: "c (Hyperbola)", meaning: "Focal distance c² = a² + b²; asymptotes y = ±(b/a)x" },
          { symbol: "Parabola", meaning: "y² = 4px (focus (p,0), directrix x = −p)" },
        ],
        trap: "Watch the sign inside c²: Ellipse uses MINUS (a² − b²), Hyperbola uses PLUS (a² + b²).",
      },
      {
        id: "mat-limits",
        group: "Limits & Continuity",
        groupAr: "النهايات والاتصال",
        name: "Fundamental Limits & L'Hôpital's Rule",
        equation: "lim(x→0) sin(x)/x = 1   |   lim(x→0) (1−cos x)/x = 0   |   lim(x→∞) (1 + 1/x)^x = e",
        symbols: [
          { symbol: "0/0 or ∞/∞", meaning: "L'Hôpital: lim f(x)/g(x) = lim f'(x)/g'(x)" },
          { symbol: "Continuity", meaning: "f(a) defined, lim f(x) exists, and lim f(x) = f(a)" },
        ],
        trap: "sin(x)/x → 1 ONLY when x is in RADIANS and x → 0. Never apply L'Hôpital unless the limit is indeterminate (0/0 or ∞/∞).",
      },
      {
        id: "mat-diff-rules",
        group: "Derivatives",
        groupAr: "الاشتقاق",
        name: "Product, Quotient & Chain Rules",
        equation: "(uv)' = u'v + uv'   |   (u/v)' = (u'v − uv')/v²   |   d/dx[f(g(x))] = f'(g(x))·g'(x)",
        symbols: [
          { symbol: "u, v", meaning: "Differentiable functions of x" },
          { symbol: "g'(x)", meaning: "Inner derivative factor (chain rule)" },
        ],
        trap: "Quotient rule numerator is u'v MINUS uv' — swapping the order flips the sign!",
      },
      {
        id: "mat-diff-table",
        group: "Derivatives",
        groupAr: "الاشتقاق",
        name: "Core Elementary Derivatives",
        equation: "(e^x)'=e^x  |  (ln x)'=1/x  |  (sin x)'=cos x  |  (cos x)'=−sin x  |  (tan x)'=sec²x",
        symbols: [
          { symbol: "(a^x)'", meaning: "a^x ln(a)" },
          { symbol: "(arcsin x)'", meaning: "1 / √(1 − x²)" },
          { symbol: "(arctan x)'", meaning: "1 / (1 + x²)" },
        ],
        trap: "Every co-function derivative (cos, cot, csc, arccos) carries a NEGATIVE sign.",
      },
      {
        id: "mat-integrals",
        group: "Integration",
        groupAr: "التكامل",
        name: "Fundamental Integrals & FTC",
        equation: "∫xⁿ dx = xⁿ⁺¹/(n+1) + C (n≠−1)  |  ∫(1/x)dx = ln|x| + C  |  ∫_a^b f(x)dx = F(b) − F(a)",
        symbols: [
          { symbol: "∫ u dv", meaning: "Integration by parts: uv − ∫ v du" },
          { symbol: "∫ sec²x dx", meaning: "tan x + C" },
          { symbol: "∫ 1/(1+x²) dx", meaning: "arctan x + C" },
        ],
        trap: "Never forget + C on indefinite integrals, and remember to update limits (or substitute back) when using u-substitution on definite integrals.",
      },
      {
        id: "mat-trig",
        group: "Trig Identities",
        groupAr: "المتطابقات المثلثية",
        name: "Pythagorean & Half-Angle Reduction Identities",
        equation: "sin²x + cos²x = 1   |   sin²x = (1 − cos 2x)/2   |   cos²x = (1 + cos 2x)/2   |   sin 2x = 2 sin x cos x",
        symbols: [
          { symbol: "1 + tan²x", meaning: "sec²x" },
          { symbol: "cos 2x", meaning: "cos²x − sin²x = 2cos²x − 1 = 1 − 2sin²x" },
        ],
        trap: "Use the power-reduction identities for ∫sin²x dx and ∫cos²x dx — watch the sign (− for sin², + for cos²).",
      },
    ],
  },
};

export function hasFormulaSheet(subjectId: string): boolean {
  const canonical = resolveSubjectId(subjectId);
  return Boolean(SUBJECT_FORMULA_SHEETS[canonical]);
}

export function getFormulaSheet(subjectId: string): SubjectFormulaSheet | null {
  const canonical = resolveSubjectId(subjectId);
  return SUBJECT_FORMULA_SHEETS[canonical] ?? null;
}
