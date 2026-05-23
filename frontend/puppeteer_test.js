const puppeteer = require('puppeteer');

(async () => {
    try {
        const browser = await puppeteer.launch();
        const page = await browser.newPage();
        
        page.on('console', msg => console.log('PAGE LOG:', msg.text()));
        page.on('pageerror', error => console.log('PAGE ERROR:', error.message));
        
        await page.goto('http://localhost:63074/meals.html', { waitUntil: 'networkidle0' });
        
        console.log("Meals page done");
        
        await page.goto('http://localhost:63074/login.html', { waitUntil: 'networkidle0' });
        
        console.log("Login page done");
        
        await browser.close();
    } catch (e) {
        console.error(e);
    }
})();
