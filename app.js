(() => {
	const qs = s => document.querySelector(s);
	const qsa = s => Array.from(document.querySelectorAll(s));

	// Theme & fullscreen
	const themeBtn = qs('#themeBtn');
	const fsBtn = qs('#fsBtn');
	const root = document.documentElement;
	
	// Theme handling - moved to top and fixed
	const currentTheme = localStorage.getItem('theme') || 'light';
	function setTheme(theme) {
		root.setAttribute('data-theme', theme);
		themeBtn.textContent = theme === 'dark' ? '🌞 Világos mód' : '🌙 Sötét mód';
		localStorage.setItem('theme', theme);
	}
	
	// Initialize theme
	setTheme(currentTheme);
	
	// Theme toggle
	themeBtn.addEventListener('click', () => {
		const newTheme = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
		setTheme(newTheme);
	});

	// Update fullscreen button text based on state
	function updateFsButtonText() {
	    fsBtn.textContent = document.fullscreenElement 
	        ? '🔽 Teljes képernyő levétele' 
	        : '🖥 Teljes képernyő';
	}

	// Initial fullscreen button text
	updateFsButtonText();

	fsBtn.addEventListener('click', async () => {
	    if (currentDevice === 'phone') return;
	    
	    if (!document.fullscreenElement) {
	        await document.documentElement.requestFullscreen().catch(()=>{});
	    } else {
	        await document.exitFullscreen().catch(()=>{});
	    }
	});

	// Listen for fullscreen changes
	document.addEventListener('fullscreenchange', updateFsButtonText);

	// Tabs
	qsa('.tab').forEach(btn => {
		btn.addEventListener('click', () => {
			qsa('.tab').forEach(b=>b.classList.remove('active'));
			btn.classList.add('active');
			const tab = btn.dataset.tab;
			qsa('.panel').forEach(p=>p.classList.toggle('active', p.id===tab));
		});
	});

	// Digital clock + date
	const digital = qs('#digitalClock');
	const dateLabel = qs('#dateLabel');
	function updateDateTime(){
		const now = new Date();
		const time = now.toLocaleTimeString('hu-HU', {hour12:false}) + '.' + String(now.getMilliseconds()).padStart(3,'0');
		digital.textContent = time;
		const dayName = now.toLocaleDateString('hu-HU', {weekday:'long'});
		const monthName = now.toLocaleDateString('hu-HU', {month:'long'});
		dateLabel.textContent = `${dayName.charAt(0).toUpperCase()+dayName.slice(1)}, ${now.getFullYear()}. ${monthName} ${now.getDate()}.`;
		requestAnimationFrame(updateDateTime);
	}
	requestAnimationFrame(updateDateTime);

	// Analog/Digital toggle
	const toggleClockMode = qs('#toggleClockMode');
	const timeLabel = qs('#timeLabel');
	const analogCanvas = qs('#analogCanvas');
	let showDigital = true;
	let analogCtx = null; // init later in initAll

	function resizeAnalog() {
	    if (!analogCanvas) return;
	    const parent = analogCanvas.parentElement;
	    const parentWidth = parent.clientWidth;
	    // ha a parent magassága "auto" vagy 0, használjuk a viewport magasságát
	    let parentHeight = parent.clientHeight;
	    if (!parentHeight || parentHeight < 10) {
	        parentHeight = Math.round(window.innerHeight * 0.6);
	    }
	    const cssSize = Math.min(parentWidth, parentHeight);
	    const dpr = window.devicePixelRatio || 1;
	    analogCanvas.style.width = cssSize + 'px';
	    analogCanvas.style.height = cssSize + 'px';
	    analogCanvas.width = Math.round(cssSize * dpr);
	    analogCanvas.height = Math.round(cssSize * dpr);
	    if (analogCtx && analogCtx.setTransform) {
	        analogCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
	    }
	}

	function drawAnalog(now) {
	    if (!analogCtx) return;
	    const size = analogCanvas.clientWidth;
	    analogCtx.clearRect(0, 0, size, size);
	    const center = size / 2;
	    const radius = size * 0.45;

	    // Draw clock face
	    analogCtx.beginPath();
	    analogCtx.arc(center, center, radius, 0, Math.PI * 2);
	    analogCtx.strokeStyle = getComputedStyle(root).getPropertyValue('--fg').trim() || '#000';
	    analogCtx.lineWidth = 2;
	    analogCtx.stroke();

	    // Hour markers
	    for (let i = 0; i < 12; i++) {
	        const angle = (i * Math.PI / 6) - Math.PI / 2;
	        const x1 = center + (radius - 10) * Math.cos(angle);
	        const y1 = center + (radius - 10) * Math.sin(angle);
	        const x2 = center + radius * Math.cos(angle);
	        const y2 = center + radius * Math.sin(angle);
	        analogCtx.beginPath();
	        analogCtx.moveTo(x1, y1);
	        analogCtx.lineTo(x2, y2);
	        analogCtx.stroke();
	    }

	    // Hands
	    const hours = now.getHours() % 12;
	    const minutes = now.getMinutes();
	    const seconds = now.getSeconds();

	    const hourAngle = (hours + minutes / 60) * Math.PI / 6 - Math.PI / 2;
	    const minuteAngle = minutes * Math.PI / 30 - Math.PI / 2;
	    const secondAngle = seconds * Math.PI / 30 - Math.PI / 2;

	    drawHand(hourAngle, radius * 0.5, 6, getComputedStyle(root).getPropertyValue('--fg').trim());
	    drawHand(minuteAngle, radius * 0.7, 4, getComputedStyle(root).getPropertyValue('--fg').trim());
	    drawHand(secondAngle, radius * 0.8, 2, 'red');

	    function drawHand(angle, length, width, color) {
	        analogCtx.beginPath();
	        analogCtx.lineWidth = width;
	        analogCtx.strokeStyle = color;
	        analogCtx.moveTo(center, center);
	        analogCtx.lineTo(center + length * Math.cos(angle), center + length * Math.sin(angle));
	        analogCtx.stroke();
	    }
	}

	function updateClockVisual() {
		const now = new Date();
		if (showDigital) {
			timeLabel.textContent = now.toLocaleTimeString('hu-HU', {hour12:false});
		} else {
			drawAnalog(now);
		}
		requestAnimationFrame(updateClockVisual);
	}

	toggleClockMode.addEventListener('click', () => {
		showDigital = !showDigital;
		if (showDigital) {
			analogCanvas.style.display = 'none';
			timeLabel.style.display = 'block';
			toggleClockMode.textContent = '🕰 Mutatós óra';
		} else {
			timeLabel.style.display = 'none';
			analogCanvas.style.display = 'block';
			toggleClockMode.textContent = '⌨ Digitális óra';
			// ensure canvas sized and drawn immediately
			resizeAnalog();
			drawAnalog(new Date());
		}
	});

	// WebAudio beep helper
	const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
	function beep(freq=1000, duration=150){
		const o = audioCtx.createOscillator();
		const g = audioCtx.createGain();
		o.type = 'sine';
		o.frequency.value = freq;
		o.connect(g);
		g.connect(audioCtx.destination);
		g.gain.value = 0.0001;
		const now = audioCtx.currentTime;
		g.gain.exponentialRampToValueAtTime(0.2, now + 0.01);
		o.start(now);
		g.gain.exponentialRampToValueAtTime(0.0001, now + duration/1000);
		o.stop(now + duration/1000 + 0.02);
	}

	// Stopwatch
	let swRunning = false;
	let swStart = 0;
	let swElapsed = 0;
	let swRAF = null;
	const swTimeEl = qs('#swTime');
	const swStartBtn = qs('#swStart');
	const swLapBtn = qs('#swLap');
	const swResetBtn = qs('#swReset');
	const lapList = qs('#lapList');
	let lapNum = 1;

	function formatStopwatch(ms){
		const total = Math.floor(ms);
		const hours = Math.floor(total/3600000);
		const minutes = Math.floor((total%3600000)/60000);
		const seconds = Math.floor((total%60000)/1000);
		const hundredths = Math.floor((total%1000)/10);
		return `${String(hours).padStart(2,'0')}:${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}.${String(hundredths).padStart(2,'0')}`;
	}
	function swTick(){
		const now = performance.now();
		const ms = swElapsed + (now - swStart);
		swTimeEl.textContent = formatStopwatch(ms);
		swRAF = requestAnimationFrame(swTick);
	}
	swStartBtn.addEventListener('click', () => {
		if (swRunning){
			// pause
			swRunning = false;
			swElapsed += performance.now() - swStart;
			swStartBtn.textContent = '▶ Start';
			swLapBtn.disabled = true;
			if (swRAF) cancelAnimationFrame(swRAF);
		} else {
			swRunning = true;
			swStart = performance.now();
			swStartBtn.textContent = '⏸ Stop';
			swLapBtn.disabled = false;
			swTick();
		}
	});
	swLapBtn.addEventListener('click', () => {
		if (!swRunning) return;
		const now = performance.now();
		const ms = swElapsed + (now - swStart);
		const li = document.createElement('li');
		li.textContent = `Kör ${String(lapNum).padStart(2,'0')}: ${formatStopwatch(ms)}`;
		lapList.appendChild(li);
		lapList.scrollTop = lapList.scrollHeight;
		lapNum++;
	});
	swResetBtn.addEventListener('click', () => {
		swRunning = false;
		if (swRAF) cancelAnimationFrame(swRAF);
		swStart = 0; swElapsed = 0; lapNum = 1;
		swTimeEl.textContent = '00:00:00.00';
		lapList.innerHTML = '';
		swStartBtn.textContent = '▶ Start';
		swLapBtn.disabled = true;
	});

	// Timer
	let timerInterval = null;
	let timerRemaining = 0;
	const timerTime = qs('#timerTime');
	const timerMsg = qs('#timerMsg');
	const tHour = qs('#tHour'), tMin = qs('#tMin'), tSec = qs('#tSec');
	const tStart = qs('#tStart'), tReset = qs('#tReset');

	function formatHMS(sec){
		const h = Math.floor(sec/3600);
		const m = Math.floor((sec%3600)/60);
		const s = Math.floor(sec%60);
		return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
	}
	tStart.addEventListener('click', () => {
		if (!timerInterval){
			const h = Math.max(0, parseInt(tHour.value||0));
			const m = Math.max(0, parseInt(tMin.value||0));
			const s = Math.max(0, parseInt(tSec.value||0));
			timerRemaining = h*3600 + m*60 + s;
			if (timerRemaining <= 0){
				timerMsg.textContent = 'Idő lejárt!';
				beep(1000, 300);
				return;
			}
			timerMsg.textContent = '';
			timerTime.textContent = formatHMS(timerRemaining);
			tStart.textContent = '⏸ Stop';
			timerInterval = setInterval(()=>{
				timerRemaining--;
				timerTime.textContent = formatHMS(timerRemaining);
				if (timerRemaining <= 0){
					clearInterval(timerInterval);
					timerInterval = null;
					timerMsg.textContent = 'Idő lejárt!';
					timerTime.textContent = '00:00:00';
					// beep sequence
					let i = 0;
					const bseq = () => {
						if (i < 3) {
							beep(1200, 300);
							i++;
							setTimeout(bseq, 500);
						}
					};
					bseq();
					tStart.textContent = '▶ Start';
				}
			},1000);
		} else {
			// pause
			clearInterval(timerInterval);
			timerInterval = null;
			tStart.textContent = '▶ Start';
		}
	});
	tReset.addEventListener('click', () => {
		if (timerInterval) clearInterval(timerInterval);
		timerInterval = null;
		timerRemaining = 0;
		timerTime.textContent = '00:00:00';
		timerMsg.textContent = '';
		tStart.textContent = '▶ Start';
		tHour.value = tMin.value = tSec.value = 0;
	});

	// Alarms
	let alarms = []; // {time:'HH:MM:SS', active:true}
	const alarmListEl = qs('#alarmList');
	const aHour = qs('#aHour'), aMin = qs('#aMin'), aSec = qs('#aSec');
	const aAdd = qs('#aAdd'), aToggle = qs('#aToggle'), aDelete = qs('#aDelete'), aStop = qs('#aStop');
	const alarmMsg = qs('#alarmMsg');
	let selectedAlarmIndex = null;
	let isRinging = false;
	let ringTimer = null;

	function renderAlarms(){
		alarmListEl.innerHTML = '';
		alarms.forEach((a, idx) => {
			const li = document.createElement('li');
			li.textContent = `${a.time} (${a.active ? '🔔 Aktív' : '🔕 Inaktív'})`;
			li.tabIndex = 0;
			li.addEventListener('click', ()=> {
				selectedAlarmIndex = idx;
				updateAlarmControls();
				Array.from(alarmListEl.children).forEach((n,i)=> n.classList.toggle('selected', i===idx));
			});
			alarmListEl.appendChild(li);
		});
	}

	function updateAlarmControls(){
		if (selectedAlarmIndex === null){ aToggle.disabled = true; aDelete.disabled = true; return; }
		aToggle.disabled = false; aDelete.disabled = false;
		aToggle.textContent = '✅ Aktivál / ❌ Inaktivál';
	}

	aAdd.addEventListener('click', () => {
		const h = parseInt(aHour.value||0); const m = parseInt(aMin.value||0); const s = parseInt(aSec.value||0);
		if (Number.isNaN(h) || Number.isNaN(m) || Number.isNaN(s)) { alarmMsg.textContent = 'Érvénytelen időformátum!'; return; }
		if (!(h>=0 && h<=23 && m>=0 && m<=59 && s>=0 && s<=59)) { alarmMsg.textContent = 'Érvénytelen idő tartomány!'; return; }
		const t = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
		if (alarms.some(x=>x.time===t)){ alarmMsg.textContent = 'Ez az ébresztő már be van állítva.'; return; }
		alarms.push({time:t, active:true});
		alarms.sort((a,b)=> a.time.localeCompare(b.time));
		alarmMsg.textContent = '';
		renderAlarms();
	});

	aToggle.addEventListener('click', () => {
		if (selectedAlarmIndex===null) return;
		alarms[selectedAlarmIndex].active = !alarms[selectedAlarmIndex].active;
		renderAlarms();
		updateAlarmControls();
	});

	aDelete.addEventListener('click', ()=> {
		if (selectedAlarmIndex===null) return;
		alarms.splice(selectedAlarmIndex,1);
		selectedAlarmIndex = null;
		renderAlarms();
		updateAlarmControls();
	});

	aStop.addEventListener('click', ()=> stopRinging());

	// click to select behavior initial
	alarmListEl.addEventListener('click', e => {
		const idx = Array.from(alarmListEl.children).indexOf(e.target.closest('li'));
		if (idx>=0) { selectedAlarmIndex = idx; updateAlarmControls(); }
	});

	// check alarms twice a second
	setInterval(()=>{
		if (isRinging) return;
		const now = new Date();
		const cur = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}`;
		alarms.forEach(a=>{
			if (a.active && a.time === cur){
				startRinging(a.time);
			}
		});
	},500);

	function startRinging(t){
		isRinging = true;
		aStop.disabled = false;
		alarmMsg.textContent = `Ébresztő! Itt az idő: ${t}`;
		let repeat = 5;
		function seq(){
			if (!isRinging) return;
			let i=0;
			function inner(){
				if (!isRinging) return;
				if (i<3){ beep(1000,150); i++; setTimeout(inner,300); }
				else { repeat--; if (repeat>0) setTimeout(seq,1500); else stopRinging(); }
			}
			inner();
		}
		seq();
	}

	function stopRinging(){
		isRinging = false;
		aStop.disabled = true;
		alarmMsg.textContent = '';
	}

	// init default values for alarm inputs
	(function initAlarmInputs(){
		const now = new Date();
		aHour.value = now.getHours();
		aMin.value = now.getMinutes();
		aSec.value = now.getSeconds();
	})();

	// selection keyboard support
	document.addEventListener('keydown', (e)=> {
		if (e.key === 'Escape' && document.fullscreenElement) document.exitFullscreen().catch(()=>{});
		if ((e.key === 'Delete' || e.key === 'Backspace') && selectedAlarmIndex !== null) {
			alarms.splice(selectedAlarmIndex,1); selectedAlarmIndex = null; renderAlarms(); updateAlarmControls();
		}
	});

	// small UX: update analog resize after load
	//	window.addEventListener('load', () => {
	//		resizeAnalog();
	//		renderAlarms();
	//	});
	// (eltávolítva: korábbi duplikált load handler)

	// Ensure analog clock is properly initialized
	//	function initAnalogClock() {
	//	    if (!analogCtx) {
	//	        analogCtx = analogCanvas.getContext('2d');
	//	    }
	//	    resizeAnalog();
	//	    requestAnimationFrame(updateClockVisual);
	//	}
	//
	//	// Initialize canvases properly
	//	function initCanvases() {
	//	    if (!analogCtx) {
	//	        analogCtx = analogCanvas.getContext('2d');
	//	    }
	//	    if (!drawCtx) {
	//	        drawCtx = drawCanvas.getContext('2d');
	//	    }
	//	    resizeAnalog();
	//	    resizeDrawCanvas();
	//	    requestAnimationFrame(updateClockVisual);
	//	}
	//
	//	// Single consolidated load initialization (replace multiple earlier load listeners)
	//	window.addEventListener('load', () => {
	//		initCanvases();
	//		renderAlarms();
	//		analogCanvas.style.display = 'none';
	//		drawCanvas.style.display = 'none';
	//	});
	// (eltávolítva: korábbi initAnalogClock/initCanvases és duplikált load handler-ek)

	// Consolidated init
	function initAll() {
	    // initialize analog context
	    analogCtx = analogCanvas.getContext('2d');

	    // initial sizing
	    resizeAnalog();

	    // start visual updater
	    requestAnimationFrame(updateClockVisual);

	    // render alarms once
	    renderAlarms();

	    // start with digital visible
	    analogCanvas.style.display = 'none';
	    timeLabel.style.display = 'block';
	    showDigital = true;
	}

	// single load & resize handlers
	window.addEventListener('load', initAll);
	window.addEventListener('resize', resizeAnalog);

	// Ensure WebAudio can play on mobile: resume on first user interaction (single definition)
	function unlockAudioOnGesture() {
		const resume = async () => {
			if (audioCtx && audioCtx.state === 'suspended') {
				try { await audioCtx.resume(); } catch(e){/*ignore*/ }
			}
			document.removeEventListener('touchstart', resume, {passive:true});
			document.removeEventListener('click', resume, {passive:true});
		};
		document.addEventListener('touchstart', resume, {passive:true});
		document.addEventListener('click', resume, {passive:true});
	}
	unlockAudioOnGesture();

	// Device selection & fullscreen
    const deviceSelector = qs('#deviceSelector');
    const phoneBtn = qs('#phoneBtn');
    const desktopBtn = qs('#desktopBtn');
    let currentDevice = null;
    
    function setDevice(device) {
        currentDevice = device;
        document.documentElement.setAttribute('data-device', device);
        deviceSelector.style.display = 'none';
        
        // Device specific adjustments
        if (device === 'phone') {
            fsBtn.style.display = 'none';
            // Optional: force portrait orientation
            screen.orientation?.lock('portrait').catch(() => {});
        } else {
            fsBtn.style.display = 'block';
        }
    }

    // Modify the fullscreen button event handler
    fsBtn.addEventListener('click', async () => {
        if (currentDevice === 'phone') return;
        
        if (!document.fullscreenElement) {
            await document.documentElement.requestFullscreen().catch(()=>{});
        } else {
            await document.exitFullscreen().catch(()=>{});
        }
    });

    phoneBtn.addEventListener('click', () => setDevice('phone'));
    desktopBtn.addEventListener('click', () => setDevice('desktop'));

    // Always show the device selector on page load
    deviceSelector.style.display = 'flex';

})();