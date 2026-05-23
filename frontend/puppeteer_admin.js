const puppeteer = require('puppeteer');

(async () => {
    try {
        const browser = await puppeteer.launch();
        const page = await browser.newPage();
        
        page.on('console', msg => console.log('PAGE LOG:', msg.text()));
        page.on('pageerror', error => console.log('PAGE ERROR:', error.message));
        
        // Use a user to login or bypass admin auth
        await page.evaluateOnNewDocument(() => {
            sessionStorage.setItem('adminAuthenticated', 'true');
        });
        
        await page.goto('http://localhost:63074/admin.html', { waitUntil: 'networkidle0' });
        
        console.log("Admin page loaded");
        
        // Click on add-food nav item
        await page.evaluate(() => {
            const addFoodLink = Array.from(document.querySelectorAll('.nav-item')).find(el => el.textContent.includes('Add Food'));
            if (addFoodLink) {
                addFoodLink.click();
            } else {
                console.log("Could not find Add Food link");
            }
        });
        
        console.log("Clicked add food");
        
        await browser.close();
    } catch (e) {
        console.error(e);
    }
})();
