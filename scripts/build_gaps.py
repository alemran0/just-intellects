#!/usr/bin/env python3
"""
Build an enriched, deeply informative public/data/gaps.json containing 16
clearly structured thesis gaps spanning all 8 faculties of Jashore University
of Science and Technology (JUST), grounded in real faculty (with OpenAlex
citations & h-index), real department labs, and real anchor publications.
"""

from __future__ import annotations

import json
import re
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent.parent / "public" / "data"

GAP_SPECS = [
    {
        "id": "gap-amr-genomics",
        "title": "Whole-Genome Surveillance of Antimicrobial Resistance in Southwest Bangladesh",
        "domain": "Microbiology & Public Health",
        "facultyName": "Faculty of Biological Science and Technology",
        "level": "M.Sc. / Ph.D.",
        "studyType": "Wet Lab + Bioinformatics",
        "timeline": "10–18 months",
        "difficulty": "Advanced",
        "deptAbbrs": ["MB", "GEBT", "BMB", "PHAR"],
        "keywords": ["antimicrobial", "antibiotic", "resistance", "microbio", "bacteria", "genome", "pathogen", "bioinformatics", "biofilm"],
        "labKeywords": ["microbiology", "molecular", "genomic", "biotechnology", "bioinformatics"],
        "statement": "While JUST leads regional microbiology output, longitudinal whole-genome tracking that connects aquaculture effluent, poultry farms, and clinical isolates around Jashore and Khulna remains fragmented. Most existing studies report single-site phenotypic resistance without tracing mobile resistance plasmids across environments.",
        "whyMatters": "Southwest Bangladesh has dense shrimp, fish, and poultry corridors where antibiotic misuse accelerates One Health antimicrobial resistance (AMR) spillover — threatening both local hospital outcomes and Bangladesh's seafood export economy.",
        "researchQuestions": [
            "Which multidrug-resistance genes and plasmid incompatibility groups are shared across clinical, poultry, and aquaculture isolates in Jashore–Khulna?",
            "How strongly do seasonal water-temperature and salinity shifts correlate with horizontal resistance-gene transfer?",
            "Can rapid targeted PCR panels accurately replace costly full sequencing for routine regional AMR screening?",
        ],
        "sampleTitles": [
            "One Health Whole-Genome Profiling of ESBL- and Carbapenemase-Producing Enterobacterales Across Jashore",
            "Plasmid-Mediated Colistin and Fluoroquinolone Resistance Linking Aquaculture Ponds to Clinical Isolates",
            "Low-Cost Machine Learning Prediction of Antibiotic Resistance Phenotypes from Resistome Profiles",
        ],
        "methodology": "Pair longitudinal multi-site sampling and standardized MIC susceptibility assays with DNA extraction, short/long-read sequencing, and comparative resistome/phylogenetic network analysis.",
        "methodSteps": [
            "Obtain ethical clearance and design stratified seasonal sampling (clinical, farm effluent, pond sediment).",
            "Isolate target pathogens on selective media and confirm resistance phenotypes via disk diffusion and broth microdilution (CLSI/EUCAST).",
            "Extract genomic DNA, run multiplex PCR for key resistance genes, and sequence priority MDR isolates.",
            "Assemble genomes (SPAdes/Unicycler), annotate resistomes & plasmids (ResFinder, PlasmidFinder, CARD), and map transmission trees.",
        ],
        "toolsAndDatasets": ["CLSI/EUCAST breakpoints", "PCR / qPCR", "SPAdes / Unicycler", "ResFinder & CARD", "Prokka / Roary", "R / IQ-TREE"],
        "datasets": ["NCBI Pathogen Detection", "CARD Resistance Database", "Field-collected Jashore–Khulna isolates (anonymized)"],
        "expectedOutcomes": [
            "Regional AMR plasmid atlas suitable for Q1 microbiology/public-health journals",
            "Validated low-cost PCR screening protocol for local diagnostic labs",
            "Openly deposited genome assemblies with policy brief for One Health stakeholders",
        ],
        "starterChecklist": [
            "Confirm biosafety level (BSL-2) access and sequencing budget with supervisor",
            "Audit recent JUST Microbiology papers on MDR biofilms and resistomes",
            "Draft sampling matrix covering dry vs. monsoon seasons",
        ],
    },
    {
        "id": "gap-llm-security-eval",
        "title": "Security, Privacy & Hallucination Auditing of LLM Coding & Educational Assistants",
        "domain": "AI, Software Engineering & Cybersecurity",
        "facultyName": "Faculty of Engineering and Technology",
        "level": "B.Sc. / M.Sc.",
        "studyType": "Computational",
        "timeline": "5–9 months",
        "difficulty": "Intermediate",
        "deptAbbrs": ["CSE", "EEE", "ASDS"],
        "keywords": ["machine learning", "deep learning", "nlp", "llm", "security", "privacy", "software", "artificial intelligence", "neural", "image", "cyber"],
        "labKeywords": ["software", "computing", "artificial intelligence", "network", "computer", "cyber"],
        "statement": "Recent JUST software-engineering work uncovers security and privacy risks inside LLM-native IDEs, yet reproducible adversarial benchmarks measuring secret leakage, prompt injection, and factual hallucination on low-resource educational and developer workflows remain scarce.",
        "whyMatters": "University students and local tech teams increasingly rely on AI coding tools and chatbots without clear guardrails against credential leaks, insecure code suggestions, or confident misinformation.",
        "researchQuestions": [
            "What categories of prompt injection and context-window leakage most frequently expose API keys or private files in LLM-assisted IDEs?",
            "How sharply do retrieval-augmented guardrails reduce factual hallucinations in STEM coursework Q&A compared with base open-weight models?",
            "What latency and accuracy trade-offs arise when running lightweight local defense classifiers on consumer laptops?",
        ],
        "sampleTitles": [
            "Automated Red-Teaming Framework for Secret Leakage Detection in AI-Native Code Editors",
            "Evaluating Retrieval-Grounded Open-Weight LLMs for Undergraduate Engineering Problem Solving",
            "Explainable Hallucination Detection in Low-Resource Domain-Adapted Language Models",
        ],
        "methodology": "Build a reproducible testbed of adversarial prompts and ground-truth STEM benchmarks, evaluate multiple open/closed models systematically, and propose lightweight mitigation filters.",
        "methodSteps": [
            "Curate 400–800 realistic developer/student prompts covering secret leakage, insecure code patterns, and factual QA.",
            "Design automated scoring rubrics (regex/AST secret detectors, unit-test pass rates, citation faithfulness).",
            "Benchmark 4–6 open-weight and API models across zero-shot, RAG, and guardrail-filtered settings.",
            "Analyze failure modes quantitatively and publish the benchmark + mitigation plugin openly on GitHub.",
        ],
        "toolsAndDatasets": ["Python / PyTorch", "Hugging Face Transformers", "LangChain / FAISS", "Semgrep / Bandit", "Docker"],
        "datasets": ["OWASP LLM Top-10 cases", "CyberSecEval / SWE-bench subsets", "Curated anonymized academic Q&A corpus"],
        "expectedOutcomes": [
            "Open-source adversarial benchmark and evaluation scripts",
            "Conference/journal paper targeting IEEE/ACM SE, NLP, or security venues",
            "Practical student-developer safety checklist for campus AI adoption",
        ],
        "starterChecklist": [
            "Read JUST CSE's 2026 ASE paper on LLM-native IDE security & privacy",
            "Choose whether your thesis targets code security or educational RAG accuracy",
            "Estimate GPU needs (Google Colab / Kaggle / campus computing cluster)",
        ],
    },
    {
        "id": "gap-perovskite-stability",
        "title": "Moisture-Stable Lead-Free Double Perovskites Under Tropical Humidity",
        "domain": "Materials Physics & Renewable Energy",
        "facultyName": "Faculty of Science",
        "level": "M.Sc. / Ph.D.",
        "studyType": "Hybrid (DFT + Lab)",
        "timeline": "9–18 months",
        "difficulty": "Advanced",
        "deptAbbrs": ["PHY", "CHEM", "EEE", "ChE"],
        "keywords": ["perovskite", "photovoltaic", "solar", "thermoelectric", "dft", "bandgap", "material", "optoelectronic", "photocatal", "condensed"],
        "labKeywords": ["condensed matter", "material", "physics", "nanotechnology", "energy", "chemistry"],
        "statement": "High-throughput DFT studies at JUST have identified promising lead-free halide double perovskites for photovoltaics and thermoelectrics. However, bridging idealized zero-temperature band-structure predictions to room-temperature humidity stability, defect tolerance, and device-level SCAPS-1D/experimental validation remains wide open.",
        "whyMatters": "Bangladesh's high monsoon humidity (>80% RH) rapidly degrades conventional lead-based perovskites, creating toxicity and durability hurdles for practical solar deployment.",
        "researchQuestions": [
            "Which lead-free double-perovskite compositions maintain direct optimal bandgaps (1.2–1.6 eV) and mechanical stability under moisture adsorption?",
            "How do realistic native point defects and interface layers affect power conversion efficiency (PCE) in device simulations?",
            "Can low-temperature solution synthesis reproduce simulated optical absorption profiles with hydrophobic surface passivation?",
        ],
        "sampleTitles": [
            "Hybrid DFT and SCAPS-1D Optimization of Lead-Free Double Perovskite Solar Cells With Moisture-Resistant Transport Layers",
            "Surface-Passivated Cs2AgBiBr6-Family Absorbers: Defect Physics and Accelerated Humidity Stability",
            "Machine-Learning-Accelerated Bandgap & Thermoelectric Figure-of-Merit Screening for Non-Toxic Halides",
        ],
        "methodology": "Couple corrected-bandgap DFT calculations (GGA+mBJ/HSE06) with SCAPS-1D device simulation and—where lab access exists—solution synthesis, XRD/UV-Vis characterization, and humidity aging.",
        "methodSteps": [
            "Screen 15–30 candidate stoichiometries for Goldschmidt tolerance, formation energy, and phonon/mechanical stability.",
            "Compute corrected bandgaps, absorption spectra, effective masses, and thermoelectric ZT values.",
            "Feed optical parameters into SCAPS-1D to optimize ETL/HTL band alignment, thickness, and defect density.",
            "Optionally synthesize top 2 candidates and track UV-Vis/XRD degradation under controlled humid storage.",
        ],
        "toolsAndDatasets": ["Quantum ESPRESSO / WIEN2k / CASTEP", "SCAPS-1D", "Python (pymatgen, scikit-learn)", "XRD / UV-Vis / FTIR"],
        "datasets": ["Materials Project", "AFLOW", "Open Quantum Materials Database (OQMD)"],
        "expectedOutcomes": [
            "Validated computational-to-device design blueprint for toxic-free solar cells",
            "Journal manuscript suited for Materials/Energy physics outlets",
            "Reusable SCAPS-1D + DFT parameter table for follow-up lab synthesis",
        ],
        "starterChecklist": [
            "Check access to JUST Condensed Matter Physics Lab workstations",
            "Reproduce one recent JUST Next Materials / Solar Energy paper",
            "Verify SCAPS-1D simulation setup before full DFT runs",
        ],
    },
    {
        "id": "gap-heavy-metal-biosorption",
        "title": "Pilot-Scale Hybrid Biosorption–Photocatalysis for Textile Dye & Heavy Metal Effluents",
        "domain": "Environmental Engineering & Water",
        "facultyName": "Faculty of Applied Science and Technology",
        "level": "B.Sc. / M.Sc.",
        "studyType": "Wet Lab + Field",
        "timeline": "6–12 months",
        "difficulty": "Intermediate",
        "deptAbbrs": ["EST", "ChE", "CHEM", "TE"],
        "keywords": ["adsorption", "biosorption", "wastewater", "heavy metal", "dye", "photocatal", "water", "pollution", "arsenic", "textile", "effluent"],
        "labKeywords": ["environmental", "water", "chemical", "nanotechnology", "analytical", "material"],
        "statement": "JUST researchers produce strong batch-scale adsorption and photocatalysis studies on single dyes or metals. What is missing is continuous-flow fixed-bed column testing using real multi-contaminant industrial effluents, paired with adsorbent regeneration cycles and realistic cost-per-cubic-meter economics.",
        "whyMatters": "Textile dyeing zones and arsenic/heavy-metal groundwater hotspots across Bangladesh need affordable, regenerable treatment units that work under real competing-ion water chemistry—not just distilled lab solutions.",
        "researchQuestions": [
            "How much does removal efficiency drop when shifting from synthetic single-dye solutions to real textile effluent with salts and surfactants?",
            "What breakthrough-curve capacity and regeneration efficiency do agricultural-waste biochars achieve over 5+ continuous column cycles?",
            "What is the estimated treatment cost per 1,000 L compared with commercial activated carbon?",
        ],
        "sampleTitles": [
            "Continuous Fixed-Bed Biosorption and Solar Photocatalysis Using Rice-Husk Biochar for Real Textile Effluent",
            "Competing-Ion Effects and Regeneration Economics of Locally Sourced Nanocomposites for Cr(VI)/As(III) Removal",
            "Life-Cycle and Cost-Benefit Assessment of Hybrid Agricultural-Waste Water Filters in Jashore–Khulna",
        ],
        "methodology": "Synthesize low-cost agricultural biochar/nanocomposites, characterize surface chemistry, benchmark batch isotherms/kinetics, then run continuous-flow column breakthrough trials on real effluent samples.",
        "methodSteps": [
            "Select locally abundant biomass (rice husk, jute stick, water hyacinth) and produce modified biochar.",
            "Characterize morphology and functional groups via FTIR, SEM, BET, and point-of-zero-charge.",
            "Measure batch adsorption equilibrium/kinetics (Langmuir/Freundlich, PSO) across pH and competing ions.",
            "Build a bench-scale column reactor, record breakthrough curves, test 5 desorption/regeneration cycles, and estimate unit cost.",
        ],
        "toolsAndDatasets": ["UV-Vis Spectrophotometer", "AAS / ICP-OES", "FTIR / SEM", "OriginPro / Python", "Thomas/Yoon-Nelson models"],
        "datasets": ["Field-sampled regional effluent/groundwater (pH, TDS, COD, BOD)", "Published isotherm benchmarks"],
        "expectedOutcomes": [
            "Scalable column design parameters ready for industrial pilot trials",
            "Techno-economic & sustainability cost table per m³ treated water",
            "High-relevance publication targeting environmental/chemical engineering journals",
        ],
        "starterChecklist": [
            "Verify AAS/UV-Vis instrument availability for target heavy metals",
            "Standardize effluent sampling protocol and cold storage",
            "Compare batch vs. column models in 3 recent JUST EST/ChE papers",
        ],
    },
    {
        "id": "gap-aquaculture-probiotics",
        "title": "IoT Water-Quality Telemetry & Synbiotic Feeds for Climate-Resilient Aquaculture",
        "domain": "Fisheries & Marine Bioscience",
        "facultyName": "Faculty of Biological Science and Technology",
        "level": "B.Sc. / M.Sc. / Ph.D.",
        "studyType": "Field + Wet Lab / IoT",
        "timeline": "6–14 months",
        "difficulty": "Intermediate",
        "deptAbbrs": ["FMB", "MB", "GEBT", "CSE"],
        "keywords": ["aquaculture", "fish", "shrimp", "probiotic", "microbiota", "feed", "disease", "marine", "salinity", "carp", "tilapia", "prawn"],
        "labKeywords": ["fisheries", "aquaculture", "marine", "microbiology", "iot", "sensor"],
        "statement": "JUST excels in aquaculture nutrition, fish physiology, and gut microbiota studies. However, integrating low-cost real-time pond telemetry (DO, pH, ammonia, salinity) with predictive disease-outbreak alerts and farm-tested synbiotic feeds for smallholder farmers remains largely unexplored.",
        "whyMatters": "Extreme summer heatwaves and coastal salinity intrusion trigger sudden mass mortality events in Jashore–Khulna fish and shrimp ponds, wiping out seasonal livelihoods.",
        "researchQuestions": [
            "Which multi-parameter water-quality thresholds reliably precede bacterial or stress-induced mortality in carp/shrimp ponds?",
            "How do native gut-derived probiotic + prebiotic (synbiotic) feeds alter growth rate, immunity, and feed conversion ratio (FCR)?",
            "Can a solar-powered low-cost sensor node deliver reliable alerts to farmers using SMS/mobile dashboards?",
        ],
        "sampleTitles": [
            "Smart Pond Telemetry and Machine-Learning Early-Warning Forecasting for Dissolved-Oxygen Crashes in Jashore",
            "Dietary Synbiotic Supplementation for Heat-Stress Resilience, Gut Microbiota Balance, and Immunity in Tilapia/Carp",
            "Evaluating Low-Cost IoT Water Monitoring Adoption Barriers Among Smallholder Shrimp Farmers in Khulna",
        ],
        "methodology": "Deploy calibrated water-quality probes alongside controlled feeding trials, measuring both fish growth/blood/histology biomarkers and predictive sensor anomaly models.",
        "methodSteps": [
            "Set up replicated indoor tanks or partner ponds with baseline water-quality logging (temp, DO, pH, salinity, ammonia).",
            "Formulate control vs. synbiotic diets using characterized local probiotic strains.",
            "Measure weekly growth, FCR, survival, hematological/immune markers, and gut microbiome shifts.",
            "Train lightweight anomaly-detection models on logged sensor streams to evaluate alert lead time.",
        ],
        "toolsAndDatasets": ["ESP32 / Arduino + DO/pH probes", "Hematology & histology kits", "qPCR / 16S rRNA pipelines", "Python / R"],
        "datasets": ["Field pond telemetry logs", "NCBI aquaculture microbiome datasets"],
        "expectedOutcomes": [
            "Open-hardware pond monitoring prototype + alert threshold table",
            "Validated farmer-ready synbiotic feeding protocol improving FCR",
            "Interdisciplinary paper bridging FMB and CSE/EEE",
        ],
        "starterChecklist": [
            "Coordinate pond/hatchery access with FMB department supervisors",
            "Budget probe calibration reagents (DO membranes & pH buffers)",
            "Consider pairing an FMB student with a CSE/EEE partner for IoT telemetry",
        ],
    },
    {
        "id": "gap-medicinal-plants-docking",
        "title": "Closing the In-Silico-to-Wet-Lab Loop for Native Medicinal Phytochemicals",
        "domain": "Drug Discovery & Pharmacology",
        "facultyName": "Faculty of Biological Science and Technology",
        "level": "B.Pharm. / M.Sc. / Ph.D.",
        "studyType": "Hybrid (In-Silico + Lab)",
        "timeline": "6–15 months",
        "difficulty": "Intermediate–Advanced",
        "deptAbbrs": ["PHAR", "BMB", "GEBT", "CHEM"],
        "keywords": ["medicinal plant", "docking", "drug discovery", "phytochemical", "molecular dynamics", "antioxidant", "anticancer", "extract", "pharmacology"],
        "labKeywords": ["pharmacy", "pharmacology", "biochemistry", "drug", "bioinformatics", "molecular"],
        "statement": "Medicinal plant research and computational drug discovery are JUST's top two OpenAlex topics, yet many published papers stop at static molecular docking scores. Validating top virtual hits with 100 ns molecular dynamics, ADMET/toxicity checks, LC-MS compound confirmation, and wet-lab bioassays is a major high-impact gap.",
        "whyMatters": "Moving past docking-only papers dramatically raises journal tier, scientific credibility, and patent potential for bioactive compounds sourced from Bangladesh's rich ethnomedicinal flora.",
        "researchQuestions": [
            "Which phytochemicals identified by LC-MS/GC-MS remain stably bound under explicit-solvent molecular dynamics (100+ ns)?",
            "Do predicted binding free energies (MM-PBSA/MM-GBSA) correlate with experimental antioxidant, enzyme-inhibition, or cytotoxicity IC50 values?",
            "What formulation adjustments overcome poor oral bioavailability or aqueous solubility of top lead compounds?",
        ],
        "sampleTitles": [
            "Integrated GC-MS/LC-MS Profiling, Molecular Dynamics, and In-Vitro Enzyme Inhibition of Native Jashore Medicinal Plants",
            "Bridging Virtual Screening and Cytotoxicity Assays: Re-evaluating Top Phytochemical Leads Against Cancer Targets",
            "Network Pharmacology and Experimental Validation of Anti-Inflammatory Herbal Extracts",
        ],
        "methodology": "Screen experimentally verified plant metabolites (not unverified web libraries) via docking + ADMET + MD simulation, then confirm top hits through standardized in-vitro bioassays.",
        "methodSteps": [
            "Perform authenticated plant collection (voucher specimen) and solvent extraction; verify compounds via GC-MS/LC-MS.",
            "Run consensus molecular docking, Lipinski/ADMET filtering, and PAINS alerts to rule out false-positive promiscuous binders.",
            "Simulate top 3 protein–ligand complexes using GROMACS (100 ns MD, RMSD/RMSF, MM-PBSA).",
            "Execute matching wet-lab assays (DPPH, alpha-amylase/COX inhibition, MTT cytotoxicity, or MIC) with positive controls.",
        ],
        "toolsAndDatasets": ["AutoDock Vina / Schrödinger", "GROMACS", "SwissADME / pkCSM", "GC-MS / LC-MS", "GraphPad Prism"],
        "datasets": ["RCSB Protein Data Bank (PDB)", "PubChem / ChEMBL", "IMPPAT / KNApSAcK phytochemical DBs"],
        "expectedOutcomes": [
            "Publication-grade computational + experimental validation dataset",
            "Lead candidate shortlist for follow-up nanoparticle/formulation studies",
            "Clear reproducibility protocol avoiding docking-only pitfalls",
        ],
        "starterChecklist": [
            "Confirm voucher herbarium registration & extraction solvents",
            "Check GROMACS GPU access vs. external compute allocation",
            "Verify positive-control standards available in the pharmacology lab",
        ],
    },
    {
        "id": "gap-food-fortification",
        "title": "Shelf-Stable Value-Added Foods & Micronutrient Bioavailability from Regional Crops",
        "domain": "Food Engineering & Nutrition",
        "facultyName": "Faculty of Applied Science and Technology",
        "level": "B.Sc. / M.Sc.",
        "studyType": "Wet Lab + Sensory",
        "timeline": "6–10 months",
        "difficulty": "Beginner–Intermediate",
        "deptAbbrs": ["NFT", "FE", "APPT", "BMB"],
        "keywords": ["food", "nutrition", "nutrient", "shelf", "fermentation", "fortification", "processing", "drying", "crop", "postharvest", "micronutrient"],
        "labKeywords": ["food", "nutrition", "processing", "engineering", "biochemistry"],
        "statement": "Extensive proximate-composition studies exist for regional Bangladeshi fruits, vegetables, and grains. However, post-processing micronutrient retention, biodegradable active packaging, glycemic-index kinetics, and consumer sensory acceptance remain under-researched.",
        "whyMatters": "Jashore is a major agricultural hub; minimizing post-harvest spoilage and creating affordable micronutrient-rich foods tackles hidden hunger while boosting local farmer value capture.",
        "researchQuestions": [
            "Which mild drying or fermentation parameters maximize vitamin C, phenolic retention, and energy efficiency?",
            "How effectively do plant-extract-infused edible/biodegradable coatings extend fresh-produce shelf life at ambient temperatures?",
            "What fortification ratio achieves meaningful micronutrient density without compromising texture or taste acceptance?",
        ],
        "sampleTitles": [
            "Response-Surface Optimization of Solar/Infrared Drying for Nutrient Retention in Jashore Horticultural Produce",
            "Biodegradable Chitosan–Plant-Extract Active Packaging to Reduce Post-Harvest Spoilage of Local Fruits",
            "In-Vitro Starch Digestibility and Consumer Sensory Profiling of Millet- and Pulse-Fortified Bakery Products",
        ],
        "methodology": "Apply Design of Experiments (Response Surface Methodology) across processing variables, measure physicochemical & microbial shelf life, run in-vitro digestibility assays, and evaluate sensory panels.",
        "methodSteps": [
            "Define processing factors (temperature, air velocity, soaking/fermentation time) using Box-Behnken or CCD design.",
            "Measure moisture, color, texture, total phenolics, antioxidant capacity, and microbial counts across storage days.",
            "Conduct simulated in-vitro digestion to estimate nutrient bioaccessibility.",
            "Run ethically approved hedonic sensory scoring with 30–50 panelists and fit optimization models.",
        ],
        "toolsAndDatasets": ["Design-Expert / R (rsm)", "Texture Analyzer & Colorimeter", "UV-Vis / HPLC", "SPSS / ANOVA"],
        "datasets": ["Food Composition Table for Bangladesh", "USDA FoodData Central"],
        "expectedOutcomes": [
            "Optimal processing recipe and shelf-life prediction curve",
            "Practical low-energy preservation guide for regional agro-processors",
            "Publishable food engineering / nutrition study",
        ],
        "starterChecklist": [
            "Lock raw-crop sourcing calendar around Jashore harvest seasons",
            "Confirm drying oven, texture analyzer, and microbial incubator access",
            "Draft ethical consent form for human sensory panel testing",
        ],
    },
    {
        "id": "gap-smart-grid-renewable",
        "title": "Solar Microgrid Hosting Capacity & Irrigation Demand Forecasting in Southwest Bangladesh",
        "domain": "Power Systems & IoT",
        "facultyName": "Faculty of Engineering and Technology",
        "level": "B.Sc. / M.Sc.",
        "studyType": "Computational + Simulation",
        "timeline": "6–10 months",
        "difficulty": "Intermediate",
        "deptAbbrs": ["EEE", "IPE", "CSE"],
        "keywords": ["power", "energy", "grid", "microgrid", "iot", "renewable", "solar", "battery", "control", "electric", "voltage", "antenna"],
        "labKeywords": ["power", "electrical", "electronics", "energy", "control", "circuit"],
        "statement": "As rooftop solar and solar irrigation pumps expand rapidly across Jashore's agricultural belt, empirical feeder-level modeling of voltage rise, battery sizing, hybrid MPPT control, and monsoon-season load forecasting remains limited.",
        "whyMatters": "Replacing diesel irrigation and unreliable backup generators with optimized solar microgrids lowers farming costs, reduces emissions, and protects cold-storage facilities for flowers and vegetables.",
        "researchQuestions": [
            "What maximum solar PV penetration can a typical rural 11 kV distribution feeder absorb before voltage or thermal limits are violated?",
            "How much can probabilistic weather-aware load forecasting reduce battery storage oversizing and levelized cost of energy (LCOE)?",
            "Which adaptive inverter/MPPT control strategy handles partial cloud shading most reliably during monsoon transitions?",
        ],
        "sampleTitles": [
            "Hosting-Capacity Analysis and Battery Dispatch Optimization for Rural Solar Microgrids in Jashore",
            "Hybrid Weather-Aware Short-Term Solar Irradiance and Irrigation Load Forecasting Using Lightweight Transformers",
            "Optimal Techno-Economic Sizing of Solar-Powered Cold Storage for Regional Floriculture Hubs",
        ],
        "methodology": "Combine historical irradiance/weather records and load profiles with power-flow modeling (MATLAB/Simulink, OpenDSS, or HOMER) and forecasting/optimization algorithms.",
        "methodSteps": [
            "Collect hourly irradiance, temperature, and representative agricultural/residential load profiles.",
            "Build feeder or microgrid architecture models in Simulink, OpenDSS, or HOMER Pro.",
            "Train LSTM/XGBoost/Transformer short-term forecasting models and evaluate MAE/RMSE under monsoon variability.",
            "Optimize battery capacity & dispatch controller via PSO/NSGA-II balancing LCOE and loss-of-power-supply probability.",
        ],
        "toolsAndDatasets": ["MATLAB / Simulink", "HOMER Pro / OpenDSS / PyPSA", "Python (scikit-learn, PyTorch)", "ESP32 HIL (optional)"],
        "datasets": ["NASA POWER Irradiance API", "NREL NSRDB", "PGCB Bangladesh Daily Generation Reports"],
        "expectedOutcomes": [
            "Actionable hosting-capacity map & LCOE sizing table",
            "Open forecasting + dispatch optimization code repository",
            "Strong submission for IEEE power/energy conferences or journals",
        ],
        "starterChecklist": [
            "Download 5-year NASA POWER irradiance series for Jashore (23.23°N, 89.12°E)",
            "Choose between grid hosting-capacity, microgrid sizing, or ML forecasting scope",
            "Review IEEE 1547 voltage/frequency compliance limits",
        ],
    },
    {
        "id": "gap-biomedical-diagnostics",
        "title": "Explainable Point-of-Care Biosensors & Medical Imaging for District Hospitals",
        "domain": "Biomedical Engineering & Health",
        "facultyName": "Faculty of Engineering and Technology",
        "level": "B.Sc. / M.Sc.",
        "studyType": "Hybrid (AI + Clinical/Sensor)",
        "timeline": "6–12 months",
        "difficulty": "Intermediate–Advanced",
        "deptAbbrs": ["BME", "CSE", "EEE", "NHS"],
        "keywords": ["biomedical", "sensor", "biosensor", "imaging", "ecg", "eeg", "mri", "x-ray", "diagnostic", "health", "clinical", "medical", "detection"],
        "labKeywords": ["biomedical", "biosensor", "imaging", "signal", "electronic", "medical"],
        "statement": "Most medical-AI theses train black-box networks strictly on western public datasets with little calibration analysis or clinical usability testing. Lightweight, explainable screening tools—and affordable optical/electrochemical biosensors—validated for district-hospital constraints remain critically scarce.",
        "whyMatters": "District and upazila clinics face severe specialist shortages where interpretable, low-cost triage tools running on basic hardware or smartphones can flag urgent cases early.",
        "researchQuestions": [
            "How well do compact quantized vision/signal models preserve sensitivity and calibration under low-cost camera or portable ECG noise?",
            "Do Grad-CAM/SHAP visual explanations measurably improve clinician trust and triage speed versus label-only outputs?",
            "What limit of detection (LOD) and selectivity can low-cost nanocomposite electrochemical sensors achieve for target biomarkers?",
        ],
        "sampleTitles": [
            "Calibration-Aware Explainable Lightweight CNN for Mobile Triage of Skin/Retinal Conditions",
            "Real-Time Arrhythmia Detection and Artifact Rejection on Low-Power Wearable ECG Hardware",
            "Design and Sensitivity Modeling of Surface-Plasmon/Electrochemical Biosensors for Rapid Dengue or Glucose Screening",
        ],
        "methodology": "Evaluate compact interpretable ML architectures under domain-shift stress tests, OR design/simulate/characterize high-sensitivity optical/electrochemical biosensor structures with COMSOL/wet testing.",
        "methodSteps": [
            "Define clinical target, ethical scope, and realistic hardware/cost constraints.",
            "Curate clean train/validation/external-test splits preventing patient-level data leakage.",
            "Train lightweight baselines + proposed architecture with Grad-CAM/SHAP and temperature-scaling calibration.",
            "Evaluate AUROC, sensitivity at 95% specificity, Expected Calibration Error (ECE), and inference latency on edge devices.",
        ],
        "toolsAndDatasets": ["PyTorch / ONNX Runtime", "COMSOL Multiphysics (biosensors)", "Grad-CAM / SHAP", "PhysioNet / scikit-learn"],
        "datasets": ["PhysioNet (ECG/EEG)", "ISIC / ChestX-ray / APTOS public datasets", "Ethically approved anonymized local pilot data"],
        "expectedOutcomes": [
            "Edge-ready explainable diagnostic prototype with full leakage-free evaluation",
            "Sensitivity/LOD characterization curve (for sensor track)",
            "Journal or IEEE EMBC/ICBBT-level manuscript",
        ],
        "starterChecklist": [
            "Read STARD-AI / TRIPOD reporting guidelines to avoid common data-leakage errors",
            "Decide between medical AI/imaging track vs. optical/electrochemical biosensor track",
            "Obtain IRB/ethics review early if collecting any local hospital data",
        ],
    },
    {
        "id": "gap-textile-circular",
        "title": "Closed-Loop Waterless Dyeing & Upcycled Technical Composites from Textile Waste",
        "domain": "Sustainable Textiles & Polymers",
        "facultyName": "Faculty of Engineering and Technology",
        "level": "B.Sc. / M.Sc.",
        "studyType": "Wet Lab + Material Testing",
        "timeline": "6–12 months",
        "difficulty": "Intermediate",
        "deptAbbrs": ["TE", "ChE", "EST"],
        "keywords": ["textile", "dye", "fiber", "cotton", "fabric", "polymer", "spinning", "garment", "sustainable", "waste", "jute", "cellulose"],
        "labKeywords": ["textile", "fabric", "wet processing", "yarn", "polymer", "fiber"],
        "statement": "Fiber modification and natural dyeing are among JUST's strongest OpenAlex research areas, yet scaling salt-free/low-liquor-ratio dyeing and mechanically upcycling pre-consumer garment cutting waste (jhut) into durable technical composites remain high-impact gaps.",
        "whyMatters": "Stricter EU/US carbon, water, and circularity mandates require Bangladesh's flagship apparel industry to slash reactive-dye water consumption and textile landfill waste rapidly.",
        "researchQuestions": [
            "How do cationization or plasma/enzymatic pretreatments alter dye exhaustion, salt elimination, and wash-fastness on cotton fabrics?",
            "What fiber-volume fraction of recycled cotton/jute jhut maximizes tensile and flexural strength in biodegradable polymer composites?",
            "What total water, energy, and chemical footprint savings arise compared with conventional reactive dyeing?",
        ],
        "sampleTitles": [
            "Salt-Free Natural Dyeing of Cationized Cotton Fabrics Using Agricultural Tannin Mordants",
            "Mechanical, Thermal, and Biodegradability Profiling of Recycled Garment-Waste (Jhut) Reinforced Green Composites",
            "Techno-Economic Water & Carbon Footprint Audit of Low-Liquor-Ratio Dyeing Workflows",
        ],
        "methodology": "Modify cellulose substrates or blend waste fibers into composite matrices, then measure color coordinates (CMC/CIELAB), ISO colorfastness, mechanical properties, and cradle-to-gate water/energy savings.",
        "methodSteps": [
            "Collect standardized cotton fabric or sorted jhut waste and characterize moisture/fiber length.",
            "Run factorial optimization of pretreatment, mordant/binder concentration, temperature, and liquor ratio.",
            "Test tensile/tear/burst strength, GSM, water absorption, FTIR/SEM, and ISO 105 wash/rubbing/light fastness.",
            "Calculate water, salt, and estimated CO2e savings against a conventional control batch.",
        ],
        "toolsAndDatasets": ["DataColor Spectrophotometer", "UTM (Tensile/Flexural)", "FTIR / SEM / TGA", "ISO 105 test standards", "SimaPro / OpenLCA"],
        "datasets": ["Higg MSI / OpenLCA textile inventory", "ISO/ASTM textile testing standards"],
        "expectedOutcomes": [
            "Industry-ready low-salt dyeing recipe or composite formulation",
            "Full mechanical + fastness + sustainability benchmark sheet",
            "High-relevance publication for textile & circular-materials journals",
        ],
        "starterChecklist": [
            "Confirm UTM, spectrophotometer, and scouring/dyeing bath availability in TE labs",
            "Check ISO/ASTM sample dimension templates before cutting fabrics",
            "Include a conventional control batch for fair industrial comparison",
        ],
    },
    {
        "id": "gap-climate-delta",
        "title": "Compound Salinity–Waterlogging Risk Mapping in Coastal Khulna–Jashore",
        "domain": "Climate & Disaster Management",
        "facultyName": "Faculty of Applied Science and Technology",
        "level": "B.Sc. / M.Sc. / Ph.D.",
        "studyType": "Field + GIS / Remote Sensing",
        "timeline": "6–12 months",
        "difficulty": "Intermediate",
        "deptAbbrs": ["CDM", "EST", "ASDS", "MATH"],
        "keywords": ["climate", "salinity", "flood", "disaster", "gis", "remote sensing", "drought", "coastal", "waterlogging", "cyclone", "vulnerability"],
        "labKeywords": ["gis", "remote sensing", "climate", "disaster", "environmental"],
        "statement": "Most satellite hazard studies map single phenomena (flood extent or salinity) in isolation. Combining multi-decadal SAR/optical imagery (Sentinel-1/2, Landsat) with ground-truthed soil EC readings and household adaptation surveys captures compounding Bhairab–Kobadak waterlogging and salinity stress.",
        "whyMatters": "Prolonged seasonal waterlogging around Jashore's river basins disrupts cropping calendars, degrades drinking water, and drives climate-induced migration.",
        "researchQuestions": [
            "Where and how fast have compound waterlogging + soil salinity zones expanded across Jashore–Khulna over the past 20 years?",
            "Which land-cover, drainage, and CMIP6 rainfall indicators most strongly predict prolonged inundation events?",
            "Which local livelihood adaptations measurably reduce household economic loss during multi-hazard years?",
        ],
        "sampleTitles": [
            "Multi-Decadal SAR and Optical Remote-Sensing Mapping of Compound Waterlogging and Salinity in Bhairab–Kobadak Basins",
            "Machine-Learning Hazard Susceptibility and Household Resilience Assessment Under CMIP6 Projections",
            "Crop-Calendar Shift Detection Using Time-Series Vegetation Indices in Salt-Affected Southwest Bangladesh",
        ],
        "methodology": "Fuse Google Earth Engine satellite time series with GPS-tagged soil/water field measurements and stratified household vulnerability surveys modeled via spatial statistics/ML.",
        "methodSteps": [
            "Define study basin boundaries and pull Landsat 5–9 + Sentinel-1/2 time series via Google Earth Engine.",
            "Derive water/salinity/vegetation indices (MNDWI, NDSI, NDVI) and cloud-penetrating SAR backscatter thresholds.",
            "Collect 60–120 ground-truth points (EC, TDS, inundation depth) and structured household surveys.",
            "Train Random Forest/XGBoost susceptibility maps, validate via ROC-AUC/kappa, and overlay CMIP6 climate scenarios.",
        ],
        "toolsAndDatasets": ["Google Earth Engine (GEE)", "QGIS / ArcGIS Pro", "R / Python (geopandas, rasterio)", "EC/TDS Meter", "SPSS / KoboToolbox"],
        "datasets": ["Copernicus Sentinel-1/2", "USGS Landsat Archive", "CHIRPS Rainfall", "CMIP6 Downscaled Projections"],
        "expectedOutcomes": [
            "High-resolution risk & adaptation zoning maps for local planners",
            "Reproducible Google Earth Engine script repository",
            "Strong interdisciplinary paper in climate/GIS/sustainability journals",
        ],
        "starterChecklist": [
            "Set up a free Google Earth Engine research account",
            "Identify 2–3 key upazilas (e.g., Abhaynagar, Keshabpur, Monirampur, Koyra)",
            "Design concise household survey instrument in KoboToolbox",
        ],
    },
    {
        "id": "gap-fintech-sme",
        "title": "Digital Supply-Chain Finance & Green Credit Adoption Among Regional Agro-SMEs",
        "domain": "Business, Economics & Data Science",
        "facultyName": "Faculty of Business Studies",
        "level": "BBA / MBA / M.Sc.",
        "studyType": "Field Survey + Econometrics",
        "timeline": "4–8 months",
        "difficulty": "Beginner–Intermediate",
        "deptAbbrs": ["AIS", "MGT", "FB", "MKT", "ASDS"],
        "keywords": ["finance", "banking", "marketing", "sustainability", "supply chain", "fintech", "governance", "sme", "business", "economic", "corporate", "audit"],
        "labKeywords": ["business", "accounting", "finance", "marketing", "computer"],
        "statement": "While macro fintech adoption studies are abundant, firm-level empirical evidence on how mobile financial services, ESG/sustainability disclosures, and green bank credit affect working capital, resilience, and profitability among Jashore's agro-business and floriculture SMEs remains limited.",
        "whyMatters": "Region-specific evidence helps local banks, regulators, and SME owners design practical digital-credit and crop-insurance products beyond collateral-heavy traditional lending.",
        "researchQuestions": [
            "What structural barriers (literacy, collateral, trust, fee transparency) prevent agro-SMEs from adopting formal green credit and digital invoicing?",
            "Does mobile-payment integration measurably reduce receivable delays and improve SME profitability?",
            "How do corporate ESG disclosures influence firm valuation and financing cost in listed Bangladeshi banks and manufacturers?",
        ],
        "sampleTitles": [
            "Determinants of Green Credit and Digital Supply-Chain Finance Adoption Among Agro-SMEs in Jashore",
            "ESG Disclosure Quality, Corporate Governance, and Financial Performance in Listed Bangladeshi Banks",
            "Behavioral Modeling of Mobile Financial Services Trust Among Rural Women Entrepreneurs",
        ],
        "methodology": "Pair stratified field surveys or audited annual-report panel datasets (DSE listed firms) with Partial Least Squares SEM (SmartPLS) or fixed-effects panel regression.",
        "methodSteps": [
            "Select target sample: either 250–400 stratified regional SMEs OR 5–10 years of DSE-listed corporate annual reports.",
            "Adapt validated Likert measurement scales (UTAUT2/TAM) or build an ESG disclosure scoring index.",
            "Test reliability/validity (Cronbach's alpha, AVE, VIF, endogeneity checks).",
            "Estimate SEM path coefficients or dynamic panel models (GMM/FE) and derive concise lender/policy recommendations.",
        ],
        "toolsAndDatasets": ["SmartPLS / AMOS", "Stata / R / Python", "SPSS", "KoboToolbox / Excel"],
        "datasets": ["Dhaka Stock Exchange (DSE) Annual Reports", "Bangladesh Bank Green Finance Reports", "Stratified Jashore SME survey"],
        "expectedOutcomes": [
            "Clean firm-level empirical dataset & policy brief for local chambers/banks",
            "Journal-ready econometric/SEM manuscript",
            "Reproducible questionnaire and analysis notebook",
        ],
        "starterChecklist": [
            "Decide between primary SME survey vs. secondary DSE panel data",
            "Validate survey constructs against 2–3 Q1 Scopus/ABDC reference papers",
            "Check sample-size power requirements before fieldwork",
        ],
    },
    {
        "id": "gap-physio-rehab-digital",
        "title": "Tele-Rehabilitation & Evidence-Based Exercise Protocols for Musculoskeletal & Stroke Recovery",
        "domain": "Health Science, Physiotherapy & Sports",
        "facultyName": "Faculty of Health Science",
        "level": "BPT / B.Sc. / M.Sc.",
        "studyType": "Clinical Trial / Survey",
        "timeline": "6–10 months",
        "difficulty": "Intermediate",
        "deptAbbrs": ["PR", "PESS", "NHS", "BME"],
        "keywords": ["physiotherapy", "rehabilitation", "pain", "stroke", "musculoskeletal", "exercise", "athlete", "sport", "nursing", "clinical", "therapy", "balance"],
        "labKeywords": ["physiotherapy", "rehabilitation", "sports", "biomechanics", "health", "nursing"],
        "statement": "Rural and semi-urban patients in Khulna–Jashore face long travel distances for post-stroke and chronic low-back-pain rehabilitation. Controlled trials evaluating low-cost video/WhatsApp-guided tele-rehabilitation and culturally adapted ergonomic interventions are still sparse in Bangladesh.",
        "whyMatters": "Evidence-backed remote rehabilitation protocols and athlete talent-identification frameworks directly expand access to affordable recovery and preventive care outside Dhaka.",
        "researchQuestions": [
            "How do functional mobility and pain-disability scores compare between clinic-only vs. hybrid home tele-rehabilitation?",
            "What ergonomic risk factors predict musculoskeletal disorders among garment workers, students, or agricultural laborers in Jashore?",
            "Which multidisciplinary physiological and biomechanical metrics best predict youth athletic talent progression?",
        ],
        "sampleTitles": [
            "Effectiveness of Hybrid Video-Guided Tele-Rehabilitation for Chronic Low Back Pain: A Randomized Controlled Trial",
            "Post-Stroke Balance & Quality-of-Life Outcomes Under Caregiver-Assisted Home Exercise Protocols in Rural Jashore",
            "Epidemiology and Ergonomic Determinants of Musculoskeletal Pain Among University Smartphone & Laptop Users",
        ],
        "methodology": "Design an ethically approved randomized controlled trial (RCT), cohort, or validated cross-sectional study using standardized outcome measures (ODI, VAS, Berg Balance Scale, SF-36).",
        "methodSteps": [
            "Register study protocol and secure institutional ethics committee approval.",
            "Calculate statistical power & sample size (G*Power) and recruit participants with clear inclusion/exclusion criteria.",
            "Deliver standardized baseline/post-intervention assessments using validated Bangla/English clinical scales.",
            "Perform intention-to-treat analysis (mixed ANOVA / regression) and report CONSORT/STROBE compliance.",
        ],
        "toolsAndDatasets": ["G*Power", "SPSS / R / Jamovi", "REDCap / KoboToolbox", "Standardized clinical scales (VAS, ODI, SF-36, BBS)"],
        "datasets": ["WHO Global Health Observatory", "Ethically approved anonymized clinical/student cohorts"],
        "expectedOutcomes": [
            "Validated low-cost home rehabilitation pamphlet/video curriculum",
            "CONSORT/STROBE-compliant clinical paper targeting international rehab journals",
            "Practical ergonomics guideline for campus & regional clinics",
        ],
        "starterChecklist": [
            "Submit ethics clearance draft in Month 1 (longest bottleneck)",
            "Confirm permission to use validated scoring questionnaires",
            "Coordinate clinical access with JUST Physiotherapy / Medical Center / local hospitals",
        ],
    },
    {
        "id": "gap-applied-math-nanofluid",
        "title": "AI-Accelerated Numerical Modeling of Hybrid Nanofluid Heat Transfer & Epidemic Dynamics",
        "domain": "Mathematics, Modeling & Statistics",
        "facultyName": "Faculty of Science",
        "level": "B.Sc. / M.Sc. / Ph.D.",
        "studyType": "Computational / Analytical",
        "timeline": "5–10 months",
        "difficulty": "Intermediate–Advanced",
        "deptAbbrs": ["MATH", "ASDS", "PHY", "CSE"],
        "keywords": ["mathematics", "differential", "equation", "fluid", "nanofluid", "convection", "numerical", "heat transfer", "statistics", "bayesian", "epidemiology", "regression", "survival"],
        "labKeywords": ["math", "statistics", "comput", "modeling", "data"],
        "statement": "Classical similarity-solution PDE studies for hybrid nanofluids and compartmental epidemic models are widely published, yet coupling them with Physics-Informed Neural Networks (PINNs), Bayesian uncertainty quantification, and real Bangladesh health/climate data remains largely untapped.",
        "whyMatters": "Adding uncertainty quantification and real-world parameter fitting transforms purely theoretical equations into reliable engineering thermal-design and public-health forecasting tools.",
        "researchQuestions": [
            "How accurately do Physics-Informed Neural Networks recover stiff boundary-layer velocity and temperature profiles compared with bvp4c/RK4?",
            "Which Bayesian hierarchical or survival models best capture district-level dengue outbreak risk and maternal/child health disparities in Bangladesh?",
            "How does global sensitivity analysis identify the most influential nanofluid or epidemiological control parameters?",
        ],
        "sampleTitles": [
            "Physics-Informed Neural Networks vs. Classical Shooting Methods for Magnetized Hybrid Nanofluid Heat Transfer",
            "Spatio-Temporal Bayesian Modeling of Climate-Driven Dengue Outbreaks Across Khulna Division",
            "Survival Analysis and Interpretable ML for Predicting Health-Risk Outcomes in Bangladesh DHS Surveys",
        ],
        "methodology": "Formulate governing PDEs or statistical/epidemiological models, solve with classical numerical/MCMC solvers, validate against modern ML/PINN surrogates, and perform sensitivity analysis.",
        "methodSteps": [
            "Derive dimensionless governing equations or clean DHS/surveillance microdata with missing-value checks.",
            "Implement exact reference solver (MATLAB bvp4c, Stan/PyMC MCMC, or Cox/AFT survival model).",
            "Train surrogate PINN/ML model and quantify error convergence, speed-up, and confidence intervals.",
            "Run Sobol/PRCC sensitivity analysis to rank high-leverage policy or thermal-design parameters.",
        ],
        "toolsAndDatasets": ["MATLAB (bvp4c)", "Python (PyTorch PINNs, PyMC, SciPy)", "R (survival, INLA, brms)", "LaTeX"],
        "datasets": ["Bangladesh Demographic and Health Survey (BDHS)", "DGHS Dengue/Health Bulletins", "Benchmark thermal-fluid literature tables"],
        "expectedOutcomes": [
            "Open-source solver + reproducible statistical/PINN notebooks",
            "High-citation computational mathematics or biostatistics manuscript",
            "Interpretable parameter-sensitivity charts for engineers & policymakers",
        ],
        "starterChecklist": [
            "Verify access to BDHS microdata (free registration at dhsprogram.com) if choosing statistics track",
            "Validate baseline RK4/bvp4c output against one published benchmark table",
            "Decide early between PDE/PINN thermal modeling vs. Bayesian/epidemiology modeling",
        ],
    },
    {
        "id": "gap-english-edtech-pedagogy",
        "title": "AI-Assisted Academic Writing, Assessment Integrity & EFL Pedagogy in Bangladeshi Universities",
        "domain": "English, Linguistics & Education",
        "facultyName": "Faculty of Arts and Social Science",
        "level": "B.A. / M.A.",
        "studyType": "Mixed Methods / Survey",
        "timeline": "4–7 months",
        "difficulty": "Beginner–Intermediate",
        "deptAbbrs": ["ENG", "MGT"],
        "keywords": ["english", "literature", "linguistics", "language", "literary", "teaching", "discourse", "pedagogy", "writing", "education", "efl"],
        "labKeywords": ["language", "english", "multimedia", "computing"],
        "statement": "Universities across Bangladesh are grappling with how generative AI reshapes English-as-a-Foreign-Language (EFL) academic writing, vocabulary acquisition, and plagiarism policy—yet empirical mixed-methods classroom studies from regional public science-and-technology universities remain very rare.",
        "whyMatters": "STEM undergraduates need strong technical English writing and presentation skills to publish globally and win scholarships; evidence-based AI literacy policies beat blanket bans.",
        "researchQuestions": [
            "How do structured AI-assisted feedback cycles compare with traditional peer review in improving STEM undergraduates' academic writing fluency and cohesion?",
            "What rhetorical and discourse patterns distinguish AI-drafted from student-authored research abstracts?",
            "How do faculty and students perceive ethical boundaries of AI editing tools in thesis writing?",
        ],
        "sampleTitles": [
            "Structured Generative-AI Feedback vs. Peer Revision in Developing Academic Writing Among STEM Undergraduates at JUST",
            "Corpus-Based Discourse Analysis of Student-Written vs. AI-Edited Scientific Abstracts",
            "Translanguaging and Digital Multimodal Pedagogies in Regional Public University EFL Classrooms",
        ],
        "methodology": "Combine pre/post writing assessments or corpus-linguistics feature analysis (AntConc/Python) with semi-structured interviews and thematic qualitative coding.",
        "methodSteps": [
            "Obtain departmental permission and participant consent for anonymized student essays/interviews.",
            "Build a small tagged corpus or run a 4–6 week quasi-experimental feedback intervention.",
            "Score writing using validated analytic rubrics (grammar, coherence, lexical diversity, argumentation).",
            "Analyze quantitative score gains (paired t-test/ANCOVA) alongside thematic interview coding (NVivo/manual codebook).",
        ],
        "toolsAndDatasets": ["AntConc (corpus linguistics)", "NVivo / Taguette", "SPSS / Jamovi", "Google Forms / KoboToolbox"],
        "datasets": ["Anonymized student writing corpus (with consent)", "Open EFL learner corpora (e.g., ICLE/BAWE comparisons)"],
        "expectedOutcomes": [
            "Evidence-based AI academic-writing policy guide for departments",
            "Publishable applied-linguistics / TESOL journal article",
            "Practical workshop curriculum for JUST undergraduate thesis writers",
        ],
        "starterChecklist": [
            "Secure ethical consent & anonymization rules before collecting essays",
            "Select validated writing-assessment rubric (e.g., Jacobs et al. ESL profile)",
            "Check recent TESOL / CALL journals for quasi-experimental sample norms",
        ],
    },
    {
        "id": "gap-vet-livestock-onehealth",
        "title": "Climate-Resilient Livestock Health, Zoonotic Surveillance & Feed Efficiency in Jhenaidah–Jashore",
        "domain": "Veterinary Medicine & One Health",
        "facultyName": "Faculty of Veterinary Medicine",
        "level": "DVM / M.Sc. / Ph.D.",
        "studyType": "Field + Wet Lab",
        "timeline": "6–12 months",
        "difficulty": "Intermediate",
        "deptAbbrs": ["MB", "FMB", "GEBT", "EST"],
        "keywords": ["veterinary", "livestock", "poultry", "dairy", "cattle", "goat", "zoonotic", "animal", "vaccine", "parasite", "milk", "feed"],
        "labKeywords": ["microbiology", "biochemistry", "molecular", "animal", "pathology"],
        "statement": "With JUST expanding veterinary and animal sciences at the Jhenaidah campus, integrated field surveillance linking dairy/poultry heat stress, subclinical mastitis, zoonotic parasites, and low-cost herbal feed additives offers major unstudied research opportunities.",
        "whyMatters": "Livestock and poultry underpin rural nutrition and income across southwestern Bangladesh, yet preventable mastitis, parasites, and seasonal outbreaks cause heavy avoidable herd losses.",
        "researchQuestions": [
            "What is the true farm-level prevalence and risk-factor profile of subclinical mastitis and zoonotic bacteria in smallholder dairy farms?",
            "Can locally available herbal/probiotic feed additives reduce antibiotic dependence without sacrificing poultry/ruminant growth?",
            "How strongly do temperature–humidity index (THI) peaks impact milk yield and reproductive fertility across regional farms?",
        ],
        "sampleTitles": [
            "Molecular Prevalence and Antibiogram of Subclinical Mastitis Pathogens in Smallholder Dairy Herds of Jhenaidah–Jashore",
            "Evaluating Phytobiotic Feed Additives as Alternatives to Sub-Therapeutic Antibiotics in Broiler Production",
            "Seasonal Temperature–Humidity Index Stress and Parasite Burden in Black Bengal Goats",
        ],
        "methodology": "Conduct cross-sectional farm epidemiology and California Mastitis Test (CMT)/fecal screening paired with culture/PCR confirmation and herd management questionnaires.",
        "methodSteps": [
            "Design stratified farm sampling plan across Jhenaidah and Jashore dairy/poultry/goat clusters.",
            "Collect milk, fecal, or blood samples following animal-welfare protocols and record farm biosecurity/THI.",
            "Screen via CMT, flotation microscopy, bacterial culture, and targeted PCR/antibiotic susceptibility testing.",
            "Analyze prevalence and odds ratios using multivariable logistic regression in R/SPSS.",
        ],
        "toolsAndDatasets": ["CMT & parasitology microscopy", "PCR / Culture media", "R / SPSS (logistic regression)", "Weather/THI loggers"],
        "datasets": ["Field herd surveillance records", "Bangladesh Meteorological Department THI data", "NCBI livestock pathogen DBs"],
        "expectedOutcomes": [
            "Actionable biosecurity & mastitis-prevention checklist for farmers",
            "Zoonotic AMR risk baseline complementing One Health studies",
            "Publication suited for veterinary medicine & tropical animal health journals",
        ],
        "starterChecklist": [
            "Confirm animal ethics approval & veterinary sampling supervision",
            "Coordinate cold-chain transport from Jhenaidah farms to JUST labs",
            "Test pilot survey on 5 farms before full data collection",
        ],
    },
]


def main() -> None:
    faculty = json.loads((DATA_DIR / "faculty.json").read_text(encoding="utf-8"))
    pubs = json.loads((DATA_DIR / "publications.json").read_text(encoding="utf-8"))
    oa_works = json.loads((DATA_DIR / "openalex-works.json").read_text(encoding="utf-8"))
    projects = json.loads((DATA_DIR / "projects.json").read_text(encoding="utf-8"))
    overview = json.loads((DATA_DIR / "overview.json").read_text(encoding="utf-8"))

    dept_abbr_map = {d["abbr"].upper(): d for d in overview["departments"]}
    labs = projects.get("labs", [])

    # Pre-index publication titles by teacherId
    pub_titles_by_tid: dict[str, str] = {}
    for p in pubs:
        tid = p.get("teacherId")
        if tid:
            pub_titles_by_tid[tid] = pub_titles_by_tid.get(tid, "") + " " + p.get("title", "")

    gaps = []
    for spec in GAP_SPECS:
        kws = [k.lower() for k in spec["keywords"]]
        allowed = {a.upper() for a in spec["deptAbbrs"]}

        # Score real JUST faculty by interests + publications + bio + dept + citation boost
        scored_fac = []
        for f in faculty:
            blob = " ".join([
                " ".join(f.get("researchInterests", [])),
                f.get("bio", ""),
                f.get("qualification", ""),
                pub_titles_by_tid.get(f["id"], "")[:1500],
            ]).lower()
            hits = sum(1 for k in kws if (re.search(rf"\b{re.escape(k)}\b", blob) if len(k) <= 3 else k in blob))
            dept_bonus = 2.5 if f["deptAbbr"].upper() in allowed else 0.0
            if hits > 0 or (dept_bonus and (f.get("journalCount", 0) + f.get("projectCount", 0)) >= 5):
                cit_bonus = min(3.0, (f.get("citations") or 0) / 1500.0)
                score = hits * 3.0 + dept_bonus + cit_bonus + min(3.0, (f.get("journalCount", 0) + f.get("conferenceCount", 0)) / 12.0)
                scored_fac.append((score, hits, f))
        scored_fac.sort(key=lambda x: (x[0], x[2].get("citations") or 0), reverse=True)
        matched_sup = [
            {
                "username": f["username"],
                "name": f["name"],
                "designation": f["designation"],
                "deptAbbr": f["deptAbbr"],
                "deptName": f["deptName"],
                "journalCount": f.get("journalCount", 0),
                "citations": f.get("citations"),
                "hIndex": f.get("hIndex"),
                "studyLeave": bool(f.get("studyLeave")),
                "image": f.get("image", ""),
            }
            for _, _, f in scored_fac[:5]
        ]

        # Match real campus labs
        lkws = [k.lower() for k in spec.get("labKeywords", [])]
        scored_labs = []
        for l in labs:
            lblob = f"{l.get('name', '')} {l.get('description', '')} {l.get('deptName', '')}".lower()
            lhits = sum(1 for lk in lkws if lk in lblob)
            if l.get("deptAbbr", "").upper() in allowed:
                lhits += 1
            if lhits > 0:
                scored_labs.append((lhits, l))
        scored_labs.sort(key=lambda x: x[0], reverse=True)
        matched_labs = [
            {
                "name": l.get("name", ""),
                "deptAbbr": l.get("deptAbbr", ""),
                "location": l.get("location", ""),
            }
            for _, l in scored_labs[:3]
        ]

        # Match real anchor literature (OpenAlex first for citations, then JUST faculty pubs)
        matched_papers = []
        seen_titles = set()
        for w in oa_works:
            wblob = (w["title"] + " " + " ".join(w.get("topics", []))).lower()
            if any(k in wblob for k in kws):
                key = w["title"].lower()[:60]
                if key not in seen_titles:
                    seen_titles.add(key)
                    matched_papers.append({
                        "title": w["title"],
                        "year": w.get("year"),
                        "venue": w.get("venue", ""),
                        "citedBy": w.get("citedBy"),
                        "doi": w.get("doi", ""),
                        "link": f"https://doi.org/{w['doi']}" if w.get("doi") else w.get("oaUrl", ""),
                        "source": "openalex",
                    })
            if len(matched_papers) >= 4:
                break
        if len(matched_papers) < 4:
            for p in pubs:
                pblob = (p["title"] + " " + p.get("venue", "")).lower()
                if any(k in pblob for k in kws):
                    key = p["title"].lower()[:60]
                    if key not in seen_titles:
                        seen_titles.add(key)
                        matched_papers.append({
                            "title": p["title"],
                            "year": p.get("year"),
                            "venue": p.get("venue", ""),
                            "citedBy": None,
                            "doi": p.get("doi", ""),
                            "link": p.get("link", ""),
                            "source": "just",
                        })
                if len(matched_papers) >= 4:
                    break

        gaps.append({
            "id": spec["id"],
            "title": spec["title"],
            "domain": spec["domain"],
            "facultyName": spec["facultyName"],
            "level": spec["level"],
            "studyType": spec["studyType"],
            "timeline": spec["timeline"],
            "difficulty": spec["difficulty"],
            "deptAbbrs": [a for a in spec["deptAbbrs"] if a.upper() in dept_abbr_map] or spec["deptAbbrs"],
            "keywords": spec["keywords"],
            "statement": spec["statement"],
            "whyMatters": spec["whyMatters"],
            "researchQuestions": spec["researchQuestions"],
            "sampleTitles": spec["sampleTitles"],
            "methodology": spec["methodology"],
            "methodSteps": spec["methodSteps"],
            "toolsAndDatasets": spec["toolsAndDatasets"],
            "datasets": spec["datasets"],
            "expectedOutcomes": spec["expectedOutcomes"],
            "starterChecklist": spec["starterChecklist"],
            "supervisors": matched_sup,
            "matchingLabs": matched_labs,
            "relatedPapers": matched_papers,
            "isCurated": True,
        })

    out_path = DATA_DIR / "gaps.json"
    txt = json.dumps(gaps, ensure_ascii=False, separators=(",", ":"))
    assert not re.search(r"[\u0980-\u09FF]", txt), "Bangla script leaked into gaps.json!"
    out_path.write_text(txt, encoding="utf-8")
    print(f"Wrote {len(gaps)} enriched thesis gaps to gaps.json ({out_path.stat().st_size/1024:.1f} KB)")
    for g in gaps:
        print(f"  - {g['title'][:58]:<58} | sup={len(g['supervisors'])} | labs={len(g['matchingLabs'])} | papers={len(g['relatedPapers'])}")


if __name__ == "__main__":
    main()
