// 隱藏 Tailwind Play CDN 的「should not be used in production」提醒（不影響其他訊息）
(function () {
    const _warn = console.warn;
    console.warn = function (...args) {
        if (typeof args[0] === 'string' && args[0].includes('cdn.tailwindcss.com should not be used in production')) return;
        _warn.apply(console, args);
    };
})();
