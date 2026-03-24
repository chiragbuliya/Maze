document.addEventListener('DOMContentLoaded', () => {
    // --- Elements ---
    const gridEl = document.getElementById('grid');
    const rowsInput = document.getElementById('rows-input');
    const colsInput = document.getElementById('cols-input');
    const generateBtn = document.getElementById('generate-btn');
    const clearGridBtn = document.getElementById('clear-grid-btn');
    const algoSelect = document.getElementById('algo-select');
    const depthContainer = document.getElementById('depth-limit-container');
    const depthInput = document.getElementById('depth-input');
    const runBtn = document.getElementById('run-btn');
    const clearPathBtn = document.getElementById('clear-path-btn');
    const formatRadios = document.querySelectorAll('input[name="mode"]');

    // Results
    const resultsPanel = document.getElementById('results-panel');
    const resAlgo = document.getElementById('res-algo');
    const resStatus = document.getElementById('res-status');
    const resVisited = document.getElementById('res-visited');
    const resLength = document.getElementById('res-length');

    // --- State ---
    let rows = 15;
    let cols = 20;
    let gridData = [];
    let startNode = { r: 1, c: 1 };
    let goalNode = { r: 13, c: 18 };
    let isDrawing = false;
    let drawMode = 'wall';
    let isRunning = false;
    let animSpeed = 20; // ms

    // --- Init ---
    initGrid();

    // --- Evt Listeners ---
    generateBtn.addEventListener('click', () => {
        if (isRunning) return;
        let rVal = parseInt(rowsInput.value) || 15;
        let cVal = parseInt(colsInput.value) || 20;
        rows = Math.max(5, Math.min(40, rVal));
        cols = Math.max(5, Math.min(40, cVal));
        rowsInput.value = rows;
        colsInput.value = cols;
        startNode = { r: 1, c: 1 };
        goalNode = { r: rows - 2, c: cols - 2 };
        if (goalNode.r < 0) goalNode.r = 0;
        if (goalNode.c < 0) goalNode.c = 0;
        initGrid();
    });

    clearGridBtn.addEventListener('click', () => {
        if (isRunning) return;
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                if (gridData[r][c] === 'wall' || gridData[r][c] === 'visited' || gridData[r][c] === 'path') {
                    gridData[r][c] = 'empty';
                }
            }
        }
        renderGrid();
        hideResults();
    });

    clearPathBtn.addEventListener('click', () => {
        if (isRunning) {
            isRunning = false; // allow stopping
            return;
        }
        clearVisualization();
        hideResults();
    });

    algoSelect.addEventListener('change', () => {
        if (algoSelect.value === 'dls') {
            depthContainer.classList.remove('hidden');
        } else {
            depthContainer.classList.add('hidden');
        }
    });

    formatRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            drawMode = e.target.value;
            document.querySelectorAll('.radio-label').forEach(lbl => lbl.classList.remove('active'));
            e.target.parentElement.classList.add('active');
        });
    });

    // Painting handlers
    gridEl.addEventListener('mousedown', (e) => {
        if (isRunning) return;
        isDrawing = true;
        handleCellInteraction(e.target);
        e.preventDefault(); // prevent drag
    });

    gridEl.addEventListener('mouseover', (e) => {
        if (isRunning) return;
        if (isDrawing) {
            handleCellInteraction(e.target);
        }
    });

    document.addEventListener('mouseup', () => {
        isDrawing = false;
    });

    runBtn.addEventListener('click', runAlgorithm);


    // --- Core Funcs ---
    function initGrid() {
        gridData = [];
        for (let r = 0; r < rows; r++) {
            let row = [];
            for (let c = 0; c < cols; c++) {
                if (r === startNode.r && c === startNode.c) row.push('start');
                else if (r === goalNode.r && c === goalNode.c) row.push('goal');
                else row.push('empty');
            }
            gridData.push(row);
        }

        setupDOMGrid();
        renderGrid();
        hideResults();
    }

    function setupDOMGrid() {
        gridEl.innerHTML = '';
        gridEl.style.gridTemplateRows = `repeat(${rows}, 28px)`;
        gridEl.style.gridTemplateColumns = `repeat(${cols}, 28px)`;

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const cell = document.createElement('div');
                cell.classList.add('cell');
                cell.dataset.r = r;
                cell.dataset.c = c;
                cell.id = `cell-${r}-${c}`;
                gridEl.appendChild(cell);
            }
        }
    }

    function renderGrid() {
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const cell = document.getElementById(`cell-${r}-${c}`);
                cell.className = 'cell'; // reset
                if (gridData[r][c] !== 'empty') {
                    cell.classList.add(gridData[r][c]);
                }
            }
        }
    }

    function updateCellVisual(r, c, type) {
        if (r === startNode.r && c === startNode.c) return;
        if (r === goalNode.r && c === goalNode.c) return;
        const cell = document.getElementById(`cell-${r}-${c}`);
        cell.className = 'cell'; // remove others
        cell.classList.add(type);
    }

    function handleCellInteraction(target) {
        if (!target.classList.contains('cell')) return;

        const r = parseInt(target.dataset.r);
        const c = parseInt(target.dataset.c);

        if (r === startNode.r && c === startNode.c && drawMode !== 'start') return;
        if (r === goalNode.r && c === goalNode.c && drawMode !== 'goal') return;

        if (drawMode === 'wall') {
            if (gridData[r][c] !== 'start' && gridData[r][c] !== 'goal') {
                gridData[r][c] = gridData[r][c] === 'wall' ? 'empty' : 'wall';
                renderGrid();
            }
        } else if (drawMode === 'start') {
            gridData[startNode.r][startNode.c] = 'empty';
            startNode = { r, c };
            gridData[startNode.r][startNode.c] = 'start';
            renderGrid();
        } else if (drawMode === 'goal') {
            gridData[goalNode.r][goalNode.c] = 'empty';
            goalNode = { r, c };
            gridData[goalNode.r][goalNode.c] = 'goal';
            renderGrid();
        }
    }

    function clearVisualization() {
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                if (gridData[r][c] === 'visited' || gridData[r][c] === 'path') {
                    gridData[r][c] = 'empty';
                }
            }
        }
        renderGrid();
    }

    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    async function runAlgorithm() {
        if (isRunning) return;

        clearVisualization();
        hideResults();

        isRunning = true;
        setControlsDisabled(true);

        const algo = algoSelect.value;
        const result = { success: false, path: [], visitedCount: 0 };

        if (algo === 'bfs') {
            await bfs(result);
        } else if (algo === 'dfs') {
            await dfs(result);
        } else if (algo === 'dls') {
            const limit = parseInt(depthInput.value) || 20;
            await dls(result, limit);
        }

        if (!isRunning) {
            // means user stopped
            setControlsDisabled(false);
            return;
        }

        if (result.success && result.path.length > 0) {
            await drawPath(result.path);
        }

        showResults(algo, result);

        isRunning = false;
        setControlsDisabled(false);
    }

    const getNeighbors = (r, c) => {
        const neighbors = [];
        const dr = [-1, 0, 1, 0];
        const dc = [0, 1, 0, -1];
        for (let i = 0; i < 4; i++) {
            const nr = r + dr[i];
            const nc = c + dc[i];
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && gridData[nr][nc] !== 'wall') {
                neighbors.push({ r: nr, c: nc });
            }
        }
        return neighbors;
    };


    // --- Algorithms ---

    async function bfs(result) {
        const queue = [{ r: startNode.r, c: startNode.c, path: [] }];
        const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
        visited[startNode.r][startNode.c] = true;

        while (queue.length > 0) {
            if (!isRunning) return;
            const { r, c, path } = queue.shift();

            if (r === goalNode.r && c === goalNode.c) {
                result.success = true;
                result.path = path;
                return;
            }

            if (!(r === startNode.r && c === startNode.c)) {
                gridData[r][c] = 'visited';
                updateCellVisual(r, c, 'visited');
                result.visitedCount++;
                await sleep(animSpeed);
            }

            const neighbors = getNeighbors(r, c);
            for (const n of neighbors) {
                if (!visited[n.r][n.c]) {
                    visited[n.r][n.c] = true;
                    if (!(n.r === goalNode.r && n.c === goalNode.c)) {
                        updateCellVisual(n.r, n.c, 'visited-search');
                    }
                    queue.push({ r: n.r, c: n.c, path: [...path, { r: n.r, c: n.c }] });
                }
            }
        }
    }

    async function dfs(result) {
        const stack = [{ r: startNode.r, c: startNode.c, path: [] }];
        const visited = Array.from({ length: rows }, () => Array(cols).fill(false));

        while (stack.length > 0) {
            if (!isRunning) return;
            const { r, c, path } = stack.pop();

            if (r === goalNode.r && c === goalNode.c) {
                result.success = true;
                result.path = path;
                return;
            }

            if (!visited[r][c]) {
                visited[r][c] = true;

                if (!(r === startNode.r && c === startNode.c)) {
                    gridData[r][c] = 'visited';
                    updateCellVisual(r, c, 'visited');
                    result.visitedCount++;
                    await sleep(animSpeed);
                }

                const neighbors = getNeighbors(r, c);
                // reverse so we search logically (e.g. top first if pushed last, etc)
                for (let i = neighbors.length - 1; i >= 0; i--) {
                    const n = neighbors[i];
                    if (!visited[n.r][n.c]) {
                        if (!(n.r === goalNode.r && n.c === goalNode.c)) {
                            updateCellVisual(n.r, n.c, 'visited-search');
                        }
                        stack.push({ r: n.r, c: n.c, path: [...path, { r: n.r, c: n.c }] });
                    }
                }
            }
        }
    }

    async function dls(result, limit) {
        const visitedInfo = Array.from({ length: rows }, () => Array(cols).fill(Infinity));

        async function dlsRecursive(r, c, path, depth) {
            if (!isRunning) return false;

            if (r === goalNode.r && c === goalNode.c) {
                result.success = true;
                result.path = path;
                return true;
            }

            if (depth >= limit) return false;

            if (depth >= visitedInfo[r][c]) return false;
            visitedInfo[r][c] = depth;

            if (!(r === startNode.r && c === startNode.c)) {
                gridData[r][c] = 'visited';
                updateCellVisual(r, c, 'visited');
                result.visitedCount++;
                await sleep(animSpeed);
            }

            const neighbors = getNeighbors(r, c);
            for (const n of neighbors) {
                if (!(n.r === goalNode.r && n.c === goalNode.c)) {
                    updateCellVisual(n.r, n.c, 'visited-search');
                }
                const found = await dlsRecursive(n.r, n.c, [...path, { r: n.r, c: n.c }], depth + 1);
                if (found) return true;
            }
            return false;
        }

        await dlsRecursive(startNode.r, startNode.c, [], 0);
    }

    async function drawPath(path) {
        const p = path.slice(0, path.length - 1); // exclude starting pos actually we didnt add it, we added neighbors. path[0] is first step.
        for (const loc of p) {
            gridData[loc.r][loc.c] = 'path';
            updateCellVisual(loc.r, loc.c, 'path');
            await sleep(40);
        }
    }

    // --- UI Helpers ---
    function setControlsDisabled(disabled) {
        // We let users stop the algorithm by clicking clear path
        generateBtn.disabled = disabled;
        runBtn.disabled = disabled;
        runBtn.innerHTML = disabled ? '⏳ Running...' : '🚀 Run Algorithm';
        clearGridBtn.disabled = disabled;
    }

    function showResults(algo, result) {
        resultsPanel.classList.remove('hidden');

        const algoNames = {
            'bfs': 'Breadth First Search',
            'dfs': 'Depth First Search',
            'dls': 'Depth Limited Search (Limit: ' + depthInput.value + ')'
        };

        resAlgo.textContent = algoNames[algo];

        if (result.success) {
            resStatus.textContent = "Path Found ✅";
            resStatus.style.color = "#48BB78";
        } else {
            resStatus.textContent = "No Path Found ❌";
            resStatus.style.color = "#F56565";
        }

        resVisited.textContent = result.visitedCount;
        resLength.textContent = result.success ? result.path.length : '-';
    }

    function hideResults() {
        resultsPanel.classList.add('hidden');
    }

});
