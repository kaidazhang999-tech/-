const symbols={
more:'<path d="M5 12h.1M12 12h.1M19 12h.1" stroke-width="3"/>',
today:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M17 7l2-2M5 19l2-2"/>',
search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
book:'<path d="M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1zM12 5v15"/>',
review:'<path d="M4 11a8 8 0 1 1 2 7M4 5v6h6M9 13l2 2 5-6"/>',
settings:'<path d="M3 7h5m4 0h9M3 17h10m4 0h4"/><circle cx="10" cy="7" r="2.3"/><circle cx="15" cy="17" r="2.3"/>',
mark:'<path d="M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4z"/>',
left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',
copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V3H4v12h1"/>',
edit:'<path d="m4 16-1 5 5-1L21 7l-4-4zM14 6l4 4"/>',
list:'<path d="M3 6h17M3 12h10M3 18h8M18 13v8M14 17h8"/>',
eye:'<path d="M2 12Q12-3 22 12 12 27 2 12z"/><circle cx="12" cy="12" r="3"/>',
hide:'<path d="M3 3l18 18M4 8l-2 4q7 10 15 6M9 6q7-3 13 6l-2 3"/>',
expand:'<path d="M4 9V4h5M15 4h5v5M4 15v5h5M15 20h5v-5"/>',
close:'<path d="M5 5l14 14M19 5 5 19"/>',
share:'<path d="M5 11v9h14v-9M12 15V3M7 8l5-5 5 5"/>',
calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M8 15h2m4 0h2"/>',
shuffle:'<path d="M3 6h2c7 0 7 12 14 12h2l-3-3m3 3-3 3M3 18q4 0 6-3M15 7q2-1 6-1l-3-3m3 3-3 3"/>',
quote:'<path d="M9 5Q3 7 3 14v4h6v-6H6q0-3 3-5zM21 5q-6 2-6 9v4h6v-6h-3q0-3 3-5z"/>',
check:'<path d="m4 12 5 5L20 6"/>',
sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9q3 3 0 6M19 6q6 6 0 12"/>'
};
function icon(k){return `<svg viewBox="0 0 24 24" aria-hidden="true">${symbols[k]}</svg>`}
function tool(k,label,attrs=''){return `<button class="icon" title="${label}" aria-label="${label}" ${attrs}>${icon(k)}</button>`}

