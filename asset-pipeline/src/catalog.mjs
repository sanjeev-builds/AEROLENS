// Derived from Mechanica engine-data.ts, Copyright (c) 2026 PouyanJay, MIT.
export const COMPONENTS = [
  {
    "id": "fan",
    "name": "Fan & inlet",
    "short": "Fan",
    "color": "#82c7df",
    "number": "01",
    "role": "Accelerate incoming air",
    "description": "The fan moves a large volume of air. A portion enters the engine core; the remainder travels through the bypass duct and contributes to thrust.",
    "material": "Titanium-alloy reference",
    "relation": "Driven by the low-pressure turbine",
    "x": -3.1
  },
  {
    "id": "compressor",
    "name": "Axial compressor",
    "short": "Compressor",
    "color": "#9cb3d6",
    "number": "02",
    "role": "Raise air pressure",
    "description": "Alternating rows of rotating blades and stationary vanes progressively compress the core airflow before it reaches the combustor.",
    "material": "Titanium / nickel-alloy reference",
    "relation": "Connected to the turbine by a shaft",
    "x": -0.6
  },
  {
    "id": "combustor",
    "name": "Annular combustor",
    "short": "Combustor",
    "color": "#e9a46e",
    "number": "03",
    "role": "Add thermal energy",
    "description": "Fuel burns in a continuous annular chamber. Air entering through the liner supports combustion and helps cool and dilute the hot gases.",
    "material": "Nickel-alloy liner reference",
    "relation": "Between compressor and turbine",
    "x": 1.55
  },
  {
    "id": "turbine",
    "name": "Turbine stages",
    "short": "Turbine",
    "color": "#c4a590",
    "number": "04",
    "role": "Extract shaft power",
    "description": "Hot gas expands through stationary vanes and rotating turbine blades. The extracted power drives the compressor and, in a turbofan, the fan.",
    "material": "Nickel-superalloy reference",
    "relation": "Powers the upstream rotating assemblies",
    "x": 2.95
  },
  {
    "id": "nozzle",
    "name": "Exhaust nozzle",
    "short": "Exhaust",
    "color": "#9db6b6",
    "number": "05",
    "role": "Accelerate the exhaust",
    "description": "The exhaust duct and nozzle guide the remaining gas energy into a rearward jet. This momentum change contributes to engine thrust.",
    "material": "Heat-resistant alloy reference",
    "relation": "Downstream of the turbine",
    "x": 4.45
  },
  {
    "id": "casing",
    "name": "Casing & bypass",
    "short": "Casing",
    "color": "#b8c1ca",
    "number": "06",
    "role": "Enclose the flow paths",
    "description": "The casing supports stationary components. In a turbofan, the outer duct carries bypass air around the core, keeping it separate from combustion gases.",
    "material": "Metal / composite reference",
    "relation": "Surrounds the engine assemblies",
    "x": 0
  },
  {
    "id": "shaft",
    "name": "Shafts & bearings",
    "short": "Shafts",
    "color": "#c1c49f",
    "number": "07",
    "role": "Transfer mechanical power",
    "description": "Shafts transmit torque between turbine and compressor. This turbofan reference uses concentric low- and high-pressure shafts; bearings support their rotation.",
    "material": "High-strength steel reference",
    "relation": "Links turbine to compressor and fan",
    "x": 0
  }
];
