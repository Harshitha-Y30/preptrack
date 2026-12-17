/**
 * Starter syllabi. These are a starting point, not an official syllabus:
 * users can edit or delete any topic after importing.
 */
const NOTE = ' Standard syllabus structure: check the official GATE 2027 syllabus at gate2027.iitm.ac.in for changes.';

const t = (id, name, description, subjects) => ({
  id,
  name,
  // GATE branches share the group "GATE"; every other template is its own exam.
  group: id.startsWith('gate-') ? 'GATE' : name,
  branch: id.startsWith('gate-') ? name.replace(/^GATE /, '') : null,
  description,
  subjects: Object.entries(subjects).map(([subject, topics]) => ({ subject, topics })),
});

module.exports = [
  t('gate-cse', 'GATE CSE', 'Computer Science and Information Technology.' + NOTE, {
    'Engineering Mathematics': ['Propositional and first-order logic', 'Sets, relations and functions', 'Groups and lattices', 'Graph theory', 'Combinatorics', 'Matrices and determinants', 'Systems of linear equations and eigenvalues', 'Limits, continuity and differentiability', 'Integration and mean value theorems', 'Probability and conditional probability', 'Random variables and distributions'],
    'Digital Logic': ['Boolean algebra and minimization', 'Combinational circuits', 'Sequential circuits', 'Number representations and arithmetic'],
    'Computer Organization': ['Machine instructions and addressing modes', 'ALU and data path', 'Control unit design', 'Pipelining and hazards', 'Memory hierarchy and cache', 'I/O interfaces and DMA'],
    'Programming and Data Structures': ['Programming in C', 'Recursion', 'Arrays, stacks and queues', 'Linked lists', 'Trees and binary search trees', 'Binary heaps', 'Graphs'],
    Algorithms: ['Asymptotic analysis', 'Divide and conquer', 'Greedy methods', 'Dynamic programming', 'Graph traversal and shortest paths', 'Minimum spanning trees', 'Sorting and searching', 'Hashing'],
    'Theory of Computation': ['Regular expressions and finite automata', 'Context-free grammars and pushdown automata', 'Regular and context-free languages', 'Turing machines', 'Decidability and undecidability'],
    'Compiler Design': ['Lexical analysis', 'Parsing', 'Syntax-directed translation', 'Runtime environments', 'Intermediate code generation', 'Code optimization'],
    'Operating Systems': ['Processes and threads', 'CPU scheduling', 'Synchronization and deadlocks', 'Memory management and virtual memory', 'File systems', 'I/O and disk scheduling'],
    Databases: ['ER model and relational model', 'Relational algebra and calculus', 'SQL', 'Normalization and functional dependencies', 'Transactions and concurrency control', 'File organization and indexing'],
    'Computer Networks': ['OSI and TCP/IP layers', 'Data link layer and error control', 'Switching and LAN technologies', 'IP addressing and subnetting', 'Routing algorithms', 'Transport layer: TCP and UDP', 'Application layer protocols', 'Network security basics'],
    'General Aptitude': ['Verbal ability', 'Numerical ability', 'Analytical and spatial reasoning'],
  }),

  t('jee-main', 'JEE Main', 'Physics, Chemistry and Mathematics chapters.', {
    Physics: ['Units and measurements', 'Kinematics', 'Laws of motion', 'Work, energy and power', 'Rotational motion', 'Gravitation', 'Properties of matter', 'Thermodynamics and kinetic theory', 'Oscillations and waves', 'Electrostatics', 'Current electricity', 'Magnetism and electromagnetic induction', 'Optics', 'Modern physics'],
    Chemistry: ['Some basic concepts of chemistry', 'Atomic structure', 'Chemical bonding', 'Chemical thermodynamics', 'Chemical and ionic equilibrium', 'Electrochemistry', 'Chemical kinetics', 'Periodic table and p, d, f block elements', 'Coordination compounds', 'General organic chemistry', 'Hydrocarbons', 'Organic compounds with oxygen', 'Organic compounds with nitrogen', 'Biomolecules'],
    Mathematics: ['Sets, relations and functions', 'Complex numbers and quadratic equations', 'Matrices and determinants', 'Permutations and combinations', 'Binomial theorem', 'Sequences and series', 'Limits, continuity and differentiability', 'Integral calculus', 'Differential equations', 'Straight lines and circles', 'Conic sections', 'Vectors and 3D geometry', 'Trigonometry', 'Probability and statistics'],
  }),

  t('neet-ug', 'NEET UG', 'Physics, Chemistry, Botany and Zoology.', {
    Physics: ['Units and measurements', 'Kinematics', 'Laws of motion', 'Work, energy and power', 'Rotational motion and gravitation', 'Thermodynamics', 'Oscillations and waves', 'Electrostatics and current electricity', 'Magnetism and electromagnetic induction', 'Optics', 'Modern physics and electronic devices'],
    Chemistry: ['Some basic concepts of chemistry', 'Atomic structure', 'Chemical bonding', 'Thermodynamics and equilibrium', 'Redox and electrochemistry', 'Chemical kinetics', 'Periodic classification and p-block elements', 'd and f block, coordination compounds', 'General organic chemistry', 'Hydrocarbons', 'Organic compounds with oxygen and nitrogen', 'Biomolecules and polymers'],
    Botany: ['Cell: structure and function', 'Plant kingdom', 'Morphology and anatomy of flowering plants', 'Plant physiology', 'Photosynthesis and respiration', 'Reproduction in plants', 'Genetics and molecular basis of inheritance', 'Ecology and environment', 'Biotechnology'],
    Zoology: ['Animal kingdom', 'Structural organisation in animals', 'Digestion, breathing and circulation', 'Neural control and endocrine system', 'Human reproduction', 'Evolution', 'Human health and disease', 'Biotechnology applications'],
  }),

  t('campus-placements', 'Campus placements', 'Coding, core subjects, aptitude and interview preparation.', {
    'DSA': ['Arrays and strings', 'Linked lists', 'Stacks and queues', 'Trees and binary search trees', 'Graphs', 'Recursion and backtracking', 'Dynamic programming', 'Sorting and searching'],
    'CS Fundamentals': ['Object-oriented programming', 'DBMS and SQL', 'Operating systems basics', 'Computer networks basics', 'System design basics'],
    Aptitude: ['Quantitative aptitude', 'Logical reasoning', 'Verbal ability'],
    'Interview Prep': ['Resume and projects', 'Self-introduction', 'Common HR questions'],
  }),

  t('gate-ece', 'GATE ECE', 'Electronics and Communication Engineering.' + NOTE, {
    'Engineering Mathematics': ['Linear algebra', 'Calculus', 'Differential equations', 'Vector calculus', 'Complex analysis', 'Numerical methods', 'Probability and statistics'],
    'Networks, Signals and Systems': ['Circuit analysis and network theorems', 'Transient and sinusoidal steady-state analysis', 'Two-port networks', 'Continuous-time signals and LTI systems', 'Fourier series and Fourier transform', 'Laplace transform', 'Discrete-time signals, DFT and FFT', 'Z-transform and sampling'],
    'Electronic Devices': ['Semiconductor physics and carrier transport', 'PN junction, Zener diode and BJT', 'MOS capacitor and MOSFET', 'LED, photodiode and solar cell', 'IC fabrication basics'],
    'Analog Circuits': ['Diode circuits', 'BJT and MOSFET amplifiers', 'Op-amp circuits', 'Feedback amplifiers and oscillators', 'Power amplifiers', 'Voltage regulators'],
    'Digital Circuits': ['Boolean algebra and minimization', 'Combinational circuits', 'Sequential circuits', 'ADC and DAC', 'Semiconductor memories', 'Microprocessor basics'],
    'Control Systems': ['Block diagrams and signal flow graphs', 'Time-domain analysis', 'Routh-Hurwitz and root locus', 'Bode and Nyquist plots', 'State-space analysis', 'Compensators'],
    Communications: ['Random processes and noise', 'Analog modulation: AM and FM', 'Digital modulation: ASK, PSK, FSK and QAM', 'Sampling, PCM and information theory', 'Digital receivers and detection'],
    Electromagnetics: ["Maxwell's equations", 'Plane waves and reflection', 'Transmission lines and Smith chart', 'Waveguides', 'Antennas and radiation'],
    'General Aptitude': ['Verbal ability', 'Numerical ability', 'Analytical and spatial reasoning'],
  }),

  t('gate-ee', 'GATE EE', 'Electrical Engineering.' + NOTE, {
    'Engineering Mathematics': ['Linear algebra', 'Calculus', 'Differential equations', 'Complex variables', 'Probability and statistics', 'Numerical methods', 'Transform theory'],
    'Electric Circuits': ['Network elements and theorems', 'Transient analysis', 'Sinusoidal steady state and resonance', 'Three-phase circuits', 'Two-port networks'],
    'Electromagnetic Fields': ['Electrostatics', 'Magnetostatics', "Maxwell's equations", 'Wave propagation'],
    'Signals and Systems': ['Representation of signals', 'LTI systems', 'Fourier and Laplace transforms', 'Z-transform', 'Sampling'],
    'Electrical Machines': ['Transformers', 'DC machines', 'Induction machines', 'Synchronous machines', 'Special machines'],
    'Power Systems': ['Generation and transmission line parameters', 'Load flow analysis', 'Fault analysis', 'Power system stability', 'Protection and switchgear', 'HVDC and FACTS basics'],
    'Control Systems': ['Transfer functions and block diagrams', 'Time-domain analysis', 'Stability: Routh and root locus', 'Frequency response', 'State-space analysis', 'Controllers and compensators'],
    'Measurements': ['Bridges and instrument transformers', 'Measurement of power and energy', 'Oscilloscopes and digital meters', 'Errors, sensors and transducers'],
    'Analog and Digital Electronics': ['Diode, BJT and MOSFET circuits', 'Op-amp circuits', 'Oscillators and feedback', 'Boolean logic and combinational circuits', 'Sequential circuits', 'ADC, DAC and microprocessors'],
    'Power Electronics': ['Power semiconductor devices', 'Rectifiers', 'Choppers', 'Inverters and PWM', 'Motor drives basics'],
    'General Aptitude': ['Verbal ability', 'Numerical ability', 'Analytical and spatial reasoning'],
  }),

  t('gate-me', 'GATE ME', 'Mechanical Engineering.' + NOTE, {
    'Engineering Mathematics': ['Linear algebra', 'Calculus', 'Differential equations', 'Vector calculus', 'Complex variables', 'Probability and statistics', 'Numerical methods'],
    'Engineering Mechanics': ['Free-body diagrams and equilibrium', 'Trusses and friction', 'Virtual work', 'Kinematics and dynamics of particles and rigid bodies'],
    'Mechanics of Materials': ['Stress and strain', "Mohr's circle", 'Shear force and bending moment', 'Torsion', 'Buckling', 'Thin cylinders and failure theories'],
    'Theory of Machines': ['Mechanisms and gears', 'Cams and flywheels', 'Vibrations', 'Balancing', 'Governors'],
    'Machine Design': ['Design for static and fatigue loads', 'Bolted and welded joints', 'Shafts, keys and couplings', 'Gears, bearings and springs', 'Clutches and brakes'],
    'Fluid Mechanics': ['Fluid properties and statics', 'Control volume analysis', "Bernoulli's equation and Navier-Stokes", 'Boundary layer', 'Pipe flow', 'Turbomachinery'],
    'Heat Transfer': ['Conduction', 'Convection', 'Radiation', 'Heat exchangers'],
    Thermodynamics: ['Laws of thermodynamics', 'Properties of pure substances', 'Power cycles: Rankine, Brayton, Otto and Diesel', 'Refrigeration and psychrometrics', 'IC engines and steam turbines'],
    'Manufacturing and Industrial Engineering': ['Engineering materials', 'Casting, forming and joining', 'Machining and machine tools', 'Metrology and inspection', 'CAD, CAM and CNC', 'Production planning and inventory control', 'Operations research'],
    'General Aptitude': ['Verbal ability', 'Numerical ability', 'Analytical and spatial reasoning'],
  }),

  t('gate-ce', 'GATE CE', 'Civil Engineering.' + NOTE, {
    'Engineering Mathematics': ['Linear algebra', 'Calculus', 'Differential equations', 'Complex variables', 'Probability and statistics', 'Numerical methods'],
    'Structural Engineering': ['Engineering mechanics', 'Strength of materials', 'Structural analysis', 'Reinforced concrete design', 'Steel structures'],
    'Geotechnical Engineering': ['Soil classification and properties', 'Permeability and seepage', 'Consolidation and settlement', 'Shear strength', 'Earth pressure and retaining walls', 'Foundations and bearing capacity', 'Slope stability'],
    'Water Resources Engineering': ['Fluid mechanics', 'Open channel flow', 'Hydrology', 'Irrigation', 'Hydraulic machines'],
    'Environmental Engineering': ['Water treatment', 'Wastewater treatment', 'Air and noise pollution', 'Solid waste management'],
    'Transportation Engineering': ['Highway geometric design', 'Pavement design', 'Traffic engineering', 'Railways and airports'],
    'Geomatics Engineering': ['Surveying and levelling', 'Remote sensing and GIS basics', 'Total station and GPS'],
    'Construction Materials and Management': ['Cement and concrete', 'Construction materials', 'Construction planning: CPM and PERT'],
    'General Aptitude': ['Verbal ability', 'Numerical ability', 'Analytical and spatial reasoning'],
  }),

  t('gate-ch', 'GATE CH', 'Chemical Engineering.' + NOTE, {
    'Engineering Mathematics': ['Linear algebra', 'Calculus', 'Differential equations', 'Complex variables', 'Probability and statistics', 'Numerical methods'],
    'Process Calculations and Thermodynamics': ['Material and energy balances', 'Laws of thermodynamics', 'Thermodynamic properties of fluids', 'Phase equilibria', 'Chemical reaction equilibria'],
    'Fluid Mechanics and Mechanical Operations': ['Fluid statics and flow', 'Pumps, compressors and flow measurement', 'Particle size and size reduction', 'Filtration, sedimentation and fluidization', 'Mixing and agitation'],
    'Heat Transfer': ['Conduction', 'Convection', 'Radiation', 'Heat exchangers and evaporators'],
    'Mass Transfer': ['Diffusion and mass transfer coefficients', 'Distillation', 'Absorption and extraction', 'Adsorption, drying and humidification', 'Membrane separation'],
    'Chemical Reaction Engineering': ['Reaction kinetics', 'Ideal reactors: batch, CSTR and PFR', 'Non-ideal flow and residence time', 'Catalysis and heterogeneous reactions'],
    'Instrumentation and Process Control': ['Process instrumentation', 'Dynamics of first and second order systems', 'Feedback control and PID', 'Controller tuning and stability'],
    'Plant Design and Economics': ['Process design and sizing', 'Cost estimation', 'Profitability analysis', 'Safety and environmental aspects'],
    'Chemical Technology': ['Inorganic chemical industries', 'Fertilizers, petroleum and petrochemicals', 'Polymer and pulp and paper industries', 'Oils, soaps and sugar'],
    'General Aptitude': ['Verbal ability', 'Numerical ability', 'Analytical and spatial reasoning'],
  }),

  t('gate-in', 'GATE IN', 'Instrumentation Engineering.' + NOTE, {
    'Engineering Mathematics': ['Linear algebra', 'Calculus', 'Differential equations', 'Complex variables', 'Probability and statistics', 'Numerical methods'],
    'Electrical Circuits': ['Network theorems', 'Transient analysis', 'Sinusoidal steady state', 'Two-port networks'],
    'Signals and Systems': ['Continuous and discrete signals', 'LTI systems', 'Fourier, Laplace and Z-transforms', 'Sampling'],
    'Control Systems': ['Block diagrams and transfer functions', 'Time-domain analysis', 'Root locus and frequency response', 'Stability and state-space'],
    'Analog Electronics': ['Diode and transistor circuits', 'Op-amp circuits', 'Oscillators and filters'],
    'Digital Electronics': ['Combinational circuits', 'Sequential circuits', 'ADC, DAC and memories', 'Microprocessors and microcontrollers'],
    Measurements: ['Units, errors and standards', 'Bridges and potentiometers', 'Measurement of voltage, current and power', 'Oscilloscopes and digital instruments'],
    'Sensors and Industrial Instrumentation': ['Displacement, force and pressure sensors', 'Flow and temperature measurement', 'Level and other process sensors', 'Signal conditioning and PLCs'],
    'Communication and Optical Instrumentation': ['Analog and digital communication basics', 'Optical sources and detectors', 'Fibre optics', 'Spectroscopic and analytical instruments'],
    'General Aptitude': ['Verbal ability', 'Numerical ability', 'Analytical and spatial reasoning'],
  }),

  t('gate-da', 'GATE DA', 'Data Science and Artificial Intelligence.' + NOTE, {
    'Probability and Statistics': ['Counting and probability axioms', "Conditional probability and Bayes' theorem", 'Random variables and distributions', 'Expectation, variance and covariance', 'Central limit theorem', 'Hypothesis testing and confidence intervals'],
    'Linear Algebra': ['Vector spaces and subspaces', 'Matrices, rank and determinants', 'Eigenvalues and eigenvectors', 'Matrix decompositions: LU, QR and SVD', 'Projections and least squares'],
    'Calculus and Optimization': ['Limits, continuity and differentiability', 'Taylor series', 'Maxima, minima and single-variable optimization'],
    'Programming, Data Structures and Algorithms': ['Python programming', 'Stacks, queues and linked lists', 'Trees and hash tables', 'Searching and sorting', 'Divide and conquer', 'Graph traversal and shortest paths'],
    'Database Management and Warehousing': ['ER model and relational model', 'SQL and relational algebra', 'Normal forms and integrity constraints', 'File organization and indexing', 'Data warehouse modelling and schemas'],
    'Machine Learning': ['Regression and logistic regression', 'k-NN, naive Bayes and decision trees', 'SVM and neural networks', 'Bias-variance trade-off and cross-validation', 'Clustering and k-means', 'PCA and dimensionality reduction'],
    'Artificial Intelligence': ['Uninformed and informed search', 'Adversarial search', 'Propositional and predicate logic', 'Reasoning under uncertainty and Bayesian networks'],
    'General Aptitude': ['Verbal ability', 'Numerical ability', 'Analytical and spatial reasoning'],
  }),
];
