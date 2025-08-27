document.addEventListener('DOMContentLoaded', () => {

    // --- BASE DATA ---
    // This object has been updated with more accurate, standard attenuation data points,
    // including the correction for 1000 MHz RG-11 loss.
    const BASE_CABLE_LOSS_DATA = {
        5:    { "RG-6": 0.58, "RG-11": 0.38 },
        55:   { "RG-6": 1.60, "RG-11": 0.96 },
        150:  { "RG-6": 2.85, "RG-11": 1.75 },
        200:  { "RG-6": 3.05, "RG-11": 1.90 },
        250:  { "RG-6": 3.30, "RG-11": 2.05 },
        300:  { "RG-6": 3.55, "RG-11": 2.25 },
        350:  { "RG-6": 3.85, "RG-11": 2.42 },
        400:  { "RG-6": 4.15, "RG-11": 2.60 },
        450:  { "RG-6": 4.40, "RG-11": 2.75 },
        500:  { "RG-6": 4.66, "RG-11": 2.90 },
        550:  { "RG-6": 4.90, "RG-11": 3.04 },
        600:  { "RG-6": 5.10, "RG-11": 3.18 },
        750:  { "RG-6": 5.65, "RG-11": 3.65 },
        865:  { "RG-6": 6.10, "RG-11": 3.98 },
        1000: { "RG-6": 6.55, "RG-11": 4.35 }
    };

    // This data structure is ready for your custom "Traditional" vs "New" splitter values.
    const SPLITTER_LOSS_DB = {
        "Traditional": {
            "2-Way": [3.5],
            "3-Way (U)": [3.5, 7.0],
                          "3-Way (B)": [5.5],
                          "4-Way": [7.0],
                          "8-Way": [11.0]
        },
        "New": {
            // NOTE: Using different values for demonstration. Update these with your actual "New" values.
            "2-Way": [4.0],
            "3-Way (U)": [4.0, 8.0],
                          "3-Way (B)": [6.0],
                          "4-Way": [8.0],
                          "8-Way": [12.0]
        }
    };

    const SPLITTER_TYPES = Object.keys(SPLITTER_LOSS_DB["Traditional"]);
    const SPLITTER_TIERS = Object.keys(SPLITTER_LOSS_DB);

    const generateFullLossData = () => {
        const fullData = {};
        const knownFreqs = Object.keys(BASE_CABLE_LOSS_DATA).map(Number);
        for (let freq = 5; freq <= 1000; freq += 5) {
            if (BASE_CABLE_LOSS_DATA[freq]) {
                fullData[freq] = BASE_CABLE_LOSS_DATA[freq];
            } else {
                let lowerFreq = knownFreqs.filter(f => f < freq).pop();
                let upperFreq = knownFreqs.filter(f => f > freq).shift();
                const f1 = lowerFreq, f2 = upperFreq;
                const rg6_1 = BASE_CABLE_LOSS_DATA[f1]["RG-6"], rg6_2 = BASE_CABLE_LOSS_DATA[f2]["RG-6"];
                const rg11_1 = BASE_CABLE_LOSS_DATA[f1]["RG-11"], rg11_2 = BASE_CABLE_LOSS_DATA[f2]["RG-11"];
                const rg6_interp = rg6_1 + (freq - f1) * (rg6_2 - rg6_1) / (f2 - f1);
                const rg11_interp = rg11_1 + (freq - f1) * (rg11_2 - rg11_1) / (f2 - f1);
                fullData[freq] = { "RG-6": rg6_interp, "RG-11": rg11_interp };
            }
        }
        return fullData;
    };
    const FULL_CABLE_LOSS_DATA = generateFullLossData();

    // --- DOM ELEMENTS ---
    const dom = {
        tapRxVal: document.getElementById('tap-rx-val'),
                          tapTxVal: document.getElementById('tap-tx-val'),
                          cableLenVal: document.getElementById('cable-len-val'),
                          freqVal: document.getElementById('freq-val'),
                          splitterTypeVal: document.getElementById('splitter-type-val'),
                          splitterLossDetails: document.getElementById('splitter-loss-details'),
                          chartTableBody: document.querySelector('#loss-chart-table tbody'),
                          userCableType: document.getElementById('user-cable-type'),
                          userRxLoss: document.getElementById('user-rx-loss'),
                          userGbRx: document.getElementById('user-gb-rx'),
                          userGbTx: document.getElementById('user-gb-tx'),
                          cpePort2: document.getElementById('cpe-port-2'),
                          userCpeRx: document.getElementById('user-cpe-rx'),
                          userCpeTx: document.getElementById('user-cpe-tx'),
                          userCpeRx2: document.getElementById('user-cpe-rx2'),
                          userCpeTx2: document.getElementById('user-cpe-tx2'),
                          generateAllBtn: document.getElementById('generate-all-btn'),
                          generateRxBtn: document.getElementById('generate-rx-btn'),
                          generateTxBtn: document.getElementById('generate-tx-btn'),
                          generateLengthBtn: document.getElementById('generate-length-btn'),
                          generateFreqBtn: document.getElementById('generate-freq-btn'),
                          splitterTierSelect: document.getElementById('splitter-tier-select'),
                          splitterTypeSelect: document.getElementById('splitter-type-select'),
                          checkMathBtn: document.getElementById('check-math-btn'),
                          resultsText: document.getElementById('results-text'),
                          results: document.getElementById('results'),
    };

    let currentScenario = {};

    const getRandom = (min, max, decimals = 1) => parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
    const getRandomElement = (arr) => arr[Math.floor(Math.random() * arr.length)];

    // --- GENERATION FUNCTIONS ---
    const generateTapRx = () => { currentScenario.tapRx = getRandom(-10, 12); updateUI(); };
    const generateTapTx = () => { currentScenario.tapTx = getRandom(21, 54); updateUI(); };
    const generateCableLength = () => { currentScenario.cableLength = getRandom(10, 400, 0); updateUI(); };
    const generateFrequency = () => { currentScenario.frequency = 5 * (Math.floor(Math.random() * 199) + 1); updateUI(); };
    const generateSplitter = (type = 'random', tier = 'random') => {
        currentScenario.splitterTier = (tier === 'random') ? getRandomElement(SPLITTER_TIERS) : tier;

        let selectedType = (type === 'random') ? getRandomElement(SPLITTER_TYPES) : type;
        if (selectedType === 'random') {
            selectedType = getRandomElement(SPLITTER_TYPES);
        }
        currentScenario.splitterType = selectedType;
        updateUI();
    };

    // --- HIGH-LEVEL FUNCTIONS ---
    const generateFullScenario = () => {
        generateTapRx(); generateTapTx(); generateCableLength();
        generateFrequency(); generateSplitter('random', 'random'); clearInputsAndResults();
    };

    const populateLossChart = () => {
        let chartHTML = '';
        for (const freq in FULL_CABLE_LOSS_DATA) {
            chartHTML += `<tr><td>${freq}</td><td>${FULL_CABLE_LOSS_DATA[freq]["RG-6"].toFixed(2)}</td><td>${FULL_CABLE_LOSS_DATA[freq]["RG-11"].toFixed(2)}</td></tr>`;
        }
        dom.chartTableBody.innerHTML = chartHTML;
    };

    const updateUI = () => {
        dom.tapRxVal.textContent = currentScenario.tapRx ?? '0';
        dom.tapTxVal.textContent = currentScenario.tapTx ?? '0';
        dom.cableLenVal.textContent = currentScenario.cableLength ?? '0';
        dom.freqVal.textContent = currentScenario.frequency ?? '0';

        if (currentScenario.splitterTier && currentScenario.splitterType) {
            dom.splitterTypeVal.textContent = `${currentScenario.splitterTier} ${currentScenario.splitterType}`;
            dom.splitterTierSelect.value = currentScenario.splitterTier;
            dom.splitterTypeSelect.value = currentScenario.splitterType;

            const losses = SPLITTER_LOSS_DB[currentScenario.splitterTier][currentScenario.splitterType];
            let lossHTML = '';
            losses.forEach((loss, index) => {
                lossHTML += `<p class="loss-item">Port ${index + 1} Loss: <span class="value-display">${loss.toFixed(1)} dB</span></p>`;
            });
            dom.splitterLossDetails.innerHTML = lossHTML;
            dom.cpePort2.classList.toggle('hidden', losses.length <= 1);
        }
    };

    const clearInputsAndResults = () => {
        const inputs = document.querySelectorAll('input[type="number"], #user-cable-type');
        inputs.forEach(input => { input.value = ''; });
        dom.results.className = 'results';
        dom.resultsText.textContent = 'Results will be shown here.';
    };

    const calculateCorrectAnswers = () => {
        if (!currentScenario.cableLength || !currentScenario.splitterTier) return null;
        const correctCableType = currentScenario.cableLength < 150 ? "RG-6" : "RG-11";
        const lossPer100Ft = FULL_CABLE_LOSS_DATA[currentScenario.frequency][correctCableType];
        const cableRxLoss = (currentScenario.cableLength / 100) * lossPer100Ft;
        const groundBlockRx = currentScenario.tapRx - cableRxLoss;
        const upstreamCableGainFactor = correctCableType === 'RG-6' ? 1.0 : 0.5;
        const cableTxGain = (currentScenario.cableLength / 100) * upstreamCableGainFactor;
        const groundBlockTx = currentScenario.tapTx + cableTxGain;
        const splitterLosses = SPLITTER_LOSS_DB[currentScenario.splitterTier][currentScenario.splitterType];
        const cpeRx = splitterLosses.map(loss => groundBlockRx - loss);
        const cpeTx = splitterLosses.map(loss => groundBlockTx + loss);
        return { correctCableType, cableRxLoss, groundBlockRx, groundBlockTx, splitterLosses, cpeRx, cpeTx };
    };

    const checkMath = () => {
        const correct = calculateCorrectAnswers();
        if (!correct) {
            displayError("Please generate a scenario first.");
            return;
        }

        let requiredInputs = [ dom.userCableType, dom.userRxLoss, dom.userGbRx, dom.userGbTx, dom.userCpeRx, dom.userCpeTx ];
        if (correct.splitterLosses.length > 1) {
            requiredInputs.push(dom.userCpeRx2, dom.userCpeTx2);
        }

        for (const input of requiredInputs) {
            if (input.value.trim() === '') {
                displayError("Please complete all input fields before checking your math.");
                return;
            }
        }

        const tolerance = 0.15;
        const user = {
            cableType: dom.userCableType.value, rxLoss: parseFloat(dom.userRxLoss.value),
                          gbRx: parseFloat(dom.userGbRx.value), gbTx: parseFloat(dom.userGbTx.value),
                          cpeRx1: parseFloat(dom.userCpeRx.value), cpeTx1: parseFloat(dom.userCpeTx.value),
                          cpeRx2: parseFloat(dom.userCpeRx2.value), cpeTx2: parseFloat(dom.userCpeTx2.value),
        };

        if (user.cableType !== correct.correctCableType) {
            displayError("Your Cable Type choice is incorrect for the given drop length.");
            return;
        }
        if (Math.abs(user.rxLoss - correct.cableRxLoss) > tolerance) {
            displayError("Your calculated Rx Cable Loss is incorrect. Please check the chart and your math.");
            return;
        }
        if (Math.abs(user.gbRx - correct.groundBlockRx) > tolerance) {
            displayError("Your Ground Block Rx value is incorrect. Check your cable loss subtraction.");
            return;
        }
        if (Math.abs(user.gbTx - correct.groundBlockTx) > tolerance) {
            displayError("Your Ground Block Tx value is incorrect. Check the upstream attenuation rule.");
            return;
        }
        if (Math.abs(user.cpeRx1 - correct.cpeRx[0]) > tolerance) {
            displayError("Your CPE Rx (Port 1) value is incorrect. Check your splitter loss subtraction.");
            return;
        }
        if (Math.abs(user.cpeTx1 - correct.cpeTx[0]) > tolerance) {
            displayError("Your CPE Tx (Port 1) value is incorrect. Check your splitter loss addition.");
            return;
        }
        if (correct.splitterLosses.length > 1) {
            if (Math.abs(user.cpeRx2 - correct.cpeRx[1]) > tolerance) {
                displayError("Your CPE Rx (Port 2) value is incorrect. Check your splitter loss subtraction for the second port.");
                return;
            }
            if (Math.abs(user.cpeTx2 - correct.cpeTx[1]) > tolerance) {
                displayError("Your CPE Tx (Port 2) value is incorrect. Check your splitter loss addition for the second port.");
                return;
            }
        }
        displaySuccess(correct);
    };

    const displayError = (message) => {
        dom.results.className = 'results error';
        dom.resultsText.textContent = message;
    };

    const displaySuccess = (correct) => {
        dom.results.className = 'results success';
        let resultsHTML = `🎉 Correct! Great job! All values are within tolerance.`;
        resultsHTML += `<br><small>Port 1 (Rx/Tx): ${correct.cpeRx[0].toFixed(2)} / ${correct.cpeTx[0].toFixed(2)}</small>`;
        if (correct.cpeRx.length > 1) {
            resultsHTML += `<br><small>Port 2 (Rx/Tx): ${correct.cpeRx[1].toFixed(2)} / ${correct.cpeTx[1].toFixed(2)}</small>`;
        }
        dom.resultsText.innerHTML = resultsHTML;
    };

    // --- EVENT LISTENERS & INITIALIZATION---
    dom.generateAllBtn.addEventListener('click', generateFullScenario);
    dom.checkMathBtn.addEventListener('click', checkMath);
    dom.generateRxBtn.addEventListener('click', generateTapRx);
    dom.generateTxBtn.addEventListener('click', generateTapTx);
    dom.generateLengthBtn.addEventListener('click', generateCableLength);
    dom.generateFreqBtn.addEventListener('click', generateFrequency);
    dom.splitterTierSelect.addEventListener('change', (e) => {
        generateSplitter(currentScenario.splitterType, e.target.value);
    });
    dom.splitterTypeSelect.addEventListener('change', (e) => {
        generateSplitter(e.target.value, currentScenario.splitterTier);
    });

    populateLossChart();
    generateFullScenario();
});
